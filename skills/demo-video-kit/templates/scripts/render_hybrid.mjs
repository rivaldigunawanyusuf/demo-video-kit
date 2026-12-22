#!/usr/bin/env node
/**
 * Generic 30fps Hybrid Remotion + FFmpeg Demo Renderer.
 *
 * Principles enforced:
 *  - Remotion GPU motion (gl=angle, concurrency=4) for Hook, Outro, and 1.0s ChapterStingers.
 *  - Remotion renderStill transparent PNG overlays (persistent chapter base + per-cue subtitles).
 *  - Pixel-locked 1920x1080 live footage scaling (zero per-frame zoom/crop jitter).
 *  - Exact audio delay (adelay=1000|1000) synchronized with STINGER_SEC = 1.0.
 *  - Continuous cobalt progress bar + 0.55s fadeblack/acrossfade transitions + ffprobe audit.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';

const STUDIO_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const XFADE_SEC = 0.55;
const TAIL_BREATH_SEC = 0.45;
const STINGER_SEC = 1.0;

const CHAPTER_ACCENTS = {
  '01': '#2563EB',
  '02': '#EF4444',
  '03': '#F59E0B',
  '04': '#818CF8',
  '05': '#60A5FA',
  '06': '#EF4444',
  '07': '#60A5FA',
};

function parseOpt(flag, fallback) {
  const prefix = `${flag}=`;
  const hit = process.argv.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

function findBrowser() {
  return execFileSync(
    'sh',
    ['-c', 'find "$HOME/Library/Caches/ms-playwright" "$HOME/.cache/ms-playwright" -name "Google Chrome for Testing" -o -name "chrome-headless-shell" -o -name "chrome" 2>/dev/null | head -n 1'],
    { encoding: 'utf8' }
  ).trim();
}

function ffmpeg(args) {
  execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...args], { stdio: 'inherit' });
}

function probeDuration(filePath) {
  return Number(
    execFileSync(
      'ffprobe',
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
      { encoding: 'utf8' }
    ).trim()
  );
}

async function main() {
  const reuse = process.argv.includes('--reuse');
  const scriptFile = parseOpt('--script', fs.existsSync(path.join(STUDIO_DIR, 'src', 'VO_SCRIPT.json')) ? 'src/VO_SCRIPT.json' : 'src/VO_SCRIPT.example.json');
  const audioDirArg = parseOpt('--audio-dir', 'public/audio');
  const captionsPath = path.resolve(STUDIO_DIR, parseOpt('--captions', 'src/captions.generated.json'));
  const buildDir = path.resolve(STUDIO_DIR, parseOpt('--build-dir', 'out/_segments'));
  const outMp4 = path.resolve(STUDIO_DIR, parseOpt('--out', 'out/demo.mp4'));
  const timelineOut = path.resolve(STUDIO_DIR, parseOpt('--timeline-out', 'src/timeline.generated.json'));
  const maxSec = Number(parseOpt('--max-sec', '285'));

  if (!reuse) fs.rmSync(buildDir, { recursive: true, force: true });
  fs.mkdirSync(buildDir, { recursive: true });
  fs.mkdirSync(path.dirname(outMp4), { recursive: true });

  const vo = JSON.parse(fs.readFileSync(path.resolve(STUDIO_DIR, scriptFile), 'utf8'));
  const capsAll = JSON.parse(fs.readFileSync(captionsPath, 'utf8'));
  const fps = vo.fps || 30;
  const browserExecutable = findBrowser();
  if (!browserExecutable) throw new Error('No Chromium binary found. Run: npx playwright install chromium');

  console.log(`[render] Bundling Remotion project (gl=angle, concurrency=4)...`);
  const serveUrl = await bundle({
    entryPoint: path.join(STUDIO_DIR, 'src', 'index.ts'),
    publicDir: path.join(STUDIO_DIR, 'public'),
  });

  const segmentFiles = [];
  const segmentDurs = [];

  for (let idx = 0; idx < vo.scenes.length; idx++) {
    const scene = vo.scenes[idx];
    const audioPath = path.resolve(STUDIO_DIR, audioDirArg, path.posix.basename(scene.audioFile));
    const audioDur = probeDuration(audioPath);
    const segMp4 = path.join(buildDir, `${scene.id}.mp4`);

    if (fs.existsSync(segMp4) && fs.statSync(segMp4).size > 100_000) {
      const d = probeDuration(segMp4);
      console.log(`[render] Cached ${scene.id}.mp4 (${d.toFixed(2)}s)`);
      segmentFiles.push(segMp4);
      segmentDurs.push(d);
      continue;
    }

    if (scene.type === 'hook') {
      const segDur = audioDur + TAIL_BREATH_SEC + XFADE_SEC;
      const totalFrames = Math.ceil(segDur * fps);
      const rawVideo = path.join(buildDir, `${scene.id}_motion.mp4`);
      const scCaps = capsAll[scene.id] || { cues: [], beats: [] };

      console.log(`[render] Rendering HookCard (${totalFrames} frames / ${segDur.toFixed(2)}s)...`);
      const comp = await selectComposition({
        serveUrl,
        id: 'HookCard',
        browserExecutable,
        inputProps: {
          brand: vo.brand,
          cues: scCaps.cues,
          beats: (scCaps.beats || []).map((b) => b ?? 0),
          durationFrames: totalFrames,
        },
      });
      await renderMedia({
        composition: { ...comp, durationInFrames: totalFrames },
        serveUrl,
        codec: 'h264',
        crf: 18,
        pixelFormat: 'yuv420p',
        outputLocation: rawVideo,
        browserExecutable,
        chromiumOptions: { gl: 'angle' },
        concurrency: 4,
        muted: true,
        logLevel: 'error',
      });
      ffmpeg([
        '-i', rawVideo,
        '-i', audioPath,
        '-filter_complex', `[1:a]apad=pad_dur=1.8,atrim=0:${segDur.toFixed(3)}[aout]`,
        '-map', '0:v', '-map', '[aout]',
        '-c:v', 'copy',
        '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
        '-t', segDur.toFixed(3),
        segMp4,
      ]);
      segmentFiles.push(segMp4);
      segmentDurs.push(probeDuration(segMp4));
      continue;
    }

    if (scene.type === 'outro') {
      const stingerMp4 = path.join(buildDir, `${scene.id}_stinger.mp4`);
      const accentColor = CHAPTER_ACCENTS[scene.chapterNumber] || '#60A5FA';
      const outroDur = audioDur + 0.65;
      const totalSegDur = STINGER_SEC + outroDur;
      const totalFrames = Math.ceil(outroDur * fps);
      const rawVideo = path.join(buildDir, `${scene.id}_motion.mp4`);
      const scCaps = capsAll[scene.id] || { cues: [], beats: [] };

      console.log(`[render] Rendering ${scene.id}: 1.0s ChapterStinger + OutroCard (${totalFrames} frames / ${totalSegDur.toFixed(2)}s)...`);
      const stingerComp = await selectComposition({
        serveUrl,
        id: 'ChapterStinger',
        browserExecutable,
        inputProps: {
          logoFile: vo.brand?.logoFile || '',
          chapterNumber: scene.chapterNumber,
          chapterTitle: scene.chapterTitle,
          accentColor,
        },
      });
      await renderMedia({
        composition: stingerComp,
        serveUrl,
        codec: 'h264',
        crf: 18,
        pixelFormat: 'yuv420p',
        outputLocation: stingerMp4,
        browserExecutable,
        chromiumOptions: { gl: 'angle' },
        concurrency: 4,
        muted: true,
        logLevel: 'error',
      });

      const comp = await selectComposition({
        serveUrl,
        id: 'OutroCard',
        browserExecutable,
        inputProps: {
          brand: vo.brand,
          cues: scCaps.cues,
          beats: (scCaps.beats || []).map((b) => b ?? 0),
          durationFrames: totalFrames,
        },
      });
      await renderMedia({
        composition: { ...comp, durationInFrames: totalFrames },
        serveUrl,
        codec: 'h264',
        crf: 18,
        pixelFormat: 'yuv420p',
        outputLocation: rawVideo,
        browserExecutable,
        chromiumOptions: { gl: 'angle' },
        concurrency: 4,
        muted: true,
        logLevel: 'error',
      });

      ffmpeg([
        '-i', stingerMp4,
        '-i', rawVideo,
        '-i', audioPath,
        '-filter_complex', [
          `[0:v]fps=30,scale=1920:1080,format=yuv420p,setsar=1[stg]`,
          `[1:v]fps=30,scale=1920:1080,format=yuv420p,setsar=1,tpad=stop_mode=clone:stop_duration=1[outro]`,
          `[stg][outro]concat=n=2:v=1:a=0,trim=0:${totalSegDur.toFixed(3)},setpts=PTS-STARTPTS[vout]`,
          `[2:a]adelay=${Math.round(STINGER_SEC * 1000)}|${Math.round(STINGER_SEC * 1000)},apad=pad_dur=1.5,atrim=0:${totalSegDur.toFixed(3)}[aout]`,
        ].join(';'),
        '-map', '[vout]', '-map', '[aout]',
        '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p',
        '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
        '-t', totalSegDur.toFixed(3),
        segMp4,
      ]);
      segmentFiles.push(segMp4);
      segmentDurs.push(probeDuration(segMp4));
      continue;
    }

    const stingerMp4 = path.join(buildDir, `${scene.id}_stinger.mp4`);
    const accentColor = CHAPTER_ACCENTS[scene.chapterNumber] || '#2563EB';
    console.log(`[render] Rendering ${scene.id}: 1.0s ChapterStinger + pixel-locked live clip...`);
    const stingerComp = await selectComposition({
      serveUrl,
      id: 'ChapterStinger',
      browserExecutable,
      inputProps: {
        logoFile: vo.brand?.logoFile || '',
        chapterNumber: scene.chapterNumber,
        chapterTitle: scene.chapterTitle,
        accentColor,
      },
    });
    await renderMedia({
      composition: stingerComp,
      serveUrl,
      codec: 'h264',
      crf: 18,
      pixelFormat: 'yuv420p',
      outputLocation: stingerMp4,
      browserExecutable,
      chromiumOptions: { gl: 'angle' },
      concurrency: 4,
      muted: true,
      logLevel: 'error',
    });

    const scCaps = capsAll[scene.id] || { cues: [], hud: [] };
    const cues = scCaps.cues || [];
    const hud = scCaps.hud || [];
    const liveDur = audioDur + TAIL_BREATH_SEC + XFADE_SEC;
    const hudAt = (tm) => hud.find((h) => tm >= h.start && tm < h.end) || { text: '', tone: 'blue' };

    const renderOverlay = async (name, caption, badge) => {
      const png = path.join(buildDir, `${scene.id}_${name}.png`);
      const ovComp = await selectComposition({
        serveUrl,
        id: 'OverlayCard',
        browserExecutable,
        inputProps: {
          logoFile: vo.brand?.logoFile || '',
          chapterNumber: scene.chapterNumber,
          chapterTitle: scene.chapterTitle,
          caption,
          hudText: badge.text,
          hudTone: badge.tone,
        },
      });
      await renderStill({
        composition: ovComp,
        serveUrl,
        output: png,
        frame: 0,
        imageFormat: 'png',
        omitBackground: true,
        browserExecutable,
      });
      return png;
    };

    const ovPngs = [
      { png: await renderOverlay('base', '', { text: '', tone: 'blue' }), start: STINGER_SEC, end: STINGER_SEC + liveDur + 1 },
    ];
    for (let i = 0; i < cues.length; i++) {
      const cue = cues[i];
      const next = cues[i + 1];
      const png = await renderOverlay(`cue_${i}`, cue.text, hudAt(cue.start + 0.15));
      ovPngs.push({
        png,
        start: STINGER_SEC + cue.start,
        end: STINGER_SEC + (next ? Math.min(cue.end + 0.4, next.start) : cue.end + 0.3),
      });
    }

    const totalSegDur = STINGER_SEC + liveDur;
    const clipPath = path.join(STUDIO_DIR, 'public', scene.clipFile);
    const clipDur = probeDuration(clipPath);
    const speedRatio = Math.min(1.70, Math.max(0.55, clipDur / liveDur));

    const inputArgs = ['-i', stingerMp4, '-i', clipPath];
    for (const ov of ovPngs) inputArgs.push('-i', ov.png);
    inputArgs.push('-i', audioPath);
    const audioIdx = 2 + ovPngs.length;

    const filterParts = [
      `[0:v]fps=30,scale=1920:1080,format=yuv420p,setsar=1[stg]`,
      `[1:v]setpts=PTS/${speedRatio.toFixed(4)},fps=30,scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=#080D18,tpad=stop_mode=clone:stop_duration=15,trim=0:${liveDur.toFixed(3)},setpts=PTS-STARTPTS,format=yuv420p,setsar=1[live]`,
      `[stg][live]concat=n=2:v=1:a=0[base0]`,
    ];
    let prev = 'base0';
    for (let i = 0; i < ovPngs.length; i++) {
      const next = i === ovPngs.length - 1 ? 'vout' : `base${i + 1}`;
      filterParts.push(
        `[${prev}][${2 + i}:v]overlay=0:0:enable='gte(t,${ovPngs[i].start.toFixed(3)})*lt(t,${ovPngs[i].end.toFixed(3)})'[${next}]`
      );
      prev = next;
    }
    filterParts.push(
      `[${audioIdx}:a]adelay=${Math.round(STINGER_SEC * 1000)}|${Math.round(STINGER_SEC * 1000)},apad=pad_dur=1.5,atrim=0:${totalSegDur.toFixed(3)}[aout]`
    );

    ffmpeg([
      ...inputArgs,
      '-filter_complex', filterParts.join(';'),
      '-map', '[vout]', '-map', '[aout]',
      '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
      '-t', totalSegDur.toFixed(3),
      segMp4,
    ]);
    segmentFiles.push(segMp4);
    segmentDurs.push(probeDuration(segMp4));
  }

  console.log('\n[render] Stitching segments with 0.55s fadeblack transitions & cobalt progress bar...');
  const xfadeInputs = [];
  for (const f of segmentFiles) xfadeInputs.push('-i', f);
  let cumDur = segmentDurs[0];
  const vFilters = [];
  const aFilters = [];
  let prevV = '0:v';
  let prevA = '0:a';
  for (let i = 1; i < segmentFiles.length; i++) {
    const offset = Math.max(0.1, cumDur - XFADE_SEC);
    const outV = i === segmentFiles.length - 1 ? 'vx' : `v${i}`;
    const outA = i === segmentFiles.length - 1 ? 'aout' : `a${i}`;
    vFilters.push(`[${prevV}][${i}:v]xfade=transition=fadeblack:duration=${XFADE_SEC}:offset=${offset.toFixed(3)}[${outV}]`);
    aFilters.push(`[${prevA}][${i}:a]acrossfade=d=${XFADE_SEC}:c1=tri:c2=tri[${outA}]`);
    prevV = outV;
    prevA = outA;
    cumDur = offset + segmentDurs[i];
  }
  const barFilter =
    `[vx]drawbox=x=0:y=0:w=1920:h=6:color=#080D18@0.35:t=fill,` +
    `drawbox=x=0:y=0:w='max(1,min(1920,1920*t/${cumDur.toFixed(3)}))':h=6:color=#0C66E4@1:t=fill[vout]`;

  ffmpeg([
    ...xfadeInputs,
    '-filter_complex', [...vFilters, ...aFilters, barFilter].join(';'),
    '-map', '[vout]', '-map', '[aout]',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
    '-movflags', '+faststart',
    outMp4,
  ]);

  let cursor = 0;
  const chapters = [];
  for (let i = 0; i < vo.scenes.length; i++) {
    const s = vo.scenes[i];
    const mm = Math.floor(cursor / 60);
    const ss = Math.floor(cursor % 60);
    chapters.push({ id: s.id, chapterNumber: s.chapterNumber, chapterTitle: s.chapterTitle, startTimeSec: Number(cursor.toFixed(2)), startTimeFormatted: `${mm}:${String(ss).padStart(2, '0')}` });
    cursor += segmentDurs[i] - (i < vo.scenes.length - 1 ? XFADE_SEC : 0);
  }
  const actualTotal = probeDuration(outMp4);
  fs.writeFileSync(
    timelineOut,
    JSON.stringify({ totalDurationSec: Number(actualTotal.toFixed(2)), chapters, generatedAtUtc: new Date().toISOString() }, null, 2) + '\n',
    'utf8'
  );
  console.log(`[render] Done: ${outMp4} (${actualTotal.toFixed(2)}s, limit <= ${maxSec.toFixed(2)}s)`);
  for (const ch of chapters) console.log(`  ${ch.startTimeFormatted} | ${ch.chapterNumber} ${ch.chapterTitle}`);
  if (actualTotal > maxSec) throw new Error(`Duration ${actualTotal.toFixed(2)}s exceeds max ${maxSec.toFixed(2)}s`);
}

main().catch((err) => {
  console.error('[render] Fatal error:', err);
  process.exit(1);
});
