# demo-video-kit

**100% local, zero-cost, copyright-safe product demo and creative ad video production skill & plugin (`v1.4.0`)** powered by **Kokoro-82M ONNX (Apache-2.0)** voiceover, **faster-whisper** verbatim subtitle alignment, **Playwright** 1080p live screen capture, and a **hybrid Remotion + FFmpeg** 30fps motion pipeline.

Designed to load **strictly on demand** (zero always-on rule overhead) across **Antigravity**, **Claude Code**, **Codex**, and any `SKILL.md`-compatible agent.

---

## Quick Navigation

- [Agent Skill (`SKILL.md`)](skills/demo-video-kit/SKILL.md)
- [Walkthrough Guide](skills/demo-video-kit/references/walkthrough.md)
- [Creative Ads Guide](skills/demo-video-kit/references/creative-ads.md)
- [Ad Style: Paper World](skills/demo-video-kit/references/ad-style-paper.md)
- [Tools, Tech Stack & Companion Skills](skills/demo-video-kit/references/tools-tech-and-skills.md)
- [Visual Design System ("Precision Swiss Blueprint")](skills/demo-video-kit/references/visual-design-system.md)
- [Starter Templates (`templates/`)](skills/demo-video-kit/templates/)
- [Installation (Multi-Agent)](#installation)
- [Changelog](CHANGELOG.md)
- [Apache-2.0 License](LICENSE)

---

## Two Tracks

| Track | For | Looks and sounds like | Start with |
| :--- | :--- | :--- | :--- |
| **Walkthrough** | Demos, pitches, tutorials (minutes) | Calm, captioned, no music, real recordings | `templates/` |
| **Creative ad** | Promos, launches, teasers (20 to 60 seconds) | A story with illustration, music, effects and motion blur | `templates/ad/` |

---

## Pipeline Architecture (Walkthrough)

```mermaid
flowchart LR
    A["VO_SCRIPT.json"] --> B["Kokoro-82M ONNX (Apache-2.0)<br/>+ FFmpeg -16 LUFS"]
    B --> C["faster-whisper<br/>Forced Alignment (+0.12s)"]
    D["Playwright 1920x1080<br/>Live Product Capture"] --> E["Hybrid Render<br/>Remotion GPU + FFmpeg"]
    C --> E
    F["Optional Editorial Art<br/>& 3D Icons"] --> E
    E --> G["Final H.264 MP4<br/>+ Automated QA Gate"]
```

---

## Installation

`demo-video-kit` ships **no always-on `rules/AGENTS.md`**, so it stays completely idle until you explicitly ask to create, re-render, or audit a product demo video.

### Agent Skills CLI (Universal)

```bash
npx skills add rivaldigunawanyusuf/demo-video-kit
```

### Antigravity Plugin CLI

```bash
agy plugin install https://github.com/rivaldigunawanyusuf/demo-video-kit
```

### Manual On-Demand Symlinks (Shared Across Claude Code, Codex & Antigravity)

Clone the repository once, then link `skills/demo-video-kit` into your central skills directory and each agent:

```bash
git clone https://github.com/rivaldigunawanyusuf/demo-video-kit.git

# Central shared skill folder
ln -sfn "$(pwd)/demo-video-kit/skills/demo-video-kit" ~/.agents/skills/demo-video-kit

# Claude Code, Codex, and Antigravity (all on-demand)
ln -sfn ../../.agents/skills/demo-video-kit ~/.claude/skills/demo-video-kit
ln -sfn ../../.agents/skills/demo-video-kit ~/.codex/skills/demo-video-kit
ln -sfn ../../../.agents/skills/demo-video-kit ~/.gemini/config/skills/demo-video-kit
```

To update later, run `git pull --ff-only origin main` inside your clone.

---

## Quickstart (Copy Template into Any Project)

```bash
# 1. Copy starter workspace into your project (keep it gitignored if private)
cp -R skills/demo-video-kit/templates video-studio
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

Requires **Node.js `>= 22`**, **Python `3.10` to `3.13`**, and **`ffmpeg` / `ffprobe`** on `PATH`.

### Quickstart: Creative Ad

```bash
# After steps 1 and 2 above:
cd ad
npm install
npx playwright install chromium

npm run voice                                # Record the lines in cues.json
npm run sheet -- out/a.jpg 4 --every 0.7     # Look at stills of the whole film
npm run sound && npm run draft               # Music, effects and a quick preview
npm run render && npm run check              # Final file in out/ad.mp4
```

For a pop-up paper world with a character and its own music, run `cp -R examples/paper/. .` before `npm run voice`.

---

## Usage Prompt

Once installed or symlinked, invoke the skill naturally in any agent session:

> Use `demo-video-kit` to build a `< 5:00` 1080p product demo video for this project using local Kokoro-82M (Apache-2.0) narration (`af_bella` 55% + `af_heart` 45%), Whisper-aligned verbatim captions, Playwright live screen captures, branded frame-0 cover, zero rounded capsule pills, pixel-locked zero-jitter footage, and the `audit_video.mjs` gate.

For an ad:

> Use `demo-video-kit` to make a creative 45-second ad for this product: one story, one object that carries it, custom illustrations, music, and the real interface.

---

## Repository Structure

```text
.
├── .claude-plugin/
│   └── plugin.json                          # Claude Code plugin manifest
├── assets/
│   └── logo.svg                             # Neutral plugin emblem
├── skills/
│   └── demo-video-kit/
│       ├── SKILL.md                         # On-demand agent skill specification
│       ├── references/
│       │   ├── ad-style-paper.md            # Ad style: pop-up paper world with a hero
│       │   ├── creative-ads.md              # Creative ad track: story, motion, sound & checks
│       │   ├── tools-tech-and-skills.md     # Full catalog of tools, models & skills
│       │   ├── visual-design-system.md      # Walkthrough look: "Precision Swiss Blueprint"
│       │   └── walkthrough.md               # Walkthrough track: script, voice, captions, footage, render & checks
│       └── templates/
│           ├── ad/                          # Creative ad starter film and its tools
│           │   └── examples/paper/          # Second starter: paper world with original music
│           ├── package.json
│           ├── requirements.txt
│           ├── tsconfig.json
│           ├── scripts/
│           │   ├── tts_kokoro.py            # Local Kokoro-82M Apache-2.0 blender + mastering
│           │   ├── align_captions.py        # faster-whisper forced alignment (+0.12s shift)
│           │   ├── record_playwright.example.mjs
│           │   ├── render_hybrid.mjs        # 30fps hybrid Remotion + FFmpeg compositor
│           │   └── audit_video.mjs          # ffprobe, PSNR jitter, sync & frame extractor
│           └── src/
│               ├── index.ts
│               ├── Root.tsx
│               ├── VO_SCRIPT.example.json
│               └── scenes/
│                   ├── Subtitle.ts
│                   ├── HookCoverScene.tsx
│                   ├── ChapterStinger.tsx
│                   ├── SceneOverlay.tsx
│                   └── OutroArchitectureScene.tsx
├── CHANGELOG.md
├── LICENSE                                  # Verbatim Apache License 2.0
├── README.md
└── plugin.json                              # Primary plugin manifest
```

---

## License

Licensed under the [Apache License 2.0](LICENSE).
