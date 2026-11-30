"""Split four generated 4:1 walk strips into transparent, baseline-aligned frames."""
import argparse
from collections import deque
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
RAW = Path(__file__).resolve().parents[3] / "generated-artifacts/hero-walk"
OUT = ROOT / "public/art/studies"
DIRECTIONS = ("down", "up", "right", "left")
FRAME_COUNT = 4
FRAME_SIZE = 512
PADDING = 24
BASELINE = FRAME_SIZE - PADDING
WHITE_THRESHOLD = 242


def remove_white_background(image: Image.Image) -> Image.Image:
    pixels = image.load()
    width, height = image.size
    seen = bytearray(width * height)
    queue = deque((x, y) for x in range(width) for y in (0, height - 1))
    queue.extend((x, y) for y in range(height) for x in (0, width - 1))
    while queue:
        x, y = queue.popleft()
        if not (0 <= x < width and 0 <= y < height):
            continue
        index = y * width + x
        if seen[index]:
            continue
        seen[index] = 1
        red, green, blue, alpha = pixels[x, y]
        if alpha == 0 or min(red, green, blue) < WHITE_THRESHOLD:
            continue
        pixels[x, y] = (0, 0, 0, 0)
        queue.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    if not image.getchannel("A").getbbox():
        raise ValueError("A walk frame has no foreground after white removal.")
    return image


def split_strip(direction: str) -> None:
    if direction == "left":
        for index in range(FRAME_COUNT):
            source_path = OUT / f"hero-walk-right-{index}.png"
            if not source_path.is_file():
                raise FileNotFoundError("Prepare the right-facing profile before mirroring left.")
            with Image.open(source_path) as source:
                mirrored = source.convert("RGBA").transpose(Image.Transpose.FLIP_LEFT_RIGHT)
            path = OUT / f"hero-walk-left-{index}.png"
            mirrored.save(path, optimize=True)
            print(f"Prepared {path.name} as a mirrored profile")
        return

    source_path = RAW / f"hero-walk-{direction}-raw.jpg"
    if not source_path.is_file():
        raise FileNotFoundError(f"Generate the {direction} strip first: {source_path}")
    with Image.open(source_path) as source:
        strip = source.convert("RGBA")
    if strip.width % FRAME_COUNT:
        raise ValueError(f"{source_path.name} width must divide into four equal frames.")
    frame_width = strip.width // FRAME_COUNT
    if abs(frame_width - strip.height) > max(frame_width, strip.height) * 0.02:
        raise ValueError(f"Expected four square frames in a 4:1 strip, got {strip.size}.")

    frames = [
        remove_white_background(strip.crop((index * frame_width, 0, (index + 1) * frame_width, strip.height)))
        for index in range(FRAME_COUNT)
    ]
    bounds = [frame.getchannel("A").getbbox() for frame in frames]
    if any(bound is None for bound in bounds):
        raise ValueError("A walk frame could not be isolated from the background.")
    boxes = [bound for bound in bounds if bound is not None]
    common_scale = min(
        (FRAME_SIZE - 2 * PADDING) / max(box[2] - box[0] for box in boxes),
        (FRAME_SIZE - 2 * PADDING) / max(box[3] - box[1] for box in boxes),
    )

    OUT.mkdir(parents=True, exist_ok=True)
    for index, (frame, box) in enumerate(zip(frames, boxes)):
        sprite = frame.crop(box)
        sprite = sprite.resize(
            (max(1, round(sprite.width * common_scale)),
             max(1, round(sprite.height * common_scale))),
            Image.Resampling.NEAREST,
        )
        canvas = Image.new("RGBA", (FRAME_SIZE, FRAME_SIZE), (0, 0, 0, 0))
        canvas.alpha_composite(
            sprite,
            ((FRAME_SIZE - sprite.width) // 2, BASELINE - sprite.height),
        )
        path = OUT / f"hero-walk-{direction}-{index}.png"
        canvas.save(path, optimize=True)
        print(f"Prepared {path.name}: {canvas.size}, baseline {BASELINE}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--directions", nargs="+", choices=DIRECTIONS, default=DIRECTIONS)
    args = parser.parse_args()
    for direction in args.directions:
        split_strip(direction)


if __name__ == "__main__":
    main()
