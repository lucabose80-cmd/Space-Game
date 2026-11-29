"""Compose original and generated HD studies with in-game-size actors for ?hdlab."""
from pathlib import Path
from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "public/art"
STUDIES = ART / "studies"
CANVAS = (1920, 1080)


def load(path: Path) -> Image.Image:
    return Image.open(path).convert("RGBA")


def background(path: Path) -> Image.Image:
    return load(path).resize(CANVAS, Image.Resampling.NEAREST)


def actor(path: Path, height: int) -> Image.Image:
    image = load(path)
    bounds = image.getbbox()
    if bounds:
        image = image.crop(bounds)
    width = round(image.width * height / image.height)
    return image.resize((width, height), Image.Resampling.NEAREST)


def place(image: Image.Image, sprite: Image.Image, x: int, foot_y: int) -> None:
    image.alpha_composite(sprite, (round(x - sprite.width / 2), foot_y - sprite.height))


def save_shop(study: bool) -> None:
    bg = ART / ("studies/shop-fullhd.webp" if study else "shop_bg.png")
    hero = ART / ("studies/hero-detail.png" if study else "sprites/hero_down.png")
    image = background(bg)
    place(image, actor(hero, 112), 960, 776)
    image.convert("RGB").save(
        STUDIES / ("shop-player-study.webp" if study else "shop-player-original.webp"),
        "WEBP",
        quality=94,
        method=6,
    )


def save_dungeon(study: bool) -> None:
    bg = ART / ("studies/dungeon-fullhd.webp" if study else "dungeon_bg.png")
    hero = ART / ("studies/hero-detail.png" if study else "sprites/hero_down.png")
    enemy = ART / ("studies/enemy-detail.png" if study else "sprites/enemy_shield_drone.png")
    image = background(bg)
    place(image, actor(enemy, 108), 1144, 656)
    place(image, actor(hero, 112), 896, 744)
    image.convert("RGB").save(
        STUDIES / ("dungeon-encounter-study.webp" if study else "dungeon-encounter-original.webp"),
        "WEBP",
        quality=94,
        method=6,
    )


def main() -> None:
    STUDIES.mkdir(parents=True, exist_ok=True)
    save_shop(study=False)
    save_shop(study=True)
    save_dungeon(study=False)
    save_dungeon(study=True)
    for name in ("shop-player-original.webp", "shop-player-study.webp",
                 "dungeon-encounter-original.webp", "dungeon-encounter-study.webp"):
        path = STUDIES / name
        print(f"{name}: {path.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
