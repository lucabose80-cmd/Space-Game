"""2.2.1: Boss-Lift kippt vor dem Lukenschluss -> props/boss_lift_tilt.png (N Frames 142x112, wie boss_lift_depth).
Die Plattform hält auf Tiefe TILT_Z (Frame TILT_K von boss_lift_depth), ein Führungsschuh rechts reißt, die rechte Seite
sackt in den Schacht: Kippung um die linke Kante. Vorgerendert aus dem hochaufgelösten Art-Gen-Rohbild
(assets/staging/p216/lift_platform_raw.png) per Perspektiv-Transformation (rechte Kante kürzer + nach innen = weiter weg),
zur Kippseite abgedunkelt, dann Median-Downsample + gleiche Palette wie extract_p216_lift.py -> keine Laufzeit-Rotation.
Frame 0 = exakt der Tiefen-Frame TILT_K. Aufruf: python3 scripts/extract_p227_lift_tilt.py"""
import math
import sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
import p213_common as C
from extract_v7_prod import crisp_median_downsample
import extract_p216_lift as L

TILT_K = 9                      # = round(TILT_Z * (K-1)), TILT_Z = 0.6 (Renderer: LIFT_TILT_Z)
ANGLES = [0, 7, 20, 34, 48, 60]  # Grad


def coeffs(src, dst):
    """PIL-PERSPECTIVE-Koeffizienten: bildet Ausgabepunkte dst auf Eingabepunkte src ab."""
    A, b = [], []
    for (x, y), (u, v) in zip(dst, src):
        A.append([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.append(u)
        A.append([0, 0, 0, x, y, 1, -v * x, -v * y]); b.append(v)
    return np.linalg.solve(np.array(A, float), np.array(b, float)).tolist()


def main():
    raw_img = Image.open(C.ROOT / "assets/staging/p216/lift_platform_raw.png").convert("RGBA")
    rw, rh = raw_img.size
    tw = int(round(rh * L.W / L.H)); x0 = (rw - tw) // 2
    raw_img = raw_img.crop((x0, 0, x0 + tw, rh))
    RW, RH = raw_img.size
    bg = np.array(Image.open(C.ROOT / "assets/prod/sector1_boss_bg.png").convert("RGB"))[76:304, 64:576].reshape(-1, 3)
    cols, cnt = np.unique(bg, axis=0, return_counts=True)
    pal = np.concatenate([np.array(C.load_palette()).reshape(-1, 3)[:, :3], cols[np.argsort(-cnt)][:36]]).astype(float)
    mean = bg.mean(0)
    depth = np.array(Image.open(C.ROOT / "assets/prod/props/boss_lift_depth.png").convert("RGBA"))
    s, z = L.scale_of(TILT_K)
    w, h = max(4, round(L.W * s)), max(4, round(L.H * s))
    fx = int(round(L.CX - w / 2)); fy = int(round(L.CY - h / 2 + L.DROP_DEEP * z))
    frames = [depth[:, TILT_K * L.W:(TILT_K + 1) * L.W]]
    for a in ANGLES[1:]:
        t = math.radians(a)
        shrink = 1 / (1 + 0.9 * math.sin(t))            # rechte Kante weiter weg -> kürzer
        xr = RW * math.cos(t) * (0.55 + 0.45 * shrink)   # Breite verkürzt
        yr0 = RH / 2 * (1 - shrink) + RH * 0.06 * math.sin(t)   # 3/4-Sicht: absackende Seite rutscht etwas nach unten
        yr1 = RH - RH / 2 * (1 - shrink) + RH * 0.06 * math.sin(t)
        dst = [(0, 0), (xr, yr0), (xr, yr1), (0, RH)]
        src = [(0, 0), (RW, 0), (RW, RH), (0, RH)]
        warped = raw_img.transform((RW, int(RH * 1.1)), Image.PERSPECTIVE, coeffs(src, dst), Image.BICUBIC)
        arr = np.array(warped).astype(float)
        xs = np.arange(arr.shape[1])[None, :, None] / RW
        arr[..., :3] *= 1 - 0.55 * math.sin(t) * xs          # zur Kippseite dunkler (tiefer im Schacht)
        arr[..., :3] = np.where(arr[..., 3:4] > 0, arr[..., :3] * 0.88 + mean * 0.12, arr[..., :3])
        arr = np.clip(arr, 0, 255).astype(np.uint8)
        arr[..., 3] = np.where(arr[..., 3] > 127, 255, 0)
        sm = crisp_median_downsample(arr, w, max(4, round(h * 1.1)), alpha_cutoff=0.5)
        sm = C.despeckle(C.map_to_palette(sm, pal, max_colors=22), 1)
        f = np.zeros((L.H, L.W, 4), np.uint8)
        hh = min(sm.shape[0], L.H - fy)
        f[fy:fy + hh, fx:fx + w] = sm[:hh]
        frames.append(f)
    out = C.ROOT / "assets/prod/props/boss_lift_tilt.png"
    C.save(np.concatenate(frames, 1), out)
    print("->", out, len(frames), "Frames, Tiefe k", TILT_K, "Rechteck", (fx, fy, w, h))


if __name__ == "__main__":
    main()
