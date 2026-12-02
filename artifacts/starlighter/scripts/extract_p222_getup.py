"""2.1.12: Fall-/Aufsteh-Animation des Captains (Art-Gen, 6 Frames) -> armors/<set>/getup.png (6x 64x64).
Rohbild: assets/staging/p221/getup_<set>_<n>.png = 3x2-Raster auf Weiß (Referenz: idle-Pose des Sets). Ablauf: Weiß freistellen,
6 Komponenten (zeilenweise), EIN gemeinsamer Maßstab (Stehhöhe des Rohbilds -> Stehhöhe des Spiel-Sprites), Median-Downsample (nie
hochskaliert), Fuß unten (Zeile 61) / mittig (x 32) in die 64er-Zelle, Projektpalette, Despeckle. Letzter Frame = exakter Original-Sprite
(idle), damit die Übergabe an die normale Steuerung pixelgleich ist. Aufruf: python3 scripts/extract_p222_getup.py captain_mk1 1"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
sys.path.insert(0, str(Path(__file__).parent))
import p213_common as C
from extract_v7_prod import flood_remove_white_bg, crisp_median_downsample

arm, n = sys.argv[1], sys.argv[2]
raw = flood_remove_white_bg(Image.open(C.ROOT / f"assets/staging/p221/getup_{arm}_{n}.png"))
a = raw[..., 3] > 0
lab, k = ndi.label(ndi.binary_dilation(a, iterations=6))
sizes = ndi.sum(a, lab, range(1, k + 1))
ids = [i + 1 for i in np.argsort(-sizes)[:6]]
boxes = []
for i in ids:
    ys, xs = np.nonzero((lab == i) & a)
    boxes.append((ys.min(), ys.max() + 1, xs.min(), xs.max() + 1))
boxes.sort(key=lambda b: (round((b[0] + b[1]) / 2 / (raw.shape[0] / 2)), b[2]))     # Zeile, dann Spalte
d = C.ROOT / f"assets/prod/armors/{arm}"
idle = Image.open(d / ("idle_down.png" if (d / "idle_down.png").exists() else "idle_right.png")).convert("RGBA")
idle0 = np.array(idle)[:, :64]
iy, ix = np.nonzero(idle0[..., 3] > 0)
stand_h = iy.max() + 1 - iy.min()
raw_stand_h = boxes[5][1] - boxes[5][0]
sc = stand_h / raw_stand_h
print("boxes", boxes, "scale", round(sc, 3))
# Palette = die Farben des Spiel-Sprites dieses Sets (idle-Sheet) -> Kopf/Rüstung identisch zum normalen Captain
all_px = np.array(idle)[..., :4].reshape(-1, 4)
pal = np.unique(all_px[all_px[:, 3] > 0][:, :3], axis=0).astype(float)
cells = []
for b in boxes[:5]:
    crop = raw[b[0]:b[1], b[2]:b[3]]
    w, h = max(2, round(crop.shape[1] * sc)), max(2, round(crop.shape[0] * sc))
    sm = crisp_median_downsample(crop, w, h, alpha_cutoff=0.5)
    sm = C.map_to_palette(sm, pal, max_colors=len(pal))
    sm = C.despeckle(sm, 1)
    cell = np.zeros((64, 64, 4), np.uint8)
    bottom = int(iy.max()) + 1
    x0 = 32 - w // 2
    y0 = bottom - h
    xs0, ys0 = max(0, x0), max(0, y0)
    cell[ys0:min(64, y0 + h), xs0:min(64, x0 + w)] = sm[ys0 - y0:min(64, y0 + h) - y0, xs0 - x0:min(64, x0 + w) - x0]
    cells.append(cell)
cells.append(idle0)
C.save(np.concatenate(cells, 1), C.ROOT / f"assets/prod/armors/{arm}/getup.png")
