"""Prepare four transparent object studies and matching Full-HD comparison boards."""
import re
from collections import deque
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT.parent.parent / "generated-artifacts/object-studies"
OUT = ROOT / "public/art/studies"
PROPS = OUT / "props"
SPRITES = ROOT / "public/art/sprites"
OBJECTS = [
    ("chest-closed", "TRUHE · GESCHLOSSEN", SPRITES / "chest_closed.png", (34, 34), "light"),
    ("chest-open", "TRUHE · GEÖFFNET", SPRITES / "chest_open.png", (34, 34), "black"),
    ("cargo-crate", "FRACHTKISTE", RAW / "crate-original.png", (24, 18), "light"),
    ("sale-box", "VERKAUFSKISTE", SPRITES / "prop_salebox.png", (22, 23), "light"),
]


def crate_source() -> None:
    """Read the actual procedural crate and palette, rather than drawing a substitute."""
    source = (ROOT / "src/assets/sprites.ts").read_text()
    palette_block = source.split("const BASE_PAL: Palette = {", 1)[1].split("};", 1)[0]
    palette = dict(re.findall(r"(\w+): '(#[0-9a-fA-F]{6})'", palette_block))
    block = source.split("// Wooden/Metal Crate", 1)[1].split("BASE_PAL,", 1)[0]
    rows = re.findall(r"'([.a-z]+)'", block)
    if not rows or len({len(row) for row in rows}) != 1:
        raise ValueError("Procedural crate changed; inspect the source before exporting.")
    image = Image.new("RGBA", (len(rows[0]), len(rows)))
    for y, row in enumerate(rows):
        for x, key in enumerate(row):
            if key != ".":
                color = palette[key]
                image.putpixel((x, y), tuple(int(color[i:i + 2], 16) for i in (1, 3, 5)) + (255,))
    RAW.mkdir(parents=True, exist_ok=True)
    image.save(RAW / "crate-original.png")


def strip_background(path: Path, kind: str) -> Image.Image:
    """Remove only edge-connected neutral background, retaining enclosed highlights."""
    image = Image.open(path).convert("RGBA")
    pixels = image.load()
    w, h = image.size
    queue = deque([(x, y) for x in range(w) for y in (0, h - 1)])
    queue.extend((x, y) for y in range(h) for x in (0, w - 1))
    seen = bytearray(w * h)
    while queue:
        x, y = queue.popleft()
        if not (0 <= x < w and 0 <= y < h) or seen[y * w + x]:
            continue
        seen[y * w + x] = 1
        r, g, b, a = pixels[x, y]
        neutral = max(r, g, b) - min(r, g, b) <= 18
        removable = a == 0 or (neutral and (min(r, g, b) >= 210 if kind == "light" else max(r, g, b) <= 12))
        if not removable:
            continue
        pixels[x, y] = (0, 0, 0, 0)
        queue.extend(((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)))
    # Remove the pale editing halo only where it touches transparent exterior.
    fringe = deque()
    for y in range(h):
        for x in range(w):
            if pixels[x, y][3] == 0:
                fringe.extend(((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)))
    fringe_seen = bytearray(w * h)
    while fringe:
        x, y = fringe.popleft()
        if not (0 <= x < w and 0 <= y < h) or fringe_seen[y * w + x]:
            continue
        fringe_seen[y * w + x] = 1
        r, g, b, a = pixels[x, y]
        if a == 0:
            fringe.extend(((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)))
        elif min(r, g, b) >= 240 and max(r, g, b) - min(r, g, b) <= 18:
            pixels[x, y] = (0, 0, 0, 0)
            fringe.extend(((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)))
    bounds = image.getbbox()
    if not bounds or bounds[0] == 0 or bounds[1] == 0 or bounds[2] == w or bounds[3] == h:
        raise ValueError(f"Unremoved background or clipped subject: {path.name}")
    return image.crop(bounds)


def normalize(image: Image.Image) -> Image.Image:
    scale = min(464 / image.width, 464 / image.height)
    image = image.resize((round(image.width * scale), round(image.height * scale)), Image.Resampling.NEAREST)
    canvas = Image.new("RGBA", (512, 512))
    canvas.alpha_composite(image, ((512 - image.width) // 2, 488 - image.height))
    return canvas


def font(size: int) -> ImageFont.ImageFont:
    for candidate in (
        Path("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"),
        Path("/usr/share/fonts/truetype/liberation2/LiberationSans-Regular.ttf"),
    ):
        if candidate.exists():
            return ImageFont.truetype(str(candidate), size)
    return ImageFont.load_default()


def compose(study: bool) -> None:
    board = Image.new("RGBA", (1920, 1080), "#0d1524")
    draw = ImageDraw.Draw(board)
    draw.text((48, 28), "OBJEKTE · DETAIL UND UNGEFÄHRER SPIELMASSSTAB", font=font(30), fill="#dfebf9")
    draw.text((48, 80), "Vier priorisierte Objekte · Truhenzustände sind ein Paar · keine Produktionssprites ersetzt", font=font(22), fill="#8fa9c5")
    for i, (slug, title, source, size, _kind) in enumerate(OBJECTS):
        sprite = Image.open(PROPS / f"{slug}-detail.png" if study else source).convert("RGBA")
        bounds = sprite.getbbox()
        if not bounds:
            raise ValueError(f"Empty sprite: {slug}")
        detail = sprite.crop(bounds)
        scale = min(365 / (bounds[2] - bounds[0]), 350 / (bounds[3] - bounds[1]))
        detail = sprite.crop(bounds).resize((round((bounds[2] - bounds[0]) * scale), round((bounds[3] - bounds[1]) * scale)), Image.Resampling.NEAREST)
        center = 240 + i * 480
        draw.rounded_rectangle((i * 480 + 24, 155, i * 480 + 456, 610), radius=14, fill="#172438", outline="#344b68", width=2)
        board.alpha_composite(detail, (center - detail.width // 2, 560 - detail.height))
        draw.text((i * 480 + 40, 175), title, font=font(22), fill="#e6c786")
        if not study and slug == "cargo-crate":
            source_note = "16×12 · aus dem Spielatlas"
        else:
            source_note = f"{sprite.width}×{sprite.height} · {'HD-Studie' if study else 'Original'}"
        draw.text((i * 480 + 40, 570), source_note, font=font(20), fill="#9fb7d1")
        draw.text((i * 480 + 40, 690), "MASSSTAB BEI FULL HD", font=font(22), fill="#73ccd6")
        draw.rectangle((i * 480 + 24, 745, i * 480 + 456, 1010), fill="#27313b")
        target = (size[0] * 4, size[1] * 4)
        # Both assets retain their transparent canvas, matching the renderer's draw dimensions.
        small = sprite.resize(target, Image.Resampling.NEAREST)
        board.alpha_composite(small, (center - small.width // 2, 958 - small.height))
        draw.text((i * 480 + 40, 1018), f"{size[0]}×{size[1]} Welt-px" + (" · Beispiel" if slug == "cargo-crate" else ""), font=font(20), fill="#9fb7d1")
    board.convert("RGB").save(OUT / f"objects-{'study' if study else 'original'}.webp", quality=92, method=6)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    PROPS.mkdir(parents=True, exist_ok=True)
    crate_source()
    obsolete_crate = OUT / "cargo-crate-original.png"
    if obsolete_crate.exists():
        obsolete_crate.unlink()
    for slug, _title, _original, _size, kind in OBJECTS:
        # The closed chest has already been cut out; other sources use deterministic edge flood-fill.
        source = RAW / ("chest-closed-transparent.png" if slug == "chest-closed" else f"{slug}-edited.png")
        image = strip_background(source, kind)
        normalize(image).save(PROPS / f"{slug}-detail.png", optimize=True)
        legacy = OUT / f"{slug}-detail.png"
        if legacy.exists():
            legacy.unlink()
        print(f"Prepared transparent 512×512 study: {slug}")
    compose(False)
    compose(True)


if __name__ == "__main__":
    main()
