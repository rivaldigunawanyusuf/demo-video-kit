#!/usr/bin/env python3
"""Builds audio/mix.wav from cues.json: voice, music, and effects made from scratch (no samples, no licences)."""
import subprocess

import numpy as np
import soundfile as sf
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt, sosfiltfilt

from lib.cues import HERE, load

SR = 48000
cues, at = load()
N = int(at(cues["end"]) * SR)


def time(d): return np.arange(int(d * SR)) / SR
def norm(x): return x / (np.max(np.abs(x)) + 1e-9)
def noise(n, seed): return np.random.default_rng(seed).standard_normal(n)
def filt(x, kind, f, order=2): return sosfilt(butter(order, f, kind, fs=SR, output="sos"), x)
def level(x): return np.sqrt(np.mean(x[np.abs(x) > 0.01] ** 2)) if np.any(np.abs(x) > 0.01) else 1.0


# ---------- effects. "seed" gives a new take, so a repeated sound is never an exact copy ----------
def whoosh(length=0.5, peak=0.5, low=250, high=3800, seed=0):
    """Air moving past. "peak" is where it is loudest, 0 to 1: late for a dive, early for an exit."""
    t = time(length)
    k = t / length
    env = np.where(k < peak, (k / peak) ** 2.2, ((1 - k) / (1 - peak + 1e-6)) ** 1.6)
    bands = np.geomspace(low, high, 14)
    centre = np.interp(k, [0, peak, 1], [0, 13, 4.5])
    n = noise(len(t), seed)
    return norm(sum(filt(n, "band", [f * 0.75, min(f * 1.35, 20000)]) * np.exp(-(((centre - i) / 1.7) ** 2)) for i, f in enumerate(bands)) * env)


def thump(low=52, high=150, length=0.4, click=0.4, seed=1):
    """Something with weight lands. Lower "low" and longer "length" for heavier things."""
    t = time(length)
    f = low + (high - low) * np.exp(-t * 28)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4.8 / length)
    return norm(body + click * norm(filt(noise(len(t), seed), "band", [300, 2600]) * np.exp(-t * 70)))


def pop(pitch=520):
    t = time(0.1)
    return norm(np.sin(2 * np.pi * np.cumsum(pitch * (1 + 1.1 * np.exp(-t * 55))) / SR) * np.exp(-t * 48) * np.minimum(1, t * 900))


def tick(seed=3):
    """One typed letter."""
    t = time(0.03)
    return norm(filt(noise(len(t), seed), "band", [1800, 7000]) * np.exp(-t * 260))


def click():
    x = np.zeros(int(0.12 * SR))
    for start, gain, seed in ((0, 1, 8), (0.062, 0.6, 9)):
        a, i = tick(seed) * gain, int(start * SR)
        x[i : i + len(a)] += a
    return norm(x)


def knock(pitch=420, seed=2):
    """Wood on wood."""
    t = time(0.22)
    tone = sum(a * np.sin(2 * np.pi * pitch * m * t) * np.exp(-t * d) for m, a, d in ((1, 1, 34), (2.4, 0.6, 48), (3.9, 0.3, 70)))
    return norm(tone + 0.5 * norm(filt(noise(len(t), seed), "band", [700, 5000])) * np.exp(-t * 110))


def riser(length=1.2, seed=4):
    """Builds into a hit. Place it so that it ENDS on the hit."""
    t = time(length)
    k = t / length
    n = noise(len(t), seed)
    return norm(sum(filt(n, "band", [f, f * 1.5]) * np.exp(-(((k * 7 - i) / 1.3) ** 2)) for i, f in enumerate(np.geomspace(300, 7000, 8))) * k**2.4)


SOUNDS = {f.__name__: f for f in (whoosh, thump, pop, tick, click, knock, riser)}
fx = np.zeros((N + 3 * SR, 2))
for i, cue in enumerate(cues["sounds"]):
    extra = {k: v for k, v in cue.items() if k not in ("at", "sound", "db", "pan")}
    x = SOUNDS[cue["sound"]](**extra) * 10 ** (cue.get("db", -14) / 20)
    # One frame late on purpose: light arrives before sound, and a sound that is early feels wrong first.
    start, angle = int((at(cue["at"]) + 1 / cues["fps"]) * SR), (cue.get("pan", 0) + 1) * np.pi / 4
    if start < 0 or start >= N:
        raise SystemExit(f"Sound {i + 1} ({cue['sound']} at {cue['at']}) is outside the film.")
    x = x[: len(fx) - start]
    fx[start : start + len(x)] += np.outer(x, [np.cos(angle), np.sin(angle)]) * 1.414
fx = fx[:N]

# ---------- voice: a little presence and compression, then a touch of room so it sits in the picture ----------
dry = np.zeros(N + 10 * SR)
for line in cues["voice"]["lines"]:
    a, sr = sf.read(HERE / f"audio/voice/{line['id']}.wav")
    a, start = resample_poly(a, SR, sr) * line.get("gain", 1), int(at(line["at"]) * SR)
    dry[start : start + len(a)] += a
sf.write(HERE / "audio/voice-dry.wav", dry[:N], SR)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", "audio/voice-dry.wav", "-af", "highpass=f=80,equalizer=f=220:t=q:w=1:g=-1.5,equalizer=f=3400:t=q:w=1.1:g=2.5,treble=g=1.5:f=9000,acompressor=threshold=-22dB:ratio=3:attack=6:release=120:makeup=4,alimiter=limit=0.8", "-ar", str(SR), "audio/voice.wav"], check=True, cwd=HERE)
voice = sf.read(HERE / "audio/voice.wav")[0][:N]
voice *= 10 ** (-17 / 20) / level(voice)
room = np.stack([fftconvolve(filt(voice, "high", 300), noise(int(0.35 * SR), s) * np.exp(-time(0.35) * 16))[:N] for s in (3, 4)], 1)
wide = voice[:, None] + room * 0.15 * level(voice) / level(norm(room)) / (np.max(np.abs(room)) + 1e-9)

# ---------- music ----------
music, song = np.zeros((N, 2)), cues["music"]
if song["file"]:
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", song["file"], "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], check=True, capture_output=True, cwd=HERE).stdout
    m = np.frombuffer(raw, np.float32).reshape(-1, 2)
    shift = int((at(song["from"]) - song["firstBeat"]) * SR)  # this beat of the song lands on this moment of the film
    m = m[-shift:] if shift < 0 else m
    shift = max(0, shift)
    n = min(N - shift, len(m))
    music[shift : shift + n] = m[:n]
    music *= 10 ** (song.get("db", -19) / 20) / level(music)
    music *= np.clip((N - np.arange(N)) / SR / 2.6, 0, 1)[:, None] ** 1.3

# ---------- mix: music and effects step back whenever the voice speaks ----------
slow = lambda x, f: sosfiltfilt(butter(1, f, "low", fs=SR, output="sos"), x)
speaking = np.clip(slow((slow(np.abs(voice), 12) > 0.018).astype(float), 3.2), 0, 1)[:, None]
mix = wide + music * 10 ** (-6.5 * speaking / 20) + fx * 0.62 * 10 ** (-5 * speaking / 20)
mix *= np.clip((N - np.arange(N)) / SR / 0.3, 0, 1)[:, None]
# check.py compares these two to see whether the voice is covered
sf.write(HERE / "audio/voice.wav", wide, SR)
sf.write(HERE / "audio/bed.wav", mix - wide, SR)
sf.write(HERE / "audio/raw.wav", mix / max(1, np.abs(mix).max() / 0.95), SR, subtype="PCM_24")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", "audio/raw.wav", "-af", "loudnorm=I=-15:TP=-1.5:LRA=9", "-ar", str(SR), "audio/mix.wav"], check=True, cwd=HERE)
print(f"audio/mix.wav: {N / SR:.2f} s, {len(cues['voice']['lines'])} voice lines, {len(cues['sounds'])} effects, {'music' if song['file'] else 'no music'}")
