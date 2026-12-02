"""2.1.5-C: Truhe = 2.1.3-Silhouette (gewölbter Deckel, 2 Messingbänder, Schloss) in Rost-Titan-Farbe + 10 Öffnungs-Frames.
Basis: Git-Stand `6c51ef1^` von v7_crate_sector1.png (4 Frames 32x40, Silhouette bleibt pixelgleich).
Deckel klappt um die Hinterkante (Draufsicht): Oberseite staucht sich Zeile für Zeile (nur ganze Pixelzeilen, keine Skalierung),
danach wächst die Deckel-Innenseite nach oben; frei werdende Fläche zeigt den Innenraum (Plum, Mint-Glimmen, Beute).
Frames: 0 zu · 1 Anticipation · 2-4 Deckel hebt · 5 Kante · 6-8 Innenseite wächst (8 = Überschwinger) · 9 offen."""
import subprocess
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
STAGE = ROOT / "assets/staging/p215"; STAGE.mkdir(parents=True, exist_ok=True)
OLD = STAGE / "crate_2_1_3.png"
if not OLD.exists():
    OLD.write_bytes(subprocess.check_output(["git", "show", "6c51ef1^:artifacts/starlighter/assets/prod/v7_crate_sector1.png"], cwd=ROOT))
old = np.array(Image.open(OLD).convert("RGBA"))[:, 0:32]

def hx(c): return np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], np.uint8)
OLIVE_L, OLIVE, OLIVE_D, OLIVE_DD = hx("#aaaa84"), hx("#8c9070"), hx("#5f624c"), hx("#444634")
BRASS_L, BRASS, BRASS_D = hx("#d6b04a"), hx("#a88a3c"), hx("#6e5a2c")
RUST, RUST_D = hx("#ae5a24"), hx("#7c4420")
MINT, MINT_L, PLUM, BONE = hx("#4de6d4"), hx("#8ef7e0"), hx("#281e22"), hx("#e6e0b8")

# Umfärben der 2.1.3-Farben (Zeichnung bleibt, nur die Rampe wechselt)
MAP = {
    "#6b4938": OLIVE_D, "#8a4f25": OLIVE, "#2a1c20": PLUM, "#8a7a3c": BRASS, "#6a5a2c": BRASS_D, "#4f382e": OLIVE_DD,
    "#b09a52": BRASS_L, "#8a5d42": OLIVE_L, "#f08a2a": MINT, "#5d4d44": OLIVE_DD,
}
rng = np.random.default_rng(215)

def recolor(f):
    out = f.copy()
    for y in range(f.shape[0]):
        for x in range(f.shape[1]):
            if f[y, x, 3]:
                out[y, x, :3] = MAP["#%02x%02x%02x" % tuple(f[y, x, :3])]
    return out

closed = recolor(old)
# Rost: wenige Pixel an Unterkante, Ecken und Deckelkante (deterministisch)
for (x, y, c) in [(4, 35, RUST), (5, 36, RUST_D), (8, 36, RUST), (22, 36, RUST_D), (26, 35, RUST), (27, 34, RUST_D), (13, 36, RUST),
                  (4, 19, RUST_D), (5, 20, RUST), (27, 19, RUST), (14, 18, RUST_D), (20, 19, RUST), (9, 33, RUST_D), (23, 31, RUST)]:
    if closed[y, x, 3] and tuple(closed[y, x, :3]) not in (tuple(PLUM), tuple(BRASS), tuple(BRASS_L)):
        closed[y, x, :3] = c

TOP0, LID0, LID1 = 17, 18, 26            # Kappe, erste/letzte Deckel-Oberseitenzeile
X0, X1 = 2, 29                           # Truhenbreite
IX0, IX1 = 6, 25                         # Innenraum-Spalten

def blank(): return np.zeros((40, 32, 4), np.uint8)

def put(img, y, x, col, a=255):
    img[y, x, :3] = col; img[y, x, 3] = a

def interior(img, glow):
    """Box-Oberseite (Innenraum) Zeilen 18..26 zwischen den Seitenwänden; glow 0..1."""
    for y in range(LID0, LID1 + 1):
        for x in range(IX0, IX1 + 1):
            put(img, y, x, PLUM)
    for x in range(IX0, IX1 + 1):
        put(img, LID0, x, OLIVE_DD)       # Hinterkante
    for y in range(LID0, LID1 + 1):
        put(img, y, IX0, OLIVE_DD); put(img, y, IX1, OLIVE_DD)
    cx, cy = 15.5, 22.0
    cells = [(x, y) for y in range(20, 25) for x in range(10, 22) if ((x - cx) / 6.0) ** 2 + ((y - cy) / 2.6) ** 2 <= 1.0]
    cells.sort(key=lambda c: ((c[0] - cx) ** 2 + 2.2 * (c[1] - cy) ** 2, c[0]))
    n = int(round(glow * len(cells)))
    for i, (x, y) in enumerate(cells[:n]):
        d = ((x - cx) / 6.0) ** 2 + ((y - cy) / 2.6) ** 2
        col = MINT_L if d < 0.18 else MINT if d < 0.6 else OLIVE_DD
        if (x * 7 + y * 3) % 11 == 0 and d < 0.8: col = BRASS_L      # Beute-Funkeln
        if (x * 5 + y * 13) % 17 == 0 and d < 0.5: col = BONE
        put(img, y, x, col)


def body_front(img):
    """Körper (Zeilen 27..37) 1:1 aus der Geschlossen-Zeichnung, plus Seitenpfosten der Oberseite."""
    img[27:38] = closed[27:38]
    for y in range(LID0, LID1 + 1):
        for x in list(range(X0, IX0)) + list(range(IX1 + 1, X1 + 1)):
            if closed[y, x, 3]:
                img[y, x] = closed[y, x]

def lid_top(img, r):
    """Deckel-Oberseite auf r Zeilen gestaucht (Zeilen-Auswahl, keine Interpolation), Hinterkante bleibt oben."""
    src_rows = list(range(TOP0, LID1 + 1))   # 10 Zeilen inkl. Kappe
    for i in range(r):
        sy = src_rows[min(len(src_rows) - 1, int(i * len(src_rows) / r))]
        y = TOP0 + i
        for x in range(32):
            if closed[sy, x, 3]:
                img[y, x] = closed[sy, x]

def lid_inner(img, h):
    """Deckel-Innenseite steht aufrecht über der Hinterkante: Zeilen (LID0-h .. LID0-1)."""
    if h <= 0: return
    top = LID0 - h
    for i in range(h):
        y = top + i
        for x in range(X0, X1 + 1):
            edge_side = x in (X0, X1)
            col = OLIVE_D
            if i == 0: col = OLIVE_L if x not in (X0, X1) else OLIVE
            elif edge_side: col = OLIVE
            elif i == h - 1: col = OLIVE_DD
            elif h >= 8 and i == h // 2: col = OLIVE_DD                 # Querstrebe
            put(img, y, x, col)
    if h >= 8:                                                         # Nieten + Rost
        for (x, y) in ((4, top + 2), (27, top + 2), (4, top + h - 3), (27, top + h - 3)):
            put(img, y, x, BRASS_L)
        put(img, top + 3, 12, RUST_D); put(img, top + 4, 13, RUST); put(img, top + h - 4, 21, RUST_D)
        put(img, top + h // 2 - 2, 15, OLIVE); put(img, top + h // 2 - 2, 16, OLIVE)  # Glanzstrich Innenseite

frames = []
spec = [  # (r Oberseite, h Innenseite, glow)
    (10, 0, 0.0), (9, 0, 0.0), (8, 0, 0.1), (6, 0, 0.25), (4, 0, 0.4), (1, 0, 0.5),
    (0, 3, 0.6), (0, 7, 0.8), (0, 13, 1.0), (0, 11, 1.0),
]
for k, (r, h, glow) in enumerate(spec):
    f = blank()
    if k == 0:
        f[:] = closed
    elif k == 1:
        f[:] = closed; f[18:27] = closed[17:26]; f[17] = 0   # Anticipation: Deckel duckt 1 px
    else:
        body_front(f)
        if k >= 2:
            interior(f, glow)
        lid_top(f, r) if r > 0 else None
        lid_inner(f, h)
    frames.append(f)

# Schmaler Plum-Kontaktstreifen unter der Truhe (wie im Original bereits in der Zeichnung vorhanden)
sheet = np.concatenate(frames, axis=1)
Image.fromarray(sheet, "RGBA").save(ROOT / "assets/prod/v7_crate_sector1.png")
Image.fromarray(sheet, "RGBA").resize((sheet.shape[1] * 4, 160), Image.NEAREST).save(STAGE / "crate_sheet_x4.png")
print("sheet", sheet.shape)
