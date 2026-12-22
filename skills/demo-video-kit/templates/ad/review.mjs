#!/usr/bin/env node
// Looks at the film the way a strict viewer would, before the full render. Run it after: npm run voice, npm run draft
//   node review.mjs              words on screen, pace, voice, scene changes, and the standard sheets in out/review/
//   node review.mjs --no-sheets  only the measurements, a few seconds
// FAIL has to be fixed. LOOK is a question: fix it, or know why it is right.
// Words: put data-decor on text that nobody has to read (a sticker, a crowd of words flying past).
// Scenes: film.js can set window.scenes = [{ at, how }] so the changes are checked and drawn too.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { openStage, at, cues, END, FPS, ROOT } from './lib/stage.mjs';

// Measured on two finished ads of 55 s that their owners approved. Very different styles, almost the same numbers.
const LIKE = { big: 4, wait: [5.5, 8.3], still: [0.1, 0.3], calm: [0.6, 2.4], share: [48, 58], words: [90, 99], gap: [2.8, 4.4], tail: [4, 5.6] };
let fails = 0, looks = 0;
const say = (state, name, detail) => { fails += state === 'FAIL'; looks += state === 'LOOK'; console.log(`${state.padEnd(4)}  ${name}: ${detail}`); };
const judge = (ok, name, detail, hint) => say(ok ? 'ok' : 'LOOK', name, detail + (ok ? '' : `. ${hint}`));
const s = (x) => x.toFixed(1);
const runs = (test, n) => { let best = [0, 0], from = 0; for (let i = 0; i <= n; i++) if (i === n || !test(i)) { if (i - from > best[1]) best = [from, i - from]; from = i + 1; } return best; };

/* ---------- in the page: find every piece of text and follow it through the film ---------- */
const inPage = () => {
  const units = new Map();
  const unitOf = (node) => { // a word split into letters is one unit
    let e = node.parentElement;
    if (e.closest('[data-text]')) return e.closest('[data-text]');
    const up = e.parentElement;
    if (up && up.childElementCount > 1 && [...up.children].every((c) => c.textContent.trim().length <= 2)) e = up;
    return e;
  };
  window._scan = () => {
    const seen = [], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const groups = new Map();
    for (let n; (n = walk.nextNode());) {
      if (!n.textContent.trim() || /^(SCRIPT|STYLE)$/.test(n.parentElement.tagName) || n.parentElement.closest('[data-decor],#_label')) continue;
      const u = unitOf(n);
      if (!groups.has(u)) groups.set(u, []);
      groups.get(u).push(n);
    }
    for (const [e, nodes] of groups) {
      if (!e.checkVisibility({ visibilityProperty: true })) continue;
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, faint = 1, letters = 0;
      for (const n of nodes) {
        let o = 1; for (let p = n.parentElement; p; p = p.parentElement) o *= +getComputedStyle(p).opacity;
        faint = Math.min(faint, o);
        const r = document.createRange(); r.selectNodeContents(n);
        for (const b of r.getClientRects()) { if (!b.width) continue; letters++; x0 = Math.min(x0, b.left); y0 = Math.min(y0, b.top); x1 = Math.max(x1, b.right); y1 = Math.max(y1, b.bottom); }
      }
      if (faint < 0.85 || !letters || x1 < 0 || y1 < 0 || x0 > 1920 || y0 > 1080) continue;
      if (!units.has(e)) { units.set(e, units.size); e.dataset.unit = units.get(e); }
      const box = nodes[0].parentElement, k = box.offsetHeight ? box.getBoundingClientRect().height / box.offsetHeight : 1;
      let flat = true; for (let p = e; p; p = p.parentElement) if (getComputedStyle(p).perspective !== 'none') flat = false;
      seen.push({ id: units.get(e), text: (e.dataset.text || (nodes.every((n) => n.parentElement !== e) ? e.textContent : nodes.map((n) => n.textContent).join(''))).replace(/\s+/g, ' ').trim(), x0, y0, x1, y1, px: parseFloat(getComputedStyle(box).fontSize) * k, flat, edge: parseFloat(getComputedStyle(box).webkitTextStrokeWidth) > 1 });
    }
    return seen;
  };
  // Three looks at one moment: as it is, without any letters, and the letters alone on a plain ground.
  const css = document.createElement('style'); document.head.append(css);
  window._mode = (mode) => {
    const all = '[data-unit],[data-unit] *';
    const none = `${all}{color:transparent!important;-webkit-text-fill-color:transparent!important;-webkit-text-stroke:0!important;text-shadow:none!important;fill:transparent!important}`;
    const alone = `*{visibility:hidden!important;overflow:visible!important;clip-path:none!important;-webkit-mask-image:none!important}html{background:#00f!important}body{background:none!important}${all}{visibility:visible!important;background:none!important;box-shadow:none!important;border-color:transparent!important;text-shadow:none!important;color:#ff0!important;-webkit-text-fill-color:#ff0!important;fill:#ff0!important}`;
    css.textContent = { real: '', none, alone }[mode];
  };
};

const stage = await openStage(), STEP = 0.1, times = Array.from({ length: Math.floor(END / STEP) }, (_, i) => (i + 0.5) * STEP), film = [];
const pages = await Promise.all(Array.from({ length: 4 }, () => stage.openPage()));
await Promise.all(pages.map((p) => p.page.evaluate(inPage)));
const scenes = (await pages[0].page.evaluate(() => window.scenes || [])).sort((a, b) => a.at - b.at);
await Promise.all(pages.map(async (p, w) => { for (let i = 0; i < times.length; i++) if (i % 4 === w) film[i] = await p.page.evaluate((t) => { window.render(t); return window._scan(); }, times[i]); }));

// The same text has another number in each page, so follow it by its words and scene.
const texts = new Map();
film.forEach((list, i) => list.forEach((u) => { const key = u.text; if (!texts.has(key)) texts.set(key, []); texts.get(key).push({ ...u, i, page: i % 4 }); }));

/* ---------- words on screen ---------- */
// Runs in an empty page next to the film: compares the three pictures inside the box of every text.
const compare = async ({ shots, boxes, x: left, y: top }) => {
  const [alone, real, none] = await Promise.all(shots.map(async (b64) => { const b = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob()), c = new OffscreenCanvas(b.width, b.height).getContext('2d', { willReadFrequently: true }); c.drawImage(b, 0, 0); return c; }));
  const f = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), light = (d, i) => 0.2126 * f(d[i]) + 0.7152 * f(d[i + 1]) + 0.0722 * f(d[i + 2]);
  return boxes.map(([x0, y0, x1, y1]) => {
    const box = [x0 - left, y0 - top, Math.max(1, x1 - x0), Math.max(1, y1 - y0)], [a, r, n] = [alone, real, none].map((c) => c.getImageData(...box).data), ink = [], ground = [];
    let should = 0;
    for (let i = 0; i < a.length; i += 4) {
      if (a[i] < 230 || a[i + 2] > 25) continue; // a whole letter pixel, not its soft edge
      should++;
      if (Math.abs(r[i] - n[i]) + Math.abs(r[i + 1] - n[i + 1]) + Math.abs(r[i + 2] - n[i + 2]) < 30) continue;
      ink.push(light(r, i)); ground.push(light(n, i));
    }
    const mid = (l) => l.sort((p, q) => p - q)[l.length >> 1] ?? 0, m = mid(ink), g = mid(ground);
    return { seen: should ? ink.length / should : 1, contrast: (Math.max(m, g) + 0.05) / (Math.min(m, g) + 0.05) };
  });
};

const report = [];
for (const [text, list] of texts) {
  // Follow one stay on screen at a time. Text counts as readable while it moves slower than 250 px per second.
  const stays = []; for (const u of list) { const last = stays.at(-1)?.at(-1); if (last && u.i - last.i <= 1) stays.at(-1).push(u); else stays.push([u]); }
  const stay = stays.sort((a, b) => b.length - a.length)[0];
  const slow = stay.filter((u, k) => { const v = stay[k + 1] ?? stay[k - 1]; return v && Math.hypot(u.x0 + u.x1 - v.x0 - v.x1, u.y0 + u.y1 - v.y0 - v.y1) / 2 / STEP < 250; });
  report.push({ text, stay, slow, read: slow.length * STEP, need: 0.5 + 0.3 * text.split(' ').length, last: stay.at(-1).i >= times.length - 2 });
}
report.sort((a, b) => a.stay[0].i - b.stay[0].i);
// Look every 0.2 seconds, and at least once at every text.
const moments = new Map();
for (const r of report) {
  const fixed = r.slow.filter((u) => u.i % 2 === 0);
  for (const u of fixed.length ? fixed : r.slow.slice(r.slow.length >> 1, (r.slow.length >> 1) + 1)) { if (!moments.has(u.i)) moments.set(u.i, []); moments.get(u.i).push([r, u]); }
}
const queue = [...moments];
await Promise.all(pages.map(async (p) => {
  const cdp = await p.page.context().newCDPSession(p.page), desk = await p.page.context().browser().newPage();
  for (let job; (job = queue.shift());) {
    const [i, list] = job, clip = (v, most) => Math.min(most, Math.max(0, v));
    const boxes = list.map(([, u]) => [clip(Math.floor(u.x0) - 4, 1919), clip(Math.floor(u.y0) - 4, 1079), clip(Math.ceil(u.x1) + 4, 1920), clip(Math.ceil(u.y1) + 4, 1080)]);
    const x = Math.min(...boxes.map((b) => b[0])), y = Math.min(...boxes.map((b) => b[1])), area = { x, y, width: Math.max(...boxes.map((b) => b[2])) - x, height: Math.max(...boxes.map((b) => b[3])) - y, scale: 1 };
    const shots = [];
    for (const mode of ['alone', 'real', 'none']) {
      await p.page.evaluate(([t, m]) => { window.render(t); window._scan(); window._mode(m); }, [times[i], mode]);
      shots.push((await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true, clip: area })).data);
    }
    (await desk.evaluate(compare, { shots, boxes, x, y })).forEach((l, k) => (list[k][0].looks ??= []).push({ t: times[i], ...l }));
  }
}));
console.log(`Words on screen (${report.length})`);
let clean = 0;
const quick = [];
for (const r of report) {
  const when = `${s(times[r.stay[0].i])} to ${s(times[r.stay.at(-1).i])} s`, name = `"${r.text.length > 34 ? `${r.text.slice(0, 32)}..` : r.text}"`, before = fails + looks + quick.length;
  const checked = (r.looks ?? []).sort((a, b) => a.t - b.t), whole = checked.filter((l) => l.seen >= 0.99), covered = checked.filter((l) => l.seen < 0.99), clear = r.read * (checked.length ? whole.length / checked.length : 1);
  const rest = r.slow[r.slow.length >> 1] ?? r.stay[0], cut = Math.max(-rest.x0, -rest.y0, rest.x1 - 1920, rest.y1 - 1080), size = Math.max(...r.stay.map((u) => u.px));
  // A landing, a piece of confetti or the next scene may cross a word. Something that stays on it for half a second is a mistake.
  const inside = covered.filter((l) => whole.some((m) => m.t < l.t) && (r.last || whole.some((m) => m.t > l.t)));
  if (clear < r.need * 0.6 && r.read >= r.need * 0.6) say('FAIL', name, `whole for only ${s(clear)} s, needs ${s(r.need)} s. Hidden from ${s(covered[0].t)} s`);
  else if (clear < r.need - 0.15) quick.push({ name, clear, need: r.need, from: times[r.stay[0].i], to: times[r.stay.at(-1).i], when });
  if (inside.length >= 3) say('LOOK', name, `${Math.ceil(100 * (1 - Math.min(...inside.map((l) => l.seen))))}% hidden from ${s(inside[0].t)} to ${s(inside.at(-1).t)} s`);
  if (cut > 12 && r.slow.length > 3) say('FAIL', name, `${Math.round(cut)} px outside the frame at ${s(times[rest.i])} s`);
  if (size < 26) say('LOOK', name, `only ${Math.round(size)} px tall, at least 26 px for a phone (${when}). A credit line may be smaller`);
  const pale = (whole.length ? whole : checked.filter((l) => l.seen > 0.3)).map((l) => l.contrast).sort((a, b) => a - b), contrast = pale[pale.length >> 1];
  if (contrast < (size >= 60 ? 3 : 4.5) && !r.stay[0].edge) say('LOOK', name, `contrast ${contrast.toFixed(1)} to 1, needs ${size >= 60 ? 3 : 4.5} (${when})`);
  const creep = runs((k) => { const a = r.stay[k], b = r.stay[k + 1]; if (!b || !a.flat) return false; const d = Math.max(Math.abs(a.x0 - b.x0), Math.abs(a.x1 - b.x1), Math.abs(a.y0 - b.y0)); return d > 0.08 && d < 2.5; }, r.stay.length);
  if (creep[1] * STEP > 0.9) say('LOOK', name, `creeps slowly for ${s(creep[1] * STEP)} s from ${s(times[r.stay[creep[0]].i])} s. Let it stand still and move the world behind it`);
  clean += fails + looks + quick.length === before;
}
// Many words at once are a crowd, not a message, so they are one question.
while (quick.length) {
  const [first] = quick, crowd = quick.filter((q) => q.from < first.to), many = crowd.length > 3;
  for (const q of many ? crowd : [first]) quick.splice(quick.indexOf(q), 1);
  if (many) say('LOOK', `${crowd.length} texts together`, `from ${s(first.from)} to ${s(Math.max(...crowd.map((q) => q.to)))} s, too short to read each. If nobody has to, mark them data-decor`);
  else say('LOOK', first.name, `readable for ${s(first.clear)} s, needs ${s(first.need)} s (${first.when}). Keep it longer, say it shorter, or mark it data-decor`);
}
console.log(`ok    ${clean} of ${report.length} are readable, whole and clear`);
await Promise.all(pages.map((p) => p.close()));
stage.close();
for (const p of stage.problems) say('FAIL', 'film', p);

/* ---------- pace, from the draft ---------- */
console.log('\nPace, next to two approved ads');
const draft = path.join(ROOT, 'out/draft.mp4');
if (!existsSync(draft)) say('LOOK', 'pace', 'no draft yet. Run: npm run draft');
else {
  const read = (scale, key) => [...execFileSync('ffmpeg', ['-v', 'error', '-i', draft, '-vf', `scale=480:270,format=gray,tblend=all_mode=difference${scale},signalstats,metadata=print:key=lavfi.signalstats.${key}:file=-`, '-an', '-f', 'null', '-'], { maxBuffer: 1 << 28 }).toString().matchAll(/Y(?:MAX|AVG)=([\d.]+)/g)].map((m) => +m[1]);
  const most = read(',scale=48:27:flags=area', 'YMAX'), mean = read('', 'YAVG'), n = most.length;
  if (Math.abs(n / FPS - END) > 0.2) say('LOOK', 'draft', 'it is older than cues.json. Run: npm run draft');
  const soft = mean.map((_, i) => { const w = mean.slice(Math.max(0, i - 3), i + 3); return w.reduce((a, b) => a + b, 0) / w.length; });
  const big = soft.flatMap((v, i) => (v > 6 && v === Math.max(...soft.slice(Math.max(0, i - 15), i + 16)) ? [i / FPS] : []));
  const marks = [0, ...big, END], waits = marks.slice(1).map((v, i) => [v - marks[i], marks[i]]).sort((a, b) => b[0] - a[0])[0];
  const still = runs((i) => most[i] <= 1, n), calm = runs((i) => most[i] <= 8, n), rate = (big.length / END) * 10;
  judge(rate >= 2.5 && rate <= 7, 'big moments', `${s(rate)} per 10 s (approved: ${LIKE.big})`, rate < 2.5 ? 'Too even: give the turns of the story a big move' : 'Restless: let some shots stand');
  judge(waits[0] <= 9, 'longest wait for one', `${s(waits[0])} s from ${s(waits[1])} s (approved: ${LIKE.wait.join(' and ')})`, 'Something has to happen here');
  judge(still[1] / FPS <= 1, 'longest frozen picture', `${s(still[1] / FPS)} s from ${s(still[0] / FPS)} s (approved: ${LIKE.still.join(' and ')})`, 'Let the world behind the words move');
  judge(calm[1] / FPS <= 3, 'longest calm stretch', `${s(calm[1] / FPS)} s from ${s(calm[0] / FPS)} s (approved: ${LIKE.calm.join(' and ')})`, 'Fine for reading a screen, otherwise shorten it');
}

/* ---------- voice ---------- */
const lines = cues.voice.lines.map((l) => ({ ...l, from: at(l.at), file: path.join(ROOT, `audio/voice/${l.id}.wav`) }));
if (!lines.length) say('ok', 'voice', 'none planned');
else if (lines.some((l) => !existsSync(l.file))) say('LOOK', 'voice', 'not recorded yet. Run: npm run voice');
else {
  for (const l of lines) l.to = l.from + +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', l.file]);
  lines.sort((a, b) => a.from - b.from);
  const count = (x) => x.split(/\s+/).filter((w) => /\w/.test(w)).length, words = lines.reduce((a, l) => a + count(l.text), 0), share = (100 * lines.reduce((a, l) => a + l.to - l.from, 0)) / END;
  const gap = lines.slice(1).map((l, i) => [l.from - lines[i].to, lines[i].to]).sort((a, b) => b[0] - a[0])[0] ?? [0, 0], tail = END - lines.at(-1).to, long = lines.filter((l) => count(l.text) > 10);
  judge(share >= 25 && share <= 70, 'voice', `speaks ${Math.round(share)}% of the time (approved: ${LIKE.share.join(' and ')})`, share > 70 ? 'Cut words and let the picture work' : 'Long silences need a strong picture');
  judge((words / END) * 60 <= 130, 'words', `${Math.round((words / END) * 60)} per minute (approved: ${LIKE.words.join(' and ')})`, 'Too many to follow while watching');
  judge(gap[0] <= 5, 'longest pause', `${s(gap[0])} s from ${s(gap[1])} s (approved: ${LIKE.gap.join(' and ')})`, 'Check that the picture tells the story there');
  judge(tail >= 2 && tail <= 7, 'after the last word', `${s(tail)} s (approved: ${LIKE.tail.join(' and ')})`, tail < 2 ? 'Give people time to read the end card' : 'The end card stands too long');
  if (long.length) say('LOOK', 'long lines', `${long.map((l) => `${l.id} (${count(l.text)} words)`).join(', ')}. One breath is two to eight words`);
}

/* ---------- changes of scene ---------- */
if (!scenes.length) say('LOOK', 'scene changes', 'film.js sets no window.scenes, so they are not checked');
else {
  const beat = 60 / cues.grid.bpm, off = scenes.filter((c) => { const k = (c.at - cues.grid.start) / (beat / 2); return Math.abs(k - Math.round(k)) * (beat / 2) > 1.5 / FPS; }), kinds = new Set(scenes.map((c) => c.how));
  judge(kinds.size >= Math.min(3, scenes.length), 'scene changes', `${scenes.length}, in ${kinds.size} kinds: ${[...kinds].join(', ')}`, 'Use three to five kinds');
  judge(!off.length, 'on the beat', off.length ? off.map((c) => `${c.at.toFixed(2)} s`).join(', ') : 'all of them', 'Move them onto a beat or half beat');
}

/* ---------- the standard sheets, for your own eyes ---------- */
if (!process.argv.includes('--no-sheets')) {
  const draw = (name, cols, ...rest) => execFileSync('node', ['sheet.mjs', `out/review/${name}.jpg`, String(cols), ...rest], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
  draw('film', 8, '--every', '0.7');
  if (scenes.length) draw('cuts', 6, ...scenes.map((c) => `${c.at}~`));
  draw('phone', 5, '--phone', ...report.map((r) => String(times[(r.slow[r.slow.length >> 1] ?? r.stay[0]).i])));
  console.log(`\nNow look yourself: out/review/film.jpg, ${scenes.length ? 'cuts.jpg, ' : ''}phone.jpg. Then score the film with the card in creative-ads.md.`);
}
console.log(`${fails} to fix, ${looks} to look at.`);
process.exit(fails ? 1 : 0);
