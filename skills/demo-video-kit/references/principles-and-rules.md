# Engineering Principles & Rules for Automated Demo Videos

> These rules are for the walkthrough track. For ads, see [creative-ads.md](creative-ads.md).

These nine rules come directly from real production failures and fixes encountered while shipping high-stakes product demo videos. Treat them as hard invariants.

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
- **Music (walkthroughs):** Use **zero background music** by default. This eliminates YouTube Content ID strikes, hackathon disqualifications, and muddy vocal clarity.
- **Optional external image APIs:** If you generate editorial artwork with an external API key, pass the key inline in the shell environment only. Never commit or save API keys inside scripts, `.env` files tracked by git, or docs.

---

## Rule 6: Mandatory Automated & Visual Verification Gate

A clean build exit code does not prove a demo video looks or sounds right. Before shipping any MP4:

1. **Stream audit (`ffprobe`):** Confirm `1920x1080`, `30 fps`, `h264`, `yuv420p`, `aac 48kHz stereo`, and duration below the platform cap.
2. **Jitter audit (PSNR):** Confirm steady live frames score `> 60 dB` between consecutive frames.
3. **Sync audit (Whisper onset):** Measure `cue.start - heard.start` on `scene_01` of the final rendered MP4 (target mean `0.00s` to `+0.18s`).
4. **Visual spot-check:** Extract frames at `t = 0.5s` (video thumbnail/cover), hero reveal Beat 4 (single-line URL), unclipped live modal/popup frames, a transition midpoint into the outro bumper (zero ghosting), and the closing card (single-line URL + readable citations above subtitles). Inspect every extracted PNG for clipped text, dark square icon edges, overlapping overlays, or unintended colors.

---

## Rule 7: Calm Transition Pacing & Clean `fadeblack` Separation

Crossfading bright white UI screenshots directly into dark keynote title cards with `fade` or `smoothleft` produces ugly double-exposure ghosting where white headings collide with tables. Starting the next sentence immediately without breathing room feels rushed and exhausting.

- Always append **`TAIL_BREATH_SEC = 0.45s`** of silent tail padding to the end of every scene before transitioning.
- Use **`fadeblack`** (`XFADE_SEC = 0.55s`) for all scene boundaries so light product screens dip cleanly to obsidian before dark motion cards enter.
- Prepend a **`1.0s` `ChapterStinger`** before the **Outro** as well (not just live scenes), delaying outro narration with exact `adelay=1000|1000` so frame `0` of `OutroCard` locks 1:1 with the narration start while viewers get a comfortable ~`1.45s` breath.
- Keep `apad=pad_dur=1.8` on hook scenes so tail silence never cuts off before the transition completes.

---

## Rule 8: Commercial-First Narrative & Plain-English Acronym Onboarding

Technical judges and everyday viewers both engage faster with a tight product advertisement than a dry feature changelog.

- **Explain core domain acronyms upfront:** Expand and define the central term in plain English in both spoken Beat 1 and frame-0 typography (for example `CAPA: Corrective & Preventive Action` + one-line definition).
- **Lead with benefits and real data, not jargon walls:** Keep verified statistics upfront (`932,791` PRs, `29.5%` defect rate, effective dates), tell viewers *why* it matters in simple sentences, and place low-level API/table/flag names on crisp visual HUD flags and spec strips.
- **Target punchy pacing (`~3:30` to `4:15`):** Tighter narration holds viewer attention and leaves a huge safety buffer under `5:00` competition limits.
- **Always show citations at the end:** When opening with empirical stats or regulations, dedicate `>= 8s` on the closing card to exact DOIs and standard identifiers.

---

## Rule 9: Live Screencast Pre-Audit & Anti-Clipping Gate

Never discover a clipped popover or incomplete live action after a 4-minute final render.

- **Inspect raw `clip_XX.mp4` frames first:** Extract before/after frames from every live capture before invoking `render_hybrid.mjs`.
- **Fix host container clipping at the source:** Small popup iframes clip tables and action buttons. Switch cramped popups to a large modal container in the app manifest, redeploy, and re-record cleanly.
- **Ensure idempotent start states and trim pre-roll:** Reset demo records before starting the visual action (or trim setup pre-roll via FFmpeg `-ss/-t`) so viewers immediately see the clean `Before -> Action -> After` sequence.
- **Match speed clamp to commercial pacing:** Allow live clip `speedRatio` up to `1.70` so faster ad-style narration never cuts off the final click or result state.

---

## Failure-to-Fix Reference Matrix

| Observed Failure | Root Cause | Permanent Mechanical Fix |
| :--- | :--- | :--- |
| Dizzying 1px left/right UI shake | Per-frame `scale=...:eval=frame` + integer `crop` | Static pixel-locked `scale/pad`; verify PSNR `> 60 dB` |
| Subtitles appear before spoken voice | Even duration split or early Whisper onsets | `faster-whisper` forced alignment + `SHIFT = +0.12s` + `adelay=1000` |
| Dark square boxes around 3D icons | Unmasked generated PNG background | `isolation: 'isolate'` + `mixBlendMode: 'screen'` + radial CSS mask |
| Generic "AI slop" cover & pills | Fading from black, `borderRadius: 9999`, teal-on-navy | Branded frame-0 (`opacity: 1`), sharp Swiss callouts & hairline strips |
| Clipped Confluence/host popup iframe | Host `viewportContainer: popup` too narrow | Switch to `viewportContainer: modal` + `viewportSize: large`; pre-audit raw clip |
| Repo URL wraps onto 2 lines | Strip too narrow (`1120px`) without `nowrap` | Widen strip to `1280px`, `flex: 2.25`, `whiteSpace: 'nowrap'` |
| Text ghosts over bright Jira UI | `fade`/`smoothleft` crossfade directly over white UI | `fadeblack` (`0.55s`) at every scene boundary |
| Rushed, breathless scene jumps | Zero tail silence and missing Outro bumper | `TAIL_BREATH_SEC = 0.45s` + `1.0s` Outro `ChapterStinger` |
| Viewers cannot verify stats/sources | Opening stats cited with no closing references | 2-column Citations & Standards panel on Outro Beat 3 (`>= 8s` dwell) |
