"""Split a generated 2x2 astronaut sheet into transparent, consistent directions."""
import argparse
from collections import deque
from pathlib import Path

from PIL import Image


OUT = Path(__file__).resolve().parents[1] / "public/art/studies"
# The model returned the two profile cells reversed; map by the visible visor direction.
DIRECTIONS = ("down", "up", "right", "left")
SIZE = 512
PADDED_SIZE = 464
SHEET_SIZE_TOLERANCE = 0.03


def strip_white_background(image: Image.Image) -> Image.Image:
    pixels = image.load()
    width, height = image.size
    seen = bytearray(width * height)
    queue = deque((x, y) for x in range(width) for y in (0, height - 1))
    queue.extend((x, y) for y in range(height) for x in (0, width - 1))
    while queue:
        x, y = queue.popleft()
        if not (0 <= x < width and 0 <= y < height) or seen[y * width + x]:
            continue
        seen[y * width + x] = 1
        r, g, b, alpha = pixels[x, y]
        if alpha == 0 or min(r, g, b) < 246:
            continue
        pixels[x, y] = (0, 0, 0, 0)
        queue.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    bounds = image.getbbox()
    if not bounds:
        raise ValueError("One 2×2 cell did not contain a visible character.")
    return image.crop(bounds)


def normalize(image: Image.Image) -> Image.Image:
    scale = min(PADDED_SIZE / image.width, PADDED_SIZE / image.height)
    image = image.resize((max(1, round(image.width * scale)),
                          max(1, round(image.height * scale))),
                         Image.Resampling.NEAREST)
    result = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    result.alpha_composite(image, ((SIZE - image.width) // 2, (SIZE - image.height) // 2))
    return result


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--sheet", required=True, type=Path)
    args = parser.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    with Image.open(args.sheet) as source:
        sheet = source.convert("RGBA")
    if abs(sheet.width - sheet.height) > max(sheet.size) * SHEET_SIZE_TOLERANCE:
        raise ValueError(f"Expected a square 2×2 sheet, got {sheet.size}.")
    middle_x, middle_y = sheet.width // 2, sheet.height // 2
    cells = (
        (0, 0, middle_x, middle_y),
        (middle_x, 0, sheet.width, middle_y),
        (0, middle_y, middle_x, sheet.height),
        (middle_x, middle_y, sheet.width, sheet.height),
    )
    for direction, bounds in zip(DIRECTIONS, cells):
        sprite = normalize(strip_white_background(sheet.crop(bounds)))
        path = OUT / f"hero-direction-{direction}.png"
        sprite.save(path, optimize=True)
        print(f"Prepared {path.name}: {sprite.size}")


if __name__ == "__main__":
    main()
