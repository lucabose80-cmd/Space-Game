"""Paket 2.1.3: Trümmer-Props aus Rohbild (2x2 Raster, weißer Hintergrund) -> assets/prod/props/debris_*.png (Palette, lineless, Kontaktschatten)."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
from extract_v7_prod import flood_remove_white_bg, crisp_median_downsample
import p213_common as C

raw = Image.open(C.ROOT / "assets/staging/p213/debris_raw.png").convert("RGB")
W, H = raw.size
# name, quadrant, target width (art px). Höhe folgt dem Seitenverhältnis.
SPEC = [("pipes", (0, 0), 28), ("thruster", (1, 0), 24), ("scrap", (0, 1), 26), ("barrel", (1, 1), 17)]
pal = C.load_palette()
for name, (qx, qy), tw in SPEC:
    quad = raw.crop((qx * W // 2, qy * H // 2, (qx + 1) * W // 2, (qy + 1) * H // 2))
    rgba = flood_remove_white_bg(quad)
    rgba = C.crop_alpha(rgba)
    th = max(8, round(tw * rgba.shape[0] / rgba.shape[1]))
    small = crisp_median_downsample(rgba, tw, th)
    small = C.map_to_palette(small, pal, max_colors=10)
    small = C.despeckle(small); small = C.drop_islands(small, 4)
    small = C.lineless_top(small); small = C.plum_bottom_edge(small)
    small = C.finalize(small, pal)
    small = C.pad_with_shadow(small, 2, 0.4)
    C.save(small, C.ROOT / f"assets/prod/props/debris_{name}.png")
    print(name, small.shape[1], small.shape[0], "colors", len({tuple(p[:3]) for p in small.reshape(-1, 4) if p[3] == 255}))
