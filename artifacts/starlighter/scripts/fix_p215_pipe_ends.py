"""2.1.5-F: Rohrenden in Kryo/Boss-Raum. Statt flacher Flansch-Kante an der Wand tauchen Rohre in ein Bodengitter ab
(Wand bleibt 1:1 Basisdeck). Lose Rohrenden mitten im Raum bekommen ebenfalls ein Gitter. Alle Farben aus der Palette.
Idempotent: Basis ist immer das Basisdeck für Wand + zuvor entfernte Flansche (Re-Run: erst fix_p214_setpiece_walls.py)."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
import p213_common as C

BASE = np.array(Image.open(C.ROOT / "assets/prod/sector1_open_deck_bg.png").convert("RGBA"))
X0, X1, Y0, Y1 = 64, 576, 76, 304
PLUM = np.array(C.PLUM)
FRAME = np.array([0x4a, 0x40, 0x46]); BAR = np.array([0x30, 0x28, 0x2c]); LIP = np.array([0x6a, 0x5c, 0x58])

# (richtung, a, b) = Läufe entlang der Wand (x-Bereich für oben/unten, y-Bereich für links)
ENDS = {
    "heal": [("bot", 459, 484), ("top", 152, 168), ("top", 174, 183), ("top", 209, 221), ("top", 414, 426), ("top", 430, 443), ("left", 234, 256)],
    "boss": [("stubL", 174, 189), ("stubL", 205, 220), ("stubR", 174, 189), ("stubR", 205, 220), ("top", 167, 180), ("top", 247, 260), ("top", 379, 392), ("top", 428, 447), ("top", 459, 472),
             ("bot", 247, 266), ("bot", 377, 393)],
}


def grate(out, d, a, b):
    a -= 1; b += 1
    if d == "top":
        out[Y0 - 3:Y0 + 1, a:b + 1] = BASE[Y0 - 3:Y0 + 1, a:b + 1]            # Flansch weg, Wand wie Basisdeck
        out[Y0 + 1, a:b + 1, :3] = PLUM
        for y in (Y0 + 2, Y0 + 3, Y0 + 4):
            for x in range(a, b + 1):
                out[y, x, :3] = BAR if (x - a) % 3 != 1 else FRAME
        out[Y0 + 5, a:b + 1, :3] = LIP
    elif d == "bot":
        out[Y1:Y1 + 4, a:b + 1] = BASE[Y1:Y1 + 4, a:b + 1]
        out[Y1 - 6, a:b + 1, :3] = PLUM
        for y in (Y1 - 5, Y1 - 4, Y1 - 3):
            for x in range(a, b + 1):
                out[y, x, :3] = BAR if (x - a) % 3 != 1 else FRAME
        out[Y1 - 2, a:b + 1, :3] = LIP
    elif d in ("stubL", "stubR"):
        x0 = 150 if d == "stubL" else 485
        out[a + 1:b, x0 - 1, :3] = PLUM
        for x in range(x0, x0 + 4):
            for y in range(a + 1, b):
                out[y, x, :3] = BAR if (y - a) % 3 != 1 else FRAME
        out[a + 1:b, x0 + 4, :3] = LIP if d == "stubR" else PLUM
        out[a + 1:b, x0 - 1 if d == "stubR" else x0 + 4, :3] = PLUM
    elif d == "left":
        out[a:b + 1, X0 - 3:X0 + 1] = BASE[a:b + 1, X0 - 3:X0 + 1]
        out[a:b + 1, X0 + 1, :3] = PLUM
        for x in (X0 + 2, X0 + 3, X0 + 4):
            for y in range(a, b + 1):
                out[y, x, :3] = BAR if (y - a) % 3 != 1 else FRAME
        out[a:b + 1, X0 + 5, :3] = LIP


def collar():
    """Heal oben rechts: Stahlrohr endet 3 px vor der Kammerplatte -> Kragen schließt die Lücke bis zur Platte (Anschluss)."""
    p = C.ROOT / "assets/prod/sector1_heal_bg.png"
    out = np.array(Image.open(p).convert("RGBA"))
    x0, y0, x1, y1 = 396.0, 118.0, 410.0, 131.0
    n = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
    for i in range(n + 1):
        t = i / n
        bx, by = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
        for k, col in enumerate((LIP, FRAME, FRAME, PLUM)):
            x, y = int(round(bx - 0.55 * k)), int(round(by + 0.85 * k))
            out[y, x, :3] = col
    Image.fromarray(out).save(p)


def main():
    for name, ends in ENDS.items():
        p = C.ROOT / f"assets/prod/sector1_{name}_bg.png"
        out = np.array(Image.open(p).convert("RGBA"))
        for d, a, b in ends:
            grate(out, d, a, b)
        Image.fromarray(out).save(p)
        print(name, len(ends), "Gitter")
    collar()


if __name__ == "__main__":
    main()
