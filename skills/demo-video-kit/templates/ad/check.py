#!/usr/bin/env python3
"""Checks the finished ad: format, loudness, blank or frozen pictures, and whether every spoken line is understandable.

    python check.py            out/ad.mp4
    python check.py out/x.mp4  another file
"""
import difflib
import json
import re
import subprocess
import sys

import numpy as np
import soundfile as sf
from faster_whisper import WhisperModel
from scipy.signal import butter, resample_poly, sosfiltfilt

from lib.cues import HERE, load

cues, at = load()
path = sys.argv[1] if len(sys.argv) > 1 else str(HERE / "out/ad.mp4")
failed = False


def say(ok, name, detail, soft=False):
    global failed
    failed |= not ok and not soft
    print(f"{'ok  ' if ok else 'LOOK' if soft else 'FAIL'}  {name}: {detail}")


def run(*args): return subprocess.run(args, check=True, capture_output=True, text=True)


# ---------- file ----------
info = json.loads(run("ffprobe", "-v", "error", "-show_entries", "format=duration:stream=codec_type,codec_name,width,height,r_frame_rate,pix_fmt,sample_rate", "-of", "json", path).stdout)
v = next(s for s in info["streams"] if s["codec_type"] == "video")
a = next((s for s in info["streams"] if s["codec_type"] == "audio"), None)
length, planned = float(info["format"]["duration"]), at(cues["end"])
say((v["width"], v["height"], v["pix_fmt"], v["codec_name"]) == (1920, 1080, "yuv420p", "h264"), "picture", f"{v['width']}x{v['height']} {v['codec_name']} {v['pix_fmt']} {v['r_frame_rate']}")
say(abs(length - planned) < 0.1, "length", f"{length:.2f} s (planned {planned:.2f} s)")
if not a:
    say(False, "sound", "the file has no sound")
    raise SystemExit(1)

# ---------- picture and loudness, in one pass ----------
log = run("ffmpeg", "-hide_banner", "-i", path, "-vf", "blackdetect=d=0.05:pix_th=0.06,freezedetect=n=-60dB:d=3", "-af", "ebur128=peak=true", "-f", "null", "-").stderr
black = re.findall(r"black_start:([\d.]+)", log)
frozen = [float(t) for t in re.findall(r"freeze_start: ([\d.]+)", log)]
say(not black, "no black gaps", ", ".join(black) or "none")
say(not frozen, "nothing frozen for 3 s", ", ".join(f"{t:.1f} s" for t in frozen) or "none", soft=True)
loud, peak = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", log)[-1]), float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", log)[-1])
say(-16.5 <= loud <= -13.5, "loudness", f"{loud} LUFS (aim for -16 to -14)")
say(peak <= -1, "peak", f"{peak} dBTP (at most -1)")
first = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-frames:v", "1", "-vf", "scale=96:54,format=gray", "-f", "rawvideo", "-"], check=True, capture_output=True).stdout, np.uint8)
say(first.std() > 8, "first frame is a picture", "it is the thumbnail" if first.std() > 8 else "it is almost one flat colour, and it is the thumbnail")

# ---------- voice, line by line. A long transcript guesses from context and hides covered words ----------
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], check=True, capture_output=True).stdout
mix = np.frombuffer(raw, np.float32)
voice, sr = sf.read(HERE / "audio/voice.wav")
bed, _ = sf.read(HERE / "audio/bed.wav")
# Only the range that carries words. A bass drum below it is loud but hides nothing.
voice, bed = (sosfiltfilt(butter(2, [300, 5000], "band", fs=sr, output="sos"), x, axis=0) for x in (voice, bed))
whisper = WhisperModel("base.en", compute_type="int8")


def hear(x): return " ".join(s.text.strip() for s in whisper.transcribe(np.pad(x, 8000).astype(np.float32), language="en", initial_prompt=cues["voice"].get("prompt") or None)[0])
def match(x, y): return difflib.SequenceMatcher(None, *(re.sub(r"[^a-z0-9]", "", s.lower()) for s in (x, y))).ratio()


for line in cues["voice"]["lines"]:
    alone, rate = sf.read(HERE / f"audio/voice/{line['id']}.wav")
    start = at(line["at"])
    end = start + len(alone) / rate
    heard = hear(mix[max(0, int((start - 0.1) * 16000)) : int((end + 0.15) * 16000)])
    step = sr // 20
    pairs = [(np.sqrt(np.mean(voice[i : i + step] ** 2)), np.sqrt(np.mean(bed[i : i + step] ** 2))) for i in range(int(start * sr), int(end * sr) - step, step)]
    top = max(p[0] for p in pairs)
    over = [x > top * 0.2 and x < y for x, y in pairs]
    covered = [start + k / 20 for k in range(len(over) - 2) if all(over[k : k + 3])]  # 0.15 s in a row, about one syllable
    if match(heard, line["text"]) >= 0.8:
        say(not covered, f"voice {line['id']}", f"\"{heard}\"" + (f"  sound is louder than the voice at {', '.join(f'{t:.2f}' for t in covered)} s" if covered else ""), soft=True)
        continue
    solo = hear(resample_poly(alone, 16000, rate) if rate != 16000 else alone)
    why = "clear on its own, so a sound covers it: move or lower that sound" if match(solo, line["text"]) >= 0.8 else f"also unclear on its own (\"{solo}\"): reword or slow it down. Numbers written as digits are fine"
    say(False, f"voice {line['id']}", f"heard \"{heard}\" for \"{line['text']}\"; {why}", soft=True)

print("\nMeasured, not heard. A person still has to watch and listen once.")
raise SystemExit(failed)
