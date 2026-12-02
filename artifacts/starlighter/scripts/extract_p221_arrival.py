"""2.1.10: Ankunftsgang (Art-Gen) – eigener Raum für Ebene >= 2: Lift am Westende, schmaler Gang, Tür im Osten.
Eingang Art-Gen: Basisdeck x2 mit Wandmassen-/Nischen-Markierungen (assets/staging/p221/in.png), Rohbilder open_<n> (Lifttüren offen)
und closed_<m> (aus open_<n> abgeleitet, Lifttüren zu). Ablauf wie 2.1.8/2.2.0: Median-Downsample auf 640x360, Versatzsuche,
Objektmaske gegen das Basisdeck (nur Wandmassen + Lift, Gangboden bleibt der echte Deck), Palette = Projekt + Raumfarben.
Ausgabe: sector1_arrival_bg.png (Türen offen), props/arrival_door_{l,r}.png (geschlossene Lifttür-Hälften, werden zum Öffnen
auseinandergeschoben), data/arrival.json {door:{x,y,w,h}, blockers}. Aufruf: python3 scripts/extract_p221_arrival.py 1 1"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
sys.path.insert(0, str(Path(__file__).parent))
import p213_common as C
from extract_v7_prod import crisp_median_downsample

ROOT = C.ROOT
ST = ROOT / "assets/staging/p221"
DECK = np.array(Image.open(ROOT / "assets/prod/sector1_open_deck_bg.png").convert("RGBA"))
THR = 44
ROI = (20, 14, 566, 312)          # x0,y0,x1,y1 der Wandmassen/Lift-Zone
GANG = (160, 222)                 # Gangboden bleibt Deck (außer Lift-Nische)
LIFT_X = 216


def aligned(path, ref=None):
    small = crisp_median_downsample(np.array(Image.open(path).convert("RGBA")), 640, 360, alpha_cutoff=0.0)
    wall = np.ones((360, 640), bool); wall[76:304, 64:576] = False
    if ref is not None: return np.roll(np.roll(small, ref[1], 0), ref[0], 1), ref
    best = None
    for dy in range(-4, 5):
        for dx in range(-4, 5):
            sh = np.roll(np.roll(small, dy, 0), dx, 1)
            err = np.abs(sh[..., :3].astype(int) - DECK[..., :3].astype(int))[wall][::3].mean()
            if best is None or err < best[0]: best = (err, dx, dy)
    print("align", best)
    return np.roll(np.roll(small, best[2], 0), best[1], 1), (best[1], best[2])


def main(n_open, n_closed):
    op, off = aligned(ST / f"open_{n_open}.png")
    cl, _ = aligned(ST / f"closed_{n_closed}.png", off)
    d = np.abs(op[..., :3].astype(int) - DECK[..., :3].astype(int)).sum(2) > THR
    roi = np.zeros_like(d); roi[ROI[1]:ROI[3], ROI[0]:ROI[2]] = True
    d &= roi
    d[GANG[0]:GANG[1], LIFT_X:] = False
    m = ndi.binary_fill_holes(ndi.binary_closing(d, iterations=2))
    m = ndi.binary_opening(m, iterations=1)
    lab, k = ndi.label(m); sizes = ndi.sum(m, lab, range(1, k + 1))
    m = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s >= 400])
    cols, cnt = np.unique(op[m][:, :3], axis=0, return_counts=True)
    pal = np.concatenate([np.array(C.load_palette()).reshape(-1, 3)[:, :3], cols[np.argsort(-cnt)][:48]]).astype(float)
    def render(src):
        obj = src.copy(); obj[..., 3] = np.where(m, 255, 0)
        obj = C.despeckle(C.map_to_palette(obj, pal))
        out = DECK.copy(); sel = obj[..., 3] > 0; out[sel] = obj[sel]
        sh = ndi.binary_dilation(sel, structure=np.array([[0, 0, 0], [0, 1, 1], [0, 1, 1]]), iterations=2) & ~sel
        sh[:, :ROI[0]] = False; sh[:, ROI[2]:] = False
        out[sh, :3] = (out[sh, :3] * 0.62 + np.array(C.PLUM) * 0.38).astype(np.uint8)
        return out
    bg_open, bg_closed = render(op), render(cl)
    Image.fromarray(bg_open).save(ROOT / "assets/prod/sector1_arrival_bg.png")
    diff = np.abs(bg_open.astype(int) - bg_closed.astype(int)).sum(2) > 30
    win = np.zeros_like(diff); win[130:224, 100:186] = True; diff &= win          # Lifttür-Öffnung
    ys, xs = np.nonzero(ndi.binary_closing(diff, iterations=3))
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    mid = (x0 + x1) // 2
    patch = bg_closed[y0:y1, x0:x1].copy()
    C.save(patch[:, :mid - x0], ROOT / "assets/prod/props/arrival_door_l.png")
    C.save(patch[:, mid - x0:], ROOT / "assets/prod/props/arrival_door_r.png")
    # Kollision: Wandmassen oben/unten (Gang y 152..226), Lift-Nische West
    meta = {"door": {"x": int(x0), "y": int(y0), "w": int(x1 - x0), "h": int(y1 - y0), "mid": int(mid)},
            "blockers": [{"x": 0, "y": 0, "w": 640, "h": 152}, {"x": 0, "y": 226, "w": 640, "h": 134}, {"x": 0, "y": 0, "w": 216, "h": 360}]}
    (ROOT / "data/arrival.json").write_text(json.dumps(meta, indent=1))
    print(meta)


main(sys.argv[1], sys.argv[2])
