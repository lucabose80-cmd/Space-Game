"""2.1.4-H: Boss-Schacht innen = begehbare Liftplattform (Art-Gen shaft_2) statt dunkler Treppe. 142x112 bei (250,128)."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
from extract_v7_prod import crisp_median_downsample
import p213_common as C

OW, OH = 142, 112
raw = Image.open(C.ROOT / "assets/staging/p214/shaft_2.png").convert("RGB")
W, H = raw.size
crop = raw.crop((int(W * 0.17), int(H * 0.19), int(W * 0.83), int(H * 0.83)))
arr = np.array(crop.convert("RGBA")); arr[..., 3] = 255
small = crisp_median_downsample(arr, OW, OH, alpha_cutoff=0.0); small[..., 3] = 255
pal = C.load_palette(["#0e1018", "#171a26", "#2a3140", "#3b4552", "#d6842c", "#f2c25a", "#2a2f38", "#566170", "#7a8694"])
small = C.map_to_palette(small, pal, max_colors=16)
small = C.despeckle(small, 1)
C.save(small, C.ROOT / "assets/prod/props/boss_hatch_shaft.png")
print("colors", len({tuple(p[:3]) for p in small.reshape(-1, 4)}))
