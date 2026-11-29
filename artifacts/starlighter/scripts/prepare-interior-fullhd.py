"""Normalize generated main-shop and Captain's Quarters studies to 1920×1080."""
from pathlib import Path

from PIL import Image, ImageOps


ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT.parent.parent / "generated-artifacts/interior-tier-fullhd"
OUT = ROOT / "public/art/studies"
SLUGS = [
    "main-shop-tier2",
    "main-shop-tier3",
    "captains-quarters-tier2",
    "captains-quarters-tier3",
]


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for slug in SLUGS:
        source_path = RAW / f"{slug}.jpg"
        if not source_path.is_file():
            raise FileNotFoundError(f"Missing 2K source: {source_path}")
        with Image.open(source_path) as source:
            image = source.convert("RGB")
            width, height = image.size
            ratio = width / height
            if abs(ratio - 16 / 9) > 0.015:
                raise ValueError(
                    f"{slug} source is {width}×{height} ({ratio:.4f}), not 16:9; "
                    "refusing to crop room geometry."
                )
            image = ImageOps.fit(
                image,
                (1920, 1080),
                method=Image.Resampling.LANCZOS,
                centering=(0.5, 0.5),
            )
        output_path = OUT / f"{slug}-fullhd.webp"
        image.save(output_path, "WEBP", quality=94, method=6)
        print(f"Prepared 1920×1080 study: {output_path.name}")


if __name__ == "__main__":
    main()
