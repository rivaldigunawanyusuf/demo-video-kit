# Tools, Tech Stack & Companion AI Skills

Complete catalog of every tool, runtime, library, model, and skill behind `demo-video-kit`.

---

## 1. Core Runtimes & Media CLI

| Tool | Recommended Version | Role | License |
| :--- | :--- | :--- | :--- |
| **Node.js** | `>= 22.0.0` | Remotion bundler/renderer, Playwright automation, hybrid orchestrator | MIT |
| **Python** | `3.10` to `3.13` (isolated `.venv`) | Local neural TTS and Whisper forced alignment | PSF |
| **FFmpeg / FFprobe** | Latest stable (`brew install ffmpeg`) | PCM decoding, studio vocal mastering (`-16 LUFS`), `xfade`, H.264 muxing, PSNR jitter check | LGPL/GPL |

---

## 2. Local Neural Voiceover & Subtitle Sync (100% Free & Offline)

| Component | Package / Model | Role | License |
| :--- | :--- | :--- | :--- |
| **Kokoro-82M ONNX** | `kokoro-onnx` + `kokoro-v1.0.onnx` (310 MB) + `voices-v1.0.bin` (27 MB) | Expressive local neural TTS with float32 voice-style embedding blending | **Apache-2.0** |
| **SoundFile + NumPy** | `soundfile`, `numpy` | Blending voice embeddings and writing lossless intermediate WAVs | BSD-3 |
| **faster-whisper** | `faster-whisper` (`base.en`, `int8`, CPU) | Local word-level forced alignment for verbatim captions and animation beat timestamps | **MIT** |

### Recommended Kokoro-82M Voice Recipes

| Character | Embedding Recipe | Suggested Speed | Best For |
| :--- | :--- | :---: | :--- |
| Bright & warm young female (default) | `0.55 * af_bella + 0.45 * af_heart` | `1.06` | Technical product demos, SaaS launches, hackathons |
| Calm warm female | `af_heart` (solo) | `1.04` | Trust/security walkthroughs, executive briefings |
| Crisp energetic female | `af_bella` (solo) | `1.05` | Fast-paced intro hooks and feature showcases |
| Authoritative male | `am_michael` (solo) | `1.04` | Deep architecture explainers |

---

## 3. Live Product Capture

| Tool | Version | Role | License |
| :--- | :--- | :--- | :--- |
| **Playwright** | `^1.51.1` | Automated `1920x1080` Chromium screen capture with CDP or `storageState` auth | Apache-2.0 |
| **Chromium** | Playwright-managed cache | Shared browser for both Playwright recording and Remotion headless rendering | BSD-3 |

Tips:
- Store auth cookies in `.playwright-auth/state.json` (gitignored) and filter strictly to your target app domains.
- Apply `115%` CSS zoom during capture so UI labels remain razor-sharp on YouTube.

---

## 4. Motion Graphics & Compositing

| Package | Version | Role |
| :--- | :--- | :--- |
| **remotion** | `4.0.289` | React-based programmatic 30fps motion primitives (`spring`, `interpolate`, `Sequence`) |
| **@remotion/bundler** | `4.0.289` | Webpack bundling for headless compositions |
| **@remotion/renderer** | `4.0.289` | `renderMedia` (`gl: 'angle'`, `concurrency: 4`) and `renderStill` transparent overlays |
| **React / TypeScript** | `^19.1.0` / `^5.8.3` | Strongly typed reusable scene components and props |

### Creative ad track (`templates/ad/`)

| Tool | Role | License |
| :--- | :--- | :--- |
| **GSAP** | Timeline and easing, driven by film time instead of the clock | Free, own "no charge" license |
| **Playwright + FFmpeg** | Draws every moment and averages up to 16 per frame into motion blur | Apache-2.0, LGPL/GPL |
| **SciPy + NumPy** | Original music (`score.py`), sound effects from scratch, ducking, tempo detection, cut-outs | BSD-3 |
| **CSS 3D (`lib/paper.js`)** | Pop-up paper stage with a hero, no 3D library | Apache-2.0, part of this kit |
| **Bricolage Grotesque** | Starter font, to be replaced with the brand's own | OFL-1.1 |

---

## 5. Optional Bespoke Editorial Artwork & Icons

For high-impact intro/outro hero illustrations and 3D dark-glass icons, you can generate assets with any authorized image model (for example Meta AI `muse-image-2.0`, Google Imagen / Nano Banana, or handcrafted vector art).

**Rules when calling external image APIs:**
- Pass API keys inline in the command environment only (`MODEL_API_KEY="..." python3 ...`). Never persist keys in files or git history.
- Prompt for pure `#000000` black backgrounds on 3D icons with generous dark margin so `mixBlendMode: 'screen'` plus radial CSS masking removes edges cleanly.
- Prompt explicitly against text, letters, numbers, logos, and banned colors in generated images.
- Inspect every generated PNG visually before rendering.
- For ads, `templates/ad/make_art.py` keeps one style across all pictures and `cut_out.py` removes a flat magenta or green ground.
- Prompts leave your machine: keep client names, people and unreleased products out of them.

---

## 6. Complementary AI Agent Skills

When pairing `demo-video-kit` with AI coding agents, these three skills complement it well without bloating any single skill:

| Skill | Contribution |
| :--- | :--- |
| **`craftkit`** | Minimal-diff discipline, verification-first exit gates, direct active prose, zero em-dashes, and secret hygiene |
| **`frontend-design`** | Distinctive non-templated visual direction, disciplined palette/type hierarchy, avoiding cliché SaaS-card/eyebrow defaults |
| **`ui-ux-pro-max`** | Color palette selection, font pairing reference, accessibility contrast checking, and visual consistency |

For ads, these public guides are worth reading for ideas. Nothing in this kit needs them, so ask before installing any:

| Skill | Good for |
| :--- | :--- |
| `heygen-com/hyperframes` (motion graphics, product launch video) | Choreography, pacing and what makes motion feel intended |
| `remotion-dev/skills@remotion-best-practices` | Films built in React with Remotion |
| `lottiefiles/motion-design-skill@motion-design` | Easing, timing and motion principles |
| `coreyhaines31/marketingskills@video` | Hooks, offers and calls to action |
