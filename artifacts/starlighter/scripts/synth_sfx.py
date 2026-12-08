"""2.2-S Sound-Rework: zwei synthetische Kandidaten je Ton (Ergänzung zu den Lyria-Kandidaten, weil Lyria als Musik-Modell
oft Takt-Ausschnitte statt Einzel-Effekte liefert). Stil: warm, dumpf, befriedigend (Moonlighter-nah) statt Pieptöne.

Bausteine (44,1 kHz, numpy): thump (Sinus mit Tonhöhen-Fall = Körper), click (kurzer Anschlag), noise_band (gefiltertes
Rauschen mit Hüllkurve: Wusch, Zischen, Knirschen), modal (unharmonische Metall-Resonanzen: Klang, Ping), servo
(gefilterter Sägezahn mit Tonhöhen-Verlauf: Motoren), chime (weiche Glocken-Teiltöne), crackle (Körnchen: Bersten,
Funken). Danach Tiefpass für Wärme, kleiner Raumhall, Normalisierung auf −1 dBFS.

Aufruf: python3 scripts/synth_sfx.py [key ...] -> assets/staging/sfx/cand/<key>/{a,b,c,d}.wav"""
import json
import zlib
import subprocess
import sys
from pathlib import Path

import numpy as np
import scipy.io.wavfile as wavfile
import scipy.signal as sg

ROOT = Path(__file__).resolve().parents[1]
CAND = ROOT / "assets/staging/sfx/cand"
SR = 44100
rng = np.random.default_rng(7)


def t_(dur):
    return np.arange(int(dur * SR)) / SR


def env(dur, attack=0.002, decay=0.2, curve=1.0):
    t = t_(dur)
    a = np.clip(t / max(attack, 1e-4), 0, 1)
    d = np.exp(-np.maximum(t - attack, 0) / max(decay, 1e-4)) ** curve
    return a * d


def thump(dur, f0, f1, decay, amp=1.0):
    t = t_(dur)
    f = f1 + (f0 - f1) * np.exp(-t / (decay * 0.35))
    ph = 2 * np.pi * np.cumsum(f) / SR
    return amp * np.sin(ph) * env(dur, 0.002, decay)


def click(dur=0.012, amp=0.6, hp=2000):
    n = rng.standard_normal(int(dur * SR))
    hp = hp * 0.35                               # 6. Runde: Anschlag tief und dumpf (Nutzer: „klingt immer noch sehr hoch“)
    b, a = sg.butter(2, [hp / (SR / 2), min(hp * 2.5, 2600) / (SR / 2)], "band")
    return amp * sg.lfilter(b, a, n) * env(dur, 0.0005, dur / 3)


def noise_band(dur, f_lo, f_hi, attack, decay, amp=1.0, sweep=None):
    """Rauschen durch Bandpass; sweep=(f_start, f_end) verschiebt die Mittenfrequenz (Wusch)."""
    n = rng.standard_normal(int(dur * SR))
    if sweep:
        out = np.zeros_like(n)
        seg = int(0.01 * SR)
        fc = np.geomspace(min(sweep[0], 1800), min(sweep[1], 1800), max(1, len(n) // seg + 1))
        zi = None
        for i in range(0, len(n), seg):
            c = fc[i // seg]
            lo, hi = max(40, c * 0.6), min(SR / 2 - 100, c * 1.6)
            b, a = sg.butter(2, [lo / (SR / 2), hi / (SR / 2)], "band")
            if zi is None or len(zi) != max(len(a), len(b)) - 1:
                zi = sg.lfilter_zi(b, a) * 0
            out[i:i + seg], zi = sg.lfilter(b, a, n[i:i + seg], zi=zi)
        n = out
    else:
        f_hi = min(f_hi, 3000); f_lo = min(max(30, f_lo), f_hi * 0.7)
        b, a = sg.butter(2, [f_lo / (SR / 2), f_hi / (SR / 2)], "band")
        n = sg.lfilter(b, a, n)
    n /= np.abs(n).max() + 1e-9
    return amp * n * env(dur, attack, decay)


def resonator(x, f, decay):
    """Zwei-Pol-Resonator: eine Materialschwingung, angeregt von einem kurzen Rauschstoß (statt reinem Sinus)."""
    r = np.exp(-1.0 / (max(decay, 1e-3) * SR))
    w = 2 * np.pi * min(f, SR / 2 - 200) / SR
    return sg.lfilter([1 - r], [1, -2 * r * np.cos(w), r * r], x)


def modal(dur, f0, ratios, decays, amps, amp=1.0, strike=0.003):
    """4. Runde: Anschlag = gefilterter Rauschstoß durch Resonatoren (klingt nach Gegenstand statt nach Piepton);
    Nachklang auf 70 % gekürzt (Referenz-Analyse: Effekte 50–150 ms, keine stehenden Töne)."""
    n = int(dur * SR)
    exc = np.zeros(n)
    k = max(24, int(max(strike, 0.0015) * SR))
    exc[:k] = rng.standard_normal(k) * np.exp(-np.arange(k) / (k / 3))
    out = np.zeros(n)
    for r_, d, a in zip(ratios, decays, amps):
        out += a * resonator(exc, f0 * r_, d * 0.7) / (1.0 + 0.15 * r_)
    return amp * out / (np.abs(out).max() + 1e-9)


def servo(dur, f0, f1, amp=1.0, bright=1800, vib=0.0, attack=0.04, decay=None):
    t = t_(dur)
    f = np.geomspace(f0, f1, len(t)) * (1 + vib * np.sin(2 * np.pi * 9 * t))
    ph = np.cumsum(f) / SR
    saw = 2 * (ph % 1) - 1
    tri = 2 * np.abs(saw) - 1                     # 4. Runde: Dreieck statt Sägezahn (weicher, kein Summer)
    saw = 0.35 * saw + 0.65 * tri
    b, a = sg.butter(2, min(bright, 1300) / (SR / 2), "low")
    s = sg.lfilter(b, a, saw)
    e = env(dur, attack, decay or dur * 0.8)
    return amp * s / (np.abs(s).max() + 1e-9) * e


def chime(dur, f0, amp=1.0, partials=(1, 2.0, 3.01, 4.2), decay=0.35):
    t = t_(dur)
    out = sum((0.4 ** i) * np.sin(2 * np.pi * f0 * p * t) * np.exp(-t / (decay / (1 + i * 0.6))) for i, p in enumerate(partials))
    return amp * out * np.clip(t / 0.004, 0, 1) / len(partials)


def crackle(dur, density, amp=1.0, hp=1500, decay=None):
    n = np.zeros(int(dur * SR))
    k = int(density * dur)
    pos = rng.integers(0, len(n) - 200, size=max(1, k))
    for p in pos:
        g = rng.standard_normal(80) * np.exp(-np.arange(80) / 15) * rng.uniform(0.3, 1)
        n[p:p + 80] += g
    b, a = sg.butter(2, [min(hp, 1400) * 0.4 / (SR / 2), 2600 / (SR / 2)], "band")
    n = sg.lfilter(b, a, n)
    return amp * n / (np.abs(n).max() + 1e-9) * env(dur, 0.002, decay or dur * 0.5)


def at(x, offset, total):
    out = np.zeros(int(total * SR))
    o = int(offset * SR)
    n = min(len(x), len(out) - o)
    out[o:o + n] += x[:n]
    return out


def mix(total, *layers):
    out = np.zeros(int(total * SR))
    for off, x in layers:
        out += at(x, off, total)
    return out


def master(x, lp=5000, room=0.06, target_db=-14.0):
    """4. Runde (Nutzer: „zu laut, billiges Web-Game“): dunkler Tiefpass, Hochpass gegen Rumpeln, sanfte Sättigung,
    Normalisierung auf gleiche *Lautheit* (lautestes 50-ms-Fenster = target_db) statt auf Spitze −1 dBFS.
    Der gemeinsame Hall kommt im Spiel aus der AudioEngine (alle Töne im selben Raum)."""
    b, a = sg.butter(2, lp / (SR / 2), "low")
    x = sg.lfilter(b, a, x)
    b, a = sg.butter(1, 45 / (SR / 2), "high")
    x = sg.lfilter(b, a, x)
    if room > 0:
        ir_t = t_(0.22)
        ir = rng.standard_normal(len(ir_t)) * np.exp(-ir_t / 0.06)
        b2, a2 = sg.butter(2, 2500 / (SR / 2), "low")
        ir = sg.lfilter(b2, a2, ir)
        wet = sg.fftconvolve(x, ir)[: len(x)]
        x = x + room * wet / (np.abs(wet).max() + 1e-9) * np.abs(x).max()
    x = x / (np.abs(x).max() + 1e-9)
    x = np.tanh(1.6 * x) / np.tanh(1.6)          # weiche Sättigung: rundere Anschläge
    w = int(0.05 * SR)
    rms = np.sqrt(np.convolve(x * x, np.ones(w) / w, "same").max() + 1e-12)
    x = x * (10 ** (target_db / 20) / rms)
    peak = np.abs(x).max()
    if peak > 0.7:                                # Spitzen max. −3 dBFS
        x = 0.7 * np.tanh(x / 0.7)
    fade = int(0.01 * SR)
    x[-fade:] *= np.linspace(1, 0, fade)
    return x


# ----------------------------------------------------------------------------------------------- Rezepte (v = 0 | 1)
def r_whoosh(dur, lo, hi, v, body=0.0):
    s = noise_band(dur, 0, 0, dur * 0.35, dur * 0.35, 1.0, sweep=(lo * (1 + 0.3 * v), hi * (1 - 0.15 * v)))
    if body:
        s = s + thump(dur, 160 - 40 * v, 70, dur * 0.4, body)
    return s


def r_impact(dur, f0, f1, v, metal=0.0, mf=420, crunch=0.0, click_amp=0.5, decay=0.12):
    layers = [(0, thump(dur, f0 * (1 - 0.12 * v), f1, decay)), (0, click(0.012, click_amp, 1800 + 800 * v))]
    if metal:
        layers.append((0, modal(dur, mf * (1 + 0.15 * v), (1, 2.76, 5.4, 8.93), (decay * 1.6, decay, decay * 0.5, decay * 0.3), (1, 0.6, 0.35, 0.2), metal)))
    if crunch:
        layers.append((0, crackle(min(dur, 0.25), 300, crunch, 1200)))
    return mix(dur, *layers)


# ---- Klang-Familien (2.2-S3, Nutzer: „Schwerthieb, der abprallt oder trifft, muss sauber zusammenpassen“) -----------
# Jede Familie teilt Bausteine, damit Schwung/Treffer/Abprallen bzw. alle Töne eines Gegners wie EIN Objekt klingen.
# Treffer-Schichten der Gegner (hurt) beginnen 12 ms später als der Waffen-Anschlag (Waffe führt, Material antwortet).
HURT_DELAY = 0.012


def blade_ring(dur, amp, v=0):          # Plasmaklinge: helles „Shing“ (gemeinsam in allen Klingen-Tönen)
    return modal(dur, 720 * (1 + 0.04 * v), (1, 2.32, 3.9), (0.08, 0.05, 0.03), (1, 0.35, 0.15), amp, 0.002)


def blade_edge(amp, v=0):               # Anschlag der Klinge: Klick + kurzer Klingen-Ring
    return mix(0.2, (0, click(0.01, 0.7 * amp, 3000)), (0, blade_ring(0.2, 0.45 * amp, v)))


def great_ring(dur, amp, v=0):          # Gravo-Großschwert: tiefer, dunkler Stahl
    return modal(dur, 180 * (1 - 0.06 * v), (1, 2.76, 5.4), (0.25, 0.14, 0.07), (1, 0.45, 0.2), amp, 0.004)


def armor_clang(dur, amp, v=0):         # Panzer/Schild der Gegner beim Abprallen: hell, lang nachklingend
    return modal(dur, 300 * (1 + 0.05 * v), (1, 2.76, 5.4, 8.93), (0.2, 0.12, 0.06, 0.04), (1, 0.5, 0.25, 0.1), amp, 0.002)


def swell(dur, attack, release):
    t = t_(dur)
    a = np.clip(t / max(attack, 1e-3), 0, 1) ** 2
    r = np.clip((dur - t) / max(release, 1e-3), 0, 1) ** 1.5
    return a * r


def drone(dur, freqs, amp=1.0, attack=0.3, release=0.5, beat=0.6, bright=900):
    """5. Runde (Nutzer: „klingt fröhlich wie Spielhalle/Glücksspielautomat, nicht nach Geheimnis, Gefahr, Abgrund“):
    dunkler, leicht schwebender Klang aus wenigen tiefen Teiltönen (leicht verstimmt -> Schwebung), sanft ein-/ausgeblendet,
    statt heller Glocken-Arpeggien in Dur."""
    t = t_(dur)
    out = np.zeros_like(t)
    for i, f in enumerate(freqs):
        for d in (-beat / 2, beat / 2):
            out += np.sin(2 * np.pi * (f + d) * t + rng.uniform(0, 6.28)) / (1 + 0.4 * i)
        out += 0.25 * np.sin(2 * np.pi * 2 * f * t) / (1 + i)
    b, a = sg.butter(2, bright / (SR / 2), "low")
    out = sg.lfilter(b, a, out)
    return amp * out / (np.abs(out).max() + 1e-9) * swell(dur, attack, release)


def bowl(dur, f, amp=1.0, decay=0.5):
    """Gedämpfte, unharmonische Metallschale (rostiges Stations-Metall statt Glocke): Rauschanschlag + Resonatoren."""
    return modal(dur, f, (1, 2.32, 4.25, 6.63), (decay, decay * 0.55, decay * 0.3, decay * 0.18), (1, 0.45, 0.22, 0.1), amp, 0.004)


def shield_ping(dur, f, amp):           # Energieschild des Kapitäns: glasiges Ping
    return modal(dur, f * 0.45, (1, 2.41, 3.93), (0.12, 0.07, 0.04), (1, 0.35, 0.15), amp, 0.002)  # 5. Runde: Energie-Summen statt Glas-Glocke


def ceramic(dur, amp):                  # Kapitän: hohler Keramik-Klonk
    return modal(dur, 400, (1, 2.1, 3.7), (0.07, 0.04, 0.025), (1, 0.5, 0.3), amp, 0.002)


def shell(dur, amp, v=0):               # Krabbler: dünner Blechpanzer
    return modal(dur, 420 * (1 + 0.05 * v), (1, 1.59, 2.14, 2.65), (0.06, 0.045, 0.03, 0.02), (1, 0.7, 0.5, 0.3), amp, 0.001)


def brass(dur, amp, v=0):               # Spinne: helles Messing
    return modal(dur, 540 * (1 + 0.04 * v), (1, 2.76, 5.4), (0.07, 0.04, 0.025), (1, 0.5, 0.25), amp, 0.001)


def drill(dur, f0, f1, amp, decay=None):  # Spinne: Bohrer-Motor
    return servo(dur, f0, f1, amp, 1100, vib=0.04, attack=0.01, decay=decay)


def steel(dur, amp, v=0):               # Lade-Mech: schwerer Stahl
    return modal(dur, 160 * (1 - 0.05 * v), (1, 2.76, 5.4, 8.93), (0.35, 0.2, 0.1, 0.06), (1, 0.55, 0.3, 0.15), amp, 0.004)


def dome(dur, amp, v=0):              # Schienenläufer: dünne, hohle Blech-Kuppel
    return modal(dur, 360 * (1 + 0.05 * v), (1, 1.72, 2.61, 3.4), (0.07, 0.05, 0.035, 0.02), (1, 0.6, 0.4, 0.2), amp, 0.0015)


def lens(dur, amp, v=0):               # Schienenläufer: Glaslinse (kurzes, gedämpftes Glas-Tick)
    return modal(dur, 780 * (1 + 0.04 * v), (1, 2.45), (0.03, 0.018), (1, 0.4), amp, 0.001)


def hydraulic(dur, amp, attack=0.02, decay=0.12):  # Lade-Mech: Hydraulik-Zischen
    return noise_band(dur, 500, 2200, attack, decay, amp)


def clatter(dur, part, n, amp):         # Einzelteile fallen: mehrere Material-Anschläge, leiser werdend
    return mix(dur, *[(0.04 + i * dur / (n + 1) + rng.uniform(-0.02, 0.02), part(0.15, amp * (0.9 ** i))) for i in range(n)])


def ambience(dur):
    """Raum-Atmo der Station (Schleife): tiefes Brummen der Anlage, Luft im Schacht, ferne Ächzer und Tropfen.
    Referenz-Analyse: in Moonlighter liegt immer ein Klangbett unter den Effekten (Effekte nur ~6 dB darüber)."""
    t = t_(dur)
    hum = 0.25 * np.sin(2 * np.pi * 50 * t) + 0.12 * np.sin(2 * np.pi * 100 * t + 1) + 0.04 * np.sin(2 * np.pi * 150.4 * t)
    hum *= 1 + 0.15 * np.sin(2 * np.pi * 0.11 * t)
    brown = np.cumsum(rng.standard_normal(len(t))); brown -= np.convolve(brown, np.ones(4410) / 4410, "same")
    b, a = sg.butter(2, [70 / (SR / 2), 700 / (SR / 2)], "band")
    air = sg.lfilter(b, a, brown); air /= np.abs(air).max() + 1e-9
    air *= 0.5 * (1 + 0.3 * np.sin(2 * np.pi * 0.07 * t + 2))
    out = hum + air
    for k in range(9):                                   # ferne Metall-Ächzer (tief, weich)
        o = rng.uniform(0.5, dur - 2.0)
        cr = servo(1.4, rng.uniform(70, 110), rng.uniform(55, 90), 0.18, 500, vib=0.03, attack=0.4, decay=0.6)
        out += at(cr, o, dur)
    for k in range(5):                                   # Tropfen / Ticken in der Ferne (tief, gedämpft)
        o = rng.uniform(0.2, dur - 0.5)
        out += at(modal(0.25, rng.uniform(380, 620), (1, 2.4), (0.05, 0.03), (1, 0.3), 0.08), o, dur)
    # 5. Runde (Nutzer: „Geheimnisse, Gefahr, Abgrund“): Abgrund-Drone (tief, schwebend), Wind aus der Tiefe, ferne Schläge
    out += 0.55 * drone(dur, (41.2, 61.7), 1.0, 3.0, 3.0, beat=0.25, bright=180)
    wind = rng.standard_normal(len(t))
    wind = noise_band(dur, 140, 420, 2.0, dur, 1.0) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.045 * t + 1.3)) ** 2
    out += 0.35 * wind
    for k in range(3):
        o = rng.uniform(1.0, dur - 3.0)
        out += at(mix(2.5, (0, thump(2.5, 48, 30, 0.6, 0.5)), (0.02, noise_band(2.0, 40, 160, 0.05, 0.8, 0.35))), o, dur)
    out += 0.12 * drone(dur, (277.2, 293.7), 1.0, 4.0, 4.0, beat=0.8, bright=600) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.03 * t))
    x = fade_loop(out, 1.5)
    return x


def fade_loop(x, xf):
    """Nahtlose Schleife: Ende in den Anfang überblenden."""
    n = int(xf * SR)
    head, tail = x[:n], x[-n:]
    w = np.linspace(0, 1, n)
    y = x[:-n].copy()
    y[:n] = head * w + tail * (1 - w)
    return y


RECIPES = {
    # Spieler · Plasmaklinge: Schwung (Wusch + Hauch Klingen-Ring) -> Treffer (Klingen-Anschlag + dumpfer Körper)
    #                                                              -> Abprallen (gleicher Anschlag + Panzer-Klang, kein Körper)
    "blade_swing": lambda v: mix(0.28, (0, r_whoosh(0.24, 200, 900, v, body=0.35)), (0.03, noise_band(0.12, 250, 700, 0.03, 0.05, 0.25))),
    "blade_finisher": lambda v: mix(0.45, (0, r_whoosh(0.38, 160, 800, v, body=0.6)), (0.02, thump(0.3, 110, 50, 0.1, 0.45)), (0.12, blade_ring(0.25, 0.12, v))),
    "blade_hit": lambda v: mix(0.3, (0, thump(0.24, 125 - 10 * v, 50, 0.065, 1.0)), (0, click(0.012, 0.55, 1500)), (0.003, noise_band(0.08, 400, 1600, 0.002, 0.025, 0.45)), (0.004, blade_ring(0.12, 0.12, v))),
    "hit_blocked": lambda v: mix(0.45, (0, click(0.012, 0.6, 1600)), (0, armor_clang(0.35, 0.75, v)), (0, thump(0.12, 180, 110, 0.03, 0.4)), (0.006, noise_band(0.06, 500, 1800, 0.002, 0.02, 0.25))),
    # Spieler · Großschwert: gleiche Logik, tiefer und schwerer
    "greatsword_windup": lambda v: mix(0.6, (0, servo(0.6, 50, 95 + 20 * v, 0.7, 500, attack=0.25, decay=0.4)), (0.1, noise_band(0.5, 120, 500, 0.3, 0.2, 0.35))),
    "greatsword_swing": lambda v: mix(0.55, (0, r_whoosh(0.5, 110, 600, v, body=0.8)), (0.05, noise_band(0.4, 80, 300, 0.1, 0.2, 0.4))),
    "greatsword_hit": lambda v: mix(0.7, (0, thump(0.6, 90 - 8 * v, 30, 0.18, 1.0)), (0, click(0.016, 0.6, 1200)), (0, great_ring(0.5, 0.3, v)), (0.004, crackle(0.25, 280, 0.45, 900)), (0.01, noise_band(0.5, 50, 250, 0.01, 0.25, 0.5))),
    # Spieler · Schild (Energie, glasig): gemeinsames Ping 1400 Hz
    "shield_up": lambda v: mix(0.3, (0, servo(0.3, 90, 200 + 30 * v, 0.5, 900, attack=0.04, decay=0.15)), (0.02, noise_band(0.25, 200, 900, 0.05, 0.1, 0.3))),
    "block": lambda v: mix(0.4, (0, thump(0.3, 150, 70, 0.08, 0.9)), (0, click(0.01, 0.5, 1400)), (0.004, shield_ping(0.25, 700, 0.35))),
    "parry_perfect": lambda v: mix(0.8, (0, click(0.012, 0.7, 1600)), (0, thump(0.35, 120, 45, 0.1, 0.9)), (0, blade_ring(0.45, 0.35, v)), (0, shield_ping(0.4, 900, 0.4)), (0.03, noise_band(0.5, 150, 900, 0.004, 0.18, 0.4, sweep=(900, 150)))),
    "shield_break": lambda v: mix(0.6, (0, crackle(0.5, 500, 0.7, 1200)), (0, thump(0.35, 150, 45, 0.12, 0.8)), (0.05, servo(0.5, 500, 70, 0.3, 900, attack=0.005, decay=0.25))),
    # Spieler · Körper (Keramik)
    "player_hit": lambda v: mix(0.4, (0, thump(0.3, 170, 70, 0.07, 1.0)), (0, ceramic(0.22, 0.5)), (0.02, servo(0.2, 110, 60, 0.2, 800, vib=0.05, attack=0.005, decay=0.1))),
    # 4. Runde: Ausweichrolle statt Wusch = Körper rollt über das Deck (Rascheln, zwei gedämpfte Keramik-Kontakte, Landung)
    "dash": lambda v: mix(0.42, (0, noise_band(0.3, 220, 1400, 0.05, 0.09, 0.55)), (0.02, thump(0.1, 150, 90, 0.025, 0.45)),
                          (0.04, ceramic(0.06, 0.12)), (0.13, thump(0.12, 120, 70, 0.03, 0.6)), (0.15, noise_band(0.18, 260, 1200, 0.01, 0.05, 0.35)),
                          (0.27, thump(0.12, 110, 60, 0.035, 0.75)), (0.27, click(0.01, 0.25, 900)), (0.28, noise_band(0.12, 300, 1600, 0.004, 0.04, 0.3))),
    # 4. Runde: Schritte des Kapitäns (Keramikfuß auf Metall-Deckplatte): weicher Tritt, Hauch Platten-Resonanz, Körnchen
    "step": lambda v: mix(0.16, (0, thump(0.12, 150 + 12 * v, 80, 0.022, 0.9)), (0, click(0.008, 0.3, 900 + 150 * v)),
                          (0.002, modal(0.12, 300 * (1 + 0.07 * v), (1, 2.3), (0.04, 0.025), (1, 0.4), 0.22)),
                          (0.004, noise_band(0.06, 400, 1800, 0.002, 0.018, 0.22))),
    "amb_station": lambda v: ambience(20.0),
    "stim": lambda v: mix(1.0, (0, noise_band(0.35, 300, 1300, 0.01, 0.12, 0.45)), (0.12, thump(0.2, 75, 40, 0.06, 0.7)), (0.42, thump(0.2, 75, 40, 0.06, 0.5)), (0.15, drone(0.8, (73.4, 110), 0.5, 0.15, 0.5))),
    "weapon_swap": lambda v: mix(0.32, (0, click(0.012, 0.6, 1100)), (0.06, noise_band(0.12, 200, 900, 0.02, 0.05, 0.3)), (0.15, click(0.014, 0.7, 900 + 200 * v)), (0.15, thump(0.1, 160, 90, 0.025, 0.4))),
    "pit_fall": lambda v: mix(1.2, (0, r_whoosh(1.1, 700, 90, v)), (0, servo(1.1, 260, 50, 0.25, 500, attack=0.05, decay=0.6))),
    # Krabbler · Blechpanzer
    "crawler_telegraph": lambda v: mix(0.45, *[(i * 0.05, mix(0.06, (0, click(0.008, 0.45, 1200)), (0, shell(0.05, 0.3, v)))) for i in range(5)], (0.08, servo(0.37, 110, 260, 0.35, 900, vib=0.04, attack=0.05, decay=0.3))),
    "crawler_attack": lambda v: mix(0.3, (0, r_whoosh(0.22, 250, 1000, v, body=0.3)), *[(i * 0.035, click(0.008, 0.35, 1300)) for i in range(4)]),
    "crawler_hurt": lambda v: mix(0.22, (HURT_DELAY, shell(0.15, 0.8, v)), (HURT_DELAY, thump(0.14, 260, 120, 0.04, 0.6))),
    "crawler_death": lambda v: mix(0.8, (0, thump(0.35, 200, 55, 0.09, 0.9)), (0, shell(0.2, 0.6, v)), (0.03, clatter(0.6, lambda d, a: shell(d, a, v), 5, 0.45)), (0.05, servo(0.5, 300, 50, 0.25, 900, attack=0.005, decay=0.3))),
    # Spinne · Messing + Bohrer
    "spider_skitter": lambda v: mix(0.35, *[(i * (0.035 + 0.008 * v) + rng.uniform(0, 0.01), mix(0.05, (0, click(0.008, rng.uniform(0.3, 0.55), 1000)), (0, brass(0.04, 0.12, v)))) for i in range(8)]),
    "spider_telegraph": lambda v: mix(0.75, (0, drill(0.75, 110, 420 + 60 * v, 0.6, 0.6)), (0, noise_band(0.75, 300, 1200, 0.3, 0.5, 0.15))),
    "spider_lunge": lambda v: mix(0.45, (0, drill(0.45, 440, 300, 0.45, 0.3)), (0, r_whoosh(0.4, 250, 1000, v, body=0.3))),
    "spider_stuck": lambda v: mix(0.6, (0, thump(0.3, 150, 60, 0.08, 0.9)), (0, brass(0.3, 0.6, v)), (0, crackle(0.25, 300, 0.5, 900)), (0.03, drill(0.5, 420, 90, 0.35, 0.25))),
    "spider_hurt": lambda v: mix(0.25, (HURT_DELAY, brass(0.18, 0.8, v)), (HURT_DELAY, thump(0.14, 220, 100, 0.04, 0.5)), (HURT_DELAY + 0.01, crackle(0.1, 300, 0.25, 1000))),
    "spider_death": lambda v: mix(0.9, (0, thump(0.35, 180, 50, 0.09, 0.9)), (0, brass(0.25, 0.6, v)), (0.03, clatter(0.7, lambda d, a: brass(d, a, v), 6, 0.4)), (0.04, drill(0.8, 420, 50, 0.35, 0.4))),
    # Lade-Mech · schwerer Stahl + Hydraulik
    "mech_step": lambda v: mix(0.5, (0, thump(0.45, 70 - 6 * v, 30, 0.16, 1.0)), (0, click(0.015, 0.3, 700)), (0, steel(0.3, 0.12, v)), (0.05, hydraulic(0.25, 0.14, 0.02, 0.09))),
    "mech_windup": lambda v: mix(1.0, (0, servo(1.0, 40, 85 + 15 * v, 0.8, 400, vib=0.02, attack=0.4, decay=0.7)), (0.2, steel(0.6, 0.2, v)), (0.55, hydraulic(0.45, 0.3, 0.15, 0.15))),
    "mech_charge": lambda v: mix(0.6, (0, hydraulic(0.3, 0.6, 0.005, 0.12)), (0, r_whoosh(0.55, 90, 500, v, body=0.9))),
    "mech_slam": lambda v: mix(0.9, (0, thump(0.9, 65 - 6 * v, 25, 0.28, 1.0)), (0, click(0.016, 0.5, 900)), (0, steel(0.7, 0.45, v)), (0, crackle(0.25, 300, 0.35, 900)), (0.02, noise_band(0.7, 40, 220, 0.01, 0.35, 0.55))),
    "mech_hurt": lambda v: mix(0.4, (HURT_DELAY, steel(0.35, 0.8, v)), (HURT_DELAY, thump(0.28, 120, 45, 0.09, 0.6)), (HURT_DELAY + 0.01, crackle(0.15, 300, 0.25, 1000))),
    "mech_death": lambda v: mix(1.4, (0, servo(1.0, 220, 40, 0.6, 900, attack=0.01, decay=0.7)), (0, hydraulic(0.6, 0.4, 0.01, 0.3)), (0.35, mix(0.9, (0, thump(0.9, 90, 30, 0.3, 1.0)), (0, steel(0.9, 0.5, v)))), (0.7, clatter(0.7, lambda d, a: steel(d, a, v), 4, 0.4))),
    # Schienenläufer · Elektro-Servo
    "rail_hurt": lambda v: mix(0.3, (HURT_DELAY, dome(0.2, 0.8, v)), (HURT_DELAY + 0.004, lens(0.08, 0.25, v)), (HURT_DELAY, thump(0.14, 220, 100, 0.04, 0.55)), (0.03, servo(0.2, 260, 150, 0.18, 800, attack=0.005, decay=0.1))),
    "rail_death": lambda v: mix(1.0, (0, servo(0.7, 480, 60, 0.45, 1500, attack=0.005, decay=0.45)), (0.05, lens(0.1, 0.6, v)), (0.06, crackle(0.25, 400, 0.45, 1500)), (0.1, thump(0.3, 220, 70, 0.08, 0.7)), (0.12, clatter(0.6, lambda d, a: dome(d, a, v), 4, 0.4))),
    "rail_move": lambda v: mix(0.45, (0, servo(0.45, 130 + 20 * v, 150, 0.4, 700, vib=0.01, attack=0.05, decay=0.3)), *[(i * 0.07, click(0.006, 0.2, 900)) for i in range(6)]),
    "rail_telegraph": lambda v: mix(0.75, (0, servo(0.7, 160, 520 + 60 * v, 0.55, 1400, vib=0.03, attack=0.25, decay=0.6)), (0.1, noise_band(0.6, 400, 1800, 0.35, 0.2, 0.25)), (0.45, crackle(0.3, 260, 0.25, 1500))),
    "projectile": lambda v: mix(0.32, (0, servo(0.28, 520 + 60 * v, 140, 0.6, 1300, attack=0.003, decay=0.12)), (0, thump(0.12, 220, 110, 0.03, 0.5)), (0, noise_band(0.1, 300, 1200, 0.002, 0.04, 0.3))),
    # Welt
    "door_enter": lambda v: mix(0.5, (0, noise_band(0.45, 150, 900, 0.05, 0.15, 0.6)), (0.02, thump(0.2, 110, 60, 0.06, 0.3))),
    "door_lock": lambda v: mix(0.6, (0, thump(0.55, 85, 32, 0.16, 1.0)), (0, great_ring(0.45, 0.3, v)), (0.12, click(0.016, 0.7, 1000)), (0.16, modal(0.2, 420, (1, 2.7), (0.05, 0.03), (1, 0.4), 0.3))),
    "door_unlock": lambda v: mix(0.8, (0, click(0.016, 0.7, 1000)), (0.04, modal(0.2, 420, (1, 2.7), (0.05, 0.03), (1, 0.4), 0.3)), (0.12, noise_band(0.6, 200, 1000, 0.05, 0.2, 0.4))),
    # 5. Runde: Truhe = schwerer Riegel, knarrender Deckel, dumpfes Aufliegen, darunter ein leiser, dunkler Ton (Moll-Terz) statt Dur-Arpeggio
    "chest_open": lambda v: mix(1.3, (0, click(0.015, 0.6, 1200)), (0.02, bowl(0.3, 330, 0.35)), (0.1, servo(0.45, 95, 150, 0.4, 700, vib=0.12, attack=0.06, decay=0.25)), (0.5, thump(0.35, 110, 45, 0.12, 0.8)), (0.5, great_ring(0.5, 0.25, v)), (0.55, drone(0.75, (110, 130.8 + 2 * v), 0.4, 0.2, 0.45))),
    "crate_break": lambda v: mix(0.6, (0, thump(0.32, 140, 55, 0.08, 0.8)), (0, crackle(0.45, 450, 0.8, 700 + 200 * v)), (0.03, noise_band(0.3, 150, 1200, 0.005, 0.08, 0.4))),
    "relic_pickup": lambda v: mix(0.6, (0, click(0.01, 0.4, 1000)), (0, bowl(0.5, 330 + 15 * v, 0.55, 0.3)), (0.02, drone(0.55, (110, 130.8), 0.35, 0.03, 0.45))),
    "disintegrate": lambda v: mix(0.9, (0, crackle(0.85, 260, 0.5, 800, decay=0.4)), (0, noise_band(0.85, 200, 1200, 0.05, 0.35, 0.5))),
    "secret_drop": lambda v: mix(1.0, (0, noise_band(0.7, 60, 400, 0.2, 0.3, 0.7)), (0.6, thump(0.4, 90, 35, 0.15, 1.0)), (0.6, click(0.015, 0.4, 1200))),
    # Geheimnis: tiefes Grollen + schwebender, dissonanter Klang (kleine Sekunde/Tritonus) – unheimlich statt Fanfare
    "secret_shimmer": lambda v: mix(1.8, (0, drone(1.8, (41.2, 61.7), 0.8, 0.5, 0.8, beat=0.4, bright=250)), (0.15, drone(1.6, (110, 116.5, 155.6), 0.45, 0.6, 0.8, beat=0.8, bright=700)), (0.2, noise_band(1.4, 150, 700, 0.6, 0.5, 0.18))),
    "heal_spring": lambda v: mix(1.4, (0, noise_band(0.9, 150, 800, 0.3, 0.4, 0.35)), (0.1, drone(1.3, (73.4, 110), 0.6, 0.4, 0.7, bright=500)), (0.35, bowl(0.8, 196, 0.2, 0.5))),
    "ui_toggle": lambda v: mix(0.12, (0, click(0.01, 0.7, 900 + 150 * v)), (0.025, click(0.008, 0.4, 700)), (0, thump(0.06, 200, 120, 0.015, 0.35))),
    "ui_hover": lambda v: mix(0.07, (0, click(0.008, 0.45, 800 + 100 * v)), (0, thump(0.05, 220, 150, 0.012, 0.25))),
}
WARM = {"impact": 2800, "whoosh": 2600, "tonal": 3000, "mech": 2400, "foley": 2200, "amb": 1800}


# Charakter-Varianten (Nutzer: „Lyria klingt nach Musik“ -> nur noch Synthese, dafür 4 klar verschiedene Varianten):
# A warm (Grundrezept), B weicher/dumpfer, C tiefer + schwerer (langsamer abgespielt), D heller + knackiger (schneller).
VARIANTS = {"a": dict(v=0, rate=1.0, lp=1.0, room=0.10), "b": dict(v=1, rate=1.0, lp=0.7, room=0.14),
            "c": dict(v=0, rate=0.8, lp=0.8, room=0.16), "d": dict(v=1, rate=1.22, lp=1.3, room=0.06)}


def resample(x, rate):
    if abs(rate - 1) < 1e-3:
        return x
    n = int(len(x) / rate)
    return np.interp(np.arange(n) * rate, np.arange(len(x)), x)


# Mehrere Dateien je Ton (zufällig abgewechselt): <key>_0..n-1.wav – Schritte dürfen nie gleich klingen.
FILES = {"step": 6}
PROD = ROOT / "assets/prod/audio"
PROD_SR = 22050


def render(k, kind, v, rate, lp_mul=1.0, room=0.06):
    x = resample(RECIPES[k](v).astype(np.float64), rate)
    return master(x, lp=min(16000, WARM[kind] * lp_mul), room=0 if kind == "amb" else room)


def main(keys):
    prod = "--prod" in keys
    keys = [k for k in keys if not k.startswith("--")]
    cat = {s["key"]: s for s in json.loads((ROOT / "scripts/sfx_catalog.json").read_text())["sounds"]}
    for k in keys or list(cat):
        if k not in RECIPES:
            print("kein Rezept", k); continue
        kind = cat[k]["kind"]
        if prod:   # 4. Runde: direkt ins Spiel (eine Fassung je Ton; Variante = v/Tempo je Datei)
            n = FILES.get(k, 0)
            for i in range(max(1, n)):
                rng.bit_generator.state = np.random.default_rng(zlib.crc32(f"{k}:prod:{i}".encode())).bit_generator.state
                x = render(k, kind, i % 2, 1.0 + 0.05 * (i - n / 2) / max(1, n) if n else 1.0)
                y = sg.resample_poly(x, 1, 2)
                wavfile.write(PROD / (f"{k}_{i}.wav" if n else f"{k}.wav"), PROD_SR, (np.clip(y, -1, 1) * 32767).astype(np.int16))
            print(k, "prod", max(1, n)); continue
        d = CAND / k
        d.mkdir(parents=True, exist_ok=True)
        for name, p in VARIANTS.items():
            rng.bit_generator.state = np.random.default_rng(zlib.crc32(f"{k}:{name}".encode())).bit_generator.state
            x = render(k, kind, p["v"], p["rate"], p["lp"], p["room"])
            wavfile.write(d / f"{name}.wav", SR, (x * 32767).astype(np.int16))
        print(k, "ok")


if __name__ == "__main__":
    main(sys.argv[1:])
