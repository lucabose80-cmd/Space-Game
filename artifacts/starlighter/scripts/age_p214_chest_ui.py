"""2.1.4-C: Truhen-UI altern. Nur Rahmen-Material (Olive/Messing) bekommt Rost/Kratzer; Geometrie, Slot-Innenraum und Schloss bleiben pixelgleich."""
import shutil
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "assets/prod/ui/ui_chest_panel.png"
BAK = ROOT / "assets/staging/p214/ui_chest_panel_orig.png"
if not BAK.exists():
    shutil.copy(SRC, BAK)
a = np.array(Image.open(BAK).convert("RGBA"))
h, w = a.shape[:2]
rng = np.random.default_rng(2141)

opaque = a[..., 3] == 255
r, g, b = (a[..., i].astype(int) for i in range(3))
luma = (0.3 * r + 0.59 * g + 0.11 * b)
# geschützt: Slot-Innenraum, Schloss/Cyan, Schlitz (dunkle Flächen), Spalt hinter dem Deckel
cyan = (b - r > 30) & (g > 120)
protect = ndi.binary_dilation(cyan, iterations=3)
protect[88:232, 18:318] = True          # Slot-Feld
protect |= luma < 55                    # sehr dunkle Pixel = Schatten/Öffnung
# Material = olivgraues Blech + Messing
material = opaque & ~protect

def noise(scale, seed):
    n = rng.random((h // scale + 2, w // scale + 2))
    n = ndi.zoom(n, scale, order=1)[:h, :w]
    return n

# Nähe zu Rändern / Ecken (Rost sammelt sich dort)
dist_edge = ndi.distance_transform_edt(ndi.binary_erosion(opaque, iterations=1))
edge_w = np.clip(1.0 - dist_edge / 14.0, 0, 1)
brass = (r > g + 18) & (r > 140)  # Messing-Ecken/Scharniere
field = 0.55 * noise(6, 1) + 0.3 * noise(3, 2) + 0.35 * edge_w + 0.25 * ndi.binary_dilation(brass, iterations=4)
thr = np.quantile(field[material], 0.87)
rust = material & (field > thr)
rust = ndi.binary_opening(rust, iterations=1) | (rust & ndi.binary_dilation(rust, iterations=0))
RUST = {0: (0x5A, 0x36, 0x1E), 1: (0x80, 0x4C, 0x26), 2: (0xA8, 0x64, 0x30)}
ys, xs = np.nonzero(rust)
for y, x in zip(ys, xs):
    l = luma[y, x]
    k = 0 if l < 95 else 1 if l < 135 else 2
    a[y, x, :3] = RUST[k]
# Kratzer: kurze helle 1-px-Diagonalen auf Material
for _ in range(14):
    y0 = int(rng.integers(8, h - 8)); x0 = int(rng.integers(8, w - 8)); L = int(rng.integers(4, 9)); d = int(rng.choice([-1, 1]))
    for i in range(L):
        y, x = y0 + i, x0 + d * i
        if 0 <= y < h and 0 <= x < w and material[y, x] and not rust[y, x]:
            a[y, x, :3] = np.clip(a[y, x, :3].astype(int) + 38, 0, 255)
Image.fromarray(a).save(SRC)
print("rust px", int(rust.sum()), "of material", int(material.sum()))
