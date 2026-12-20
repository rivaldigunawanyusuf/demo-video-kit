# Changelog

All notable changes to `demo-video-kit` are documented in this file.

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
