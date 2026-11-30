#!/usr/bin/env python3
"""Crop AI-drawn poses, remove exterior white, and build native pixel strips."""
import hashlib
import json
from pathlib import Path
import statistics
from PIL import Image, ImageChops, ImageDraw, ImageOps

ROOT = Path(__file__).resolve().parents[3]
SOURCE = ROOT / "generated-artifacts/newgame-animation"
DEST = ROOT / "artifacts/starlighter/public/art/newgame/animation"
DIRECTIONS = ("down", "up", "right", "left")
ACTIONS = ("idle", "walk", "roll")
WIDTH, HEIGHT = 48, 64
PALETTE = [
    "#171628", "#25263a", "#34394c", "#4b4d5b", "#6d7279", "#a2a5a1",
    "#6b3225", "#984024", "#bd5428", "#e17a32", "#f0a64d", "#e6bd77",
    "#173b48", "#205563", "#2b7884", "#49989b", "#80b6b0", "#ced9c8",
]


def exterior_cutout(cell):
    """Remove only bright pixels connected to the outside of this cell."""
    rgb = cell.convert("RGB")
    channels = rgb.split()
    minimum = ImageChops.darker(ImageChops.darker(channels[0], channels[1]), channels[2])
    candidate = minimum.point(lambda value: 255 if value >= 220 else 0)
    w, h = candidate.size
    # Each generated sprite is isolated. Seed every edge to handle separated gutters.
    for x in range(w):
        for y in (0, h - 1):
            if candidate.getpixel((x, y)) == 255:
                ImageDraw.floodfill(candidate, (x, y), 128, thresh=0)
    for y in range(h):
        for x in (0, w - 1):
            if candidate.getpixel((x, y)) == 255:
                ImageDraw.floodfill(candidate, (x, y), 128, thresh=0)
    alpha = candidate.point(lambda value: 0 if value == 128 else 255)
    # Ignore tiny JPEG islands; all meaningful body pieces remain connected or close.
    dark = minimum.point(lambda value: 255 if value < 180 else 0)
    bbox = dark.getbbox()
    if not bbox:
        raise ValueError("Empty sprite cell")
    rgba = rgb.convert("RGBA")
    rgba.putalpha(alpha)
    return rgba.crop(bbox)


def read_cells(action, direction):
    count = 6 if action == "idle" else 8
    cols = count // 2
    image = Image.open(SOURCE / f"{action}-{direction}-raw.jpg").convert("RGB")
    cells = []
    for index in range(count):
        col, row = index % cols, index // cols
        crop = image.crop((round(col * image.width / cols),
                           round(row * image.height / 2),
                           round((col + 1) * image.width / cols),
                           round((row + 1) * image.height / 2)))
        cells.append(exterior_cutout(crop))
    return cells


def palette_image():
    colors = [tuple(bytes.fromhex(value.lstrip("#"))) for value in PALETTE]
    palette = Image.new("P", (1, 1))
    flattened = [part for color in colors for part in color]
    # Fill unused slots with the outline color, not black (which would add color 19).
    palette.putpalette(flattened + list(colors[0]) * (256 - len(colors)))
    return palette


def main():
    DEST.mkdir(parents=True, exist_ok=True)
    palette = palette_image()
    manifest = {
        "version": 1, "cellWidth": WIDTH, "cellHeight": HEIGHT,
        "anchor": {"x": 24, "y": 60}, "scale": 3, "clips": {},
        "provenance": {
            "provider": "Google AI Studio / Gemini API",
            "model": "gemini-nano-banana-2.1",
            "status": "unapproved-animation-study",
            "frameOrigin": "66 direct AI poses plus 22 horizontally mirrored left-facing versions of the AI right-facing clips; 88 playback frames.",
            "processing": "Exterior flood-fill, uniform per-clip scaling, fixed palette, nearest-neighbor raster; left-facing clips mirror right-facing clips.",
            "directAiPoses": 66, "mirroredLeftPoses": 22,
            "reference": "User screenshot: idle 4–6, walk 6–8, roll 4–10 frames.",
        },
    }
    contact = Image.new("RGB", (8 * WIDTH * 3, 12 * HEIGHT * 3), "#252434")
    for row, (action, direction) in enumerate(
            (a, d) for a in ACTIONS for d in DIRECTIONS):
        source_direction = "right" if direction == "left" else direction
        frames = read_cells(action, source_direction)
        # One scale for the entire clip, not independent resizing of each pose.
        # A roll may occupy more width, but is never stretched into an upright body.
        normal_height = statistics.median(frame.height for frame in frames)
        factor = min(44 / normal_height, 44 / max(frame.width for frame in frames),
                     52 / max(frame.height for frame in frames))
        strip = Image.new("RGBA", (WIDTH * len(frames), HEIGHT), (0, 0, 0, 0))
        hashes = []
        bounds = []
        for index, frame in enumerate(frames):
            size = (max(1, round(frame.width * factor)), max(1, round(frame.height * factor)))
            small = frame.resize(size, Image.Resampling.NEAREST)
            alpha = small.getchannel("A").point(lambda value: 255 if value >= 128 else 0)
            rgb = small.convert("RGB").quantize(palette=palette, dither=Image.Dither.NONE).convert("RGBA")
            rgb.putalpha(alpha)
            # Common foot baseline, no fractional scaling, same canvas for every pose.
            x = (WIDTH - small.width) // 2
            y = 60 - small.height
            cell = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
            cell.alpha_composite(rgb, (x, y))
            if direction == "left":
                cell = ImageOps.mirror(cell)
            bounds.append(list(cell.getbbox() or (0, 0, 0, 0)))
            hashes.append(hashlib.sha256(cell.tobytes()).hexdigest())
            strip.alpha_composite(cell, (index * WIDTH, 0))
            enlarged = cell.resize((WIDTH * 3, HEIGHT * 3), Image.Resampling.NEAREST)
            contact.paste(enlarged, (index * WIDTH * 3, row * HEIGHT * 3), enlarged)
        if len(set(hashes)) != len(hashes):
            raise ValueError(f"{action}-{direction}: duplicate raster poses")
        name = f"{action}-{direction}"
        file = DEST / f"{name}.png"
        strip.save(file, optimize=True)
        receipt = json.loads((SOURCE / f"{action}-{source_direction}-receipt.json").read_text())
        manifest["clips"][name] = {
            "url": f"art/newgame/animation/{name}.png",
            "frames": len(frames), "fps": 8 if action == "idle" else (12 if action == "walk" else 20),
            "loop": action != "roll", "frameHashes": hashes, "bounds": bounds,
            "sourceSha256": receipt["sourceSha256"],
            "sourceDirection": source_direction, "mirrored": direction == "left",
        }
        print(f"Prepared {name}: {len(frames)} distinct poses, {file.stat().st_size} bytes")
    (DEST / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
    contact.save(SOURCE / "all-poses-contact.png")
    print("Prepared 88 playback frames: 66 direct AI poses and 22 mirrored left poses.")


if __name__ == "__main__":
    main()
