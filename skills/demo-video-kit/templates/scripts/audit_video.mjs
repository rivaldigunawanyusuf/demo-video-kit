#!/usr/bin/env node
/**
 * Automated demo video QA gate:
 *  1. ffprobe assertions (1920x1080, 30 fps, h264 yuv420p, aac 48kHz stereo, duration < max-sec)
 *  2. Steady-frame consecutive PSNR jitter check (target > 60 dB)
 *  3. Extracts spot-check PNGs (including t=0.5s cover frame) into out/audit_frames/
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const STUDIO_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function parseOpt(flag, fallback) {
  const prefix = `${flag}=`;
  const hit = process.argv.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

function main() {
  const videoPath = path.resolve(STUDIO_DIR, parseOpt('--video', 'out/demo.mp4'));
  const maxSec = Number(parseOpt('--max-sec', '300'));
  if (!fs.existsSync(videoPath)) throw new Error(`Video not found: ${videoPath}`);

  const raw = execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration,size:stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate,channels,pix_fmt', '-of', 'json', videoPath],
    { encoding: 'utf8' }
  );
  const info = JSON.parse(raw);
  const dur = Number(info.format.duration);
  const sizeMb = (Number(info.format.size) / (1024 * 1024)).toFixed(2);
  const v = info.streams.find((s) => s.codec_type === 'video');
  const a = info.streams.find((s) => s.codec_type === 'audio');

  const checks = [
    ['duration < max', dur < maxSec, `${dur.toFixed(2)}s (limit < ${maxSec}s)`],
    ['resolution 1920x1080', v?.width === 1920 && v?.height === 1080, `${v?.width}x${v?.height}`],
    ['codec h264 yuv420p', v?.codec_name === 'h264' && v?.pix_fmt === 'yuv420p', `${v?.codec_name}/${v?.pix_fmt}`],
    ['fps 30/1', v?.r_frame_rate === '30/1', `${v?.r_frame_rate}`],
    ['audio aac 48kHz stereo', a?.codec_name === 'aac' && Number(a?.sample_rate) === 48000 && a?.channels === 2, `${a?.codec_name} ${a?.sample_rate}Hz ch=${a?.channels}`],
  ];

  let failed = 0;
  console.log(`=== Audit: ${path.basename(videoPath)} (${sizeMb} MB) ===`);
  for (const [label, ok, detail] of checks) {
    console.log(`[${ok ? 'PASS' : 'FAIL'}] ${label}: ${detail}`);
    if (!ok) failed += 1;
  }

  // Consecutive-frame PSNR jitter check at midpoint of video
  const mid = Math.max(2, Math.floor(dur * 0.5));
  const psnrOut = execFileSync(
    'ffmpeg',
    [
      '-hide_banner', '-ss', String(mid), '-t', '0.25', '-i', videoPath,
      '-vf', 'split[a][b];[a]select=eq(n\\,2)[x];[b]select=eq(n\\,3)[y];[x][y]psnr',
      '-f', 'null', '-',
    ],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }
  );
  const m = psnrOut.match(/average:([0-9.]+|inf)/);
  const psnrVal = m ? m[1] : 'unknown';
  console.log(`[INFO] Steady-frame PSNR @ ${mid}s: ${psnrVal} dB (expect > 60 dB on static UI)`);

  // Extract spot-check PNGs
  const frameDir = path.join(STUDIO_DIR, 'out', 'audit_frames');
  fs.rmSync(frameDir, { recursive: true, force: true });
  fs.mkdirSync(frameDir, { recursive: true });
  const times = [0.5, Math.min(dur - 2, dur * 0.45), Math.max(0.5, dur - 4)];
  for (const t of times) {
    const outPng = path.join(frameDir, `frame_${t.toFixed(1)}s.png`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', t.toFixed(2), '-i', videoPath, '-frames:v', '1', '-vf', 'scale=960:-1', outPng]);
  }
  console.log(`[INFO] Extracted ${times.length} spot-check frames to ${frameDir}`);

  if (failed > 0) process.exit(1);
}

main();
