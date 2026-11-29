"""Build the crisp native 1920x1080 STARLIGHTER shop plate from a 480x270 grid."""
from PIL import Image, ImageDraw
import random

SCALE = 4
W, H = 480, 270
im = Image.new("RGB", (W, H), "#101c27")
d = ImageDraw.Draw(im)
rng = random.Random(17)

INK = "#17232d"
INK2 = "#202f39"
STEEL = "#344752"
STEEL2 = "#435761"
STEEL_L = "#60716f"
SLATE = "#293943"
SLATE_H = "#3b4b50"
TEAL = "#47766e"
WOOD = "#906044"
WOOD_H = "#b27a50"
WOOD_L = "#d1a36c"
RUST = "#754a3b"
CREAM = "#d4c39c"
AMBER = "#e0ae5e"
CYAN = "#68c3b7"


def rect(box, fill, outline=None, width=1):
    d.rectangle(box, fill=fill, outline=outline, width=width)


def poly(points, fill, outline=None):
    d.polygon(points, fill=fill)
    if outline:
        d.line(points + [points[0]], fill=outline, width=1)


def line(points, fill, width=1):
    d.line(points, fill=fill, width=width)


# Room silhouette, edge shadow, and cool hull framing.
rect((0, 0, 479, 269), "#111e28")
rect((7, 6, 472, 263), "#24333d", outline="#0c151d")
rect((13, 11, 466, 256), "#34434a", outline="#60716c")
rect((18, 16, 462, 250), "#25343d")
rect((22, 20, 458, 247), "#34434a")

# Rear bulkhead: big readable plate rhythm; the shop has been patched, not polished.
rect((22, 20, 458, 76), "#293a43")
rect((22, 20, 458, 25), "#43535a")
for x in range(28, 456, 31):
    rect((x, 26, x + 25, 70), "#33444b", outline="#1c2c35")
    rect((x + 2, 29, x + 4, 66), "#52605e")
    rect((x + 21, 31, x + 23, 67), "#26363f")
    rect((x + 6, 30, x + 17, 32), "#3d4d51")
    for yy in (29, 66):
        rect((x + 6, yy, x + 8, yy + 2), AMBER)
rect((22, 70, 458, 77), "#202e37")
rect((22, 72, 458, 74), "#59655e")

# Exposed patched conduit and small service boxes, kept icon-like and letterless.
rect((33, 32, 96, 36), "#9b6846")
rect((33, 32, 96, 33), WOOD_L)
rect((105, 31, 143, 48), "#25343b", outline="#718078")
rect((109, 35, 139, 37), "#839082")
for x in (113, 121, 129, 137):
    rect((x, 40, x + 3, 44), "#bd8456")
rect((339, 29, 405, 33), "#b77e4e")
rect((339, 29, 405, 30), "#e0b574")
poly([(338, 33), (345, 33), (345, 42), (351, 42), (351, 46),
      (370, 46), (370, 37), (377, 37), (377, 33)], "#64716b")
rect((399, 42, 434, 58), "#26363d", outline="#64736d")
rect((403, 46, 430, 49), "#50645e")
rect((403, 52, 415, 55), "#a46b49")

# Porthole: stepped, mechanical rim and a quiet rose-black void.
for box, c in [((208, 25, 272, 70), "#1a2832"),
               ((212, 26, 268, 68), "#827c68"),
               ((216, 29, 264, 65), "#34474e"),
               ((220, 32, 260, 62), "#172936"),
               ((224, 35, 256, 59), "#542f42"),
               ((228, 38, 252, 56), "#65364a")]:
    rect(box, c)
for x, y in [(218, 32), (260, 40), (223, 63), (254, 61), (214, 48), (266, 51)]:
    rect((x, y, x + 2, y + 2), "#d0aa6c")
for x, y, c in [(231, 41, "#b75d6a"), (245, 47, "#d29b75"), (236, 53, "#91475a"),
                (249, 40, "#d1b182"), (225, 50, "#ad6670")]:
    rect((x, y, x + 1, y + 1), c)

# Back wall lamps: block-lit amber, warm pools are small and crisp.
for x in (153, 321):
    rect((x + 4, 29, x + 6, 37), "#aa7952")
    rect((x, 37, x + 14, 40), "#38464b")
    rect((x + 2, 40, x + 12, 48), AMBER)
    rect((x + 4, 40, x + 10, 42), "#f2cc7d")
    rect((x + 3, 48, x + 11, 50), "#8f664a")

# Walkable slate floor. Tile seams and wear are understated through the center.
rect((22, 78, 458, 246), "#35464c")
for y in range(80, 244, 25):
    rect((22, y, 458, y + 1), "#26363e")
    for x in range(24, 458, 31):
        rect((x, y + 2, x + 1, min(y + 24, 244)), "#293940")
        rect((x + 2, y + 2, x + 27, y + 3), "#3f5053")
        rect((x + 3, y + 22, x + 25, y + 23), "#2e4047")
        rect((x + 2, y + 4, x + 3, y + 5), "#738071")
        rect((x + 24, y + 20, x + 25, y + 21), "#75806e")

# Repair patches and scattered floor marks sit toward the edges, never the route.
for x, y, c in [(55, 144, "#594a40"), (63, 145, WOOD), (49, 151, "#6a5542"),
                (420, 163, "#655342"), (411, 164, "#796147"), (425, 170, "#5f5142"),
                (81, 210, "#687265"), (401, 211, "#4f6662")]:
    rect((x, y, x + 7, y + 4), c)
    rect((x + 1, y + 1, x + 3, y + 1), "#aa8a5b")
for x, y in [(150, 121), (344, 142), (140, 190), (356, 202), (112, 229), (371, 116)]:
    rect((x, y, x + 4, y + 1), "#53605b")
    rect((x + 1, y + 2, x + 2, y + 2), "#68736a")

# Left salvaged counter and wall-side shelves (midground).
rect((28, 76, 139, 105), "#26343a")
rect((31, 73, 137, 100), "#624a3c", outline="#17242b")
rect((31, 73, 137, 77), WOOD_H)
rect((35, 78, 132, 82), "#bd8955")
rect((38, 84, 129, 96), "#8b5c43")
rect((38, 98, 128, 102), "#473a34")
rect((34, 103, 49, 114), "#604636")
rect((118, 102, 133, 114), "#604636")
rect((35, 108, 49, 110), WOOD_L)
rect((118, 108, 133, 110), WOOD_L)
# Counter machine and salvaged odds.
rect((45, 61, 112, 73), "#665043")
rect((45, 61, 112, 64), WOOD_L)
for x in (48, 65, 83, 101):
    rect((x, 65, x + 11, 70), "#927251", outline="#3a3940")
    rect((x + 2, 66, x + 8, 67), "#d0a465")
rect((53, 69, 74, 72), "#243e45")
rect((56, 69, 69, 70), CYAN)
# Leaning broken terminal, opaque dark screen and copper casing.
poly([(85, 55), (105, 57), (107, 74), (88, 75)], "#17242c", "#7f725c")
poly([(88, 58), (102, 59), (103, 68), (90, 69)], "#274650")
rect((91, 60, 96, 61), "#6ba9a0")
rect((94, 72, 108, 74), "#be8350")
# tins, little salvage, no legible labels
for x, y, color in [(36, 67, "#9f6546"), (112, 66, "#718078"), (121, 69, "#c0925f")]:
    rect((x, y, x + 7, y + 5), color, "#303b3e")
    rect((x + 1, y + 1, x + 6, y + 1), "#d0a36c")
rect((40, 84, 48, 91), "#bb7850")
rect((41, 85, 47, 87), "#e1ad63")
rect((110, 86, 117, 93), "#657d75")

# Right-side repurposed shelving: asymmetrical with compartment silhouettes.
rect((366, 62, 444, 111), "#26343a", outline="#17242b")
rect((362, 59, 441, 64), WOOD_H)
rect((366, 81, 441, 84), WOOD)
rect((366, 103, 444, 107), "#b17b51")
for x in (369, 393, 417):
    rect((x, 65, x + 20, 79), "#59473d")
    rect((x + 2, 66, x + 18, 68), "#b08256")
    rect((x + 2, 70, x + 5, 75), "#a88861")
for x in (369, 395, 420):
    rect((x, 86, x + 18, 101), "#4b4540")
    rect((x + 2, 88, x + 15, 91), "#76624b")
    rect((x + 5, 94, x + 13, 99), "#766f5a")
# Small teal sample jar.
rect((401, 65, 407, 68), "#b8aa86")
rect((400, 68, 408, 77), "#2f6666")
rect((402, 69, 406, 74), CYAN)
rect((402, 76, 406, 78), "#9d7251")
# Stacked salvage bins tucked down the right edge.
for x, y in [(430, 119), (428, 146), (430, 174)]:
    rect((x, y, x + 25, y + 22), "#70513d", outline="#28353b")
    rect((x + 2, y + 2, x + 22, y + 5), "#ae7950")
    rect((x + 4, y + 8, x + 20, y + 10), "#4c4640")
    rect((x + 10, y + 12, x + 14, y + 19), "#8a6a4b")

# Left stock, spare crates, and a single plant make the side path feel lived in.
for x, y, w, h, accent in [(30, 119, 30, 22, "#bc8651"), (67, 119, 30, 22, "#7a956c"),
                           (28, 150, 31, 24, "#86734f"), (67, 151, 31, 24, "#b07a4f")]:
    rect((x, y, x + w, y + h), "#624937", outline="#28353a")
    rect((x + 2, y + 2, x + w - 2, y + 5), accent)
    rect((x + 4, y + 8, x + w - 4, y + 10), "#3c3b35")
    rect((x + w // 2 - 1, y + 5, x + w // 2 + 2, y + h - 2), "#946a49")
    rect((x + 4, y + h - 4, x + w - 4, y + h - 2), "#a17b52")
for x, y, leaf in [(19, 174, "#598b70"), (29, 179, "#73976b"), (39, 175, "#527d69"),
                   (27, 168, "#829e70"), (34, 185, "#577e63")]:
    rect((x, y, x + 5, y + 7), leaf)
rect((24, 188, 40, 197), "#9a6449")
rect((27, 190, 37, 192), "#c18a58")

# Tiny task lights on side walls, cast as angular pools rather than blur.
for x, y in [(25, 132), (449, 130)]:
    rect((x, y - 8, x + 5, y - 4), "#bd8550")
    rect((x - 2, y - 4, x + 7, y + 5), "#d5a85e")
    rect((x, y - 2, x + 5, y + 2), "#f0cf83")
    rect((x - 4, y + 6, x + 9, y + 7), "#826044")

# Front corners: a few cables, tool box and cloth, leaving the doorway centered.
rect((25, 208, 77, 243), "#25333c")
rect((28, 213, 72, 235), "#70503d", outline="#29343a")
rect((32, 217, 68, 220), "#b07b4b")
rect((36, 224, 63, 226), "#423e38")
rect((41, 228, 59, 232), "#9b7048")
poly([(343, 219), (365, 219), (373, 242), (342, 242)], "#33464a", "#19262e")
rect((347, 224, 364, 228), "#9f704a")
rect((350, 231, 369, 234), "#5f5b4b")
# Coiled tether, angular and game-readable.
for x, y in [(82, 220), (87, 220), (92, 223), (95, 228), (92, 232), (86, 233), (81, 230)]:
    rect((x, y, x + 4, y + 3), "#c18b55")
    rect((x + 1, y + 1, x + 3, y + 2), "#283a42")
# Foreground lip and open centered entrance.
rect((15, 246, 465, 253), "#202e37")
rect((18, 247, 193, 249), "#62716a")
rect((287, 247, 462, 249), "#62716a")
rect((192, 248, 288, 267), "#18262e")
rect((198, 251, 282, 257), "#56635f")
rect((202, 258, 278, 262), "#856044")
rect((208, 264, 272, 266), "#bd8954")
for x in (23, 451):
    rect((x, 249, x + 4, 252), AMBER)

# Hand-placed pinprick scuffs around the floor perimeter; avoid the central lane.
for i in range(80):
    x = rng.choice(list(range(27, 145)) + list(range(337, 454)))
    y = rng.randrange(112, 244)
    if rng.randrange(4) == 0:
        rect((x, y, x + 1, y), rng.choice(["#596660", "#625746", "#4b5b5b"]))

# Output exact Full-HD. Fourfold nearest-neighbor scaling preserves every pixel edge.
im.resize((W * SCALE, H * SCALE), Image.Resampling.NEAREST).save(
    "artifacts/starlighter/src/dev/spaceStationArt/station-shop-background-v2.png",
    optimize=True,
)
