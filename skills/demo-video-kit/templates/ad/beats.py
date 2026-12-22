#!/usr/bin/env python3
"""Finds the tempo and first beat of a song, for "grid" and "music" in cues.json.

    python beats.py music/song.mp3
"""
import subprocess
import sys

import numpy as np

SR, HOP = 11025, 128
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", sys.argv[1], "-t", "120", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], check=True, capture_output=True).stdout
x = np.frombuffer(raw, np.float32)
frames = np.lib.stride_tricks.sliding_window_view(x, 512)[::HOP] * np.hanning(512)
spec = np.log1p(40 * np.abs(np.fft.rfft(frames, axis=1)))
onset = np.maximum(0, np.diff(spec, axis=0)).sum(1)
onset = np.maximum(0, onset - np.convolve(onset, np.ones(43) / 43, "same"))
rate = SR / HOP


def pulse(bpm):
    """How strongly the drum hits repeat at this tempo."""
    return abs(np.exp(-2j * np.pi * np.arange(len(onset)) / rate * bpm / 60) @ onset) / onset.sum()


tempo = max(np.arange(70, 160, 0.05), key=lambda b: pulse(b) + 0.5 * pulse(b * 2))
beat = 60 / tempo
# Where the beat falls: slide a comb over the hits. The phase of the pulse alone is pulled off by syncopation.
count = int(len(onset) / rate / beat) - 1
comb = {p: onset[np.round((p + np.arange(count) * beat) * rate).astype(int)].sum() for p in np.arange(0, beat, 1 / rate)}
first = max(comb, key=comb.get) + 384 / SR  # a hit shows up when it enters the window, not at its middle
print(f"bpm {tempo:.2f}   first beat {first % beat:.3f} s   how steady {pulse(tempo):.2f} (under 0.1: trust your ears instead)")
bar = 240 / tempo
loud = [np.sqrt(np.mean(x[int(t * SR) : int((t + bar) * SR)] ** 2)) for t in np.arange(first, len(x) / SR - bar, bar)]
print("loudness per bar, to find where the song really starts:")
print("  " + "  ".join(f"{i}:{20 * np.log10(v + 1e-6):.0f}" for i, v in enumerate(loud[:24])))
