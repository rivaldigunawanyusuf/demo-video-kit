#!/usr/bin/env node
// Takes sharp pictures of real product UI, plus the exact place of each piece on its page.
//   node shoot.mjs https://example.com/page hero=".hero" button="text=Sign up" page=body
// Pictures go to ui/<name>.png, places to ui/places.json (page pixels at 1440 wide, measured from the top).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const [url, ...wanted] = process.argv.slice(2);
if (!url || !wanted.length) { console.error('Usage: node shoot.mjs <url> name=selector ...'); process.exit(1); }
mkdirSync('ui', { recursive: true });
const places = existsSync('ui/places.json') ? JSON.parse(readFileSync('ui/places.json', 'utf8')) : {};
const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }));
// Scale 3 keeps text sharp when the film shows a piece at up to three times its size.
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 3, reducedMotion: 'reduce' });
await page.goto(url, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
// A sticky header would otherwise sit on top of every piece further down.
await page.evaluate(() => { for (const e of document.querySelectorAll('*')) if (['sticky', 'fixed'].includes(getComputedStyle(e).position)) e.style.setProperty('position', getComputedStyle(e).position === 'sticky' ? 'static' : 'absolute', 'important'); });
for (const item of wanted) {
  const cut = item.indexOf('='), name = item.slice(0, cut), target = page.locator(item.slice(cut + 1)).first();
  await target.scrollIntoViewIfNeeded();
  await target.screenshot({ path: `ui/${name}.png`, animations: 'disabled' });
  // Add the scroll position: a place measured after scrolling is wrong by exactly that much.
  places[name] = await target.evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height }; });
  console.log(name, places[name]);
}
writeFileSync('ui/places.json', JSON.stringify(places, null, 2));
await browser.close();
