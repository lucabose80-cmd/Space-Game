"""2.1.6-B: Rohrenden in Kryo-/Boss-Raum, zweiter Anlauf.
Befund 2.1.5-F: 4-px-Gitter direkt unter der Wand wirken „drübergemalt“; Kryo oben rechts endet frei vor der Plattform.
Lösung (nur Pixel aus dem Raum selbst, keine Skalierung):
  * vent   – Rohrende taucht in einen ECHTEN Bodenrost: 9-Slice aus dem Original-Lüftungsgitter des Kryo-Raums
             (x450..492, y94..136). Fläche zwischen Wand und Rost = Basisdeck, Rohr überlappt den Rost und verdunkelt
             in 2 Zeilen (verschwindet in der Tiefe) – wie das gelungene Gitter unten rechts.
  * broken – abgerissenes Rohr: gezackte Bruchkante + dunkle Öffnung (Schadensanzeige; Dampf/Funken kommen zur Laufzeit).
  * extend – diagonales Rohrpaar (45°) bis unter die Plattformkante verlängern + Klemmschelle -> angeschlossen.
Eingang: Stand nach 2.1.5 aus Git (BASE_REV) -> idempotent."""
import subprocess
import sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
import p213_common as C

ROOT = C.ROOT
STAGE = ROOT / "assets/staging/p216"; STAGE.mkdir(parents=True, exist_ok=True)
DECK = np.array(Image.open(ROOT / "assets/prod/sector1_open_deck_bg.png").convert("RGBA"))


BASE_REV = "b4b40f4"   # Stand nach Paket 2.1.5 (Eingang dieses Skripts) -> idempotent, unabhängig vom ignorierten Staging


def load_in(name):
    src = STAGE / f"{name}_bg_in.png"
    if not src.exists():
        src.write_bytes(subprocess.check_output(["git", "show", f"{BASE_REV}:artifacts/starlighter/assets/prod/sector1_{name}_bg.png"], cwd=ROOT))
    return np.array(Image.open(src).convert("RGBA"))


HEAL_IN = load_in("heal")
VENT_SRC = HEAL_IN[94:136, 450:492].copy()          # Original-Lüftungsrost (42x42) des Kryo-Raums
B = 5                                                # Rahmenbreite des 9-Slice


def vent_stamp(w, h):
    s = VENT_SRC; sh, sw = s.shape[:2]
    def idx(n, total):
        mid = list(range(B, total - B)); period = 5
        inner = [mid[i % len(mid)] if n - 2 * B <= len(mid) else mid[(i % period) + (len(mid) // 2 - period // 2)] for i in range(n - 2 * B)]
        if n - 2 * B <= len(mid):                    # kleiner: mittleren Teil ausschneiden (keine Interpolation)
            off = (len(mid) - (n - 2 * B)) // 2
            inner = mid[off:off + n - 2 * B]
        return list(range(B)) + inner + list(range(total - B, total))
    ys, xs = idx(h, sh), idx(w, sw)
    return s[np.ix_(ys, xs)]


def vent(out, x0, y0, x1, y1):
    out[y0:y1, x0:x1] = vent_stamp(x1 - x0, y1 - y0)


def darken(px, f):
    px = px.copy(); px[..., :3] = (px[..., :3].astype(float) * f).astype(np.uint8); return px


def end_in_vent(out, src, clear, vrect, pipes, side, mask=False):
    """clear/vrect = (x0,y0,x1,y1). pipes = Liste (a0,a1) Spalten (side top/bottom) bzw. Zeilen (side left/right)
    des Rohrkörpers; das Rohr läuft ab `end` (im Rost) zurück zur Raummitte."""
    cx0, cy0, cx1, cy1 = clear
    out[cy0:cy1, cx0:cx1] = DECK[cy0:cy1, cx0:cx1]
    vx0, vy0, vx1, vy1 = vrect
    vent(out, vx0, vy0, vx1, vy1)
    if mask:   # nur Objektpixel (Rohr) übernehmen – für Diagonalen/Bündel, deren Spalten sich je Zeile verschieben
        obj = np.abs(src[..., :3].astype(int) - DECK[..., :3].astype(int)).sum(2) > 30
        for a0, a1, end in pipes:
            if side == "top":
                ys, xs = slice(end, cy1), slice(a0, a1)
            elif side == "bottom":
                ys, xs = slice(cy0, end + 1), slice(a0, a1)
            elif side == "left":
                ys, xs = slice(a0, a1), slice(end, cx1)
            else:
                ys, xs = slice(a0, a1), slice(cx0, end + 1)
            m = obj[ys, xs]
            out[ys, xs][m] = src[ys, xs][m]
            # Ende (2 Zeilen/Spalten) abdunkeln
            sub = out[ys, xs]
            if side == "top": edge = [(0, 0.45), (1, 0.7)]; ax = 0
            elif side == "bottom": edge = [(-1, 0.45), (-2, 0.7)]; ax = 0
            elif side == "left": edge = [(0, 0.45), (1, 0.7)]; ax = 1
            else: edge = [(-1, 0.45), (-2, 0.7)]; ax = 1
            for k, f in edge:
                sl = (k, slice(None)) if ax == 0 else (slice(None), k)
                mm = m[sl]; seg = sub[sl]; seg[mm] = darken(seg[mm], f); sub[sl] = seg
            out[ys, xs] = sub
        return
    for a0, a1, end in pipes:
        if side == "top":        # Rohr kommt von unten, endet oben im Rost
            for y in range(end, cy1):
                out[y, a0:a1] = src[y, a0:a1]
            out[end, a0:a1] = darken(src[end, a0:a1], 0.45); out[end + 1, a0:a1] = darken(src[end + 1, a0:a1], 0.7)
        elif side == "bottom":
            for y in range(cy0, end + 1):
                out[y, a0:a1] = src[y, a0:a1]
            out[end, a0:a1] = darken(src[end, a0:a1], 0.45); out[end - 1, a0:a1] = darken(src[end - 1, a0:a1], 0.7)
        elif side == "left":     # Rohr kommt von rechts, endet links im Rost
            for x in range(end, cx1):
                out[a0:a1, x] = src[a0:a1, x]
            out[a0:a1, end] = darken(src[a0:a1, end], 0.45); out[a0:a1, end + 1] = darken(src[a0:a1, end + 1], 0.7)
        elif side == "right":
            for x in range(cx0, end + 1):
                out[a0:a1, x] = src[a0:a1, x]
            out[a0:a1, end] = darken(src[a0:a1, end], 0.45); out[a0:a1, end - 1] = darken(src[a0:a1, end - 1], 0.7)


PLUM = np.array([0x28, 0x1E, 0x22]); HOLE = np.array([0x1c, 0x14, 0x19])


def broken_top(out, src, clear, a0, a1, end):
    """Rohr (Spalten a0..a1-1, inkl. Kontur) endet abgerissen bei Zeile `end` (oben). Draufsicht: offenes Ende = Oval
    (heller Bruchrand, dunkles Inneres), darüber einzelne gezackte Blechzähne in Rohrfarbe. Farben nur aus dem Rohr selbst."""
    cx0, cy0, cx1, cy1 = clear
    out[cy0:cy1, cx0:cx1] = DECK[cy0:cy1, cx0:cx1]
    for y in range(end, cy1):
        out[y, a0:a1] = src[y, a0:a1]
    row = src[end + 6, a0:a1, :3].astype(int)               # Querschnitt des intakten Rohrs
    lum = row.sum(1)
    hi = row[lum.argmax()]; mid = row[np.argsort(lum)[len(lum) // 2]]; lo = row[lum.argmin()]
    w = a1 - a0; i0, i1 = 2, w - 2                           # innerhalb der Kontur
    # Oval: Zeile end-1 Rand oben, end..end+1 Inneres, end+2 Rand unten (Lichtkante)
    for i in range(i0, i1):
        x = a0 + i
        out[end - 1, x, :3] = mid
        out[end, x, :3] = mid if i in (i0, i1 - 1) else HOLE
        out[end + 1, x, :3] = mid if i in (i0, i1 - 1) else (PLUM if i % 2 else HOLE)
        out[end + 2, x, :3] = hi if i0 < i < i1 - 1 else mid
        out[end - 1:end + 3, x, 3] = 255
    for i in (0, 1, w - 2, w - 1):                           # Kontur seitlich ums Oval
        out[end - 1:end + 2, a0 + i, :3] = lo
    # Gezackte Zähne über dem Rand (deterministisch), unten heller
    for i, hgt in zip(range(i0, i1), [1, 0, 2, 0, 1, 2]):
        for k in range(hgt):
            out[end - 2 - k, a0 + i, :3] = mid if k == 0 else (mid * 0.75).astype(int)
            out[end - 2 - k, a0 + i, 3] = 255
        if hgt:
            out[end - 2 - hgt, a0 + i, :3] = lo


def extend_diag(out, src, s_ranges, s_gap, t_ref, t_from, t_to, t_collar):
    """45°-Rohre (Richtung unten-links) verlängern. Koordinaten s=x+y (quer zum Rohr, entlang des Rohrs konstant),
    t=y-x (entlang). Jede Querposition s bekommt die Farbe des sauberen Rohrquerschnitts bei t_ref (Parität beachtet) ->
    pixelgenaue Fortsetzung ohne Interpolation. s_gap (Boden zwischen den Rohren) = Basisdeck. Klemmschelle bei t_collar."""
    def put(s_, t_, col):
        if (s_ + t_) % 2: return
        x, y = (s_ - t_) // 2, (s_ + t_) // 2
        out[y, x, :3] = col; out[y, x, 3] = 255
    def ref(s_, t_):
        tr = t_ref if (s_ + t_ref) % 2 == (s_ + t_) % 2 else t_ref + 1
        return src[(s_ + tr) // 2, (s_ - tr) // 2, :3]
    for t in range(t_from, t_to + 1):
        for s0, s1 in s_ranges:
            for s_ in range(s0, s1 + 1):
                put(s_, t, ref(s_, t))
        for s_ in range(s_gap[0], s_gap[1] + 1):
            if (s_ + t) % 2 == 0:
                x, y = (s_ - t) // 2, (s_ + t) // 2
                out[y, x] = DECK[y, x]
    # Flansch an der Plattformkante (wie Halterung unten links): 4 t-Zeilen, 2 s breiter als das Rohr, Schraubenköpfe
    for s0, s1 in s_ranges:
        for tt in range(t_collar, t_collar + 4):
            for s_ in range(s0 - 2, s1 + 3):
                if s_ in (s0 - 2, s1 + 2): col = (0x28, 0x1E, 0x22)
                elif tt == t_collar: col = (0x73, 0x66, 0x5d)
                elif tt == t_collar + 3: col = (0x36, 0x2e, 0x30)
                else: col = (0x5f, 0x53, 0x50) if (s_ - s0) % 6 else (0x89, 0x74, 0x61)
                put(s_, tt, np.array(col, np.uint8))


def save(name, out):
    Image.fromarray(out).save(ROOT / f"assets/prod/sector1_{name}_bg.png")


def heal():
    src = HEAL_IN; out = src.copy()
    # oben links: Stahl- + Kupferrohr -> Bodenrost
    end_in_vent(out, src, (142, 77, 196, 110), (144, 82, 194, 110), [(154, 167, 98), (172, 185, 98)], "top")
    # oben links Messingrohr -> abgerissen (Dampf zur Laufzeit)
    broken_top(out, src, (204, 77, 228, 98), 210, 220, 96)
    # oben rechts: Paar -> Bodenrost
    end_in_vent(out, src, (398, 77, 454, 106), (400, 80, 452, 106), [(410, 424, 95), (429, 442, 95)], "top")
    # oben rechts: Diagonale bis unter die Plattformkante (t=-266) verlängern -> angeschlossen
    extend_diag(out, src, [(515, 535), (544, 561)], (536, 543), -290, -287, -267, -270)
    # links: Paar an der Wand -> Bodenrost
    end_in_vent(out, src, (65, 220, 102, 268), (67, 220, 100, 268), [(233, 256, 86)], "left")
    save("heal", out)


def boss():
    src = load_in("boss"); out = src.copy()
    # oben: Einzelrohre -> Bodenrost
    end_in_vent(out, src, (152, 77, 188, 110), (154, 79, 187, 110), [(166, 184, 93)], "top", mask=True)
    end_in_vent(out, src, (454, 77, 490, 110), (455, 79, 488, 110), [(458, 476, 93)], "top", mask=True)
    # oben: Diagonalpaare -> Bodenrost (Rohr-Pixel per Objektmaske)
    end_in_vent(out, src, (188, 77, 228, 96), (190, 79, 226, 96), [(190, 226, 88)], "top", mask=True)
    end_in_vent(out, src, (410, 77, 452, 96), (412, 79, 450, 96), [(412, 450, 88)], "top", mask=True)
    # oben: Rohr endet am Ventilkasten (Kasten = Abschluss, Stück zur Wand entfällt)
    out[77:96, 243:268] = DECK[77:96, 243:268]
    out[77:96, 375:398] = DECK[77:96, 375:398]
    # Seitenstummel -> Bodenroste
    end_in_vent(out, src, (138, 166, 168, 228), (140, 166, 166, 228), [(166, 228, 156)], "left", mask=True)
    end_in_vent(out, src, (472, 166, 502, 228), (474, 166, 500, 228), [(166, 228, 482)], "right", mask=True)
    # unten: Rohre -> Bodenroste
    end_in_vent(out, src, (234, 272, 280, 304), (236, 272, 278, 302), [(234, 280, 284)], "bottom", mask=True)
    end_in_vent(out, src, (364, 272, 408, 304), (365, 272, 406, 302), [(364, 408, 284)], "bottom", mask=True)
    # unten: Diagonalpaare enden bisher stumpf im Boden -> Bodenroste
    end_in_vent(out, src, (176, 268, 208, 304), (178, 270, 206, 302), [(268, 302, 197)], "left", mask=True)
    end_in_vent(out, src, (444, 268, 476, 304), (446, 270, 474, 302), [(268, 302, 452)], "right", mask=True)
    save("boss", out)


if __name__ == "__main__":
    heal()
    boss()
