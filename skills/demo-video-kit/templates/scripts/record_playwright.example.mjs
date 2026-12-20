#!/usr/bin/env node
/**
 * Generic Playwright 1920x1080 live product screen recorder starter.
 * Customize the `SCENES` array with your own app URLs and UI steps.
 * Preserves existing clip_XX.mp4 files unless --force is passed.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const STUDIO_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const STATE_PATH = path.join(STUDIO_DIR, '.playwright-auth', 'state.json');
const FOOTAGE_DIR = path.join(STUDIO_DIR, 'public', 'footage');
const TMP_VIDEO_DIR = path.join(FOOTAGE_DIR, '_raw_webm');
const FORCE = process.argv.includes('--force');

const BASE_URL = process.env.APP_BASE_URL || 'http://localhost:3000';

const SCENES = [
  {
    file: 'clip_02.mp4',
    run: async (page) => {
      await page.goto(BASE_URL, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1200);
      // Add your real clicks / scrolls / form interactions here.
      await page.mouse.wheel(0, 420);
      await page.waitForTimeout(1200);
    },
  },
  {
    file: 'clip_03.mp4',
    run: async (page) => {
      await page.goto(BASE_URL, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1800);
    },
  },
];

function transcodeToMp4(webmPath, mp4Path) {
  execFileSync(
    'ffmpeg',
    [
      '-y', '-hide_banner', '-loglevel', 'error',
      '-i', webmPath,
      '-vf', 'scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=#080D18,fps=30',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-an',
      mp4Path,
    ],
    { stdio: 'inherit' }
  );
  fs.rmSync(webmPath, { force: true });
}

async function main() {
  fs.mkdirSync(FOOTAGE_DIR, { recursive: true });
  fs.mkdirSync(TMP_VIDEO_DIR, { recursive: true });
  const hasState = fs.existsSync(STATE_PATH);
  const browser = await chromium.launch({ headless: true });

  try {
    for (const scene of SCENES) {
      const outMp4 = path.join(FOOTAGE_DIR, scene.file);
      if (fs.existsSync(outMp4) && !FORCE) {
        console.log(`[record] Preserving existing ${scene.file} (pass --force to re-record)`);
        continue;
      }
      const ctx = await browser.newContext({
        ...(hasState ? { storageState: STATE_PATH } : {}),
        viewport: { width: 1920, height: 1080 },
        recordVideo: { dir: TMP_VIDEO_DIR, size: { width: 1920, height: 1080 } },
      });
      const page = await ctx.newPage();
      await page.addInitScript(() => {
        window.addEventListener('DOMContentLoaded', () => {
          document.body.style.zoom = '115%';
        });
      });
      console.log(`[record] Capturing ${scene.file} ...`);
      await scene.run(page);
      const vid = page.video();
      await ctx.close();
      if (!vid) throw new Error(`No video recorded for ${scene.file}`);
      transcodeToMp4(await vid.path(), outMp4);
      console.log(`[record] Saved ${outMp4}`);
    }
  } finally {
    await browser.close();
    fs.rmSync(TMP_VIDEO_DIR, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error('[record] Fatal error:', err);
  process.exit(1);
});
