"""2.2-A3: Sensor-Schienenläufer (`sector1_rail_runner`) -> assets/prod/enemies/rail_runner/<state>_right.png (Zellen 48x48, Radlinie y=45).
Gleiches Verfahren wie der Lade-Mech (Kopie von extract_p22a_mech.py, Maßstab über die Linse). Rohbilder: assets/staging/p22a/rail/
(gen.sh; Referenz simple_1.png = vereinfachte Neuzeichnung von assets/refs/mob_sector1_rail_runner_master.png).
--- ursprüngliche Mech-Beschreibung ---
2.2-A4: Lade-Mech (`sector1_loader_mech`) -> assets/prod/enemies/loader_mech/<state>_right.png (Zellen 80x80, Fußlinie y=76).
Rohbilder (gitignored): assets/staging/p22a/mech/{idle_b,move_a,telegraph_a,attack_a,recover_a}.png = Art-Gen-Posen-Streifen auf Weiß,
Referenz = simple_1.png (vereinfachte Neuzeichnung des gewählten Konzepts `assets/refs/mob_sector1_loader_mech_master.png`, Blick nach rechts).
Verfahren (2.2-A4b, scharf): Maßstab über den Visier-Durchmesser (türkis), Modus-Downsampling auf eine 16-Farben-Palette aus dem Rohbild
(dunkle Linien nur bei Mehrheit), clean_sprite, 1-px-Silhouetten-Umriss, Pflaume statt Schwarz. Kein Mitteln/Median/Hausfarben (machte unscharf). Schild-Teile, die in Angriffsposen vom Körper getrennt sind, bleiben
im selben Frame (Spaltenlücke 28 px). recover.png: Frames 1-2 = recover, Frame 3 = hurt.
Aufruf: python3 scripts/extract_p22a_mech.py"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
sys.path.insert(0, str(Path(__file__).parent))
from extract_v7_prod import flood_remove_white_bg
import p213_common as C
from p22a_small_sprite import build_palette, to_idx, clean_sprite

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "assets/staging/p22a/rail"
OUT = ROOT / "assets/prod/enemies/rail_runner"
TARGET_H, CELL, FOOT = 32, 48, 45  # ~Kapitänsgröße (Nutzer-Entscheid A0)
DARK_SHARE = 0.42  # Räder: dunkle Rillen früher durchlassen, sonst verschwimmt das Fahrwerk zum Klumpen
STRIPS = {"idle": ("idle_a", 4), "move": ("move_b", 6), "telegraph": ("telegraph_b", 3), "attack": ("attack_a", 3), "recover": ("recover_a", 3),
          # 2.2-A3b (Nutzer: „fährt hoch/runter wie ein verschobenes PNG“): Front-/Rückansicht für Fahren und Schießen in der Senkrechten.
          # Bildgenerierung war beim Nachbessern gesperrt (Ausgabenlimit) -> Fahren hoch/runter aus den Idle-Bildern + Reifen-Profil-Lauf,
          # Aufladen/Schuss nach oben aus den Rücken-Idle-Bildern mit aufhellendem Linsen-Schein (siehe POST).
          "idle_down": ("idle_down", 4), "telegraph_down": ("telegraph_down", 3), "attack_down": ("attack_down", 3),
          "idle_up": ("idle_up", 4)}


def mode_down(f, w, h, pal, dark_lum=70, dark_share=0.6):
    """2.2-A4b (scharf statt weich): je Zielpixel die häufigste Palettenfarbe des Rohbilds. Dunkle Linienfarben gewinnen
    nur, wenn sie >= 60 % der Zelle füllen -> innere Konturen verschwinden nicht in Schwarz, Flächen bleiben klar.
    Kein Mitteln/Median: das machte den Mech unscharf (Nutzer-Befund)."""
    idx = to_idx(f, pal)
    H, W = idx.shape
    dark = (pal @ [0.3, 0.59, 0.11]) < dark_lum
    out = np.zeros((h, w, 4), np.uint8)
    for dy in range(h):
        y0 = int(dy * H / h); y1 = max(y0 + 1, int((dy + 1) * H / h))
        for dx in range(w):
            x0 = int(dx * W / w); x1 = max(x0 + 1, int((dx + 1) * W / w))
            c = idx[y0:y1, x0:x1].ravel(); op = c[c >= 0]
            if len(op) < 0.4 * len(c):
                continue
            cnt = np.bincount(op, minlength=len(pal)).astype(float)
            light = cnt * ~dark
            use_light = (cnt * dark).sum() < dark_share * len(op) and light.sum() > 0
            best = int(light.argmax()) if use_light else int(cnt.argmax())
            out[dy, dx, :3] = pal[best]; out[dy, dx, 3] = 255
    return out


def outline(c, col=(38, 32, 48)):
    """Dunkler 1-px-Umriss nur an der äußeren Silhouette (gemischt 55 %, wie die Konturen im Rohbild)."""
    a = c[..., 3] > 0
    edge = a & ~ndi.binary_erosion(a)
    o = c.copy()
    m = edge & ((o[..., :3].astype(float) @ [0.3, 0.59, 0.11]) > 60)
    o[m, :3] = (o[m, :3].astype(float) * 0.45 + np.array(col) * 0.55).astype(np.uint8)
    return o


def strip_ground_line(rgba):
    """Entfernt mitgezeichnete Boden-/Wandlinien: lange, dünne waagrechte UND senkrechte Läufe."""
    out = _strip_h(rgba)
    return np.ascontiguousarray(_strip_h(np.ascontiguousarray(out.transpose(1, 0, 2))).transpose(1, 0, 2))


def _strip_h(rgba):
    a = rgba[..., 3] > 0
    out = rgba.copy()
    for y in range(a.shape[0]):
        row = a[y]
        x = 0
        while x < len(row):
            if row[x]:
                x1 = x
                while x1 < len(row) and row[x1]:
                    x1 += 1
                if x1 - x > 160:  # länger als jeder Mech breit ist -> Linie
                    seg = a[max(0, y - 6):y + 7, x:x1]
                    thin = seg.sum(0) <= 8
                    out[y, x:x1][thin] = 0
                x = x1
            else:
                x += 1
    return out


def segments(occ, gap):
    segs, start, last = [], None, None
    for i, v in enumerate(occ):
        if v:
            if start is None:
                start = i
            elif i - last > gap:
                segs.append([start, last + 1]); start = i
            last = i
    if start is not None:
        segs.append([start, last + 1])
    return segs


GRID = {"move_c"}  # Streifen, die Art Gen als Raster (mehrere Reihen) gemalt hat


def frames_grid(name, n):
    """Raster-Schnitt: erst Reihen an waagrechten Lücken, dann je Reihe Frames an senkrechten Lücken; n größte, Lesereihenfolge."""
    raw = strip_ground_line(flood_remove_white_bg(Image.open(RAW / f"{name}.png")))
    a = ndi.binary_opening(raw[..., 3] > 0, iterations=1)
    raw[~a] = 0
    fr = []
    for y0, y1 in segments(a.sum(1) > 0, 20):
        row = a[y0:y1]
        for x0, x1 in segments(row.sum(0) > 0, 12):
            sub = raw[y0:y1, x0:x1]
            ys, xs = np.nonzero(sub[..., 3] > 0)
            fr.append((y0, x0, sub[ys.min():ys.max() + 1, xs.min():xs.max() + 1]))
    area = [int((f[..., 3] > 0).sum()) for _, _, f in fr]
    keep = sorted(sorted(range(len(fr)), key=lambda i: -area[i])[:n], key=lambda i: (fr[i][0] // 50, fr[i][1]))
    return [fr[i][2] for i in keep]


def frames_of(name, n):
    if name in GRID:
        return frames_grid(name, n)
    raw = strip_ground_line(flood_remove_white_bg(Image.open(RAW / f"{name}.png")))
    rgb = raw[..., :3].astype(int)
    white = (raw[..., 3] > 0) & (rgb.min(-1) >= 222) & (rgb.max(-1) - rgb.min(-1) < 26)
    # 2.2-A3: weiß glühende Linse (Aufladen/Schuss) behalten: Weiß-Inseln, die an Mint grenzen, sind Licht, kein Hintergrund
    teal = (raw[..., 3] > 0) & (rgb[..., 1] > 150) & (rgb[..., 2] > 130) & (rgb[..., 1] - rgb[..., 0] > 50)
    lab, _ = ndi.label(white)
    near = ndi.binary_dilation(teal, iterations=4)
    ids = np.unique(lab[near & white]); ids = ids[ids > 0]
    glow = np.isin(lab, ids) & white
    raw[white & ~glow] = 0  # eingeschlossene Weiß-Reste
    raw[glow, :3] = (214, 255, 238); raw[glow, 3] = 255
    a = ndi.binary_opening(raw[..., 3] > 0, iterations=1)
    raw[~a] = 0
    ys_all = np.nonzero(a.sum(1) > 0)[0]
    y0, y1 = ys_all.min(), ys_all.max() + 1
    # Streifen = n gleich breite Zellen; Schnitt je Grenze an der dünnsten Spalte in ±45 px (Frames liegen eng, Schild ragt oft heraus)
    colocc = a.sum(0).astype(float)
    W = a.shape[1]
    xs0 = np.nonzero(colocc > 0)[0]
    x_lo, x_hi = xs0.min(), xs0.max() + 1
    cuts = [x_lo]
    for i in range(1, n):
        c = x_lo + (x_hi - x_lo) * i / n
        lo, hi = int(c - 45), int(c + 45)
        cuts.append(lo + int(np.argmin(colocc[lo:hi])))
    cuts.append(x_hi)
    fr = []
    for x0, x1 in zip(cuts[:-1], cuts[1:]):
        sub = raw[y0:y1, x0:x1]
        ys, xs = np.nonzero(sub[..., 3] > 0)
        fr.append(sub[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
    area = [int(f[..., 3].astype(bool).sum()) for f in fr]
    keep = sorted(sorted(range(len(fr)), key=lambda i: -area[i])[:n])  # n größte, Lesereihenfolge bleibt
    return [fr[i] for i in keep]


def eye_diam(rgba):
    r, g, b = [rgba[..., i].astype(int) for i in range(3)]
    m = (rgba[..., 3] > 0) & (g > 150) & (b > 130) & (r < 150) & (g - r > 60)
    return 2 * np.sqrt(m.sum() / np.pi)


def tire_mask(c):
    """Reifen/Fahrwerk: bräunliche, mittel-dunkle Pixel im unteren Teil der Figur (Kuppel ist blau, Linse mint)."""
    a = c[..., 3] > 0
    ys = np.nonzero(a.any(1))[0]
    top, bot = ys.min(), ys.max()
    rgb = c[..., :3].astype(int)
    lum = rgb @ np.array([0.3, 0.59, 0.11])
    yy = np.arange(c.shape[0])[:, None]
    m = a & (yy > top + 0.55 * (bot - top)) & (rgb[..., 0] >= rgb[..., 2] + 8) & (lum > 34) & (lum < 105)
    lab, n = ndi.label(m)
    if n == 0:
        return m
    sizes = ndi.sum(m, lab, range(1, n + 1))
    keep = [i + 1 for i, sz in enumerate(sizes) if sz >= 0.25 * sizes.max()]   # nur die Radblöcke, keine Kabelreste
    return np.isin(lab, keep)


def tread(c, phase, axis):
    """Profil-Lauf: helle Rillen wandern pro Bild um 1 px in Fahrtrichtung -> Räder rollen sichtbar.
    axis 'x' = Seitenansicht (Rillen senkrecht, wandern waagrecht), 'y' = Front/Rücken (Rillen waagrecht, wandern senkrecht)."""
    o = c.copy()
    m = tire_mask(c)
    yy, xx = np.mgrid[0:c.shape[0], 0:c.shape[1]]
    k = (xx if axis == "x" else yy) - phase
    hi = m & ((k % 4) == 0) & ~ndi.binary_erosion(m, iterations=2) | m & ((k % 4) == 0) & ((xx + yy) % 2 == 0)
    o[hi, :3] = (o[hi, :3] * 0.62 + np.array([168, 142, 98]) * 0.38).astype(np.uint8)
    return o


def glow(c, amt):
    """Linsen-Schein aufhellen (Aufladen/Schuss nach oben aus der Rückansicht)."""
    o = c.copy()
    rgb = o[..., :3].astype(int)
    m = (o[..., 3] > 0) & (rgb[..., 1] > 140) & (rgb[..., 2] > 120) & (rgb[..., 1] - rgb[..., 0] > 40)
    m = ndi.binary_dilation(m, iterations=1 if amt > 0.6 else 0) & (o[..., 3] > 0) if amt > 0.6 else m
    o[m, :3] = (o[m, :3] * (1 - amt) + np.array([226, 255, 242]) * amt).astype(np.uint8)
    return o


def shift(c, dy):
    o = np.zeros_like(c)
    if dy >= 0:
        o[dy:] = c[:c.shape[0] - dy]
    else:
        o[:dy] = c[-dy:]
    return o


def post(results):
    """2.2-A3b: Räder rollen sichtbar (Profil-Lauf in Fahrtrichtung, Takt = 1 px/Bild); Fahren/Schießen hoch/runter."""
    results["move"] = [tread(c, i, "x") for i, c in enumerate(results["move"])]
    dn, up = results["idle_down"], results["idle_up"]
    results["move_down"] = [tread(dn[j], i, "y") for i, j in enumerate([0, 1, 0, 1, 0, 1])]
    results["move_up"] = [tread(up[j], -i, "y") for i, j in enumerate([0, 1, 0, 1, 0, 1])]
    results["telegraph_up"] = [glow(up[0], 0.25), glow(up[2], 0.55), glow(shift(up[1], 1), 0.85)]
    results["attack_up"] = [glow(shift(up[2], 1), 0.95), glow(shift(up[2], 2), 0.8), glow(up[0], 0.4)]


def main():
    raw = {k: frames_of(f, n) for k, (f, n) in STRIPS.items()}
    for k, fr in raw.items():
        print(k, [f.shape[:2] for f in fr])
    sample = np.concatenate([f.reshape(-1, 4) for fr in raw.values() for f in fr])
    pal = build_palette(sample[None], n=20, n_accent=5)  # 2.2-A4b: Messing/Moos/Rost bleiben (Abwechslung erwünscht)
    idle0 = raw["idle"][0]
    sc_idle = TARGET_H / idle0.shape[0]
    eye_tgt = eye_diam(idle0) * sc_idle
    area_tgt = float(np.median([(f[..., 3] > 0).sum() for f in raw["idle"]])) * sc_idle ** 2
    OUT.mkdir(parents=True, exist_ok=True)
    results = {}
    for k, fr in raw.items():
        eyes = [eye_diam(f) for f in fr]
        bright = [e for e in eyes if e > 0.5 * max(eyes)] if max(eyes) > 5 else []
        sc_eye = eye_tgt / float(np.median(bright)) if bright else 0.0  # Rückenansicht: kein Auge
        area = float(np.median([(f[..., 3] > 0).sum() for f in fr]))
        sc_area = np.sqrt(area_tgt / area)
        # Auge ist in Recover/Hurt Spirale/Strich -> unzuverlässig; dann zählt die Fläche
        sc = sc_eye if sc_eye and abs(sc_eye / sc_area - 1) < 0.12 else sc_area
        if k in ("telegraph", "telegraph_down", "attack_down", "idle_down", "idle_up"):  # Linse glüht / andere Ansicht -> Augen-Maß zu groß, Fläche ist verlässlicher
            sc = sc_area
        cells = []
        for f in fr:
            w, h = max(2, round(f.shape[1] * sc)), max(2, round(f.shape[0] * sc))
            sm = mode_down(f, w, h, pal, dark_share=DARK_SHARE)
            ys, xs = np.nonzero(sm[..., 3] > 0)
            sm = sm[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
            lum = sm[..., :3].astype(float) @ [0.3, 0.59, 0.11]
            sm[(sm[..., 3] > 0) & (lum < 38), :3] = (40, 30, 34)  # nie Schwarz: warmes Pflaume #281e22
            h, w = sm.shape[:2]
            cell = np.zeros((CELL, CELL, 4), np.uint8)
            x0, y0 = CELL // 2 - w // 2, FOOT - h
            cy0, cx0 = max(0, y0), max(0, x0)
            cell[cy0:min(CELL, y0 + h), cx0:min(CELL, x0 + w)] = sm[cy0 - y0:min(CELL, y0 + h) - y0, cx0 - x0:min(CELL, x0 + w) - x0]
            cells.append(cell)
            if h > CELL - 2 or w > CELL:
                print("  WARN Frame zu groß", k, w, h)
        print(f"{k}: Maßstab {sc:.4f}, Frames {[c.shape for c in cells][0]}, Größen", [tuple(int(np.ptp(np.nonzero(c[..., 3])[i])) + 1 for i in (1, 0)) for c in cells])
        results[k] = cells
    for k, cells in results.items():
        cells = [outline(clean_sprite(c, passes=2)) for c in cells]
        for c in cells:
            lum = c[..., :3].astype(float) @ [0.3, 0.59, 0.11]
            c[(c[..., 3] > 0) & (lum < 38), :3] = (40, 30, 34)  # nie Schwarz: warmes Pflaume #281e22
        results[k] = cells
    post(results)
    for k, cells in results.items():
        if k == "recover":
            Image.fromarray(np.concatenate(cells[:2], 1), "RGBA").save(OUT / "recover_right.png")
            Image.fromarray(cells[2], "RGBA").save(OUT / "hurt_right.png")
        else:
            name = k if "_" in k else f"{k}_right"
            Image.fromarray(np.concatenate(cells, 1), "RGBA").save(OUT / f"{name}.png")
    print("Palette", len(pal), "->", OUT)


if __name__ == "__main__":
    main()
