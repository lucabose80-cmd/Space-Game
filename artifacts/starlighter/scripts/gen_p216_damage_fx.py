"""2.1.6-B: Schadensanzeigen für Kryo-/Boss-Raum (Schrott-Schiff). Kleine Pixel-FX-Sheets, Frame für Frame gesetzt
(1x1-Pixel, Palette, keine Skalierung) + pixelgenaue „Lampe aus“-Ausschnitte direkt aus dem Raumbild.
  props/fx_steam.png   8 Frames 14x20  Dampfstoß (steigt, dehnt sich, löst sich gerastert auf)
  props/fx_sparks.png  6 Frames 15x15  Funkenschlag (Blitz -> Funken fliegen, fallen, verglühen)
  props/lamp_off_<raum>_<ecke>.png     Wandlampe gedimmt (nur Glühpixel abgedunkelt) für Flackern
Positionen/Timing: data/room_damage_fx.json."""
import json
import sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
import p213_common as C

ROOT = C.ROOT
PROPS = ROOT / "assets/prod/props"


def hx(c): return np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], np.uint8)


STEAM = [hx("#e2dbd0"), hx("#b9b1a6"), hx("#8d857d")]
SPARK = [hx("#fff4c8"), hx("#ffe08c"), hx("#f2ad4b"), hx("#c97a32")]


def steam_sheet():
    W, H, N = 14, 20, 8
    frames = []
    rng = np.random.default_rng(2161)
    puffs = [(7.0, 17.0, 1.6, 0), (6.0, 14.0, 1.4, 1), (8.0, 12.0, 1.2, 2)]   # (x, y, r0, startframe)
    for k in range(N):
        f = np.zeros((H, W, 4), np.uint8)
        for (px, py, r0, s0) in puffs:
            t = k - s0
            if t < 0: continue
            cx = px + 0.4 * np.sin(t * 0.9 + s0); cy = py - 1.9 * t
            r = r0 + 0.55 * t
            fade = t / (N - s0)
            for y in range(H):
                for x in range(W):
                    d = np.hypot(x - cx, (y - cy) * 1.15)
                    if d > r: continue
                    if fade > 0.45 and (x + y + k) % 2: continue                 # Auflösen: Schachbrett-Raster
                    if fade > 0.75 and (x * 3 + y) % 4: continue
                    col = STEAM[0] if d < r * 0.45 and fade < 0.5 else STEAM[1] if d < r * 0.8 else STEAM[2]
                    if f[y, x, 3] and (f[y, x, :3].astype(int).sum() > col.astype(int).sum()): continue
                    f[y, x, :3] = col; f[y, x, 3] = 255
        frames.append(f)
    return np.concatenate(frames, 1), W, H, N


def sparks_sheet():
    W, H, N = 15, 15, 6
    ox, oy = 7, 6
    rng = np.random.default_rng(2162)
    dirs = [(np.cos(a), np.sin(a) - 0.25, sp) for a, sp in zip(rng.uniform(0, 2 * np.pi, 9), rng.uniform(1.1, 2.0, 9))]
    frames = []
    for k in range(N):
        f = np.zeros((H, W, 4), np.uint8)
        def put(x, y, c):
            x, y = int(round(x)), int(round(y))
            if 0 <= x < W and 0 <= y < H: f[y, x, :3] = c; f[y, x, 3] = 255
        if k == 0:                                             # Blitz: Kreuz + Kern
            for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)): put(ox + dx, oy + dy, SPARK[0])
            for dx, dy in ((2, 0), (-2, 0), (0, 2), (0, -2), (1, 1), (-1, -1)): put(ox + dx, oy + dy, SPARK[2])
        else:
            if k == 1: put(ox, oy, SPARK[1])
            for i, (dx, dy, sp) in enumerate(dirs):
                if k > 2 + i % 4: continue                       # Funken verglühen gestaffelt
                x = ox + dx * sp * k; y = oy + dy * sp * k + 0.35 * k * k    # Schwerkraft
                c = SPARK[min(3, k // 2 + (i % 2))]
                put(x, y, c)
                put(x - dx * 0.9, y - (dy * 0.9 + 0.3 * k), SPARK[min(3, k // 2 + 1 + (i % 2))])   # Schweif
        frames.append(f)
    return np.concatenate(frames, 1), W, H, N


def lamp_off(room, rect):
    x0, y0, x1, y1 = rect
    bg = np.array(Image.open(ROOT / f"assets/prod/sector1_{room}_bg.png").convert("RGBA"))[y0:y1, x0:x1].copy()
    rgb = bg[..., :3].astype(float)
    lum = rgb @ np.array([0.3, 0.59, 0.11])
    glow = (lum > 105) & (rgb[..., 0] > rgb[..., 2] + 25)
    out = np.zeros_like(bg)
    dim = np.clip(rgb * 0.55, 0, 255).astype(np.uint8)
    out[glow, :3] = dim[glow]; out[glow, 3] = 255
    return out


def main():
    sheet, w, h, n = steam_sheet(); C.save(sheet, PROPS / "fx_steam.png")
    sheet, w, h, n = sparks_sheet(); C.save(sheet, PROPS / "fx_sparks.png")
    fx = json.loads((ROOT / "data/room_damage_fx.json").read_text())
    for room, items in fx["rooms"].items():
        for it in items:
            if it["type"] == "flicker":
                C.save(lamp_off(room, it["rect"]), PROPS / f"{it['sprite']}.png")
    print("ok")


if __name__ == "__main__":
    main()
