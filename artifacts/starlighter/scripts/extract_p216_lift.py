"""2.1.6-C: Boss-Lift als Tiefen-Frame-Animation (statt 2D-Verschiebung von unten).
Befund 2.1.5-E: Plattform (115x70) kleiner als die Schachtöffnung (142x112) -> auch oben bleibt ein Abgrund-Spalt; sie wurde
um y verschoben und an der Vorderkante abgeschnitten -> wirkt wie „von unten ins Bild geschoben“.
Neu:
  props/boss_lift_depth.png        K Frames 142x112: Frame 0 = bündig, füllt die Öffnung exakt (kein Spalt);
                                   Frame K-1 = tief unten: klein (Fluchtpunkt Schachtmitte), Abdunkeln kommt zur Laufzeit.
  armors/<set>/lift_ride.png       K Frames 64x64: Roboter im gleichen Maßstab wie die Plattform (nur verkleinert, nie vergrößert).
Jede Stufe wird aus dem hochauflösenden Art-Gen-Rohbild (bzw. dem 1x-Roboter) per Median-Downsample erzeugt -> keine
Laufzeit-Skalierung, keine Interpolation. Rohbild: assets/staging/p216/lift_platform_raw.png."""
import json
import sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
from extract_v7_prod import crisp_median_downsample
import p213_common as C

ROOT = C.ROOT
K = 16
W, H = 142, 112
S_DEEP = 0.42            # Maßstab ganz unten
DROP_DEEP = 8            # 3/4-Sicht: tiefer = etwas weiter unten im Bild (px bei voller Tiefe)
CX, CY = W / 2, H / 2


def scale_of(k):
    z = k / (K - 1)
    return 1 - (1 - S_DEEP) * z, z


def platform():
    raw = np.array(Image.open(ROOT / "assets/staging/p216/lift_platform_raw.png").convert("RGBA"))
    rh, rw = raw.shape[:2]
    tw = int(round(rh * W / H))                          # auf 142:112 zuschneiden (mittig)
    x0 = (rw - tw) // 2
    raw = raw[:, x0:x0 + tw]
    pal = C.load_palette()
    frames = []
    for k in range(K):
        s, z = scale_of(k)
        w, h = max(4, round(W * s)), max(4, round(H * s))
        small = crisp_median_downsample(raw, w, h, alpha_cutoff=0.0)
        small = C.map_to_palette(small, pal, max_colors=14)
        small = C.despeckle(small, 1)
        f = np.zeros((H, W, 4), np.uint8)
        fx = int(round(CX - w / 2)); fy = int(round(CY - h / 2 + DROP_DEEP * z))
        f[fy:fy + h, fx:fx + w] = small
        frames.append(f)
    sheet = np.concatenate(frames, 1)
    C.save(sheet, ROOT / "assets/prod/props/boss_lift_depth.png")
    return sheet


def robot():
    out = []
    for d in sorted((ROOT / "assets/prod/armors").iterdir()):
        src = d / "idle_down.png"
        if not src.exists():
            src = d / "idle_right.png"
        if not src.exists():
            continue
        cell = np.array(Image.open(src).convert("RGBA"))[:, 0:64]
        ys, xs = np.nonzero(cell[..., 3] > 0)
        bx0, bx1, by0, by1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        body = cell[by0:by1, bx0:bx1]
        foot_x = (bx0 + bx1) / 2                         # Fußpunkt (Anker 0.5/1.0 der 64er-Zelle = x32, y64)
        frames = []
        for k in range(K):
            s, _ = scale_of(k)
            bw, bh = body.shape[1], body.shape[0]
            w, h = max(2, round(bw * s)), max(2, round(bh * s))
            small = body if k == 0 else crisp_median_downsample(body, w, h, alpha_cutoff=0.45)
            f = np.zeros((64, 64, 4), np.uint8)
            # Abstand Fuß -> Zellenunterkante skaliert mit; horizontal um den Fußpunkt zentriert
            gap = (64 - by1) * s
            fy = int(round(64 - gap - small.shape[0])); fx = int(round(32 + (bx0 - foot_x) * s))
            f[fy:fy + small.shape[0], fx:fx + small.shape[1]] = small
            frames.append(f)
        C.save(np.concatenate(frames, 1), d / "lift_ride.png")
        out.append(d.name)
    return out


if __name__ == "__main__":
    sh = platform()
    print("platform", sh.shape, "robot", robot())
