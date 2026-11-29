"""Convert a generated 16:9 shop image to an exact 3840×2160 WebP study."""
from pathlib import Path
from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
RAW = Path(__file__).resolve().parents[3] / "generated-artifacts/shop/shop-4k-raw.jpg"
OUTPUT = ROOT / "public/art/studies/shop-4k.webp"
TARGET = (3840, 2160)


def main() -> None:
    if not RAW.is_file():
        raise FileNotFoundError(f"Generate the source first: {RAW}")
    with Image.open(RAW) as source:
        image = source.convert("RGB")
    ratio_error = abs(image.width / image.height - TARGET[0] / TARGET[1])
    if ratio_error > 0.02:
        raise ValueError(f"Expected a 16:9 image, got {image.size}.")
    # Preserve every edge and gameplay anchor; a sub-2% ratio correction is
    # preferable to cropping the room and shifting its existing collision map.
    if image.size != TARGET:
        image = image.resize(TARGET, Image.Resampling.LANCZOS)
    image.save(OUTPUT, "WEBP", quality=96, method=6)
    print(f"Prepared {OUTPUT.name}: {image.size}, {OUTPUT.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
