"""2.1.4-I: Spezialdecks (heal/boss/camp): alles AUSSERHALB des Bodenrechtecks kommt 1:1 aus dem Basisdeck (Wand, Sockelleiste, Trim) —
keine Rohr-/Objektpixel mehr über der Wand. Rohre enden an einem kurzen Flansch (Wanddurchführung) direkt auf der Sockelleiste.
Idempotent: kann mehrfach laufen (Basis bleibt Referenz)."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
import p213_common as C

BASE = np.array(Image.open(C.ROOT / "assets/prod/sector1_open_deck_bg.png").convert("RGBA"))
X0, X1, Y0, Y1 = 64, 576, 76, 304
PLUM = np.array(C.PLUM)

def runs(vec):
    idx = np.nonzero(vec)[0]; res = []
    if len(idx) == 0: return res
    s = p = idx[0]
    for v in idx[1:]:
        if v != p + 1: res.append((s, p)); s = v
        p = v
    res.append((s, p)); return res

def fix(name):
    p = C.ROOT / f"assets/prod/sector1_{name}_bg.png"
    deck = np.array(Image.open(p).convert("RGBA"))
    obj = np.abs(deck[..., :3].astype(int) - BASE[..., :3].astype(int)).sum(2) > 40
    inside = np.zeros_like(obj); inside[Y0:Y1, X0:X1] = True
    out = deck.copy()
    out[~inside] = BASE[~inside]                       # Wand/Trim/Leiste wieder pixelgleich zum Basisdeck
    def collar(px_med, lo, hi, y_or_x, axis, side):
        pass
    # Flansche: je Rohrlauf an der Bodenkante (nur schmale Läufe <= 14 px; breite Objekte wie die Kapsel bleiben unberührt)
    for (a, b) in runs(obj[Y0 + 1:Y0 + 4, :].any(0)):                         # oben
        if b - a + 1 > 14 or a < X0 or b >= X1: continue
        med = np.median(deck[Y0 + 1:Y0 + 8, a:b + 1, :3].reshape(-1, 3), axis=0)
        for k, (dy, f) in enumerate(((-3, 1.25), (-2, 1.1), (-1, 0.85))):
            out[Y0 + dy, a - 1:b + 2, :3] = np.clip(med * f, 0, 255).astype(np.uint8)
        out[Y0 - 0, a - 1:b + 2, :3] = PLUM
    for (a, b) in runs(obj[Y1 - 4:Y1 - 1, :].any(0)):                         # unten
        if b - a + 1 > 14 or a < X0 or b >= X1: continue
        med = np.median(deck[Y1 - 8:Y1 - 1, a:b + 1, :3].reshape(-1, 3), axis=0)
        for dy, f in ((0, 1.2), (1, 1.0), (2, 0.8)):
            out[Y1 + dy, a - 1:b + 2, :3] = np.clip(med * f, 0, 255).astype(np.uint8)
        out[Y1 + 3, a - 1:b + 2, :3] = PLUM
    for (a, b) in runs(obj[:, X0 + 1:X0 + 4].any(1)):                         # links
        if b - a + 1 > 14 or a < Y0 or b >= Y1: continue
        med = np.median(deck[a:b + 1, X0 + 1:X0 + 8, :3].reshape(-1, 3), axis=0)
        for dx, f in ((-3, 1.25), (-2, 1.1), (-1, 0.85)):
            out[a - 1:b + 2, X0 + dx, :3] = np.clip(med * f, 0, 255).astype(np.uint8)
        out[a - 1:b + 2, X0, :3] = PLUM
    for (a, b) in runs(obj[:, X1 - 4:X1 - 1].any(1)):                         # rechts
        if b - a + 1 > 14 or a < Y0 or b >= Y1: continue
        med = np.median(deck[a:b + 1, X1 - 8:X1 - 1, :3].reshape(-1, 3), axis=0)
        for dx, f in ((0, 1.2), (1, 1.0), (2, 0.8)):
            out[a - 1:b + 2, X1 + dx, :3] = np.clip(med * f, 0, 255).astype(np.uint8)
        out[a - 1:b + 2, X1 + 3, :3] = PLUM
    changed = int((np.abs(out[..., :3].astype(int) - deck[..., :3].astype(int)).sum(2) > 0).sum())
    Image.fromarray(out).save(p)
    print(name, "changed px", changed)

for n in sys.argv[1:] or ["heal", "boss", "camp"]:
    fix(n)
