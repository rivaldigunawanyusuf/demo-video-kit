#!/usr/bin/env python3
"""Writes original music from "score" in cues.json to music/score.wav. No samples, so there is nothing to license.

    python score.py

"parts" are beds that play chords, one chord per bar:
    { "from": "2:0", "bars": 4, "chords": "G Em C D", "play": "arp bass drums shaker", "db": 0 }
    play: arp, bass, drums, shaker, pad, twinkle (soft and high), tense (low and climbing), finish (one last chord)
"tunes" are single notes, each on the moment of something you see:
    { "on": "kalimba", "notes": "0:1 G4, 0:2.5 B4, 1:0 D5", "db": 0 }
    on: kalimba, pluck, bell, bass
"""
import numpy as np
import soundfile as sf
from scipy.signal import fftconvolve

from lib.cues import HERE, load

SR = 48000
cues, at = load()
score = cues.get("score")
if not score:
    raise SystemExit(print("No \"score\" in cues.json, so there is no music to write."))
BEAT, N = 60 / cues["grid"]["bpm"], int(at(cues["end"]) * SR)
rng = np.random.default_rng(7)
out = np.zeros((N + 4 * SR, 2))
STEPS = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def time(d): return np.arange(int(d * SR)) / SR
def hz(m): return 440 * 2 ** ((m - 69) / 12)
def step(name): return STEPS[name[0]] + name.count("#") - name[1:].count("b")
def note(name): return 12 * (int(name[-1]) + 1) + step(name[:-1])


def chord(name):
    """G, Em or D7 as three notes, low to high, near the middle of the keyboard."""
    root = 45 + (step(name.rstrip("m7")) - 9) % 12
    return [root, root + (3 if "m" in name else 4), root + (10 if "7" in name else 7)]


def fade(x, a=0.003, r=0.01):
    n = np.arange(len(x))
    return x * np.minimum(1, n / (a * SR + 1)) * np.minimum(1, n[::-1] / (r * SR + 1))


def band(x, lo, hi):
    f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-6
    return np.fft.irfft(np.fft.rfft(x) / (1 + (lo / f) ** 6) / (1 + (f / hi) ** 6), len(x))


def noise(d): return rng.standard_normal(int(d * SR))


# ---------- instruments ----------
def kalimba(m, d=1.6):
    t, f = time(d), hz(m)
    x = sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * q) for k, a, q in ((1, 1, 3.4), (2, 0.32, 6), (5.43, 0.16, 19)))
    return fade(x * 0.31)


def pluck(m, d=1.2, bright=0.55):
    """A plucked string (Karplus and Strong)."""
    p, n = max(2, round(SR / hz(m))), int(d * SR)
    ring = band(rng.uniform(-1, 1, p * 4), 60, 1500 + 6000 * bright)[:p]
    ring, x = ring - ring.mean(), np.empty(n + p)
    for i in range(0, n, p):
        x[i : i + p] = ring[: len(x[i : i + p])]
        ring = 0.996 ** (p / 110) * 0.5 * (ring + np.roll(ring, 1))
    return fade(x[:n] / (np.abs(x[:n]).max() + 1e-9) * 0.21 * np.exp(-time(d) * 1.2), 0.002, 0.04)


def bell(m, d=2.2):
    t, f = time(d), hz(m)
    return fade(0.1 * sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * q) for k, a, q in ((1, 1, 2.2), (2.76, 0.4, 4.2), (5.4, 0.18, 8), (8.93, 0.07, 14))))


def bass(m, d=0.6):
    t, f = time(d), hz(m)
    return fade(0.34 * sum(a * np.sin(2 * np.pi * f * k * t) for k, a in ((1, 1), (2, 0.35), (3, 0.12))) * np.exp(-t * 2.6), 0.006, 0.05)


def pad(notes, d, attack=0.5, release=0.9):
    t = time(d + release)
    x = np.stack([sum(np.sin(2 * np.pi * hz(m + side) * k * t + rng.uniform(0, 6.28)) / k**1.9 for m in notes for k in range(1, 7)) for side in (-0.07, 0.07)], 1)
    env = np.minimum(1, t / attack) * np.clip((d + release - t) / release, 0, 1)
    return x * env[:, None] ** 1.4 * 0.12 / len(notes) ** 0.5


def kick():
    t = time(0.32)
    return fade(np.sin(2 * np.pi * (46 * t + 62 * (1 - np.exp(-t * 28)) / 28)) * np.exp(-t * 11) * 0.55, 0.001)


def clap():
    t = time(0.22)
    hands = sum(np.where(t >= o, np.exp(-(t - o) * 90), 0) for o in (0, 0.011, 0.023)) + 0.5 * np.where(t >= 0.03, np.exp(-(t - 0.03) * 24), 0)
    return fade(band(noise(0.22), 900, 5200) * hands * 0.16)


def shaker(): return fade(band(noise(0.09), 5200, 12500) * np.exp(-time(0.09) * 46) * 0.14, 0.008)


def put(x, when, pan=0.0, db=0.0):
    i = int(when * SR)
    if i < 0 or i >= N:
        raise SystemExit(f"A note at {when:.2f} s is outside the film.")
    if x.ndim == 1:
        x = np.outer(x, [np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)]) * 1.25
    x = x[: len(out) - i]
    out[i : i + len(x)] += x * 10 ** (db / 20)


# ---------- beds ----------
def bar(kind, c, b, db, k):
    """One bar of one bed. b is its first moment, k is how far through the part it is, 0 to 1."""
    low, mid, high = c
    if kind == "arp":
        for q, m in enumerate((low, mid, high, mid, high, low + 12, high, mid)):
            put(pluck(m + 12, 0.8), b + q / 2 * BEAT, -0.35 if q % 2 else 0.2, db)
    elif kind == "bass":
        for q, m in ((0, low), (1.5, low), (2, high), (3.5, low)):
            put(bass(m - 12), b + q * BEAT, 0, db)
    elif kind == "drums":
        for q in (0, 2, 2.5):
            put(kick(), b + q * BEAT, 0, db)
        for q in (1, 3):
            put(clap(), b + q * BEAT, 0.05, db)
    elif kind == "shaker":
        for q in range(8):
            put(shaker(), b + q / 2 * BEAT, 0.35, db - (0 if q % 2 else 4))
    elif kind == "pad":
        put(pad([low, mid, high, low + 12], 4 * BEAT), b, 0, db)
    elif kind == "twinkle":
        for q in range(16):
            put(kalimba((low, mid, high, low + 12)[(0, 1, 2, 3, 2, 1, 3, 2)[q % 8]] + 24, 0.9), b + q / 4 * BEAT, 0.5 * np.sin(q * 0.8), db - 10)
    elif kind == "tense":
        for q in range(16):
            put(pluck(low - 5 + (0, 0, 3, 0, 2, 0, 3, 5)[q % 8] + (12 if q % 4 == 3 else 0), 0.5, 0.3 + 0.4 * k), b + q / 4 * BEAT, -0.3 if q % 2 else 0.3, db - 5 + 5 * k)
        put(pad([low - 5, low + 2, low + 3], 4 * BEAT, 1.0, 0.12), b, 0, db - 2)
    elif kind == "finish":
        put(bass(low - 12, 2.4), b, 0, db)
        put(kick(), b, 0, db)
        put(pad([low, high, low + 12, mid + 12], 1.6 * BEAT, 0.02, 1.0), b, 0, db)
        for i, m in enumerate((low, high, low + 12, mid + 12, high + 12, low + 24)):
            put(pluck(m, 2.4, 0.7), b + i * 0.016, 0.3 * (-1) ** i, db + 2)
    else:
        raise SystemExit(f"Unknown bed \"{kind}\". See the top of score.py.")


for part in score.get("parts", []):
    names, bars = part["chords"].split(), part.get("bars", 1)
    for j in range(bars):
        for kind in part["play"].split():
            bar(kind, chord(names[j % len(names)]), at(part["from"]) + j * 4 * BEAT, part.get("db", 0), j / max(1, bars - 1))
VOICES = {"kalimba": kalimba, "pluck": pluck, "bell": bell, "bass": bass}
for tune in score.get("tunes", []):
    for i, item in enumerate(tune["notes"].split(",")):
        when, name = item.split()
        put(VOICES[tune["on"]](note(name)), at(when), 0.12 * (-1) ** i, tune.get("db", 0))

# ---------- a short room, so the instruments share one space ----------
room = np.stack([fftconvolve(out[:, s], (lambda n: n / np.sqrt(np.sum(n**2)))(band(noise(1.5), 250, 6500) * np.exp(-time(1.5) * 3.5)))[: len(out)] for s in (0, 1)], 1)
out = (out + 0.3 * room)[:N]
(HERE / "music").mkdir(exist_ok=True)
sf.write(HERE / "music/score.wav", out / max(1e-9, np.abs(out).max()) * 0.8, SR)
print(f"music/score.wav: {N / SR:.2f} s, {cues['grid']['bpm']} bpm, one beat is {BEAT * cues['fps']:g} frames" + ("" if abs(BEAT * cues["fps"] - round(BEAT * cues["fps"])) < 1e-6 else ". Pick bpm = 60 * fps / a whole number and every beat falls exactly on a frame"))
