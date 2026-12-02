#!/usr/bin/env python3
"""Paket 2.1.3 Prüfskript: Props passen zur Raumpalette (Farben, keine 1-px-Inseln, keine schwarze Kontur, Relikte zentriert, Deck-Farbzahl)."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
import p213_common as C

EXTRA = ["#b09a52", "#8a7a3c", "#6a5a2c", "#f08a2a", "#2a1c20", "#4de6d4", "#8ef7e0", "#2b8a8c", "#d6b04a", "#f2d070", "#c23a32", "#ffb24a",
         "#2a2f38", "#3b4552", "#566170", "#7a8694", "#0e1018", "#171a26",
         # 2.1.4-C Truhe: Rost-Titan-Palette
         "#aaaa84", "#8c9070", "#5f624c", "#444634", "#a88a3c", "#6e5a2c", "#d67c2e", "#ae5a24", "#7c4420", "#e6e0b8"]
pal = {tuple(int(v) for v in row) for row in C.load_palette(EXTRA)}
P = C.ROOT / "assets/prod"
fails: list[str] = []

def px(path):
    return np.array(Image.open(path).convert("RGBA"))

def islands(a):
    from scipy import ndimage as ndi
    m = a[..., 3] > 0
    lab, n = ndi.label(m, structure=np.ones((3, 3)))
    return sum(1 for i in range(1, n + 1) if (lab == i).sum() < 2)

# 1) Props & Truhe: Palette, Inseln, schwarze Konturpixel an Ober-/Linkskante
for name in ["props/debris_pipes", "props/debris_thruster", "props/debris_scrap", "props/debris_barrel", "v7_crate_sector1"]:
    a = px(P / f"{name}.png")
    solid = a[a[..., 3] == 255][:, :3]
    shadow_ok = {C.PLUM}
    bad = {tuple(c) for c in solid} - pal - shadow_ok
    isl = islands(a)
    black_top = 0
    h, w = a.shape[:2]
    for y in range(h):
        for x in range(w):
            if a[y, x, 3] == 255 and a[y, x, :3].sum() < 3 * 30:
                if (y == 0 or a[y - 1, x, 3] == 0) or (x == 0 or a[y, x - 1, 3] == 0):
                    black_top += 1
    status = "OK " if not bad and isl == 0 and black_top == 0 else "FAIL"
    if status == "FAIL":
        fails.append(name)
    print(f"{status} {name}: off-palette={len(bad)} islands={isl} dark-top/left-edge={black_top} colors={len({tuple(c) for c in solid})}")

# 2) Relikte: horizontale Zentrierung je Frame
for n in ["relic_corvette_cell", "relic_bio_spore_vial", "relic_brass_gyro"]:
    a = px(P / f"{n}.png")
    cs = []
    for i in range(4):
        bb = Image.fromarray(a[:, i * 28:(i + 1) * 28]).getbbox()
        cs.append((bb[0] + bb[2]) / 2)
    ok = all(abs(c - 14) <= 1.0 for c in cs)
    if not ok:
        fails.append(n)
    print(("OK  " if ok else "FAIL"), n, "centers", cs)

# 2b) 2.1.4: UI-Icons 32x32: mittig (+-1 px), keine Komponente < 3 px, Fuellhoehe >= 22 px
from scipy import ndimage as ndi
for n in ["bio_spore_vial", "corvette_cell", "brass_gyro"]:
    a = px(P / f"ui/icons/{n}.png")
    bb = Image.fromarray(a).getbbox()
    cx, cy = (bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2
    lab, k = ndi.label(a[..., 3] > 0, structure=np.ones((3, 3)))
    tiny = sum(1 for i in range(1, k + 1) if (lab == i).sum() < 3)
    ok = abs(cx - 16) <= 1.5 and abs(cy - 16) <= 2.5 and tiny == 0 and (bb[3] - bb[1]) >= 22
    if not ok:
        fails.append("icon " + n)
    print(("OK  " if ok else "FAIL"), f"icon {n}: center=({cx},{cy}) size={bb[2]-bb[0]}x{bb[3]-bb[1]} tiny={tiny}")

# 3) Spezialdecks: Farbzahl
for n in ["heal", "boss", "camp"]:
    a = px(P / f"sector1_{n}_bg.png")
    cc = len({tuple(p) for p in a.reshape(-1, 4)})
    ok = cc <= 7500
    if not ok:
        fails.append(n)
    print(("OK  " if ok else "FAIL"), f"deck {n}: colors={cc} (<=7500)")

print("\nERGEBNIS:", "ALLES OK" if not fails else f"FEHLER: {fails}")
sys.exit(1 if fails else 0)
