"""2.1.4-F: Türen als zweite Version der Wand. Pro Richtung ein Frame-Sheet door_wall_{n,s,w,e}.png (K Frames nebeneinander):
zwei Schotthälften mit Textur/Farbe der angrenzenden Wand fahren SEITLICH (N/S) bzw. hoch/runter (W/E) in den Rahmen.
Silhouette = alte Kavität (door_leaf_*.png Alpha). Keine Laufzeit-Verschiebung: die Frames sind fertig gebacken."""
import json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parents[1]
BASE = np.array(Image.open(ROOT / "assets/prod/sector1_open_deck_bg.png").convert("RGBA"))
K = 7
POS = {"n": (290, 32), "s": (290, 308), "w": (22, 142), "e": (576, 142)}
ORANGE = np.array([0xB0, 0x6A, 0x2A]); DARK = np.array([0x28, 0x1E, 0x22])
PATCH = BASE[34:66, 236:276, :3].astype(float)  # flat north wall plate (texture source)
rng = np.random.default_rng(2144)

def luma(a): return 0.3 * a[..., 0] + 0.59 * a[..., 1] + 0.11 * a[..., 2]

def ring_color(mask, x0, y0):
    h, w = mask.shape
    big = np.zeros(BASE.shape[:2], bool); big[y0:y0 + h, x0:x0 + w] = mask
    ring = ndi.binary_dilation(big, iterations=9) & ~ndi.binary_dilation(big, iterations=2)
    px = BASE[ring][:, :3].astype(float); l = luma(px)
    px = px[(l > 38) & (l < 105) & (px[:, 1] - px[:, 0] < 6) & (px[:, 2] - px[:, 0] < 16)]  # keine Türkis-Ranken
    med = np.median(px, axis=0)
    ref = PATCH.reshape(-1, 3).mean(0)
    return np.clip(ref * (luma(med) / luma(ref)), 0, 255)  # Farbart der Nordwand-Platte, Helligkeit der Umgebung

def leaf_texture(w, h, col):
    """Wandplatten-Textur (aus dem Nordwand-Patch) auf die Ringfarbe verschoben + Bevel, Nähte, Nieten."""
    tex = np.zeros((h, w, 3)); ph, pw = PATCH.shape[:2]
    for y in range(h):
        for x in range(w):
            tex[y, x] = PATCH[(y + 3) % ph, (x * 7 + y // ph * 11) % pw]
    tex = tex - PATCH.reshape(-1, 3).mean(0) + col
    tex = np.clip(tex, 0, 255)
    tex[0, :] += 14; tex[:, 0] += 10            # lit top/left bevel
    tex[-1, :] -= 24; tex[:, -1] -= 16           # shaded bottom/right
    return np.clip(tex, 0, 255)

def build(code):
    leaf = np.array(Image.open(ROOT / f"assets/prod/props/door_leaf_{code}.png").convert("RGBA"))
    h, w = leaf.shape[:2]; mask = leaf[..., 3] > 0
    x0, y0 = POS[code]
    col = ring_color(mask, x0, y0)
    horiz = code in ("n", "s")
    hw = (w if horiz else h) // 2
    # one half-leaf texture (axis A = slide axis, length hw), cross axis B
    A, B = hw, (h if horiz else w)
    half = leaf_texture(A, B, col) if horiz else leaf_texture(B, A, col)  # as (rows, cols) in world orientation
    sheets = []
    for i in range(K):
        t = i / (K - 1); p = 0.5 - 0.5 * np.cos(t * np.pi); d = int(round(p * hw))
        fr = np.zeros((h, w, 4), np.uint8)
        def leaf_img(side):
            """full-length half leaf in world orientation, with inner lip, hazard stripe, rivets, groove"""
            L = np.array(leaf_texture(hw if horiz else w, h if horiz else hw, col))
            hh, ww = L.shape[:2]
            # inner edge (seam side): horiz -> right edge of left half / left edge of right half; vert -> bottom of top half / top of bottom half
            if horiz:
                inner = np.s_[:, ww - 3:ww] if side == 0 else np.s_[:, 0:3]
                lip_dark = np.s_[:, ww - 1] if side == 0 else np.s_[:, 0]
            else:
                inner = np.s_[hh - 3:hh, :] if side == 0 else np.s_[0:3, :]
                lip_dark = np.s_[hh - 1, :] if side == 0 else np.s_[0, :]
            L[inner] += 16
            L[lip_dark] = DARK
            # hazard stripe (3 px wide, 4 px segments) next to the lip
            if horiz:
                sx = slice(ww - 6, ww - 3) if side == 0 else slice(3, 6)
                for y in range(hh):
                    L[y, sx] = ORANGE if (y // 4) % 2 == 0 else DARK
            else:
                sy = slice(hh - 6, hh - 3) if side == 0 else slice(3, 6)
                for x in range(ww):
                    L[sy, x] = ORANGE if (x // 4) % 2 == 0 else DARK
            # horizontal groove across the leaf + rivets
            gy = int(hh * 0.55) if horiz else None
            if horiz:
                L[gy, :] -= 22; L[gy + 1, :] += 10
            for (ry, rx) in ([(5, 4), (hh - 7, 4), (5, ww - 12), (hh - 7, ww - 12)] if horiz else [(4, 5), (4, ww - 8), (hh - 10, 5), (hh - 10, ww - 8)]):
                if 0 <= ry < hh - 1 and 0 <= rx < ww - 1:
                    L[ry:ry + 2, rx:rx + 2] += 26; L[ry + 1, rx + 1] -= 40
            return np.clip(L, 0, 255)
        L0, L1 = leaf_img(0), leaf_img(1)
        rgb = np.zeros((h, w, 3)); vis = np.zeros((h, w), bool)
        if horiz:
            keep = hw - d
            if keep > 0:
                rgb[:, :keep] = L0[:, d:hw]; vis[:, :keep] = True
                rgb[:, w - keep:] = L1[:, :keep]; vis[:, w - keep:] = True
        else:
            keep = hw - d
            if keep > 0:
                rgb[:keep, :] = L0[d:hw, :]; vis[:keep, :] = True
                rgb[h - keep:, :] = L1[:keep, :]; vis[h - keep:, :] = True
        fr[..., :3] = rgb.astype(np.uint8); fr[..., 3] = np.where(vis & mask, 255, 0)
        sheets.append(fr)
    return np.concatenate(sheets, axis=1), (w, h)

meta = {}
for code in "nswe":
    sheet, (w, h) = build(code)
    Image.fromarray(sheet).save(ROOT / f"assets/prod/props/door_wall_{code}.png")
    meta[code] = {"w": w, "h": h, "frames": K}
(ROOT / "data/door_wall.json").write_text(json.dumps(meta, indent=1))
print(meta)
