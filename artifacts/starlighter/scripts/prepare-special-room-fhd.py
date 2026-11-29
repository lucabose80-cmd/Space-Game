"""Normalize generated special-room studies to 1920×1080 without cropping."""
from pathlib import Path
from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
REPO = ROOT.parents[1]
RAW_DIR = REPO / "generated-artifacts/special-room-fhd"
OUTPUT_DIR = ROOT / "public/art/studies"
TARGET = (1920, 1080)
SECTORS = range(1, 5)
ROOMS = ("spring", "cell", "cell_open")


def main() -> None:
    sources = [
        RAW_DIR / f"special-room-{room}-s{sector}-raw.png"
        for sector in SECTORS
        for room in ROOMS
    ]
    missing = [str(path) for path in sources if not path.is_file()]
    if missing:
        raise FileNotFoundError("Generate every study first:\n" + "\n".join(missing))
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    for sector in SECTORS:
        for room in ROOMS:
            source_path = RAW_DIR / f"special-room-{room}-s{sector}-raw.png"
            with Image.open(source_path) as source:
                image = source.convert("RGB")
            ratio_error = abs(image.width / image.height - TARGET[0] / TARGET[1])
            if ratio_error > 0.02:
                raise ValueError(f"{source_path.name} must be 16:9, got {image.size}.")
            if image.size != TARGET:
                image = image.resize(TARGET, Image.Resampling.LANCZOS)
            output = OUTPUT_DIR / f"special-room-{room}-s{sector}-fullhd.webp"
            image.save(output, "WEBP", quality=94, method=6)
            print(f"Prepared {output.name}: {image.size}, {output.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
