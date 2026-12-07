"""2.2-S Sound-Rework. STAND: Lyria-Weg vom Nutzer verworfen („klingt nach Musik, nicht nach passenden Sounds“) ->
Kandidaten kommen nur noch aus scripts/synth_sfx.py (A-D); hier wird davon nur noch `pick` benutzt. gen/slice bleiben als
Dokumentation des Versuchs.

Ursprünglich: Kandidaten je Ton per Lyria (Gemini-API) erzeugen und in Einzel-Effekte schneiden.

Ablauf:
  python3 scripts/gen_sfx.py gen   [key ...]   -> assets/staging/sfx/raw/<key>.mp3   (Lyria Pro, ~60 s je Ton, gitignored)
  python3 scripts/gen_sfx.py slice [key ...]   -> assets/staging/sfx/cand/<key>/<n>.{wav,mp3} + cand/index.json
  python3 scripts/gen_sfx.py pick key=n ...    -> assets/prod/audio/<key>.wav (Auswahl aus der Vorhörseite)

Warum so: Lyria ist ein Musik-Modell. Mit „Aufnahmesitzung, mehrere Varianten, je 2 s Stille“ liefert es brauchbare
Einzel-Geräusche, aber gemischt mit Musik-Anteilen. Darum: automatisch an Pausen/Anschlägen schneiden, je Ton-Art
bewerten (impact = harter Anschlag + kurz, whoosh = rauschig, tonal = Klang erlaubt, mech = dazwischen) und 6
Kandidaten zur Auswahl durch den Nutzer anbieten (Claude kann nicht hören).
API-Schlüssel: nie im Code; der Proxy setzt ihn (Header-Dummy)."""
import base64
import json
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import scipy.io.wavfile as wavfile
import scipy.signal as sg

ROOT = Path(__file__).resolve().parents[1]
CAT = json.loads((ROOT / "scripts/sfx_catalog.json").read_text())
STAGE = ROOT / "assets/staging/sfx"
RAW, CAND = STAGE / "raw", STAGE / "cand"
PROD = ROOT / "assets/prod/audio"
SR = 44100
N_CAND = 4  # + 2 Synth-Kandidaten aus scripts/synth_sfx.py
API = "https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent"


def by_key():
    return {s["key"]: s for s in CAT["sounds"]}


# ------------------------------------------------------------------------------------------------ erzeugen
def lyria(model: str, prompt: str):
    body = json.dumps({"contents": [{"parts": [{"text": prompt}]}]})
    r = subprocess.run(["curl", "-s", "-m", "300", API.format(m=model), "-H", "x-goog-api-key: dummy",
                        "-H", "Content-Type: application/json", "-d", body], capture_output=True, text=True)
    try:
        d = json.loads(r.stdout)
    except json.JSONDecodeError:
        return None, "kein JSON"
    if "error" in d:
        return None, d["error"].get("message", "")[:120]
    for c in d.get("candidates", []):
        for p in c.get("content", {}).get("parts", []):
            if "inlineData" in p:
                return base64.b64decode(p["inlineData"]["data"]), "ok"
        return None, c.get("finishReason", "leer")
    return None, "leer"


def gen_one(s):
    out = RAW / f"{s['key']}.mp3"
    if out.exists():
        return s["key"], "vorhanden"
    variants = [
        f"{CAT['style']} {CAT['take']} {s['prompt']}.",
        f"Isolated foley sound effects for a game, recorded dry and close, no music at all. {CAT['take']} {s['prompt']}.",
        f"Sound design library, separate one-shot takes with silence between them, no musical content: {s['prompt']}.",
    ]
    last = ""
    for model in ("lyria-3-pro-preview", "lyria-3-clip-preview"):
        for v in variants:
            data, last = lyria(model, v)
            if data:
                out.write_bytes(data)
                return s["key"], f"{model} ok"
    return s["key"], f"FEHLER {last}"


def cmd_gen(keys):
    RAW.mkdir(parents=True, exist_ok=True)
    todo = [by_key()[k] for k in keys] if keys else CAT["sounds"]
    with ThreadPoolExecutor(6) as ex:
        for k, msg in ex.map(gen_one, todo):
            print(f"{k:20s} {msg}", flush=True)


# ------------------------------------------------------------------------------------------------ schneiden
def load(path: Path) -> np.ndarray:
    wav = path.with_suffix(".tmp.wav")
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(path), "-ac", "1", "-ar", str(SR), str(wav)], check=True)
    sr, x = wavfile.read(wav)
    wav.unlink()
    return x.astype(np.float32) / 32768


def env_db(x, hop):
    n = len(x) // hop
    e = np.sqrt((x[: n * hop].reshape(n, hop) ** 2).mean(1) + 1e-12)
    return 20 * np.log10(e)


def segments(x, lo, hi):
    """Einzel-Ereignisse: Start bei Anstieg über (Spitze − 42 dB) nach Ruhe oder bei starkem Anschlag (+12 dB in 20 ms);
    Ende, wenn 60 ms lang (Segment-Spitze − 36 dB) unterschritten, spätestens bei hi·1.3 (dann ausgeblendet)."""
    hop = SR // 200  # 5 ms
    db = env_db(x, hop)
    floor = db.max() - 42
    segs, i, n = [], 0, len(db)
    while i < n:
        if db[i] > floor and (i < 4 or db[i] - db[max(0, i - 4)] > 12 or db[max(0, i - 12):i].max() <= floor):
            st = max(0, i - 1)
            peak, j, quiet = db[i], i, 0
            limit = st + int(hi * 1.3 * 200)
            while j < min(n, limit):
                peak = max(peak, db[j])
                quiet = quiet + 1 if db[j] < peak - 36 else 0
                # neuer harter Anschlag nach >= lo -> eigenes Ereignis
                if j - st > lo * 200 and j >= 4 and db[j] - db[j - 4] > 14:
                    break
                if quiet >= 12:
                    j -= quiet - 2
                    break
                j += 1
            if (j - st) / 200 >= lo * 0.8:
                segs.append((st * hop, j * hop))
            i = max(j, i + 1)
        else:
            i += 1
    return segs


def features(seg):
    f, t, Z = sg.spectrogram(seg, SR, nperseg=1024, noverlap=512)
    if Z.shape[1] == 0:
        return 0.0, 0.0, 0.0
    loud = Z.sum(0) > np.percentile(Z.sum(0), 40)
    flat = float(np.median((np.exp(np.mean(np.log(Z + 1e-12), 0)) / (np.mean(Z, 0) + 1e-12))[loud]))
    hop = SR // 200
    db = env_db(seg, hop)
    attack = float(db[: max(1, min(len(db), 6))].max() - db[0]) if len(db) > 1 else 0.0
    peak_pos = float(np.argmax(db) / max(1, len(db)))
    return flat, attack, peak_pos


def score(kind, dur, lo, hi, flat, attack, peak_pos, rms):
    mid = (lo + hi) / 2
    s = -abs(dur - mid) / max(0.05, hi - lo)
    if kind == "impact":
        s += 0.06 * attack + 6 * flat - 1.5 * peak_pos
    elif kind == "whoosh":
        s += 10 * flat
    elif kind == "mech":
        s += 5 * flat
    else:  # tonal
        s += 0.02 * attack
    s += 2 * min(rms, 0.2)
    return s


def isolation(x, a, b):
    """Einzel-Effekt statt Takt-Ausschnitt: wie viel dB leiser sind die 250 ms davor und danach als das Ereignis
    (gekappt auf 40 dB je Seite). Rhythmische Musik-Passagen haben davor/danach fast gleich laut -> kleine Werte."""
    w = int(0.25 * SR)
    pk = 20 * np.log10(np.sqrt((x[a:b] ** 2).mean()) + 1e-9)
    pre = 20 * np.log10(np.sqrt((x[max(0, a - w):a] ** 2).mean() + 1e-12)) if a > 0 else -120
    post = 20 * np.log10(np.sqrt((x[b:b + w] ** 2).mean() + 1e-12)) if b < len(x) else -120
    return min(40.0, pk - pre) + min(40.0, pk - post)


def finish(seg):
    fade = int(0.012 * SR)
    seg = seg.copy()
    seg[-fade:] *= np.linspace(1, 0, fade)
    seg[: 32] *= np.linspace(0, 1, 32)
    pk = np.abs(seg).max() or 1
    return seg / pk * 0.89  # −1 dBFS


def cmd_slice(keys):
    index_p = CAND / "index.json"
    index = json.loads(index_p.read_text()) if index_p.exists() else {}
    todo = [by_key()[k] for k in keys] if keys else CAT["sounds"]
    for s in todo:
        raw = RAW / f"{s['key']}.mp3"
        if not raw.exists():
            print(s["key"], "kein Rohclip"); continue
        x = load(raw)
        lo, hi = s["len"]
        cands = []
        for a, b in segments(x, lo, hi):
            seg = x[a:b]
            dur = len(seg) / SR
            if dur < lo * 0.8 or dur > hi * 1.35:
                continue
            flat, attack, pp = features(seg)
            rms = float(np.sqrt((seg ** 2).mean()))
            iso = isolation(x, a, b)
            sc = score(s["kind"], dur, lo, hi, flat, attack, pp, rms) + 0.08 * iso
            cands.append((sc, a, b, flat, dur))
        cands.sort(key=lambda c: -c[0])
        picked = []
        for c in cands:  # verschiedene Stellen im Clip (nicht 6x dieselbe Phrase)
            if all(abs(c[1] - p[1]) > SR * 1.5 for p in picked):
                picked.append(c)
            if len(picked) == N_CAND:
                break
        d = CAND / s["key"]
        if d.exists():
            for f in d.iterdir():
                if f.stem.isdigit():  # nur Lyria-Kandidaten; s1/s2 (synth_sfx.py) bleiben
                    f.unlink()
        d.mkdir(parents=True, exist_ok=True)
        info = []
        for n, (sc, a, b, flat, dur) in enumerate(picked, 1):
            seg = finish(x[a:b])
            wavfile.write(d / f"{n}.wav", SR, (seg * 32767).astype(np.int16))
            subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(d / f"{n}.wav"), "-b:a", "128k", str(d / f"{n}.mp3")], check=True)
            info.append({"n": n, "dur": round(dur, 2), "flat": round(flat, 3), "at": round(a / SR, 2)})
        index[s["key"]] = info
        print(f"{s['key']:20s} {len(cands):3d} Ereignisse -> {len(picked)} Kandidaten", [i["dur"] for i in info])
    index_p.write_text(json.dumps(index, indent=1))


# ------------------------------------------------------------------------------------------------ übernehmen
def cmd_pick(pairs):
    """Auswahl-Text der Vorhörseite übernehmen: key=A..D | key=keiner (A-D = Varianten aus synth_sfx.py)."""
    PROD.mkdir(parents=True, exist_ok=True)
    man_p = ROOT / "data/sfx.json"
    man = json.loads(man_p.read_text())
    for p in pairs:
        k, n = p.split("#")[0].strip().split("=")
        n = n.strip()
        if n in ("keiner", "?", ""):
            man["sounds"][k].pop("ready", None)
            (PROD / f"{k}.wav").unlink(missing_ok=True)
            print(k, "-> kein Sample (Synth-Ersatz)")
            continue
        n = n.lower()  # A-D = Synth-Varianten (synth_sfx.py)
        src = CAND / k / f"{n}.wav"
        sr, x = wavfile.read(src)
        x = x.astype(np.float32) / 32768
        x = sg.resample_poly(x, 1, 2)  # 22,05 kHz mono reicht für Effekte, halbiert die Größe
        wavfile.write(PROD / f"{k}.wav", SR // 2, (x * 32767).astype(np.int16))
        man["sounds"][k]["ready"] = True
        print(k, "<-", n)
    man_p.write_text(json.dumps(man, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    cmd, args = sys.argv[1], sys.argv[2:]
    {"gen": cmd_gen, "slice": cmd_slice, "pick": cmd_pick}[cmd](args)
