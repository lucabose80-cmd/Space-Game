"""Convert a generated 16:9 shop image to an exact 3840×2160 WebP study."""
from pathlib import Path

from prepare_reference_4k import prepare_reference_4k


ROOT = Path(__file__).resolve().parents[1]
RAW = Path(__file__).resolve().parents[3] / "generated-artifacts/shop/shop-4k-raw.jpg"
OUTPUT = ROOT / "public/art/studies/shop-4k.webp"
def main() -> None:
    prepare_reference_4k(RAW, OUTPUT)


if __name__ == "__main__":
    main()
