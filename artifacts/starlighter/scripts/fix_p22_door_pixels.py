"""2.2-T1c: Gezielte Pixelfixes an den ABGENOMMENEN alten Türen (kein Neumalen, Regel aus 2.2-T1).
Nutzer-Befund: oben „zieht durch den Boden“, rechts „verzerrt“, unten „tiefer“.
Gemessene Ursachen und Fixes:
  N: Blatt unten schräg abgeschnitten (Zeilen 69-72, Kavitätsmaske), unter der Tür fehlt die dunkle Wandfuß-Linie
     (Wand y 72-73) -> Blatt unten gerade bis y 71 (Spalten nach unten fortgesetzt), Kavität y 72-73 = Wandfuß-Farbe.
  S: helle Stufe unter der Tür liegt 8 px tiefer als die Wandstufen links/rechts (Oberkante y 340 statt 332),
     Blatt oben schräg angeschnitten (y 310-312) -> Stufe 8 px hoch (bündig mit den Wandstufen), darunter Void wie
     daneben; Blatt oben gerade ab y 312.
  E: raumseitige Blattkante kippt über 9 px (W: 4 px), Blatt schief -> E = gespiegelte W-Tür (Deck-Ausschnitt,
     Blatt-Sheet, Clip-Zeilen). W bleibt unverändert (vom Nutzer nicht bemängelt).
Gilt für offenes, Camp-, Heil-, Boss- und Fracht-Deck (gleiche Türbereiche). Wiederholbar: liest Originale aus
assets/refs/p22fix/*_pre.png (beim ersten Lauf angelegt)."""
import json
import sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
import p213_common as C

ROOT = C.ROOT
REFS = ROOT / "assets/refs/p22fix"
DECKS = ("sector1_open_deck_bg", "sector1_camp_bg", "sector1_heal_bg", "sector1_boss_bg", "sector1_cargo_deck_bg")
K = 12
E_RECT = (12, 138, 66, 226)            # W-Türbereich (x0, y0, x1, y1) -> gespiegelt nach E


def pre(path: Path, name: str) -> np.ndarray:
    REFS.mkdir(parents=True, exist_ok=True)
    p = REFS / f"{name}_pre.png"
    if not p.exists(): Image.open(path).save(p)
    return np.array(Image.open(p).convert("RGBA"))


def mode_color(px: np.ndarray) -> np.ndarray:
    cols, cnt = np.unique(px.reshape(-1, px.shape[-1]), axis=0, return_counts=True)
    return cols[np.argmax(cnt)]


def fix_deck(d: np.ndarray, ref: np.ndarray) -> np.ndarray:
    d = d.copy()
    # N: Wandfuß-Linie durch die Kavität (zwischen den Rahmenpfosten)
    for y in (72, 73):
        d[y, 299:343] = mode_color(d[y, 272:292])
    # S: Stufe (Zeilen 339-348) 8 px nach oben, darunter Void-Farbe wie neben der Tür. Nur wenn der Bereich dem
    # Referenz-Deck entspricht (sonst eigener Aufbau -> unangetastet).
    xs = slice(280, 360)
    if np.abs(d[331:350, xs, :3].astype(int) - ref[331:350, xs, :3].astype(int)).mean() < 3:
        step = d[340:349, xs].copy()               # Oberkante 340 .. Unterkante 348
        void = mode_color(d[343:349, 272:279])
        d[332:341, xs] = step                       # Oberkante jetzt 332 wie die Wandstufen
        d[341:349, xs] = void
    # E = gespiegelte W-Tür
    x0, y0, x1, y1 = E_RECT
    d[y0:y1, 640 - x1:640 - x0] = d[y0:y1, x0:x1][:, ::-1]
    return d


def fill_down(fr: np.ndarray, rows) -> None:
    for y in rows:
        miss = (fr[y, :, 3] == 0) & (fr[y - 1, :, 3] > 0)
        fr[y, miss] = fr[y - 1, miss]


def fill_up(fr: np.ndarray, rows) -> None:
    for y in rows:
        miss = (fr[y, :, 3] == 0) & (fr[y + 1, :, 3] > 0)
        fr[y, miss] = fr[y + 1, miss]


def main():
    meta_p = ROOT / "data/door_wall.json"
    REFS.mkdir(parents=True, exist_ok=True)
    mp = REFS / "door_wall_pre.json"
    if not mp.exists(): mp.write_text(meta_p.read_text())
    meta = json.loads(mp.read_text())
    ref = pre(ROOT / "assets/prod/sector1_open_deck_bg.png", "sector1_open_deck_bg")
    for name in DECKS:
        path = ROOT / f"assets/prod/{name}.png"
        C.save(fix_deck(pre(path, name), ref), path)

    sheets = {c: pre(ROOT / f"assets/prod/props/door_wall_{c}.png", f"door_wall_{c}") for c in "nsw"}
    # N: unten gerade bis y 71 (Zeile 72 entfällt)
    n, mn = sheets["n"], meta["n"]
    h_new = 71 - mn["y"] + 1
    out = n[:h_new].copy()
    fill_down(out, range(69 - mn["y"], h_new))
    C.save(out, ROOT / "assets/prod/props/door_wall_n.png")
    mn["h"] = h_new
    mn["clip"] = [[y, mn["x"], mn["x"] + mn["w"]] if y >= 69 else r for r in mn["clip"] for y in [r[0]] if y <= 71]
    # S: oben gerade ab y 312
    s, ms = sheets["s"], meta["s"]
    cut = 312 - ms["y"]
    out = s[cut:].copy()
    fill_up(out, [0])
    C.save(out, ROOT / "assets/prod/props/door_wall_s.png")
    ms["y"], ms["h"] = 312, ms["h"] - cut
    ms["clip"] = [[y, ms["x"], ms["x"] + ms["w"]] if y == 312 else r for r in ms["clip"] for y in [r[0]] if y >= 312]
    # E = gespiegelte W (jedes Frame einzeln gespiegelt)
    w, mw = sheets["w"], meta["w"]
    fw = mw["w"]
    frames = [w[:, i * fw:(i + 1) * fw][:, ::-1] for i in range(K)]
    C.save(np.concatenate(frames, 1), ROOT / "assets/prod/props/door_wall_e.png")
    meta["e"] = {"x": 640 - mw["x"] - fw, "y": mw["y"], "w": fw, "h": mw["h"], "frames": K,
                 "clip": [[y, 640 - b, 640 - a] for y, a, b in mw["clip"]]}
    meta_p.write_text(json.dumps(meta, indent=1))
    print({c: {k: v for k, v in meta[c].items() if k != "clip"} for c in "nswe"})


if __name__ == "__main__":
    main()
