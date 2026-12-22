#!/usr/bin/env bash
# Prepares this video-studio/ folder for one track and proves that every tool works. Safe to run again.
#   ./setup.sh ad
#   ./setup.sh walkthrough
set -euo pipefail
cd "$(dirname "$0")"
case "${1:-}" in ad) DIR=ad ;; walkthrough) DIR=. ;; *) echo "Usage: ./setup.sh ad | walkthrough"; exit 1 ;; esac
stop() { echo "STOP  $1"; exit 1; }
have() { command -v "$1" >/dev/null 2>&1; }

# ---------- what has to be on the computer already ----------
have node || stop "Node 22 or newer is missing: https://nodejs.org"
[ "$(node -p 'parseInt(process.versions.node)')" -ge 22 ] || stop "Node $(node --version) is too old, 22 or newer is needed"
have ffmpeg && have ffprobe || stop "FFmpeg is missing. On a Mac: brew install ffmpeg"
ffmpeg -hide_banner -encoders 2>/dev/null | grep -c libx264 >/dev/null || stop "This FFmpeg cannot write H.264 (libx264)"
FILTERS="$(ffmpeg -hide_banner -filters 2>/dev/null)"
for f in tmix loudnorm ebur128 signalstats xfade; do grep -q " $f " <<<"$FILTERS" || stop "This FFmpeg has no \"$f\" filter. Install the full version"; done

# ---------- git must never see the big or private files ----------
[ -f .gitignore ] || printf '%s\n' .venv/ models node_modules/ out/ .playwright-auth/ .env public/audio/ public/footage/ > .gitignore

# ---------- Python: the voice does not install on 3.14 or newer ----------
if [ ! -x .venv/bin/python ]; then
  PY=""
  for v in 3.12 3.13 3.11 3.10; do have "python$v" && { PY="python$v"; break; }; done
  if [ -n "$PY" ]; then "$PY" -m venv .venv
  elif have uv; then uv venv --quiet --seed --python 3.12 .venv
  else stop "Python 3.10 to 3.13 is missing. On a Mac: brew install python@3.12"; fi
fi
.venv/bin/python -c 'import sys; sys.exit(not (3, 10) <= sys.version_info[:2] <= (3, 13))' || stop ".venv uses $(.venv/bin/python --version), but 3.10 to 3.13 is needed. Remove .venv and run this again"
.venv/bin/python -m pip install --quiet --disable-pip-version-check -r requirements.txt

# ---------- the voice model (340 MB) is shared by all projects ----------
SHARED="${XDG_CACHE_HOME:-$HOME/.cache}/demo-video-kit/models"
if [ ! -e models ]; then mkdir -p "$SHARED"; ln -s "$SHARED" models; fi
.venv/bin/python - <<'PY'
import sys
from pathlib import Path
sys.path.insert(0, "scripts")
from tts_kokoro import KOKORO_MODEL_URL, KOKORO_VOICES_URL, download_file
download_file(KOKORO_MODEL_URL, Path("models/kokoro-v1.0.onnx"))
download_file(KOKORO_VOICES_URL, Path("models/voices-v1.0.bin"))
from kokoro_onnx import Kokoro
audio, rate = Kokoro("models/kokoro-v1.0.onnx", "models/voices-v1.0.bin").create("Ready.", voice="af_heart", lang="en-us")
assert len(audio) > rate / 5, "the voice made no sound"
PY

# ---------- browser ----------
(cd "$DIR" && npm install --silent --no-fund --no-audit)
OPEN='import("playwright").then(async ({ chromium: c }) => { const b = await c.launch().catch(() => c.launch({ channel: "chrome" })); console.log(b.version()); await b.close(); })'
BROWSER="$(cd "$DIR" && node -e "$OPEN" 2>/dev/null)" || { (cd "$DIR" && npx playwright install chromium); BROWSER="$(cd "$DIR" && node -e "$OPEN")"; }

echo "Ready for: $1"
echo "  Node $(node --version), $(ffmpeg -version | awk 'NR==1{print "FFmpeg", $3}'), $(.venv/bin/python --version), browser $BROWSER"
.venv/bin/python - <<'PY'
from importlib.metadata import version
print("  " + ", ".join(f"{p} {version(p)}" for p in ("kokoro-onnx", "faster-whisper", "onnxruntime", "numpy", "scipy", "pillow")))
PY
