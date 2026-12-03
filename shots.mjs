// Word Cascade — headless playtest + screenshot driver.
// Serves game/ locally, drives Chromium via playwright-core, plays a real
// round with the keyboard and the pointer, then renders each deterministic
// shot state and saves it as a JPEG under the entry's screenshots/ folder.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const here = dirname(fileURLToPath(import.meta.url));
const gameRoot = join(here, 'game');
const shotDir = join(here, 'screenshots');
const chromePath = resolve(
  process.env.HOME || '~',
  '.cache/ms-playwright/chromium-1148/chrome-linux/chrome',
);

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};

const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const clean = path === '/' ? '/index.html' : path;
    const file = resolve(join(gameRoot, clean));
    if (!file.startsWith(gameRoot)) {
      res.writeHead(403);
      res.end('forbidden');
      return;
    }
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end('not found');
  }
});

await new Promise((done) => server.listen(0, done));
const port = server.address().port;
const base = `http://localhost:${port}`;

const browser = await chromium.launch({ executablePath: chromePath, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const problems = [];
page.on('console', (msg) => {
  if (msg.type() === 'error') problems.push('console: ' + msg.text());
});
page.on('pageerror', (err) => problems.push('pageerror: ' + err.message));
page.on('requestfailed', (req) => problems.push('reqfail: ' + req.url()));

// --- live playtest: a real round, typed and traced ---
await page.goto(base + '/', { waitUntil: 'networkidle' });
await page.waitForTimeout(400);
console.log('title overlay visible:', await page.isVisible('#titleOverlay'));
await page.click('#btnPlay');
await page.waitForTimeout(300);

// Find a playable word with the page's own grid module, then type it.
const word = await page.evaluate(async () => {
  const gridMod = await import('./src/grid.js');
  const wordsMod = await import('./src/words.js');
  const grid = [...document.querySelectorAll('#grid .cell')].map((t) => ({
    letter: t.dataset.letter,
    gold: t.classList.contains('gold'),
  }));
  const rows = [];
  for (let r = 0; r < 5; r += 1) rows.push(grid.slice(r * 5, r * 5 + 5));
  const found = gridMod.findPlayableWord(rows, wordsMod.WORDS);
  return found ? found.word : null;
});
console.log('word to type:', word);
if (word) {
  await page.keyboard.type(word.toLowerCase(), { delay: 60 });
  await page.waitForTimeout(200);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  console.log('after typed word:', JSON.stringify(await page.evaluate(() => ({
    score: document.getElementById('score').textContent,
    words: document.getElementById('wordCount').textContent,
    feedback: document.getElementById('feedback').textContent,
    trail: document.getElementById('trail').textContent,
  }))));
  // Invalid word: not in the list.
  await page.keyboard.type('zzqxj', { delay: 40 });
  await page.keyboard.press('Enter');
  await page.waitForTimeout(200);
  console.log('after invalid word, feedback:', await page.evaluate(() => document.getElementById('feedback').textContent));
  // Hint + shuffle buttons work (hint only when affordable).
  if (await page.isEnabled('#btnHint')) {
    await page.click('#btnHint');
    await page.waitForTimeout(200);
    console.log('after hint, feedback:', await page.evaluate(() => document.getElementById('feedback').textContent));
  } else {
    console.log('hint disabled (score under 15) — correct, skipping click');
  }
  if (await page.isEnabled('#btnShuffle')) {
    await page.click('#btnShuffle');
    await page.waitForTimeout(200);
    console.log('after shuffle, score:', await page.evaluate(() => document.getElementById('score').textContent));
  } else {
    console.log('shuffle disabled (score under 10) — correct, skipping click');
  }
}

// --- deterministic screenshots ---
await mkdir(shotDir, { recursive: true });
for (const [name, query] of [
  ['1-start.jpg', '?shot=start&seed=1'],
  ['2-play.jpg', '?shot=play&seed=1'],
  ['3-end.jpg', '?shot=end&seed=1'],
]) {
  await page.goto(base + '/' + query, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(shotDir, name), type: 'jpeg', quality: 82 });
  console.log('shot saved:', name);
}

console.log('problems:', problems.length ? problems : 'none');
await browser.close();
server.close();
