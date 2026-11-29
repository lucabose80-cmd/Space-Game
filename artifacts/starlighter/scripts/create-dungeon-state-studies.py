"""Compose HD-lab previews for runtime secret-vault and rift-room states."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter


ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "public/art"
STUDIES = ART / "studies"
TARGETS = {
    1: ("dungeon_bg.png", "dungeon-fullhd.webp"),
    2: ("dungeon_bg_s2.png", "dungeon-s2-fullhd.webp"),
    3: ("dungeon_bg_s3.png", "dungeon-s3-fullhd.webp"),
    4: ("dungeon_bg_s4.png", "dungeon-s4-fullhd.webp"),
}
SCALE_BASE = 480
HERO_OLD = ART / "sprites/hero_down.png"
HERO_NEW = STUDIES / "hero-detail.png"
ENEMY_OLD = ART / "sprites/enemy_shield_drone.png"
ENEMY_NEW = STUDIES / "enemy-detail.png"
CHEST = ART / "sprites/chest_closed.png"


def overlay_tint(image: Image.Image, color: tuple[int, int, int, int]) -> Image.Image:
    return Image.alpha_composite(image.convert("RGBA"), Image.new("RGBA", image.size, color))


def place_actor(canvas: Image.Image, path: Path, x: float, foot_y: float, height: int) -> None:
    actor = Image.open(path).convert("RGBA")
    bounds = actor.getchannel("A").getbbox()
    if bounds:
        actor = actor.crop(bounds)
    width = max(1, round(actor.width * height / actor.height))
    actor = actor.resize((width, height), Image.Resampling.NEAREST)
    canvas.alpha_composite(actor, (round(x - width / 2), round(foot_y - height)))


def draw_glow(image: Image.Image, x: float, y: float, radius: int, color: tuple[int, int, int]) -> None:
    glow = Image.new("RGBA", image.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(glow)
    draw.ellipse((x - radius, y - radius, x + radius, y + radius), fill=(*color, 72))
    glow = glow.filter(ImageFilter.GaussianBlur(max(2, radius // 3)))
    image.alpha_composite(glow)


def draw_secret_state(image: Image.Image, sector: int, old: bool) -> Image.Image:
    scale = image.width / SCALE_BASE
    tint = (10, 4, 24, 87) if sector == 2 else (6, 10, 22, 92)
    image = overlay_tint(image, tint)
    cx = image.width / 2
    cy = 123 * scale
    accent = (232, 121, 249) if sector == 2 else (253, 224, 71)
    draw_glow(image, cx, cy, round(56 * scale), accent)
    draw = ImageDraw.Draw(image)
    draw.ellipse((cx - 42 * scale, cy - 28 * scale, cx + 42 * scale, cy + 28 * scale),
                 outline=(*accent, 165), width=max(1, round(1.2 * scale)))
    draw.ellipse((cx - 32 * scale, cy - 21 * scale, cx + 32 * scale, cy + 21 * scale),
                 outline=(*accent, 140), width=max(1, round(scale)))

    chest = Image.open(CHEST).convert("RGBA")
    chest_size = round(34 * scale)
    chest = chest.resize((chest_size, chest_size), Image.Resampling.NEAREST)
    image.alpha_composite(chest, (round(cx - 17 * scale), round(98 * scale)))

    rope_x = round(cx)
    rope_y = round(242 * scale)
    draw_glow(image, rope_x, rope_y, round(22 * scale), (56, 232, 212))
    draw = ImageDraw.Draw(image)
    draw.ellipse((rope_x - 9 * scale, rope_y - 4 * scale,
                  rope_x + 9 * scale, rope_y + 4 * scale),
                 outline=(56, 232, 212, 210), width=max(1, round(1.4 * scale)))
    if old:
        place_actor(image, HERO_OLD, cx, 187 * scale, round(28 * scale))
    else:
        place_actor(image, HERO_NEW, cx, 187 * scale, round(28 * scale))
    return image


def draw_rift_state(image: Image.Image, sector: int, old: bool) -> Image.Image:
    scale = image.width / SCALE_BASE
    image = overlay_tint(image, (139, 92, 246, 36))
    cx = image.width / 2
    cy = 128 * scale
    draw_glow(image, cx, cy, round(36 * scale), (192, 132, 252))
    draw_glow(image, cx, cy, round(18 * scale), (56, 232, 212))
    draw = ImageDraw.Draw(image)
    draw.ellipse((cx - 14 * scale, cy - 9 * scale, cx + 14 * scale, cy + 9 * scale),
                 outline=(232, 121, 249, 230), width=max(1, round(2 * scale)))
    draw.ellipse((cx - 9 * scale, cy - 6 * scale, cx + 9 * scale, cy + 6 * scale),
                 outline=(56, 232, 212, 220), width=max(1, round(1.4 * scale)))
    draw.ellipse((cx - 6 * scale, cy - 4 * scale, cx + 6 * scale, cy + 4 * scale),
                 fill=(15, 6, 32, 240))
    if old:
        place_actor(image, HERO_OLD, cx - 38 * scale, 188 * scale, round(28 * scale))
        place_actor(image, ENEMY_OLD, cx + 44 * scale, 160 * scale, round(27 * scale))
    else:
        place_actor(image, HERO_NEW, cx - 38 * scale, 188 * scale, round(28 * scale))
        place_actor(image, ENEMY_NEW, cx + 44 * scale, 160 * scale, round(27 * scale))
    return image


def save(image: Image.Image, path: Path) -> None:
    image.convert("RGB").save(path, "WEBP", quality=94, method=6)
    print(f"Created {path.name}: {image.size}, {path.stat().st_size // 1024} KB")


def main() -> None:
    for sector, (original_name, study_name) in TARGETS.items():
        sources = (
            (ART / original_name, True),
            (STUDIES / study_name, False),
        )
        for state, compose in (("secret", draw_secret_state), ("rift", draw_rift_state)):
            for source_path, old in sources:
                with Image.open(source_path) as source:
                    image = source.convert("RGBA")
                result = compose(image, sector, old)
                version = "original" if old else "study"
                save(result, STUDIES / f"dungeon-state-{state}-s{sector}-{version}.webp")


if __name__ == "__main__":
    main()
