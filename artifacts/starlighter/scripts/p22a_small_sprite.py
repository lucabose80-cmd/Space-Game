"""2.2-A: Herunterrechnen kleiner Gegner-Sprites (16–40 px) aus hochaufgelösten Art-Gen-Bildern.
Warum nicht nur crisp_median_downsample: Median + nachträgliche Quantisierung mischt kleine Akzente (Auge, Lichter)
in die Körperfarbe und lässt 1-px-Beine verschwinden -> Sprite wirkt matschig/„gepresst“.
Hier: (1) Palette per k-means aus dem Rohbild (Akzentfarben = hohe Sättigung/Helligkeit bekommen eigene Cluster),
(2) Rohbild auf Palette abbilden, (3) je Zielpixel die häufigste Palettenfarbe mit Akzent-Bonus (Modus statt Median),
(4) Deckung: Zelle zählt ab `cov`, dunkle dünne Strukturen (Beine) schon ab `thin_cov`."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.cluster.vq import kmeans2
sys.path.insert(0, str(Path(__file__).parent))
from extract_v7_prod import flood_remove_white_bg


def sat_val(rgb):
    mx = rgb.max(-1).astype(float); mn = rgb.min(-1).astype(float)
    return np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0), mx


def build_palette(rgba, n=12, n_accent=3, seed=7):
    px = rgba[rgba[..., 3] > 0][:, :3].astype(float)
    s, v = sat_val(px)
    acc = px[(s > 0.45) & (v > 150)]
    rng = np.random.default_rng(seed)
    base = px[rng.choice(len(px), min(len(px), 40000), replace=False)]
    pal, _ = kmeans2(base, n - (n_accent if len(acc) > 50 else 0), seed=seed, minit='++')
    if len(acc) > 50:
        ap, _ = kmeans2(acc[rng.choice(len(acc), min(len(acc), 8000), replace=False)], n_accent, seed=seed, minit='++')
        pal = np.vstack([pal, ap])
    return np.clip(np.round(pal), 0, 255)


def to_idx(rgba, pal):
    rgb = rgba[..., :3].astype(float)
    d = ((rgb[..., None, :] - pal[None, None]) ** 2).sum(-1)
    idx = d.argmin(-1); idx[rgba[..., 3] == 0] = -1
    return idx


def mode_downsample(idx, pal, dst_w, dst_h, cov=0.42, thin_cov=0.22, accent_w=2.2):
    s, v = sat_val(pal)
    wgt = np.where((s > 0.45) & (v > 150), accent_w, 1.0)
    dark = v < 110
    H, W = idx.shape
    out = np.zeros((dst_h, dst_w, 4), np.uint8)
    for dy in range(dst_h):
        y0 = int(round(dy * H / dst_h)); y1 = max(y0 + 1, int(round((dy + 1) * H / dst_h)))
        for dx in range(dst_w):
            x0 = int(round(dx * W / dst_w)); x1 = max(x0 + 1, int(round((dx + 1) * W / dst_w)))
            c = idx[y0:y1, x0:x1].ravel(); op = c[c >= 0]
            if not len(op):
                continue
            f = len(op) / len(c)
            cnt = np.bincount(op, minlength=len(pal)).astype(float)
            best = int((cnt * wgt).argmax())
            if f >= cov or (f >= thin_cov and dark[best]):
                out[dy, dx, :3] = pal[best]; out[dy, dx, 3] = 255
    return out


def crop_alpha(rgba):
    ys, xs = np.nonzero(rgba[..., 3] > 0)
    return rgba[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def still(path, h, n=12):
    raw = crop_alpha(flood_remove_white_bg(Image.open(path)))
    pal = build_palette(raw, n)
    w = max(2, round(raw.shape[1] * h / raw.shape[0]))
    return mode_downsample(to_idx(raw, pal), pal, w, h), pal


def clean_sprite(sm, passes=2, keep_accent=True):
    """2.2-A2c Entrauschen (Krabbler/Kapitän-Look = ruhige Farbflächen statt Einzelpixel-Rauschen):
    (1) Einzelpixel im Inneren, deren Farbe keiner der 8 Nachbarn teilt, nehmen die Mehrheitsfarbe an (Akzente wie
        das Auge bleiben), (2) Farbe nur 1x in der Nachbarschaft bei klarer Mehrheit (>=5) -> ebenfalls Mehrheit,
    (3) einzelne Streupixel ohne Nachbarn fallen weg, (4) 1-px-Löcher/Kerben in der Silhouette (>=3 von 4 Nachbarn
        deckend) werden mit der Mehrheitsfarbe gefüllt."""
    out = sm.copy()
    H, W = out.shape[:2]
    for _ in range(passes):
        src = out.copy()
        op = src[..., 3] > 0
        key = (src[..., 0].astype(np.int64) << 16) | (src[..., 1].astype(np.int64) << 8) | src[..., 2]
        s, v = sat_val(src[..., :3].reshape(-1, 3).astype(float))
        acc = ((s > 0.45) & (v > 150)).reshape(H, W) if keep_accent else np.zeros((H, W), bool)
        for y in range(H):
            for x in range(W):
                nb = [(y + dy, x + dx) for dy in (-1, 0, 1) for dx in (-1, 0, 1) if (dy or dx) and 0 <= y + dy < H and 0 <= x + dx < W]
                onb = [(yy, xx) for yy, xx in nb if op[yy, xx]]
                orth = sum(1 for yy, xx in nb if abs(yy - y) + abs(xx - x) == 1 and op[yy, xx])
                if op[y, x]:
                    if not onb:
                        out[y, x] = 0
                        continue
                    if acc[y, x] or orth < 4:
                        continue
                    ks = [key[p] for p in onb]
                    same = ks.count(key[y, x])
                    best = max(set(ks), key=ks.count)
                    if same == 0 or (same == 1 and ks.count(best) >= 5):
                        yy, xx = onb[ks.index(best)]
                        out[y, x] = src[yy, xx]
                elif orth >= 3:
                    ks = [key[p] for p in onb]
                    best = max(set(ks), key=ks.count)
                    yy, xx = onb[ks.index(best)]
                    out[y, x] = src[yy, xx]
    return out


def avg_downsample(rgba, dst_w, dst_h, cov=0.42, thin_cov=0.2):
    """2.2-A2d: Mittelwert statt Modus je Zielpixel -> Textur/Kratzer des Rohbilds werden zu weichen Verläufen
    (Krabbler-Look) statt zu Farbflecken. Dünne dunkle Teile (Beine) zählen schon ab `thin_cov` Deckung."""
    H, W = rgba.shape[:2]
    out = np.zeros((dst_h, dst_w, 4), np.uint8)
    a = rgba[..., 3] > 0
    rgb = rgba[..., :3].astype(float)
    for dy in range(dst_h):
        y0 = int(round(dy * H / dst_h)); y1 = max(y0 + 1, int(round((dy + 1) * H / dst_h)))
        for dx in range(dst_w):
            x0 = int(round(dx * W / dst_w)); x1 = max(x0 + 1, int(round((dx + 1) * W / dst_w)))
            m = a[y0:y1, x0:x1]
            f = m.mean() if m.size else 0
            if f <= 0:
                continue
            px = rgb[y0:y1, x0:x1][m]
            col = px.mean(0)
            # Akzent (Auge) setzt sich durch, wenn deutlich vorhanden
            s, v = sat_val(px)
            acc = (s > 0.45) & (v > 150)
            if acc.mean() > 0.3:
                # Auge: helle Pixel (inkl. weißem Glanzpunkt) mitteln -> Glanzzelle bleibt heller als der Rand
                col = px[v > 150].mean(0)
            dark = col.max() < 110
            if f >= cov or (f >= thin_cov and dark):
                out[dy, dx, :3] = np.clip(col, 0, 255); out[dy, dx, 3] = 255
    return out


def quantize(sm, pal):
    """Auf Palette abbilden (ohne Dithering), Alpha bleibt hart."""
    out = sm.copy()
    op = sm[..., 3] > 0
    px = sm[op][:, :3].astype(float)
    d = ((px[:, None, :] - pal[None]) ** 2).sum(-1)
    out[op, :3] = pal[d.argmin(1)].astype(np.uint8)
    return out


def punch_palette(pal, contrast=1.35, sat=1.25, pivot=None):
    """2.2-A2e: Mittelwert-Downsampling spült Schatten/Glanz weg -> Palette wirkt gedämpft (Krabbler: Helligkeit
    0.11–0.72, Spinne vorher 0.21–0.73). Helligkeit um den Mittelwert spreizen und Sättigung anheben (HSV)."""
    import colorsys
    p = np.asarray(pal, float) / 255
    hsv = np.array([colorsys.rgb_to_hsv(*c) for c in p])
    piv = hsv[:, 2].mean() if pivot is None else pivot
    hsv[:, 2] = np.clip(piv + (hsv[:, 2] - piv) * contrast, 0, 1)
    hsv[:, 1] = np.clip(hsv[:, 1] * sat, 0, 1)
    return np.round(np.array([colorsys.hsv_to_rgb(*c) for c in hsv]) * 255)


def match_house_palette(pal):
    """2.2-A2f: Palette an die Farbwelt der fertigen Gegner/des Kapitäns angleichen (gemessen am Krabbler
    v7_mob_corvette: Körper Blau s≈0.26–0.33, Auge gedecktes Mint s≈0.32 v≈0.80, Schatten Pflaume v≈0.14).
    Ohne Angleichung: Körper fast grau (s≈0.15) und Akzente neon (Auge s 0.78 v 1.0, Gold s 0.65 v 0.88) ->
    wirkt gleichzeitig blass und grell. Regeln in HSV, je Farbton-Gruppe."""
    import colorsys
    out = []
    for c in np.asarray(pal, float) / 255:
        h, s, v = colorsys.rgb_to_hsv(*c)
        hd = h * 360
        if 140 <= hd <= 200 and s > 0.35:           # Auge/Leuchten: Mint wie Krabbler-Auge
            s, v = min(s, 0.42), min(v, 0.84)
        elif 15 <= hd <= 60 and s > 0.3:            # Gold/Messing: warm, aber nicht grell
            s, v = min(s * 0.78, 0.5), min(v, 0.8)
        elif 190 <= hd <= 300 or s < 0.2:           # Körper/Beine: kühles Blaugrau mit Farbe statt Grau
            h = (225 if s < 0.2 and v > 0.28 else hd) / 360 if (s >= 0.2 or v > 0.28) else h
            s = min(max(s * 1.7, 0.22 if v > 0.28 else s), 0.34)
        if v < 0.32:                                # Schatten tiefer, Richtung Pflaume
            v = v * 0.72
        out.append(colorsys.hsv_to_rgb(h, s, v))
    return np.round(np.array(out) * 255)
