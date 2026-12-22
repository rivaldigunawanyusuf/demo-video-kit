# Creative ads

How to make a short ad (20 to 60 seconds) that people watch to the end. Everything here was used on two finished ads of about 55 seconds that their owners approved, and each entry in the failure table at the bottom really happened.

An ad breaks several walkthrough rules on purpose: it has music, sound effects, custom illustration, large motion and its own visual style. It keeps the honesty rules: real product, real claims, safe rights, checked before delivery.

## Pick a style that is already built

| Style | Feels like | Start with |
| :--- | :--- | :--- |
| Screen print | Bold, fast, graphic; one vehicle drives through flat shapes and big words | `cp -R examples/print/. .`, then read [ad-style-print.md](ad-style-print.md) |
| Paper world | Warm, funny, moving; a hero with a face in a pop-up book | `cp -R examples/paper/. .`, then read [ad-style-paper.md](ad-style-paper.md) |

The plain `film.html` and `film.js` are a small screen print film with one scene change, for an almost empty start.

The examples show the level to reach, not the story to copy: a client must never get a sunflower because the example has one. A new style is welcome, but give it its own world and materials. Do not mix two.

## Order of work

Copy `templates/` to `video-studio/`, then work in `video-studio/ad/`. Look at still pictures for as long as possible. A sheet takes seconds; a full render takes minutes.

| Step | What you do | Command |
| :--- | :--- | :--- |
| 1. Story | Fill in `brief.md`: three ideas, choose one, then the scenes | |
| 2. Clock | Write your own score (pick the `bpm`), or measure a song you have the rights to | `npm run score`, or `npm run beats -- music/song.mp3` |
| 3. Voice | Write short lines in `cues.json`, record them, fix the ones that collide | `npm run voice` |
| 4. Product | Capture real screens, sharp and with their exact place | `node shoot.mjs <url> name=selector` |
| 5. Art | Generate one consistent set of pictures, cut them out | `make_art.py`, then `cut_out.py` |
| 6. Film | Build the scenes in `film.html` and `film.js`, checking sheets as you go | `npm run sheet -- out/a.jpg 4 0 1.5 3:2` |
| 7. Draft | Watch the timing at small size, with sound | `npm run sound`, `npm run draft` |
| 8. Review | Words, pace, voice and scene changes against the approved ads; then score it (below) | `npm run review` |
| 9. Render | Full quality with motion blur | `npm run render` |
| 10. Check | Format, loudness, voice, then your own eyes | `npm run check` |

After a late fix, redo only that moment: `node render.mjs --only 18.0-18.7`. If the film changed length, make a new draft first. If a render stops halfway, `node render.mjs --resume` keeps what is done.

Get the story right in stills before you touch the sound: first half, fix, second half, fix. In the second ad about 70 stills were judged this way, and the first full draft then needed only small changes.

`cues.json` is the only place for times. The film, the sound and the checks all read it, so a sound cannot drift away from its picture. Write times as `bar:beat+seconds`, for example `3:1.5-0.1`.

## Story

1. **One idea, in one line.** "A newcomer gets a lift, and the lift is the product." If the line needs "and also", cut something.
2. **One person with one need.** Open on their situation, not on the product. Name small, specific worries that the audience recognises.
3. **One object carries the film.** It appears early, passes through every scene, and delivers the ending. It should come from the audience's world, not from stock imagery.
4. **Every scene causes the next.** Say it as "so" or "but", never "and then".
5. **Shape:** need (about 10%), arrival of the object (10%), reveal of the product (15%), two to four proofs (35%), real people or results (10%), payoff (10%), end card (10%).
6. **Start with a life, not a claim.** The first line tells who the object is and what is about to change, in under ten words: what it has never done, where it has never been.
7. **Ask, then answer in the same order.** Let the obstacle be the three questions a real customer asks. Each product scene then answers one of them, first to last. The viewer keeps count without being told.
8. **Something the product really makes moves the story.** A ticket, a receipt, a label or a report leaves the screen and becomes a thing in the world: it folds, flies, opens a door. This is the strongest link between the story and the product.
9. **End where you began.** Bring back the place, the people and the tune from the first scene, changed by the journey. That is where the feeling comes from.
10. **Close with a question to the viewer,** not with a slogan about yourself.
11. **Draft three different ideas** before choosing: a different world and a different object each, not three titles for one film. Take the one a stranger could retell.

## Truth

- Every claim, number and date must come from the product, its site or the client. If you cannot point to the source, cut the line.
- Show the real interface. Never draw a screen that does not exist.
- Invent sample names for forms and cards, and say so when you deliver. Never use real customer data.
- Capture from a temporary copy of the product with its own database, filled with invented records. Remove it afterwards.
- A price or result that is only a sample says so on screen ("Example price"). When you deliver, ask the client for the real figure.
- Real people in photos need the client's permission for advertising, even if the photo is already on their site.

## Look

- Choose a style from the subject's own culture or materials and name it in one sentence (a print technique, an era, a craft). A named style keeps twenty separate pictures looking like one set.
- Take the colours from the product. Two main colours, one light, one dark, at most two helpers.
- Generate every picture with the same style sentence. Ask for a flat ground for anything you will cut out, and for no text, logos or flags. Use magenta, or green when the subject has pink, red or purple in it; `cut_out.py` accepts both. Order small props as a 3 by 3 sheet: it is cheaper and they match.
- Ask for two poses of a person in one picture, so face and clothes stay the same, and split them with `--row`.
- Look at each picture before using it. Check wheels, hands, faces and anything that has to repeat or line up.
- Illustration sets the mood; real photos and real screens carry the proof. Use both, and let the illustrated world lead into the real one.

## Motion

- **Everything depends on film time.** `render(t)` must draw any moment on its own. No clocks, no unseeded random numbers, no CSS animation.
- **Weight:** things that land squash 8 to 13% and settle within half a second. Whatever they land on reacts too.
- **Match the movement to its job:** arrivals slow down for a long time (`expo.out`, `power4.out`), camera moves ease on both sides (`power3.inOut`), dives accelerate (`power3.in`). Only wheels, scrolling ground and drifting backgrounds move at a constant speed.
- **A title that has landed is dead still.** Move the world behind it instead. No breathing, floating or slow creeping scale.
- **Vary the entrances.** Slam, rise from behind an edge, tip over, letter by letter, pushed in by something. Never the same fade and slide for every title.
- **Zoom exponentially** (`exp(log(z) * k)`), or the start of a dive feels slow and the end too fast.
- **Motion blur is what makes it look filmed.** The renderer averages up to 16 moments per frame with the shutter open for half the frame. Four moments still leave visible stripes on fast moves.
- **Give a character two clocks.** What a hand would move changes 15 times a second (on twos), the camera moves on every frame. It looks like stop motion, and motion blur then falls on the camera only.
- **A hop has four parts:** crouch, stretch in the air, squash on landing, settle. Without the crouch it looks like a picture being dragged.
- **The eyes go first.** A character looks at the next thing just before it appears, and blinks when it changes its mind. Viewers follow the eyes.
- **Slow down for anything that must be read.** If the camera or the subject passes a sign, let it almost stop there for the full reading time, then go on.
- **One line runs through the whole film:** a thread, a road, a route. It ties different worlds together.
- **Contrast in pace:** a fast montage only feels fast after a calm shot. Let a screen stand still while someone reads it.

## Moving between scenes

Use three to five kinds in one film, each caused by something on screen:

| Kind | How it works |
| :--- | :--- |
| Match cut | Dive into a round shape; the next scene opens on the same shape, size and place |
| Drive-in | A vehicle or object crosses the frame and drags the next world in behind it |
| Growing card | A real card from the interface grows until it is the next background |
| Through a gate | The camera passes an opening that already shows the next scene |
| Pull back | The picture you are watching turns out to be one small part of something bigger |
| Colour flood | One spot of colour fills the frame |
| Cover | Something from this world fills the frame for a few frames: a cloud bank, a burst of paper, a turning page. Upwards means leaving, downwards means arriving |

- Cut on the beat, at the fastest moment of the move.
- Compare the frames on both sides: `node sheet.mjs out/cut.jpg 6 18.6~`. Position, size and colour have to agree.
- Keep the background on the section and move a layer inside it. If the section itself moves, its edges show.

## Words on screen

- Load the font before measuring anything.
- Headlines fill 60 to 90% of the width; quiet lines are at least 26 px tall. Check at phone width with `--phone`.
- Reading time: half a second plus 0.3 seconds per word.
- Nothing may cover the product address: not a cursor, not a sticker, not a shadow.

## Product screens

- Capture at three times the size, then enlarge the part that matters to 1.3 to 2 times its real size. Use `ui/places.json` to put pieces exactly where the real page has them.
- The cursor is large, comes from outside the frame, and its click causes the change on the same frame. Then it leaves.
- Show the interface doing something: a row lights up, a field fills in, a card comes loose. A camera moving over a still screenshot is not a demo.

## Voice

- Write for the ear: two to eight words a line, one breath. Let the picture say the rest.
- Record one file per line, so each can move on its own. `voice.py` cuts the silence, so the time you write is when the voice starts.
- Default voice for ads: `af_heart` alone at 0.92 to 1.0, or `af_heart` 0.75 with `af_bella` 0.25 at 0.94 for a warm storyteller. Slower for feeling, faster for lists. Write numbers as words.
- Names the voice does not know go into `say` with their phonemes: `"say": { "Aoife": "ˈiːfə" }`. Listen to that line on its own before going on.
- A list lands best when each word arrives with its picture, on the beat.
- Leave gaps. Two or three seconds without voice let the music and the picture work.

## Music and effects

**Writing your own score** (`score` in `cues.json`, played by `score.py`) is the default when there is no song with clear rights. It costs nothing, needs no credit, and it can follow the story, which a finished song cannot:

- Choose a tempo where a beat is a whole number of frames, so no cut is ever half a frame off. At 30 fps: 90, 100, 112.5 or 120 bpm (20, 18, 16 or 15 frames).
- Everything that appears plays its own note. The world then builds the tune.
- Give each act its own bed: one instrument at the start, `tense` for the obstacle, **almost silence just before the turn**, the full groove when the product arrives, thin for a night or a quiet moment.
- Bring the first tune back at the payoff with everything under it, and end on the home chord together with the last movement.

**Using a song:**

- Use a track with clear rights and keep its credit text. For CC BY music the credit belongs on the end card **and** in the post's description.
- Start the song at its strongest bar, on the moment the product or the object arrives.

**Always:**

- Cut on beats, change scenes on bars.
- Effects belong to visible actions only: a landing, a click, a fast pass, a typed letter. Give repeats a new `seed`. Use a riser once, before the biggest moment.
- `sound.py` places each effect one frame after its picture, because a sound that comes early feels wrong first.
- Never put a hit on the last syllable of a spoken line. Move the hit or the line by a tenth of a second.
- Levels: music about 8 dB under the voice while it speaks, effects about 5 dB lower than in the gaps. Finish between -16 and -14 LUFS with peaks under -1 dBTP.

## How good is good enough

Two approved ads in completely different styles had almost the same numbers. `npm run review` measures yours next to them:

| | Approved ads | `review` asks you to look when |
| :--- | :--- | :--- |
| Big moments | 4 per 10 s | under 2.5 or over 7 |
| Longest wait for the next one | 5.5 and 8.3 s | over 9 s |
| Longest frozen picture | 0.1 and 0.3 s | over 1 s |
| Voice | 48 and 58% of the time, 90 and 99 words a minute | under 25 or over 70%, over 130 words |
| Longest pause in the voice | 2.8 and 4.4 s | over 5 s |
| After the last word | 4.0 and 5.6 s | under 2 or over 7 s |

It also reads every text in the film: is it whole, on screen long enough, big enough for a phone, and strong enough against its ground? Mark a crowd of words that nobody has to read with `data-decor`. Set `window.scenes` in `film.js`, as the examples do, so the scene changes are checked and drawn.

`FAIL` has to be fixed. `LOOK` is a question: fix it, or know why it is right. One of the approved ads got no `FAIL` and seven `LOOK`s. Numbers find mistakes, they do not make a film good. For that, look at `out/review/film.jpg` as if you had never seen it and give each line 0, 1 or 2 points, with the reason:

1. The first frame already shows the hero and makes you wonder something.
2. A stranger could retell the story from the pictures alone.
3. One object goes through every scene.
4. Every scene happens because of the one before.
5. The real product does something you can see.
6. There is a moment you have not seen in another ad.
7. Every scene change is caused by something in the picture.
8. One message at a time, readable on a phone.
9. Picture and sound hit together, and it goes almost silent once.
10. The end answers the beginning and asks the viewer one thing.

**Render at 16 points or more with no zero.** Below that, change the stills and score again. Points go up only when the film changed.

## Check before you deliver

1. **`out/review/film.jpg`,** one picture per 0.7 seconds. Is any stretch empty for more than a second?
2. **`out/review/cuts.jpg`,** three frames before every scene change to six after. Does anything pop in that should arrive?
3. **Full size,** at least one frame per scene. Look at edges, overlaps and cut letters. Check moving things at the far end of their movement: a jump can cover a sign that was free a moment before.
4. **`out/review/phone.jpg`,** every text at the width of a phone.
5. **The finished file,** not only the browser: `node sheet.mjs out/final.jpg 5 --video out/ad.mp4 0 2 4`.
6. **`npm run check`.** It listens to every line separately, because a long transcript guesses covered words from the context.
7. **Say what you could not do.** Sound was measured, not heard, so a person has to listen once.

Deliver as described in [SKILL.md](../SKILL.md). For an ad, also tell the story in a few lines, give the music credit (or say that the score is original), and name any address that will change after launch.

## What went wrong, and the fix

| What you see | Why | Fix |
| :--- | :--- | :--- |
| Floating words overlap or leave the frame | Measured before the font loaded | Await `document.fonts.load()` first |
| Pictures missing at random in some frames | The local server sent no `content-length` | `stage.mjs` sends it, and stops the render on any missing file |
| Fast moves look like stacked copies | Too few moments per frame | 16 moments; `motion.json` finds the fast frames |
| One frame jumps at a scene change | The move had not finished when the scene switched | End the move just before the switch |
| Interface pieces sit too high or low | Their place was measured after scrolling | `shoot.mjs` adds the scroll position |
| Header lies on top of a captured section | Sticky or fixed header | `shoot.mjs` releases it before capturing |
| Band of the wrong colour during a zoom | The ground was only as big as the frame | Extend it, or keep it on the section |
| Bottoms of letters like "g" are cut off | The reveal mask is as tall as the line | Make the mask 20% taller than the line |
| A second and a half of empty sky | Waiting for the voice | Give the gap its own small event |
| "City" is heard as something else | A thud on its last syllable | Start the line 0.17 s earlier |
| A cut-out has a pink edge | Magenta mixed into the edge pixels | `cut_out.py` removes it at the edge only |
| Render stops after minutes because one page no longer answers | Among hundreds of page loads one hangs now and then | `render.mjs` tries that part again in a fresh browser; `--resume` continues after a full stop |
| Half a hill is missing in a 3D scene, the same half every time | Without the graphics card Chrome leaves out pieces | `stage.mjs` asks for the graphics card. On a new machine, look at one sheet before you trust it |
| A sign on a map cannot be read | The camera flies past at full speed | Let the move almost stop at the sign |
| The edge of the map shows during the flight | The picture was only as large as the first view | Make it larger than the whole camera path |
| A sheet on the ground vanishes into it | Both lie at almost the same height | At least 20 px between them |
| A door sinks into its wall | Two pieces at almost the same depth | Put the door inside the wall piece, a few pixels in front |
| A label is hidden behind the hero | It was placed while the hero stood still | Check it at the top of the jump |
| The drawn phone screen looks fake | It was drawn | Real captures only, also for labels and documents |
| A big word is half hidden | The hero drives in front of it | Put the word beside the path; `npm run review` finds it |
| The hero disappears on a card | Both have the same colour | Every ground gets a colour the hero does not have |
| Shape jumps in size at a match cut | One of several nested scales was left out | Multiply them all, compare with `~` |
| New scene looks like a hard cut after a dive | Its floor and shapes are simply there | Let them slide or grow in within 0.4 s |
| Cursor covers the web address | It stayed after the click | Send it out of the frame |

## Rights

- Voice: Kokoro-82M, Apache-2.0. Effects and score: made by `sound.py` and `score.py`, no samples.
- Maps: [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) is public domain, so a real coastline is free to redraw in your own style.
- Tools and what their licences mean for a video: [tools-tech-and-skills.md](tools-tech-and-skills.md). One matters before you start: Remotion, in the walkthrough track, is only free for teams of up to three.
- GSAP is free under its own ["no charge" licence](https://gsap.com/standard-license), commercial work included. It is not open source, so install it with npm instead of copying it into a repository.
- Starter font: Bricolage Grotesque, OFL-1.1. Replace it with the brand's font.
- Several directing ideas here were learned from the [HyperFrames](https://github.com/heygen-com/hyperframes) guides (Apache-2.0), then tested and rewritten.
