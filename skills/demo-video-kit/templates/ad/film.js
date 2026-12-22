/* Every picture depends only on the film time t, so any frame can be drawn on its own.
   No Date.now(), no Math.random(), no CSS animation: use t and the seeded rnd() instead. */
import { clock } from './lib/cues.js';

const cues = await (await fetch('cues.json')).json();
const at = clock(cues.grid), END = at(cues.end);
// Fonts first: anything measured before they load gets the wrong width.
await Promise.all(['800 200px', '700 46px', '600 34px'].map((f) => document.fonts.load(`${f} "Bricolage Grotesque Variable"`)));

const $ = (s) => document.querySelector(s);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, seg = (t, a, b) => clamp((t - a) / (b - a));
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const tl = gsap.timeline({ paused: true });

// A landing: a short squash that settles. Weight comes from here, not from bounce on everything.
const land = (el, t, k = 0.12) => tl.fromTo(el, { scaleY: 1 - k, scaleX: 1 + k * 0.5 }, { scaleY: 1, scaleX: 1, duration: 0.5, ease: 'elastic.out(1,0.45)', immediateRender: false }, t);

/* ---------- world 1: the ball lands on each word on the beat ---------- */
const R = 110, HOPS = [
  { t: at('0:0') - 0.42, x: 250, y: 120 }, // already in frame at 0:00, so the first frame is a picture
  { t: at('0:0'), x: 320, y: 590 - R },
  { t: at('0:2'), x: 850, y: 646 - R },
  { t: at('1:0'), x: 1460, y: 562 - R },
];
['#w0', '#w1', '#w2'].forEach((w, i) => land(w, HOPS[i + 1].t));
const DIVE = [at('1:2'), at('2:0')]; // the camera falls into the ball: its red becomes world 2

function ball(t) {
  const i = Math.max(0, HOPS.findLastIndex((h) => t >= h.t)), a = HOPS[i], b = HOPS[i + 1];
  if (!b) return { x: a.x, y: a.y, turn: a.x / R };
  const k = seg(t, a.t, b.t), hop = i ? 330 : 0;
  return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, i ? k : k * k) - hop * 4 * k * (1 - k), turn: lerp(a.x, b.x, k) / R };
}

/* ---------- world 2: end card ---------- */
tl.fromTo('#t0', { yPercent: 115 }, { yPercent: 0, duration: 0.7, ease: 'power4.out' }, at('2:0.1'))
  .fromTo('#t1', { yPercent: 115 }, { yPercent: 0, duration: 0.7, ease: 'power4.out' }, at('2:0.1+0.12'))
  .fromTo('#cta', { scaleX: 0 }, { scaleX: 1, duration: 0.45, ease: 'back.out(1.3)' }, at('2:2'))
  .fromTo('#url', { opacity: 0, filter: 'blur(8px)' }, { opacity: 1, filter: 'blur(0px)', duration: 0.3 }, at('2:3'))
  .fromTo('#cursor', { x: 1990, y: 1010 }, { x: 560, y: 830, duration: 0.75, ease: 'power3.out' }, at('3:0-0.85'))
  .to('#cursor', { scale: 0.8, duration: 0.08, yoyo: true, repeat: 1 }, at('3:0-0.08'))
  .fromTo('#cta', { scale: 0.93 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1,0.45)', immediateRender: false }, at('3:0'))
  .to('#cursor', { x: 1990, y: 1010, duration: 0.7, ease: 'power2.in' }, at('3:1')) // leave, so nothing covers the address
  .set({}, {}, END);

/* ---------- which world is on screen when ---------- */
const ON = { s1: [0, DIVE[1]], s2: [DIVE[1], Infinity] };

/** Every scene change: when, and what kind. review.mjs reads it. */
window.scenes = [{ at: DIVE[1], how: 'match cut' }];

window.render = (t) => {
  tl.time(t, false);
  for (const id in ON) $(`#${id}`).style.display = t >= ON[id][0] && t < ON[id][1] ? '' : 'none';
  if (t < DIVE[1]) {
    const b = ball(t), k = seg(t, ...DIVE), zoom = Math.exp(Math.log(13) * k ** 2.4), pan = clamp(k * 1.4) ** 2;
    const x = lerp(b.x, 960, pan), y = lerp(b.y, 540, pan);
    $('#ball').style.transform = `translate(${b.x}px,${b.y}px)`;
    $('#mark').setAttribute('transform', `rotate(${(b.turn * 180) / Math.PI})`);
    $('#mark').setAttribute('opacity', 1 - seg(k, 0.55, 0.9)); // the last frame is plain red, like the first frame of world 2
    // Move a layer inside the section, never the section: its background has to keep filling the frame.
    $('#cam').style.transform = k ? `translate(${x - b.x * zoom}px,${y - b.y * zoom}px) scale(${zoom})` : 'none';
  }
};

// A film with a missing picture must fail loudly here, not in the finished file.
Promise.all([...document.images].map((i) => i.decode().catch(() => { throw new Error(`cannot show ${i.src}`); }))).then(() => { window.render(0); window._ok(END); }, window._no);
