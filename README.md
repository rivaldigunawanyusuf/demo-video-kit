# demo-video-kit

**100% local, zero-cost, copyright-safe product demo video production kit** powered by **Kokoro-82M ONNX (Apache-2.0)** voiceover, **faster-whisper** verbatim subtitle alignment, **Playwright** 1080p live screen capture, and a **hybrid Remotion + FFmpeg** 30fps motion pipeline.

Built for hackathon submissions, SaaS launch demos, technical walkthroughs, and autonomous AI coding agents that need repeatable, jitter-free, broadcast-mastered MP4 output without paying for cloud TTS licenses or background music.

---

## Quick Navigation

- [Agent Skill (`SKILL.md`)](SKILL.md)
- [Engineering Principles & Rules](docs/PRINCIPLES_AND_RULES.md)
- [Tools, Tech Stack & Companion Skills](docs/TOOLS_TECH_AND_SKILLS.md)
- [Visual Design System ("Precision Swiss Blueprint")](docs/VISUAL_DESIGN_SYSTEM.md)
- [Starter Templates (`templates/`)](templates/)
- [Apache-2.0 License](LICENSE)

---

## Pipeline Architecture

```mermaid
flowchart LR
    A["VO_SCRIPT.json"] --> B["Kokoro-82M ONNX (Apache-2.0)<br/>+ FFmpeg -16 LUFS"]
    B --> C["faster-whisper<br/>Forced Alignment (+0.12s)"]
    D["Playwright 1920x1080<br/>Live Product Capture"] --> E["Hybrid Render<br/>Remotion GPU + FFmpeg"]
    C --> E
    F["Optional Editorial Art<br/>& 3D Icons"] --> E
    E --> G["Final H.264 MP4<br/>+ Automated QA Gate"]
```

1. **Audio-first narration:** Synthesize mastered `-16 LUFS` `48kHz` stereo MP3s locally with Kokoro-82M voice embedding blends (`55% af_bella + 45% af_heart`). Zero recurring API cost and safe for commercial and promotional use.
2. **Verbatim subtitle & beat sync:** Transcribe each MP3 with `faster-whisper` (`base.en` int8) via FFmpeg PCM decoding, align exact script words with pronunciation aliases, and shift cues `+0.12s` so captions never lead the voice.
3. **Pixel-locked 1080p live capture:** Record real product interactions via Playwright (`1920x1080`, `115%` CSS zoom), transcode to 30fps H.264, and preserve manual clips unless `--force` is passed.
4. **Hybrid Remotion + FFmpeg render (~4 min total):** Use Remotion GPU motion (`gl: 'angle'`, `concurrency: 4`) for multi-beat intro/outro scenes and 1.0s chapter bumpers, export transparent PNG overlays, and composite pixel-locked video with FFmpeg `xfade` and exact `adelay=1000` audio alignment.
5. **Automated QA gate:** Assert codec/resolution/duration limits via `ffprobe`, steady-frame consecutive PSNR (`> 60 dB`, zero jitter), subtitle onset lag, and extract spot-check frames including `t = 0.5s`.

---

## Quickstart (Copy into Any Project)

```bash
# 1. Copy starter workspace into your project (keep it gitignored if private)
cp -R templates video-studio
cd video-studio

# 2. Install Python TTS + Whisper alignment inside an isolated venv
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt

# 3. Install Node dependencies (Remotion + Playwright)
npm install
npx playwright install chromium

# 4. Edit src/VO_SCRIPT.json, drop your logo at public/brand/logo.png, then run:
npm run tts          # Synthesize Kokoro-82M Apache-2.0 voiceover + audition samples
npm run align        # Align verbatim Whisper subtitles and beat timestamps
# Record public/footage/clip_02.mp4 .. (or customize scripts/record_playwright.example.mjs)
npm run render       # Build 1920x1080 @ 30fps H.264 MP4 via hybrid Remotion + FFmpeg
npm run audit        # Run ffprobe, PSNR jitter check, and extract spot-check frames
```

Requires **Node.js `>= 22`**, **Python `3.10+`**, and **`ffmpeg` / `ffprobe`** on `PATH`.

---

## How to Invoke This Repo from Any AI Agent

Point your coding agent (Claude Code, Cursor, Codex, Antigravity, etc.) directly at this repository:

> Read `https://raw.githubusercontent.com/rivaldigunawanyusuf/demo-video-kit/main/SKILL.md` and `docs/PRINCIPLES_AND_RULES.md`, scaffold a `video-studio/` workspace from `templates/`, write a crisp technical `VO_SCRIPT.json` for this project, generate local Kokoro-82M voiceover (`af_bella` 55% + `af_heart` 45%), align Whisper captions, record real 1080p product footage via Playwright, render with the hybrid Remotion + FFmpeg pipeline, and pass every `audit_video.mjs` check (zero pills, branded frame-0 cover, zero jitter, subtitles synced).

---

## Repository Structure

```text
.
├── LICENSE                              # Verbatim Apache License 2.0
├── README.md                            # Overview, architecture, and quickstart
├── SKILL.md                             # Reusable AI agent skill definition
├── docs/
│   ├── PRINCIPLES_AND_RULES.md          # Non-negotiable audio, sync, render, and QA laws
│   ├── TOOLS_TECH_AND_SKILLS.md         # Full inventory of tools, libraries, models, and skills
│   └── VISUAL_DESIGN_SYSTEM.md          # "Precision Swiss Blueprint" anti-slop visual rules
└── templates/
    ├── package.json
    ├── requirements.txt
    ├── tsconfig.json
    ├── scripts/
    │   ├── tts_kokoro.py                # Local Kokoro-82M Apache-2.0 blender + mastering
    │   ├── align_captions.py            # faster-whisper forced alignment (+0.12s shift)
    │   ├── record_playwright.example.mjs# 1920x1080 Playwright live capture starter
    │   ├── render_hybrid.mjs            # 30fps hybrid Remotion + FFmpeg compositor
    │   └── audit_video.mjs              # ffprobe, PSNR jitter, sync & frame extractor
    └── src/
        ├── index.ts
        ├── Root.tsx
        ├── VO_SCRIPT.example.json
        └── scenes/
            ├── Subtitle.ts
            ├── HookCoverScene.tsx       # Branded frame-0 cover + 4-beat problem/reveal
            ├── ChapterStinger.tsx       # 1.0s L-bracket chapter bumper
            ├── SceneOverlay.tsx         # Broadcast chapter plate + right-spine telemetry flag
            └── OutroArchitectureScene.tsx # 3-beat architecture, constellation, closing card
```

---

## License

Licensed under the [Apache License 2.0](LICENSE).
