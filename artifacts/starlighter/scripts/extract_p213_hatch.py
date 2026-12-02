"""Paket 2.1.3: Boss-Luke = Rahmen bleibt im Hintergrund; Torflügel (Crops aus sector1_boss_bg.png) + einfacher Schacht (Art-Gen, Palette) als Overlay-Teile."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
from extract_v7_prod import crisp_median_downsample
import p213_common as C

OX, OY, OW, OH, SEAM = 250, 128, 142, 112, 317
bg = Image.open(C.ROOT / "assets/prod/sector1_boss_bg.png").convert("RGBA")
bg.crop((OX, OY, SEAM, OY + OH)).save(C.ROOT / "assets/prod/props/boss_hatch_leaf_l.png")
bg.crop((SEAM, OY, OX + OW, OY + OH)).save(C.ROOT / "assets/prod/props/boss_hatch_leaf_r.png")
raw = np.array(Image.open(C.ROOT / "assets/staging/p213/shaft_raw.png").convert("RGBA"))
raw[..., 3] = 255
small = crisp_median_downsample(raw, OW, OH, alpha_cutoff=0.0)
small[..., 3] = 255
pal = C.load_palette(["#0e1018", "#171a26", "#2a3140", "#3b4552"])
small = C.map_to_palette(small, pal, max_colors=10)
# warmer, calmer: slightly multiply toward corvette brown-grey and keep the lamp
C.save(small, C.ROOT / "assets/prod/props/boss_hatch_shaft.png")
print("shaft colors", len({tuple(p[:3]) for p in small.reshape(-1, 4)}))
