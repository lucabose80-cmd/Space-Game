"""2.2-T1: Türen Konzept B (Industrie-Schiebeschott). Befund: die alten Deck-Türen waren schief gemalt (N-Bogen unter der
Wandbasis, S-Kasten mit Platte auf dem Boden, W/E Parallelogramme) -> wirkten verschoben/verzerrt/„durch den Boden“.
Neu je Richtung (Art-Gen auf dem ECHTEN Deck-Ausschnitt, Ausschnitt x8 als Referenz):
  sel_<c>  = geschlossenes Schott (genieteter Rechteckrahmen, zwei Schiebeflügel, Gelb-Schwarz-Naht, Amber-Lampe)
  open_<c> = gleiches Bild, Flügel eingefahren (dunkler Durchgang)
Ablauf: Median-Downsample auf Ausschnittgröße, Versatzsuche ±3 px gegen das Deck; das offene Bild wird nur im
Rahmenrechteck (FRAME) ins Deck gesetzt. Flügel = geschlossenes Bild im Flügelrechteck (LEAF); 12 Frames, zwei Hälften
fahren an der Gelb-Schwarz-Fuge (SPLIT) um ganze Pixel auseinander (N/S seitlich, W/E senkrecht), am Rechteck abgeschnitten.
Versiegelte Seiten: Wandverschluss = alte Wand + alter Plug (bisheriger, abgenommener Look), vergrößert auf den Rahmen.
(Art-Gen „Tür entfernt“-Varianten malten die ganze Wand neu bzw. passten nicht -> verworfen.)
Kleine ausgerichtete Zwischenbilder liegen versioniert unter assets/refs/p22door/ (Rohbilder nur in staging).
Ausgabe: sector1_open_deck_bg.png (Original einmalig als refs/p22door/deck_pre.png gesichert), props/door_wall_<c>.png,
props/wall_plug_<c>.png, data/door_wall.json (x,y,w,h,frames,clip,plug,jam). Wiederholbar (liest nur *_pre)."""
import json
import sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
from extract_v7_prod import crisp_median_downsample
import p213_common as C

ROOT = C.ROOT
K = 12
STAGE = ROOT / "assets/staging/p22door"
REFS = ROOT / "assets/refs/p22door"
DECK_P = ROOT / "assets/prod/sector1_open_deck_bg.png"
CROP = {"n": (256, 0, 384, 96), "s": (256, 280, 384, 360), "w": (0, 120, 96, 248), "e": (544, 120, 640, 248)}
RAW = {"sel": "sel_{c}.png", "open": {"n": "open_n1.png", "s": "open_s2.png", "w": "open_w1.png", "e": "open_e2.png"},
       "wall": {"n": "wall_n1.png", "s": "wall_s2.png"}}
# 2.2-T1b: N war mit 73 px Öffnung riesig, S mit 44 px winzig -> beide auf ~57-60 px. Nur ganze Spalten streichen/verdoppeln
# (Vielfache der 8-px-Streifenperiode, nur in glatten Flächen), nie skalieren. ("cut"|"dup", x0, x1) in alten Weltkoordinaten.
RESIZE = {"n": [("cut", 276, 280), ("cut", 293, 301), ("cut", 336, 344), ("cut", 360, 364)],
          "s": [("dup", 300, 308), ("dup", 328, 336)]}
# Rahmen-Außenkante (+Rand) und Flügelrechteck, an den 1:1-Messrastern abgelesen (x0, y0, x1, y1; x1/y1 exklusiv)
FRAME = {"n": (264, 12, 378, 78), "s": (283, 299, 353, 342), "w": (13, 138, 65, 225), "e": (575, 138, 628, 222)}
LEAF = {"n": (284, 35, 357, 73), "s": (297, 316, 341, 339), "w": (32, 151, 61, 212), "e": (580, 151, 608, 210)}
SPLIT = {"n": 320, "s": 319, "w": 183, "e": 184}
# Geschlossen-Bild relativ zum offenen (beide einzeln am Deck ausgerichtet, Art-Gen verschiebt um 1-2 px) -> Flügel sitzen im offenen Rahmen
REL = {"n": (0, 1), "s": (-2, 0), "w": (0, 0), "e": (0, 1)}   # Fuge zwischen den Gelb-Schwarz-Kanten (Welt-x bzw. -y)
OTHER_DECKS = ("sector1_camp_bg", "sector1_heal_bg", "sector1_boss_bg", "sector1_cargo_deck_bg")
PLUG_PRE = {"n": (282, 12), "s": (282, 308), "w": (12, 136), "e": (574, 136)}


def deck_pre():
    p = REFS / "deck_pre.png"
    if not p.exists():
        REFS.mkdir(parents=True, exist_ok=True)
        Image.open(DECK_P).save(p)
    return np.array(Image.open(p).convert("RGBA"))


def small(kind, c, deck):
    """Ausgerichtetes Weltbild (360x640 RGBA, nur Ausschnitt deckend) für kind/c."""
    out = REFS / f"{kind}_{c}.png"
    x0, y0, x1, y1 = CROP[c]
    w, h = x1 - x0, y1 - y0
    name = RAW[kind] if isinstance(RAW[kind], str) else RAW[kind].get(c)
    src = STAGE / name.format(c=c) if name else None
    if src and src.exists():
        raw = np.array(Image.open(src).convert("RGBA"))
        sm = crisp_median_downsample(raw, w, h, alpha_cutoff=0.0)
        best = None
        for dy in range(-3, 4):
            for dx in range(-3, 4):
                ys0, xs0 = max(0, y0 + dy), max(0, x0 + dx)
                ys1, xs1 = min(360, y1 + dy), min(640, x1 + dx)
                ref = deck[ys0:ys1, xs0:xs1, :3].astype(int)
                g = sm[ys0 - (y0 + dy):ys1 - (y0 + dy), xs0 - (x0 + dx):xs1 - (x0 + dx), :3].astype(int)
                err = np.median(np.abs(g - ref).sum(-1))
                if best is None or err < best[0]: best = (err, dx, dy)
        _, dx, dy = best
        print(kind, c, "align", dx, dy, "err", best[0])
        full = np.zeros((360, 640, 4), np.uint8)
        ys0, xs0 = max(0, y0 + dy), max(0, x0 + dx)
        ys1, xs1 = min(360, y1 + dy), min(640, x1 + dx)
        full[ys0:ys1, xs0:xs1] = sm[ys0 - (y0 + dy):ys1 - (y0 + dy), xs0 - (x0 + dx):xs1 - (x0 + dx)]
        full[ys0:ys1, xs0:xs1, 3] = 255
        Image.fromarray(full[y0:y1, x0:x1]).save(out)
        return full
    full = np.zeros((360, 640, 4), np.uint8)
    full[y0:y1, x0:x1] = np.array(Image.open(out).convert("RGBA"))
    return full


def remap_cols(spec, x0, x1):
    """Neue Spaltenreihenfolge (alte Indizes) für [x0,x1) und Abbildung alt->neu (relativ zu x0)."""
    cols = []
    for x in range(x0, x1):
        for op, a, b in spec:
            if op == "cut" and a <= x < b: break
        else:
            cols.append(x)
            for op, a, b in spec:
                if op == "dup" and x == b - 1: cols.extend(range(a, b))
    def pos(v):                      # neue Position (relativ) der alten Spalte v (erstes Vorkommen), Kanten exklusiv ok
        return sum(1 for c in cols if c < v) if True else 0
    return cols, pos


def to_boss(rgb):
    """Boss-Variante: Bernstein/Gelb (Hazard, Lampe) -> Alarmrot, Metall leicht Richtung Dunkelrot. rgb: (...,3) uint8."""
    import colorsys
    flat = rgb.reshape(-1, 3).astype(float) / 255.0
    out = np.empty_like(flat)
    cache = {}
    for i, (r, g, b) in enumerate(flat):
        key = (r, g, b)
        if key not in cache:
            h, sat, v = colorsys.rgb_to_hsv(r, g, b)
            if sat > 0.38 and 0.05 < h < 0.2:          # Gelb/Orange-Akzente
                h, sat, v = 0.012, min(1.0, sat * 1.15), min(1.0, v * 0.95)
            else:                                        # Metall: warm-dunkelrot einfärben
                r2, g2, b2 = r * 1.0, g * 0.84, b * 0.86
                h, sat, v = colorsys.rgb_to_hsv(r2, g2, b2)
                sat = min(1.0, sat + 0.06)
            cache[key] = colorsys.hsv_to_rgb(h, sat, v)
        out[i] = cache[key]
    return np.clip(np.round(out * 255), 0, 255).astype(np.uint8).reshape(rgb.shape)


def is_amber(a):
    return (a[..., 0] > 150) & (a[..., 1] > 95) & (a[..., 2] < 120) & (a[..., 0] - a[..., 2] > 70)


def leaf_frames(art, horiz, hl):
    h, w = art.shape[:2]
    half = max(hl, (w if horiz else h) - hl)
    frames = []
    for t in range(K):
        u = t / (K - 1)
        p = 0.85 * u + 0.15 * (0.5 - 0.5 * np.cos(u * np.pi))
        d = int(round(p * (half + 1)))
        fr = np.zeros_like(art)
        if horiz:
            left, right = art[:, :hl], art[:, hl:]
            if d < left.shape[1]: fr[:, :left.shape[1] - d] = left[:, d:]
            if d < right.shape[1]: fr[:, hl + d:] = right[:, :right.shape[1] - d]
        else:
            top, bot = art[:hl], art[hl:]
            if d < top.shape[0]: fr[:top.shape[0] - d] = top[d:]
            if d < bot.shape[0]: fr[hl + d:] = bot[:bot.shape[0] - d]
        frames.append(fr)
    return np.concatenate(frames, 1)


def main():
    pre = deck_pre()
    deck = pre.copy()
    old = json.loads((REFS / "door_wall_pre.json").read_text())
    meta = json.loads((ROOT / "data/door_wall.json").read_text())
    for c in "nswe":
        sel, opn = small("sel", c, pre), small("open", c, pre)
        sel = np.roll(sel, (-REL[c][1], -REL[c][0]), (0, 1))
        fx0, fy0, fx1, fy1 = FRAME[c]
        lx0, ly0, lx1, ly1 = LEAF[c]
        wall = None
        if c in RESIZE:
            wall = small("wall", c, pre)
            cols, pos = remap_cols(RESIZE[c], fx0, fx1)
            seam = SPLIT[c]
            nseam = pos(seam)                       # Fuge im neuen Streifen
            ox = seam - nseam                       # Weltposition der neuen Spalte 0 (Fuge bleibt bei SPLIT)
            nw = len(cols)
            ci = np.array(cols)
            sel2, opn2 = np.zeros_like(sel), np.zeros_like(opn)
            sel2[fy0:fy1, ox:ox + nw] = sel[fy0:fy1][:, ci]
            opn2[fy0:fy1, ox:ox + nw] = opn[fy0:fy1][:, ci]
            lnx0 = ox + pos(lx0 - fx0 + fx0) if False else ox + pos(lx0)
            lnx1 = ox + pos(lx1)
            # Rahmen alt komplett durch glatte Wand ersetzen, dann schmaleren/breiteren Rahmen mittig-zur-Fuge einsetzen
            ux0, ux1 = min(fx0, ox), max(fx1, ox + nw)
            deck[fy0:fy1, ux0:ux1, :3] = wall[fy0:fy1, ux0:ux1, :3]
            deck[fy0:fy1, ox:ox + nw, :3] = opn2[fy0:fy1, ox:ox + nw, :3]
            FRAME[c] = (ux0, fy0, ux1, fy1)
            fx0, fx1 = ux0, ux1
            sel, opn = sel2, opn2
            lx0, lx1 = lnx0, lnx1
            nfx0, nfx1 = ox, ox + nw
        else:
            deck[fy0:fy1, fx0:fx1, :3] = opn[fy0:fy1, fx0:fx1, :3]      # offenes Schott ins Deck (nur Rahmenbereich)
            nfx0, nfx1 = fx0, fx1
        LEAF[c] = (lx0, ly0, lx1, ly1)
        art = sel[ly0:ly1, lx0:lx1].copy()
        art[..., 3] = 255
        split = SPLIT[c] - (lx0 if c in "ns" else ly0)
        sheet = leaf_frames(art, c in "ns", split)
        C.save(sheet, ROOT / f"assets/prod/props/door_wall_{c}.png")
        # 2.2-T1b Boss-Variante: rotes Blatt-Sheet + rote Lampen-/Rest-Streifen-Pixel des Rahmens (Overlay über dem Deck)
        bs = sheet.copy()
        bs[..., :3] = to_boss(sheet[..., :3])
        C.save(bs, ROOT / f"assets/prod/props/door_wall_boss_{c}.png")
        reg = opn[fy0:fy1, fx0:fx1].copy()
        am = is_amber(reg[..., :3].astype(int)) & (reg[..., 3] > 0)
        # Lampe/Streifen im Rahmenbereich außerhalb des Flügels; Flügel selbst zeigt das Sheet
        ov = np.zeros_like(reg)
        ov[am, :3] = to_boss(reg[am][:, :3])
        ov[am, 3] = 255
        C.save(ov, ROOT / f"assets/prod/props/door_boss_lamp_{c}.png")
        # Wandverschluss (versiegelte Seite) = alte Wand + alter Plug (abgenommener Look), deckt den neuen Rahmen ganz ab
        ox, oy = PLUG_PRE[c]
        op = np.array(Image.open(REFS / f"plug_pre_{c}.png").convert("RGBA"))
        px0, py0 = min(fx0, ox), min(fy0, oy)
        px1, py1 = max(fx1, ox + op.shape[1]), max(fy1, oy + op.shape[0])
        plug = pre[py0:py1, px0:px1].copy()
        if wall is not None:      # N/S: glatte Art-Gen-Wand statt alter Plug
            plug[..., :3] = wall[py0:py1, px0:px1, :3]
        else:
            sub = plug[oy - py0:oy - py0 + op.shape[0], ox - px0:ox - px0 + op.shape[1]]
            a = op[..., 3:4] / 255.0
            sub[..., :3] = (op[..., :3] * a + sub[..., :3] * (1 - a)).astype(np.uint8)
        plug[..., 3] = 255
        C.save(plug, ROOT / f"assets/prod/props/wall_plug_{c}.png")
        meta[c] = {"x": lx0, "y": ly0, "w": lx1 - lx0, "h": ly1 - ly0, "frames": K,
                   "clip": [[y, lx0, lx1] for y in range(ly0, ly1)],
                   "plug": {"x": px0, "y": py0},
                   "lamp": {"x": fx0, "y": fy0},
                   "jam": {"x": SPLIT[c] - 1 if c in "ns" else (lx0 + lx1) // 2 - 1,
                           "y": (ly0 + ly1) // 2 - 1 if c in "ns" else SPLIT[c] - 1}}
    C.save(deck, DECK_P)
    # Camp/Heil/Boss/Fracht-Deck teilen die Türbereiche 1:1 mit dem offenen Deck -> gleiche Rahmenbereiche übernehmen
    for name in OTHER_DECKS:
        src = REFS / f"{name}_pre.png"
        dp = ROOT / f"assets/prod/{name}.png"
        if not src.exists(): Image.open(dp).save(src)
        od = np.array(Image.open(src).convert("RGBA"))
        for c in "nswe":
            fx0, fy0, fx1, fy1 = FRAME[c]
            od[fy0:fy1, fx0:fx1, :3] = deck[fy0:fy1, fx0:fx1, :3]
        C.save(od, dp)
    (ROOT / "data/door_wall.json").write_text(json.dumps(meta, indent=1))
    print({c: {k: v for k, v in meta[c].items() if k != "clip"} for c in "nswe"})


if __name__ == "__main__":
    main()
