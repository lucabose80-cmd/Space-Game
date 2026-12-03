"""2.2.2: Rutsch-/Absturz-Frames des Captains auf der kippenden Lift-Plattform -> armors/<set>/lift_slide.png (5x 64x64).
Rohbild: assets/staging/p228/slide_<n>.png = 1x5-Reihe auf Weiß (1 erschrocken, 2 Gleichgewicht verloren, 3 rutscht, 4 rollt über die Kante,
5 fällt). Referenz im Prompt: idle_down x8 (assets/staging/p228/ref.png). Maßstab = Kuppelbreite der Rohframes 1-3 -> Kuppelbreite des
lift_ride-Frames bei LIFT_TILT_Z (Frame TILT_K), damit der Robo auf der Plattform dieselbe Größe wie vorher hat (nie hochskaliert,
Median-Downsample, Palette = Idle + lift_ride). Lage je Zelle: Bounding-Box mittig (x 32), Unterkante auf Zeile 62.
Aufruf: python3 scripts/extract_p228_lift_slide.py captain_mk1 2"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
sys.path.insert(0, str(Path(__file__).parent))
import p213_common as C
from extract_v7_prod import flood_remove_white_bg, crisp_median_downsample
from rescale_p224_captain import dome

TILT_K = 9
arm, n = sys.argv[1], sys.argv[2]
raw = flood_remove_white_bg(Image.open(C.ROOT / f"assets/staging/p228/slide_{n}.png"))
a = raw[..., 3] > 0
lab, k = ndi.label(ndi.binary_dilation(a, iterations=6))
sizes = ndi.sum(a, lab, range(1, k + 1))
ids = [i + 1 for i in np.argsort(-sizes)[:5]]
boxes = []
for i in ids:
    ys, xs = np.nonzero((lab == i) & a)
    boxes.append((ys.min(), ys.max() + 1, xs.min(), xs.max() + 1))
boxes.sort(key=lambda b: b[2])
d = C.ROOT / f"assets/prod/armors/{arm}"
ride = np.array(Image.open(d / "lift_ride.png").convert("RGBA"))[:, TILT_K * 64:(TILT_K + 1) * 64]
tgt = dome(ride)
raw_w = [dome(raw[b[0]:b[1], b[2]:b[3]])[1] for b in boxes[:3]]
sc = tgt[1] / float(np.median(raw_w))
print("boxes", [tuple(int(v) for v in b) for b in boxes], "Ziel-Kuppel", tgt[1], "Rohkuppel", raw_w, "Maßstab", round(sc, 4))
px = np.concatenate([np.array(Image.open(d / "idle_down.png").convert("RGBA")).reshape(-1, 4), np.array(Image.open(d / "lift_ride.png").convert("RGBA")).reshape(-1, 4)])
pal = np.unique(px[px[:, 3] > 0][:, :3], axis=0).astype(float)
cells = []
for b in boxes:
    crop = raw[b[0]:b[1], b[2]:b[3]]
    w, h = max(2, round(crop.shape[1] * sc)), max(2, round(crop.shape[0] * sc))
    sm = C.despeckle(C.map_to_palette(crisp_median_downsample(crop, w, h, alpha_cutoff=0.5), pal, max_colors=len(pal)), 1)
    cell = np.zeros((64, 64, 4), np.uint8)
    x0, y0 = 32 - w // 2, 62 - h
    cell[max(0, y0):min(64, y0 + h), max(0, x0):min(64, x0 + w)] = sm[max(0, y0) - y0:min(64, y0 + h) - y0, max(0, x0) - x0:min(64, x0 + w) - x0]
    cells.append(cell)
    print("Frame", len(cells), "Größe", w, "x", h)
C.save(np.concatenate(cells, 1), d / "lift_slide.png")
print("->", d / "lift_slide.png")
