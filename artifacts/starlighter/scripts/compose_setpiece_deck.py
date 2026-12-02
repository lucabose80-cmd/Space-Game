"""Paket 2.1.3 (C): Spezialdecks = Original-Basisdeck + NUR das Objekt (Maske aus Differenz, geschlossen+gefüllt), Palette-Mapping,
Randstreifen-Bereinigung. Eingang: assets/staging/backup_2_1_2/sector1_{heal,boss,camp}_bg.png (alte Komplett-Neugenerierung)."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
sys.path.insert(0, str(Path(__file__).parent))
import p213_common as C

BASE = np.array(Image.open(C.ROOT / "assets/prod/sector1_open_deck_bg.png").convert("RGBA"))
X0, X1, Y0, Y1 = 64, 576, 76, 304
EDGE = 6
EXTRA = ["#4de6d4", "#8ef7e0", "#2b8a8c", "#d6b04a", "#f2d070", "#c23a32", "#ffb24a", "#2a2f38", "#3b4552", "#566170", "#7a8694"]

def object_mask(old: np.ndarray, thr: int, min_comp: int, close_it: int = 3) -> np.ndarray:
    d = np.abs(old[..., :3].astype(int) - BASE[..., :3].astype(int)).sum(2)
    m = d > thr
    m[: Y0, :] = False; m[Y1:, :] = False; m[:, :X0] = False; m[:, X1:] = False
    m = ndi.binary_closing(m, iterations=close_it)
    m = ndi.binary_fill_holes(m)
    m = ndi.binary_opening(m, iterations=1)
    lab, n = ndi.label(m)
    sizes = ndi.sum(m, lab, range(1, n + 1))
    keep = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s >= min_comp])
    return ndi.binary_dilation(keep, iterations=1)

def build(name: str, thr: int, min_comp: int, keep_wall_pipes: bool) -> None:
    old = np.array(Image.open(C.ROOT / f"assets/staging/backup_2_1_2/sector1_{name}_bg.png").convert("RGBA"))
    m = object_mask(old, thr, min_comp)
    # Randstreifen: Komponenten, die den 6-px-Streifen berühren, entfernen (außer Rohre bei keep_wall_pipes) -> keine Schnittkanten
    lab, n = ndi.label(m)
    for i in range(1, n + 1):
        ys, xs = np.nonzero(lab == i)
        touches = xs.min() < X0 + EDGE or xs.max() > X1 - EDGE or ys.min() < Y0 + EDGE or ys.max() > Y1 - EDGE
        if touches and len(ys) < 1500:
            thin = (ys.max() - ys.min() < 14) or (xs.max() - xs.min() < 14)
            if not (keep_wall_pipes and thin):
                m[lab == i] = False  # kleine, angeschnittene Boden-Objekte (Planen/Blech) entfernen -> keine Schnittkante
    pal = C.load_palette(EXTRA)
    obj = old.copy(); obj[..., 3] = np.where(m, 255, 0)
    mapped = C.map_to_palette(obj, pal, max_colors=None)
    mapped = C.despeckle(mapped)
    out = BASE.copy()
    sel = mapped[..., 3] > 0
    out[sel] = mapped[sel]
    # Kontaktschatten (Plum, 2 px, unten/rechts der Objektmaske) auf Basisboden
    sh = ndi.binary_dilation(sel, structure=np.array([[0, 0, 0], [0, 1, 1], [0, 1, 1]]), iterations=2) & ~sel
    sh[: Y0, :] = False; sh[Y1:, :] = False; sh[:, :X0] = False; sh[:, X1:] = False
    ys, xs = np.nonzero(sh)
    for y, x in zip(ys, xs):
        out[y, x, :3] = (out[y, x, :3] * 0.62 + np.array(C.PLUM) * 0.38).astype(np.uint8)
    # Rohre an Wände anschließen: schmale Läufe (<= 12 px) der Objektmaske an der Bodenkante laufen 1:1 in die Wand weiter + dunkle Flansch-Kappe
    if keep_wall_pipes:
        cap = np.array(C.PLUM)
        def runs(vec):
            idx = np.nonzero(vec)[0]; res = []
            if len(idx) == 0: return res
            start = prev = idx[0]
            for v in idx[1:]:
                if v != prev + 1: res.append((start, prev)); start = v
                prev = v
            res.append((start, prev)); return res
        def thin(r): return r[1] - r[0] + 1 <= 12
        for a0, a1 in filter(thin, runs(m[Y0 + 1, :])):
            for x in range(a0, a1 + 1):
                col = out[Y0 + 2, x, :3].copy()
                for k in range(1, 15): out[Y0 - k, x, :3] = col; out[Y0 - k, x, 3] = 255
                for k in (15, 16): out[Y0 - k, x, :3] = (col * 0.55 + cap * 0.45).astype(np.uint8)
        for a0, a1 in filter(thin, runs(m[:, X0 + 1])):
            for y in range(a0, a1 + 1):
                row = out[y, X0 + 2, :3].copy()
                for k in range(1, 7): out[y, X0 - k, :3] = row
                for k in (7, 8): out[y, X0 - k, :3] = (row * 0.55 + cap * 0.45).astype(np.uint8)
        for a0, a1 in filter(thin, runs(m[:, X1 - 2])):
            for y in range(a0, a1 + 1):
                row = out[y, X1 - 3, :3].copy()
                for k in range(0, 6): out[y, X1 + k, :3] = row
                for k in (6, 7): out[y, X1 + k, :3] = (row * 0.55 + cap * 0.45).astype(np.uint8)
        for a0, a1 in filter(thin, runs(m[Y1 - 2, :])):
            for x in range(a0, a1 + 1):
                col = out[Y1 - 4, x, :3].copy()
                for k in range(0, 3): out[Y1 + k, x, :3] = col
                out[Y1 + 3, x, :3] = (col * 0.55 + cap * 0.45).astype(np.uint8)
    Image.fromarray(out, "RGBA").save(C.ROOT / f"assets/prod/sector1_{name}_bg.png")
    print(name, "object px", int(sel.sum()), "colors", len({tuple(p[:3]) for p in out.reshape(-1, 4)}))

if __name__ == "__main__":
    build("heal", 70, 120, True)
    build("boss", 70, 120, True)
    build("camp", 70, 60, False)
