# Ad style: paper world

A pop-up book that comes alive: cut-outs swing up from the ground, a hero with a face hops through them, and the camera flies between the layers. It suits stories about people, distance, gifts, food, travel and anything that could sound dry (logistics, insurance, paperwork). For speed or luxury, choose another style.

Start: `cp -R examples/paper/. .` inside `ad/`. That gives a finished 10-second film with its own score. The world is in `lib/paper.js`; movement (`hops`, `keys`, `twos`, `blink`, `ring`) is in `lib/motion.js`, which every style shares.

## The hero

- Take the most ordinary object in the customer's life and give it a face. Do not use a mascot, a robot or the logo.
- `hero()` makes a real six-sided box, so it can turn. Two eyes, a small mouth, warm cheeks, nothing more.
- Six states carry a whole film: calm, looking, blinking, worried, happy, winking. Change state when something happens, not in between.
- It gathers traces of the journey: a sticker, a label, a stamp. By the end the box itself tells the story.
- It never speaks. The narrator talks to it or about it.

## The world

- Build in depth: ground, hills far back, houses in the middle, hero in front. Leave about 200 px between layers, or the camera has nothing to fly through.
- One place needs only four or five cut-outs. Recognition comes from one typical roof, tree or tower.
- Everything arrives by the same rule, swinging up from the ground, but never at the same moment. One thing per half beat, each with its own note.
- Words are objects too: standing letters, a hanging sign, a flag on a map. Nothing floats without a reason.
- One light from the upper left for all pictures, soft shadows on the ground, a slight vignette over everything.

## Movement

| What | Clock | Values that worked |
| :--- | :--- | :--- |
| Hero, cut-outs, letters | `twos(t)` | swing up 0.6 s with `ease.back`; letters 0.045 s apart |
| Camera, clouds | plain `t` | two to four seconds per move with `ease.both` |
| Hop | `twos(t)` | 0.35 to 0.5 s long, 60 to 200 px high, 17% crouch, 20% squash on landing |
| Landing | both | the hero squashes, the camera rolls half a degree and settles |

- Open close to the hero, then pull back to show where it lives. That one move explains the scale of the world.
- `around()` circles a point. Between -8 and 8 degrees feels like looking around a stage; more shows that the houses are flat.
- Look down from above (30 to 40 degrees) only for things that lie flat: a letter, a map, a form.

## Real product inside the paper

- The phone stands in the world like any other prop, with real captures on its screen. A tap changes the screen on the same frame.
- Pull the one number or button that matters out of the screen as a card, about one and a half times its size, for as long as it takes to read.
- A document the product prints is already paper. Fold it, stamp it, send it off.

## Pictures

- `examples/paper/art/prompts.json` has the style sentence. Change only the palette, and take it from the brand.
- Ask for a straight front view. A picture drawn at an angle fights the camera.
- Pass a cut-out to `cut()` as its address: `cut(world, 'art/cut/house.png', { w, h })`. The starter draws simple shapes in SVG so that it runs without any picture service.

## Traps

- `opacity`, `filter`, `overflow: hidden` and `clip-path` flatten everything inside a 3D group. Put them on the last element, never on the group.
- Put a door, a window or a sign on a house through `extra`. A separate piece at the same depth flickers.
- A wide background is a row of panels whose ends have the same height and slope.
- The first frame is the thumbnail: the hero is already in it, with its face to the viewer.
