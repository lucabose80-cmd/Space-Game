"""2.1.7-C: Rohrenden, dritter Anlauf. Befund 2.1.6: Roste wirken wie „überlappte Bilder“ – das Rohr stoppt an der
Unterkante eines aufgestempelten Rosts (Rost liegt scheinbar AUF dem Rohr). Gelungen ist nur das Original unten links:
dort läuft das Rohr ÜBER Rahmen und Lamellen in den Rost hinein und endet mitten im Schacht, die Spitze ist abgerundet,
dunkel umrandet und taucht in einen dunklen Schlitz ab.
Rezept (nur Pixel aus dem Raum selbst, keine Skalierung):
  1. Altes Ende (2.1.5-Gitter) bis zur Wand -> Basisdeck.
  2. Rost (9-Slice aus dem Original-Lüftungsgitter, x450..492/y94..136) VOLL gerahmt in eigenem Rechteck.
  3. Rohrpixel (Objektmaske gegen Basisdeck) ab Raumseite über den nahen Rahmen bis `end` (Mitte des Rosts).
  4. Spitze: Ecken gerundet, letzte 3 Reihen abgedunkelt (0.45/0.62/0.8), dunkler Schlitz + Umriss vor der Spitze,
     1-px-Schlagschatten der Rohre auf die Lamellen (rechts/unten).
Eingang: Stand nach 2.1.5 aus Git (b4b40f4) -> idempotent; Kryo-Diagonale + abgerissenes Rohr aus 2.1.6 bleiben."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
import p213_common as C
import fix_p216_pipe_ends as P6

ROOT = C.ROOT
DECK = P6.DECK
HOLE = np.array([0x1c, 0x14, 0x19], np.uint8)
SLOT = np.array([0x28, 0x1E, 0x22], np.uint8)
SHADE = [0.45, 0.62, 0.8]


def objmask(src):
    return np.abs(src[..., :3].astype(int) - DECK[..., :3].astype(int)).sum(2) > 30


def pipe_end(out, src, clear, vrect, band, end, side, extend=True, wipe=()):
    """Rohr läuft UNTER den Rost. clear: altes Ende -> Deck. vrect: Rost (voll gerahmt). band = (a0,a1) quer zum Rohr
    (Spalten bei top/bottom, Zeilen bei left/right). end = Rohrende (Reihe/Spalte) kurz vor dem fernen Rostrahmen.
    Rohrpixel kommen aus der Objektmaske von `src` (Rohr bis Wand/Gitter vorhanden) und werden bis `end` gezogen."""
    obj = objmask(src)
    cx0, cy0, cx1, cy1 = clear
    vx0, vy0, vx1, vy1 = vrect
    a0, a1 = band
    pipe = np.zeros(obj.shape, bool)
    if side == "top":    pipe[end:cy1, a0:a1] = obj[end:cy1, a0:a1]
    elif side == "bottom": pipe[cy0:end + 1, a0:a1] = obj[cy0:end + 1, a0:a1]
    elif side == "left": pipe[a0:a1, end:cx1] = obj[a0:a1, end:cx1]
    else:                pipe[a0:a1, cx0:end + 1] = obj[a0:a1, cx0:end + 1]
    # Querschnitt des sauberen Rohrs (an der Raumseite des clear-Rechtecks) bis `end` fortsetzen -> kein 2.1.5-Gitter
    if not extend:
        # Diagonalen: Rohrpixel bleiben, wo sie sind (reichen schon bis ins alte Gitter); nur der Rost kommt darüber
        b = np.zeros(obj.shape, bool)
        if side in ("top", "bottom"): b[cy0:cy1, a0:a1] = True
        else: b[a0:a1, cx0:cx1] = True
        pipe = obj & b
        reg = np.zeros(obj.shape, bool); reg[cy0:cy1, cx0:cx1] = True
        out[reg & ~pipe] = DECK[reg & ~pipe]; out[reg & pipe] = src[reg & pipe]
    elif side in ("top", "bottom"):
        ref_y = cy1 if side == "top" else cy0 - 1
        for y in (range(end, cy1) if side == "top" else range(cy0, end + 1)):
            pipe[y, a0:a1] = obj[ref_y, a0:a1]
            out[y, a0:a1] = DECK[y, a0:a1]
            out[y, a0:a1][pipe[y, a0:a1]] = src[ref_y, a0:a1][pipe[y, a0:a1]]
    else:
        ref_x = cx1 if side == "left" else cx0 - 1
        for x in (range(end, cx1) if side == "left" else range(cx0, end + 1)):
            pipe[a0:a1, x] = obj[a0:a1, ref_x]
            out[a0:a1, x] = DECK[a0:a1, x]
            out[a0:a1, x][pipe[a0:a1, x]] = src[a0:a1, ref_x][pipe[a0:a1, x]]
    # Rest des alten Endes -> Deck
    keep = pipe.copy()
    region = np.zeros(obj.shape, bool); region[cy0:cy1, cx0:cx1] = True
    out[region & ~keep] = DECK[region & ~keep]
    for wx0, wy0, wx1, wy1 in wipe:
        out[wy0:wy1, wx0:wx1] = DECK[wy0:wy1, wx0:wx1]; keep[wy0:wy1, wx0:wx1] = False
    # Rost darüber: Rahmen + Lamellen deckend, in den dunklen Schlitzen scheint das Rohr abgedunkelt durch.
    # Seitliche Enden: Rost um 90° gedreht -> Lamellen quer zum Rohr.
    if side in ("left", "right"):
        st = np.rot90(P6.vent_stamp(vy1 - vy0, vx1 - vx0), 1)
    else:
        st = P6.vent_stamp(vx1 - vx0, vy1 - vy0)
    lum = st[..., :3].astype(float) @ np.array([0.3, 0.59, 0.11])
    gap = lum < 52
    gap[:3, :] = False; gap[-3:, :] = False; gap[:, :3] = False; gap[:, -3:] = False
    for yy in range(vy1 - vy0):
        for xx in range(vx1 - vx0):
            y, x = vy0 + yy, vx0 + xx
            if keep[y, x] and gap[yy, xx]:
                # Tiefe: Richtung Rohrende dunkler
                if side == "top": t = (y - end) / max(1, vy1 - end)
                elif side == "bottom": t = (end - y) / max(1, end - vy0)
                elif side == "left": t = (x - end) / max(1, vx1 - end)
                else: t = (end - x) / max(1, end - vx0)
                f = 0.42 + 0.25 * min(1.0, max(0.0, t))
                out[y, x, :3] = (out[y, x, :3].astype(float) * f).astype(np.uint8); out[y, x, 3] = 255
            else:
                out[y, x] = st[yy, xx]
    return out


def save(name, out):
    Image.fromarray(out).save(ROOT / f"assets/prod/sector1_{name}_bg.png")


def heal():
    src = P6.HEAL_IN; out = src.copy()
    # aus 2.1.6 übernommen: abgerissenes Messingrohr (Dampf) + Diagonalpaar bis unter die Plattform verlängert
    P6.broken_top(out, src, (204, 77, 228, 98), 210, 220, 96)
    P6.extend_diag(out, src, [(515, 535), (544, 561)], (536, 543), -290, -287, -267, -270)
    # oben links: Stahl- + Kupferrohr laufen unter einen Bodenrost an der Wand
    pipe_end(out, src, (142, 77, 196, 112), (146, 79, 192, 103), (152, 188), 82, "top")
    # oben rechts: Stahl- + Messingrohr
    pipe_end(out, src, (402, 77, 448, 100), (404, 79, 446, 98), (410, 442), 82, "top")
    # links: Messing- + Stahlrohr (waagrecht) -> gedrehter Rost vor der Westwand
    pipe_end(out, src, (62, 226, 100, 262), (64, 226, 92, 260), (232, 254), 68, "left")
    # unten rechts: Kupfer + Stahl senkrecht, 2.1.5-Gitter weg -> Rost vor der Südwand
    pipe_end(out, src, (452, 284, 492, 307), (454, 286, 490, 307), (457, 488), 302, "bottom")
    save("heal", out)


def boss():
    src = P6.load_in("boss"); out = src.copy()
    # aus 2.1.6: Ventilkästen oben sind der Abschluss, Stück zur Wand entfällt
    out[77:96, 243:268] = DECK[77:96, 243:268]
    out[77:96, 375:398] = DECK[77:96, 375:398]
    # oben: Einzelrohr + Diagonalpaar je Seite -> EIN breiter Rost (Rohre bleiben, wo sie sind)
    pipe_end(out, src, (160, 72, 234, 102), (160, 78, 230, 97), (160, 234), 81, "top", extend=False, wipe=[(160, 72, 234, 78)])
    pipe_end(out, src, (406, 72, 482, 102), (410, 78, 482, 97), (406, 482), 81, "top", extend=False, wipe=[(406, 72, 482, 78)])
    # Seitenstummel links/rechts (je zwei Rohre) -> gedrehter Rost
    pipe_end(out, src, (140, 168, 166, 222), (142, 168, 164, 222), (168, 222), 147, "left")
    pipe_end(out, src, (474, 168, 500, 222), (476, 168, 498, 222), (168, 222), 493, "right")
    # unten: senkrechte Stummel
    pipe_end(out, src, (240, 284, 274, 307), (240, 286, 274, 307), (244, 270), 302, "bottom")
    pipe_end(out, src, (368, 284, 402, 307), (368, 286, 402, 307), (372, 398), 302, "bottom")
    # unten: Diagonalpaare enden bisher stumpf -> Rost darüber
    pipe_end(out, src, (182, 276, 222, 307), (182, 282, 216, 307), (182, 222), 302, "bottom", extend=False)
    pipe_end(out, src, (420, 276, 460, 307), (426, 282, 460, 307), (420, 460), 302, "bottom", extend=False)
    save("boss", out)


if __name__ == "__main__":
    heal()
    boss()
