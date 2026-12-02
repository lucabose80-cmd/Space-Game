"""Paket 2.1.4-C (Basis 2.1.3): Sektor-1-Truhe (zu/offen aus Rohbild) -> 4-Frame-Sheet [zu, gestaucht, Überschwinger-offen, offen] 32x32, Palette, lineless."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
from extract_v7_prod import flood_remove_white_bg, crisp_median_downsample
import p213_common as C

raw = Image.open(C.ROOT / "assets/staging/p214/chest_2.png").convert("RGB")
W, H = raw.size
rgba = flood_remove_white_bg(raw)
a = rgba[..., 3] > 0
cols = np.nonzero(a.any(0))[0]
gap = np.nonzero(np.diff(cols) > 40)[0][0]
split = (cols[gap] + cols[gap + 1]) // 2
halves = [rgba[:, :split], rgba[:, split:]]
halves = [C.crop_alpha(h) for h in halves]
scale = 28 / halves[0].shape[1]  # closed chest = 28 art px wide, open uses identical scale
CRATE_PAL = ["#aaaa84", "#8c9070", "#5f624c", "#444634", "#d6b04a", "#a88a3c", "#6e5a2c", "#d67c2e", "#ae5a24", "#7c4420", "#4de6d4", "#8ef7e0", "#e6e0b8", "#281e22"]
pal = np.array([[int(c[i:i + 2], 16) for i in (1, 3, 5)] for c in CRATE_PAL], dtype=float)  # eigene Rost-Titan-Palette (nicht Raumpalette)
def fill_gap_rows(f):
    f = f.copy(); ys = np.nonzero(f[..., 3].any(1))[0]
    for y in range(ys.min(), ys.max()):
        if not f[y, :, 3].any():
            f[y] = f[y + 1]
    # also close single transparent pixels inside rows (hinge gaps)
    for y in range(f.shape[0]):
        xs = np.nonzero(f[y, :, 3])[0]
        if len(xs) > 2:
            for x in range(xs.min(), xs.max()):
                if f[y, x, 3] == 0 and f[y, x - 1, 3] and f[y, x + 1, 3]:
                    f[y, x] = f[y, x - 1]
    return f

frames = []
for h in halves:
    tw = max(8, round(h.shape[1] * scale)); th = max(8, round(h.shape[0] * scale))
    s = crisp_median_downsample(h, tw, th)
    s = C.map_to_palette(s, pal, max_colors=14)
    s = C.despeckle(s); s = C.drop_islands(s, 3); s = C.lineless_top(s, 48); s = C.plum_bottom_edge(s)
    frames.append(C.finalize(fill_gap_rows(s), pal))

def cell(f, bottom=37):
    c = np.zeros((40, 32, 4), np.uint8)
    h, w = f.shape[:2]
    x0 = (32 - w) // 2; y0 = bottom - h + 1
    ys, xs = max(0, y0), max(0, x0)
    c[ys:y0 + h, xs:x0 + w] = f[ys - y0:, xs - x0:][: 40 - ys, : 32 - xs]
    return c

closed, opened = cell(frames[0]), cell(frames[1])
def squash(f):
    ys = np.nonzero(f[..., 3].any(1))[0]; mid = (ys.min() + ys.max()) // 2
    o = np.zeros_like(f); o[ys.min() + 1:mid + 1] = f[ys.min():mid]; o[mid + 1:] = f[mid + 1:]; return o
def stretch(f):
    ys = np.nonzero(f[..., 3].any(1))[0]; mid = (ys.min() + ys.max()) // 2
    o = np.zeros_like(f); o[max(0, ys.min() - 1):mid] = f[ys.min():mid + 1][-(mid - max(0, ys.min() - 1)):]; o[mid + 1:] = f[mid + 1:]; return o
sheet = np.concatenate([closed, squash(closed), stretch(opened), opened], axis=1)
C.save(sheet, C.ROOT / "assets/prod/v7_crate_sector1.png")
print(sheet.shape, "bbox closed", frames[0].shape, "open", frames[1].shape)
