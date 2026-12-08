"""2.2-A3b: Schienenläufer-Projektil (Nutzer: „Schüsse hässlich gepixelt“ – bisher Platzhalter-Quadrat aus PlaceholderAtlas).
Rohbild (gitignored): assets/staging/p22a/rail/bolt_a.png = Art-Gen-Streifen, 4 Flugbilder (Plasma-Kugel mit Schweif, nach rechts) + 2 Einschlag-Bilder.
-> assets/prod/vfx/vfx_rail_bolt.png (4 Zellen 16x16, Kugel-Mitte = Zellmitte) und vfx_rail_bolt_hit.png (2 Zellen 16x16),
   dazu _parried-Fassungen (Bernstein, wie die Parade-Farbe 0xffe8a3).
Verfahren: Weiß freistellen (weicher Schein bleibt nur, wo er deutlich farbig ist), Flächenmittel auf Zielgröße, Farben auf eine
kleine Mint-Rampe (5 Stufen) quantisiert -> klare Pixel statt Verlauf; Alpha hart (keine halbtransparenten Ränder).
Aufruf: python3 scripts/extract_p22a_bolt.py"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "assets/staging/p22a/rail/bolt_a.png"
OUT = ROOT / "assets/prod/vfx"
CELL = 16
BOLT_W = 14          # Flugbild: ~14 px lang (Kugel ~6 px), Einschlag ~11 px
RAMP = np.array([(20, 96, 96), (38, 150, 140), (78, 206, 182), (150, 240, 214), (226, 255, 242)], float)
AMBER = np.array([(110, 54, 24), (176, 96, 36), (232, 158, 64), (255, 214, 128), (255, 246, 210)], float)


def load():
    im = np.array(Image.open(RAW).convert("RGB")).astype(float)
    # „Farbigkeit“ = Abstand zu Weiß; nur deutlich farbige Pixel gehören zum Effekt
    col = 255 - im.min(-1)
    return im, col


def frames(col):
    occ = (col > 40).any(0)
    segs, s0 = [], None
    for x, v in enumerate(occ):
        if v and s0 is None:
            s0 = x
        if not v and s0 is not None:
            if segs and s0 - segs[-1][1] < 18:   # Einschlag-Splitter mit kleiner Lücke gehören zum selben Bild
                segs[-1] = (segs[-1][0], x)
            elif x - s0 > 8:
                segs.append((s0, x))
            s0 = None
    return segs


def cell(im, col, x0, x1, width):
    rows = np.nonzero((col[:, x0:x1] > 40).any(1))[0]
    y0, y1 = rows.min(), rows.max() + 1
    sub, c = im[y0:y1, x0:x1], col[y0:y1, x0:x1]
    sc = width / (x1 - x0)
    w, h = max(1, round((x1 - x0) * sc)), max(1, round((y1 - y0) * sc))
    a = np.zeros((h, w), bool)
    for j in range(h):
        for i in range(w):
            ya, yb = int(j / sc), max(int(j / sc) + 1, int((j + 1) / sc))
            xa, xb = int(i / sc), max(int(i / sc) + 1, int((i + 1) / sc))
            a[j, i] = (c[ya:yb, xa:xb] > 55).mean() >= 0.45
    # weißer Kern ist „nicht farbig“ -> Löcher füllen; Stufe nach Abstand zum Rand: Rand dunkel, Kern weiß (leuchtende Kugel)
    a = ndi.binary_fill_holes(a)
    d = ndi.distance_transform_cdt(np.pad(a, 1), metric="chessboard")[1:-1, 1:-1]
    out = np.zeros((h, w, 4), np.uint8)
    for j, i in zip(*np.nonzero(a)):
        out[j, i, :3] = RAMP[(0, 2, 3, 4, 4)[min(4, int(d[j, i]))]]
        out[j, i, 3] = 255
    out[a & (d == 1), :3] = RAMP[1]
    # dunkelste Stufe nur als Rand; Inseln entfernen
    a = out[..., 3] > 0
    lab, n = ndi.label(a)
    if n > 1:
        big = np.argmax(ndi.sum(a, lab, range(1, n + 1))) + 1
        out[(lab != big) & (lab > 0)] = 0
    return out


def place(px, center_x=None):
    c = np.zeros((CELL, CELL, 4), np.uint8)
    h, w = px.shape[:2]
    x0 = CELL // 2 - (center_x if center_x is not None else w // 2)
    y0 = CELL // 2 - h // 2
    for j in range(h):
        for i in range(w):
            if 0 <= y0 + j < CELL and 0 <= x0 + i < CELL and px[j, i, 3]:
                c[y0 + j, x0 + i] = px[j, i]
    return c


def recolor(c, ramp):
    o = c.copy()
    for k in range(len(RAMP)):
        m = (o[..., 3] > 0) & np.all(c[..., :3] == RAMP[k].astype(np.uint8), -1)
        o[m, :3] = ramp[k]
    return o


def main():
    im, col = load()
    segs = frames(col)
    print("Segmente", segs)
    segs = sorted(sorted(segs, key=lambda s: -(s[1] - s[0]))[:6])
    fly = []
    for k, (x0, x1) in enumerate(segs):
        if k < 4:
            px = cell(im, col, x0, x1, BOLT_W)
            # Kugel-Mitte (hellster Bereich) auf die Zellmitte, Schweif nach links
            bright = np.nonzero((px[..., 3] > 0) & (px[..., 1] >= 240))
            cx = int(np.median(bright[1])) if len(bright[1]) else px.shape[1] - 4
            fly.append(place(px, cx))
    # 2. Einschlag-Bild: Art-Gen-Splitter sind auf 16 px zu fein -> aus Bild 1 als ausdünnender Ring (Kern erlischt)
    # Bild 1 = Kugel ohne Schweif, um 1 px aufgebläht (Kern bleibt hell); Art-Gen-Einschlag selbst zerfällt beim Verkleinern
    f0 = fly[0]
    orb = (f0[..., 3] > 0) & (np.arange(CELL)[None, :] >= CELL // 2 - 3)
    big = ndi.binary_dilation(orb, iterations=1)
    h1 = np.zeros_like(f0)
    h1[big, :3] = RAMP[2].astype(np.uint8); h1[big, 3] = 255
    h1[orb] = f0[orb]
    h1[big & ~orb & ((np.arange(CELL)[:, None] + np.arange(CELL)[None, :]) % 2 == 1)] = 0
    a = h1[..., 3] > 0
    ring = ndi.binary_dilation(a, iterations=1) & ~ndi.binary_erosion(a, iterations=1)
    yy, xx = np.mgrid[0:CELL, 0:CELL]
    ring &= ((xx + yy) % 2 == 0)
    h2 = np.zeros_like(h1)
    h2[ring, :3] = RAMP[2].astype(np.uint8); h2[ring, 3] = 255
    hit = [h1, h2]
    OUT.mkdir(parents=True, exist_ok=True)
    for name, cells in (("vfx_rail_bolt", fly), ("vfx_rail_bolt_hit", hit)):
        Image.fromarray(np.concatenate(cells, 1), "RGBA").save(OUT / f"{name}.png")
        Image.fromarray(np.concatenate([recolor(c, AMBER) for c in cells], 1), "RGBA").save(OUT / f"{name}_parried.png")
    # Flug nach unten/oben: Bilder gedreht (Pixel-Renderer dreht Sprites nicht); links = flipX im Animationsblock
    for tag, k in (("down", -1), ("up", 1)):
        cells = [np.rot90(c, k) for c in fly]
        Image.fromarray(np.ascontiguousarray(np.concatenate(cells, 1)), "RGBA").save(OUT / f"vfx_rail_bolt_{tag}.png")
        Image.fromarray(np.ascontiguousarray(np.concatenate([recolor(c, AMBER) for c in cells], 1)), "RGBA").save(OUT / f"vfx_rail_bolt_{tag}_parried.png")
    print("ok", len(fly), len(hit))


if __name__ == "__main__":
    main()
