# Ad style: screen print

Flat shapes, few colours, big words, and one vehicle that drives through everything. It suits products that take people somewhere, start something, or have a lot to show in little time. For tender or quiet stories, choose [paper world](ad-style-paper.md).

Start: `cp -R examples/print/. .` inside `ad/`. That gives a finished 29-second film with its own score. The parts are in `lib/print.js`. The plain `film.html` and `film.js` are the same style with one scene change, for when you want to begin almost empty.

## The hero

- Two things together: a **vehicle** that moves the film, and a **passenger** that has the need. The vehicle has no face. The passenger shows its mood by bending, turning and stretching.
- Take the vehicle from the audience's own streets: a delivery van, a cargo bike, a tram, a small ferry.
- Find **one round shape** that both of them have. In the example the flower, the wheel, the picture in the app and the sun are the same drawing. That makes the scene changes possible, so decide it before you draw.
- Traces stay on it: what was picked up in one scene is still on the roof in the next.

## The world

- Three layers are enough: road (depth 1), street (0.6), far away (0.25). `strip()` repeats one drawing without an end.
- Six colours: a dark, a light, two strong ones, two helpers. Every scene gets another one as its ground, so each cut is felt.
- The vehicle needs a ground it stands out from. A red van on a red card disappears.
- Each shape has a second one in the dark colour a few pixels off, like a print that slipped. Dots get denser towards the bottom (`.dots`).
- Words are as big as houses. They stand beside the hero's path, not on it.

## Movement

| What | How | Values that worked |
| :--- | :--- | :--- |
| Vehicle | `ride()`: wheels turn exactly as far as it travels, the body trembles, every hit is a jolt | arrive in 1.2 s with `ease.soft` |
| Words | `word()`: `slam`, `rise`, `drop`, `sweep`, `fan` | 0.5 s per letter, 0.045 s apart, then dead still. Another one each time |
| Dive | `look()` with `zoom()` | 1.4 s, 15 to 26 times, aim reaches the middle at three quarters of the way |
| Pull back | the same, backwards, starting at the size where the dive stopped | 2 s with `ease.both` |
| Growing card | `grow()` from its real place, `ease.in` | half a second |
| Quick places | three in a row, two beats each, each with its own `seam()` | `edge`, `scallop`, `iris`, `drop` |
| Passenger | bends 4 to 8 degrees more than you think, always a moment before the vehicle moves | `keys()` with `ease.back` |

- After a dive let the first thing in the new scene **arrive**: a floor that slides up, a circle that grows. If it is simply there, the cut shows.
- One calm shot after the three quick places. The slow sunrise in the example only works because of the rush before it.

## Real product inside the print

- A screen stands on the plain ground at almost full height, beside one or two big words.
- The round shape lands exactly on a round thing in the real screen: a picture, a dial, a logo. Take its place from `ui/places.json`.
- The tap makes something leave the screen: a card, a ticket, a badge. That card grows into the next scene.
- The phone in the example is drawn, and says "Sample screen". In a real ad it is a capture.

## Pictures

- The example is drawn in SVG, so it needs no picture service. For a richer look use `art/prompts.json` and keep the same flat ground, straight side view and no text.
- A vehicle from a picture service comes without wheels: cut them off and put your own on, or they cannot turn.
- `HEAD` and `wheel()` in the example use the same `petals()`. Do the same with your shape.

## Traps

- Move the layer inside a section, never the section: its ground has to keep filling the frame. For a dive the ground of the layer must be larger than the frame.
- At a match cut compare size **and** turn on both sides. The scale is the product of everything around the shape: camera, vehicle, passenger.
- A shape in the colour of the new ground vanishes. Yellow petals on a yellow end card needed a pale circle behind them.
- `word()` shrinks to `max`, but only you know what else is there. `npm run review` finds a word that is covered.
- A hop next to the upper edge: add the height of the passenger to the height of the jump.
