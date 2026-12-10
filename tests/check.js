#!/usr/bin/env node
// Browser checks for the Unlicensed Frequencies page.
//
//   npm install && npx playwright install chromium   (once)
//   npm run check                                    (or: node tests/check.js)
//
// Loads index.html in headless Chromium on a desktop, two phones and a tablet.
// Files are served straight from this folder through Playwright, so no web
// server is needed. Requests to other sites (Spotify, SoundCloud, GSAP) are
// blocked, so the players themselves are not checked, only that the page
// shows the player box or the link. Exits with code 1 if any check fails.

const fs = require('fs');
const path = require('path');
const { chromium, devices } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const ORIGIN = 'http://uf.test';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const TARGETS = [
  ['Desktop 1280', { viewport: { width: 1280, height: 800 } }],
  ['iPhone SE', devices['iPhone SE']],
  ['Pixel 7', devices['Pixel 7']],
  ['iPad Mini', devices['iPad Mini']],
];
const MIN_TAP = 44; // px, Apple HIG / WCAG 2.5.5

let failures = 0;
function check(ok, label, detail = '') {
  if (!ok) failures++;
  console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? ` (${detail})` : ''}`);
}

async function openPage(browser, options) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  page.setDefaultTimeout(5000); // fail fast if an element is missing
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(`${ORIGIN}/**`, (route) => {
    const rel = decodeURIComponent(new URL(route.request().url()).pathname).replace(/^\//, '') || 'index.html';
    const file = path.join(ROOT, rel);
    if (!file.startsWith(ROOT) || !fs.existsSync(file)) return route.fulfill({ status: 404, body: '' });
    route.fulfill({ status: 200, contentType: TYPES[path.extname(file)] || 'application/octet-stream', body: fs.readFileSync(file) });
  });
  await page.route((url) => !url.href.startsWith(ORIGIN), (route) => route.abort());
  await page.goto(`${ORIGIN}/index.html`);
  await page.waitForTimeout(800);
  return { context, page, errors };
}

// Text of an element by id, or a marker if the element is missing (e.g. an id was renamed).
const text = (page, id) => page.evaluate((i) => document.getElementById(i)?.textContent.trim() ?? `<#${i} missing>`, id);

async function run(browser, name, options) {
  console.log(`\n${name}`);
  const touch = Boolean(options.hasTouch);
  const press = (locator) => (touch ? locator.tap() : locator.click());
  const { context, page, errors } = await openPage(browser, options);
  const stations = await page.evaluate(async () => (await import('/js/data.js')).stations);
  const live = stations.filter((s) => s.spotify || s.soundcloud);

  // Data shown on the page matches js/data.js
  check(await text(page, 'heroStations') === String(stations.length), 'hero shows the number of frequencies');
  check(await text(page, 'stationCount') === String(live.length), 'About shows the number on air');
  check(await text(page, 'soonCount') === String(stations.length - live.length), 'About shows the number coming soon');
  const labels = await page.$$eval('#dialMarks span', (els) => els.map((e) => e.textContent));
  check(labels.join() === stations.map((s) => s.code.replace('Frequency ', '')).join(), 'dial has one label per frequency', labels.join(' '));
  check(await page.$$eval('#dial .dial-station', (els) => els.length) === stations.length, 'dial has one dot per frequency');
  const buttons = page.locator('#stationList button');
  check(await buttons.count() === stations.length, 'station list has one button per frequency');

  // Layout
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check(overflow <= 0, 'no sideways scrolling', `${overflow}px`);
  if (touch) {
    const small = await page.evaluate((min) => [...document.querySelectorAll('button, a[href], input')]
      .filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && e.type !== 'range')
      .map((e) => ({ e, r: e.getBoundingClientRect() }))
      .filter(({ r }) => r.height < min - 0.5 || r.width < min - 0.5)
      .map(({ e, r }) => `${(e.textContent || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 20)} ${Math.round(r.width)}x${Math.round(r.height)}`), MIN_TAP);
    check(small.length === 0, `every tap target is at least ${MIN_TAP}px`, small.join('; '));
  }
  const listFirst = await page.evaluate(() => {
    const top = (sel) => document.querySelector(sel).getBoundingClientRect().top;
    document.getElementById('embed').hidden = false; // measure where the player box sits
    const result = top('#stationList') < top('#embed');
    document.getElementById('embed').hidden = true;
    return result;
  });
  const narrow = (options.viewport?.width ?? 1280) <= 768;
  check(listFirst === narrow, narrow ? 'station list comes before the player' : 'player comes before the station list');

  // Tuning: each station button tunes the dial and shows the right station
  for (let i = 0; i < stations.length; i++) {
    const s = stations[i];
    await buttons.nth(i).scrollIntoViewIfNeeded();
    await press(buttons.nth(i));
    await page.waitForTimeout(1500); // 700 ms sweep plus smooth scroll
    const shown = await text(page, 'stationName');
    const num = await text(page, 'freqNum');
    const isLive = Boolean(s.spotify || s.soundcloud);
    const view = await page.evaluate(() => {
      const box = document.getElementById('embed');
      const target = box.hidden ? document.querySelector('.now-on') : box;
      const r = target.getBoundingClientRect();
      return { embedShown: !box.hidden, linkShown: !document.getElementById('openLink').hidden,
               inView: r.top >= -1 && r.bottom <= innerHeight + 1 };
    });
    const ok = shown === s.n && num === s.code.replace('Frequency ', '') && (isLive ? view.embedShown || view.linkShown : !view.embedShown);
    check(ok, `tapping ${s.code} tunes to it`, ok ? '' : `name "${shown}", readout ${num}, player ${view.embedShown}, link ${view.linkShown}`);
    check(view.inView, `after tapping ${s.code}, what it loaded is on screen`);
  }

  // Dragging the dial never scrolls the page
  await page.locator('#tuner').scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => scrollY);
  await page.locator('#tuner').fill('91');
  await page.locator('#tuner').dispatchEvent('input');
  await page.waitForTimeout(600);
  check(await page.evaluate(() => scrollY) === before, 'moving the dial does not scroll the page');

  check(errors.length === 0, 'no JavaScript errors', errors.join('; '));
  await context.close();
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (const [name, options] of TARGETS) {
      try {
        await run(browser, name, options);
      } catch (e) {
        check(false, `${name}: checks stopped early`, e.message.split('\n')[0]);
      }
    }
  } finally {
    await browser.close();
  }
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
