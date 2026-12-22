#!/usr/bin/env python3
"""Build the Cold Return stills from the release writer's real captures.

    python tools/deck/pack.py promo/v0.50
    python tools/deck/pack.py promo/v0.50 --gameplay 8,9,10,11,12,13,14,15,16

No capture, sound, network or upload. Requires FFmpeg on PATH. Repeated runs
reuse identical files and give changed encodes a new take number.
"""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
import struct
import subprocess
from dataclasses import dataclass


@dataclass(frozen=True)
class Still:
    subject: str
    service: str
    width: int
    height: int
    sources: tuple[Path, ...]
    cap: int = 2_000_000

    @property
    def name(self):
        return f"ColdReturn_{self.subject} - {self.service} {self.width} x {self.height}.jpg"


def digest(data):
    return hashlib.sha256(data).hexdigest()


def spread(items, count):
    """Sample the whole timeline, including the closing event."""
    if count == 1:
        return items[:1]
    return [items[round(i * (len(items) - 1) / (count - 1))] for i in range(count)]


def collect(folder, gameplay=None):
    shots = {}
    hashes = {}
    for p in sorted(folder.glob("*.png")):
        m = re.fullmatch(r"(\d+)_(.+)", p.stem)
        if not m:
            continue
        number = int(m[1])
        if number in shots:
            raise ValueError(f"Two captures have number {number}: {shots[number].name}, {p.name}")
        data = p.read_bytes()
        if data[:8] != b"\x89PNG\r\n\x1a\n" or data[16:24] != struct.pack(">II", 1280, 720):
            raise ValueError(f"Expected a 1280 x 720 PNG: {p.name}")
        hashes[p.name] = digest(data)
        shots[number] = p
    if len(shots) < 12 or not {1, 2} <= shots.keys():
        raise ValueError("Need at least 12 numbered captures including 01_title.png and 02_hero.png")
    excluded = re.compile(r"title|hero|menu|splash|credits?|control|manual|intro|tutorial|loading|command|rules|about|howto|staged", re.I)  # v0.58: staged stills never stand in for gameplay
    ids = gameplay if gameplay is not None else [i for i in sorted(shots) if i >= 8 and not excluded.search(shots[i].stem)]
    play = []
    seen = set()
    for i in ids:
        if i not in shots or i <= 2 or excluded.search(shots[i].stem):
            raise ValueError(f"Invalid gameplay capture {i}")
        key = hashes[shots[i].name]
        if key not in seen:
            play.append(shots[i])
            seen.add(key)
    if len(play) < 3:
        raise ValueError("Need at least three distinct gameplay captures for Y8. See --gameplay.")
    return dict(sorted(shots.items())), play, hashes


def label(p):
    return "".join(word.capitalize() for word in re.findall(r"[A-Za-z0-9]+", p.stem.split("_", 1)[1]))


def plan(shots, play):
    title, hero = shots[1], shots[2]
    yield Still("Title", "ItchSize", 630, 500, (title,), 3_000_000)
    yield Still("Title", "GameJolt", 1280, 720, (title,))
    yield Still("Embed", "Itch", 640, 360, (title,))
    yield Still("Header", "GameJolt", 2000, 500, (hero,))
    yield Still("Banner", "Itch", 960, 300, (hero,))
    for i, shot in enumerate(shots.values(), 1):
        yield Still(f"Misc{i:02}_{label(shot)}", "Itch GameJolt", 1280, 720, (shot,))
    for i, shot in enumerate(spread(play, min(6, len(play))), 1):
        subject = f"Play{i:02}_{label(shot)}"
        yield Still(subject, "Y8", 760, 570, (shot,))
        yield Still(subject, "Y8", 1280, 720, (shot,), 5_000_000)

    # Up to nine distinct lead moments. Portraits show the preceding and
    # following actions as well, keeping all text and the music strip intact.
    leads = spread(play, min(9, len(play)))
    for i, shot in enumerate(leads):
        kind = ("Landscape", "Portrait", "Card")[i % 3]
        subject = f"{kind}{i // 3 + 1:02}_{label(shot)}"
        if kind == "Landscape":
            yield Still(subject, "Y8", 1920, 1080, (shot,), 5_000_000)
        elif kind == "Card":
            yield Still(subject, "Y8", 760, 570, (shot,))
        else:
            index = min(max(1, play.index(shot)), len(play) - 2)
            yield Still(subject, "Y8", 1080, 1920, tuple(play[index-1:index+2]), 5_000_000)


def layout(still):
    w, h = still.width, still.height
    if len(still.sources) == 3:
        # Each plate is a complete 16:9 image with two slim accent rules.
        panels = "".join(f"[{n}:v]scale=1056:594:flags=lanczos,setsar=1[p{n}];" for n in range(3))
        return (panels + "[p0][p1][p2]xstack=inputs=3:layout=0_0|0_628|0_1256:fill=0x071421,"
                "pad=1080:1920:12:35:color=0x071421,"
                "drawbox=12:644:1056:3:0x8de9ee:fill,drawbox=12:1272:1056:3:0xff855d:fill[out]")
    if w * 9 == h * 16:
        return f"[0:v]scale={w}:{h}:flags=lanczos,setsar=1[out]"
    # Preserve the title and HUD. Extend the same scene behind the frame.
    return (f"[0:v]split[back][front];[back]scale={w}:{h}:force_original_aspect_ratio=increase,"
            f"crop={w}:{h},setsar=1,gblur=sigma=30,eq=brightness=-0.06:saturation=0.8[bg];"
            f"[front]scale={w}:{h}:force_original_aspect_ratio=decrease:flags=lanczos,setsar=1[fg];"
            "[bg][fg]overlay=(W-w)/2:(H-h)/2:format=yuv444[out]")


def selfCheck(still, data):
    """Read the encoded JPEG frame header rather than trusting filter parameters."""
    if not data.startswith(b"\xff\xd8") or not data.endswith(b"\xff\xd9") or len(data) > still.cap:
        raise ValueError(f"{still.name}: invalid or oversized JPEG ({len(data)} bytes)")
    offset = 2
    while offset + 4 < len(data) and data[offset] == 255:
        marker, length = struct.unpack_from(">BH", data, offset + 1)
        if marker in (0xC0, 0xC1, 0xC2):
            h, w, channels = struct.unpack_from(">HHB", data, offset + 5)
            samples = data[offset + 11:offset + 18:3]
            if (w, h) != (still.width, still.height) or channels != 3 or len(set(samples)) != 1:
                raise ValueError(f"{still.name}: wrong dimensions or subsampling ({w} x {h}, {samples.hex()})")
            return True
        if length < 2 or marker == 0xDA:
            break
        offset += length + 2
    raise ValueError(f"{still.name}: no JPEG frame header")


def encode(ffmpeg, still):
    args = [ffmpeg, "-nostdin", "-v", "error", "-filter_complex_threads", "1"]
    for source in still.sources:
        args.extend(["-threads", "1", "-i", str(source)])
    args.extend(["-filter_complex", layout(still), "-map", "[out]", "-an", "-frames:v", "1",
                 "-threads", "1", "-c:v", "mjpeg", "-q:v", "1", "-pix_fmt", "yuvj444p",
                 "-f", "image2pipe", "pipe:1"])
    return subprocess.run(args, stdout=subprocess.PIPE, check=True, timeout=30).stdout


def preserve(path, data):
    candidate = path
    take = 1
    while candidate.exists():
        if candidate.read_bytes() == data:
            return candidate
        take += 1
        head, sep, tail = path.stem.partition(" - ")
        candidate = path.with_name(f"{head} take {take}{sep}{tail}{path.suffix}")
    with candidate.open("xb") as f:
        f.write(data)
    return candidate


def pack(folder, gameplay=None):
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise RuntimeError("ffmpeg missing from PATH")
    shots, play, hashes = collect(folder, gameplay)
    jobs = list(plan(shots, play))
    records = []
    if len(play) < 9:
        print(f"Only {len(play)} unique gameplay shots. Using fewer Y8 slots to avoid repeats.", flush=True)
    for i, still in enumerate(jobs, 1):
        data = encode(ffmpeg, still)
        selfCheck(still, data)
        path = preserve(folder / still.name, data)
        if path.read_bytes() != data:
            raise IOError(f"Disk verification failed: {path.name}")
        records.append(dict(file=path.name, sources=[p.name for p in still.sources],
                            width=still.width, height=still.height, bytes=len(data),
                            limit=still.cap, sha256=digest(data)))
        if i == 1 or i % 5 == 0 or i == len(jobs):
            print(f"Stills verified {i}/{len(jobs)}", flush=True)
    receipt = dict(inputs=hashes, gameplay=[p.name for p in play], outputs=records,
                   checks=dict(dimensions=True, fileSizes=True, chroma444=True, diskParity=True),
                   edits="Lanczos resize, blurred frame extensions, three complete frames per portrait.")
    result = preserve(folder / "STILLS_RECEIPT.json", (json.dumps(receipt, indent=2) + "\n").encode())
    return len(records), result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--gameplay", type=lambda s: [int(i) for i in s.split(",")],
                        help="Numbered gameplay frames in chronological order. Defaults to 08 onward.")
    args = parser.parse_args()
    try:
        total, receipt = pack(args.folder, args.gameplay)
    except (ValueError, OSError, subprocess.SubprocessError, RuntimeError) as exc:
        raise SystemExit(f"STILLS FAILED: {exc}")
    print(f"STILLS OK {total} files verified, {receipt}", flush=True)
