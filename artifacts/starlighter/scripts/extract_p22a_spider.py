"""2.2-A2: Schrott-Spinne (`sector1_scrap_spider`) -> assets/prod/enemies/scrap_spider/<state>_right.png (Zellen 48x48, Fußlinie y=46).
Rohbilder (gitignored): assets/staging/p22a/spider/{idle,move2_a,telegraph,attack2_b,recover2_a}.png = Art-Gen-Posen-Streifen auf Weiß,
Referenz = simple_1.png (vereinfachte Neuzeichnung des gewählten Konzepts `assets/refs/mob_sector1_scrap_spider_master.png`).
- Maßstab: über den Augen-Durchmesser (türkise Fläche) – in jedem Streifen gleich groß -> kein Größensprung zwischen Animationen.
  Weicht er >12 % vom Flächen-Maßstab (Median-Fläche wie Idle) ab, gilt die Fläche (Recover/Hurt: Auge als Spirale/Strich).
  Ziel: Idle-Frame 1 ist TARGET_H px hoch.
- Herunterrechnen: p22a_small_sprite (gemeinsame k-means-Palette über alle Streifen, Modus statt Median, Akzent-Bonus).
- Bodenlinie, die Art Gen manchmal mitzeichnet, wird entfernt (lange flache waagrechte Läufe).
- recover.png: Frames 1-2 = recover, Frame 3 = hurt.
Aufruf: python3 scripts/extract_p22a_spider.py"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
sys.path.insert(0, str(Path(__file__).parent))
from extract_v7_prod import flood_remove_white_bg
import p213_common as C
from p22a_small_sprite import build_palette, to_idx, mode_downsample

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "assets/staging/p22a/spider"
OUT = ROOT / "assets/prod/enemies/scrap_spider"
TARGET_H, CELL, FOOT = 26, 48, 46
# Zustand -> (Rohbild, Frames). move/attack/recover in Runde 2 neu erzeugt (ohne schwarze Konturen, Recover/Hurt lesbar).
STRIPS = {"idle": ("idle", 4), "move": ("move2_a", 6), "telegraph": ("telegraph", 3), "attack": ("attack2_b", 3), "recover": ("recover2_a", 3)}


def strip_ground_line(rgba):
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
                if x1 - x > 120:  # länger als jede Spinne breit ist -> Linie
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


def frames_of(name, n):
    raw = strip_ground_line(flood_remove_white_bg(Image.open(RAW / f"{name}.png")))
    rgb = raw[..., :3].astype(int)
    raw[(rgb.min(-1) >= 222) & (rgb.max(-1) - rgb.min(-1) < 26)] = 0  # eingeschlossene Weiß-Reste zwischen den Beinen
    a = ndi.binary_opening(raw[..., 3] > 0, iterations=1)
    raw[~a] = 0
    bands = [b for b in segments(a.sum(1) > 0, 12) if b[1] - b[0] > 40]
    fr = []
    for y0, y1 in bands:
        cols = [c for c in segments(a[y0:y1].sum(0) > 0, 4)]
        merged = []
        for c in cols:  # kleine Stücke (abgelöste Beinspitzen) an den nächsten Nachbarn hängen
            if merged and (c[1] - c[0] < 40 or merged[-1][1] - merged[-1][0] < 40):
                merged[-1][1] = c[1]
            else:
                merged.append(c)
        for x0, x1 in merged:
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


def main():
    raw = {k: frames_of(f, n) for k, (f, n) in STRIPS.items()}
    for k, fr in raw.items():
        print(k, [f.shape[:2] for f in fr])
    sample = np.concatenate([f.reshape(-1, 4) for fr in raw.values() for f in fr])
    pal = build_palette(sample[None], n=14, n_accent=3)
    idle0 = raw["idle"][0]
    sc_idle = TARGET_H / idle0.shape[0]
    eye_tgt = eye_diam(idle0) * sc_idle
    area_tgt = float(np.median([(f[..., 3] > 0).sum() for f in raw["idle"]])) * sc_idle ** 2
    OUT.mkdir(parents=True, exist_ok=True)
    for k, fr in raw.items():
        eyes = [eye_diam(f) for f in fr]
        bright = [e for e in eyes if e > 0.5 * max(eyes)]
        sc_eye = eye_tgt / float(np.median(bright))
        area = float(np.median([(f[..., 3] > 0).sum() for f in fr]))
        sc_area = np.sqrt(area_tgt / area)
        # Auge ist in Recover/Hurt Spirale/Strich -> unzuverlässig; dann zählt die Fläche
        sc = sc_eye if abs(sc_eye / sc_area - 1) < 0.12 else sc_area
        cells = []
        for f in fr:
            w, h = max(2, round(f.shape[1] * sc)), max(2, round(f.shape[0] * sc))
            sm = mode_downsample(to_idx(f, pal), pal, w, h)
            ys, xs = np.nonzero(sm[..., 3] > 0)
            sm = C.lineless_top(sm[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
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
        if k == "recover":
            Image.fromarray(np.concatenate(cells[:2], 1), "RGBA").save(OUT / "recover_right.png")
            Image.fromarray(cells[2], "RGBA").save(OUT / "hurt_right.png")
        else:
            Image.fromarray(np.concatenate(cells, 1), "RGBA").save(OUT / f"{k}_right.png")
    print("Palette", len(pal), "->", OUT)


if __name__ == "__main__":
    main()
