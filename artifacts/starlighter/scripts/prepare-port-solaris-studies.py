"""Convert generated 2K references to review-ready Full-HD studies and source boards."""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps


ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "public" / "art"
STUDIES = ART / "studies"
GENERATED = ROOT.parent.parent / "generated-artifacts" / "port-solaris-fullhd"
SIZE = (1920, 1080)
BACKGROUND = (11, 17, 30)

GENERATED_STUDIES = [
    "port-solaris",
    "market-terrace",
    "spaceport",
    "port-closed-buildings",
    "port-shop-tiers",
    "spaceport-ships",
]


def load_font(size: int) -> ImageFont.ImageFont:
    candidates = [
        Path("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"),
        Path("/usr/share/fonts/truetype/liberation2/LiberationSans-Regular.ttf"),
    ]
    for candidate in candidates:
        if candidate.exists():
            return ImageFont.truetype(str(candidate), size)
    return ImageFont.load_default()


def draw_board(title: str) -> tuple[Image.Image, ImageDraw.ImageDraw]:
    image = Image.new("RGB", SIZE, BACKGROUND)
    draw = ImageDraw.Draw(image)
    for x in range(0, SIZE[0], 64):
        draw.line((x, 0, x, SIZE[1]), fill=(15, 24, 40), width=1)
    for y in range(0, SIZE[1], 64):
        draw.line((0, y, SIZE[0], y), fill=(15, 24, 40), width=1)
    draw.text((48, 34), title, fill=(224, 236, 248), font=load_font(32))
    return image, draw


def place_pixel_sprite(
    board: Image.Image,
    path: Path,
    box: tuple[int, int, int, int],
    label: str,
    label_size: int = 20,
) -> None:
    sprite = Image.open(path).convert("RGBA")
    scale = min(box[2] / sprite.width, box[3] / sprite.height)
    sprite = sprite.resize(
        (max(1, int(sprite.width * scale)), max(1, int(sprite.height * scale))),
        Image.Resampling.NEAREST,
    )
    x = box[0] + (box[2] - sprite.width) // 2
    y = box[1] + (box[3] - sprite.height) // 2
    board.alpha_composite(sprite, (x, y))
    draw = ImageDraw.Draw(board)
    draw.text((box[0], box[1] + box[3] + 8), label, fill=(163, 186, 212), font=load_font(label_size))


def save_source_boards() -> None:
    shops = Image.new("RGBA", SIZE, (*BACKGROUND, 255))
    draw = ImageDraw.Draw(shops)
    draw.text((48, 34), "PORT SOLARIS · STOREFRONT SOURCE ART", fill=(224, 236, 248), font=load_font(32))
    categories = [
        ("FORGE", "forge"),
        ("MEDICAL", "med"),
        ("TECHNOLOGY", "tech"),
        ("ASTRO-BARTER", "shop"),
    ]
    column_centers = [300, 740, 1180, 1620]
    for center, (label, sprite_key) in zip(column_centers, categories):
        draw.text((center - 105, 112), label, fill=(115, 204, 214), font=load_font(22))
        place_pixel_sprite(
            shops,
            ART / "sprites" / f"hub_tier_{sprite_key}1.png",
            (center - 150, 155, 300, 280),
            "CURRENT TIER 1",
            label_size=16,
        )
        place_pixel_sprite(
            shops,
            ART / "sprites" / f"hub_tier_{sprite_key}2.png",
            (center - 150, 610, 300, 260),
            "CURRENT TIER 2",
            label_size=16,
        )
    shops.convert("RGB").save(STUDIES / "port-shop-tiers-original.webp", "WEBP", quality=90, method=6)

    ships = Image.new("RGBA", SIZE, (*BACKGROUND, 255))
    draw = ImageDraw.Draw(ships)
    draw.text((48, 28), "SPACEPORT · EXISTING SHIP SPRITES", fill=(224, 236, 248), font=load_font(30))
    draw.text((48, 92), "DOCKED SHIPS · RAMP CLOSED / OPEN", fill=(115, 204, 214), font=load_font(22))
    docked = ["corvette", "crystal", "monolith", "solar"]
    x_positions = [190, 600, 1010, 1420]
    for x, ship in zip(x_positions, docked):
        place_pixel_sprite(ships, ART / "sprites" / f"ship_{ship}_docked.png", (x, 150, 150, 170), f"{ship.upper()} CLOSED", label_size=14)
        place_pixel_sprite(ships, ART / "sprites" / f"ship_{ship}_docked_open.png", (x + 165, 150, 150, 170), f"{ship.upper()} OPEN", label_size=14)
    draw = ImageDraw.Draw(ships)
    draw.text((48, 540), "PORT TRAFFIC · SIX EXISTING VARIANTS", fill=(115, 204, 214), font=load_font(22))
    traffic_x = [205, 480, 755, 1030, 1305, 1580]
    for index, x in enumerate(traffic_x, start=1):
        place_pixel_sprite(ships, ART / "sprites" / f"traffic_ship_{index}.png", (x, 590, 135, 120), f"TRAFFIC {index}")
    ships.convert("RGB").save(STUDIES / "spaceport-ships-original.webp", "WEBP", quality=90, method=6)


def main() -> None:
    STUDIES.mkdir(parents=True, exist_ok=True)
    for slug in GENERATED_STUDIES:
        source = GENERATED / f"{slug}.jpg"
        if not source.exists():
            raise FileNotFoundError(f"Missing generated source for {slug}.")
        with Image.open(source) as image:
            image = ImageOps.fit(image.convert("RGB"), SIZE, method=Image.Resampling.LANCZOS, centering=(0.5, 0.5))
            target = STUDIES / f"{slug}-fullhd.webp"
            image.save(target, "WEBP", quality=90, method=6)
            print(f"Prepared {target.name}: {image.width}×{image.height}")
    save_source_boards()


if __name__ == "__main__":
    main()
