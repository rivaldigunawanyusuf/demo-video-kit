#!/usr/bin/env python3
"""Records every voice line in cues.json with Kokoro, one file per line, and warns when lines collide.

A name it says wrong? Spell its sound in "voice": { "say": { "Aoife": "ˈiːfə" } }. The captions and checks keep the real spelling.
"""
import re
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro
from kokoro_onnx.tokenizer import Tokenizer

from lib.cues import HERE, load

STUDIO = HERE.parent
sys.path.insert(0, str(STUDIO / "scripts"))
from tts_kokoro import DEFAULT_PRONUNCIATIONS, KOKORO_MODEL_URL, KOKORO_VOICES_URL, apply_pronunciations, download_file  # noqa: E402

cues, at = load()
model, voices = STUDIO / "models/kokoro-v1.0.onnx", STUDIO / "models/voices-v1.0.bin"
download_file(KOKORO_MODEL_URL, model)
download_file(KOKORO_VOICES_URL, voices)
kokoro = Kokoro(str(model), str(voices))
style = sum(w * kokoro.get_voice_style(v) for v, w in cues["voice"]["style"].items()).astype(np.float32)
out = HERE / "audio/voice"
out.mkdir(parents=True, exist_ok=True)

say, tokenizer = cues["voice"].get("say") or {}, Tokenizer()


def sounds(text):
    """The line as phonemes, with our own for the names in "say"."""
    done = ""
    for part in re.split("(" + "|".join(map(re.escape, say)) + ")", text) if say else [text]:
        plain = part.strip()
        middle = say.get(plain) or (tokenizer.phonemize(apply_pronunciations(plain, DEFAULT_PRONUNCIATIONS), "en-us").strip() if re.search(r"\w", plain) else plain)
        done += " " * part.startswith(" ") + middle + " " * (part.endswith(" ") and bool(plain))
    return done


only, spans = sys.argv[1:], []
for line in cues["voice"]["lines"]:
    path = out / f"{line['id']}.wav"
    if not only or line["id"] in only:
        a, sr = kokoro.create(sounds(line["text"]), voice=style, speed=line.get("speed", 1), lang="en-us", is_phonemes=True)
        loud = np.flatnonzero(np.abs(a) > 0.006)  # trim the silence, so "at" is when the voice really starts
        sf.write(path, a[max(0, loud[0] - sr // 50) : loud[-1] + sr // 8], sr)
    start = at(line["at"])
    spans.append((start, start + sf.info(path).duration, line))

end = at(cues["end"])
for i, (a, b, line) in enumerate(spans):
    follow = spans[i + 1][0] if i + 1 < len(spans) else end
    note = "" if follow - b > 0.1 else f"   <-- {'runs into' if follow < b else 'too close to'} the {'next line' if i + 1 < len(spans) else 'end'}"
    print(f"{line['id']:>4}  {a:6.2f} to {b:6.2f}  {line['text']}{note}")
