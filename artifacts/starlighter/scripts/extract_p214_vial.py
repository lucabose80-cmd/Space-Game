"""2.1.4-B: neues Bio-Sporen-Ampullen-Icon (32x32, mittig) + Welt-Relikt (4 Frames 28x28) aus Art-Gen-Rohbild."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
from extract_v7_prod import flood_remove_white_bg, crisp_median_downsample, quantize_strip_rgba
import p213_common as C

ROOT = C.ROOT
raw = Image.open(sys.argv[1] if len(sys.argv) > 1 else ROOT / "assets/staging/p214/vial_4.png").convert("RGB")
rgba = flood_remove_white_bg(raw)
a = rgba[..., 3] > 0
ys, xs = np.nonzero(a)
crop = rgba[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
TH = 26
tw = max(8, round(crop.shape[1] * TH / crop.shape[0]))
small = crisp_median_downsample(crop, tw, TH)
pal = C.load_palette()
small = np.array(quantize_strip_rgba(Image.fromarray(C.drop_islands(small, 3)), colors=16))  # UI icon: own colours, no room-palette snap
small = C.crop_alpha(small)
h, w = small.shape[:2]
icon = np.zeros((32, 32, 4), np.uint8)
oy, ox = (32 - h) // 2, (32 - w) // 2
icon[oy:oy + h, ox:ox + w] = small
Image.fromarray(icon).save(ROOT / "assets/prod/ui/icons/bio_spore_vial.png")
print("icon", w, h, "offset", ox, oy)

# World relic: 4 frames 28x28, vial scaled to 18 px tall (relics are smaller than icons), gentle 1px bob
rel = crisp_median_downsample(small, max(5, round(w * 18 / h)), 18)
rel = C.crop_alpha(C.drop_islands(rel, 2))
rh, rw = rel.shape[:2]
sheet = np.zeros((28, 112, 4), np.uint8)
for f, bob in enumerate((0, -1, -1, 0)):
    x0 = f * 28 + (28 - rw) // 2 + (0 if rw % 2 == 0 else 0)
    y0 = 28 - rh - 4 + bob
    sheet[y0:y0 + rh, x0:x0 + rw] = rel
Image.fromarray(sheet).save(ROOT / "assets/prod/relic_bio_spore_vial.png")
print("relic", rw, rh)
