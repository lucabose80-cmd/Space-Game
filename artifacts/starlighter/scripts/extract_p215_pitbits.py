"""2.1.5-G: Bruchkanten-Sprites der Geheimschlucht aus Rohbild `assets/staging/p215/pitbits_1.png` (4 Spalten x 3 Zeilen,
weißer Hintergrund): Zeile 0 = Splitter, 1 = hängende Kabel, 2 = Risse. Skala 1:6, Palette Deck, lineless -> props/pit_broken_{shard,cable,crack}{1-4}.png.
Außerdem `pit_broken_glow.png`: gemalter Schein aus der Tiefe (3 gestufte Ellipsen + Bayer-Dither, Ocker außen -> Bio-Mint innen)."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
sys.path.insert(0, str(Path(__file__).parent))
from extract_v7_prod import flood_remove_white_bg, crisp_median_downsample
import p213_common as C

raw = Image.open(C.ROOT / "assets/staging/p215/pitbits_1.png").convert("RGB")
rgba = flood_remove_white_bg(raw)
H, W = rgba.shape[:2]
alpha = rgba[..., 3] > 0
lab, n = ndi.label(ndi.binary_dilation(alpha, iterations=9))
objs = ndi.find_objects(lab)
items = []
for i, sl in enumerate(objs):
    ys, xs = sl
    if (ys.stop - ys.start) * (xs.stop - xs.start) < 1500: continue
    items.append(((ys.start + ys.stop) / 2, xs.start, sl, i + 1))
rows = {"shard": [], "cable": [], "crack": []}
for cy, x, sl, lid in sorted(items):
    kind = "shard" if cy < H * 0.33 else "cable" if cy < H * 0.62 else "crack"
    rows[kind].append((x, sl, lid))
pal = C.load_palette()
for kind, lst in rows.items():
    lst.sort(key=lambda t: t[0])
    for k, (x, sl, lid) in enumerate(lst[:4], 1):
        crop = rgba[sl].copy(); m = (lab[sl] == lid) | ndi.binary_dilation(lab[sl] == lid, iterations=0)
        crop[~(crop[..., 3] > 0)] = 0
        crop = C.crop_alpha(crop)
        tw = max(6, round(crop.shape[1] / 6)); th = max(6, round(crop.shape[0] / 6))
        small = crisp_median_downsample(crop, tw, th)
        if kind == "crack":
            a = small[..., 3] > 0
            small = np.zeros_like(small); small[a] = (*C.PLUM, 150)           # flache Plum-Linien, halbtransparent
        else:
            small = C.map_to_palette(small, pal, max_colors=9)
            small = C.despeckle(small); small = C.drop_islands(small, 3)
            small = C.lineless_top(small); small = C.plum_bottom_edge(small)
            small = C.finalize(small, pal)
        C.save(small, C.ROOT / f"assets/prod/props/pit_broken_{kind}{k}.png")
        print(kind, k, small.shape[1], small.shape[0])

# --- Schein aus der Tiefe (gemalt: Ellipsenstufen + Bayer 4x4), 88x64, Alpha pulsiert zur Laufzeit ---
GW, GH = 88, 64
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0
g = np.zeros((GH, GW, 4), np.uint8)
OCHER = (0xC8, 0x9A, 0x5E); MINT = (0x6F, 0xAE, 0x8C); CORE = (0x8E, 0xF7, 0xE0)
for y in range(GH):
    for x in range(GW):
        d = np.hypot((x - GW / 2 + 0.5) / (GW / 2), (y - GH / 2 + 0.5) / (GH / 2))
        if d >= 1: continue
        lvl = (1 - d)                                         # 0 am Rand .. 1 im Kern
        thr = BAYER[y % 4, x % 4]
        if lvl > 0.62 + 0.2 * thr: g[y, x] = (*CORE, 255)
        elif lvl > 0.38 + 0.2 * thr: g[y, x] = (*MINT, 255)
        elif lvl > 0.12 + 0.2 * thr: g[y, x] = (*OCHER, 255)
C.save(g, C.ROOT / "assets/prod/props/pit_broken_glow.png")
print("glow", g.shape[1], g.shape[0])
