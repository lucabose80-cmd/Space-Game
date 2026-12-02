"""2.2.0: Schott-Layouts (Wandsegmente im Raum) per Art-Gen. Eingang: Basisdeck x2 mit magentafarbenen Footprints, die Art-Gen malt
daraus Schotts im Wandmaterial (assets/staging/p220/<layout>_gen_<n>.png). Danach (wie 2.1.8): Median-Downsample auf 640x360,
Versatzsuche ±4 px, Objektmaske gegen das Basisdeck (Schwelle, Closing, Füllen, Komponenten >= 90), Palette = Projekt + Raumfarben,
Kontaktschatten als halbtransparente Plum-Pixel. Ausgabe: props/schott_<layout>.png (nur Objekt+Schatten, Boden bleibt der echte Deck)
+ data/schott.json {layout: {x,y,blockers:[...]}}. Aufruf: python3 scripts/extract_p220_schott.py halls 2"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
sys.path.insert(0, str(Path(__file__).parent))
import p213_common as C
from extract_v7_prod import crisp_median_downsample

ROOT = C.ROOT
DECK = np.array(Image.open(ROOT / "assets/prod/sector1_open_deck_bg.png").convert("RGBA"))
X0, X1, Y0, Y1 = 64, 576, 76, 304
THR, MIN_COMP = 90, 90
# Suchfenster je Layout (Footprint der Eingabe, großzügig erweitert) -> Lampen/Ecken/Bodenrauschen bleiben draußen
ROI = {'halls': [(120,110,160,86),(356,168,160,92)], 'lanes': [(208,70,50,160),(374,130,52,180)]}


def aligned(path):
    small = crisp_median_downsample(np.array(Image.open(path).convert("RGBA")), 640, 360, alpha_cutoff=0.0)
    wall = np.ones((360, 640), bool); wall[Y0:Y1, X0:X1] = False
    best = None
    for dy in range(-4, 5):
        for dx in range(-4, 5):
            sh = np.roll(np.roll(small, dy, 0), dx, 1)
            err = np.abs(sh[..., :3].astype(int) - DECK[..., :3].astype(int))[wall][::3].mean()
            if best is None or err < best[0]: best = (err, dx, dy)
    print("align", best)
    return np.roll(np.roll(small, best[2], 0), best[1], 1)


def main(layout, n):
    gen = aligned(ROOT / f"assets/staging/p220/{layout}_gen_{n}.png")
    d = np.abs(gen[..., :3].astype(int) - DECK[..., :3].astype(int)).sum(2) > THR
    roi = np.zeros_like(d)
    for rx, ry, rw, rh in ROI[layout]: roi[ry:ry + rh, rx:rx + rw] = True
    d &= roi
    m = ndi.binary_fill_holes(ndi.binary_closing(d, iterations=2))
    m = ndi.binary_opening(m, iterations=1)
    lab, k = ndi.label(m)
    sizes = ndi.sum(m, lab, range(1, k + 1))
    keep = [i + 1 for i, s in enumerate(sizes) if s >= 600]       # nur die Schotts, kein Schattenrauschen
    m = np.isin(lab, keep)
    lab, k = ndi.label(m)
    cur = DECK
    cols, cnt = np.unique(gen[m][:, :3], axis=0, return_counts=True)
    pal = np.concatenate([np.array(C.load_palette()).reshape(-1, 3)[:, :3], cols[np.argsort(-cnt)][:40]]).astype(float)
    obj = gen.copy(); obj[..., 3] = np.where(m, 255, 0)
    obj = C.despeckle(C.map_to_palette(obj, pal))
    sel = obj[..., 3] > 0
    sh = ndi.binary_dilation(sel, structure=np.array([[0, 0, 0], [0, 1, 1], [0, 1, 1]]), iterations=3) & ~sel
    sh[:Y0] = False; sh[Y1 + 6:] = False
    out = obj.copy()
    out[sh, :3] = C.PLUM; out[sh, 3] = 96
    # je Schott ein eigenes Sprite (eigene y-Sortierung: Kapitän läuft davor/dahinter), Schnitt in der Mitte zwischen den Komponenten
    comps = []
    for i in range(1, k + 1):
        yy, xx = np.nonzero(lab == i)
        comps.append((xx.min(), xx.max() + 1, yy.min(), yy.max() + 1))
    comps.sort()
    cuts = [0] + [(comps[i][1] + comps[i + 1][0]) // 2 for i in range(len(comps) - 1)] + [640]
    pieces, blockers = [], []
    for i, (cx0, cx1, cy0, cy1) in enumerate(comps):
        part = out.copy(); part[:, :cuts[i]] = 0; part[:, cuts[i + 1]:] = 0
        ys, xs = np.nonzero(part[..., 3] > 0)
        bx0, bx1, by0, by1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        C.save(part[by0:by1, bx0:bx1], ROOT / f"assets/prod/props/schott_{layout}_{i}.png")
        top = cy0 if cy0 <= Y0 + 2 else cy0 + 12                   # Oberkante = Wandkrone, nicht blockierend
        blockers.append({"x": int(cx0), "y": int(top), "w": int(cx1 - cx0), "h": int(cy1 - top)})
        pieces.append({"x": int(bx0), "y": int(by0), "z": int(cy1)})
    p = ROOT / "data/schott.json"
    j = json.loads(p.read_text()) if p.exists() else {}
    j[layout] = {"pieces": pieces, "blockers": blockers}
    p.write_text(json.dumps(j, indent=1))
    print(layout, pieces, blockers)


main(sys.argv[1], sys.argv[2])
