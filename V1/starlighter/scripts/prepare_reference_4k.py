"""Normalize reference-generated backgrounds to the game's exact 4K frame."""
from pathlib import Path
from PIL import Image


TARGET = (3840, 2160)


def prepare_reference_4k(raw: Path, output: Path) -> None:
    if not raw.is_file():
        raise FileNotFoundError(f"Generate the source first: {raw}")
    with Image.open(raw) as source:
        image = source.convert("RGB")
    ratio_error = abs(image.width / image.height - TARGET[0] / TARGET[1])
    if ratio_error > 0.02:
        raise ValueError(f"Expected a 16:9 image, got {image.size}.")
    # Preserve every edge and gameplay anchor; a sub-2% ratio correction is
    # preferable to cropping the room and shifting its existing collision map.
    if image.size != TARGET:
        image = image.resize(TARGET, Image.Resampling.LANCZOS)
    output.parent.mkdir(parents=True, exist_ok=True)
    image.save(output, "WEBP", quality=96, method=6)
    print(f"Prepared {output.name}: {image.size}, {output.stat().st_size // 1024} KB")
