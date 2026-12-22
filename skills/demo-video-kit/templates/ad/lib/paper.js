/* A pop-up paper world in plain CSS 3D: a stage, cut-outs that swing up, standing letters, a hero with a face,
   and a cloud bank that hides the scene change. Everything is drawn from the film time t, in seconds.
   Axes: x to the right, y down (so up is negative), z towards the viewer. The ground is y = 0. */
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = {
  line: (k) => k,
  fall: (k) => k * k, // gravity
  in: (k) => k ** 3,
  soft: (k) => 1 - (1 - k) ** 3,
  out: (k) => (k >= 1 ? 1 : 1 - 2 ** (-10 * k)),
  both: (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2),
  back: (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2, // a little too far, then settles
};
export const go = (t, a, b, from, to, e = ease.out) => from + (to - from) * e(clamp((t - a) / (b - a)));
/** Keyframes: [time, value, ease into this key]. */
export const keys = (t, list) => {
  let i = list.findIndex((k) => t < k[0]);
  if (i === 0) return list[0][1];
  if (i < 0) return list.at(-1)[1];
  return go(t, list[i - 1][0], list[i][0], list[i - 1][1], list[i][1], list[i][2] ?? ease.both);
};
/** A hit that rings out: thuds, slaps, swings. */
export const ring = (t, at, size, speed = 20, stop = 8) => (t < at ? 0 : size * Math.cos((t - at) * speed) * Math.exp((at - t) * stop));
/** Puppets move on twos, like stop motion. Give the camera plain t, so it stays smooth. */
export const twos = (t, fps = 30) => (Math.floor((t * fps) / 2 + 1e-6) * 2) / fps;
export const blink = (t, times) => (times.some((b) => Math.abs(t - b) < 0.075) ? 1 : 0);
/** Hops: crouch, stretch, land, settle. list: [{ at, for, high }]. Gives y and squash. */
export const hops = (t, list) => {
  let y = 0, squash = 0;
  for (const h of list) {
    const k = (t - h.at) / h.for;
    if (k > 0 && k < 1) { y -= 4 * h.high * k * (1 - k); squash -= 0.13 * Math.abs(1 - 2 * k); }
    else if (k <= 0 && t > h.at - 0.17) squash += 0.17 * Math.sin(((t - h.at + 0.17) / 0.17) * (Math.PI / 2));
    else if (k >= 1) squash += ring(t, h.at + h.for, 0.2);
  }
  return { y, squash };
};

const add = (parent, css = '', html = '') => { const e = document.createElement('div'); e.style.cssText = `position:absolute;left:0;top:0;${css}`; e.innerHTML = html; parent.append(e); return e; };
const place = ({ x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0 }) => `translate3d(${x}px,${y}px,${z}px) rotateY(${ry}deg) rotateX(${rx}deg) rotateZ(${rz}deg)`;
const KEEP = 'transform-style:preserve-3d;'; // opacity, filter or overflow on such an element flattens it: put those on its children
let grain = '';
/** Paper fibre, made once from a seeded noise. Await it before building anything. */
export async function paperReady() {
  const c = document.createElement('canvas'); c.width = c.height = 320;
  const g = c.getContext('2d'), d = g.createImageData(320, 320); let s = 11;
  for (let i = 0; i < d.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = 226 + (s % 30); d.data.set([v, v, v, 255], i); }
  g.putImageData(d, 0, 0);
  grain = c.toDataURL();
  const img = new Image(); img.src = grain; await img.decode();
}
const paper = (colour) => `background:url(${grain}) ${colour};background-blend-mode:multiply;`;

/** The stage. look() takes the camera; around() is a camera that circles a point. */
export function stage(root, eye = 1500) {
  root.style.perspective = `${eye}px`;
  const world = add(root, `left:960px;top:540px;width:0;height:0;${KEEP}`);
  return { world, look: ({ x, y, z, pitch = 0, yaw = 0, roll = 0 }) => { world.style.transform = `translateZ(${eye}px) rotateZ(${roll}deg) rotateX(${-pitch}deg) rotateY(${yaw}deg) translate3d(${-x}px,${-y}px,${-z}px)`; } };
}
export const around = (x, y, z, far, yaw, pitch) => {
  const a = (yaw * Math.PI) / 180, b = (pitch * Math.PI) / 180;
  return { x: x - far * Math.sin(a) * Math.cos(b), y: y - far * Math.sin(b), z: z + far * Math.cos(a) * Math.cos(b), yaw, pitch };
};

/** A sheet lying down. Lift it at least 20 px above whatever is under it, or the two flicker into each other. */
export const floor = (world, { w, d, colour, x = 0, y = 0, z = 0, round }) => add(world, `left:${-w / 2}px;top:${-d / 2}px;width:${w}px;height:${d}px;${paper(colour)}${round ? 'border-radius:50%;' : ''}transform:translate3d(${x}px,${y}px,${z}px) rotateX(90deg);`);

/** A cut-out that swings up from the ground like a page in a pop-up book. art: an <svg> string or a picture address.
    Things on it (a door, a sign) belong inside "extra", a few pixels in front, never beside it at the same depth. */
export function cut(world, art, { w, h, x = 0, y = 0, z = 0, ry = 0, at = null, shadow = 0.24, extra = '' }) {
  const picture = art.trim().startsWith('<') ? art : `<img src="${art}" style="width:100%;height:100%">`;
  const root = add(world, `${KEEP}transform:${place({ x, y, z, ry })};`), box = `left:${-w / 2}px;top:${-h}px;width:${w}px;height:${h}px;transform-origin:50% 100%;`;
  const dark = shadow && add(root, `${box}filter:brightness(0) blur(5px);transform:translateY(-1px) rotateX(88deg) skewX(-32deg) scaleY(.55);`, picture);
  const card = add(root, box + KEEP, `<div style="position:absolute;inset:0">${picture}</div>${extra && `<div style="position:absolute;inset:0;transform:translateZ(6px)">${extra}</div>`}`);
  return (t) => {
    const up = at === null || t >= at, a = at === null ? 0 : go(twos(t), at, at + 0.6, 92, 0, ease.back);
    root.style.display = up ? '' : 'none';
    if (dark) dark.style.opacity = shadow * clamp(1 - a / 90);
    card.style.transform = `rotateX(${a}deg)`;
  };
}

/** Thick paper letters that stand up one after another. */
export function letters(world, text, { size, at, x = 0, y = 0, z = 0, colour, side, every = 0.045, font }) {
  const thick = Array.from({ length: 7 }, (_, i) => `${(i + 1) * 0.6}px ${i + 1}px 0 ${side}`).join(',');
  const row = add(world, `${KEEP}white-space:pre;display:flex;font:${font};font-size:${size}px;line-height:1;letter-spacing:-.02em;color:${colour};transform:${place({ x, y: y - size, z })};`);
  const all = [...text].map((c) => { const e = document.createElement('span'); e.textContent = c; e.style.cssText = `display:inline-block;transform-origin:50% 86%;text-shadow:${thick},11px 19px 16px rgba(10,10,30,.3)`; row.append(e); return e; });
  return (t) => all.forEach((e, i) => { const s = at + i * every, a = go(twos(t), s, s + 0.4, 95, 0, ease.back); e.style.opacity = twos(t) < s || Math.abs(a) > 93 ? 0 : 1; e.style.transform = `rotateX(${a}deg)`; });
}

/** The hero: a six-sided box with a face. Any product can be this box: a jar, a phone, a parcel, a book.
    draw({ x, y, z, ry, rz, squash, face: { lx, ly, lid, happy, worry, wink } }); lx and ly are where it looks, -1 to 1. */
export function hero(world, { w = 230, h = 210, d = w, colour, ink = '#1d2433', cheek = '#f2674a', label = '' }) {
  const shade = add(world, `left:${-w * 0.8}px;top:${-d * 0.6}px;width:${w * 1.6}px;height:${d * 1.2}px;background:radial-gradient(closest-side,rgba(15,12,35,.55),rgba(15,12,35,.25) 55%,transparent);`);
  const root = add(world, KEEP), wall = (ww, hh, css) => add(root, `left:${-ww / 2}px;top:${-hh}px;width:${ww}px;height:${hh}px;${paper(colour)}box-shadow:inset 0 0 0 2px rgba(255,255,255,.35),inset 0 0 26px rgba(40,20,10,.2);${css}`, '<i style="position:absolute;inset:0;background:#1a1030"></i>');
  const sides = { back: wall(w, h, `transform:translateZ(${-d / 2}px)`), left: wall(d, h, `transform:translateX(${-w / 2}px) rotateY(-90deg)`), right: wall(d, h, `transform:translateX(${w / 2}px) rotateY(90deg)`), front: wall(w, h, `transform:translateZ(${d / 2}px)`) };
  const top = wall(w, d, `top:${-d / 2}px;transform:translateY(${-h}px) rotateX(90deg)`);
  top.firstChild.style.opacity = 0;
  const face = add(sides.front, 'width:100%;height:100%;');
  if (label) add(sides.right, 'width:100%;height:100%;', label);
  const eye = (cx, s, f) => {
    const x = cx + f.lx * 11, y = 98 + f.ly * 9, joy = f.happy > 0.5 || (s > 0 && f.wink > 0.5);
    const brow = f.worry > 0.05 ? `<path d="M${x - 16} ${y - 34} h32" transform="rotate(${s * 22 * f.worry} ${x} ${y - 34})" stroke="${ink}" stroke-width="6.5" stroke-linecap="round"/>` : '';
    return brow + (joy ? `<path d="M${x - 19} ${y + 7} Q${x} ${y - 21} ${x + 19} ${y + 7}" fill="none" stroke="${ink}" stroke-width="8" stroke-linecap="round"/>`
      : `<g transform="translate(${x} ${y}) scale(1 ${Math.max(0.1, 1 - f.lid)})"><ellipse rx="15.5" ry="20" fill="${ink}"/><circle cx="${5 + f.lx * 2}" cy="-7" r="5.6" fill="#fff"/></g>`);
  };
  return ({ x = 0, y = 0, z = 0, ry = 0, rz = 0, squash = 0, face: look = {} }) => {
    const f = { lx: 0, ly: 0, lid: 0, happy: 0, worry: 0, wink: 0, ...look }, r = (ry * Math.PI) / 180, dim = (k) => clamp((0.8 - k) * 0.36, 0, 0.5);
    root.style.transform = `translate3d(${x}px,${y}px,${z}px) scale3d(${1 + squash * 0.6},${1 - squash},${1 + squash * 0.6}) rotateY(${ry}deg) translateY(${-h / 2}px) rotateZ(${rz}deg) translateY(${h / 2}px)`;
    // the light stays where it is, so a turning side gets darker or lighter
    for (const [name, k] of [['front', -0.45 * Math.sin(r) + 0.7 * Math.cos(r)], ['right', -0.45 * Math.cos(r) - 0.7 * Math.sin(r)], ['left', 0.45 * Math.cos(r) + 0.7 * Math.sin(r)], ['back', -0.4]]) sides[name].firstChild.style.opacity = dim(k);
    shade.style.transform = `translate3d(${x}px,-2px,${z}px) rotateX(90deg) scale(${clamp(1 + y / 900, 0.4, 1)})`;
    shade.style.opacity = clamp(1 + y / 500, 0.15, 1);
    const mx = 120 + f.lx * 11, my = 134 + f.ly * 9;
    face.innerHTML = `<svg viewBox="0 0 240 210" preserveAspectRatio="xMidYMid meet" style="position:absolute;width:100%;height:100%"><g fill="${cheek}" opacity=".45"><ellipse cx="${47 + f.lx * 7}" cy="${136 + f.ly * 5}" rx="17" ry="10"/><ellipse cx="${193 + f.lx * 7}" cy="${136 + f.ly * 5}" rx="17" ry="10"/></g>${eye(78, -1, f)}${eye(162, 1, f)}${f.happy > 0.5 ? `<path d="M${mx - 14} ${my} q14 24 28 0z" fill="${ink}" stroke="${ink}" stroke-width="5" stroke-linejoin="round"/>` : `<path d="M${mx - 12} ${my + 6 * f.worry} q12 ${10 - 20 * f.worry} 24 0" fill="none" stroke="${ink}" stroke-width="6" stroke-linecap="round"/>`}</svg>`;
  };
}

/** A bank of clouds rushes past and fills the frame at the moment "at": switch scenes there.
    way 1: the camera climbs, -1: it dives. Uses plain t, because it is fast and needs the motion blur. */
export function clouds(root, { at, way = 1, span = 0.5, colours = ['#a9c7ee', '#e6eef9', '#fffaf2'] }) {
  const layers = colours.map((c, n) => {
    const pad = [150, 70, 0][n] ?? 0, puffs = (y) => Array.from({ length: 11 }, (_, i) => { const r = 170 + ((i * 7 + n * 5 + (y ? 3 : 0)) % 6) * 14; return `<i style="position:absolute;left:${i * 200 - 60 - r}px;top:${y - r}px;width:${2 * r}px;height:${2 * r}px;border-radius:50%;background:${c}"></i>`; }).join('');
    return { pad, el: add(root, `width:1920px;height:${1300 + pad * 2}px;`, `<i style="position:absolute;inset:0 -80px;background:${c}"></i>${puffs(10)}${puffs(1290 + pad * 2)}`) };
  });
  return (t) => { const k = (t - at) / span; for (const { el, pad } of layers) { el.style.display = Math.abs(k) > 1 ? 'none' : ''; el.style.transform = `translateY(${way * k * 2350 - 110 - pad}px)`; } };
}
