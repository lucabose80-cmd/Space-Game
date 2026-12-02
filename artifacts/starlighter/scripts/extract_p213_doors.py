"""Paket 2.1.3: Türblätter im Wandmaterial. Silhouette = alte door_arch_*_closed.png (Kavität), Textur = Wandplatten-Crop des Basisdecks (+ Mittelnaht, Nieten, Warnkante)."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
import p213_common as C

base = np.array(Image.open(C.ROOT / "assets/prod/sector1_open_deck_bg.png").convert("RGBA"))
# (code, sprite pos, wall sample origin) — Proben aus ruhigen Wandplatten auf derselben Wand
SPEC = {"n": ((290, 32), (410, 32)), "s": ((290, 308), (410, 308)), "w": ((22, 142), (22, 236)), "e": ((576, 142), (576, 236))}
HAZ_A, HAZ_B = np.array([0xC9, 0x7A, 0x32]), np.array([0x3C, 0x35, 0x3D])
for code, ((px, py), (sx, sy)) in SPEC.items():
    old = np.array(Image.open(C.ROOT / f"assets/staging/backup_2_1_2/door_arch_{code}_closed.png").convert("RGBA"))
    h, w = old.shape[:2]
    tex = base[sy:sy + h, sx:sx + w, :3].astype(float)
    # Ranken/Teal aus der Wandprobe entfernen (-> mittlere Wandfarbe)
    teal = (tex[..., 1] > tex[..., 0] + 8) & (tex[..., 2] > tex[..., 0] + 8)
    if teal.any():
        tex[teal] = np.median(tex[~teal], axis=0)
    out = np.zeros_like(old)
    m = old[..., 3] > 0
    shade = 0.80
    out[..., :3] = np.clip(tex * shade, 0, 255).astype(np.uint8)
    out[..., 3] = np.where(m, 255, 0)
    horiz = code in "ns"
    # Mittelnaht (1 px Plum) + je 1 px hellere Kante daneben
    if horiz:
        cx = w // 2
        out[:, cx, :3] = C.PLUM; out[:, cx - 1, :3] = np.clip(out[:, cx - 1, :3].astype(int) + 14, 0, 255)
    else:
        cy = h // 2
        out[cy, :, :3] = C.PLUM; out[cy - 1, :, :3] = np.clip(out[cy - 1, :, :3].astype(int) + 14, 0, 255)
    # Warnkante an der Innen-/Unterkante (3 px Diagonalstreifen) + Nieten
    ys, xs = np.nonzero(m)
    if code == "n":
        edge = [(y, x) for y, x in zip(ys, xs) if y >= ys.max() - 2]
    elif code == "s":
        edge = [(y, x) for y, x in zip(ys, xs) if y <= ys.min() + 2]
    elif code == "w":
        edge = [(y, x) for y, x in zip(ys, xs) if x >= xs.max() - 2]
    else:
        edge = [(y, x) for y, x in zip(ys, xs) if x <= xs.min() + 2]
    for y, x in edge:
        out[y, x, :3] = HAZ_A if ((x + y) // 3) % 2 == 0 else HAZ_B
    for (ry, rx) in ([(ys.min() + 5, xs.min() + 5), (ys.min() + 5, xs.max() - 5)] if horiz else [(ys.min() + 5, xs.min() + 5), (ys.max() - 5, xs.min() + 5)]):
        if m[ry, rx]:
            out[ry, rx, :3] = (0x8A, 0x74, 0x61)
    # Kavitätsrand dunkler (1 px) -> sitzt eingelassen
    from scipy import ndimage as ndi
    inner = ndi.binary_erosion(m, iterations=1)
    rim = m & ~inner
    out[rim, :3] = (out[rim, :3] * 0.6 + np.array(C.PLUM) * 0.4).astype(np.uint8)
    C.save(out, C.ROOT / f"assets/prod/props/door_leaf_{code}.png")
    print(code, out.shape)
