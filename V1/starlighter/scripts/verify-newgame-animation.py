#!/usr/bin/env python3
"""Check the actual PNG rasters, not just manifest declarations."""
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[3]
PUBLIC = ROOT / "artifacts/starlighter/public"
SOURCE = ROOT / "generated-artifacts/newgame-animation"


def main():
    manifest = json.loads((PUBLIC / "art/newgame/animation/manifest.json").read_text())
    hashes = []
    checked_sources = 0
    for name, clip in manifest["clips"].items():
        image = Image.open(PUBLIC / clip["url"])
        image.load()
        assert image.mode == "RGBA", name
        assert image.size == (clip["frames"] * 48, 64), name
        pixels = list(image.get_flattened_data())
        assert {pixel[3] for pixel in pixels} == {0, 255}, name
        colors = {pixel[:3] for pixel in pixels if pixel[3]}
        assert len(colors) <= 18, f"{name}: {len(colors)} colors"
        for index in range(clip["frames"]):
            cell = image.crop((index * 48, 0, (index + 1) * 48, 64))
            digest = hashlib.sha256(cell.tobytes()).hexdigest()
            assert digest == clip["frameHashes"][index], name
            assert cell.getbbox()[3] == 60, name
            hashes.append(digest)
        if name.endswith("-left"):
            right = Image.open(PUBLIC / manifest["clips"][name.replace("-left", "-right")]["url"])
            for index in range(clip["frames"]):
                bounds = (index * 48, 0, (index + 1) * 48, 64)
                assert image.crop(bounds).tobytes() == ImageOps.mirror(right.crop(bounds)).tobytes(), name
        source = SOURCE / f"{name.split('-')[0]}-{clip['sourceDirection']}-raw.jpg"
        if source.exists():
            assert hashlib.sha256(source.read_bytes()).hexdigest() == clip["sourceSha256"], name
            checked_sources += 1
    assert len(hashes) == 88 and len(set(hashes)) == 88
    print("PASS: 88 nonempty distinct raster cells, clean alpha, 18-color maximum, common baseline, explicit mirrored-left provenance.")
    print(f"Source hashes checked where raw files are present: {checked_sources}/12 clips.")


if __name__ == "__main__":
    main()
