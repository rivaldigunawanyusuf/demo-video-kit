# Tools and technology

What the kit is made of: every tool, what it does, which version was tested, and its licence. How to use them is in [walkthrough.md](walkthrough.md) and [creative-ads.md](creative-ads.md).

`bash setup.sh ad` or `bash setup.sh walkthrough` installs and tests everything on this page that a track needs.

## How a film is made

**Creative ad** (`templates/ad/`)

```mermaid
flowchart LR
    B["brief.md<br/>story"] --> Q["cues.json<br/>all times"]
    Q --> V["voice.py<br/>Kokoro"]
    Q --> M["score.py, sound.py<br/>SciPy"]
    S["shoot.mjs<br/>Playwright"] --> F
    A["make_art.py, cut_out.py<br/>image service, Pillow"] --> F
    Q --> F["film.html, film.js<br/>CSS, SVG, GSAP"]
    F --> R["review.mjs<br/>words and pace"]
    R --> N["render.mjs<br/>Chrome and FFmpeg"]
    V --> N
    M --> N
    N --> C["check.py<br/>Whisper, FFmpeg"]
```

**Walkthrough** (`templates/`): Kokoro voice, Whisper captions, Playwright recordings, Remotion titles, FFmpeg puts them together.

Everything runs on this computer. Only the image service, if you use one, is on the internet.

## What has to be on the computer

| Tool | Needed | Tested with | Licence |
| :--- | :--- | :--- | :--- |
| Node.js | 22 or newer | 26.15 | MIT |
| Python | 3.10 to 3.13. The voice does not install on 3.14 or newer | 3.12.16 | PSF |
| FFmpeg, ffprobe | with `libx264`, `tmix`, `loudnorm`, `signalstats` | 9.1 (Homebrew) | GPL in this build |
| Chrome or Playwright's Chromium | either one | Chrome 159 | Chrome: Google's terms, Chromium: BSD-3 |

Tested on an Apple M4 with 16 GB. No separate graphics card is needed. Room on the disk: about 340 MB for the voice, 150 MB for Whisper, and 1 to 2 GB per project while you work.

## Creative ad

| Step | Tool | Tested with | What it does here | Licence |
| :--- | :--- | :--- | :--- | :--- |
| Film | HTML, CSS, SVG | | Every picture is a web page drawn for one moment `t` | |
| Film | `lib/motion.js`, `lib/print.js`, `lib/paper.js` | | Movement and the two built styles, no other library | Apache-2.0, this kit |
| Film | [GSAP](https://gsap.com) | 3.15.1 | Timeline in the plain starter. The two example films do not need it | [Free "no charge" licence](https://gsap.com/community/standard-license/), not open source |
| Film | [Bricolage Grotesque](https://fontsource.org/fonts/bricolage-grotesque) | 5.3.2 | Starter font, replace it with the brand's | OFL-1.1 |
| Product | [Playwright](https://playwright.dev) | 1.66.1 | Sharp captures of the real screens; also opens the film for every tool below | Apache-2.0 |
| Pictures | [Pillow](https://python-pillow.org), NumPy, SciPy | 13.0, 2.5, 1.18 | Cut-outs with clean edges | MIT-CMU, BSD-3, BSD-3 |
| Voice | [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) through [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx) | v1.0, 0.6.1 | English voices without internet | Apache-2.0 (model), MIT (code) |
| Voice | [ONNX Runtime](https://onnxruntime.ai) | 1.32 | Runs the voice model | MIT |
| Voice | phonemizer, [eSpeak NG](https://github.com/espeak-ng/espeak-ng) | 3.6 | Turns spelling into sounds, installed with kokoro-onnx | GPL-3.0 |
| Sound | NumPy, SciPy, [SoundFile](https://github.com/bastibe/python-soundfile) | 0.14 | Music, effects and the mix, calculated from nothing | BSD-3 |
| Render | Chrome and FFmpeg | | Up to 16 pictures per frame become motion blur | as above |
| Check | [faster-whisper](https://github.com/SYSTRAN/faster-whisper) with `base.en` | 1.2.1 | Writes down what it hears, to test whether people can | MIT |

## Walkthrough

| Tool | Version in `package.json` | What it does here | Licence |
| :--- | :--- | :--- | :--- |
| [Remotion](https://www.remotion.dev) | 4.0.289 | Animated titles and captions as pictures | **[Free only for individuals and companies of up to 3 people](https://www.remotion.dev/docs/license).** Larger companies buy a licence |
| React, TypeScript | 19.1, 5.8 | The scenes for Remotion | MIT, Apache-2.0 |
| Playwright | 1.51 or newer | Records the real product | Apache-2.0 |
| Kokoro, faster-whisper, FFmpeg | as above | Voice, captions, cutting and sound | as above |

## Clips

`get-helpers.sh` downloads these at fixed versions into `~/.cache/demo-video-kit/skills/`. They are not part of this repository.

| Helper | What it does here | Licence |
| :--- | :--- | :--- |
| [ffmpeg-skill](https://github.com/kajisho5/ffmpeg-skill) 4.40.44 | Cuts, 9:16, pauses, loudness, checks | MIT |
| [remotion-captions, remotion-best-practices](https://github.com/remotion-dev/skills) 4.0.551 | Animated captions | None stated in the repository, so never copy these files into this kit |
| faster-whisper with `large-v3-turbo` | Transcript with a time for every word. 29 seconds of sound took 13 seconds on an M4 | MIT |

## What these licences mean for a finished video

- You may sell a film made with these tools. Kokoro, Whisper and the kit's own music and effects ask for no credit.
- **Team of four or more?** Get a Remotion licence for the walkthrough track, or make the video with the ad track, which does not use Remotion.
- eSpeak NG and most FFmpeg builds are GPL. That matters if you ship the programs themselves inside a product. It does not touch the videos.
- GSAP allows commercial work. Its licence speaks about websites and digital interfaces and does not mention rendered video, so ask GSAP if a client needs certainty, or use one of the example films, which do without it.
- A song, a photo or a font brings its own licence. Write it in `brief.md` before you use it.

## Voices that worked

| Sounds like | Mix | Speed | Used for |
| :--- | :--- | :--- | :--- |
| Warm storyteller | `af_heart` 0.75, `af_bella` 0.25 | 0.94 | Ads with a story |
| Calm and close | `af_heart` | 0.92 to 1.0 | Ads, trust and safety |
| Bright presenter | `af_bella` 0.55, `af_heart` 0.45 | 1.06 | Walkthroughs |
| Energetic | `af_bella` | 1.05 | Short openings |
| Male | `am_michael` | 1.04 | Technical explanations |

## Image services

Optional. The example films are drawn in SVG and need none.

- `make_art.py` was written for the Meta image API (`muse-image-2.0`). For another service change its address and model at the top.
- The key comes from `MODEL_API_KEY` in the environment of one command. Never write it into a file.
- Prompts leave the computer: no client names, people or unreleased products.
- Read the service's terms for commercial use, and tell the client which pictures were generated.

## Skills that help

None of them is needed. Ask before you install one.

| Skill | Good for |
| :--- | :--- |
| `frontend-design`, `ui-ux-pro-max` | A look that is not a template, colours and fonts |
| `craftkit` | Small, checked changes and plain writing |
| [`heygen-com/hyperframes`](https://github.com/heygen-com/hyperframes) (Apache-2.0) | Choreography and pacing. Some directing ideas in this kit started there |
| `lottiefiles/motion-design-skill@motion-design` | Easing and timing |
| `coreyhaines31/marketingskills@video` | Openings, offers and calls to action |
