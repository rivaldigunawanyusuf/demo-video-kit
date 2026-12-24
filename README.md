# demo-video-kit

**An agent skill that makes finished 1080p product videos on your own computer (`v1.5.0`).** It writes, voices, animates, scores and checks two kinds of film: calm product walkthroughs, and short creative ads with a story, a character and original music. No subscriptions, no stock media.

Designed to load **strictly on demand** (zero always-on rule overhead) across **Antigravity**, **Claude Code**, **Codex**, and any `SKILL.md`-compatible agent.

---

## Quick Navigation

- [Agent Skill (`SKILL.md`)](skills/demo-video-kit/SKILL.md)
- [Walkthrough Guide](skills/demo-video-kit/references/walkthrough.md)
- [Creative Ads Guide](skills/demo-video-kit/references/creative-ads.md)
  - [Ad Style: Screen Print](skills/demo-video-kit/references/ad-style-print.md)
  - [Ad Style: Paper World](skills/demo-video-kit/references/ad-style-paper.md)
- [Clips Guide](skills/demo-video-kit/references/clipping.md)
- [Tools, Versions & Licences](skills/demo-video-kit/references/tools-tech-and-skills.md)
- [Visual Design System ("Precision Swiss Blueprint")](skills/demo-video-kit/references/visual-design-system.md)
- [Starter Templates (`templates/`)](skills/demo-video-kit/templates/)
- [Installation (Multi-Agent)](#installation)
- [Changelog](CHANGELOG.md)
- [Apache-2.0 License](LICENSE)

---

## Three Tracks

| Track | For | Looks and sounds like | Start with |
| :--- | :--- | :--- | :--- |
| **Walkthrough** | Demos, pitches, tutorials (minutes) | Calm, captioned, no music, real recordings | `templates/` |
| **Creative ad** | Promos, launches, teasers (20 to 60 seconds) | A story with illustration, original music, effects and motion blur | `templates/ad/` |
| **Clips** (new) | Shorts and Reels from a long video (20 to 60 seconds each) | Vertical, captioned, cut from real footage | `get-helpers.sh` |

**Licence note:** the walkthrough and clips tracks use Remotion, which is free only for teams of up to three people. The ad track does not use it. See [what the licences mean](skills/demo-video-kit/references/tools-tech-and-skills.md#what-these-licences-mean-for-a-finished-video).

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

## Quickstart

You need Node.js 22 or newer, Python 3.10 to 3.13, and FFmpeg. `setup.sh` checks them and installs the rest.

```bash
cp -R skills/demo-video-kit/templates video-studio
cd video-studio
```

### Creative ad

```bash
bash setup.sh ad
cd ad
cp -R examples/paper/. .          # or examples/print/. for the screen print style

npm run voice                     # record the lines in cues.json
npm run sound && npm run draft    # music, effects and a quick preview
npm run review                    # words, pace and scene changes, next to two approved ads
npm run render && npm run check   # the finished film is out/ad.mp4
```

### Walkthrough

```bash
bash setup.sh walkthrough
# write src/VO_SCRIPT.json (start from the example), put your logo at public/brand/logo.png
npm run tts && npm run align      # voice, then captions that follow it
# record your product into public/footage/ (see scripts/record_playwright.example.mjs)
npm run render && npm run audit
```

---

## Usage Prompt

Once installed or symlinked, invoke the skill naturally in any agent session:

> Use `demo-video-kit` to make a 4-minute walkthrough of this project for a competition: real screens, captions, and our logo on the first frame.

For an ad:

> Use `demo-video-kit` to make a creative 45-second ad for this product. Give me three ideas first.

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
│       ├── get-helpers.sh                   # Downloads the helper skills for clips
│       ├── references/
│       │   ├── ad-style-paper.md            # Ad style: pop-up paper world with a hero
│       │   ├── ad-style-print.md            # Ad style: screen print with a vehicle
│       │   ├── clipping.md                  # Clips track: choosing moments, framing, captions, sound
│       │   ├── creative-ads.md              # Creative ad track: story, motion, sound, score card & checks
│       │   ├── tools-tech-and-skills.md     # Every tool: version, job and licence
│       │   ├── visual-design-system.md      # Walkthrough look: "Precision Swiss Blueprint"
│       │   └── walkthrough.md               # Walkthrough track: script, voice, captions, footage, render & checks
│       └── templates/
│           ├── ad/                          # Creative ad starter film and its tools
│           │   ├── brief.md                 # Form for story, scenes, facts and rights
│           │   └── examples/                # Two finished films: paper and print
│           ├── setup.sh                     # Installs and tests one track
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
