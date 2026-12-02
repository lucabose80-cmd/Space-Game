"""2.1.4-E: Boden-Decals (Flecken, Krümel, Schutthaufen) aus Art-Gen-Rohbildern -> je ein Atlas-Strip + data/decals.json."""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
from extract_v7_prod import flood_remove_white_bg, find_components, sort_boxes_reading_order, crisp_median_downsample
import p213_common as C

EXTRA = ["#b09a52", "#8a7a3c", "#6a5a2c", "#f08a2a", "#2a1c20", "#4de6d4", "#8ef7e0", "#2b8a8c", "#d6b04a", "#f2d070", "#c23a32", "#ffb24a",
         "#2a2f38", "#3b4552", "#566170", "#7a8694", "#0e1018", "#171a26"]
pal = C.load_palette(EXTRA)
RAW = C.ROOT / "assets/staging/p214"

def cut(path, merge):
    rgba = flood_remove_white_bg(Image.open(path).convert("RGB"), clear_bottom_gaps=False)
    boxes = sort_boxes_reading_order(find_components(rgba[..., 3] > 0, min_area=60, merge_gap_x=merge, merge_gap_y=merge))
    return rgba, boxes

def shrink(rgba, box, k, min_side=2):
    x0, y0, x1, y1, _ = box
    crop = rgba[y0:y1 + 1, x0:x1 + 1]
    w = max(min_side, round(crop.shape[1] * k)); h = max(min_side, round(crop.shape[0] * k))
    s = crisp_median_downsample(crop, w, h)
    s = C.map_to_palette(s, pal)
    return C.drop_islands(C.despeckle(s, 1), 2)

def pack(frames, out_path):
    H = max(f.shape[0] for f in frames); rects = []; x = 0
    W = sum(f.shape[1] + 1 for f in frames)
    sheet = np.zeros((H, W, 4), np.uint8)
    for f in frames:
        sheet[:f.shape[0], x:x + f.shape[1]] = f
        rects.append({"x": x, "y": 0, "w": int(f.shape[1]), "h": int(f.shape[0])}); x += f.shape[1] + 1
    C.save(sheet, out_path); return rects

# 1) Flecken: größter Fleck = 40 px breit
rgba, boxes = cut(RAW / "decals_stain_1.png", 30)
boxes = [b for b in boxes if b[4] > 400][:8]
k = 40 / max(b[2] - b[0] + 1 for b in boxes)
stains = [shrink(rgba, b, k, 6) for b in boxes]
stains = [s for i, s in enumerate(stains) if i != 7]  # grauer Schmier-Fleck wirkt wie Nebel -> weglassen
st_rects = pack(stains, C.ROOT / "assets/prod/props/decals_stains.png")

# 2) Krümel (obere Reihe) + Haufen (untere Reihe): Krümel-Median = 5 px breit
rgba, boxes = cut(RAW / "decals_rubble_1.png", 14)
boxes = [b for b in boxes if b[4] > 120]
mid = np.median([(b[1] + b[3]) / 2 for b in boxes])
crumb_b = [b for b in boxes if (b[1] + b[3]) / 2 < mid][:8]
heap_b = [b for b in boxes if (b[1] + b[3]) / 2 >= mid][:5]
k = 5 / np.median([b[2] - b[0] + 1 for b in crumb_b])
crumbs = [shrink(rgba, b, k, 2) for b in crumb_b]
heaps = [shrink(rgba, b, k * 1.7, 8) for b in heap_b]
cr_rects = pack(crumbs, C.ROOT / "assets/prod/props/decals_crumbs.png")
hp_rects = pack(heaps, C.ROOT / "assets/prod/props/decals_heaps.png")
(C.ROOT / "data/decals.json").write_text(json.dumps({"stains": {"sheet": "decals_stains", "rects": st_rects}, "crumbs": {"sheet": "decals_crumbs", "rects": cr_rects}, "heaps": {"sheet": "decals_heaps", "rects": hp_rects}}, indent=1))
print("stains", [(r["w"], r["h"]) for r in st_rects]); print("crumbs", [(r["w"], r["h"]) for r in cr_rects]); print("heaps", [(r["w"], r["h"]) for r in hp_rects])
