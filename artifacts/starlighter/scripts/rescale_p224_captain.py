"""2.2.0: Captain-Sheets auf den Idle-Maßstab bringen, Animation 1:1 behalten (Verfahren wie extract_p223_heal.py).

Problem: Angriffs-/Stim-Sheets wurden einzeln per Art Gen erzeugt und auf eigene Höhe heruntergerechnet -> Captain dort
~10-18 % kleiner als im Idle. Lösung (nie Nearest-Neighbor hochskalieren):
  prep    <sheet>     Original-Frames x8 (nearest) als Raster auf Weiß -> assets/staging/p224/<sheet>_in.png
                      + weichgezeichnet -> <sheet>_soft.png (Art-Gen-Referenz; Idle-Anker anchor_<dir>.png nur zur Kontrolle).
                      Art Gen zeichnet jede Pose hochaufgelöst identisch nach, Rohbild -> assets/staging/p224/<sheet>_<n>.png.
  extract <sheet> <n> Rohbild freistellen, Komponenten den Rasterzellen zuordnen, EIN gemeinsamer Maßstab pro Sheet
                      (Kuppelbreite = Kuppelbreite des Idle derselben Blickrichtung), Median-Downsample, Palette des
                      Idle-Sheets, Despeckle; Lage je Frame = Original-Lage, um die Fußlinie (Idle-Basis) gestreckt.
                      Original wird vorher nach assets/staging/p224/backup/ gesichert.
  measure             Kuppelgrößen aller Sheets ausgeben (Abnahme).
Aufruf: python3 scripts/rescale_p224_captain.py prep attack_light_right
        python3 scripts/gen_asset.py --model gemini-3-pro-image-preview --aspect 1:1 --ref assets/staging/p224/<sheet>_soft.png \
            --prompt "Image editing task ... redraw as sharp high-resolution sprite illustration (NOT pixel art), keep everything identical ..." \
            --out assets/staging/p224/<sheet>_<n>.png   (Prompt-Wortlaut: docs/FINDING_SPRITE_GROESSE_ANGRIFFE.md)
        python3 scripts/rescale_p224_captain.py extract attack_light_right 1
"""
import json
import shutil
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

sys.path.insert(0, str(Path(__file__).parent))
import p213_common as C
from extract_v7_prod import flood_remove_white_bg, crisp_median_downsample

ARM = C.ROOT / "assets/prod/armors/captain_mk1"
STG = C.ROOT / "assets/staging/p224"
UP = 8          # Vergrößerung der Vorlage
GAP = 96        # weißer Abstand zwischen Rasterzellen (in Vorlagen-Pixeln)
ANIM = json.loads((C.ROOT / "data/animations.json").read_text())


def sheet_info(name):
    for st in ANIM["entities"]["captain"]["states"].values():
        if st.get("armorFile") == f"{name}.png":
            return st.get("cellWidth", 64), st.get("cellHeight", 64), st["frames"]
    raise SystemExit(f"Sheet {name} nicht in animations.json")


def direction(name):
    return "down" if name.endswith("_down") else "up" if name.endswith("_up") else "right"


def idle_ref(dirn):
    return np.array(Image.open(ARM / f"idle_{dirn}.png").convert("RGBA"))


def cream_mask(rgba):
    rgb = rgba[..., :3].astype(int)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    return (rgba[..., 3] > 0) & (r > 170) & (g > 150) & (b > 110) & (r - b < 90) & (abs(r - g) < 45)


def dome(rgba):
    """Größte cremefarbene Komponente (Helm-Kuppel): (Fläche, Breite, Höhe, cx, cy) oder None."""
    m = cream_mask(rgba)
    lab, k = ndi.label(m)
    if k == 0:
        return None
    s = ndi.sum(m, lab, range(1, k + 1))
    i = int(np.argmax(s)) + 1
    ys, xs = np.nonzero(lab == i)
    return int(s.max()), xs.max() - xs.min() + 1, ys.max() - ys.min() + 1, (xs.min() + xs.max() + 1) / 2, (ys.min() + ys.max() + 1) / 2


def grid(n):
    cols = 2 if n == 4 else 3
    return cols, (n + cols - 1) // cols


def frames(name):
    cw, ch, n = sheet_info(name)
    src = STG / "backup" / f"{name}.png"          # Wiederholung: immer vom Original ausgehen
    im = np.array(Image.open(src if src.exists() else ARM / f"{name}.png").convert("RGBA"))
    ch = im.shape[0]                               # Originalhöhe (64); Ausgabe ggf. höher (PAD_BOTTOM)
    return [im[:, i * cw:(i + 1) * cw] for i in range(n)], cw, ch


# Freiraum unter der Fußlinie (px): Schwertspitze ragt nach der Vergrößerung unter die alte Zellkante.
# Renderer: State-Feld "anchor" = [0.5, 64 / (64 + PAD)], damit die Füße an derselben Bildschirmstelle bleiben.
PAD_BOTTOM = {"attack_heavy_right": 8, "attack_heavy_down": 8}


def prep(name):
    fr, cw, ch = frames(name)
    cols, rows = grid(len(fr))
    W, H = cols * cw * UP + (cols + 1) * GAP, rows * ch * UP + (rows + 1) * GAP
    out = Image.new("RGB", (W, H), (255, 255, 255))
    for i, f in enumerate(fr):
        c, r = i % cols, i // cols
        big = Image.fromarray(f).resize((cw * UP, ch * UP), Image.NEAREST)
        out.paste(big, (GAP + c * (cw * UP + GAP), GAP + r * (ch * UP + GAP)), big)
    STG.mkdir(parents=True, exist_ok=True)
    out.save(STG / f"{name}_in.png")
    # Weiche Vorlage = eigentliche Art-Gen-Referenz: verhindert, dass Art Gen nur das grobe Pixelraster abmalt
    out.filter(ImageFilter.GaussianBlur(5)).save(STG / f"{name}_soft.png")
    dirn = direction(name)
    a = Image.fromarray(idle_ref(dirn)[:, :64]).resize((64 * UP, 64 * UP), Image.NEAREST)
    anc = Image.new("RGB", a.size, (255, 255, 255)); anc.paste(a, (0, 0), a)
    anc.save(STG / f"anchor_{dirn}.png")
    print(STG / f"{name}_in.png", (W, H), f"grid {cols}x{rows}", "aspect", round(W / H, 3))


def extract(name, n):
    fr, cw, ch = frames(name)
    cols, rows = grid(len(fr))
    raw = flood_remove_white_bg(Image.open(STG / f"{name}_{n}.png"))
    H, W = raw.shape[:2]
    a = raw[..., 3] > 0
    lab, k = ndi.label(ndi.binary_dilation(a, iterations=3))
    # Rohbild-Zellen: gleiche Rasterteilung wie die Vorlage, proportional zur Ausgabegröße
    sx, sy = W / (cols * cw * UP + (cols + 1) * GAP), H / (rows * ch * UP + (rows + 1) * GAP)
    cells = [np.zeros_like(a) for _ in fr]
    for i in range(1, k + 1):
        m = (lab == i) & a
        cnt = m.sum()
        if cnt < 40:
            continue
        ys, xs = np.nonzero(m)
        c = min(cols - 1, max(0, int((xs.mean() / sx - GAP / 2) // (cw * UP + GAP))))
        r = min(rows - 1, max(0, int((ys.mean() / sy - GAP / 2) // (ch * UP + GAP))))
        if r * cols + c < len(fr):
            cells[r * cols + c] |= m
    dirn = direction(name)
    idl = idle_ref(dirn)
    idome = dome(idl[:, :64])
    iy = np.nonzero(idl[:, :64, 3].any(1))[0]
    base = int(iy.max()) + 1                       # Fußlinie (Unterkante) des Idle
    # Maßstab: Rohbild-Kuppel -> Idle-Kuppel (Median über Frames mit gut sichtbarer Kuppel)
    raw_w, orig_w = [], []
    crops = []
    for i, m in enumerate(cells):
        ys, xs = np.nonzero(m)
        crop = raw[ys.min():ys.max() + 1, xs.min():xs.max() + 1].copy()
        crop[~m[ys.min():ys.max() + 1, xs.min():xs.max() + 1]] = 0
        crops.append(crop)
        d_raw, d_org = dome(crop), dome(fr[i])
        # nur Frames mit freier Kuppel (Schwert/Bogen gleicher Farbe angehängt -> zu breit)
        if d_raw and d_org and d_org[1] >= 12 and d_org[1] <= 1.35 * d_org[2] and d_raw[1] <= 1.35 * d_raw[2]:
            raw_w.append(d_raw[1]); orig_w.append(d_org[1])
    raw_dome = float(np.median(raw_w))
    sc = idome[1] / raw_dome
    f = idome[1] / float(np.median(orig_w))      # Vergrößerung gegenüber dem alten Sheet
    print(f"{name}: Kuppel alt {np.median(orig_w)} -> Ziel {idome[1]} (x{f:.3f}), Rohbild-Kuppel {raw_dome}, Maßstab {sc:.4f}")
    pal_px = np.concatenate([idl.reshape(-1, 4), np.concatenate(fr, 1).reshape(-1, 4)])
    pal = np.unique(pal_px[pal_px[:, 3] > 0][:, :3], axis=0).astype(float)
    out = []
    for i, crop in enumerate(crops):
        w, h = max(2, round(crop.shape[1] * sc)), max(2, round(crop.shape[0] * sc))
        sm = crisp_median_downsample(crop, w, h, alpha_cutoff=0.5)
        sm = C.despeckle(C.map_to_palette(sm, pal), 1)
        # Lage: Original-Frame um die Fußlinie (x = Kuppelmitte, y = base) mit f gestreckt
        d_org, d_new = dome(fr[i]), dome(sm)
        if d_org and d_new and d_org[1] >= 10 and d_new[1] >= 10 and d_org[1] <= 1.35 * d_org[2] and d_new[1] <= 1.35 * d_new[2]:
            tx, ty = d_org[3], base - f * (base - d_org[4])
            x0, y0 = round(tx - d_new[3]), round(ty - d_new[4])
        else:                                       # Kuppel verdeckt: Bounding-Box-Mitte / Unterkante
            ys, xs = np.nonzero(fr[i][..., 3] > 0)
            ocx = (xs.min() + xs.max() + 1) / 2
            x0 = round(ocx - w / 2)
            y0 = round(base - f * (base - (ys.max() + 1))) - h
        oh = ch + PAD_BOTTOM.get(name, 0)
        cell = np.zeros((oh, cw, 4), np.uint8)
        xs0, ys0 = max(0, x0), max(0, y0)
        xe, ye = min(cw, x0 + w), min(oh, y0 + h)
        if y0 + h > oh or x0 < 0 or x0 + w > cw:
            print(f"  Frame {i}: angeschnitten (x {x0}..{x0 + w}, y bis {y0 + h}, Zelle {cw}x{oh})")
        cell[ys0:ye, xs0:xe] = sm[ys0 - y0:ye - y0, xs0 - x0:xe - x0]
        out.append(cell)
    bk = STG / "backup"; bk.mkdir(parents=True, exist_ok=True)
    if not (bk / f"{name}.png").exists():
        shutil.copy(ARM / f"{name}.png", bk / f"{name}.png")
    C.save(np.concatenate(out, 1), ARM / f"{name}.png")
    print("->", ARM / f"{name}.png")


def measure():
    for p in sorted(ARM.glob("*.png")):
        try:
            cw, ch, n = sheet_info(p.stem)
        except SystemExit:
            cw, n = 64, Image.open(p).width // 64
        im = np.array(Image.open(p).convert("RGBA"))
        ds = [dome(im[:, i * cw:(i + 1) * cw]) for i in range(n)]
        print(p.stem.ljust(22), " ".join(f"{d[1]}x{d[2]}" if d else "-" for d in ds))


if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "prep":
        prep(sys.argv[2])
    elif cmd == "extract":
        extract(sys.argv[2], sys.argv[3])
    else:
        measure()
