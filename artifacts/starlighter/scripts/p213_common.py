"""Paket 2.1.3 Hilfen: Palette-Mapping, Despeckle, Lineless-Kontur, Kontaktschatten (gemeinsam für alle Prop-/Deck-Extraktoren)."""
from __future__ import annotations
import json
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
PLUM = (0x28, 0x1E, 0x22)  # Kanon-Innenschatten, niemals #000000

def load_palette(extra: list[str] | None = None) -> np.ndarray:
    cols = json.loads((ROOT / "data/palettes/sector1_corvette.json").read_text())["colors"] + (extra or [])
    return np.array([[int(c[i:i + 2], 16) for i in (1, 3, 5)] for c in cols], dtype=float)

def _lab(rgb: np.ndarray) -> np.ndarray:
    a = rgb / 255.0
    a = np.where(a > 0.04045, ((a + 0.055) / 1.055) ** 2.4, a / 12.92)
    m = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = a @ m.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)

def map_to_palette(rgba: np.ndarray, pal: np.ndarray, max_colors: int | None = None) -> np.ndarray:
    out = rgba.copy()
    ys, xs = np.nonzero(rgba[..., 3] > 0)
    if len(ys) == 0:
        return out
    px = rgba[ys, xs, :3].astype(float)
    pl = _lab(pal)
    idx = ((_lab(px)[:, None, :] - pl[None]) ** 2).sum(-1).argmin(1)
    if max_colors:  # keep only the N most used palette entries, remap the rest to nearest kept
        used = np.bincount(idx, minlength=len(pal))
        keep = np.argsort(-used)[:max_colors]
        d = ((pl[:, None, :] - pl[None, keep]) ** 2).sum(-1)
        remap = keep[d.argmin(1)]
        idx = remap[idx]
    out[ys, xs, :3] = pal[idx].astype(np.uint8)
    out[ys, xs, 3] = 255
    return out

def despeckle(rgba: np.ndarray, passes: int = 2) -> np.ndarray:
    out = rgba.copy(); h, w = out.shape[:2]
    for _ in range(passes):
        src = out.copy()
        for y in range(h):
            for x in range(w):
                if src[y, x, 3] == 0:
                    continue
                nb = [src[ny, nx] for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)) if 0 <= ny < h and 0 <= nx < w and src[ny, nx, 3] > 0]
                if len(nb) < 3:
                    continue
                cols = [tuple(n[:3]) for n in nb]
                if tuple(src[y, x, :3]) not in cols:
                    best = max(set(cols), key=cols.count)
                    if cols.count(best) >= 3:
                        out[y, x, :3] = best
    return out

def drop_islands(rgba: np.ndarray, min_px: int = 3) -> np.ndarray:
    from collections import deque
    out = rgba.copy(); h, w = out.shape[:2]; seen = np.zeros((h, w), bool)
    for y in range(h):
        for x in range(w):
            if out[y, x, 3] and not seen[y, x]:
                q = deque([(y, x)]); seen[y, x] = True; comp = []
                while q:
                    cy, cx = q.popleft(); comp.append((cy, cx))
                    for dy in (-1, 0, 1):
                        for dx in (-1, 0, 1):
                            ny, nx = cy + dy, cx + dx
                            if 0 <= ny < h and 0 <= nx < w and out[ny, nx, 3] and not seen[ny, nx]:
                                seen[ny, nx] = True; q.append((ny, nx))
                if len(comp) < min_px:
                    for cy, cx in comp:
                        out[cy, cx] = 0
    return out

def lineless_top(rgba: np.ndarray, luma_max: int = 52) -> np.ndarray:
    """Ersetzt dunkle Außenpixel an Oberseite/Links durch den nächsten helleren Innenpixel (lineless lit edge); unten/rechts bleibt Plum."""
    out = rgba.copy(); h, w = out.shape[:2]
    luma = lambda p: 0.3 * p[0] + 0.59 * p[1] + 0.11 * p[2]
    for y in range(h):
        for x in range(w):
            if out[y, x, 3] == 0 or luma(out[y, x]) > luma_max:
                continue
            up = out[y - 1, x, 3] == 0 if y > 0 else True
            left = out[y, x - 1, 3] == 0 if x > 0 else True
            if up or left:
                ny, nx = (y + 1, x) if up else (y, x + 1)
                if ny < h and nx < w and out[ny, nx, 3] and luma(out[ny, nx]) > luma_max:
                    out[y, x, :3] = out[ny, nx, :3]
    return out

def plum_bottom_edge(rgba: np.ndarray) -> np.ndarray:
    """1-px warmer Plum-Innenschatten an der Unterkante (statt schwarzer Kontur)."""
    out = rgba.copy(); h, w = out.shape[:2]
    for x in range(w):
        for y in range(h - 1, -1, -1):
            if out[y, x, 3]:
                if out[y, x, :3].sum() > 3 * 70:
                    out[y, x, :3] = (np.array(PLUM) * 0.4 + out[y, x, :3] * 0.6).astype(np.uint8)
                break
    return out

def pad_with_shadow(rgba: np.ndarray, pad: int = 2, alpha: float = 0.4) -> np.ndarray:
    """Kontaktschatten (Plum, halbtransparent) 2 px unter der Standfläche, in Pixelstufen (kein Blur)."""
    h, w = rgba.shape[:2]
    out = np.zeros((h + pad, w + 0, 4), np.uint8); out[:h] = rgba
    for x in range(w):
        col = np.nonzero(rgba[:, x, 3])[0]
        if len(col) == 0:
            continue
        b = col.max()
        for k in range(1, pad + 1):
            y = b + k
            if y < h + pad and out[y, x, 3] == 0:
                out[y, x] = (*PLUM, int(255 * alpha * (1 - (k - 1) / pad)))
    return out

def crop_alpha(rgba: np.ndarray) -> np.ndarray:
    ys, xs = np.nonzero(rgba[..., 3] > 0)
    return rgba[ys.min():ys.max() + 1, xs.min():xs.max() + 1]

def save(rgba: np.ndarray, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(rgba, "RGBA").save(path)


def finalize(rgba: np.ndarray, pal: np.ndarray) -> np.ndarray:
    """Letzter Schritt: dunkle Pixel an Ober-/Linkskante hell ersetzen (lineless), dann alles exakt auf die Palette snappen (inkl. Plum-Mischtöne)."""
    out = rgba.copy(); h, w = out.shape[:2]
    luma = lambda p: 0.3 * p[0] + 0.59 * p[1] + 0.11 * p[2]
    opaque = out[out[..., 3] == 255][:, :3]
    lit = opaque[[luma(c) > 60 for c in opaque]]
    fill = np.median(lit, axis=0).astype(np.uint8) if len(lit) else np.array([110, 80, 60], np.uint8)
    for y in range(h):
        for x in range(w):
            if out[y, x, 3] == 255 and luma(out[y, x]) < 36:
                if (y == 0 or out[y - 1, x, 3] == 0) or (x == 0 or out[y, x - 1, 3] == 0):
                    out[y, x, :3] = fill
    solid = out[..., 3] == 255
    tmp = out.copy(); tmp[~solid, 3] = 0
    mapped = map_to_palette(tmp, np.vstack([pal, np.array([PLUM], float)]))
    out[solid] = mapped[solid]
    return out
