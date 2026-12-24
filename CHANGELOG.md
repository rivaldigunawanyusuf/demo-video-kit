# Changelog

All notable changes to `demo-video-kit` are documented in this file.

## [Unreleased]

### Added
- **Clips track**: `references/clipping.md`, for short vertical clips from a long video. First version, captions are not proven on a real clip yet.
- `get-helpers.sh` downloads ffmpeg-skill and two Remotion skills at fixed versions into the kit's cache folder. They load only when the clips guide asks for them.

## [1.5.0] - 2026-12-22

### Added
- **A bar to reach**: `npm run review` measures a film against two approved ads before the full render. It reads every text from the pixels (hidden, cut off, too short, too small, too pale), checks pace, voice and scene changes, and draws the three sheets that people have to look at. `references/creative-ads.md` explains the numbers and adds a score card with 10 questions.
- **Screen print ad style**, complete: `references/ad-style-print.md`, the parts in `templates/ad/lib/print.js` (vehicle with rolling wheels, endless streets, five ways for a word to land, dives, four seams, growing card, pointer) and a finished 29-second film with its own story and score in `templates/ad/examples/print/`.
- **`templates/setup.sh`**: prepares either track with one command, proves that voice, browser and FFmpeg work, and shares the 340 MB voice model between projects.
- `templates/ad/brief.md`: a form for story, scenes, facts and rights.
- Five more failures with their fixes.
- `lib/motion.js`: easing, keyframes, hops and the stop-motion clock, shared by all ad styles.

### Changed
- **Every rule has one home.** `SKILL.md` only picks the track and holds the rules both tracks share (half as long as before). The walkthrough rules, which were written twice with different numbers, are now in `references/walkthrough.md`.
- `references/tools-tech-and-skills.md` lists every tool with the tested version, its job, its licence and its source, and says what the licences mean for a finished video.
- `check.py` compares voice and sound only where words are, and only reports noise that lasts as long as a syllable. Bass drums no longer count as covered speech.

### Fixed
- The voice download continues after a broken connection instead of starting again at zero.
- Documented that **Remotion is free only for teams of up to three people**. The walkthrough track uses it, the ad track does not.

## [1.4.0] - 2026-12-22

### Added
- **Paper world ad style**: `references/ad-style-paper.md`, the 3D stage in `templates/ad/lib/paper.js` (cut-outs that swing up, standing letters, a hero with a face, cloud scene change) and a finished 10-second film in `templates/ad/examples/paper/`.
- **Original music**: `score.py` plays a score written in `cues.json`, so an ad no longer needs a licensed song. `npm run sound` runs it first.
- New rules in `references/creative-ads.md`: open with a life, ask then answer in the same order, let a real product output move the story, end where you began, two clocks for characters, whole-frame tempo, silence before the turn, labelled sample figures, delivery straight to where the person looks.
- Eight more real failures with their fixes.
- `render.mjs --resume`, and a second and third try in a fresh browser when a page hangs.
- `voice.py`: exact pronunciation for names through `say`.
- `cut_out.py`: green grounds, and `--row` for several poses in one picture.

### Fixed
- 3D scenes lost parts of large pieces, because Chrome drew them without the graphics card. This also makes rendering faster.
- `sheet.mjs` waited 30 seconds after its work was done. Four stills now take about 1 second instead of 31.

## [1.3.0] - 2026-12-22

### Added
- **Creative ad track** next to the walkthrough track, with a track choice at the top of `SKILL.md`.
- `references/creative-ads.md`: order of work, story, truth, look, motion, scene changes, words on screen, product screens, voice, music and effects, final checks, and a table of real failures with their fixes.
- `templates/ad/`: a working 10-second starter ad and its tools. One `cues.json` holds all times for picture, sound and checks.
  - `sheet.mjs` (contact sheets, scene changes, phone width), `render.mjs` (quick draft, motion blur from up to 16 moments per frame, `--only` for late fixes).
  - `beats.py` (tempo and first beat), `voice.py` (one file per line, warns about collisions), `sound.py` (effects made from scratch, ducking, loudness).
  - `shoot.mjs` (sharp captures of real UI with exact positions), `make_art.py` and `cut_out.py` (one-style illustrations with transparent backgrounds).
  - `check.py` (format, loudness, black or frozen pictures, and whether each spoken line is understandable in the final mix).

### Fixed
- Python requirement corrected to `3.10` to `3.13`. `kokoro-onnx` does not install on newer versions.

## [1.2.0] - 2026-12-20

### Added
- Codified 3 new hard engineering rules in `references/principles-and-rules.md` (now 9 rules total):
  - **Rule 7:** Calm transition pacing (`TAIL_BREATH_SEC = 0.45s`, `0.55s` `fadeblack` transitions eliminating UI ghosting, `1.0s` Outro `ChapterStinger`, `adelay=1000|1000`).
  - **Rule 8:** Commercial-first storytelling, plain-English acronym definition upfront, verified data lead, and closing citations panel (`>= 8s` dwell).
  - **Rule 9:** Live screencast pre-audit & anti-clipping gate (fixing cramped popup containers at the source, idempotent start states, pre-roll trimming, `speedRatio <= 1.70`).
- Added a **Failure-to-Fix Reference Matrix** documenting every resolved demo-video failure mode and its permanent mechanical fix.
- Updated `references/visual-design-system.md` with persistent single-line repo URL rules (`width: 1280px`, `whiteSpace: 'nowrap'`), 3-line frame-0 acronym callouts, 2-column closing citations panel, and `440px` constellation cards.
- Synced `SKILL.md` and all starter templates (`render_hybrid.mjs`, `HookCoverScene.tsx`, `OutroArchitectureScene.tsx`, `VO_SCRIPT.example.json`) 1:1 with `v1.2.0`.

## [1.1.0] - 2026-12-20

### Changed
- Adopted standard multi-agent skill and plugin layout compatible with `npx skills add`, Antigravity, Claude Code, and Codex:
  - Moved `SKILL.md` to `skills/demo-video-kit/SKILL.md`.
  - Moved playbooks into `skills/demo-video-kit/references/`.
  - Moved starter workspace into `skills/demo-video-kit/templates/`.
- Kept zero always-on `rules/` files so the skill loads strictly on demand via progressive disclosure.

### Added
- `plugin.json` and `.claude-plugin/plugin.json` dual plugin manifests (`v1.1.0`).
- Neutral geometric brand emblem at `assets/logo.svg`.
- Multi-agent installation and symlink guide in `README.md`.

## [1.0.0] - 2026-12-20

### Added
- Initial release with `SKILL.md`, engineering principles, tools/skills catalog, Precision Swiss Blueprint visual design system, and reusable templates for Kokoro-82M (Apache-2.0) TTS, `faster-whisper` forced alignment, Playwright 1080p capture, hybrid Remotion + FFmpeg 30fps rendering, and automated MP4 QA audits.
