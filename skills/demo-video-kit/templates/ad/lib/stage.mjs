// Serves the ad folder and opens film.html in Chrome, ready to draw any moment.
import http from 'node:http';
import path from 'node:path';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { clock } from './cues.js';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const cues = JSON.parse(readFileSync(path.join(ROOT, 'cues.json'), 'utf8'));
export const at = clock(cues.grid);
export const END = at(cues.end);
export const FPS = cues.fps;

const TYPES = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', woff2: 'font/woff2' };

export async function openStage(problems = new Set()) {
  const server = http.createServer((req, res) => {
    const file = path.join(ROOT, path.normalize(decodeURIComponent(req.url.split('?')[0])));
    if (!file.startsWith(ROOT) || !existsSync(file) || !statSync(file).isFile()) {
      if (!file.endsWith('favicon.ico')) problems.add(`missing file: ${req.url}`);
      return res.writeHead(404).end();
    }
    // Content-Length matters: without it Chrome can drop images when many pages load at once.
    const body = readFileSync(file);
    res.writeHead(200, { 'content-type': TYPES[file.split('.').pop()] || 'application/octet-stream', 'content-length': body.length }).end(body);
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  // Without the graphics card Chrome silently leaves out parts of a 3D scene.
  const args = ['--force-color-profile=srgb', '--hide-scrollbars', '--use-gl=angle', '--ignore-gpu-blocklist'];
  // Playwright's own Chromium if it is installed, otherwise the Chrome on this machine.
  const launch = () => chromium.launch({ args }).catch(() => chromium.launch({ args, channel: 'chrome' }));

  async function openPage() {
    const browser = await launch();
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    page.on('pageerror', (e) => problems.add(`script error: ${e.message}`));
    page.on('console', (m) => m.type() === 'error' && !m.text().includes('404') && problems.add(m.text()));
    let timer;
    try {
      await page.goto(`http://127.0.0.1:${server.address().port}/film.html`);
      await Promise.race([page.evaluate(() => window.ready), new Promise((_, no) => { timer = setTimeout(() => no(new Error(`film.html never became ready. ${[...problems].join(' | ')}`)), 30000); })]);
    } catch (e) { await browser.close(); throw e; } finally { clearTimeout(timer); } // a timer left running keeps the tool open for 30 s after its work is done
    const cdp = await page.context().newCDPSession(page);
    return {
      page,
      close: () => browser.close(),
      async shoot(t, scale = 1) {
        await page.evaluate((x) => window.render(x), t);
        const shot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 95, optimizeForSpeed: true, ...(scale !== 1 && { clip: { x: 0, y: 0, width: 1920, height: 1080, scale } }) });
        return Buffer.from(shot.data, 'base64');
      },
    };
  }
  return { openPage, problems, close: () => server.close() };
}
