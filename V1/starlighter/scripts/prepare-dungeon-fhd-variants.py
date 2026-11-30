"""Normalize generated dungeon variants to 1920×1080 without cropping exits."""
from pathlib import Path
from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
REPO = ROOT.parents[1]
RAW_DIR = REPO / "generated-artifacts/dungeon-fhd"
OUTPUT_DIR = ROOT / "public/art/studies"
TARGET = (1920, 1080)
VARIANTS = ("s2", "s3", "s4", "spiral")


def main() -> None:
    sources = {name: RAW_DIR / f"dungeon-{name}-raw.png" for name in VARIANTS}
    missing = [str(path) for path in sources.values() if not path.is_file()]
    if missing:
        raise FileNotFoundError("Generate every variant first:\n" + "\n".join(missing))
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    for name, source_path in sources.items():
        with Image.open(source_path) as source:
            image = source.convert("RGB")
        ratio_error = abs(image.width / image.height - TARGET[0] / TARGET[1])
        if ratio_error > 0.02:
            raise ValueError(f"{source_path.name} must be 16:9, got {image.size}.")
        # Resize the full frame instead of cropping; exit positions must stay fixed.
        if image.size != TARGET:
            image = image.resize(TARGET, Image.Resampling.LANCZOS)
        output = OUTPUT_DIR / f"dungeon-{name}-fullhd.webp"
        image.save(output, "WEBP", quality=94, method=6)
        print(f"Prepared {output.name}: {image.size}, {output.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
