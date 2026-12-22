#!/usr/bin/env node
// Renders the film with real motion blur.
//   node render.mjs --draft          small and quick; also measures how much each frame moves
//   node render.mjs                  full quality into out/ad.mp4
//   node render.mjs --only 18.0-18.7 redo just the parts that touch these seconds, then join again
//   node render.mjs --resume         carry on after a stop; only for a film that has not changed since
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import path from 'node:path';
import { openStage, END, FPS, ROOT } from './lib/stage.mjs';

const arg = (f) => { const i = process.argv.indexOf(f); return i < 0 ? null : process.argv[i + 1] || true; };
const DRAFT = process.argv.includes('--draft'), RESUME = process.argv.includes('--resume'), only = arg('--only');
const OUT = path.join(ROOT, 'out'), PARTS = path.join(OUT, DRAFT ? 'draft-parts' : 'parts'), MOTION = path.join(OUT, 'motion.json'), MIX = path.join(ROOT, 'audio/mix.wav');
const TOTAL = Math.round(END * FPS), PART = 60, FULL = 16; // moments averaged per frame while things move fast
const WORKERS = Math.max(1, Math.min(7, Math.floor(availableParallelism() / 2)));
mkdirSync(PARTS, { recursive: true });
const ffmpeg = (args) => execFileSync('ffmpeg', ['-y', '-v', 'error', ...args], { cwd: ROOT, maxBuffer: 1 << 28 });

const motion = !DRAFT && existsSync(MOTION) ? JSON.parse(readFileSync(MOTION, 'utf8')) : null;
if (motion && motion.length !== TOTAL) { console.error('The film changed length since the last draft. Run: node render.mjs --draft'); process.exit(1); }
if (!DRAFT && !motion) console.log('No draft yet, so every frame gets full motion blur. A draft first makes this faster.');
const moments = (f) => (DRAFT ? 1 : !motion ? FULL : motion[f] <= 1 ? 1 : motion[f] <= 8 ? 4 : FULL);

const parts = Array.from({ length: Math.ceil(TOTAL / PART) }, (_, i) => ({ file: path.join(PARTS, `${String(i).padStart(3, '0')}.mp4`), from: i * PART, to: Math.min(TOTAL, (i + 1) * PART) }));
let queue = parts;
if (only) {
  const [a, b] = String(only).split('-').map((s) => Number(s) * FPS);
  if (!(b > a)) { console.error('Use --only from-to in seconds, for example --only 18.0-18.7'); process.exit(1); }
  if (parts.some((p) => !existsSync(p.file))) { console.error('Run a full render once before using --only.'); process.exit(1); }
  queue = parts.filter((p) => p.from < b && p.to > a);
} else if (RESUME) queue = parts.filter((p) => !existsSync(p.file)); // a part gets its name only when it is complete
else rmSync(PARTS, { recursive: true }), mkdirSync(PARTS);
queue = [...queue];

const COLOR = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv'];
const TO_709 = 'in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p';
const began = Date.now(), stage = await openStage();
let shots = 0, frames = 0;
const soon = (work) => { let timer; return Promise.race([work, new Promise((_, no) => { timer = setTimeout(() => no(new Error('the page stopped answering')), 30000); })]).finally(() => clearTimeout(timer)); };

async function film(p, part) {
  const temp = part.file.replace('.mp4', '.temp.mp4');
  const n = DRAFT ? 1 : FULL, blur = DRAFT ? '' : `tmix=frames=${n}:weights='${Array(n).fill(1).join(' ')}',select='eq(mod(n\\,${n})\\,${n - 1})',setpts=N/${FPS}/TB,`;
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS * n), '-i', '-', '-vf', `${blur}scale=${DRAFT ? '480:270' : '1920:1080'}:${TO_709}`, '-r', String(FPS), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', DRAFT ? '20' : '9', ...COLOR, temp], { stdio: ['pipe', 'inherit', 'inherit'] });
  const closed = new Promise((done, fail) => ff.on('close', (code) => (code ? fail(new Error(`ffmpeg failed on ${part.file}`)) : done())));
  closed.catch(() => {});
  ff.stdin.on('error', () => {});
  try {
    for (let f = part.from; f < part.to; f++) {
      const m = moments(f);
      // The shutter stays open for half a frame (180 degrees). Calm frames reuse each picture.
      for (let j = 0; j < m; j++, shots++) {
        const shot = await soon(p.shoot((f + (j * 0.5) / m) / FPS, DRAFT ? 0.25 : 1));
        for (let r = 0; r < n / m; r++) if (!ff.stdin.write(shot)) await Promise.race([new Promise((ok) => ff.stdin.once('drain', ok)), closed]);
      }
    }
    ff.stdin.end();
    await closed;
  } catch (e) { ff.kill('SIGKILL'); throw e; }
  renameSync(temp, part.file);
  frames += part.to - part.from;
}

// One tab out of hundreds hangs now and then. Give that part a fresh browser instead of losing the whole render.
await Promise.all(Array.from({ length: Math.min(WORKERS, queue.length) }, async () => {
  let p;
  for (let part; !stage.problems.size && (part = queue.shift());) {
    for (let attempt = 1; ; attempt++) {
      try { p ??= await stage.openPage(); await film(p, part); break; } catch (e) {
        await p?.close().catch(() => {});
        p = undefined;
        const why = e.message.split('\n')[0];
        if (stage.problems.size) break; // a mistake in the film: another try gives the same mistake
        if (attempt === 3) { console.error(`Stopped at ${(part.from / FPS).toFixed(1)} s: ${why}\nFinished parts are kept. Continue with: node render.mjs --resume`); process.exit(1); }
        console.log(`${(part.from / FPS).toFixed(1)} s: ${why}, trying again`);
      }
    }
  }
  await p?.close();
}));
stage.close();
if (stage.problems.size) { console.error(`The film has problems, so nothing was joined:\n${[...stage.problems].join('\n')}`); process.exit(1); }

const list = path.join(PARTS, 'list.txt'), file = path.join(OUT, DRAFT ? 'draft.mp4' : 'ad.mp4');
writeFileSync(list, parts.map((p) => `file '${p.file}'`).join('\n'));
ffmpeg(['-f', 'concat', '-safe', '0', '-i', list, ...(existsSync(MIX) ? ['-i', MIX, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '256k'] : []), '-vf', 'setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709', '-c:v', 'libx264', '-preset', DRAFT ? 'veryfast' : 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', ...COLOR, '-t', String(TOTAL / FPS), '-movflags', '+faststart', file]);
if (DRAFT) {
  // Biggest change in any 40 px block. A whole-picture average would miss a small fast object.
  const log = path.join(PARTS, 'motion.txt');
  ffmpeg(['-i', file, '-vf', `tblend=all_mode=difference,scale=48:27:flags=area,signalstats,metadata=print:key=lavfi.signalstats.YMAX:file=${path.relative(ROOT, log)}`, '-an', '-f', 'null', '-']);
  const d = [...readFileSync(log, 'utf8').matchAll(/YMAX=([\d.]+)/g)].map((m) => +m[1]);
  writeFileSync(MOTION, JSON.stringify(Array.from({ length: TOTAL }, (_, f) => Math.max(d[f - 1] ?? 0, d[f] ?? 0))));
}
console.log(`${path.relative(process.cwd(), file)}: ${frames} frames from ${shots} moments in ${Math.round((Date.now() - began) / 1000)} s${existsSync(MIX) ? '' : ' (no sound yet: run voice.py and sound.py)'}`);
