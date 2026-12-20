# Changelog

All notable changes to `demo-video-kit` are documented in this file.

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
