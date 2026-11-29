"""Build the shopkeeper-reclaimed scene variant over the v2 pixel grid."""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path("artifacts/starlighter/src/dev/spaceStationArt")
SOURCE = ROOT / "station-shop-background-v2.png"
OUTPUT = ROOT / "station-shop-background-v3.png"
SCALE = 4
im = Image.open(SOURCE).convert("RGB")
if im.size != (1920, 1080):
    raise ValueError(f"Expected 1920x1080 v2 plate, got {im.size}")
d = ImageDraw.Draw(im)

INK = "#17232d"
INK2 = "#26363e"
STEEL = "#53635f"
STEEL_L = "#718077"
WOOD = "#79513d"
WOOD_M = "#a36c48"
WOOD_L = "#c18a54"
GOLD = "#deb36a"
CREAM = "#dbc99f"
CYAN = "#73c6b8"
TEAL = "#476d68"
RUST = "#934f3a"


def xy(v):
    return v * SCALE


def rect(box, fill, outline=None, width=1):
    b = tuple(xy(n) for n in box)
    d.rectangle(b, fill=fill, outline=outline, width=xy(width) if outline else 1)


def poly(points, fill, outline=None, width=1):
    pts = [(xy(x), xy(y)) for x, y in points]
    d.polygon(pts, fill=fill)
    if outline:
        d.line(pts + [pts[0]], fill=outline, width=xy(width), joint="curve")


def line(points, fill, width=1):
    d.line([(xy(x), xy(y)) for x, y in points], fill=fill, width=xy(width), joint="curve")


# Repair the left counter as a deliberately repurposed sales surface: layered
# scavenged boards, mismatched end caps, exposed fasteners and a drawer face.
rect((29, 72, 143, 79), WOOD, outline=INK)
rect((32, 72, 137, 75), WOOD_L)
rect((35, 76, 140, 79), "#654838")
rect((38, 73, 68, 76), "#d0a16a")
rect((72, 73, 105, 76), WOOD_M)
rect((108, 73, 133, 76), "#c28a57")
rect((41, 80, 132, 100), "#6c4b3a", outline="#27343a")
rect((44, 83, 81, 96), "#8b5b41")
rect((85, 83, 128, 96), "#79513d")
rect((48, 86, 77, 88), "#b67c4c")
rect((89, 86, 124, 88), "#a66e47")
rect((58, 90, 68, 92), "#d2a265")
rect((99, 90, 112, 92), "#d2a265")
rect((43, 98, 130, 102), WOOD_L)
rect((31, 78, 36, 97), "#b0804f")
rect((135, 78, 140, 97), "#b0804f")
for x, y in [(34, 77), (135, 77), (44, 80), (128, 80), (46, 98), (125, 98)]:
    rect((x, y, x + 2, y + 2), GOLD)

# A bolted scrap-steel corner repair and visible fastening plates.
rect((31, 73, 41, 79), "#65736c", outline=INK)
rect((32, 73, 38, 75), "#a5a18a")
for x, y in [(34, 76), (38, 76), (34, 80)]:
    rect((x, y, x + 1, y + 1), GOLD)
rect((126, 73, 138, 78), "#52645e", outline=INK)
rect((128, 74, 134, 75), "#b88952")
for x in (128, 135):
    rect((x, 76, x + 1, 77), GOLD)

# Small shop display plinths aligned to the existing plank/tile grid.
rect((43, 62, 73, 71), "#463a34", outline=INK)
rect((45, 62, 71, 65), "#b78653")
rect((47, 66, 69, 69), "#293c42")
rect((78, 62, 105, 71), "#463a34", outline=INK)
rect((80, 62, 103, 65), "#b78653")
rect((82, 66, 101, 69), "#293c42")
rect((109, 63, 130, 71), "#67503d", outline=INK)
rect((111, 63, 128, 65), "#d0a060")
rect((113, 66, 126, 69), "#36474a")

# Three distinct, clean-edged curios: amber coil, a sealed cyan sample and an
# angular star-metal relic. No characters, typography or readable markings.
rect((51, 55, 63, 61), "#81583f")
rect((49, 53, 65, 56), GOLD)
rect((52, 56, 62, 60), RUST)
rect((55, 56, 59, 60), "#e4b96f")
rect((84, 55, 97, 61), "#6b5642")
rect((85, 53, 96, 56), "#d5c498")
rect((87, 56, 94, 60), TEAL)
rect((88, 57, 93, 59), CYAN)
poly([(114, 60), (117, 55), (122, 53), (127, 57), (125, 61), (119, 62)], "#28383e", GOLD)
poly([(117, 58), (120, 55), (123, 57), (121, 60)], "#c58d58")
rect((54, 63, 59, 65), "#d8bd8b")
rect((89, 63, 94, 65), "#d8bd8b")
rect((117, 63, 122, 65), "#d8bd8b")

# Improvised repair station on the lower-left counter shelf: folded cloth,
# replacement plate, stubby wrench and a few chunky bolt heads.
rect((39, 84, 56, 94), "#536d69")
rect((41, 86, 54, 88), "#8aa18a")
rect((42, 90, 52, 92), "#38504e")
rect((100, 84, 122, 94), "#725440", outline=INK)
rect((103, 86, 119, 88), "#b7814e")
rect((105, 90, 117, 92), "#52615b")
line([(111, 85), (111, 82), (115, 80)], "#d1ad6d", 2)
rect((113, 79, 117, 81), "#d1ad6d")
rect((120, 87, 125, 89), "#d2b77d")
rect((122, 84, 124, 92), "#d2b77d")
rect((68, 69, 72, 71), GOLD)

# Low-profile tool tray and a spare panel remain against the wall, never in
# the central route. The tools use broad pixels that read clearly at scale.
rect((34, 178, 68, 194), "#27353b", outline=INK)
rect((37, 180, 65, 183), WOOD_M)
rect((39, 185, 63, 191), "#57473a")
line([(43, 189), (49, 185), (54, 189)], "#d4b876", 2)
rect((41, 184, 44, 188), "#d4b876")
rect((52, 184, 55, 188), "#d4b876")
line([(58, 185), (62, 189), (60, 191)], "#c28b56", 2)
rect((72, 181, 88, 190), "#6d7567", outline=INK)
rect((74, 183, 86, 185), "#c7b58a")
rect((75, 187, 84, 188), "#39494b")

# Small warm personal details: an amber hanging star charm and a repaired
# blue-green cloth pennant with a stitched-on star. Kept on wall/edge cells.
rect((277, 43, 279, 53), "#ae8657")
rect((273, 51, 283, 53), "#ae8657")
poly([(278, 52), (281, 56), (278, 61), (275, 56)], "#d7a957")
rect((277, 55, 279, 57), "#f1cd78")
rect((325, 51, 342, 67), "#536e68", outline=INK)
rect((328, 54, 339, 64), "#6e8a7b")
poly([(333, 55), (335, 59), (339, 60), (335, 61), (333, 65), (331, 61), (327, 60), (331, 59)], GOLD)
rect((326, 65, 329, 67), "#b2744e")
rect((338, 65, 341, 67), "#b2744e")
# A chipped little mug rests on the counter, adding personal occupancy.
rect((74, 55, 81, 61), "#d0c29d")
rect((75, 56, 80, 60), "#7d5c42")
rect((81, 57, 84, 60), "#d0c29d")
rect((76, 55, 79, 56), "#c8784c")

# Damage is concentrated at boundaries: missing deck tile corners, exposed
# copper wiring and a dark split seam. Center floor grid and route stay clear.
poly([(22, 202), (31, 202), (31, 211), (27, 211), (27, 217), (22, 217)], "#19262f")
rect((22, 202, 27, 205), "#80523e")
line([(20, 207), (17, 210), (18, 215), (22, 217)], "#c28b54", 2)
poly([(450, 216), (458, 216), (458, 227), (453, 227), (453, 232), (448, 232)], "#19262f")
rect((453, 217, 458, 220), "#80523e")
line([(456, 221), (461, 224), (459, 229), (453, 232)], "#bd8550", 2)
rect((22, 238, 39, 242), "#1b2931")
rect((22, 238, 34, 239), "#8c583f")
rect((446, 237, 458, 241), "#1a2730")
rect((450, 237, 458, 238), "#8d5b40")

# Grid-aligned floor scars and repaired plate seams are kept to side cells.
rect((30, 208, 35, 209), "#cc9560")
rect((39, 209, 42, 210), "#56665f")
rect((438, 210, 442, 211), "#56665f")
rect((444, 208, 449, 209), "#cc9560")

im.save(OUTPUT, optimize=True)
print(f"Wrote {OUTPUT} ({im.width}x{im.height})")
