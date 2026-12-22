#!/usr/bin/env node
// Contact sheet of single moments, to look at before any full render.
//   node sheet.mjs out/a.jpg 4 0 1.5 3:2 18.6~      "~" shows the frames on both sides of a cut
//   node sheet.mjs out/b.jpg 4 --every 0.7          the whole film, one frame every 0.7 s
//   node sheet.mjs out/c.jpg 6 --phone 0 3 9        at phone width, to test whether text is readable
//   node sheet.mjs out/d.jpg 4 --video out/ad.mp4 0 1.5     from the finished file
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { openStage, at, END, FPS } from './lib/stage.mjs';

const [out, cols, ...rest] = process.argv.slice(2);
if (!out || !(+cols > 0)) { console.error('Usage: node sheet.mjs <out.jpg> <columns> [--every s] [--phone] [--video file] <times>'); process.exit(1); }
const take = (flag, value) => { const i = rest.indexOf(flag); return i < 0 ? null : rest.splice(i, value ? 2 : 1)[value ? 1 : 0]; };
const every = +take('--every', true), phone = take('--phone'), video = take('--video', true);
const times = every
  ? Array.from({ length: Math.ceil(END / every) }, (_, i) => i * every)
  : rest.flatMap((w) => { const cut = w.endsWith('~'), v = w.replace('~', ''), t = /:/.test(v) ? at(v) : +v; return cut ? [-3, -1, 0, 1, 3, 6].map((f) => t + (f + 0.01) / FPS) : [t]; });
if (!times.length || times.some(Number.isNaN)) { console.error('Give times in seconds or bar:beat.'); process.exit(1); }

const dir = mkdtempSync(path.join(tmpdir(), 'sheet-')), name = (i) => path.join(dir, `${String(i).padStart(4, '0')}.jpg`);
if (video) {
  times.forEach((t, i) => execFileSync('ffmpeg', ['-y', '-v', 'error', '-ss', t.toFixed(3), '-i', video, '-frames:v', '1', '-vf', 'scale=in_color_matrix=bt709:out_color_matrix=bt601:out_range=pc', '-q:v', '2', name(i)]));
} else {
  const stage = await openStage(), queue = times.map((t, i) => [t, i]);
  await Promise.all(Array.from({ length: Math.min(4, times.length) }, async () => {
    const p = await stage.openPage();
    await p.page.evaluate(() => { const l = document.createElement('div'); l.id = '_label'; l.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;background:#e6005c;color:#fff;font:700 44px/1.3 monospace;padding:0 16px'; document.documentElement.append(l); });
    for (let job; (job = queue.shift());) { await p.page.evaluate((s) => { document.querySelector('#_label').textContent = s; }, job[0].toFixed(2)); writeFileSync(name(job[1]), await p.shoot(job[0])); }
    await p.close();
  }));
  stage.close();
  if (stage.problems.size) { console.error([...stage.problems].join('\n')); process.exitCode = 1; }
}
const width = phone ? 360 : Math.floor(1920 / cols);
mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', path.join(dir, '%04d.jpg'), '-vf', `scale=${width}:-2,tile=${cols}x${Math.ceil(times.length / cols)}:padding=4`, '-frames:v', '1', '-q:v', '3', out]);
rmSync(dir, { recursive: true });
console.log(`${out}: ${times.map((t) => t.toFixed(2)).join(' ')}`);
