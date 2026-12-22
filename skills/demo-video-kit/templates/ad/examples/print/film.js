/* A 29-second film in the screen print world of lib/print.js. To use it: cp -R examples/print/. . (inside ad/).
   A sunflower that has never seen the sun gets a lift. The round shape carries it: flower, wheel, picture in the app, sun. */
import { clock } from './lib/cues.js';
import { clamp, ease, go, keys, ring } from './lib/motion.js';
import { add, burst, cursor, dice, grow, lerp, line, look, pop, ride, seam, seg, squash, strip, svg, word, zoom } from './lib/print.js';

const cues = await (await fetch('cues.json')).json(), at = clock(cues.grid), END = at(cues.end), $ = (s) => document.querySelector(s);
await Promise.all(['800 200px', '700 46px'].map((f) => document.fonts.load(`${f} "Bricolage Grotesque Variable"`)));
const [NIGHT, BLUE, CREAM, RED, SUN, TEAL, MINT, SOIL, LEAF] = ['#1d1647', '#3a2a86', '#fff1d8', '#e8492d', '#f8b62d', '#17807a', '#a5d8c6', '#57290f', '#2f8f55'];

/* ---------- pictures: flat shapes, each with a second colour a few pixels off, like a print ---------- */
const petals = (n, r, len, wide, fill, turn = 0) => Array.from({ length: n }, (_, i) => `<path d="M0 ${-r}C${wide} ${-r - len * 0.35} ${wide * 0.7} ${-r - len * 0.8} 0 ${-r - len}C${-wide * 0.7} ${-r - len * 0.8} ${-wide} ${-r - len * 0.35} 0 ${-r}Z" fill="${fill}" transform="rotate(${turn + (i * 360) / n})"/>`).join('');
// Both round things share one drawing of petals, so one can turn into the other.
const HEAD = `<g>${petals(16, 46, 62, 22, RED, 11)}${petals(16, 44, 60, 20, SUN)}<circle r="54" fill="${SOIL}"/><circle r="38" fill="none" stroke="${RED}" stroke-width="5" stroke-dasharray="5 9"/><circle r="20" fill="none" stroke="${SUN}" stroke-width="5" stroke-dasharray="4 8"/></g>`;
const wheel = (r) => `<svg style="position:absolute;overflow:visible" width="1" height="1"><g transform="scale(${r / 100})"><circle r="100" fill="${NIGHT}"/><circle r="82" fill="${CREAM}"/>${petals(12, 26, 50, 15, SUN)}<circle r="30" fill="${SOIL}"/><circle r="19" fill="none" stroke="${SUN}" stroke-width="4" stroke-dasharray="4 7"/></g></svg>`;
const VAN = svg(900, 560, `<path d="M52 482V190Q52 128 114 128H560Q604 128 632 164L736 300Q868 312 880 384V482Z" fill="${NIGHT}" transform="translate(9 9)"/>
  <path d="M44 474V182Q44 120 106 120H552Q596 120 624 156L728 292Q860 304 872 376V474Z" fill="${RED}"/><path d="M44 372H872V474H44Z" fill="${NIGHT}" opacity=".22"/>
  <path d="M556 160Q586 160 604 184L684 292H532V160Z" fill="${MINT}"/><path d="M560 176L620 292H588L545 200Z" fill="#fff" opacity=".5"/><path d="M514 146V470" stroke="${NIGHT}" stroke-width="5" opacity=".5"/>
  <path d="M84 190H480V250Q447 282 414 250Q381 282 348 250Q315 282 282 250Q249 282 216 250Q183 282 150 250Q117 282 84 250Z" fill="${CREAM}"/>${[150, 282, 414].map((x) => `<path d="M${x} 190H${Math.min(480, x + 66)}V250Q${x + 33} 282 ${x} 250Z" fill="${SUN}"/>`).join('')}
  <circle cx="850" cy="396" r="20" fill="${CREAM}"/><path d="M836 452H896V478H836Z" fill="${CREAM}"/><path d="M90 104H470M130 104V122M430 104V122" stroke="${NIGHT}" stroke-width="13" stroke-linecap="round"/>
  <path d="M126 474a104 104 0 0 1 208 0Z M596 474a104 104 0 0 1 208 0Z" fill="${NIGHT}"/>`);
const van = (parent) => ride(parent, { w: 900, h: 560, body: VAN, wheels: [{ x: 230, y: 474, r: 86, art: wheel(86) }, { x: 700, y: 474, r: 86, art: wheel(86) }] });
const ROOF = [280, 100], FLOOR = 560; // on the van's own drawing: where the pot stands, where the wheels touch the road

/** The flower: it bends, looks around and stretches. (x, y) is where its pot stands. */
function flower(parent) {
  const root = add(parent, 'width:0;height:0'), pic = (inner) => add(root, '', `<svg width="1" height="1" style="position:absolute;overflow:visible">${inner}</svg>`).firstChild;
  const plant = pic(`<path fill="none" stroke="${LEAF}" stroke-width="17" stroke-linecap="round"/><g fill="${LEAF}"><path d="M0 0C46 -58 112 -50 134 -12C92 22 36 22 0 0Z"/><path d="M0 0C-46 -58 -112 -50 -134 -12C-92 22 -36 22 0 0Z"/></g>`), head = pic(HEAD);
  pic(`<path d="M-84 -122H84L62 0H-62Z" fill="${NIGHT}" transform="translate(7 5)"/><path d="M-84 -122H84L62 0H-62Z" fill="${RED}"/><path d="M-96 -150H96V-112H-96Z" fill="${CREAM}"/>`);
  const [stem, leaves] = plant.children;
  return ({ x, y, scale = 1, bend = 0, turn = 0, tall = 330, size = 1.35, squeeze = '' }) => {
    const a = (bend * Math.PI) / 180, hx = Math.sin(a) * tall * 0.8, hy = -130 - Math.cos(a) * tall;
    root.style.transform = `translate(${x}px,${y}px) scale(${scale}) ${squeeze}`;
    stem.setAttribute('d', `M0 -120C0 ${-130 - tall * 0.55} ${hx * 0.25} ${hy - 10} ${hx} ${hy}`);
    leaves.setAttribute('transform', `translate(${hx * 0.12} ${-130 - tall * 0.36}) rotate(${bend * 0.25})`);
    head.style.transform = `translate(${hx}px,${hy}px) rotate(${turn}deg) scale(${size})`;
    return { x: x + hx * scale, y: y + hy * scale };
  };
}
const house = (x, w, h, wall, roof, n) => `<g transform="translate(${x} ${620 - h})"><path d="M8 8H${w + 8}V${h}H8Z" fill="${NIGHT}" opacity=".35"/><path d="M0 0H${w}V${h}H0Z" fill="${wall}"/>${n % 2 ? `<path d="M-14 0L${w / 2} -86L${w + 14} 0Z" fill="${roof}"/>` : `<path d="M-12 -28H${w + 12}V8H-12Z" fill="${roof}"/>`}${Array.from({ length: Math.floor((w - 40) / 74) * Math.floor((h - 150) / 96) }, (_, i) => { const c = Math.floor((w - 40) / 74); return `<rect x="${32 + (i % c) * 74}" y="${36 + Math.floor(i / c) * 96}" width="44" height="58" fill="${(i * 7 + n) % 5 ? NIGHT : CREAM}" opacity="${(i * 7 + n) % 5 ? 0.75 : 1}"/>`; }).join('')}<path d="M${w / 2 - 28} ${h}V${h - 88}H${w / 2 + 28}V${h}Z" fill="${NIGHT}"/></g>`;
const tree = (x, k = 1) => `<g transform="translate(${x} 620) scale(${k})"><path d="M-8 0V-120H8V0Z" fill="${SOIL}"/><circle cy="-170" r="82" fill="${LEAF}"/><circle cx="-26" cy="-196" r="34" fill="${MINT}" opacity=".45"/></g>`;
const STREET = svg(1840, 620, house(40, 270, 360, SUN, RED, 1) + tree(372) + house(440, 230, 450, CREAM, TEAL, 2) + house(690, 300, 300, RED, NIGHT, 3) + tree(1056, 1.15) + house(1140, 250, 420, TEAL, SUN, 4) + house(1410, 280, 330, CREAM, RED, 5) + tree(1760));
const FAR = svg(1500, 620, Array.from({ length: 10 }, (_, i) => { const h = 190 + ((i * 97) % 230); return `<path d="M${i * 150} ${620 - h}h132V620h-132Z" fill="${TEAL}" opacity=".3"/>`; }).join(''));
const PETAL = `<svg width="1" height="1" style="overflow:visible"><g transform="translate(0 30)">${petals(1, 0, 56, 20, SUN)}</g></svg>`, DOT = `<svg width="1" height="1" style="overflow:visible"><circle r="13" fill="${RED}"/></svg>`;

/* ---------- 1: a window at night. The first frame is already the picture ---------- */
const L1 = $('#s1 .layer'), r1 = dice(11);
add(L1, 'left:380px;top:-160px;width:1160px;height:1000px', svg(1160, 1000, `<path d="M0 0H1160V1000H0Z" fill="${BLUE}"/>${Array.from({ length: 60 }, () => `<circle cx="${r1(20, 1140)}" cy="${r1(20, 860)}" r="${r1(1.5, 5)}" fill="${CREAM}" opacity="${r1(0.4, 1)}"/>`).join('')}<path d="M240 250a92 92 0 1 0 110 118a76 76 0 1 1 -110 -118Z" fill="${CREAM}"/>`));
const never = word(L1, 'Never?', { at: at('1:0'), x: 750, y: 300, size: 300, max: 620, how: 'rise', css: `color:${CREAM};` });
add(L1, 'left:340px;top:-200px;width:1240px;height:1090px', svg(1240, 1090, `<path d="M20 20H1220V1070H20Z" fill="none" stroke="#0f0a2c" stroke-width="42"/><path d="M620 20V200" stroke="#0f0a2c" stroke-width="26"/>`));
add(L1, 'left:-400px;top:900px;width:2800px;height:900px;background:#0f0a2c');
add(L1, `left:-400px;top:892px;width:2800px;height:16px;background:${RED}`);
const f1 = flower(L1), STAND = [1330, 892];

/* ---------- 2: the van drags the day in behind it ---------- */
const L2 = $('#s2 .layer'), S = 0.86, ROAD = 934, vy = ROAD - FLOOR * S, IN = at('2:0'), HOP = [at('2:2'), at('2:3')], DIVE = [at('3:1.4'), at('4:0')];
const streets = [strip(L2, FAR, { w: 1500, y: 214, depth: 0.25, h: 620 }), strip(L2, STREET, { w: 1840, y: 246, depth: 0.6, h: 620 })];
add(L2, `left:-900px;top:862px;width:4200px;height:1400px;background:${NIGHT}`);
const dashes = strip(L2, `<i style="position:absolute;top:0;width:150px;height:14px;background:${CREAM}"></i>`, { w: 300, y: 992, depth: 1, h: 20 });
add(L2, `left:-900px;top:856px;width:4200px;height:14px;background:${CREAM}`);
const v2 = van(L2), f2 = flower(L2);
const vanX = (t) => go(t, IN - 0.1, HOP[0] - 0.1, -1050, 190, ease.soft) + go(t, HOP[1] + 0.15, DIVE[0] + 0.4, 0, 330, ease.both);
const gone = (t) => { const k = Math.max(0, t - HOP[1] - 0.1); return 900 * k * clamp(k / 1.2); }; // how far the street has moved by

/* ---------- 3: the wheel becomes the picture in the app ---------- */
const S3 = $('#s3'), TAP = at('5:0'), OUT = [at('5:2.2'), at('6:0')], PHONE = [250, 70, 520, 1100];
const phone = add(S3, `left:${PHONE[0]}px;top:${PHONE[1]}px;width:${PHONE[2]}px;height:${PHONE[3]}px;border-radius:74px;background:${NIGHT};transform-origin:50% 100%`, `<div style="position:absolute;inset:20px;border-radius:56px;background:${CREAM}"></div>
  <div style="position:absolute;left:0;top:480px;width:100%;text-align:center;font-size:66px">Sunflower</div><div style="position:absolute;left:0;top:560px;width:100%;text-align:center;font-size:34px;font-weight:700;letter-spacing:0">Sample screen</div>`);
const button = add(phone, `left:60px;top:650px;width:400px;height:124px;border-radius:30px;background:${NIGHT};color:${CREAM};font-size:52px;line-height:120px;text-align:center`, 'Send it');
const disc = add(S3, 'width:0;height:0', wheel(100)), DISC = [PHONE[0] + PHONE[2] / 2, 318, 150];
const tapWords = [word(S3, 'One tap', { at: at('4:1.5'), x: 1330, y: 190, size: 270, max: 1020, how: 'rise' })];
const card = add(S3, `background:${BLUE};overflow:hidden;box-shadow:0 26px 0 rgba(29,22,71,.25)`), cardVan = van(card), CARD = [PHONE[0] + 60, 830, 400, 190, 30];
const HOLD = [900, 560, 860, 400, 44], away = add(card, `left:0;top:34px;width:860px;text-align:center;color:${CREAM};font-size:84px;line-height:1.1`, 'On its way');
const party = burst(S3, [PETAL, DOT], { at: TAP, x: PHONE[0] + 260, y: 782, n: 20, far: 420 });
const hand = cursor(S3, [[at('4:2'), 1500, 1180], [TAP - 0.06, 600, 790], [at('5:1.2'), 600, 790], [at('5:2.4'), 1300, 1240]], [TAP]);

/* ---------- 4: three quick places, two beats each ---------- */
const [A, B4, C4] = [at('6:0'), at('6:2'), at('7:0')], UP = -15, IRIS = 0.42;
const bridge = add($('#s4a'), '', svg(1920, 1080, `<path d="M0 760H1920V1080H0Z" fill="${TEAL}"/>${Array.from({ length: 12 }, (_, i) => `<path d="M${i * 170 - 40} ${900 + (i % 3) * 52}q42 -26 84 0t84 0" fill="none" stroke="${MINT}" stroke-width="9" stroke-linecap="round"/>`).join('')}<path d="M-20 690H1940V742H-20Z" fill="${NIGHT}"/>${[0, 1, 2].map((i) => `<path d="M${i * 640} 742V960H${i * 640 + 60}a260 200 0 0 1 520 0H${i * 640 + 640}V742Z" fill="${NIGHT}"/>`).join('')}`));
const over = word($('#s4a'), 'Over', { at: A, x: 1300, y: 60, size: 430, how: 'sweep', css: `color:${CREAM};` }), va = van($('#s4a')), fa = flower($('#s4a'));
const stall = (x, c) => `<g transform="translate(${x} 500)"><path d="M20 130H380V420H20Z" fill="${NIGHT}"/><path d="M0 250H400V420H0Z" fill="${SOIL}"/>${[0, 1, 2, 3, 4].map((i) => `<circle cx="${50 + i * 75}" cy="244" r="38" fill="${[SUN, RED, MINT, SUN, RED][(i + c) % 5]}"/>`).join('')}${[0, 1, 2, 3, 4].map((i) => `<path d="M${i * 80} 0H${i * 80 + 80}V110a40 40 0 0 1 -80 0Z" fill="${i % 2 ? CREAM : c % 2 ? RED : SUN}"/>`).join('')}</g>`;
const stalls = strip($('#s4b'), svg(1840, 960, [0, 1, 2, 3].map((i) => stall(i * 460 + 30, i)).join('')), { w: 1840, y: 0, depth: 1, h: 960 });
add($('#s4b'), `left:0;top:916px;width:1920px;height:300px;background:${NIGHT}`);
const past = word($('#s4b'), 'Past', { at: B4 + 0.06, x: 1300, y: 50, size: 430, how: 'drop', css: `color:${CREAM};` }), vb = van($('#s4b')), fb = flower($('#s4b'));
const Lc = $('#s4c .layer');
add(Lc, 'left:-600px;top:980px;width:3400px;height:2200px;transform-origin:0 0;transform:rotate(-15deg) translate(-120px,120px)', `<div style="position:absolute;inset:0;background:${LEAF}"></div><div style="position:absolute;inset:0 0 auto;height:26px;background:${NIGHT}"></div>`);
const up = word(Lc, 'Up', { at: C4 + 0.1, x: 430, y: 60, size: 480, how: 'fan', css: `color:${NIGHT};` }), climb = add(Lc, 'width:0;height:0;transform-origin:0 0'), vc = van(climb), fc = flower(climb);
const MEET = [at('7:2.4'), at('8:0')];

/* ---------- 5: the sun ---------- */
const L5 = $('#s5 .layer'), BACK = [at('8:0'), at('8:2.6')], RISE = [at('8:1.2'), at('9:0')], FILL = [at('9:2.4'), at('10:0')], SUNAT = [1270, 470, 300];
const rays = add(L5, `left:${SUNAT[0]}px;top:0;width:0;height:0`, `<svg width="1" height="1" style="overflow:visible">${petals(20, 350, 420, 60, SUN)}</svg>`), sun = add(L5, `left:${SUNAT[0]}px;top:0;width:0;height:0`, `<svg width="1" height="1" style="overflow:visible"><circle r="312" fill="${RED}" cx="9" cy="9"/><circle r="300" fill="${SUN}"/></svg>`);
add(L5, 'left:-3000px;top:700px', svg(8000, 3000, `<path d="M0 260Q1500 60 3000 190T5200 130T8000 260V3000H0Z" fill="${TEAL}"/><path d="M0 330Q2200 210 3500 225T8000 420V3000H0Z" fill="${LEAF}"/>`));
const v5 = van(L5), f5 = flower(L5);

/* ---------- 6: end card, in the colour of the sun ---------- */
const S6 = $('#s6'), GO = at('11:0');
const ledge = add(S6, '', svg(1920, 1080, `<path d="M0 900H1920V1080H0Z" fill="${RED}"/><path d="M0 892H1920V908H0Z" fill="${NIGHT}"/>`));
const end = [line(S6, 'Where will', { at: at('10:0.2'), x: 130, y: 150, size: 196 }), line(S6, 'yours go?', { at: at('10:0.8'), x: 130, y: 345, size: 196 })];
const real = add(S6, `left:138px;top:640px;padding:0 48px;height:112px;line-height:106px;border-radius:26px;background:${NIGHT};color:${CREAM};font-size:52px;transform-origin:0 50%`, 'Your real button');
const site = line(S6, 'example.com', { at: at('10:2.4'), x: 142, y: 782, size: 46, css: 'font-weight:700;letter-spacing:0;' });
const halo = add(S6, 'left:1130px;top:110px;width:620px;height:620px;border-radius:50%;background:' + CREAM);
const f6 = flower(S6), last = burst(S6, [PETAL, DOT], { at: GO, x: 1440, y: 330, n: 22, far: 560, seed: 9 });
const hand6 = cursor(S6, [[at('10:2'), 1990, 1000], [GO - 0.06, 520, 706], [at('11:0.8'), 520, 706], [at('11:2'), 1500, 1200]], [GO]);

/** The van with the flower on its roof. */
const drive = (v, f, t, { x, y, scale = 1, travel = x, bend = 0, turn = 0, size, jolts = [], tilt = 0, tall }) => {
  v.draw({ x, y, scale, t, travel, jolts, tilt });
  const bump = Math.sin(t * 17) * 4 * scale + jolts.reduce((s, j) => s + ring(t, j, 26, 24, 9), 0) * scale;
  return f({ x: x + ROOF[0] * scale, y: y + ROOF[1] * scale + bump, scale: scale * 0.8, bend: bend + Math.sin(t * 5) * 3, turn, size, tall });
};

/** Every scene change: when, and what kind. review.mjs reads it. */
window.scenes = [{ at: IN, how: 'drive-in' }, { at: DIVE[1], how: 'match cut' }, { at: A, how: 'growing card' }, { at: B4, how: 'awning' }, { at: C4, how: 'iris' }, { at: MEET[1], how: 'match cut' }, { at: FILL[1], how: 'colour flood' }];

window.render = (t) => {
  const on = (id, a, b) => { const yes = t >= a && t < b; $(id).style.display = yes ? '' : 'none'; return yes; };

  // the flower waits, looks up at the word "sun", and jumps onto the roof
  const k = seg(t, ...HOP), hopped = { bend: keys(t, [[0, 38], [at('0:3'), 34], [at('1:0'), -4, ease.back], [at('1:2'), 2], [at('2:0'), -26, ease.soft], [HOP[0], 6], [HOP[1], -18]]), turn: keys(t, [[0, 30], [at('1:0'), -12], [HOP[0], 0], [HOP[1], 0]]) };
  const home = [vanX(HOP[1]) + ROOF[0] * S, vy + ROOF[1] * S];
  const wait = { x: lerp(STAND[0], home[0], k), y: lerp(STAND[1], home[1], k) - 4 * 170 * k * (1 - k), scale: lerp(1, S * 0.8, k), squeeze: k > 0 && k < 1 ? 'scale(.94,1.08)' : squash(t, at('1:0'), 0.05), ...hopped };

  if (on('#s1', 0, at('2:1.5'))) {
    never(t); f1(wait);
    look(L1, { x: go(t, 0, at('1:0.5'), 1210, 960, ease.both), y: go(t, 0, at('1:0.5'), 610, 540, ease.both), scale: go(t, 0, at('1:0.5'), 1.5, 1, ease.both) });
  }
  if (on('#s2', IN - 0.1, DIVE[1])) {
    const x = vanX(t), far = gone(t), edge = x + 900 * S;
    seam($('#s2'), 'edge', edge > 2100 || t > IN + 0.85 ? 1 : 0.5, { x: edge - 90 + go(t, IN + 0.25, IN + 0.85, 0, 1300, ease.in), slant: 150 });
    streets.forEach((s) => s(far + 400)); dashes(far);
    v2.draw({ x, y: vy, scale: S, t, travel: x + far, jolts: [HOP[1]] });
    if (k < 1) f2(wait); else drive({ draw() {} }, f2, t, { x, y: vy, scale: S, bend: keys(t, [[HOP[1], -18], [at('3:0.5'), -30], [DIVE[1], -34]]), jolts: [HOP[1]] });
    const z = seg(t, ...DIVE), hub = [x + 230 * S, vy + 474 * S], aim = ease.both(clamp(z * 1.3));
    look(L2, { x: hub[0], y: hub[1], cx: lerp(hub[0], 960, aim), cy: lerp(hub[1], 540, aim), scale: zoom(z, 16) });
  }
  if (on('#s3', DIVE[1], OUT[1])) {
    const s = go(t, DIVE[1], DIVE[1] + 0.95, 0, 1, ease.out), big = (86 * S * 16) / 100, spin = ((vanX(DIVE[1]) + gone(DIVE[1])) / (86 * S)) * (180 / Math.PI);
    disc.style.transform = `translate(${lerp(960, DISC[0], s)}px,${lerp(540, DISC[1], s)}px) scale(${Math.exp(lerp(Math.log(big), Math.log(DISC[2] / 100), s))}) rotate(${spin + 200 * s + (t - DIVE[1]) * 14}deg)`;
    phone.style.transform = `translateY(${go(t, DIVE[1] + 0.12, DIVE[1] + 0.85, 1100, 0, ease.out)}px)`;
    button.style.transform = squash(t, TAP, 0.16);
    tapWords.forEach((w) => w(t)); hand(t); party(t);
    const g = ease.back(seg(t, TAP + 0.12, TAP + 0.62)), f = ease.in(seg(t, ...OUT));
    card.style.display = t > TAP + 0.12 ? '' : 'none';
    if (f > 0) grow(card, HOLD, [-20, -20, 1960, 1120, 0], f); else grow(card, CARD, HOLD, g);
    away.style.opacity = clamp(g * 2 - 1) * (1 - clamp(f * 4)); away.style.transform = `scale(${lerp(0.5, 1, clamp(g))})`; away.style.transformOrigin = '50% 0';
    cardVan.draw({ x: go(t, TAP + 0.2, OUT[0], -420, 330, ease.soft) + f * 1700, y: 166, scale: 0.38, t });
  }
  if (on('#s4a', A, B4 + 0.4)) { over(t); bridge.style.transform = `translateY(${go(t, A, A + 0.35, 400, 0, ease.soft)}px)`; drive(va, fa, t, { x: go(t, A, B4 + 0.4, -700, 440, ease.line), y: 690 - FLOOR * 0.62, scale: 0.62, bend: -26 }); }
  if (on('#s4b', B4 - 0.1, C4 + IRIS)) { seam($('#s4b'), 'scallop', seg(t, B4 - 0.1, B4 + 0.28)); past(t); stalls((t - B4) * 1500 + 300); drive(vb, fb, t, { x: go(t, B4, C4 + IRIS, 90, 330, ease.line), y: 936 - FLOOR * 0.72, scale: 0.72, travel: (t - B4) * 1700, bend: -30 }); }
  if (on('#s4c', C4 - 0.04, MEET[1])) {
    seam($('#s4c'), 'iris', seg(t, C4 - 0.04, C4 + IRIS), { x: 1100, y: 620 });
    up(t);
    const x = go(t, C4 - 0.1, MEET[1], 640, 1240, ease.soft), rad = (UP * Math.PI) / 180, s = 0.66;
    climb.style.transform = `translate(-480px,1090px) rotate(${UP}deg)`;
    const h = drive(vc, fc, t, { x: x + 330, y: -FLOOR * s + 8, scale: s, travel: x * 2, bend: keys(t, [[C4, -24], [MEET[0], 6]]), turn: keys(t, [[C4, 0], [MEET[1], 15]]) });
    const p = [-480 + h.x * Math.cos(rad) - h.y * Math.sin(rad), 1090 + h.x * Math.sin(rad) + h.y * Math.cos(rad)], z = seg(t, ...MEET), aim = ease.both(clamp(z * 1.3));
    look(Lc, { x: p[0], y: p[1], cx: lerp(p[0], 960, aim), cy: lerp(p[1], 540, aim), scale: zoom(z, 26) });
  }
  if (on('#s5', MEET[1], FILL[1])) {
    const y = go(t, ...RISE, 1240, SUNAT[1], ease.out), b = seg(t, ...BACK), rise = seg(t, ...RISE);
    sun.style.transform = `translateY(${y}px)`; rays.style.transform = `translateY(${y}px) rotate(${t * 7}deg) scale(${go(t, at('8:2.5'), at('9:0.4'), 0.4, 1, ease.back)})`;
    const h = drive(v5, f5, t, { x: 330, y: 930 - FLOOR * 0.7, scale: 0.7, travel: go(t, BACK[0], BACK[1], -300, 0), bend: keys(t, [[BACK[0], 0], [RISE[0] + 0.2, 0], [at('9:0'), 34]]), turn: keys(t, [[BACK[0], 0], [at('9:0'), 24]]), tall: go(t, RISE[0] + 0.3, at('9:0.5'), 330, 440, ease.both), size: go(t, RISE[0] + 0.3, at('9:0.5'), 1.35, 1.6, ease.both) });
    const e = ease.both(b), wide = Math.exp(lerp(Math.log((26 * 0.66) / 0.7), 0, e)), f = seg(t, ...FILL), aim = ease.both(clamp(f * 1.3));
    if (f > 0) look(L5, { x: SUNAT[0], y, cx: lerp(SUNAT[0], 960, aim), cy: lerp(y, 540, aim), scale: zoom(f, 5) });
    else look(L5, { x: h.x, y: h.y, cx: lerp(960, h.x, e), cy: lerp(540, h.y, e), scale: wide });
  }
  if (on('#s6', FILL[1], END + 1)) {
    end.forEach((d) => d(t)); site(t);
    ledge.style.transform = `translateY(${go(t, FILL[1], FILL[1] + 0.35, 190, 0, ease.soft)}px)`; halo.style.transform = `scale(${ease.back(seg(t, FILL[1] + 0.02, FILL[1] + 0.5))})`;
    real.style.display = t >= at('10:1.8') ? '' : 'none';
    real.style.transform = `scaleX(${ease.back(seg(t, at('10:1.8'), at('10:2.6')))}) ${squash(t, GO, 0.12)}`;
    f6({ x: 1440, y: 896, scale: 1.2, bend: keys(t, [[FILL[1], -20], [at('10:1'), 8, ease.back], [GO, -14], [at('11:0.6'), 6, ease.back]]) + Math.sin(t * 3) * 3, turn: Math.sin(t * 2) * 8, squeeze: `${squash(t, GO, 0.08)} scale(${ease.back(seg(t, FILL[1] + 0.12, at('10:1')))})` });
    last(t); hand6(t);
  }
};
Promise.all([...document.images].map((i) => i.decode().catch(() => { throw new Error(`cannot show ${i.src}`); }))).then(() => { window.render(0); window._ok(END); }, window._no);
