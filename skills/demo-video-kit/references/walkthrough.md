# Walkthrough videos

How to make a calm, captioned video that shows how a product works: a demo, a tutorial, a pitch. Every rule comes from a real failure, and the numbers match the scripts in `templates/scripts/`. For an ad, read [creative-ads.md](creative-ads.md) instead.

> The titles are made with Remotion, which is free only for teams of up to three people. For a larger team, see [the licence notes](tools-tech-and-skills.md#what-these-licences-mean-for-a-finished-video) first.

## Order of work

Audio comes first, because everything else takes its length from it.

| Step | What you do | Command |
| :--- | :--- | :--- |
| 1. Script | Write `src/VO_SCRIPT.json` (start from the example file) | |
| 2. Voice | Record and master every scene | `npm run tts` |
| 3. Captions | Match every word to the recorded voice | `npm run align` |
| 4. Footage | Record the real product, then look at every clip | `npm run record` (after you adapt the example) |
| 5. Film | Titles, overlays, footage and sound into one file | `npm run render` |
| 6. Check | Format, shake, stills, then your own eyes and ears | `npm run audit` |

Ask before you replace footage or audio that already exists. Hand-recorded clips are never overwritten without the user's yes.

## 1. Script

- Aim for 3:30 to 4:15. That stays safely under a 5:00 limit and holds attention.
- Lead with what the viewer gains and with real figures, not with a list of features. Say why it matters in plain words.
- Explain the central term or abbreviation in the first sentence, spoken and on screen.
- Table names, flags and endpoints belong on screen in small labels, not in the spoken text.
- Every figure or regulation in the opening gets its source on the closing card, for at least 8 seconds.

## 2. Voice

- Kokoro-82M (Apache-2.0), 55% `af_bella` and 45% `af_heart`, speed 1.06. It runs locally and is free for commercial use.
- Write names and abbreviations the way they sound for the voice. Keep `!` and `?`, they shape the melody.
- `tts_kokoro.py` also cleans and levels each clip (-16 LUFS, peak -1.5 dBTP).
- **Too long? Record again at a higher speed (for example 1.10), then align again.** Never stretch audio after alignment: it moves every word away from its caption.
- No background music by default. It risks copyright claims and covers technical words.

## 3. Captions

- Never spread caption text evenly over a scene. `align_captions.py` finds each word in the recording.
- If a word is spelled differently for the voice, map it back with `--aliases`, or the match fails.
- Every scene needs a match ratio of at least 0.85 and no empty (`null`) beats.
- Captions are shifted 0.12 s later, because the recognised start of a word comes about 0.1 s too early.

## 4. Footage

- Record the real product at 1920x1080 with the page at 115%, and wait 0.8 s before an important click.
- Keep the login in `.playwright-auth/state.json`, which git ignores.
- Put the demo data back to its starting state outside the recording, so the viewer sees before, action, after.
- **Look at frames from every clip before you render.** If a small popup or frame cuts something off, fix that in the product (for example a large window instead of a popup) and record again.
- A clip may be sped up to 1.7 times to fit its narration. If it needs more, cut the waiting parts.

## 5. Film

`render_hybrid.mjs` splits the work. Animated titles are rendered with Remotion, captions become transparent pictures, and FFmpeg puts them over the footage. That takes about 4 minutes instead of 30.

- Follow [visual-design-system.md](visual-design-system.md) for covers, labels, colours and the closing card.
- **Never zoom or pan over recorded screens.** Rounding to whole pixels makes text shake by one pixel. Keep movement for titles, chapter cards and the progress bar.
- Keep `concurrency: 4`. With 8, long renders lose the browser halfway.
- Breathing room: 0.45 s of silence after each scene, a dip to black of 0.55 s between scenes, and a 1.0 s chapter card before each live scene and before the closing. The narration and all captions wait for that card.
- Dip to black, never cross-fade: a white screen mixed with a dark title looks like a double exposure.

## 6. Check

Do not call the video finished until all of these pass:

1. `npm run typecheck`.
2. `npm run audit -- --video=out/demo.mp4 --max-sec=285`: size, 30 fps, h264, yuv420p, 48 kHz stereo and length. It also prints how alike two neighbouring frames are. Read that number yourself: on a still screen it must be above 60 dB, or the picture shakes.
3. The pictures it extracts: the cover at 0.5 s, the main reveal, popups before and after, one scene change, the closing card. Look for cut text, overlaps, dark squares around icons and addresses on two lines.
4. Captions against the voice in the finished file. No script does this: watch at least the first scene with sound. A caption may come up to 0.2 s late, never early.
5. No keys, cookies or other secrets in git.

## What went wrong, and the fix

| What you see | Why | Fix |
| :--- | :--- | :--- |
| Text on screens shakes by one pixel | Zoom rounded to whole pixels on every frame | Fixed scale and padding; the audit measures it |
| Captions come before the voice | Text spread evenly, or early word starts | `align_captions.py` with its 0.12 s shift |
| Dark squares around 3D icons | The black ground of the picture shows | Blend with `screen` and a round mask, see the design guide |
| Cover looks generic | Fade from black, round pills, teal on navy | Logo and title from the first frame, sharp shapes |
| A popup is cut off | The product's own frame is too small | Use a large window there and record again |
| Web address on two lines | The strip is too narrow | 1280 px wide with `white-space: nowrap` |
| Titles show through a white screen | Cross-fade | Dip to black |
| Scenes feel rushed | No silence at the end | 0.45 s of silence and a chapter card |
| Viewers cannot check a claim | Figures without a source | Sources on the closing card for 8 s |
