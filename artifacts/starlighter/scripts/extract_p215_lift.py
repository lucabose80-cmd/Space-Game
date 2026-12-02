"""2.1.5-E: Boss-Lift. Teilt das gebackene `boss_hatch_shaft.png` (Plattform stand fest unten im Schacht) in
  - `boss_hatch_shaft.png`   nur noch leerer Schacht (Trägerstruktur wird über die Plattformfläche fortgesetzt),
  - `boss_lift_platform.png` die Plattform allein (Alpha per Flood vom Rand), 1:1 Pixel, keine Skalierung.
Idempotent: Original wird einmalig nach assets/staging/p215/shaft_with_platform.png gesichert."""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "assets/prod/props/boss_hatch_shaft.png"
BAK = ROOT / "assets/staging/p215/shaft_with_platform.png"
BAK.parent.mkdir(parents=True, exist_ok=True)
if not BAK.exists():
    BAK.write_bytes(SRC.read_bytes())
a = np.array(Image.open(BAK).convert("RGBA"))
L = 0.3 * a[..., 0] + 0.59 * a[..., 1] + 0.11 * a[..., 2]
PY0, PX0, PX1 = 42, 14, 128          # Plattform: Zeilen 42..111, Spalten 14..128 (gemessen)
plat = a[PY0:, PX0:PX1 + 1].copy()
dark = L[PY0:, PX0:PX1 + 1] <= 30
lab, _ = ndi.label(dark)
edge = set(lab[0, :]) | set(lab[:, 0]) | set(lab[:, -1]) | set(lab[-1, :])
bg = np.isin(lab, [l for l in edge if l != 0])
plat[bg, 3] = 0
Image.fromarray(plat, "RGBA").save(ROOT / "assets/prod/props/boss_lift_platform.png")
shaft = a.copy()
for y in range(PY0, a.shape[0]):
    shaft[y, PX0 - 1:PX1 + 2] = a[(y - PY0) % PY0, PX0 - 1:PX1 + 2]
Image.fromarray(shaft, "RGBA").save(SRC)
print("platform", plat.shape, "opaque", int((plat[..., 3] > 0).sum()))
