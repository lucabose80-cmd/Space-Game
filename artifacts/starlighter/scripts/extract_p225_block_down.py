"""2.2.1: Schild-Pose nach unten (Art-Gen, 2 Frames) -> armors/<set>/block_down.png (2x 64x64), Gegenstück zu block_right.
Rohbild: assets/staging/p225/block_down_<n>.png = 1x3-Reihe auf Weiß (1 = unveränderter Front-Idle als Maßstab,
2 = Arme heben, 3 = Arme oben, Schild-Haltung). Referenz: idle_down + block_right x8 (assets/staging/p225/block_ref.png).
Ablauf wie extract_p222_getup.py: freistellen, EIN gemeinsamer Maßstab (Stehhöhe Frame 1 -> Stehhöhe Spiel-Sprite), Median-Downsample
(nie hochskaliert), Füße auf die Basislinie des idle-Sprites, Palette = Farben des idle-Sheets. Aufruf: python3 scripts/extract_p225_block_down.py captain_mk1 2"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
sys.path.insert(0, str(Path(__file__).parent))
import p213_common as C
from extract_v7_prod import flood_remove_white_bg, crisp_median_downsample

arm, n = sys.argv[1], sys.argv[2]
raw = flood_remove_white_bg(Image.open(C.ROOT / f"assets/staging/p225/block_down_{n}.png"))
a = raw[..., 3] > 0
lab, k = ndi.label(ndi.binary_dilation(a, iterations=6))
sizes = ndi.sum(a, lab, range(1, k + 1))
ids = [i + 1 for i in np.argsort(-sizes)[:3]]
boxes = []
for i in ids:
    ys, xs = np.nonzero((lab == i) & a)
    boxes.append((ys.min(), ys.max() + 1, xs.min(), xs.max() + 1))
boxes.sort(key=lambda b: b[2])
d = C.ROOT / f"assets/prod/armors/{arm}"
idle = Image.open(d / ("idle_down.png" if (d / "idle_down.png").exists() else "idle_right.png")).convert("RGBA")
idle0 = np.array(idle)[:, :64]
iy, ix = np.nonzero(idle0[..., 3] > 0)
sc = (iy.max() + 1 - iy.min()) / (boxes[0][1] - boxes[0][0])
print("boxes", boxes, "scale", round(sc, 3))
all_px = np.array(idle)[..., :4].reshape(-1, 4)
pal = np.unique(all_px[all_px[:, 3] > 0][:, :3], axis=0).astype(float)
base_bottom = boxes[0][1]
bottom = int(iy.max()) + 1
cells = []
for b in boxes[1:]:
    crop = raw[b[0]:b[1], b[2]:b[3]]
    w, h = max(2, round(crop.shape[1] * sc)), max(2, round(crop.shape[0] * sc))
    sm = crisp_median_downsample(crop, w, h, alpha_cutoff=0.5)
    sm = C.despeckle(C.map_to_palette(sm, pal, max_colors=len(pal)), 1)
    cell = np.zeros((64, 64, 4), np.uint8)
    x0, y0 = 32 - w // 2, bottom - h
    xs0, ys0 = max(0, x0), max(0, y0)
    cell[ys0:min(64, y0 + h), xs0:min(64, x0 + w)] = sm[ys0 - y0:min(64, y0 + h) - y0, xs0 - x0:min(64, x0 + w) - x0]
    cells.append(cell)
C.save(np.concatenate(cells, 1), d / "block_down.png")
