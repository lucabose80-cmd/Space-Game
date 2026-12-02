"""2.1.5-B: Trümmer aus Deckmaterial. Rohbild `assets/staging/p215/rubble_3.png` (3x3 Raster: Zeile = S/M/L, Spalte = Variante,
weißer Hintergrund) -> props/rubble_{s,m,l}{1,2,3}.png. Gleiche Pipeline wie 2.1.3 (Downsample, Palette, lineless, Kontaktschatten),
aber Palette hart auf die häufigsten Deckfarben begrenzt (max_colors) -> Trümmer 'stehen nicht ab'."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
from extract_v7_prod import flood_remove_white_bg, crisp_median_downsample
import p213_common as C

raw = Image.open(C.ROOT / "assets/staging/p215/rubble_3.png").convert("RGB")
W, H = raw.size
WIDTH = {"s": 18, "m": 28, "l": 40}   # Kunst-Pixel
ROWS = {"s": 0, "m": 1, "l": 2}
pal = C.load_palette()
for size, ry in ROWS.items():
    for vx in range(3):
        cell = raw.crop((vx * W // 3, ry * H // 3, (vx + 1) * W // 3, (ry + 1) * H // 3))
        rgba = C.crop_alpha(flood_remove_white_bg(cell))
        tw = WIDTH[size]; th = max(8, round(tw * rgba.shape[0] / rgba.shape[1]))
        small = crisp_median_downsample(rgba, tw, th)
        small = C.map_to_palette(small, pal, max_colors=9)
        small = C.despeckle(small); small = C.drop_islands(small, 4)
        small = C.lineless_top(small); small = C.plum_bottom_edge(small)
        small = C.finalize(small, pal)
        small = C.pad_with_shadow(small, 2, 0.4)
        C.save(small, C.ROOT / f"assets/prod/props/rubble_{size}{vx + 1}.png")
        print(size, vx + 1, small.shape[1], small.shape[0])
