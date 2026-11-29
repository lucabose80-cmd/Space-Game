"""Validate transparent object sprites, comparison boards, and the single HD-lab view."""
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
STUDIES = ROOT / "public/art/studies"
PROPS = STUDIES / "props"
LAB = ROOT / "src/dev/hdLab.ts"
SPRITES = ROOT / "public/art/sprites"
DETAILS = [
    "chest-closed-detail.png",
    "chest-open-detail.png",
    "cargo-crate-detail.png",
    "sale-box-detail.png",
]
BOARDS = ["objects-original.webp", "objects-study.webp"]
ORIGINALS = ["chest_closed.png", "chest_open.png", "prop_salebox.png"]


def main() -> None:
    for name in DETAILS:
        path = PROPS / name
        if not path.is_file():
            raise SystemExit(f"Missing transparent object study: {name}")
        with Image.open(path) as image:
            if image.size != (512, 512) or image.mode != "RGBA":
                raise SystemExit(f"{name} must be 512×512 RGBA.")
            alpha = image.getchannel("A")
            if 0 not in alpha.getextrema() or 255 not in alpha.getextrema():
                raise SystemExit(f"{name} does not contain both transparent and opaque pixels.")
        if path.stat().st_size > 1_500_000:
            raise SystemExit(f"{name} exceeds the 1.5 MB study-image budget.")

    for name in BOARDS:
        path = STUDIES / name
        if not path.is_file():
            raise SystemExit(f"Missing object comparison board: {name}")
        with Image.open(path) as image:
            if image.size != (1920, 1080):
                raise SystemExit(f"{name} must be 1920×1080.")

    for name in ORIGINALS:
        if not (SPRITES / name).is_file():
            raise SystemExit(f"Original production sprite is missing: {name}")

    lab_source = LAB.read_text(encoding="utf-8")
    if "id: 'object-studies'" not in lab_source:
        raise SystemExit("Object studies are missing from the existing HD lab.")
    print("PASS: four transparent studies, two Full-HD boards, and one HD-lab view.")


if __name__ == "__main__":
    main()
