"""2.1.5-D: Türen als Wandsegment-Sprites. Pro Richtung ein eigenes Frame-Sheet `door_wall_{n,s,w,e}.png` (K=12 Frames nebeneinander).
Das Sprite deckt GENAU die Türöffnung des Basisdecks ab (Maske = dunkle Kavität, konvexe Hülle, 1 px Rand): nichts ragt über Rahmen/Wand,
nichts bleibt offen. Alle Pixel außerhalb der Maske sind transparent -> die Wand kommt 1:1 aus dem Deck (Naht = 0).
Frame 0 = zu, Frame K-1 = offen (komplett transparent = Deckpixel der Kavität). Zwei Schotthälften fahren um GANZE Pixel
(N/S seitlich, W/E entlang der Türlänge im Wand-Schrägwinkel 2:1 – keine Verzerrung, die Platte liegt in Wandebene).
Keine Skalierung/Interpolation. Farben: Ringfarbe der Wand um die Öffnung, Palette-Snap (Raumpalette + Plum + Hazard-Orange)."""
import json
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from scipy.spatial import ConvexHull

sys.path.insert(0, str(Path(__file__).parent))
import p213_common as C

ROOT = C.ROOT
K = 12
DECK = np.array(Image.open(ROOT / "assets/prod/sector1_open_deck_bg.png").convert("RGB")).astype(int)
SEARCH = {"n": (286, 28, 68, 52, (320, 48)), "s": (286, 300, 68, 48, (320, 318)),
          "w": (14, 134, 62, 100, (36, 196)), "e": (564, 134, 62, 100, (600, 196))}
SLOPE = {"n": 0.0, "s": 0.0, "w": 0.5, "e": -0.5}   # Wand-Schrägwinkel der Seitenwände (2:1)
ORANGE = np.array([0xB0, 0x6A, 0x2A], float); DARK = np.array(C.PLUM, float)


def cavity_mask(code):
    x, y, w, h, (cx, cy) = SEARCH[code]
    sub = DECK[y:y + h, x:x + w]
    navy = ((sub[..., 2] - sub[..., 0]) >= 8) & (sub.sum(2) < 200)
    er = ndi.binary_erosion(navy, iterations=2)
    lab, _ = ndi.label(er)
    m = ndi.binary_dilation(lab == lab[cy - y, cx - x], iterations=2) & navy
    ys, xs = np.nonzero(m); pts = np.stack([xs, ys], 1)
    hull = ConvexHull(pts); poly = [tuple(int(v) for v in pts[i]) for i in hull.vertices]
    im = Image.new("L", (w, h), 0); ImageDraw.Draw(im).polygon(poly, fill=1, outline=1)
    mm = np.array(im).astype(bool)
    mm |= ndi.binary_dilation(mm, iterations=1) & navy          # 1 px Kontur-Navy mitnehmen -> keine Lücke zum Rahmen
    full = np.zeros(DECK.shape[:2], bool); full[y:y + h, x:x + w] = mm
    return full


def ring_color(mask):
    ring = ndi.binary_dilation(mask, iterations=9) & ~ndi.binary_dilation(mask, iterations=2)
    px = DECK[ring]; l = 0.3 * px[:, 0] + 0.59 * px[:, 1] + 0.11 * px[:, 2]
    px = px[(l > 40) & (l < 110) & (px[:, 1] - px[:, 0] < 6) & (px[:, 2] - px[:, 0] < 16)]
    return np.median(px, axis=0)


def plate(e, tb, B, hw, col, rng_noise):
    """Farbe der Schotthälfte an (Abstand zur Mittelfuge e, Quer-Position tb). Licht oben-links."""
    c = col.copy()
    if e == 0: return DARK.copy()                                  # Fuge
    if e in (1, 2): c = c + 16
    elif 3 <= e <= 5: c = ORANGE.copy() if (tb // 4) % 2 == 0 else DARK.copy()  # Hazard-Streifen entlang der Fuge
    elif e == 6: c = DARK.copy()
    else:
        c = c + rng_noise
        if tb == 0 or e == hw - 1: c = c + 14                      # lit outer rim
        if tb == B - 1: c = c - 22
        if 8 <= e < hw - 3 and 3 <= tb < B - 3:                    # eingelassenes Paneel
            c = c + 5
            if e == 8 or tb == 3: c = c - 18                       # innere Kante (Schatten oben/seam)
            if e == hw - 4 or tb == B - 4: c = c + 12              # lit edge
        if tb == int(B * 0.55): c = c - 22
        if tb == int(B * 0.55) + 1: c = c + 10
        for (re, rt) in ((hw - 8, 5), (hw - 8, B - 7), (10, 5), (10, B - 7)):  # Nieten
            if re <= e < re + 2 and rt <= tb < rt + 2:
                c = c + (26 if (e == re and tb == rt) else -30 if (e == re + 1 and tb == rt + 1) else 8)
    return np.clip(c, 0, 255)


def build(code):
    mask = cavity_mask(code)
    ys, xs = np.nonzero(mask)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    w, h = x1 - x0 + 1, y1 - y0 + 1
    col = ring_color(mask)
    horiz = code in ("n", "s")
    s = SLOPE[code]
    # Flachraum-Koordinaten: a = Schieberichtung (zentriert), b = Querrichtung (0..B-1)
    a = np.zeros((h, w)); b = np.zeros((h, w))
    for yy in range(h):
        for xx in range(w):
            if horiz:
                a[yy, xx] = xx; b[yy, xx] = yy
            else:
                b[yy, xx] = xx if code == "w" else (w - 1 - xx)
                a[yy, xx] = yy - np.floor(s * xx) if s >= 0 else yy - np.ceil(s * xx)
    m = mask[y0:y1 + 1, x0:x1 + 1]
    a_c = (a[m].min() + a[m].max()) / 2.0
    a = a - a_c
    hw = int(np.ceil(max(abs(a[m].min()), abs(a[m].max())))) + 1
    B = int(b[m].max()) + 1
    rng = np.random.default_rng(215 + ord(code))
    noise_tab = rng.integers(-3, 4, size=(hw + 2, B + 2))
    # Rand-Abdunklung (Tiefe): Pixel mit Abstand <= 1 zur Maskengrenze oben/links dunkler
    edt = ndi.distance_transform_edt(m)
    pal = C.load_palette(["#b06a2a", "#281e22"])
    frames = []
    for t in range(K):
        u = t / (K - 1); p = 0.85 * u + 0.15 * (0.5 - 0.5 * np.cos(u * np.pi)); d = int(round(p * hw))
        fr = np.zeros((h, w, 4), np.uint8)
        for yy in range(h):
            for xx in range(w):
                if not m[yy, xx]: continue
                av = a[yy, xx]
                if av < 0: la = av + d; side = 0
                else: la = av - d; side = 1
                # sichtbar nur wenn die Platte noch dort liegt: obere Hälfte deckt av < -d, untere av >= d
                if (side == 0 and av + d >= 0) or (side == 1 and av - d < 0): continue
                e = int(min(hw - 1, max(0, round(abs(la) - (0.5 if side == 0 else 0)))))
                tb = int(min(B - 1, max(0, b[yy, xx])))
                c = plate(e, tb, B, hw, col, noise_tab[min(e, hw + 1), min(tb, B + 1)])
                if edt[yy, xx] <= 1.0 and (xx > 0 or yy > 0): c = c - 16
                fr[yy, xx, :3] = np.clip(c, 0, 255).astype(np.uint8); fr[yy, xx, 3] = 255
        fr = C.map_to_palette(fr, pal)
        frames.append(fr)
    sheet = np.concatenate(frames, axis=1)
    meta = {"x": int(x0), "y": int(y0), "w": int(w), "h": int(h), "frames": K}
    return sheet, meta


def main():
    meta = {}
    for code in "nswe":
        sheet, mt = build(code)
        Image.fromarray(sheet, "RGBA").save(ROOT / f"assets/prod/props/door_wall_{code}.png")
        meta[code] = mt
        print(code, mt)
    (ROOT / "data/door_wall.json").write_text(json.dumps(meta, indent=1))


if __name__ == "__main__":
    main()
