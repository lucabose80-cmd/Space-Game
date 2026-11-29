"""Convert a generated 16:9 dungeon image to a 3840×2160 WebP study."""
from pathlib import Path

from prepare_reference_4k import prepare_reference_4k


ROOT = Path(__file__).resolve().parents[1]
RAW = Path(__file__).resolve().parents[3] / "generated-artifacts/dungeon/dungeon-4k-raw.jpg"
OUTPUT = ROOT / "public/art/studies/dungeon-4k.webp"


if __name__ == "__main__":
    prepare_reference_4k(RAW, OUTPUT)
