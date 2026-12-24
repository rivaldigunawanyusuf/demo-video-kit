---
name: demo-video-kit
description: Produce 1080p product videos locally with Kokoro-82M (Apache-2.0) voiceover, or cut short clips from a long video, in three tracks. Walkthrough - product demo, hackathon pitch or technical walkthrough MP4 with captions, Playwright screen capture and a hybrid Remotion + FFmpeg render. Creative ad - short promo, commercial, launch or teaser film (iklan, promo) with a story, a character, custom illustration, original music, sound effects, large motion and real motion blur. Clips - turn a podcast, talk, webinar or stream into vertical Shorts, Reels or TikToks with captions (clipping, potong video, klip). Use on demand when asked to create, re-render, or upgrade any of these.
license: Apache-2.0
---

# demo-video-kit

Makes finished 1080p product videos on this computer. This page helps you choose; the guides hold the rules. Read only the ones for your track.

## Pick the track

| The user wants | Track | Read | Work in |
| :--- | :--- | :--- | :--- |
| To show how something works: demo, tutorial, pitch, walkthrough | **Walkthrough** (minutes, calm, captions, no music) | [walkthrough.md](references/walkthrough.md), then [visual-design-system.md](references/visual-design-system.md) for the look | `video-studio/` |
| To make people want it: ad, promo, launch, teaser, iklan, "creative", "good motion" | **Creative ad** (20 to 60 seconds, a story, music, big motion) | [creative-ads.md](references/creative-ads.md), then the guide of the style you choose there: [print](references/ad-style-print.md) or [paper](references/ad-style-paper.md) | `video-studio/ad/` |
| Short pieces of a video that already exists: clipping, Shorts, Reels, podcast clips, "potong video" | **Clips** (20 to 60 seconds each, vertical, captions) | [clipping.md](references/clipping.md) | `clips/` in the project |

If it is unclear, ask what the viewer should do afterwards: understand it, or want it. The tracks have different rules on music, captions, style and camera moves, so do not mix them.

For versions, licences, voices or image services, look things up in [tools-tech-and-skills.md](references/tools-tech-and-skills.md).

## Set up

For clips, only run `bash get-helpers.sh` in this skill's folder. The steps below are for the other two tracks.

1. Copy `templates/` from this skill to `<project>/video-studio/`. If that folder exists, look first and never overwrite footage, audio or finished videos.
2. In `video-studio/` run `bash setup.sh ad` or `bash setup.sh walkthrough`. It installs what the track needs, proves that voice, browser and FFmpeg work, and says what is missing. The first time it downloads a voice of 340 MB; if that breaks off, run it again and it continues.
3. If the project already has a `.gitignore` in that folder, make sure it covers `.venv/`, `models`, `node_modules/`, `out/`, `.playwright-auth/`, `.env`, `public/audio/` and `public/footage/`.

## Always

- **Real product, real claims.** Every screen comes from the product, and every figure has a source. Sample names and prices are allowed when you say so.
- **Clear rights** for every sound, picture and font. Kokoro-82M is free for commercial use.
- **Nothing private leaves.** API keys only in the environment of one command. No client names in prompts for image services, and no real customer data on screen.
- **Look before you render.** Stills and short drafts first, because a full render is the slowest way to find a mistake.
- **Plain words** in scripts, titles and documents, without em-dashes.
- **Check the finished file,** not only the preview, and pass every check in your track's guide.

## Deliver

- Save the video where the user looks first, usually directly in their Downloads folder, and give the full path. Never replace an older version without asking.
- Say what it shows, which names and figures are invented, which permissions or credits are needed, and what you could not check. You measured the sound but did not hear it, so ask the user to listen once.
