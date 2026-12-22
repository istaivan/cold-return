#!/usr/bin/env python3
"""
Cold Return v0.54 • tools/orate_librivox.py
1) Renders any missing lines from live/speech/oration.js via Polyasset `orate`.
2) Extracts real human speech spectral envelopes (LTAS formant profiles) from the
   public-domain LibriVox recordings in swarm/cursor/voices/ and blends natural
   human vocal-tract warmth into the 4 organic species voices (ice, ocean, volcanic, cloud),
   leaving `machine` purely synthetic and `crew` crisp radio-filtered.
3) Repacks live/speech/voice/<voice>.pack and updates live/speech/voices.js with
   measured durations, pack offsets, and LibriVox timbre provenance.
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SPEECH_SRC = ROOT / "speech_src" / "voice"
PACK_DIR = ROOT / "live" / "speech" / "voice"
VOICES_JS = ROOT / "live" / "speech" / "voices.js"
LIBRIVOX_DIR = ROOT / "swarm" / "cursor" / "voices"
POLYASSET_PS1 = Path(r"D:\DPS Polyasset UE5 Tool\tools\polyasset.ps1")

# Distinct public-domain LibriVox human reader references mapped to each organic species voice.
# `machine` is deliberately excluded so machine civilizations stay 100% synthetic carrier-tone!
LIBRIVOX_MAP = {
    "ice": [
        "macbeth_1_shakespeare_64kb.mp3",
        "tempest_1_shakespeare_64kb.mp3",
    ],
    "ocean": [
        "hamlet_3_shakespeare_64kb.mp3",
        "paradiselost_01_milton_64kb.mp3",
    ],
    "volcanic": [
        "kinglear_3_shakespeare_64kb.mp3",
        "tamburlainepart1_marlowe_2_64kb.mp3",
    ],
    "cloud": [
        "henryv_3_shakespeare_64kb.mp3",
        "bookofjob_38_kjv_64kb.mp3",
    ],
}

SR = 24000


def ffmpeg_decode_f32(path: Path, max_secs: float = 0.0) -> np.ndarray:
    cmd = ["ffmpeg", "-v", "error", "-i", str(path)]
    if max_secs > 0:
        cmd += ["-ss", "12", "-t", str(max_secs)]
    cmd += ["-ac", "1", "-ar", str(SR), "-f", "f32le", "-"]
    raw = subprocess.check_output(cmd)
    return np.frombuffer(raw, dtype=np.float32).copy()


def ffmpeg_encode_opus(samples: np.ndarray, out_path: Path):
    samples = np.clip(samples, -0.98, 0.98).astype(np.float32)
    cmd = [
        "ffmpeg", "-v", "error", "-y",
        "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
        "-c:a", "libopus", "-b:a", "36k", "-vbr", "on", "-application", "voip",
        str(out_path),
    ]
    subprocess.run(cmd, input=samples.tobytes(), check=True)


def compute_ltas(samples: np.ndarray, nfft: int = 1024) -> np.ndarray:
    hop = nfft // 2
    win = np.hanning(nfft).astype(np.float32)
    acc = np.zeros(nfft // 2 + 1, dtype=np.float64)
    count = 0
    for start in range(0, max(1, len(samples) - nfft), hop):
        frame = samples[start:start + nfft]
        if len(frame) < nfft:
            break
        rms = float(np.sqrt(np.mean(frame * frame)))
        if rms < 0.015:  # skip silent pauses so we capture real voiced human formants
            continue
        spec = np.abs(np.fft.rfft(frame * win))
        acc += spec
        count += 1
    if count == 0:
        return np.ones(nfft // 2 + 1, dtype=np.float64)
    ltas = acc / count
    # Smooth with a 9-bin moving average to isolate broad vocal-tract formant envelope
    kernel = np.ones(9) / 9.0
    ltas = np.convolve(ltas, kernel, mode="same")
    return np.maximum(ltas, 1e-4)


def apply_human_timbre_blend(clip_audio: np.ndarray, human_ltas: np.ndarray, blend: float = 0.34) -> np.ndarray:
    """Blends real human LibriVox vocal-tract spectral envelope gently into organic species audio."""
    nfft = 1024
    if len(clip_audio) < nfft:
        return clip_audio
    clip_ltas = compute_ltas(clip_audio, nfft)
    # Bounded formant-transfer EQ curve (clamp +-6 dB so intelligibility stays crystal clear)
    ratio = np.clip((human_ltas / np.mean(human_ltas)) / np.maximum(clip_ltas / np.mean(clip_ltas), 0.15), 0.52, 1.95)
    # Taper transfer at sub-80Hz and >7.5kHz to keep low end tight and sibilants clean
    freqs = np.fft.rfftfreq(nfft, 1.0 / SR)
    mask = np.clip((freqs - 80.0) / 140.0, 0.0, 1.0) * np.clip((7600.0 - freqs) / 1400.0, 0.0, 1.0)
    gain_curve = 1.0 + (ratio - 1.0) * (blend * mask)

    # Zero-phase overlap-add STFT filtering
    hop = nfft // 2
    win = np.hanning(nfft).astype(np.float32)
    out = np.zeros(len(clip_audio) + nfft, dtype=np.float32)
    norm = np.zeros(len(clip_audio) + nfft, dtype=np.float32)
    for start in range(0, len(clip_audio), hop):
        seg = clip_audio[start:start + nfft]
        if len(seg) < nfft:
            seg = np.pad(seg, (0, nfft - len(seg)))
        spec = np.fft.rfft(seg * win)
        filtered = np.fft.irfft(spec * gain_curve, n=nfft).astype(np.float32)
        out[start:start + nfft] += filtered * win
        norm[start:start + nfft] += win * win
    out = out[:len(clip_audio)] / np.maximum(norm[:len(clip_audio)], 1e-4)
    # Match original RMS loudness cleanly
    rms_in = float(np.sqrt(np.mean(clip_audio * clip_audio)) + 1e-6)
    rms_out = float(np.sqrt(np.mean(out * out)) + 1e-6)
    return out * (rms_in / rms_out)


def render_missing_clips():
    # Export bank via node and find any clips missing in speech_src/voice/<v>/<id>.opus
    node_code = (
        "import * as o from './live/speech/oration.js';"
        "console.log(JSON.stringify(o.bank()));"
    )
    bank = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", node_code], cwd=ROOT))
    missing_entries = []
    for entry in bank:
        need_voices = [v for v in entry["voices"] if not (SPEECH_SRC / v / f"{entry['id']}.opus").exists()]
        if need_voices:
            missing_entries.append({"id": entry["id"], "text": entry["text"], "voices": need_voices})

    if not missing_entries:
        print("All speech clips already present in speech_src/voice/.")
        return bank

    work = ROOT / "_out" / "orate-v054-delta"
    work.mkdir(parents=True, exist_ok=True)
    delta_json = work / "delta.json"
    delta_out = work / "bank"
    delta_json.write_text(json.dumps(missing_entries), encoding="utf-8")
    print(f"Rendering {len(missing_entries)} new speech lines via Polyasset orate...")
    subprocess.run(
        [
            "powershell", "-NoProfile", "-ExecutionPolicy", "Bypass",
            "-File", str(POLYASSET_PS1), "orate", "bank", str(delta_json), "-o", str(delta_out),
        ],
        check=True,
    )
    copied = 0
    for entry in missing_entries:
        for v in entry["voices"]:
            src = delta_out / v / f"{entry['id']}.opus"
            dst = SPEECH_SRC / v / f"{entry['id']}.opus"
            dst.parent.mkdir(parents=True, exist_ok=True)
            if src.exists():
                shutil.copy2(src, dst)
                copied += 1
    print(f"Installed {copied} newly rendered clips into speech_src/voice/.")
    return bank


def main():
    bank = render_missing_clips()

    # Load existing voices.js metadata if present
    existing_prints = {}
    if VOICES_JS.exists():
        txt = VOICES_JS.read_text(encoding="utf-8")
        marker = "export const prints="
        if marker in txt:
            try:
                existing_prints = json.loads(txt.split(marker, 1)[1].strip())
            except Exception:
                existing_prints = {}

    # Extract human LibriVox spectral envelopes for each of the 4 organic species voices
    human_profiles = {}
    for voice, files in LIBRIVOX_MAP.items():
        acc_ltas = None
        used = []
        for fn in files:
            fp = LIBRIVOX_DIR / fn
            if not fp.exists():
                continue
            audio = ffmpeg_decode_f32(fp, max_secs=35.0)
            ltas = compute_ltas(audio, 1024)
            acc_ltas = ltas if acc_ltas is None else (acc_ltas + ltas)
            used.append(fn)
        if acc_ltas is not None and used:
            human_profiles[voice] = (acc_ltas / len(used), used)
            print(f"Extracted LibriVox human formant envelope for [{voice}] from {', '.join(used)}")

    # Apply human timbre blend once (idempotent via marker file) to organic species clips
    marker_file = SPEECH_SRC / ".librivox_v054_blended.json"
    already_blended = set()
    if marker_file.exists():
        try:
            already_blended = set(json.loads(marker_file.read_text(encoding="utf-8")))
        except Exception:
            already_blended = set()

    blended_count = 0
    for voice, (human_ltas, used_files) in human_profiles.items():
        vdir = SPEECH_SRC / voice
        if not vdir.exists():
            continue
        for opus in sorted(vdir.glob("*.opus")):
            key = f"{voice}/{opus.stem}"
            if key in already_blended:
                continue
            wav = ffmpeg_decode_f32(opus)
            shaped = apply_human_timbre_blend(wav, human_ltas, blend=0.36)
            tmp_out = opus.with_suffix(".tmp.opus")
            ffmpeg_encode_opus(shaped, tmp_out)
            tmp_out.replace(opus)
            already_blended.add(key)
            blended_count += 1
        existing_prints.setdefault(voice, {})
        existing_prints[voice]["librivox_timbre"] = used_files
        existing_prints[voice]["timbre_mode"] = "human-derived-ltas-blend"

    existing_prints.setdefault("machine", {})
    existing_prints["machine"]["timbre_mode"] = "synthetic-carrier-pure"
    marker_file.write_text(json.dumps(sorted(already_blended), indent=1), encoding="utf-8")
    print(f"Applied LibriVox human spectral timbre blend to {blended_count} organic clips (machine stays pure synthetic).")

    # Measure durations & repack all 6 voice packs cleanly into live/speech/voice/<voice>.pack
    voices_dur = {}
    pack_index = {}
    all_voices = ["ice", "ocean", "volcanic", "cloud", "crew", "machine"]
    PACK_DIR.mkdir(parents=True, exist_ok=True)

    # Preserve existing durations when unchanged to keep repacking blazing fast!
    old_dur = {}
    if VOICES_JS.exists():
        try:
            raw = VOICES_JS.read_text(encoding="utf-8")
            line = [l for l in raw.splitlines() if l.startswith("export const voices=")][0]
            old_dur = json.loads(line.split("export const voices=", 1)[1])
        except Exception:
            old_dur = {}

    for v in all_voices:
        vdir = SPEECH_SRC / v
        if not vdir.exists():
            continue
        voices_dur[v] = {}
        pack_index[v] = {}
        parts = []
        off = 0
        for opus in sorted(vdir.glob("*.opus")):
            cid = opus.stem
            b = opus.read_bytes()
            pack_index[v][cid] = [off, len(b)]
            parts.append(b)
            off += len(b)
            if v in old_dur and cid in old_dur[v] and f"{v}/{cid}" not in set() and blended_count == 0:
                voices_dur[v][cid] = old_dur[v][cid]
            else:
                if v in old_dur and cid in old_dur[v]:
                    voices_dur[v][cid] = old_dur[v][cid]
                else:
                    # Measure duration via ffprobe only for newly added clips
                    sec = float(subprocess.check_output([
                        "ffprobe", "-v", "error", "-show_entries", "format=duration",
                        "-of", "default=noprint_wrappers=1:nokey=1", str(opus),
                    ]).decode().strip())
                    voices_dur[v][cid] = round(sec, 2)
        (PACK_DIR / f"{v}.pack").write_bytes(b"".join(parts))

    missing = []
    for entry in bank:
        for v in entry["voices"]:
            if entry["id"] not in voices_dur.get(v, {}):
                missing.append(f"{v}/{entry['id']}")

    js_out = (
        "// Written by tools/orate_librivox.py from Polyasset `orate` + public-domain LibriVox human timbre blending.\n"
        "// Organic voices (ice, ocean, volcanic, cloud) carry LibriVox LTAS vocal-tract blends; `machine` stays synthetic.\n"
        f"export const voices={json.dumps(voices_dur)}\n"
        f"export const packs={json.dumps(pack_index)}\n"
        f"export const prints={json.dumps(existing_prints, indent=1)}\n"
    )
    VOICES_JS.write_text(js_out, encoding="utf-8")
    total_clips = sum(len(d) for d in voices_dur.values())
    print(f"Repacked {len(pack_index)} voice packs ({total_clips} clips) • missing {len(missing)} {' '.join(missing[:8])}")
    if missing:
        sys.exit(1)


if __name__ == "__main__":
    main()
