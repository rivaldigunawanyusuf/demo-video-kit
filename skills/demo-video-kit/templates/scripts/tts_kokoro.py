#!/usr/bin/env python3
"""Local Kokoro-82M ONNX (Apache-2.0) voiceover generator with voice blending and studio mastering.

Downloads official ONNX model files into models/ (gitignored) on first run, blends two female/male
voice style embeddings, normalizes acronyms from an optional JSON map, and masters each clip to
broadcast -16 LUFS 48kHz stereo MP3.
"""

from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import time
import urllib.error
import urllib.request
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

KOKORO_MODEL_URL = (
    "https://github.com/thewh1teagle/kokoro-onnx/releases/download/"
    "model-files-v1.0/kokoro-v1.0.onnx"
)
KOKORO_VOICES_URL = (
    "https://github.com/thewh1teagle/kokoro-onnx/releases/download/"
    "model-files-v1.0/voices-v1.0.bin"
)

DEFAULT_PRONUNCIATIONS: dict[str, str] = {
    r"\bAPI\b": "A P I",
    r"\bSQL\b": "sequel",
    r"\bCLI\b": "C L I",
    r"\bMCP\b": "M C P",
    r"\bSHA-256\b": "sha two fifty six",
    r"\bSKILL\.md\b": "skill dot M D",
}


def download_file(url: str, dest: Path) -> None:
    """Large files on a slow line break off now and then, so carry on from where it stopped."""
    if dest.exists() and dest.stat().st_size > 100_000:
        return
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_suffix(dest.suffix + ".part")
    for attempt in range(1, 9):
        have = tmp.stat().st_size if tmp.exists() else 0
        headers = {"User-Agent": "demo-video-kit"} | ({"Range": f"bytes={have}-"} if have else {})
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=60) as resp:
                if have and resp.status != 206:  # the server starts over, so do we
                    have = 0
                total = have + int(resp.headers["Content-Length"])
                print(f"[tts] {dest.name}: {have >> 20} of {total >> 20} MB, downloading ...", flush=True)
                with tmp.open("ab" if have else "wb") as fh:
                    shutil.copyfileobj(resp, fh)
            if tmp.stat().st_size == total:
                tmp.replace(dest)
                return
        except urllib.error.HTTPError as e:
            if e.code != 416:
                raise
            tmp.unlink()  # the part does not fit this file
        except OSError as e:
            print(f"[tts] {dest.name}: {e}, trying again ({attempt} of 8)", flush=True)
            time.sleep(2 * attempt)
    raise SystemExit(f"Could not download {dest.name}. Run the same command again, it continues from {tmp}.")


def apply_pronunciations(text: str, mapping: dict[str, str]) -> str:
    out = text
    for pattern, repl in mapping.items():
        out = re.sub(pattern, repl, out)
    return out


def probe_duration(path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        text=True,
    ).strip()
    return float(out)


def master_vocal(wav_in: Path, mp3_out: Path) -> float:
    mp3_out.parent.mkdir(parents=True, exist_ok=True)
    af = (
        "silenceremove=start_periods=1:start_silence=0.08:start_threshold=-45dB,"
        "areverse,"
        "silenceremove=start_periods=1:start_silence=0.08:start_threshold=-45dB,"
        "areverse,"
        "highpass=f=75,"
        "equalizer=f=3200:t=q:w=1.2:g=1.8,treble=g=1.5:f=8500,"
        "acompressor=threshold=-20dB:ratio=2.2:attack=15:release=120:makeup=1,"
        "loudnorm=I=-16:TP=-1.5:LRA=11"
    )
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-hide_banner",
            "-loglevel",
            "error",
            "-i",
            str(wav_in),
            "-af",
            af,
            "-ar",
            "48000",
            "-ac",
            "2",
            "-b:a",
            "192k",
            str(mp3_out),
        ],
        check=True,
    )
    return probe_duration(mp3_out)


def synthesize_one(kokoro: Kokoro, text: str, voice, speed: float, lang: str, mp3_out: Path) -> float:
    samples, sample_rate = kokoro.create(
        text,
        voice=voice,
        speed=speed,
        lang=lang,
        sentence_pause=0.22,
        clause_pause=0.09,
    )
    raw_wav = mp3_out.with_suffix(".raw.wav")
    sf.write(str(raw_wav), samples, sample_rate)
    try:
        return master_vocal(raw_wav, mp3_out)
    finally:
        raw_wav.unlink(missing_ok=True)


def main() -> int:
    studio_dir = Path(__file__).resolve().parent.parent
    parser = argparse.ArgumentParser(description="Synthesize local Kokoro-82M (Apache-2.0) narration.")
    parser.add_argument("--script", default="src/VO_SCRIPT.json")
    parser.add_argument("--out-dir", default="public/audio")
    parser.add_argument("--models-dir", default="models")
    parser.add_argument("--voice-a", default="af_bella")
    parser.add_argument("--voice-b", default="af_heart")
    parser.add_argument("--blend", type=float, default=0.55, help="Weight of voice-a (0.0 to 1.0).")
    parser.add_argument("--speed", type=float, default=1.06)
    parser.add_argument("--lang", default="en-us")
    parser.add_argument("--pronunciations", default="", help="Optional JSON file mapping regex -> spoken string.")
    parser.add_argument("--samples", action="store_true", help="Also generate quick solo/blend audition clips.")
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()

    script_path = studio_dir / args.script
    if not script_path.exists():
        script_path = studio_dir / "src" / "VO_SCRIPT.example.json"
    out_dir = studio_dir / args.out_dir
    models_dir = studio_dir / args.models_dir

    model_path = models_dir / "kokoro-v1.0.onnx"
    voices_path = models_dir / "voices-v1.0.bin"
    download_file(KOKORO_MODEL_URL, model_path)
    download_file(KOKORO_VOICES_URL, voices_path)

    kokoro = Kokoro(str(model_path), str(voices_path))
    w_a = max(0.0, min(1.0, args.blend))
    style_a = kokoro.get_voice_style(args.voice_a)
    style_b = kokoro.get_voice_style(args.voice_b)
    voice_blend = (w_a * style_a + (1.0 - w_a) * style_b).astype(np.float32)

    pron_map = dict(DEFAULT_PRONUNCIATIONS)
    if args.pronunciations:
        pron_map.update(json.loads((studio_dir / args.pronunciations).read_text(encoding="utf-8")))

    data = json.loads(script_path.read_text(encoding="utf-8"))
    out_dir.mkdir(parents=True, exist_ok=True)
    print(f"[tts] Kokoro-82M Apache-2.0 | {w_a:.0%} {args.voice_a} + {1 - w_a:.0%} {args.voice_b} | speed={args.speed:.2f}")

    total = 0.0
    for scene in data["scenes"]:
        sid = scene["id"]
        mp3_out = out_dir / Path(scene["audioFile"]).name
        if mp3_out.exists() and mp3_out.stat().st_size > 10_000 and not args.force:
            dur = probe_duration(mp3_out)
            total += dur
            print(f"[tts] Cached  {sid}: {dur:5.2f}s -> {mp3_out.name}")
            continue
        spoken = apply_pronunciations(scene["text"], pron_map)
        dur = synthesize_one(kokoro, spoken, voice_blend, args.speed, args.lang, mp3_out)
        total += dur
        print(f"[tts] Created {sid}: {dur:5.2f}s -> {mp3_out.name}")

    print(f"[tts] Total raw narration = {total:.2f}s ({total / 60:.2f} min)")

    if args.samples and data["scenes"]:
        sample_dir = studio_dir / "out" / "voice_samples"
        sample_dir.mkdir(parents=True, exist_ok=True)
        sample_text = apply_pronunciations(" ".join(data["scenes"][0]["text"].split()[:32]), pron_map)
        for label, style in [("blend", voice_blend), (f"solo_{args.voice_a}", style_a), (f"solo_{args.voice_b}", style_b)]:
            dest = sample_dir / f"{label}.mp3"
            d = synthesize_one(kokoro, sample_text, style, args.speed, args.lang, dest)
            print(f"[tts] Sample  {dest.name}: {d:5.2f}s")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
