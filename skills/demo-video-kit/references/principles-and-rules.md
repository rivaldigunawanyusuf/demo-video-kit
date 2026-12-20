# Engineering Principles & Rules for Automated Demo Videos

These six rules come directly from real production failures and fixes encountered while shipping high-stakes product demo videos. Treat them as hard invariants.

---

## Rule 1: Audio-First Timing (Never Post-Stretch Narration)

- Always generate and master final voiceover MP3s **before** calculating scene lengths or aligning captions.
- **Never apply FFmpeg `atempo` after Whisper alignment.** Post-stretching shifts every word timestamp and breaks caption and animation beat synchronization.
- If total duration exceeds your target limit (for example `285s` for a `< 5:00` hackathon cap), adjust Kokoro's `--speed` parameter upfront (for example `1.06` -> `1.10`) and re-run `tts_kokoro.py` + `align_captions.py`.

---

## Rule 2: Verbatim Whisper Forced Alignment + Anti-Lead Shift

Evenly splitting caption text across scene durations always drifts out of sync with natural speech pacing. Always align verbatim captions to the actual waveform:

1. **Bypass PyAV bugs:** Decode audio to raw `16 kHz` mono `float32` PCM via `ffmpeg` and pass the `numpy.ndarray` directly to `faster-whisper`.
2. **Phonetic alias normalization:** TTS pronunciation rewrites (such as spelling `CAPA` as `Cappa`) cause Whisper to transcribe the alias. Map aliases back to canonical spelling inside `norm()` so `difflib.SequenceMatcher` hits `>= 89%` match ratio and produces zero `null` beat markers.
3. **Anti-lead shift (`SHIFT = +0.12s`):** Whisper word onsets consistently trigger ~`0.10s` early. Delaying cue start and end times by `+0.12s` ensures captions appear right with the voice instead of running ahead.
4. **Exact audio offset lock:** When a `1.0s` chapter bumper precedes a live clip, delay narration with exactly `adelay=1000|1000` and offset every overlay cue by `1.0 + cue.start`. Keep the top-left chapter plate on its own persistent base overlay so it never flickers between cues.

---

## Rule 3: Hybrid Remotion + FFmpeg Render Architecture

Rendering an entire 4-minute `1920x1080` video through Remotion CLI frame-by-frame takes ~30 minutes on a laptop CPU and wastes work re-encoding static UI screencast frames through Chromium.

Use the hybrid split instead (~4 minutes total):

- **Remotion GPU (`gl: 'angle'`, `concurrency: 4`):** Render animated multi-beat intro, outro, and `1.0s` chapter bumpers as MP4 clips.
- **Remotion `renderStill`:** Render transparent PNG overlays once per caption cue and once for the persistent chapter plate.
- **FFmpeg:** Composite overlays over real Playwright footage, apply `0.35s` `xfade` / `acrossfade`, render a continuous top progress bar (`drawbox`), and encode final H.264 (`+faststart`).

> **Stability note:** Keep `concurrency: 4` for long Remotion renders. `concurrency: 8` can crash headless Chromium mid-render with local server timeout errors.

---

## Rule 4: Pixel-Locked Zero-Jitter Law

Never animate zoom or pan on recorded UI screencasts using per-frame FFmpeg expressions such as `scale=w='iw*(1+0.04*t/D)':eval=frame` combined with integer `crop`. Rounding `x/y/w/h` to integers every frame produces a dizzying 1px left/right horizontal jiggle on dense text and tables.

Instead:
- Use static pixel-locked scaling: `scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=#1D2125`.
- Verify mathematically with consecutive-frame **PSNR** across steady portions of live scenes (`> 60 dB` confirms zero shake).
- Save motion energy for the intro, outro, chapter bumpers, and smooth animated progress bar.

---

## Rule 5: Zero-Cost Commercial-Safe Audio & Clean Rights Hygiene

- **Voiceover:** Default to **Kokoro-82M ONNX (Apache-2.0)** running 100% locally. Blending complementary voices (such as `0.55 * af_bella + 0.45 * af_heart`) with light EQ and compression yields warm, expressive presenter quality with zero subscription cost and zero commercial-licensing ambiguity.
- **Music:** Use **zero background music** by default. This eliminates YouTube Content ID strikes, hackathon disqualifications, and muddy vocal clarity.
- **Optional external image APIs:** If you generate editorial artwork with an external API key, pass the key inline in the shell environment only. Never commit or save API keys inside scripts, `.env` files tracked by git, or docs.

---

## Rule 6: Mandatory Automated & Visual Verification Gate

A clean build exit code does not prove a demo video looks or sounds right. Before shipping any MP4:

1. **Stream audit (`ffprobe`):** Confirm `1920x1080`, `30 fps`, `h264`, `yuv420p`, `aac 48kHz stereo`, and duration below the platform cap.
2. **Jitter audit (PSNR):** Confirm steady live frames score `> 60 dB` between consecutive frames.
3. **Sync audit (Whisper onset):** Measure `cue.start - heard.start` on `scene_01` of the final rendered MP4 (target mean `0.00s` to `+0.18s`).
4. **Visual spot-check:** Extract frames at `t = 0.5s` (video thumbnail/cover), key intro beats, a live scene showing chapter plate + telemetry flag + caption, and the closing card. Inspect every extracted PNG for clipped text, dark square icon edges, overlapping overlays, or unintended colors.
