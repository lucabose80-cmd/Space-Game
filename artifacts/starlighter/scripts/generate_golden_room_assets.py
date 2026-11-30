#!/usr/bin/env python3
"""Create editable hand-pixelled placeholder art for the Golden Room.

These are deliberate low-resolution pixel clusters, not scaled vector rectangles.
All character sheets use the exact cell sizes declared in data/animations.json.
"""

from __future__ import annotations

import json
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "prod"
PALETTE = json.loads((ROOT / "data" / "palettes" / "captain.json").read_text())
C = PALETTE["colors"]
INK, DEEP, STEEL, LIGHT_STEEL = C[0], C[1], C[2], C[3]
RUST_DARK, ORANGE, ORANGE_LIGHT, HIGHLIGHT = C[4], C[5], C[6], C[7]
BRASS_DARK, BRASS, BRASS_LIGHT = C[8], C[9], C[10]
TEAL_DARK, TEAL, TEAL_LIGHT, VISOR = C[11], C[12], C[13], C[14]


def save(image: Image.Image, name: str) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    image.save(OUT / name)


def polygon(draw: ImageDraw.ImageDraw, points: list[tuple[int, int]], fill: str, outline: str = INK) -> None:
    draw.polygon(points, fill=fill, outline=outline)


def captain_frame(direction: str, state: str, frame: int) -> Image.Image:
    image = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
    d = ImageDraw.Draw(image)
    bob = (frame // 2) % 2 if state == "idle" else (frame % 2 if state == "walk" else 0)
    step = (-1, 0, 1, 0, -1, 0)[frame % 6] if state == "walk" else 0
    dash = state == "dash"
    y = 7 + bob

    # The closed pack reads as salvage equipment, never exposed skin.
    if direction == "right":
        polygon(d, [(11, y + 16), (18, y + 14), (22, y + 18), (21, y + 31), (13, y + 30)], DEEP)
        d.rectangle((13, y + 17, 16, y + 27), fill=BRASS_DARK)
        polygon(d, [(19, y + 17), (29, y + 15), (36, y + 20), (35, y + 31), (25, y + 35), (18, y + 29)], ORANGE)
        polygon(d, [(21, y + 20), (29, y + 18), (33, y + 21), (31, y + 25), (22, y + 27)], ORANGE_LIGHT)
        polygon(d, [(24, y + 3), (33, y + 5), (37, y + 11), (35, y + 18), (29, y + 21), (22, y + 17), (20, y + 10)], LIGHT_STEEL)
        d.line([(23, y + 5), (30, y + 4), (35, y + 9)], fill=HIGHLIGHT)
        polygon(d, [(31, y + 9), (37, y + 11), (35, y + 15), (29, y + 15)], TEAL)
        d.line([(32, y + 10), (36, y + 11)], fill=VISOR, width=2)
        d.rectangle((23, y + 17, 26, y + 20), fill=BRASS_LIGHT)
        d.line([(27, y + 29), (33, y + 31), (32 + step, 39)], fill=INK, width=5)
        d.line([(27, y + 29), (33, y + 31), (32 + step, 39)], fill=ORANGE, width=3)
        d.line([(24, y + 29), (20, y + 34), (20 - step, 40)], fill=INK, width=5)
        d.line([(24, y + 29), (20, y + 34), (20 - step, 40)], fill=RUST_DARK, width=3)
        d.line([(31 + step, 39), (35 + step, 40)], fill=INK, width=4)
        d.line([(19 - step, 40), (23 - step, 41)], fill=INK, width=4)
    elif direction == "up":
        polygon(d, [(13, y + 15), (19, y + 14), (22, y + 19), (21, y + 31), (12, y + 29)], DEEP)
        d.rectangle((14, y + 17, 19, y + 26), fill=BRASS_DARK)
        d.rectangle((15, y + 19, 18, y + 23), fill=TEAL_DARK)
        polygon(d, [(19, y + 18), (29, y + 17), (34, y + 21), (32, y + 32), (24, y + 34), (17, y + 29)], RUST_DARK)
        polygon(d, [(22, y + 20), (29, y + 19), (31, y + 23), (29, y + 28), (22, y + 27)], ORANGE)
        polygon(d, [(17, y + 4), (29, y + 2), (36, y + 7), (37, y + 15), (32, y + 20), (22, y + 18), (16, y + 13)], LIGHT_STEEL)
        polygon(d, [(20, y + 5), (29, y + 4), (34, y + 8), (33, y + 11), (22, y + 12)], STEEL)
        d.line([(19, y + 6), (27, y + 4), (33, y + 7)], fill=HIGHLIGHT)
        d.rectangle((23, y + 14, 29, y + 17), fill=BRASS)
        d.line([(25, y + 28), (21 + step, y + 34), (20 + step, 40)], fill=INK, width=5)
        d.line([(25, y + 28), (21 + step, y + 34), (20 + step, 40)], fill=ORANGE, width=3)
        d.line([(29, y + 29), (33 - step, y + 34), (34 - step, 40)], fill=INK, width=5)
        d.line([(29, y + 29), (33 - step, y + 34), (34 - step, 40)], fill=RUST_DARK, width=3)
        d.line([(19 + step, 40), (23 + step, 41)], fill=INK, width=4)
        d.line([(33 - step, 40), (37 - step, 41)], fill=INK, width=4)
    else:
        # Down-facing 3/4 view; opaque visor and sealed collar cover the entire face.
        polygon(d, [(9, y + 16), (17, y + 14), (21, y + 18), (20, y + 31), (11, y + 30)], DEEP)
        d.rectangle((11, y + 18, 15, y + 27), fill=BRASS_DARK)
        d.rectangle((12, y + 20, 15, y + 24), fill=TEAL_DARK)
        polygon(d, [(17, y + 18), (24, y + 15), (33, y + 17), (38, y + 23), (34, y + 32), (25, y + 35), (17, y + 30)], ORANGE)
        polygon(d, [(21, y + 20), (26, y + 18), (33, y + 20), (34, y + 24), (27, y + 28), (21, y + 25)], ORANGE_LIGHT)
        d.line([(22, y + 21), (27, y + 20), (31, y + 21)], fill=HIGHLIGHT, width=2)
        d.rectangle((24, y + 28, 29, y + 31), fill=BRASS)
        polygon(d, [(17, y + 3), (28, y + 2), (36, y + 7), (37, y + 14), (32, y + 20), (21, y + 19), (15, y + 13)], LIGHT_STEEL)
        polygon(d, [(18, y + 5), (27, y + 4), (33, y + 8), (31, y + 11), (20, y + 11)], STEEL)
        d.line([(19, y + 5), (28, y + 4), (33, y + 7)], fill=HIGHLIGHT)
        polygon(d, [(19, y + 11), (33, y + 10), (35, y + 14), (31, y + 17), (22, y + 16)], TEAL_DARK)
        d.line([(21, y + 12), (31, y + 12), (33, y + 13)], fill=VISOR, width=2)
        d.point((20, y + 17), fill=BRASS_LIGHT)
        d.line([(23, y + 29), (18, y + 34), (18 + step, 40)], fill=INK, width=5)
        d.line([(23, y + 29), (18, y + 34), (18 + step, 40)], fill=RUST_DARK, width=3)
        d.line([(30, y + 29), (35, y + 34), (35 - step, 40)], fill=INK, width=5)
        d.line([(30, y + 29), (35, y + 34), (35 - step, 40)], fill=ORANGE, width=3)
        d.line([(17 + step, 40), (22 + step, 41)], fill=INK, width=4)
        d.line([(34 - step, 40), (39 - step, 41)], fill=INK, width=4)

    if dash:
        # Thruster plume and shoulder silhouette are pixel clusters, not a rotated sprite.
        d.polygon([(12, 30), (16, 31), (13, 36), (7, 39), (10, 34)], fill=TEAL_DARK)
        d.polygon([(10, 34), (13, 35), (10, 38)], fill=TEAL_LIGHT)
        d.line([(11, 28), (15, 28)], fill=HIGHLIGHT)
    return image


def create_captain() -> None:
    rows = [
        ("idle", "down", 4), ("idle", "up", 4), ("idle", "right", 4),
        ("walk", "down", 6), ("walk", "up", 6), ("walk", "right", 6),
        ("dash", "down", 6), ("dash", "up", 6), ("dash", "right", 6),
    ]
    sheet = Image.new("RGBA", (6 * 48, len(rows) * 48), (0, 0, 0, 0))
    for row, (state, direction, frames) in enumerate(rows):
        for frame in range(frames):
            sheet.alpha_composite(captain_frame(direction, state, frame), (frame * 48, row * 48))
    save(sheet, "captain.png")


def alien_frame(state: str, frame: int) -> Image.Image:
    image = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
    d = ImageDraw.Draw(image)
    bob = (frame // 2) % 2
    wobble = (-1, 0, 1, 0, -1, 0)[frame % 6]
    if state == "death":
        d.ellipse((13, 33 + frame % 2, 35, 40), fill=(21, 24, 40, 110))
        d.polygon([(11, 28), (17, 22), (28, 23), (36, 28), (32, 34), (18, 35)], fill=DEEP, outline=INK)
        d.line([(14, 31), (9, 35), (7, 38)], fill=INK, width=3)
        d.line([(32, 31), (38, 34), (41, 37)], fill=INK, width=3)
        if frame < 3:
            d.line([(21, 27), (24, 24), (27, 27)], fill="#FFFFFF", width=2)
        return image

    leg_color = "#31404A"
    for side in (-1, 1):
        d.line([(20, 27 + bob), (15 + side * wobble, 31 + bob), (12 + side * wobble, 36)], fill=INK, width=4)
        d.line([(20, 27 + bob), (15 + side * wobble, 31 + bob), (12 + side * wobble, 36)], fill=leg_color, width=2)
        d.line([(29, 27 + bob), (34 - side * wobble, 31 + bob), (37 - side * wobble, 36)], fill=INK, width=4)
        d.line([(29, 27 + bob), (34 - side * wobble, 31 + bob), (37 - side * wobble, 36)], fill=leg_color, width=2)
    polygon(d, [(12, 18 + bob), (17, 12 + bob), (29, 11 + bob), (36, 17 + bob), (34, 27 + bob), (27, 32 + bob), (16, 29 + bob)], DEEP)
    polygon(d, [(15, 18 + bob), (19, 14 + bob), (28, 13 + bob), (33, 18 + bob), (30, 25 + bob), (23, 28 + bob), (17, 25 + bob)], TEAL_DARK)
    polygon(d, [(18, 15 + bob), (25, 13 + bob), (30, 16 + bob), (28, 20 + bob), (21, 21 + bob)], TEAL)
    d.point((21, 19 + bob), fill=VISOR)
    d.point((29, 18 + bob), fill="#E17455" if state == "telegraph" else ORANGE_LIGHT)
    d.line([(18, 26 + bob), (25, 28 + bob), (31, 24 + bob)], fill=TEAL_LIGHT, width=2)
    polygon(d, [(12, 19 + bob), (7, 23 + bob), (11, 25 + bob), (16, 23 + bob)], "#31404A")
    polygon(d, [(33, 19 + bob), (40, 21 + bob), (38, 25 + bob), (32, 24 + bob)], "#31404A")
    d.point((9, 22 + bob), fill=TEAL_LIGHT)
    d.point((39, 22 + bob), fill=TEAL_LIGHT)
    if state == "telegraph":
        d.line([(11, 10), (16, 6), (20, 10)], fill="#E17455", width=2)
        d.point((35, 9), fill="#FFFFFF")
        d.point((37, 11), fill="#E17455")
    elif state == "attack":
        d.line([(35, 22), (41, 16), (43, 12)], fill=TEAL_LIGHT, width=3)
        d.point((43, 12), fill="#D9FCFF")
    return image


def create_alien() -> None:
    states = [("idle", 4), ("move", 6), ("telegraph", 3), ("attack", 4), ("death", 6)]
    sheet = Image.new("RGBA", (6 * 48, len(states) * 48), (0, 0, 0, 0))
    for row, (state, frames) in enumerate(states):
        for frame in range(frames):
            sheet.alpha_composite(alien_frame(state, frame), (frame * 48, row * 48))
    save(sheet, "alien.png")


def create_vfx() -> None:
    slash = Image.new("RGBA", (6 * 64, 64), (0, 0, 0, 0))
    for frame in range(6):
        d = ImageDraw.Draw(slash)
        x = frame * 64
        growth = frame + 1
        points = [(x + 11, 49), (x + 21, 35 - growth), (x + 32, 15 - growth), (x + 42, 9), (x + 36, 30 + growth), (x + 24, 47)]
        d.line(points, fill=TEAL_DARK, width=7)
        d.line([(px, py - 1) for px, py in points], fill=TEAL_LIGHT, width=3)
        if frame in (1, 2, 3):
            d.line([(x + 29, 27), (x + 39, 13)], fill="#D9FCFF", width=2)
        d.point((x + 17 + frame * 3, 19), fill=VISOR)
    save(slash, "plasma_slash.png")

    shield = Image.new("RGBA", (4 * 64, 64), (0, 0, 0, 0))
    for frame in range(4):
        d = ImageDraw.Draw(shield)
        x = frame * 64
        inset = frame % 2
        d.arc((x + 9 + inset, 8, x + 55 - inset, 57), 198, 342, fill=(54, 227, 235, 235), width=3)
        d.arc((x + 13 + inset, 12, x + 51 - inset, 53), 204, 338, fill=(44, 166, 181, 180), width=2)
        d.line([(x + 14, 44), (x + 23, 53), (x + 32, 56), (x + 42, 53), (x + 50, 44)], fill=(107, 227, 235, 150), width=2)
        d.point((x + 12, 31 + frame % 3), fill=(217, 252, 255, 230))
        d.point((x + 51, 28 - frame % 3), fill=(217, 252, 255, 210))
    save(shield, "shield.png")

    dust = Image.new("RGBA", (4 * 32, 24), (0, 0, 0, 0))
    for frame in range(4):
        d = ImageDraw.Draw(dust)
        x = frame * 32
        spread = frame * 2
        alpha = max(50, 190 - frame * 42)
        d.ellipse((x + 12 - spread, 13 - frame, x + 20 + spread, 19 + frame), fill=(44, 166, 181, alpha))
        d.point((x + 10 - spread, 15), fill=(107, 227, 235, alpha))
        d.point((x + 21 + spread, 14), fill=(201, 91, 34, alpha))
    save(dust, "dash_dust.png")


def create_room_art() -> None:
    room = Image.new("RGBA", (640, 360), "#202638")
    d = ImageDraw.Draw(room)
    floor_colors = ["#293246", "#333E52", "#3D4A5D", "#31404A", "#374254"]
    # Orthogonal 40x22 grid. Each panel has a quiet material variation and a
    # few crisp seams/bolts so repeated tiles do not look like flat rectangles.
    for row in range(22):
        for col in range(40):
            x, y = col * 16, 4 + row * 16
            base = floor_colors[(col * 3 + row * 5 + (col // 4)) % len(floor_colors)]
            d.rectangle((x, y, x + 15, y + 15), fill=base)
            if (col + row * 2) % 5 == 0:
                d.line([(x + 2, y + 3), (x + 13, y + 3)], fill="#465163")
                d.line([(x + 2, y + 4), (x + 11, y + 4)], fill="#333E52")
                d.point((x + 3, y + 12), fill="#586779")
                d.point((x + 12, y + 12), fill="#202638")
            elif (col * 7 + row) % 11 == 0:
                d.rectangle((x + 4, y + 5, x + 11, y + 10), outline="#293246")
                d.line([(x + 5, y + 7), (x + 10, y + 7)], fill="#4A586A")
            else:
                d.point((x + 2, y + 13), fill="#465163")
                d.point((x + 13, y + 2), fill="#293246")
    # Upper bulkhead and lower deck lip: three-quarter top-down wall faces.
    d.rectangle((0, 0, 639, 3), fill="#141828")
    d.rectangle((0, 4, 639, 21), fill="#293246")
    d.line([(0, 21), (639, 21)], fill="#586779", width=2)
    for x in range(16, 640, 64):
        d.rectangle((x, 7, x + 39, 17), fill="#202638", outline="#141828")
        d.line([(x + 3, 9), (x + 35, 9)], fill="#3D4A5D")
        d.point((x + 4, 15), fill="#776247")
        d.point((x + 35, 15), fill="#776247")
    for side in (0, 624):
        d.rectangle((side, 22, side + 15, 338), fill="#202638")
        d.line([(side + (14 if side == 0 else 1), 22), (side + (14 if side == 0 else 1), 338)], fill="#586779", width=2)
        for y in range(42, 330, 48):
            d.rectangle((side + 3, y, side + 11, y + 20), fill="#293246", outline="#141828")
            d.point((side + 7, y + 4), fill="#776247")
    d.rectangle((0, 339, 639, 359), fill="#202638")
    d.line([(0, 339), (639, 339)], fill="#586779", width=2)
    for x in range(20, 640, 48):
        d.line([(x, 344), (x + 22, 344)], fill="#333E52", width=2)
        d.point((x + 2, 352), fill="#776247")
    # Small cable channels and bio-cyan embedded deck marks.
    d.line([(64, 68), (128, 68), (128, 76)], fill="#31404A", width=2)
    d.line([(512, 86), (560, 86), (560, 102)], fill="#31404A", width=2)
    d.line([(272, 308), (368, 308)], fill="#465163", width=2)
    for px, py in ((92, 72), (548, 88), (320, 321)):
        d.point((px, py), fill="#25848A")
        d.point((px + 1, py), fill="#36A7A6")
    save(room, "golden_room_base.png")

    pit = Image.new("RGBA", (64, 48), (0, 0, 0, 0))
    p = ImageDraw.Draw(pit)
    polygon(p, [(3, 5), (13, 2), (55, 3), (61, 10), (60, 37), (51, 45), (10, 43), (2, 36)], "#202638")
    polygon(p, [(7, 9), (16, 6), (50, 7), (56, 13), (55, 34), (48, 40), (14, 39), (7, 33)], "#141828")
    p.line([(10, 8), (18, 5), (48, 6)], fill="#586779", width=2)
    p.line([(8, 33), (14, 39), (46, 40)], fill="#3D4A5D", width=2)
    p.line([(14, 11), (18, 10), (22, 11)], fill="#31404A")
    p.line([(43, 35), (47, 33)], fill="#31404A")
    p.point((18, 14), fill="#293246")
    p.point((45, 30), fill="#202638")
    save(pit, "pit.png")

    door_h = Image.new("RGBA", (64, 48), (0, 0, 0, 0))
    dh = ImageDraw.Draw(door_h)
    polygon(dh, [(2, 45), (2, 12), (10, 3), (54, 3), (62, 12), (62, 45)], "#141828")
    polygon(dh, [(7, 45), (7, 14), (13, 7), (51, 7), (57, 14), (57, 45)], "#465163")
    dh.rectangle((14, 12, 49, 40), fill="#202638", outline="#141828")
    dh.rectangle((18, 15, 45, 38), fill="#293246")
    dh.line([(20, 17), (43, 17)], fill="#586779", width=2)
    dh.line([(20, 35), (43, 35)], fill="#3D4A5D")
    dh.rectangle((10, 16, 12, 32), fill="#1C626B")
    dh.rectangle((52, 16, 54, 32), fill="#1C626B")
    dh.line([(10, 19), (10, 27)], fill="#61CBC0", width=2)
    dh.line([(53, 19), (53, 27)], fill="#61CBC0", width=2)
    dh.rectangle((27, 10, 36, 12), fill="#776247")
    save(door_h, "door_h.png")

    door_v = Image.new("RGBA", (48, 64), (0, 0, 0, 0))
    dv = ImageDraw.Draw(door_v)
    polygon(dv, [(3, 4), (35, 4), (45, 12), (45, 52), (35, 60), (3, 60)], "#141828")
    polygon(dv, [(7, 9), (34, 9), (40, 14), (40, 50), (34, 55), (7, 55)], "#465163")
    dv.rectangle((10, 15, 36, 49), fill="#202638", outline="#141828")
    dv.rectangle((13, 19, 33, 45), fill="#293246")
    dv.line([(15, 21), (30, 21)], fill="#586779", width=2)
    dv.rectangle((13, 11, 22, 13), fill="#776247")
    dv.line([(9, 19), (9, 29)], fill="#61CBC0", width=2)
    dv.line([(39, 35), (39, 45)], fill="#25848A", width=2)
    save(door_v, "door_v.png")

    reactor = Image.new("RGBA", (32, 48), (0, 0, 0, 0))
    r = ImageDraw.Draw(reactor)
    polygon(r, [(4, 43), (3, 12), (8, 5), (24, 5), (29, 12), (28, 43)], "#141828")
    polygon(r, [(7, 40), (7, 13), (10, 9), (22, 9), (25, 13), (25, 40)], "#465163")
    r.rectangle((10, 14, 22, 34), fill="#202638", outline="#141828")
    r.polygon([(13, 29), (13, 19), (16, 15), (19, 19), (19, 29), (16, 33)], fill="#1C626B", outline=INK)
    r.line([(15, 24), (16, 19), (17, 24)], fill="#A2E5D4", width=2)
    r.line([(5, 17), (8, 17)], fill="#AD8A50", width=2)
    r.line([(24, 17), (27, 17)], fill="#AD8A50", width=2)
    r.rectangle((11, 37, 21, 39), fill="#776247")
    save(reactor, "reactor.png")

    crate = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    c = ImageDraw.Draw(crate)
    polygon(c, [(3, 7), (8, 3), (27, 3), (30, 7), (29, 27), (24, 30), (5, 29), (2, 25)], "#141828")
    polygon(c, [(6, 8), (10, 6), (24, 6), (27, 9), (26, 24), (23, 26), (7, 25), (5, 22)], "#70483A")
    c.line([(8, 9), (23, 9)], fill="#AD8A50", width=2)
    c.line([(8, 11), (8, 22)], fill="#8A5942", width=2)
    c.line([(24, 11), (24, 22)], fill="#563B32", width=2)
    c.line([(9, 23), (22, 23)], fill="#A56B49", width=2)
    c.line([(11, 13), (20, 13), (21, 18), (11, 18), (11, 13)], fill="#8F7044", width=2)
    c.rectangle((14, 16, 18, 18), fill="#E5C165")
    c.point((5, 8), fill="#AD8A50")
    c.point((26, 24), fill="#563B32")
    save(crate, "crate.png")

    broken = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    b = ImageDraw.Draw(broken)
    polygon(b, [(3, 24), (7, 18), (14, 20), (17, 13), (22, 18), (28, 16), (29, 27), (8, 29)], "#141828")
    polygon(b, [(7, 23), (10, 20), (15, 23), (18, 16), (22, 21), (26, 19), (26, 25), (9, 26)], "#70483A")
    b.line([(14, 22), (12, 26), (16, 28)], fill="#AD8A50", width=2)
    b.line([(21, 22), (24, 26)], fill="#8A5942", width=2)
    save(broken, "broken_crate.png")

    projectile = Image.new("RGBA", (12, 12), (0, 0, 0, 0))
    q = ImageDraw.Draw(projectile)
    q.polygon([(6, 0), (10, 4), (11, 7), (7, 11), (4, 10), (1, 6), (3, 3)], fill="#1C626B", outline=INK)
    q.polygon([(6, 2), (8, 4), (8, 7), (6, 9), (4, 7), (4, 4)], fill="#61CBC0")
    q.point((6, 4), fill="#D9FCFF")
    save(projectile, "projectile.png")

    shadow = Image.new("RGBA", (32, 12), (0, 0, 0, 0))
    s = ImageDraw.Draw(shadow)
    s.ellipse((3, 2, 28, 10), fill=(20, 24, 40, 94))
    s.ellipse((7, 4, 24, 9), fill=(20, 24, 40, 100))
    save(shadow, "oval_shadow.png")

    # Smooth radial alpha is deliberately isolated to the native-resolution light layer.
    glow = Image.new("RGBA", (128, 128), (255, 255, 255, 0))
    g = glow.load()
    center = 63.5
    for y in range(128):
        for x in range(128):
            distance = ((x - center) ** 2 + (y - center) ** 2) ** 0.5 / 64
            alpha = int(max(0, 1 - distance) ** 2.4 * 176)
            g[x, y] = (255, 255, 255, alpha)
    save(glow, "light_glow.png")


if __name__ == "__main__":
    create_captain()
    create_alien()
    create_vfx()
    create_room_art()
