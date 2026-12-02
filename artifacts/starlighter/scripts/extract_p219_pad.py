"""2.1.9-B: Landeplattform des Ankunftsraums (Art-Gen -> 1x1-Pixel). Rohbild assets/staging/p219/pad_gen.png (gemini-3-pro,
Stilanker = Boss-Luken-Rahmen). Weiß freistellen, Median-Downsample auf 72 px Breite (nie hochskaliert), Palette = Projekt +
Teal-Emitter, Despeckle. Ausgabe props/landing_pad.png."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
from extract_v7_prod import flood_remove_white_bg, crisp_median_downsample
import p213_common as C

W = 72
raw = flood_remove_white_bg(Image.open(C.ROOT / "assets/staging/p219/pad_gen.png"))
raw = C.crop_alpha(raw)
h = round(raw.shape[0] * W / raw.shape[1])
small = crisp_median_downsample(raw, W, h, alpha_cutoff=0.5)
pal = C.load_palette(["#5fd8c4", "#2f8f86", "#3d6b6a", "#f2ad4b", "#c97a32", "#8a4f25"])
small = C.map_to_palette(small, pal, max_colors=22)
small = C.despeckle(small, 1)
small = C.drop_islands(small, 3)
C.save(small, C.ROOT / "assets/prod/props/landing_pad.png")
print(small.shape, len(np.unique(small[small[..., 3] > 0][:, :3], axis=0)), "colors")
