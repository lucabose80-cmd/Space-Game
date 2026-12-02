"""2.1.6-D: Türen auf Pixelniveau der Wand. Befund 2.1.5-D: prozedurale Platten (glatt, keine Rost-/Materialstruktur) wirken
fremd; Seitentüren per 2:1-Scherung -> schräge Streifen = „verzerrt“.
Neu je Richtung:
  1. Art-Gen bearbeitet den ECHTEN Deck-Ausschnitt (64x64, x16 als Referenz) und malt nur die dunkle Öffnung als
     geschlossene Doppeltür im Wandmaterial aus (`assets/staging/p216/door_gen_<c>.png`).
  2. Median-Downsample /16 -> 64x64, Ausrichtung per Versatzsuche (±3 px) gegen das Deck außerhalb der Öffnung.
  3. Nur Pixel innerhalb der Kavitätsmaske (wie 2.1.5: Naht = 0, nichts ragt über Rahmen/Wand), Palette = Deck-Farben.
  4. 12 Frames: zwei Hälften fahren um GANZE Pixel auseinander (N/S seitlich, W/E rein senkrecht entlang der Wand –
     Fuge folgt pro Spalte der Öffnungsmitte, keine Scherung, keine Skalierung), an der Maske abgeschnitten.
Ausgabe: props/door_wall_<c>.png (12 Frames nebeneinander) + data/door_wall.json (Rechteck je Richtung)."""
import json
import sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
from extract_v7_prod import crisp_median_downsample
import p213_common as C
from extract_p215_doors import cavity_mask, DECK

ROOT = C.ROOT
K = 12
CROP = {"n": (288, 22), "s": (288, 288), "w": (15, 154), "e": (560, 153)}


def aligned_gen(code):
    raw = np.array(Image.open(ROOT / f"assets/staging/p216/door_gen_{code}.png").convert("RGBA"))
    small = crisp_median_downsample(raw, 64, 64, alpha_cutoff=0.0)
    x0, y0 = CROP[code]
    mask = cavity_mask(code)
    best = None
    for dy in range(-3, 4):
        for dx in range(-3, 4):
            ref = DECK[y0 + dy:y0 + dy + 64, x0 + dx:x0 + dx + 64].astype(int)
            if ref.shape[:2] != (64, 64): continue
            outside = ~mask[y0 + dy:y0 + dy + 64, x0 + dx:x0 + dx + 64]
            err = np.abs(small[..., :3].astype(int) - ref)[outside].mean()
            if best is None or err < best[0]: best = (err, dx, dy)
    err, dx, dy = best
    full = np.zeros((360, 640, 4), np.uint8)
    full[y0 + dy:y0 + dy + 64, x0 + dx:x0 + dx + 64] = small
    print(code, "align", dx, dy, "err", round(err, 1))
    return full, mask


def deck_palette(mask):
    """Farben der Wand rund um die Tür (Ring 2..14 px) + Hazard-Orange/Plum -> Tür bleibt im Wandmaterial."""
    from scipy import ndimage as ndi
    ring = ndi.binary_dilation(mask, iterations=14) & ~ndi.binary_dilation(mask, iterations=1)
    px = DECK[ring][:, :3]
    cols, cnt = np.unique(px, axis=0, return_counts=True)
    keep = cols[np.argsort(-cnt)][:18]
    extra = np.array([[0xc9, 0x7a, 0x32], [0xf2, 0xad, 0x4b], [0x28, 0x1e, 0x22], [0x8a, 0x4f, 0x25]])
    return np.concatenate([keep, extra]).astype(float)


def add_seam_plate(art, m, seam):
    """2.1.7: W/E bekamen von der Art-Gen nur 1-2 gelbe Pixel an der Fuge. Die Hazard-Mittelplatte der Nordtür
    (gleiches Material, Frame 0, Zeilen 12-26 / Spalten 18-25) wird um 90° gedreht und spaltenweise auf die Fuge gesetzt
    (folgt der Wandschräge um ganze Pixel) -> beide Hälften tragen ihre halbe Platte, wie bei N/S."""
    n = np.array(Image.open(ROOT / "assets/prod/props/door_wall_n.png").convert("RGBA"))
    plate = np.rot90(n[12:27, 18:26], 1)                     # 8 Zeilen x 15 Spalten
    ph, pw = plate.shape[:2]
    out = art.copy()
    xc = art.shape[1] // 2
    for j in range(pw):
        x = xc - pw // 2 + j
        if not (0 <= x < art.shape[1]): continue
        top = int(round(seam[x])) - (ph // 2 - 1)
        for i in range(ph):
            y = top + i
            if 0 <= y < art.shape[0] and m[y, x] and plate[i, j, 3]:
                out[y, x] = plate[i, j]
    return out


def build(code):
    full, mask = aligned_gen(code)
    ys, xs = np.nonzero(mask)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    m = mask[y0:y1, x0:x1]
    art = full[y0:y1, x0:x1].copy()
    art[~m] = 0
    art[m, 3] = 255
    art = C.map_to_palette(art, deck_palette(mask))
    h, w = m.shape
    horiz = code in ("n", "s")
    # Fuge: N/S senkrechte Mittellinie der Öffnung; W/E je Spalte Mitte der Maske (folgt der Wandschräge)
    if horiz:
        seam = np.full(h, (w - 1) / 2.0)
    else:
        seam = np.array([(np.nonzero(m[:, x])[0].min() + np.nonzero(m[:, x])[0].max()) / 2.0 if m[:, x].any() else h / 2 for x in range(w)])
    if not horiz:
        art = add_seam_plate(art, m, seam)
    half = (w / 2.0) if horiz else max((m.sum(0).max()) / 2.0, 1)
    frames = []
    for t in range(K):
        u = t / (K - 1)
        p = 0.85 * u + 0.15 * (0.5 - 0.5 * np.cos(u * np.pi))
        d = int(round(p * (half + 1)))
        fr = np.zeros_like(art)
        for yy in range(h):
            for xx in range(w):
                if not m[yy, xx]: continue
                if horiz:
                    first = xx <= seam[yy]           # linke Hälfte
                    sx = xx + d if first else xx - d
                    sy = yy
                    if (first and sx > seam[yy]) or (not first and sx <= seam[yy]): continue
                else:
                    first = yy <= seam[xx]           # obere Hälfte
                    sy = yy + d if first else yy - d
                    sx = xx
                    if (first and sy > seam[xx]) or (not first and sy <= seam[xx]): continue
                if 0 <= sx < w and 0 <= sy < h and m[sy, sx]:
                    fr[yy, xx] = art[sy, sx]
        frames.append(fr)
    return np.concatenate(frames, 1), {"x": int(x0), "y": int(y0), "w": int(w), "h": int(h), "frames": K}


def main():
    meta = {}
    for code in (sys.argv[1] if len(sys.argv) > 1 else "nswe"):
        sheet, mt = build(code)
        C.save(sheet, ROOT / f"assets/prod/props/door_wall_{code}.png")
        meta[code] = mt
    p = ROOT / "data/door_wall.json"
    old = json.loads(p.read_text())
    for c, mt in meta.items():                     # 2.1.7: zusätzliche Felder (clip) erhalten
        old[c] = {**old.get(c, {}), **mt}
    p.write_text(json.dumps(old, indent=1))
    print(meta)


if __name__ == "__main__":
    main()
