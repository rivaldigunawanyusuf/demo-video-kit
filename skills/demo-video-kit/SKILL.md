---
name: demo-video-kit
description: Produce 1080p product videos locally with Kokoro-82M (Apache-2.0) voiceover, in two tracks. Walkthrough - product demo, hackathon pitch or technical walkthrough MP4 with captions, Playwright screen capture and a hybrid Remotion + FFmpeg render. Creative ad - short promo, commercial, launch or teaser film (iklan, promo) with a story, a character, custom illustration, original music, sound effects, large motion and real motion blur. Use on demand when asked to create, re-render, or upgrade any of these.
license: Apache-2.0
---

# demo-video-kit Agent Skill

## Pick the track first

| The user wants | Track | Follow |
| :--- | :--- | :--- |
| To show how something works: demo, tutorial, pitch, walkthrough | **Walkthrough** | The 6 stages below |
| To make people want it: ad, promo, launch film, teaser, "creative", "good motion" | **Creative ad** | [references/creative-ads.md](references/creative-ads.md) with `templates/ad/` |

If it is unclear, ask what the viewer should do after watching: understand it (walkthrough) or want it (ad).

**In a creative ad, these walkthrough rules do not apply:** no background music, the Precision Swiss Blueprint style, mandatory captions, and the ban on camera moves over the interface. **These always apply:** real product and real claims only, clear rights for every sound and picture, API keys in the environment only, no real customer data, and no delivery before the checks pass.

The rest of this file is the walkthrough track. Follow its exact 6-stage pipeline, and consult the bundled references only as needed:

- [references/principles-and-rules.md](references/principles-and-rules.md) (audio-first, sync, hybrid render, jitter, rights, QA invariants)
- [references/tools-tech-and-skills.md](references/tools-tech-and-skills.md) (runtimes, Kokoro voice recipes, libraries, companion skills)
- [references/visual-design-system.md](references/visual-design-system.md) ("Precision Swiss Blueprint" anti-slop rules and CSS recipes)
- [references/creative-ads.md](references/creative-ads.md) (creative ad track: story, motion, scene changes, music, checks, failure table)
- [references/ad-style-paper.md](references/ad-style-paper.md) (ad style: pop-up paper world with a hero that has a face)

## Stage 1: Scaffold Isolated Workspace
1. Copy `templates/` (inside this skill directory) into `<project>/video-studio/` and ensure `.venv/`, `models/`, `node_modules/`, `out/`, `.playwright-auth/`, `.env`, `public/audio/`, and `public/footage/` are gitignored.
2. Verify `node` (`>= 22`), Python `3.10` to `3.13` (`kokoro-onnx` does not install on newer versions), `ffmpeg`, and `ffprobe` exist on `PATH`.
3. Create `.venv` and install `requirements.txt` (`kokoro-onnx`, `soundfile`, `faster-whisper`, `numpy`, `scipy`, `pillow`).
4. Run `npm install` and install Playwright Chromium.

## Stage 2: Audio-First Narration (`scripts/tts_kokoro.py`)
1. Write crisp, **commercial-style English narration** in `src/VO_SCRIPT.json` targeting `~3:30` to `4:15` total (strictly below the platform limit, for example `<= 285s` for a `< 5:00` hackathon cap). Lead with benefits and clear outcomes, define any specialized domain acronym in plain English on first mention (both spoken and on frame 0), keep verified real data upfront, and push dense technical identifiers into on-screen telemetry flags and spec strips instead of overloading spoken sentences.
2. Default to **Kokoro-82M ONNX (Apache-2.0)** for zero-cost commercial-safe audio. Recommended expressive female presenter blend: `0.55 * af_bella + 0.45 * af_heart` at `speed=1.06`.
3. Normalize acronyms and product names phonetically for Kokoro before synthesis while preserving `!` and `?` punctuation for natural intonation.
4. Master every clip through FFmpeg: `silenceremove`, `highpass=f=75`, presence EQ (`3200Hz` `+1.8dB`, treble `+1.5dB`), gentle compression (`2.2:1`), and `loudnorm=I=-16:TP=-1.5:LRA=11` at `48kHz` stereo `192kbps` MP3.
5. **Rule:** Never apply `atempo` after Whisper alignment. If total duration exceeds target budget, re-run TTS at a slightly higher `--speed` (for example `1.10`) before alignment.
6. **Zero background music** by default to prevent copyright claims and keep technical narration intelligible.

## Stage 3: Verbatim Subtitle & Beat Alignment (`scripts/align_captions.py`)
1. Decode each scene MP3 using `ffmpeg` to raw 16 kHz mono `float32` PCM (avoids PyAV version mismatches).
2. Transcribe with `faster-whisper` (`base.en`, `compute_type="int8"`, `word_timestamps=True`).
3. Align verbatim `VO_SCRIPT.json` words using `difflib.SequenceMatcher`, mapping phonetic aliases (for example `cappa` -> `capa`) back to canonical script spelling.
4. Apply `SHIFT = +0.12s` to cue starts and ends so captions never appear ahead of spoken audio.
5. Verify every scene reports `matchRatio >= 0.85` and zero `null` beat markers.

## Stage 4: Real Live Footage (`scripts/record_playwright.example.mjs`)
1. Record genuine `1920x1080` product interactions via Playwright (`storageState` auth kept in gitignored `.playwright-auth/state.json`).
2. Apply `115%` CSS zoom so UI typography remains legible on YouTube; pause `0.8s` before important clicks.
3. Transcode WebM recordings to `1920x1080 @ 30fps` H.264 (`yuv420p`, `-an`).
4. **Live UI pre-audit rule:** Extract and inspect before/after frames of every recorded `clip_XX.mp4` **before** running the final render. If a host popover or iframe clips content, fix the app viewport container at the source (for example switch a small popup to a large modal) and re-record. Reset starting state idempotently outside the capture window or trim setup pre-roll so live transitions hit cleanly on cue.
5. **Preservation rule:** Never overwrite manually recorded `public/footage/clip_XX.mp4` files unless `--force` is explicitly passed.

## Stage 5: Visual System & Hybrid Render (`scripts/render_hybrid.mjs`)
1. Follow **Precision Swiss Blueprint** rules ([references/visual-design-system.md](references/visual-design-system.md)):
   - Branded **frame-0 cover**: product logo, wordmark, plain-English acronym definition (3-line Swiss Left-Spine Callout), and repository URL visible at `opacity: 1` from frame `0` (never fade Beat 1 in from black).
   - **Single-line repository URL on all 3 anchor covers** (frame-0 cover, hero reveal Beat 4, and closing card): enforce `whiteSpace: 'nowrap'` and give the spec strip wide column room (`width: 1280px`, `flex: 2.25`) so URLs never wrap onto 2 lines.
   - **Closing citations & references panel:** Whenever the opening cites studies or standards, render a clean 2-column **Empirical Research & Standards** panel on the closing card with `paddingBottom >= 92px` above subtitles and `>= 8s` dwell time.
   - **Zero rounded capsule pills** (`borderRadius: 9999`) on text badges, chapter markers, or footer metadata. Use **Swiss Left-Spine Callouts**, **Architectural Hairline Spec Strips**, **rectangular broadcast chapter plates**, and **sharp right-spine telemetry flags**.
   - Avoid cliché translucent dark-teal/emerald/mint-on-navy color palettes; use disciplined Obsidian (`#080D18`), Slate (`rgba(15,23,42,0.92)`), Cobalt (`#0C66E4`/`#60A5FA`/`#93C5FD`), Platinum (`#CBD5E1`), Indigo (`#818CF8`), Gold (`#F59E0B`), and Crimson (`#EF4444`).
   - Blend dark-background 3D icons seamlessly using `isolation: 'isolate'`, `mixBlendMode: 'screen'`, and `radial-gradient(circle at 50% 50%, #000 48%, transparent 72%)`.
   - Zero em-dashes in scripts, captions, overlays, or docs.
2. Render true 30fps GPU (`gl: 'angle'`, `concurrency: 4`) Remotion motion **only** for animated intro, outro, and `1.0s` chapter bumpers. Avoid `concurrency: 8` on long compositions to prevent local server timeouts.
3. Render transparent PNG overlays with `renderStill` (one persistent base layer for the chapter plate, plus one layer per timed subtitle cue).
4. Composite live footage in FFmpeg using **static pixel-locked `scale` + `pad` ONLY** (never per-frame `scale=...:eval=frame` or integer `crop` zoom, which introduces 1px jitter). Allow live clip `speedRatio` up to `1.70` so tighter commercial narration never truncates live demo payoffs.
5. Add **`TAIL_BREATH_SEC = 0.45`** silent breathing room at the end of every scene, delay live and outro narration with exact `adelay=1000|1000` matching `STINGER_SEC = 1.0` (including a `1.0s` `ChapterStinger` before the Outro), stitch every scene with **`0.55s` `fadeblack`** transitions (eliminating bright-UI-over-dark-card ghosting), and draw a smooth continuous cobalt progress bar along the top edge.

## Stage 6: Mandatory Verification Gate (`scripts/audit_video.mjs`)
Do NOT report the video complete until every check below passes:
1. `npx tsc --noEmit` exits `0`.
2. `ffprobe` confirms `1920x1080`, `30 fps`, `h264`, `yuv420p`, `aac 48kHz stereo`, and duration below the target cap.
3. Steady-frame consecutive PSNR check on live screencast scenes reports `> 60 dB` (proving zero jitter).
4. Whisper cue-minus-voice onset check confirms captions do not lead spoken audio (target mean `0.00s` to `+0.18s`).
5. Extract and visually inspect spot-check frames including `t = 0.5s` (branded cover + acronym definition + repo URL), hero reveal Beat 4 (single-line URL), unclipped before/after live modal/popup frames, a clean `fadeblack` + outro bumper transition (zero ghosting), and the closing card (single-line URL + readable citations cleared above subtitles).
6. Confirm zero temporary API keys, zero personal cookies, and zero unignored secrets exist in git.
