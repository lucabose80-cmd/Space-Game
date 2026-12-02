"""2.1.6-A: Truhe nach Moonlighter-Bauweise (steile Draufsicht, Deckel dominiert, Messing-Endbänder, Schloss vorne;
offen = Deckel nach hinten geklappt, Innenraum dunkel, KEIN Leuchten). Rohbild `assets/staging/p216/chest_b.png`
(Art-Gen, 3 Zustände zu | Spalt | offen, weißer Hintergrund) -> `assets/prod/v7_crate_sector1.png` (10 Frames à 32x48).
Ein gemeinsamer Downsample-Faktor für alle Zustände (keine Einzel-Skalierung), Grundlinie bündig, Palette = Raumpalette.
Frames: 0 zu · 1-2 Anticipation (1 px gestaucht) · 3-4 Spalt · 5-6 offen mit Überschwinger (Deckel 1 px höher) · 7-9 offen."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
from extract_v7_prod import flood_remove_white_bg, crisp_median_downsample
import p213_common as C

CW, CH = 32, 44
LID_SPLIT = 22
DROP_ROWS = [5, 6, 8, 9, 11, 12, 13, 14, 15]       # Deckel-Innenseite 22 -> 13 Zeilen (nur Feldzeilen, Rahmen/Schloss bleiben)


def kmeans_lab(px, k, it=30):
    lab = C._lab(px)
    rng = np.random.default_rng(216)
    cen = [lab[rng.integers(len(lab))]]
    for _ in range(k - 1):                                   # k-means++ Start
        d = ((lab[:, None] - np.array(cen)[None]) ** 2).sum(-1).min(1)
        cen.append(lab[rng.choice(len(lab), p=d / d.sum())])
    cen = np.array(cen)
    for _ in range(it):
        idx = ((lab[:, None] - cen[None]) ** 2).sum(-1).argmin(1)
        cen = np.array([lab[idx == j].mean(0) if (idx == j).any() else cen[j] for j in range(k)])
    idx = ((lab[:, None] - cen[None]) ** 2).sum(-1).argmin(1)
    return np.array([np.median(px[idx == j], 0) for j in range(k) if (idx == j).any()])
TARGET_W = 30
raw = Image.open(C.ROOT / "assets/staging/p216/chest_b.png").convert("RGB")
rgba = flood_remove_white_bg(raw)
a = rgba[..., 3] > 0
cols = np.nonzero(a.any(0))[0]
# Panels über Spaltenlücken trennen
groups, start = [], cols[0]
for p, q in zip(cols[:-1], cols[1:]):
    if q - p > 20: groups.append((start, p)); start = q
groups.append((start, cols[-1]))
assert len(groups) == 3, groups
panels = []
for x0, x1 in groups:
    sub = rgba[:, x0:x1 + 1]
    ys = np.nonzero((sub[..., 3] > 0).any(1))[0]
    panels.append(sub[ys[0]:ys[-1] + 1])
scale = panels[0].shape[1] / TARGET_W          # Quell-Pixel pro Kunst-Pixel, für alle gleich
small = []
for p in panels:
    p = p.copy()
    light = (p[..., :3].min(2) > 200) & (p[..., 3] > 0)      # eingeschlossenes Weiß (Scharnierspalt) -> dunkle Fuge
    p[light, :3] = (24, 18, 22)
    tw, th = max(1, round(p.shape[1] / scale)), max(1, round(p.shape[0] / scale))
    small.append(crisp_median_downsample(p, tw, th))
    print("panel", p.shape[1], "x", p.shape[0], "->", tw, "x", th)
# Gemeinsame Farbreduktion aller Zustände: k-Means in Lab (14 Farben) -> seltene, aber wichtige Farben (Messing, Rost) bleiben
allpx = np.concatenate([t[t[..., 3] > 0][:, :3] for t in small]).astype(float)
pal_k = kmeans_lab(allpx, 14)
# Clusterfarben auf Projektpalette + freigegebene Truhenfarben (check_prop_integration EXTRA) einrasten
sys.path.insert(0, str(Path(__file__).parent))
from check_prop_integration_palette import PALETTE_EXTRA
full = C.load_palette(PALETTE_EXTRA)
pal = np.unique(full[((C._lab(pal_k)[:, None] - C._lab(full)[None]) ** 2).sum(-1).argmin(1)], axis=0)
out = []
for t in small:
    t = C.map_to_palette(t, pal); t = C.despeckle(t, 1); t = C.drop_islands(t, 3); t = C.lineless_top(t)
    out.append(t)
closed, crack, opened = out
# Offener Deckel steht hinten auf: in der Draufsicht nur ein Streifen. Gleichförmige Zeilen des Deckelfelds entfallen (kein Resampling).
lid_rows = [y for y in range(opened.shape[0]) if y < LID_SPLIT]
drop = set(DROP_ROWS)
opened = opened[[y for y in range(opened.shape[0]) if y not in drop]]
# Innenraum: kein Blauschwarz (#000-nah) -> Plum-Tiefe; obere 2 Zeilen = schattierte Rückwand (Tiefe statt flachem Loch)
def deepen(img):
    img = img.copy(); rgb = img[..., :3].astype(int)
    hole = (img[..., 3] > 0) & (rgb.sum(2) < 60)
    img[hole, :3] = (0x1c, 0x14, 0x19)
    ys, xs = np.nonzero(hole)
    if len(ys):
        for x in set(xs.tolist()):
            col = ys[xs == x]; y0 = col.min()
            img[y0, x, :3] = (0x3a, 0x30, 0x2c)
            if y0 + 1 in col: img[y0 + 1, x, :3] = (0x28, 0x1e, 0x22)
    return img
crack, opened = deepen(crack), deepen(opened)
print("open ->", opened.shape)


def place(img, dy=0):
    f = np.zeros((CH, CW, 4), np.uint8)
    h, w = img.shape[:2]
    x = (CW - w) // 2; y = CH - 2 - h + dy        # Grundlinie 2 px über Zellenboden (Kontaktschatten-Platz)
    ys0 = max(0, -y)
    f[y + ys0:y + h, x:x + w] = img[ys0:]
    return f


def squash(img):
    """1 px gestaucht: mittlere Deckelzeile entfällt (keine Interpolation)."""
    k = img.shape[0] // 3
    return np.concatenate([img[:k], img[k + 1:]], 0)


def lift_lid(img, px):
    """Überschwinger: Deckel-Innenseite (obere Hälfte) px höher, Lücke = Scharnierfarbe der Zeile darunter."""
    h = img.shape[0]; k = h // 2
    out = np.zeros((h + px, img.shape[1], 4), np.uint8)
    out[:k] = img[:k]
    out[k:k + px] = img[k:k + 1]
    out[k + px:] = img[k:]
    return out


frames = [place(closed), place(squash(closed)), place(squash(closed)), place(crack), place(crack),
          place(lift_lid(opened, 1)), place(lift_lid(opened, 1)), place(opened), place(opened), place(opened)]
sheet = np.concatenate(frames, 1)
C.save(sheet, C.ROOT / "assets/prod/v7_crate_sector1.png")
Image.fromarray(sheet).resize((sheet.shape[1] * 4, CH * 4), Image.NEAREST).save(C.ROOT / "assets/staging/p216/crate_sheet_x4.png")
print("sheet", sheet.shape)
