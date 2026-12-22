/* Movement for every style. All of it depends on the film time t in seconds, never on a clock.
   Each style file (lib/<style>.js) builds its world on top of this. */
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
