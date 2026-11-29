"""Normalize the generated loading-screen source to an exact 1920×1080 study."""
from pathlib import Path

from PIL import Image, ImageOps


ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT.parent.parent / "generated-artifacts/loading-screen-fullhd/loading-screen.jpg"
OUTPUT = ROOT / "public/art/studies/loading-screen-fullhd.webp"


def main() -> None:
    if not RAW.is_file():
        raise FileNotFoundError(f"Missing generated source: {RAW}")
    with Image.open(RAW) as source:
        image = source.convert("RGB")
        ratio = image.width / image.height
        if abs(ratio - 16 / 9) > 0.015:
            raise ValueError(
                f"Source is {image.width}×{image.height} ({ratio:.4f}), not 16:9; "
                "refusing a large crop."
            )
        image = ImageOps.fit(
            image,
            (1920, 1080),
            method=Image.Resampling.LANCZOS,
            centering=(0.5, 0.5),
        )
    image.save(OUTPUT, "WEBP", quality=94, method=6)
    print(f"Prepared 1920×1080 loading-screen study: {OUTPUT.name}")


if __name__ == "__main__":
    main()
