/* A flat screen print world: one vehicle carries the story through layered streets, big words and real screens.
   Everything is drawn from the film time t, in seconds. Sizes are pixels of a 1920 x 1080 frame. */
import { clamp, ease, go, ring } from './motion.js';

export const lerp = (a, b, k) => a + (b - a) * k;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
/** The same "random" numbers on every run. */
export const dice = (seed = 7) => (a = 0, b = 1) => a + ((seed = (seed * 16807) % 2147483647) / 2147483647) * (b - a);
export const add = (parent, css = '', html = '') => { const e = document.createElement('div'); e.style.cssText = `position:absolute;left:0;top:0;${css}`; e.innerHTML = html; parent.append(e); return e; };
export const svg = (w, h, inner, css = '') => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="position:absolute;left:0;top:0;overflow:visible;${css}">${inner}</svg>`;
const show = (e, on) => { e.style.display = on ? '' : 'none'; };

/** Zoom that feels even: exponential, not linear. power > 1 starts slowly and falls in. */
export const zoom = (k, most, power = 2.3) => Math.exp(Math.log(most) * k ** power);
/** Points the camera of a flat layer at (x, y) and puts that point at (cx, cy) in the frame.
    Move a layer inside the section, never the section itself: its background has to keep filling the frame. */
export const look = (layer, { x, y, scale = 1, cx = 960, cy = 540, turn = 0 }) => { layer.style.transformOrigin = '0 0'; layer.style.transform = `translate(${cx}px,${cy}px) rotate(${turn}deg) scale(${scale}) translate(${-x}px,${-y}px)`; };

/** A strip of the street that repeats and slides by its depth: 1 is the road, 0.2 is far away. */
export function strip(parent, art, { w, y, depth, h = 700 }) {
  const n = Math.ceil(1920 / w) + 2, row = add(parent, `top:${y}px;width:${w * n}px;height:${h}px`, Array.from({ length: n }, (_, i) => `<div style="position:absolute;left:${i * w}px;top:0;width:${w + 1}px;height:${h}px">${art}</div>`).join(''));
  return (travel) => { row.style.transform = `translateX(${-((((travel * depth) % w) + w) % w)}px)`; };
}

/** The vehicle. body and wheel art are strings; wheels: [{ x, y, r, art }] on the body's own drawing.
    draw({ x, y, scale, t, jolts }): the wheels turn exactly as far as it travels, and each jolt rocks the body. */
export function ride(parent, { w, h, body, wheels }) {
  const root = add(parent, `width:${w}px;height:${h}px;transform-origin:0 0`), hull = add(root, `width:${w}px;height:${h}px;transform-origin:50% 100%`, body);
  const spins = wheels.map((o) => [o, add(root, `left:${o.x}px;top:${o.y}px;width:0;height:0`, o.art)]);
  return {
    root, hull, wheels: spins.map((s) => s[1]),
    draw({ x, y, scale = 1, t, travel = x, idle = 1, jolts = [], tilt = 0 }) {
      const kick = jolts.reduce((s, j) => s + ring(t, j, 26, 24, 9), 0);
      root.style.transform = `translate(${x}px,${y}px) scale(${scale})`;
      hull.style.transform = `translateY(${(Math.sin(t * 17) * 4 + Math.sin(t * 29) * 2) * idle + kick}px) rotate(${tilt + Math.sin(t * 13) * 0.3 * idle}deg)`;
      for (const [o, e] of spins) e.style.transform = `rotate(${(travel / (o.r * scale)) * (180 / Math.PI)}deg)`;
    },
  };
}

/* ---------- words ---------- */
const LAND = { // k is each letter's own progress, i its number, n how many there are. After k = 1 nothing moves.
  slam: (k) => `scale(${lerp(2.4, 1, ease.in(clamp(k * 2)))})`,
  rise: (k) => `translateY(${lerp(1.3, 0, ease.back(k))}em)`,
  drop: (k, i) => `translateY(${lerp(-4.4, 0, ease.fall(clamp(k * 1.7)))}em) scaleY(${1 - ring(k, 1 / 1.7, 0.2, 26, 9)}) rotate(${(i % 2 ? 1 : -1) * lerp(16, 0, clamp(k * 1.7))}deg)`,
  sweep: (k) => `translateX(${lerp(-9, 0, ease.out(k))}em) skewX(${lerp(24, 0, ease.soft(k))}deg)`,
  fan: (k, i, n) => `translateX(${lerp((n - 1) / 2 - i, 0, ease.back(k)) * 0.5}em) scale(${ease.back(k)}) rotate(${lerp((i - n / 2) * 34, 0, ease.soft(k))}deg)`,
};
/** Big letters that land one after another and then stand still. how: slam, rise, drop, sweep or fan.
    The word shrinks until it fits "max", so it can never leave the frame. Load the font first. */
export function word(parent, text, { at, x = 960, y, size, max = 1720, how = 'rise', each = 0.045, long = 0.5, css = '', out = Infinity }) {
  const row = add(parent, `left:${x}px;top:${y}px;font-size:${size}px;line-height:1;white-space:pre;${css}`), all = how === 'slam' ? [text] : [...text];
  row.dataset.text = text;
  row.innerHTML = all.map((c) => `<span style="display:inline-block;transform-origin:50% 86%">${c}</span>`).join('');
  const fit = Math.min(1, max / row.offsetWidth);
  row.style.fontSize = `${size * fit}px`;
  row.style.marginLeft = `${-row.offsetWidth / 2}px`;
  const letters = [...row.children];
  return Object.assign((t) => {
    show(row, t >= at && t < out);
    letters.forEach((e, i) => { const k = clamp((t - at - i * each) / long); e.style.opacity = k > 0 ? 1 : 0; e.style.transform = LAND[how](k, i, all.length); });
  }, { row, letters });
}
/** A quiet line that rises from behind an edge. The mask is taller than the line, so no "g" loses its tail. */
export function line(parent, text, { at, x, y, size, css = '', long = 0.65 }) {
  const mask = add(parent, `left:${x}px;top:${y}px;overflow:hidden;white-space:pre;padding:0 .08em .16em 0;font-size:${size}px;line-height:1.08;${css}`, `<div>${text}</div>`);
  return (t) => { mask.firstChild.style.transform = `translateY(${go(t, at, at + long, 125, 0, ease.out)}%)`; show(mask, t >= at); };
}

/* ---------- changes of scene ---------- */
const scallops = (k, w = 1920, n = 9) => { const h = 1080 / n, x = lerp(w + h, -h, k); return `path("M${x} 0${Array.from({ length: n }, (_, i) => `A${h / 2} ${h / 2} 0 0 0 ${x} ${(i + 1) * h}`).join('')}L${w + 400} 1080L${w + 400} 0Z")`; };
/** How the next scene comes in over the old one. k goes from 0 to 1; at 1 it fills the frame.
    edge: a slanted edge, pulled by whatever is at x. iris: a growing circle. scallop: an awning edge. drop: falls from above. */
export const seam = (e, how, k, { x = 960, y = 540, slant = 120 } = {}) => {
  show(e, k > 0);
  e.style.clipPath = k >= 1 || how === 'drop' ? 'none' : how === 'edge' ? `polygon(0 0,${x}px 0,${x + slant}px 100%,0 100%)` : how === 'iris' ? `circle(${2250 * k * k}px at ${x}px ${y}px)` : scallops(ease.both(k));
  e.style.transform = how === 'drop' ? `translateY(${lerp(-100, 0, ease.out(k))}%)` : 'none';
};
/** A card from the interface that grows from its real place until it is the next background. from and to: [x, y, w, h, corner]. */
export const grow = (e, from, to, k) => { const v = from.map((a, i) => lerp(a, to[i], k)); Object.assign(e.style, { left: `${v[0]}px`, top: `${v[1]}px`, width: `${v[2]}px`, height: `${v[3]}px`, borderRadius: `${v[4]}px` }); };

/* ---------- small helpers ---------- */
/** Something that jumps out: a sticker, a badge. Give the turn it ends with. */
export const pop = (e, t, at, turn = 0, long = 0.5) => { const k = seg(t, at, at + long); show(e, k > 0); e.style.transform = `scale(${ease.back(k)}) rotate(${lerp(turn - 80, turn, ease.soft(k))}deg)`; };
/** A landing: a short squash that settles. size 0.08 is light, 0.2 is heavy. */
export const squash = (t, at, size = 0.12) => { const s = ring(t, at, size, 22, 8); return `scale(${1 + s * 0.6},${1 - s})`; };
/** Pieces that fly out of one point, slow down and fall. art: a list of strings, each about 40 px. */
export function burst(parent, art, { at, x, y, n = 18, far = 360, seed = 3 }) {
  const r = dice(seed), all = Array.from({ length: n }, (_, i) => ({ a: (i / n) * Math.PI * 2 + r(-0.2, 0.2), d: r(0.45, 1) * far, turn: r(-260, 260), size: r(0.6, 1.5), e: add(parent, `left:${x}px;top:${y}px;width:0;height:0`, art[i % art.length]) }));
  return (t) => { const k = (t - at) / 0.95; for (const o of all) { show(o.e, k > 0 && k < 1); const f = ease.soft(clamp(k * 1.5)); o.e.style.transform = `translate(${Math.cos(o.a) * o.d * f}px,${Math.sin(o.a) * o.d * f + 620 * k * k}px) rotate(${o.turn * k}deg) scale(${o.size * clamp((1 - k) * 3)})`; } };
}
/** The pointer. path: [time, x, y] moves; it presses at every time in "clicks". Let the last move take it out of the frame. */
export function cursor(parent, path, clicks = []) {
  const e = add(parent, 'transform-origin:0 0;z-index:50', '<svg width="104" height="104" viewBox="0 0 24 24" style="overflow:visible"><path d="M4 2l15 11.2-7 .9 4 7.4-3 1.6-3.9-7.5L4 20.5z" fill="#fff" stroke="#14142b" stroke-width="1.3" stroke-linejoin="round"/></svg>');
  return (t) => {
    let i = path.findIndex((p) => t < p[0]);
    if (i < 0) i = path.length;
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i)], k = a === b ? 1 : ease.both(seg(t, Math.max(a[0], b[0] - 0.75), b[0]));
    const press = clicks.some((c) => t > c - 0.08 && t < c + 0.08) ? 0.8 : 1;
    show(e, t > path[0][0]);
    e.style.transform = `translate(${lerp(a[1], b[1], k)}px,${lerp(a[2], b[2], k)}px) scale(${press})`;
  };
}
