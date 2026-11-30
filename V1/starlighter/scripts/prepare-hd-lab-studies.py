"""Normalize explicitly selected generator outputs for the static HD studies."""
import argparse
from collections import deque
from pathlib import Path

from PIL import Image, ImageOps


OUT = Path(__file__).resolve().parents[1] / "public/art/studies"


def white(pixel: tuple[int, int, int, int]) -> bool:
    return pixel[3] > 0 and min(pixel[:3]) >= 246


def prepare_sprite(path: Path, target: Path) -> None:
    with Image.open(path) as source:
        image = source.convert("RGBA")
    pixels = image.load()
    w, h = image.size
    seen = bytearray(w * h)
    queue = deque((x, y) for x in range(w) for y in (0, h - 1))
    queue.extend((x, y) for y in range(h) for x in (0, w - 1))
    while queue:
        x, y = queue.popleft()
        if not (0 <= x < w and 0 <= y < h) or seen[y * w + x]:
            continue
        seen[y * w + x] = 1
        if not white(pixels[x, y]):
            continue
        pixels[x, y] = (0, 0, 0, 0)
        queue.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    bounds = image.getbbox()
    if not bounds:
        raise ValueError(f"No visible sprite in {path}")
    image = image.crop(bounds)
    scale = min(464 / image.width, 464 / image.height)
    image = image.resize((max(1, round(image.width * scale)),
                          max(1, round(image.height * scale))),
                         Image.Resampling.NEAREST)
    canvas = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    canvas.alpha_composite(image, ((512 - image.width) // 2, (512 - image.height) // 2))
    pixels = canvas.load()
    seen_coords = set()
    for y in range(512):
        for x in range(512):
            if (x, y) in seen_coords or not white(pixels[x, y]):
                continue
            queue = deque([(x, y)])
            region = []
            while queue:
                xx, yy = queue.popleft()
                if not (0 <= xx < 512 and 0 <= yy < 512) or (xx, yy) in seen_coords:
                    continue
                seen_coords.add((xx, yy))
                if not white(pixels[xx, yy]):
                    continue
                region.append((xx, yy))
                queue.extend(((xx + 1, yy), (xx - 1, yy), (xx, yy + 1), (xx, yy - 1)))
            if len(region) > 15 and min(yy for _, yy in region) > 512 * .55:
                for xx, yy in region:
                    pixels[xx, yy] = (0, 0, 0, 0)
    canvas.save(target, optimize=True)
    print(f"Prepared {target.name}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("dungeon", "hero", "enemy"):
        parser.add_argument(f"--{name}", type=Path)
    args = parser.parse_args()
    if not any((args.dungeon, args.hero, args.enemy)):
        parser.error("Select at least one raw input; no implicit overwrites.")
    OUT.mkdir(parents=True, exist_ok=True)
    if args.dungeon:
        with Image.open(args.dungeon) as source:
            image = ImageOps.fit(source.convert("RGB"), (1920, 1080),
                                 method=Image.Resampling.LANCZOS)
        image.save(OUT / "dungeon-fullhd.webp", "WEBP", quality=94, method=6)
    for name in ("hero", "enemy"):
        if path := getattr(args, name):
            prepare_sprite(path, OUT / f"{name}-detail.png")


if __name__ == "__main__":
    main()
