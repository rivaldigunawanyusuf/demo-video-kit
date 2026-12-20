#!/usr/bin/env python3
"""Verbatim Whisper forced alignment for demo video captions and animation beat timestamps.

Decodes audio with system ffmpeg (avoiding PyAV version crashes), aligns exact script words with
difflib.SequenceMatcher, normalizes optional phonetic aliases, and applies +0.12s anti-lead shift
so captions never appear before spoken words.
"""

from __future__ import annotations

import argparse
import difflib
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np


def norm(token: str, aliases: dict[str, str]) -> str:
    s = re.sub(r"[^a-z0-9]", "", token.lower())
    for src, dst in aliases.items():
        s = s.replace(src, dst)
    return s


def transcribe(model, mp3: Path) -> list[dict]:
    raw = subprocess.check_output(
        ["ffmpeg", "-v", "error", "-i", str(mp3), "-f", "f32le", "-ac", "1", "-ar", "16000", "-"]
    )
    audio = np.frombuffer(raw, dtype=np.float32)
    segments, _ = model.transcribe(audio, word_timestamps=True, language="en", vad_filter=False, beam_size=5)
    words = []
    for seg in segments:
        for w in seg.words or []:
            words.append({"text": w.word.strip(), "start": float(w.start), "end": float(w.end)})
    return words


def align(script_words: list[str], heard: list[dict], aliases: dict[str, str]):
    a = [norm(w, aliases) for w in script_words]
    b = [norm(w["text"], aliases) for w in heard]
    sm = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
    starts: list[float | None] = [None] * len(a)
    ends: list[float | None] = [None] * len(a)
    matched = 0
    for blk in sm.get_matching_blocks():
        for k in range(blk.size):
            starts[blk.a + k] = heard[blk.b + k]["start"]
            ends[blk.a + k] = heard[blk.b + k]["end"]
            matched += 1
    ratio = matched / max(1, len(a))
    audio_end = heard[-1]["end"] if heard else 0.0
    i = 0
    while i < len(a):
        if starts[i] is not None:
            i += 1
            continue
        j = i
        while j < len(a) and starts[j] is None:
            j += 1
        left_t = ends[i - 1] if i > 0 else (heard[0]["start"] if heard else 0.0)
        right_t = starts[j] if j < len(a) else audio_end
        span = max(0.0, (right_t or 0.0) - (left_t or 0.0))
        n = j - i
        for k in range(n):
            starts[i + k] = (left_t or 0.0) + span * (k / n)
            ends[i + k] = (left_t or 0.0) + span * ((k + 1) / n)
        i = j
    return [float(x or 0.0) for x in starts], [float(x or 0.0) for x in ends], ratio


def chunk(script_words: list[str], max_words: int = 11, min_words: int = 3) -> list[list[int]]:
    cues: list[list[int]] = []
    cur: list[int] = []
    for idx, w in enumerate(script_words):
        cur.append(idx)
        stop = bool(re.search(r"[.!?]$", w))
        soft = bool(re.search(r"[,;:]$", w)) and len(cur) >= 6
        if stop or soft or len(cur) >= max_words:
            cues.append(cur)
            cur = []
    if cur:
        cues.append(cur)
    merged: list[list[int]] = []
    for c in cues:
        if merged and len(c) < min_words and len(merged[-1]) + len(c) <= max_words + 3:
            merged[-1].extend(c)
        else:
            merged.append(c)
    return merged


def find_phrase(script_words: list[str], starts: list[float], phrase: str, aliases: dict[str, str]):
    target = [norm(t, aliases) for t in phrase.split()]
    seq = [norm(w, aliases) for w in script_words]
    for i in range(len(seq) - len(target) + 1):
        if seq[i : i + len(target)] == target:
            return starts[i]
    return None


def main() -> int:
    from faster_whisper import WhisperModel

    studio_dir = Path(__file__).resolve().parent.parent
    parser = argparse.ArgumentParser(description="Align verbatim subtitle cues to narration audio.")
    parser.add_argument("--script", default="src/VO_SCRIPT.json")
    parser.add_argument("--audio-dir", default="public/audio")
    parser.add_argument("--out", default="src/captions.generated.json")
    parser.add_argument("--model", default="base.en")
    parser.add_argument("--shift", type=float, default=0.12, help="Delay cues (s) so text never leads voice.")
    parser.add_argument("--aliases", default="", help="Optional JSON file mapping heard token -> canonical token.")
    args = parser.parse_args()

    script_path = studio_dir / args.script
    if not script_path.exists():
        script_path = studio_dir / "src" / "VO_SCRIPT.example.json"
    out_path = studio_dir / args.out
    audio_dir = studio_dir / args.audio_dir
    aliases: dict[str, str] = json.loads((studio_dir / args.aliases).read_text(encoding="utf-8")) if args.aliases else {}

    vo = json.loads(script_path.read_text(encoding="utf-8"))
    beat_phrases: dict[str, list[str]] = vo.get("beatPhrases") or {}
    model = WhisperModel(args.model, device="cpu", compute_type="int8")

    result = {}
    worst = 1.0
    for scene in vo["scenes"]:
        sid = scene["id"]
        mp3 = audio_dir / Path(scene["audioFile"]).name
        heard = transcribe(model, mp3)
        script_words = scene["text"].split()
        starts, ends, ratio = align(script_words, heard, aliases)
        worst = min(worst, ratio)
        audio_end = heard[-1]["end"] if heard else 0.0

        groups = chunk(script_words)
        cues = []
        for gi, g in enumerate(groups):
            s = starts[g[0]] + args.shift
            e = ends[g[-1]] + args.shift + 0.18
            if gi + 1 < len(groups):
                e = min(e, starts[groups[gi + 1][0]] + args.shift - 0.02)
            cues.append(
                {
                    "text": " ".join(script_words[k] for k in g),
                    "start": round(max(0.0, s), 3),
                    "end": round(max(s + 0.4, e), 3),
                }
            )

        beats = []
        for phrase in beat_phrases.get(sid, []):
            t = find_phrase(script_words, starts, phrase, aliases)
            beats.append(round(t, 3) if t is not None else None)

        hud = []
        badges = scene.get("hudBadges") or []
        for bi, badge in enumerate(badges):
            ci = int(bi * len(cues) / max(1, len(badges)))
            nxt = int((bi + 1) * len(cues) / max(1, len(badges)))
            start = cues[ci]["start"]
            end = cues[nxt]["start"] if nxt < len(cues) else audio_end + 0.4
            hud.append({"text": badge["text"], "tone": badge["tone"], "start": start, "end": round(end, 3)})

        result[sid] = {
            "audioEnd": round(audio_end, 3),
            "matchRatio": round(ratio, 3),
            "cues": cues,
            "beats": beats,
            "hud": hud,
        }
        print(f"[align] {sid}: match={ratio:.0%} cues={len(cues)} beats={beats} audio_end={audio_end:.2f}s")

    out_path.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(f"[align] Wrote {out_path} (worst match ratio {worst:.0%})")
    if worst < 0.85:
        print("[align] WARNING: low alignment ratio on at least one scene", file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
