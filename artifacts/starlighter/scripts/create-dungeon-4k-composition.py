"""Compose the approved 4K dungeon with the sealed hero and shield drone."""
from pathlib import Path
from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "public/art"
STUDIES = ART / "studies"
CANVAS = (3840, 2160)


def actor(path: Path, height: int) -> Image.Image:
    image = Image.open(path).convert("RGBA")
    bounds = image.getbbox()
    if bounds:
        image = image.crop(bounds)
    width = round(image.width * height / image.height)
    return image.resize((width, height), Image.Resampling.NEAREST)


def place(image: Image.Image, sprite: Image.Image, x: int, foot_y: int) -> None:
    image.alpha_composite(sprite, (round(x - sprite.width / 2), foot_y - sprite.height))


def main() -> None:
    background = Image.open(STUDIES / "dungeon-4k.webp").convert("RGBA")
    if background.size != CANVAS:
        raise ValueError(f"Expected a {CANVAS} background, got {background.size}.")
    place(background, actor(STUDIES / "enemy-detail.png", 216), 2288, 1312)
    place(background, actor(STUDIES / "hero-detail.png", 224), 1792, 1488)
    output = STUDIES / "dungeon-encounter-4k.webp"
    background.convert("RGB").save(output, "WEBP", quality=96, method=6)
    print(f"Created {output.name}: {background.size}, {output.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
