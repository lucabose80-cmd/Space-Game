"""Compose original and generated HD studies with in-game-size actors for ?hdlab."""
from pathlib import Path
from PIL import Image, ImageDraw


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


def save_hero_directions(study: bool) -> None:
    direction_order = ("down", "up", "left", "right")
    image = Image.new("RGBA", CANVAS, (16, 23, 39, 255))
    draw = ImageDraw.Draw(image)
    tile = 96
    for y in range(0, CANVAS[1], tile):
        for x in range(0, CANVAS[0], tile):
            if (x // tile + y // tile) % 2:
                draw.rectangle((x, y, x + tile - 1, y + tile - 1), fill=(24, 34, 53, 255))
    centers = (240, 720, 1200, 1680)
    for direction, x in zip(direction_order, centers):
        if study:
            sprite_path = STUDIES / f"hero-direction-{direction}.png"
        elif direction == "left":
            original = load(ART / "sprites/hero_right.png")
            original = original.crop(original.getbbox())
            original = original.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
            width = round(original.width * 180 / original.height)
            sprite = original.resize((width, 180), Image.Resampling.NEAREST)
            place(image, sprite, x, 630)
            continue
        else:
            sprite_path = ART / f"sprites/hero_{direction}.png"
        place(image, actor(sprite_path, 180), x, 630)
    image.convert("RGB").save(
        STUDIES / ("hero-directions-study.webp" if study else "hero-directions-original.webp"),
        "WEBP",
        quality=96,
        method=6,
    )


def main() -> None:
    STUDIES.mkdir(parents=True, exist_ok=True)
    save_shop(study=False)
    save_shop(study=True)
    save_dungeon(study=False)
    save_dungeon(study=True)
    save_hero_directions(study=False)
    save_hero_directions(study=True)
    for name in ("shop-player-original.webp", "shop-player-study.webp",
                 "dungeon-encounter-original.webp", "dungeon-encounter-study.webp",
                 "hero-directions-original.webp", "hero-directions-study.webp"):
        path = STUDIES / name
        print(f"{name}: {path.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
