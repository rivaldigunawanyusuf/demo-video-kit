/* A 10-second film in the paper world of lib/paper.js. To use it: cp -R examples/paper/. . (inside ad/).
   Two clocks: t for the camera and the clouds, p (on twos) for everything a hand would move. */
import { clock } from './lib/cues.js';
import { blink, ease, go, hops, keys, ring, twos } from './lib/motion.js';
import { around, clouds, cut, floor, hero, letters, paperReady, stage } from './lib/paper.js';

const cues = await (await fetch('cues.json')).json(), at = clock(cues.grid), END = at(cues.end), $ = (s) => document.querySelector(s);
const FONT = '800 100px "Bricolage Grotesque Variable"';
await Promise.all([document.fonts.load(FONT), paperReady()]);

// Every shape twice: a darker copy a few pixels lower reads as the thickness of the paper.
const thick = (d, fill, side, more = '') => `<path d="${d}" fill="${side}" transform="translate(3 6)"/><path d="${d}" fill="${fill}"/>${more}`;
const svg = (w, h, inner) => `<svg viewBox="0 0 ${w} ${h}" width="100%" height="100%" style="display:block;overflow:visible">${inner}</svg>`;
// One panel of hills. Both ends have the same height and slope, so panels join without a seam.
const HILLS = svg(1500, 420, thick('M0 420V210C250 40 500 40 750 210S1250 380 1500 210V420Z', '#5fb0a6', '#3f8880') + thick('M0 420V300C250 400 500 400 750 300S1250 200 1500 300V420Z', '#1c7c7d', '#135a5c'));
const HOUSE = svg(400, 400, thick('M50 180H350V394H50Z', '#fff4e0', '#d8c6a4') + thick('M20 190L200 40L380 190Z', '#f2674a', '#b8432b') + '<rect x="90" y="230" width="70" height="66" fill="#1c7c7d"/><path d="M125 230v66M90 263h70" stroke="#fff4e0" stroke-width="6"/>');
const DOOR = svg(400, 400, thick('M220 250H300V394H220Z', '#f3b23c', '#b67d18', '<circle cx="286" cy="326" r="6" fill="#1d2433"/>'));
const TREE = svg(260, 420, thick('M116 250H146V414H116Z', '#a5673f', '#744325') + thick('M130 20C230 40 250 130 214 180C250 250 180 300 130 290C80 300 10 250 46 180C10 130 30 40 130 20Z', '#1c7c7d', '#135a5c', '<path d="M130 80v160M130 150l44-40M130 190l-44-40" stroke="#5fb0a6" stroke-width="7" stroke-linecap="round"/>'));
const TOWER = svg(260, 600, thick('M40 90H220V594H40Z', '#f3b23c', '#b67d18') + thick('M20 96L130 10L240 96Z', '#1c7c7d', '#135a5c') + [0, 1, 2, 3].map((i) => `<rect x="74" y="${150 + i * 96}" width="42" height="54" fill="#1d2433"/><rect x="146" y="${150 + i * 96}" width="42" height="54" fill="#fff4e0"/>`).join(''));
const SUN = svg(300, 300, '<circle cx="150" cy="150" r="146" fill="#ffe2a8"/><circle cx="150" cy="150" r="112" fill="#f3b23c"/>');

/* ---------- world 1: the hero arrives, then sets off ---------- */
const one = stage($('#s1')), W = one.world, parts = [];
floor(W, { w: 7000, d: 3000, colour: '#f1d9ac', z: 700 });
parts.push(
  cut(W, SUN, { w: 420, h: 420, x: 620, y: -560, z: -900, shadow: 0 }),
  ...[-2800, -1002, 796, 2594, 4392].map((x) => cut(W, HILLS, { w: 1800, h: 504, x, z: -760, shadow: 0 })),
  cut(W, HOUSE, { w: 520, h: 520, x: -560, z: -260, at: at('0:2'), extra: DOOR }),
  cut(W, TREE, { w: 290, h: 470, x: 330, z: -330, at: at('0:2.5') }),
  cut(W, TREE, { w: 230, h: 370, x: 640, z: -200, at: at('0:3') }),
  cut(W, TOWER, { w: 300, h: 690, x: 1240, z: -330, at: at('1:3.5') }),
  cut(W, HOUSE, { w: 440, h: 440, x: 1620, z: -240, at: at('2:0'), extra: DOOR }),
  cut(W, TREE, { w: 290, h: 470, x: 1990, z: -300, at: at('2:0.5') }),
);
const star = hero(W, { colour: '#f3b23c' });
const HOPS = [{ at: at('2:0'), for: 0.48, high: 170 }, { at: at('2:1'), for: 0.48, high: 190 }];

/* ---------- world 2: the end card ---------- */
const CUT = at('3:0'), two = stage($('#s2')), E = two.world;
floor(E, { w: 7000, d: 3000, colour: '#f1d9ac', z: 700 });
const card = [
  cut(E, SUN, { w: 860, h: 860, x: 600, y: 120, z: -780, at: at('3:0.2'), shadow: 0 }),
  letters(E, 'Your story', { size: 190, x: -800, y: -330, at: at('3:0.6'), colour: '#1d2433', side: '#c9b68f', font: FONT }),
  letters(E, 'goes here.', { size: 190, x: -800, y: -130, at: at('3:1.4'), colour: '#f2674a', side: '#b8432b', font: FONT }),
];
const last = hero(E, { colour: '#f3b23c', w: 290, h: 265 });
const JUMP = [{ at: at('3:3'), for: 0.533, high: 150 }];
const wipe = clouds($('#wipe'), { at: CUT, way: 1 });

/** Every scene change: when, and what kind. review.mjs reads it. */
window.scenes = [{ at: CUT, how: 'cloud cover' }];

window.render = (t) => {
  const p = twos(t), first = t < CUT;
  $('#s1').style.display = first ? '' : 'none';
  $('#s2').style.display = first ? 'none' : '';
  wipe(t);
  if (first) {
    parts.forEach((draw) => draw(t));
    const h = hops(p, HOPS), run = go(p, at('2:0'), at('2:0') + 0.48, 0, 1, ease.line) + go(p, at('2:1'), at('2:1') + 0.48, 0, 1, ease.line);
    star({
      x: 60 + run * 520, y: h.y + (p < at('0:1') ? go(p, -0.2, at('0:1'), -360, 0, ease.fall) : 0), z: 160,
      squash: h.squash + ring(p, at('0:1'), 0.2), rz: go(p, 0, at('0:1'), -26, 0, ease.line),
      ry: keys(p, [[0, 24], [at('0:1'), -14, ease.soft], [at('0:2'), -14], [at('0:2.4'), -32], [at('1:1'), -32], [at('1:1.6'), 26], [at('3:0'), 30]]),
      // It looks at the next thing a moment before we do.
      face: { lid: blink(p, [at('0:1.7'), at('1:1.3'), at('1:3')]), happy: p > at('2:0') ? 1 : 0, lx: keys(p, [[at('0:1.8'), 0], [at('0:2'), -1], [at('0:2.4'), -1], [at('0:2.7'), 1], [at('1:0'), 0], [at('1:1.2'), 0], [at('1:1.6'), 1]]) },
    });
    const x = keys(t, [[0, 40], [at('1:1'), 0], [at('2:0'), 360], [at('3:0'), 1250]]);
    one.look({ ...around(x, -230 - go(t, at('2:2'), at('3:0'), 0, 900, ease.in), 0, keys(t, [[at('0:1.5'), 1050], [at('1:0'), 1750], [at('2:0'), 1620]]), keys(t, [[0, 8], [at('1:2'), -5], [at('3:0'), 7]]), 5), roll: ring(t, at('0:1'), 0.5, 26, 6) });
  } else {
    card.forEach((draw) => draw(t));
    const h = hops(p, JUMP);
    last({ x: 500, y: h.y + go(p, at('3:0.3'), at('3:1.1'), -900, 0, ease.fall), z: 120, squash: h.squash + ring(p, at('3:1.1'), 0.2), ry: go(p, at('3:0.3'), at('3:1.3'), -70, -16), rz: go(p, at('3:0.3'), at('3:1.1'), 22, 0, ease.line), face: { lx: keys(p, [[at('3:1.2'), 0], [at('3:1.6'), -1], [at('3:3'), -1], [at('3:3.4'), 0]]), happy: p > at('3:3') && p < at('4:1') ? 1 : 0, wink: p > at('4:2') && p < at('4:3') ? 1 : 0, lid: blink(p, [at('3:2.3')]) } });
    two.look({ x: go(t, CUT, END, -30, 10, ease.line), y: -330, z: go(t, CUT, at('3:2'), 1500, 1400, ease.soft), pitch: 2 });
  }
};
Promise.all([...document.images].map((i) => i.decode().catch(() => { throw new Error(`cannot show ${i.src}`); }))).then(() => { window.render(0); window._ok(END); }, window._no);
