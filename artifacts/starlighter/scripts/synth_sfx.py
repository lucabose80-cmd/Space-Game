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
    b, a = sg.butter(2, hp / (SR / 2), "high")
    return amp * sg.lfilter(b, a, n) * env(dur, 0.0005, dur / 3)


def noise_band(dur, f_lo, f_hi, attack, decay, amp=1.0, sweep=None):
    """Rauschen durch Bandpass; sweep=(f_start, f_end) verschiebt die Mittenfrequenz (Wusch)."""
    n = rng.standard_normal(int(dur * SR))
    if sweep:
        out = np.zeros_like(n)
        seg = int(0.01 * SR)
        fc = np.geomspace(sweep[0], sweep[1], max(1, len(n) // seg + 1))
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
        b, a = sg.butter(2, [max(30, f_lo) / (SR / 2), min(f_hi, SR / 2 - 100) / (SR / 2)], "band")
        n = sg.lfilter(b, a, n)
    n /= np.abs(n).max() + 1e-9
    return amp * n * env(dur, attack, decay)


def modal(dur, f0, ratios, decays, amps, amp=1.0, strike=0.003):
    t = t_(dur)
    out = np.zeros_like(t)
    for r, d, a in zip(ratios, decays, amps):
        out += a * np.sin(2 * np.pi * f0 * r * t + rng.uniform(0, 6.28)) * np.exp(-t / d)
    out *= np.clip(t / strike, 0, 1)
    return amp * out / (np.abs(out).max() + 1e-9)


def servo(dur, f0, f1, amp=1.0, bright=1800, vib=0.0, attack=0.04, decay=None):
    t = t_(dur)
    f = np.geomspace(f0, f1, len(t)) * (1 + vib * np.sin(2 * np.pi * 9 * t))
    ph = np.cumsum(f) / SR
    saw = 2 * (ph % 1) - 1
    b, a = sg.butter(2, bright / (SR / 2), "low")
    s = sg.lfilter(b, a, saw)
    e = env(dur, attack, decay or dur * 0.8)
    return amp * s / (np.abs(s).max() + 1e-9) * e


def chime(dur, f0, amp=1.0, partials=(1, 2.0, 3.01, 4.2), decay=0.35):
    t = t_(dur)
    out = sum((0.6 ** i) * np.sin(2 * np.pi * f0 * p * t) * np.exp(-t / (decay / (1 + i * 0.6))) for i, p in enumerate(partials))
    return amp * out * np.clip(t / 0.004, 0, 1) / len(partials)


def crackle(dur, density, amp=1.0, hp=1500, decay=None):
    n = np.zeros(int(dur * SR))
    k = int(density * dur)
    pos = rng.integers(0, len(n) - 200, size=max(1, k))
    for p in pos:
        g = rng.standard_normal(80) * np.exp(-np.arange(80) / 15) * rng.uniform(0.3, 1)
        n[p:p + 80] += g
    b, a = sg.butter(2, hp / (SR / 2), "high")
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


def master(x, lp=9000, room=0.12):
    b, a = sg.butter(2, lp / (SR / 2), "low")
    x = sg.lfilter(b, a, x)
    if room > 0:
        ir_t = t_(0.22)
        ir = rng.standard_normal(len(ir_t)) * np.exp(-ir_t / 0.06)
        b2, a2 = sg.butter(2, 3500 / (SR / 2), "low")
        ir = sg.lfilter(b2, a2, ir)
        wet = sg.fftconvolve(x, ir)[: len(x)]
        x = x + room * wet / (np.abs(wet).max() + 1e-9) * np.abs(x).max()
    fade = int(0.01 * SR)
    x[-fade:] *= np.linspace(1, 0, fade)
    return x / (np.abs(x).max() + 1e-9) * 0.89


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
    return modal(dur, 2250 * (1 + 0.04 * v), (1, 2.32, 3.9), (0.12, 0.07, 0.04), (1, 0.5, 0.25), amp, 0.002)


def blade_edge(amp, v=0):               # Anschlag der Klinge: Klick + kurzer Klingen-Ring
    return mix(0.2, (0, click(0.01, 0.7 * amp, 3000)), (0, blade_ring(0.2, 0.45 * amp, v)))


def great_ring(dur, amp, v=0):          # Gravo-Großschwert: tiefer, dunkler Stahl
    return modal(dur, 300 * (1 - 0.06 * v), (1, 2.76, 5.4), (0.25, 0.14, 0.07), (1, 0.45, 0.2), amp, 0.004)


def armor_clang(dur, amp, v=0):         # Panzer/Schild der Gegner beim Abprallen: hell, lang nachklingend
    return modal(dur, 520 * (1 + 0.05 * v), (1, 2.76, 5.4, 8.93), (0.3, 0.18, 0.09, 0.05), (1, 0.6, 0.35, 0.2), amp, 0.002)


def shield_ping(dur, f, amp):           # Energieschild des Kapitäns: glasiges Ping
    return chime(dur, f, amp, partials=(1, 2.0, 2.98), decay=0.18)


def ceramic(dur, amp):                  # Kapitän: hohler Keramik-Klonk
    return modal(dur, 680, (1, 2.1, 3.7), (0.07, 0.04, 0.025), (1, 0.5, 0.3), amp, 0.002)


def shell(dur, amp, v=0):               # Krabbler: dünner Blechpanzer
    return modal(dur, 1100 * (1 + 0.05 * v), (1, 1.59, 2.14, 2.65), (0.06, 0.045, 0.03, 0.02), (1, 0.7, 0.5, 0.3), amp, 0.001)


def brass(dur, amp, v=0):               # Spinne: helles Messing
    return modal(dur, 1500 * (1 + 0.04 * v), (1, 2.76, 5.4), (0.09, 0.05, 0.03), (1, 0.5, 0.25), amp, 0.001)


def drill(dur, f0, f1, amp, decay=None):  # Spinne: Bohrer-Motor
    return servo(dur, f0, f1, amp, 4200, vib=0.04, attack=0.01, decay=decay)


def steel(dur, amp, v=0):               # Lade-Mech: schwerer Stahl
    return modal(dur, 260 * (1 - 0.05 * v), (1, 2.76, 5.4, 8.93), (0.35, 0.2, 0.1, 0.06), (1, 0.55, 0.3, 0.15), amp, 0.004)


def hydraulic(dur, amp, attack=0.02, decay=0.12):  # Lade-Mech: Hydraulik-Zischen
    return noise_band(dur, 1500, 6000, attack, decay, amp)


def clatter(dur, part, n, amp):         # Einzelteile fallen: mehrere Material-Anschläge, leiser werdend
    return mix(dur, *[(0.04 + i * dur / (n + 1) + rng.uniform(-0.02, 0.02), part(0.15, amp * (0.9 ** i))) for i in range(n)])


RECIPES = {
    # Spieler · Plasmaklinge: Schwung (Wusch + Hauch Klingen-Ring) -> Treffer (Klingen-Anschlag + dumpfer Körper)
    #                                                              -> Abprallen (gleicher Anschlag + Panzer-Klang, kein Körper)
    "blade_swing": lambda v: mix(0.3, (0, r_whoosh(0.26, 700, 3200, v)), (0.08, blade_ring(0.2, 0.12, v))),
    "blade_finisher": lambda v: mix(0.5, (0, r_whoosh(0.42, 450, 2600, v, body=0.3)), (0.1, blade_ring(0.35, 0.3, v)), (0.28, crackle(0.16, 380, 0.3, 3000))),
    "blade_hit": lambda v: mix(0.32, (0, blade_edge(1.0, v)), (0, thump(0.28, 170 - 15 * v, 60, 0.08, 0.95)), (0.01, noise_band(0.14, 3500, 8000, 0.002, 0.04, 0.25))),
    "hit_blocked": lambda v: mix(0.55, (0, blade_edge(1.0, v)), (0, armor_clang(0.55, 0.85, v)), (0, thump(0.12, 240, 140, 0.03, 0.25))),
    # Spieler · Großschwert: gleiche Logik, tiefer und schwerer
    "greatsword_windup": lambda v: mix(0.6, (0, servo(0.6, 70, 140 + 30 * v, 0.7, 700, attack=0.25, decay=0.4)), (0.15, great_ring(0.4, 0.15, v))),
    "greatsword_swing": lambda v: mix(0.55, (0, r_whoosh(0.5, 220, 1300, v, body=0.5)), (0.15, great_ring(0.35, 0.12, v))),
    "greatsword_hit": lambda v: mix(0.6, (0, thump(0.55, 120 - 10 * v, 38, 0.17, 1.0)), (0, click(0.014, 0.6, 2000)), (0, great_ring(0.5, 0.35, v)), (0.005, crackle(0.22, 300, 0.45, 1200))),
    # Spieler · Schild (Energie, glasig): gemeinsames Ping 1400 Hz
    "shield_up": lambda v: mix(0.3, (0, servo(0.3, 180, 420 + 80 * v, 0.45, 2500, attack=0.03, decay=0.15)), (0.03, shield_ping(0.25, 1400, 0.3))),
    "block": lambda v: mix(0.4, (0, thump(0.3, 200, 90, 0.08, 0.8)), (0, click(0.01, 0.5, 2200)), (0.004, shield_ping(0.35, 1400, 0.45))),
    "parry_perfect": lambda v: mix(0.7, (0, click(0.01, 0.7, 3000)), (0, shield_ping(0.6, 2800, 0.7)), (0, blade_ring(0.6, 0.5, v)), (0.05, shield_ping(0.45, 1400, 0.3))),
    "shield_break": lambda v: mix(0.6, (0, crackle(0.5, 600, 0.8, 2500)), (0, thump(0.3, 220, 60, 0.1, 0.6)), (0, shield_ping(0.2, 1400, 0.4)), (0.05, servo(0.5, 1400, 120, 0.25, 3000, attack=0.005, decay=0.25))),
    # Spieler · Körper (Keramik)
    "player_hit": lambda v: mix(0.4, (0, thump(0.3, 260, 110, 0.07, 0.8)), (0, ceramic(0.25, 0.6)), (0.02, servo(0.2, 160, 90, 0.22, 2500, vib=0.05, attack=0.005, decay=0.1))),
    "dash": lambda v: mix(0.3, (0, r_whoosh(0.28, 500, 2000, v)), (0.02, noise_band(0.1, 1500, 5000, 0.004, 0.04, 0.3))),
    "stim": lambda v: mix(0.9, (0, noise_band(0.3, 2500, 9000, 0.01, 0.12, 0.6)), (0.22, chime(0.6, 660 + 60 * v, 0.6, decay=0.3)), (0.32, chime(0.5, 990 + 90 * v, 0.45, decay=0.25))),
    "weapon_swap": lambda v: mix(0.32, (0, click(0.012, 0.8, 2500)), (0.06, noise_band(0.12, 1500, 5000, 0.02, 0.05, 0.35)), (0.15, click(0.012, 0.6, 1800 + 600 * v)), (0.16, blade_ring(0.15, 0.15, v))),
    "pit_fall": lambda v: mix(1.1, (0, r_whoosh(1.0, 1400, 180, v)), (0, servo(1.0, 520, 90, 0.25, 1200, attack=0.05, decay=0.6))),
    # Krabbler · Blechpanzer
    "crawler_telegraph": lambda v: mix(0.45, *[(i * 0.045, mix(0.06, (0, click(0.008, 0.5, 2500)), (0, shell(0.05, 0.25, v)))) for i in range(5)], (0.1, servo(0.35, 300, 900, 0.28, 3000, attack=0.05, decay=0.3))),
    "crawler_attack": lambda v: mix(0.3, (0, r_whoosh(0.22, 800, 2600, v)), *[(i * 0.03, click(0.008, 0.4, 3000)) for i in range(4)]),
    "crawler_hurt": lambda v: mix(0.2, (HURT_DELAY, shell(0.15, 0.9, v)), (HURT_DELAY, thump(0.12, 420, 220, 0.04, 0.4))),
    "crawler_death": lambda v: mix(0.8, (0, thump(0.3, 300, 80, 0.08, 0.8)), (0, shell(0.2, 0.7, v)), (0.03, clatter(0.6, lambda d, a: shell(d, a, v), 5, 0.5)), (0.05, servo(0.5, 600, 80, 0.25, 2500, attack=0.005, decay=0.3))),
    # Spinne · Messing + Bohrer
    "spider_skitter": lambda v: mix(0.35, *[(i * (0.035 + 0.008 * v) + rng.uniform(0, 0.01), mix(0.05, (0, click(0.008, rng.uniform(0.3, 0.6), 2200)), (0, brass(0.04, 0.15, v)))) for i in range(8)]),
    "spider_telegraph": lambda v: mix(0.75, (0, drill(0.75, 220, 1100 + 150 * v, 0.6, 0.6)), (0, noise_band(0.75, 2500, 7000, 0.3, 0.5, 0.18))),
    "spider_lunge": lambda v: mix(0.45, (0, drill(0.45, 1150, 900, 0.5, 0.3)), (0, r_whoosh(0.4, 900, 2400, v))),
    "spider_stuck": lambda v: mix(0.6, (0, thump(0.3, 200, 80, 0.08, 0.8)), (0, brass(0.3, 0.7, v)), (0, crackle(0.25, 300, 0.6, 1200)), (0.03, drill(0.5, 1100, 200, 0.35, 0.25))),
    "spider_hurt": lambda v: mix(0.25, (HURT_DELAY, brass(0.18, 0.9, v)), (HURT_DELAY + 0.01, crackle(0.1, 300, 0.3, 3000))),
    "spider_death": lambda v: mix(0.9, (0, thump(0.3, 280, 70, 0.08, 0.8)), (0, brass(0.25, 0.7, v)), (0.03, clatter(0.7, lambda d, a: brass(d, a, v), 6, 0.45)), (0.04, drill(0.8, 1100, 90, 0.35, 0.4))),
    # Lade-Mech · schwerer Stahl + Hydraulik
    "mech_step": lambda v: mix(0.45, (0, thump(0.4, 95 - 10 * v, 38, 0.14, 1.0)), (0, click(0.015, 0.3, 1200)), (0, steel(0.3, 0.12, v)), (0.05, hydraulic(0.25, 0.16, 0.02, 0.09))),
    "mech_windup": lambda v: mix(1.0, (0, servo(1.0, 55, 120 + 20 * v, 0.8, 600, vib=0.02, attack=0.4, decay=0.7)), (0.2, steel(0.6, 0.2, v)), (0.55, hydraulic(0.45, 0.3, 0.15, 0.15))),
    "mech_charge": lambda v: mix(0.6, (0, hydraulic(0.3, 0.75, 0.005, 0.12)), (0, r_whoosh(0.55, 180, 900, v, body=0.6))),
    "mech_slam": lambda v: mix(0.8, (0, thump(0.8, 85 - 8 * v, 30, 0.25, 1.0)), (0, click(0.015, 0.5, 1500)), (0, steel(0.7, 0.5, v)), (0, crackle(0.22, 300, 0.35, 1200)), (0.02, noise_band(0.6, 60, 300, 0.01, 0.3, 0.5))),
    "mech_hurt": lambda v: mix(0.4, (HURT_DELAY, steel(0.35, 0.8, v)), (HURT_DELAY, thump(0.25, 160, 60, 0.08, 0.5)), (HURT_DELAY + 0.01, crackle(0.15, 400, 0.3, 3000))),
    "mech_death": lambda v: mix(1.4, (0, servo(1.0, 220, 40, 0.6, 900, attack=0.01, decay=0.7)), (0, hydraulic(0.6, 0.4, 0.01, 0.3)), (0.35, mix(0.9, (0, thump(0.9, 90, 30, 0.3, 1.0)), (0, steel(0.9, 0.5, v)))), (0.7, clatter(0.7, lambda d, a: steel(d, a, v), 4, 0.4))),
    # Schienenläufer · Elektro-Servo
    "rail_move": lambda v: mix(0.45, (0, servo(0.45, 260 + 40 * v, 300, 0.4, 1500, vib=0.01, attack=0.05, decay=0.3)), *[(i * 0.07, click(0.006, 0.25, 2500)) for i in range(6)]),
    "rail_telegraph": lambda v: mix(0.7, (0, servo(0.7, 400, 1600 + 300 * v, 0.45, 5000, attack=0.1, decay=0.6)), (0.1, chime(0.08, 1800, 0.3, decay=0.03)), (0.35, chime(0.08, 1800, 0.3, decay=0.03))),
    "projectile": lambda v: mix(0.3, (0, servo(0.25, 1400 + 200 * v, 350, 0.6, 5000, attack=0.003, decay=0.1)), (0, click(0.01, 0.4, 3000))),
    # Welt
    "door_enter": lambda v: mix(0.5, (0, noise_band(0.45, 800, 5000, 0.05, 0.15, 0.8)), (0.02, thump(0.2, 140, 80, 0.06, 0.25))),
    "door_lock": lambda v: mix(0.55, (0, thump(0.5, 110, 40, 0.15, 1.0)), (0, great_ring(0.45, 0.35, v)), (0.12, click(0.015, 0.7, 1800)), (0.16, modal(0.2, 900, (1, 2.7), (0.05, 0.03), (1, 0.4), 0.3))),
    "door_unlock": lambda v: mix(0.8, (0, click(0.015, 0.7, 1800)), (0.04, modal(0.2, 900, (1, 2.7), (0.05, 0.03), (1, 0.4), 0.3)), (0.12, noise_band(0.6, 2000, 8000, 0.05, 0.2, 0.55))),
    "chest_open": lambda v: mix(0.9, (0, servo(0.35, 180, 260, 0.25, 1200, vib=0.08, attack=0.05, decay=0.2)), (0.32, chime(0.55, 880 + 80 * v, 0.5, decay=0.3)), (0.4, chime(0.5, 1320 + 120 * v, 0.4, decay=0.25)), (0.48, chime(0.45, 1760, 0.3, decay=0.2))),
    "crate_break": lambda v: mix(0.6, (0, thump(0.3, 180, 70, 0.08, 0.7)), (0, crackle(0.45, 500, 0.9, 900 + 400 * v)), (0.03, noise_band(0.3, 300, 2500, 0.005, 0.08, 0.4))),
    "relic_pickup": lambda v: mix(0.45, (0, chime(0.35, 1046 + 100 * v, 0.6, decay=0.15)), (0.07, chime(0.38, 1568 + 150 * v, 0.6, decay=0.18))),
    "disintegrate": lambda v: mix(0.9, (0, crackle(0.85, 260, 0.6, 2500, decay=0.4)), (0, noise_band(0.85, 1500, 8000, 0.05, 0.35, 0.6))),
    "secret_drop": lambda v: mix(1.0, (0, noise_band(0.7, 60, 400, 0.2, 0.3, 0.7)), (0.6, thump(0.4, 90, 35, 0.15, 1.0)), (0.6, click(0.015, 0.4, 1200))),
    "secret_shimmer": lambda v: mix(1.2, *[(i * 0.09, chime(0.6, f, 0.35, decay=0.3)) for i, f in enumerate((1318, 1568, 1976, 2637) if v == 0 else (1175, 1397, 1760, 2349))], (0, noise_band(1.1, 5000, 10000, 0.3, 0.4, 0.15))),
    "heal_spring": lambda v: mix(1.3, (0, noise_band(0.5, 2000, 8000, 0.02, 0.2, 0.5)), (0.3, chime(0.9, 523 + 50 * v, 0.6, decay=0.45)), (0.45, chime(0.8, 784 + 70 * v, 0.5, decay=0.4)), (0.6, chime(0.7, 1046, 0.35, decay=0.35))),
    "ui_toggle": lambda v: mix(0.12, (0, click(0.01, 0.6, 1500 + 600 * v)), (0, chime(0.08, 900 + 150 * v, 0.25, decay=0.025))),
    "ui_hover": lambda v: mix(0.08, (0, chime(0.06, 1400 + 200 * v, 0.4, decay=0.015))),
}
WARM = {"impact": 7000, "whoosh": 9000, "tonal": 11000, "mech": 7500}


# Charakter-Varianten (Nutzer: „Lyria klingt nach Musik“ -> nur noch Synthese, dafür 4 klar verschiedene Varianten):
# A warm (Grundrezept), B weicher/dumpfer, C tiefer + schwerer (langsamer abgespielt), D heller + knackiger (schneller).
VARIANTS = {"a": dict(v=0, rate=1.0, lp=1.0, room=0.10), "b": dict(v=1, rate=1.0, lp=0.7, room=0.14),
            "c": dict(v=0, rate=0.8, lp=0.8, room=0.16), "d": dict(v=1, rate=1.22, lp=1.3, room=0.06)}


def resample(x, rate):
    if abs(rate - 1) < 1e-3:
        return x
    n = int(len(x) / rate)
    return np.interp(np.arange(n) * rate, np.arange(len(x)), x)


def main(keys):
    cat = {s["key"]: s for s in json.loads((ROOT / "scripts/sfx_catalog.json").read_text())["sounds"]}
    for k in keys or list(cat):
        if k not in RECIPES:
            print("kein Rezept", k); continue
        d = CAND / k
        d.mkdir(parents=True, exist_ok=True)
        for name, p in VARIANTS.items():
            rng.bit_generator.state = np.random.default_rng(zlib.crc32(f"{k}:{name}".encode())).bit_generator.state
            x = resample(RECIPES[k](p["v"]).astype(np.float64), p["rate"])
            x = master(x, lp=min(16000, WARM[cat[k]["kind"]] * p["lp"]), room=p["room"])
            wavfile.write(d / f"{name}.wav", SR, (x * 32767).astype(np.int16))
        print(k, "ok")


if __name__ == "__main__":
    main(sys.argv[1:])
