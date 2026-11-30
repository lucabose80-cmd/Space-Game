"""Make the 512px HD-lab astronaut anonymous without regenerating the costume.

Only the opaque visor interior and the gloves change. Alpha, outline, pose,
costume and canvas dimensions remain unchanged. Running again is safe.
"""
from pathlib import Path

from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[1]
SPRITE = ROOT / "public/art/studies/hero-detail.png"
SIZE = 512
GRID = 128


def points(values: list[tuple[int, int]]) -> list[tuple[int, int]]:
    return [(round(x / 4), round(y / 4)) for x, y in values]


def main() -> None:
    with Image.open(SPRITE) as source:
        image = source.convert("RGBA")
    if image.size != (SIZE, SIZE):
        raise ValueError("This edit is calibrated for the existing 512×512 study.")
    original_alpha = image.getchannel("A").copy()
    mask = Image.new("L", (GRID, GRID), 0)
    ImageDraw.Draw(mask).polygon(points([
        (244, 42), (276, 42), (306, 54), (328, 78), (343, 108),
        (348, 136), (343, 168), (329, 195), (307, 215), (281, 226),
        (251, 230), (221, 226), (194, 212), (175, 191), (163, 164),
        (160, 136), (166, 104), (181, 77), (208, 54),
    ]), fill=255)
    visor = Image.new("RGBA", (GRID, GRID), "#122c47")
    draw = ImageDraw.Draw(visor)
    # Deliberate hard-edged palette bands, never a transparent face overlay.
    for top, bottom, color in [
        (40, 80, "#226778"), (80, 116, "#1a5067"),
        (116, 156, "#183e59"), (156, 196, "#152f4a"),
        (196, 232, "#11273e"),
    ]:
        draw.rectangle((0, top // 4, GRID, bottom // 4), fill=color)
    for polygon, color in [
        ([(180, 84), (204, 64), (224, 56), (208, 80), (192, 112),
          (184, 148), (184, 164), (172, 144), (172, 116)], "#328d98"),
        ([(188, 84), (208, 68), (212, 68), (200, 88), (188, 116),
          (184, 132), (180, 128)], "#73d6d1"),
        ([(268, 56), (284, 56), (300, 68), (304, 84), (292, 96),
          (276, 92), (264, 80)], "#99eeee"),
        ([(310, 96), (318, 100), (322, 112), (314, 120), (306, 116)], "#50b9c5"),
        ([(184, 180), (208, 196), (240, 204), (276, 204), (304, 192),
          (316, 184), (308, 200), (280, 216), (248, 220), (216, 212),
          (196, 200)], "#1c5367"),
    ]:
        draw.polygon(points(polygon), fill=color)
    visor = visor.resize(image.size, Image.Resampling.NEAREST)
    mask = mask.resize(image.size, Image.Resampling.NEAREST)
    image.paste(visor, (0, 0), mask)

    # Fully covered charcoal gloves; brown boots/brass hardware remain materials.
    pixels = image.load()
    for left, top, right, bottom in [(114, 318, 186, 375), (326, 318, 398, 375)]:
        for y in range(top, bottom):
            for x in range(left, right):
                r, g, b, alpha = pixels[x, y]
                if alpha and r > g * 1.10 and r > b * 1.15:
                    light = (r + g + b) / 3
                    color = ((73, 91, 111) if light > 125 else
                             (45, 59, 79) if light > 80 else (28, 36, 57))
                    pixels[x, y] = (*color, alpha)
    image.putalpha(original_alpha)
    assert image.getchannel("A").tobytes() == original_alpha.tobytes()
    image.save(SPRITE, optimize=True)
    print(f"Sealed opaque visor and gloves: {SPRITE.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
