"""2.2.1: Boss-Lift-Schacht mit perspektivischen Wänden + 4 Eck-Führungsschienen (Art Gen) -> props/boss_hatch_shaft.png (142x112).
Befund: alter Schacht = flache dunkle Gitterfläche, die Plattform schwebte ohne Befestigung darin. Vorlage
assets/staging/p226/shaft_guide.png = alter Schacht x8 weich + Magenta-Linien Öffnungsecke -> Ecke des tiefsten Lift-Frames
(41,40)-(101,87) + Cyan-Rechteck = Schachtboden. Da die Lift-Frames um die Schachtmitte skalieren, liegen die Plattform-Ecken
in jeder Tiefe auf diesen Diagonalen = auf den Schienen. Rohbild: assets/staging/p226/shaft_<n>.png.
Ablauf: Median-Downsample auf 142x112, Palette = alter Schacht + häufigste Boss-Raumfarben, Despeckle.
Aufruf: python3 scripts/extract_p226_shaft.py 1"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
import p213_common as C
from extract_v7_prod import crisp_median_downsample

n = sys.argv[1]
W, H = 142, 112
raw = np.array(Image.open(C.ROOT / f"assets/staging/p226/shaft_{n}.png").convert("RGBA"))
raw[..., 3] = 255
dst = C.ROOT / "assets/prod/props/boss_hatch_shaft.png"
bak = C.ROOT / "assets/staging/p226/boss_hatch_shaft_before.png"
if not bak.exists():
    Image.open(dst).save(bak)
old = np.array(Image.open(bak).convert("RGB")).reshape(-1, 3)
bg = np.array(Image.open(C.ROOT / "assets/prod/sector1_boss_bg.png").convert("RGB"))[76:304, 64:576].reshape(-1, 3)
cols, cnt = np.unique(bg, axis=0, return_counts=True)
pal = np.concatenate([np.unique(old, axis=0), cols[np.argsort(-cnt)][:40]]).astype(float)
small = crisp_median_downsample(raw, W, H, alpha_cutoff=0.0)
small = C.despeckle(C.map_to_palette(small, pal, max_colors=24), 1)
small[..., 3] = 255
C.save(small, dst)
print("->", dst)
