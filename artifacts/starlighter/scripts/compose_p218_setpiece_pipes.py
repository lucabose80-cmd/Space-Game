"""2.1.8: Rohrnetz der Spezialräume als EIN Art-Gen-Bild (statt nachträglich angesetzter Enden).
Befund 2.1.4–2.1.7: Wanddurchführung, Flansch, dünnes Gitter, gestempelte Roste – jedes nachträglich angesetzte Rohrende
wirkt aufgeklebt. Gut sehen nur Stellen aus, die die Art-Gen im Ganzen gemalt hat.
Ablauf:
  1. Eingang Art-Gen: Basisdeck + NUR die Maschine (Kryo-Kapsel/Plattform bzw. Boss-Luke, Polygon-/Rechteckmaske aus
     dem Stand 2.1.6), x2. Prompt: von jedem Anschlussstummel ein Rohr mit Biegungen in einen eigenen, in den Boden
     eingelassenen Schacht; kein Rohr an Wand/Raumrand. Rohbild: assets/staging/p218/<raum>_gen_<n>.png.
  2. Median-Downsample auf 640x360, Versatzsuche ±4 px gegen die Wände des Basisdecks.
  3. Objektmaske (Differenz zum Generat-Boden ist unbrauchbar -> Differenz zum Basisdeck, Schwelle, Closing, Füllen,
     Komponenten >= MIN_COMP) nur im Bodenrechteck 64..576 x 76..304 und außerhalb der Maschine.
  4. Palette-Mapping (Projektpalette + Raumfarben), Kontaktschatten, Original-Maschine pixelgleich obenauf
     (Overlays/Lift/Kollision hängen an ihren Koordinaten).
Aufruf: python3 scripts/compose_p218_setpiece_pipes.py heal 3"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
sys.path.insert(0, str(Path(__file__).parent))
import p213_common as C
from extract_v7_prod import crisp_median_downsample

ROOT = C.ROOT
ST = ROOT / "assets/staging/p218"
DECK = np.array(Image.open(ROOT / "assets/prod/sector1_open_deck_bg.png").convert("RGBA"))
X0, X1, Y0, Y1 = 64, 576, 76, 304
THR = {'heal': 50, 'boss': 48}
# pixelgleicher Kern aus dem Altraum (x0,y0,x1,y1): hier hängen Overlays/Sprites (Kapsel-Kappe, Luken-Flügel/Schacht). Alles
# andere (Rahmen, Plattform, Stummel) kommt aus dem Art-Gen-Bild -> keine harten Schnittkanten durch Stummel/Rohre.
CORE = {'heal': (270, 76, 372, 240), 'boss': (246, 124, 396, 246)}
MIN_COMP = 90


def aligned(gen_path):
    raw = np.array(Image.open(gen_path).convert("RGBA"))
    small = crisp_median_downsample(raw, 640, 360, alpha_cutoff=0.0)
    wall = np.ones((360, 640), bool); wall[Y0:Y1, X0:X1] = False
    best = None
    for dy in range(-4, 5):
        for dx in range(-4, 5):
            sh = np.roll(np.roll(small, dy, 0), dx, 1)
            err = np.abs(sh[..., :3].astype(int) - DECK[..., :3].astype(int))[wall][::3].mean()
            if best is None or err < best[0]: best = (err, dx, dy)
    err, dx, dy = best
    print("align", dx, dy, "err", round(err, 1))
    return np.roll(np.roll(small, dy, 0), dx, 1)


def tone_correct(gen):
    """2.1.11: Art-Gen malt den Boden etwas heller/kühler als das Basisdeck -> harte Kanten dort, wo Art-Gen-Pixel an Deck-Pixel stoßen.
    Niederfrequenten Farbversatz (nur aus bodenähnlichen Pixeln, Gauß σ=14) abziehen; Objekte bleiben unverändert strukturiert."""
    d = gen[..., :3].astype(float) - DECK[..., :3].astype(float)
    for _ in range(2):
        w = (np.abs(d).sum(2) < 70).astype(float)
        num = np.stack([ndi.gaussian_filter(d[..., c] * w, 14) for c in range(3)], 2)
        den = ndi.gaussian_filter(w, 14)[..., None] + 1e-6
        off = num / den
        d = gen[..., :3].astype(float) - DECK[..., :3].astype(float) - off
    out = gen.copy()
    out[..., :3] = np.clip(gen[..., :3].astype(float) - off, 0, 255).astype(np.uint8)
    return out


def build(room, n):
    gen = tone_correct(aligned(ST / f"{room}_gen_{n}.png"))
    cur = np.array(Image.open(ROOT / f"assets/staging/p217/{room}_bg_base.png").convert("RGBA"))   # Stand 2.1.6 (Maschine)
    machine = np.load(ST / f"{room}_machine.npy")
    d = np.abs(gen[..., :3].astype(int) - DECK[..., :3].astype(int)).sum(2) > THR[room]
    d[:Y0 + 2] = False; d[Y1 - 2:] = False; d[:, :X0 + 2] = False; d[:, X1 - 2:] = False
    m = ndi.binary_closing(d, iterations=2)
    m = ndi.binary_fill_holes(m)
    m = ndi.binary_opening(m, iterations=1)
    cx0, cy0, cx1, cy1 = CORE[room]
    m[Y1 - 14:] = False                      # 2.1.10: Schattenkante am Unterrand (Art-Gen-Wand-AO) -> Doppellinie; Deck-Pixel behalten
    m[cy0:cy1, cx0:cx1] = False
    lab, k = ndi.label(m)
    sizes = ndi.sum(m, lab, range(1, k + 1))
    m = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s >= MIN_COMP])
    m = ndi.binary_dilation(m, iterations=1) & d | m
    m[:Y0] = False; m[Y1:] = False; m[:, :X0] = False; m[:, X1:] = False
    # Palette: Projektpalette + häufigste Farben des bisherigen Raums (Rohre/Roste) -> gleiche Materialfarben
    cols, cnt = np.unique(cur[Y0:Y1, X0:X1, :3].reshape(-1, 3), axis=0, return_counts=True)
    room_cols = cols[np.argsort(-cnt)][:40]
    pal = np.concatenate([np.array(C.load_palette()).reshape(-1, 3)[:, :3], room_cols]).astype(float)
    obj = gen.copy(); obj[..., 3] = np.where(m, 255, 0)
    mapped = C.map_to_palette(obj, pal)
    mapped = C.despeckle(mapped)
    out = DECK.copy()
    sel = mapped[..., 3] > 0
    out[sel] = mapped[sel]
    sh = ndi.binary_dilation(sel, structure=np.array([[0, 0, 0], [0, 1, 1], [0, 1, 1]]), iterations=2) & ~sel
    sh[:Y0] = False; sh[Y1:] = False; sh[:, :X0] = False; sh[:, X1:] = False
    out[sh, :3] = (out[sh, :3] * 0.62 + np.array(C.PLUM) * 0.38).astype(np.uint8)
    # Maschine pixelgleich obenauf (nur ihre Objektpixel, Boden darunter bleibt Basisdeck)
    out[cy0:cy1, cx0:cx1] = cur[cy0:cy1, cx0:cx1]
    return out


if __name__ == "__main__":
    room, n = sys.argv[1], sys.argv[2]
    out = build(room, n)
    dst = sys.argv[3] if len(sys.argv) > 3 else str(ROOT / f"assets/prod/sector1_{room}_bg.png")
    Image.fromarray(out).save(dst)
    print("->", dst)
