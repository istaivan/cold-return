"""Exercise the stills exporter on FFmpeg test patterns, outside the promo tree."""
import json
from pathlib import Path
import subprocess
import tempfile

from pack import collect, pack, plan, preserve, selfCheck


def test_deck():
    with tempfile.TemporaryDirectory(prefix="cold return test ") as temp:
        folder = Path(temp)
        subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-f", "lavfi", "-i",
                        "testsrc=size=1280x720:rate=1", "-an", "-frames:v", "16", "-threads", "1",
                        str(folder / "%02d_frame.png")], check=True, timeout=20)
        for i, tag in enumerate(["title", "hero", "splash", "manual", "command", "intro", "credits"], 1):
            (folder / f"{i:02}_frame.png").rename(folder / f"{i:02}_{tag}.png")
        count, receipt = pack(folder)
        rows = json.loads(receipt.read_bytes())["outputs"]
        assert count == len(rows) == 42
        y8 = [r for r in rows if " - Y8 " in r["file"]]
        assert len(y8) == 21 and all(int(p[:2]) >= 8 for r in y8 for p in r["sources"])
        assert len([r for r in y8 if len(r["sources"]) == 3]) == 3
        # Check each distinct output geometry with a second, independent reader.
        formats = {(r["width"], r["height"]): r for r in rows}
        assert len(formats) == 8
        for (w, h), r in formats.items():
            result = subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "v:0",
                                              "-show_entries", "stream=width,height,pix_fmt", "-of", "json",
                                              str(folder / r["file"])], timeout=10)
            stream = json.loads(result)["streams"][0]
            assert (stream["width"], stream["height"]) == (w, h)
            assert stream["pix_fmt"] in ("yuvj444p", "yuv444p")
        shots, play, _ = collect(folder)
        cover = next(plan(shots, play))
        first = folder / cover.name
        original = first.read_bytes()
        assert preserve(first, original) == first
        other = (folder / rows[1]["file"]).read_bytes()
        assert preserve(first, other) != first and first.read_bytes() == original
        for bad in [original[:-2], other, original[:-2] + bytes(cover.cap) + original[-2:]]:
            try:
                selfCheck(cover, bad)
            except ValueError:
                continue
            raise AssertionError("Accepted invalid image")
        print("STILLS TEST OK 42 JPEGs, 8 sizes, 21 gameplay slots, retakes and invalid files")


if __name__ == "__main__":
    test_deck()
