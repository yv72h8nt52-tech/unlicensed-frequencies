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

async function openPage(browser, options, hash = '', init = null, fakes = {}) {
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
  // Stand-ins for other sites' scripts (registered last, so they win over the block above).
  for (const [url, body] of Object.entries(fakes))
    await page.route(url, (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body }));
  if (init) await page.addInitScript(init);
  await page.goto(`${ORIGIN}/index.html${hash}`);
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

  await shareableLinks(browser, options, stations);
  await spotifyPreviews(browser, options, stations);
  await autoplay(browser, options, stations);
}

// A stand-in for Spotify's iFrame API: records every play() so the checks can see it.
const SPOTIFY_API = 'https://open.spotify.com/embed/iframe-api/v1';
const FAKE_SPOTIFY_API = `
  window.__spotifyPlays = [];
  setTimeout(() => window.onSpotifyIframeApiReady && window.onSpotifyIframeApiReady({
    createController(el, opts, ready) {
      const f = document.createElement('iframe');
      f.dataset.uri = opts.uri;
      el.replaceWith(f);
      ready({ play() { window.__spotifyPlays.push(opts.uri); }, addListener() {}, destroy() { f.remove(); } });
    },
  }), 50);`;

// Tapping a frequency starts it playing; opening a #NNN link doesn't (browsers need a tap first).
async function autoplay(browser, options, stations) {
  const fakes = { [SPOTIFY_API]: FAKE_SPOTIFY_API };
  const sp = stations.findIndex((s) => s.spotify), sc = stations.findIndex((s) => s.soundcloud);
  const num = (i) => stations[i].code.replace('Frequency ', '');
  const soundcloudSrc = (page) => page.evaluate(() => document.querySelector('#embed iframe')?.src || '');
  const plays = (page) => page.evaluate(() => window.__spotifyPlays || []);
  {
    const { context, page, errors } = await openPage(browser, options, '', null, fakes);
    const press = (l) => (options.hasTouch ? l.tap() : l.click());
    for (const i of [sp, sc]) {
      const b = page.locator('#stationList button').nth(i);
      await b.scrollIntoViewIfNeeded();
      await press(b);
      await page.waitForTimeout(1500);
      if (i === sp) {
        const p = await plays(page);
        const ok = p.length === 1 && p[0] === `spotify:playlist:${stations[sp].spotify}`;
        check(ok, `tapping ${stations[sp].code} starts the Spotify player`, ok ? '' : JSON.stringify(p));
      } else {
        const src = await soundcloudSrc(page);
        check(/[?&]auto_play=true/.test(src), `tapping ${stations[sc].code} starts the SoundCloud player`, src);
      }
    }
    check(errors.length === 0, 'autoplay gives no JavaScript errors', errors.join('; '));
    await context.close();
  }
  for (const i of [sp, sc]) {
    const { context, page } = await openPage(browser, options, `#${num(i)}`, null, fakes);
    await page.waitForTimeout(1600);
    const quiet = i === sp ? (await plays(page)).length === 0 : !/auto_play=true/.test(await soundcloudSrc(page));
    check(quiet, `opening #${num(i)} loads the player without starting it`);
    await context.close();
  }
  { // Spotify's script blocked or down: the plain player still loads
    const { context, page } = await openPage(browser, options);
    const press = (l) => (options.hasTouch ? l.tap() : l.click());
    const b = page.locator('#stationList button').nth(sp);
    await b.scrollIntoViewIfNeeded();
    await press(b);
    await page.waitForTimeout(1500);
    const src = await page.evaluate(() => document.querySelector('#embed iframe')?.src || '');
    check(src.includes('open.spotify.com/embed/playlist/'), 'without Spotify\'s script, the plain Spotify player loads', src);
    await context.close();
  }
}

// Spotify's embedded player plays 30-second previews when it can't see a Spotify login (most phones),
// so Open in Spotify is the main button and a note says where the full tracks are.
async function spotifyPreviews(browser, options, stations) {
  const { context, page } = await openPage(browser, options);
  const press = (l) => (options.hasTouch ? l.tap() : l.click());
  const look = () => page.evaluate(() => {
    const note = document.querySelector('#embed .embed-note');
    return { solid: document.getElementById('openLink').classList.contains('solid'),
             note: note && note.getClientRects().length ? note.textContent.trim() : null };
  });
  const result = {};
  for (const i of [1, 2]) { // Spotify, then SoundCloud
    const b = page.locator('#stationList button').nth(i);
    await b.scrollIntoViewIfNeeded();
    await press(b);
    await page.waitForTimeout(1500);
    result[stations[i].spotify ? 'spotify' : 'soundcloud'] = await look();
  }
  const sp = result.spotify, sc = result.soundcloud;
  const spOk = sp.solid && /full tracks/i.test(sp.note || '');
  check(spOk, 'on Spotify, Open in Spotify is the main button with a note about full tracks', spOk ? '' : JSON.stringify(sp));
  check(!sc.solid && sc.note === null, 'on SoundCloud, no Spotify note and no solid link', JSON.stringify(sc));
  await context.close();
}

// Shareable links: #NNN in the URL tunes the dial, and the hash follows what is locked.
async function shareableLinks(browser, options, stations) {
  const target = stations[1];
  const num = target.code.replace('Frequency ', '');
  {
    const { context, page, errors } = await openPage(browser, options, `#${num}`);
    await page.waitForTimeout(1600); // 1100 ms sweep plus smooth scroll
    const state = { name: await text(page, 'stationName'), readout: await text(page, 'freqNum'),
      current: await page.$$eval('#stationList button', (els) => els.map((e) => e.getAttribute('aria-current'))) };
    const ok = state.name === target.n && state.readout === num && state.current[1] === 'true';
    check(ok, `opening #${num} tunes to ${target.code}`, ok ? '' : JSON.stringify(state));
    check(errors.length === 0, `opening #${num} gives no JavaScript errors`, errors.join('; '));
    await context.close();
  }
  {
    const { context, page, errors } = await openPage(browser, options);
    const other = stations[2], otherNum = other.code.replace('Frequency ', '');
    await page.evaluate((h) => { location.hash = h; }, `#${otherNum}`);
    await page.waitForTimeout(1600);
    const name = await text(page, 'stationName');
    check(name === other.n, `changing the hash to #${otherNum} tunes to ${other.code}`, name === other.n ? '' : `name "${name}"`);

    const press = (l) => (options.hasTouch ? l.tap() : l.click());
    const first = page.locator('#stationList button').nth(0);
    await first.scrollIntoViewIfNeeded();
    await press(first);
    await page.waitForTimeout(1500);
    const hash = await page.evaluate(() => location.hash);
    const want = `#${stations[0].code.replace('Frequency ', '')}`;
    check(hash === want, `tapping ${stations[0].code} puts ${want} in the address bar`, hash === want ? '' : `hash "${hash}"`);
    const entries = await page.evaluate(() => history.length);
    await page.locator('#tuner').fill('91');
    await page.locator('#tuner').dispatchEvent('input');
    await page.waitForTimeout(300);
    const drifted = await page.evaluate(() => location.hash);
    check(drifted === '', 'drifting off a frequency clears it from the address bar', drifted === '' ? '' : `hash "${drifted}"`);
    check(await page.evaluate(() => history.length) === entries, 'tuning adds no back-button entries');
    await press(first);
    await page.waitForTimeout(1500);
    await page.evaluate(() => { location.hash = '#apps'; }); // e.g. a nav link while a frequency is locked
    await page.locator('#tuner').fill('91');
    await page.locator('#tuner').dispatchEvent('input');
    await page.waitForTimeout(300);
    const kept = await page.evaluate(() => location.hash);
    check(kept === '#apps', 'drifting off leaves a section link like #apps alone', kept === '#apps' ? '' : `hash "${kept}"`);
    check(errors.length === 0, 'following links gives no JavaScript errors', errors.join('; '));
    await context.close();
  }
  {
    const { context, page } = await openPage(browser, options);
    const press = (l) => (options.hasTouch ? l.tap() : l.click());
    const shown = () => page.evaluate(() => { const b = document.getElementById('shareBtn'); return b ? !b.hidden && b.getClientRects().length > 0 : null; });
    const before = await shown();
    const states = [];
    for (const i of [0, 2, 3]) { // Spotify, SoundCloud (no Open-in link), on air soon
      const b = page.locator('#stationList button').nth(i);
      await b.scrollIntoViewIfNeeded();
      await press(b);
      await page.waitForTimeout(1500);
      states.push(await shown());
    }
    await page.locator('#tuner').fill('91');
    await page.locator('#tuner').dispatchEvent('input');
    await page.waitForTimeout(300);
    const after = await shown();
    check(before === false, 'Share button is hidden with nothing locked', before === false ? '' : `shown: ${before}`);
    check(states.every((v) => v === true), 'Share button shows on Spotify, SoundCloud and on-air-soon frequencies', states.join(' '));
    check(after === false, 'Share button hides again after drifting off', after === false ? '' : `shown: ${after}`);
    await context.close();
  }
  // What Share sends. navigator.share and the clipboard are stubbed, so the real share sheet isn't opened.
  const shareStubs = {
    native: () => { window.__shared = []; navigator.share = async (d) => { window.__shared.push(d); }; },
    copy: () => {
      window.__shared = [];
      Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.__shared.push(t); } }, configurable: true });
    },
  };
  for (const [kind, init] of Object.entries(shareStubs)) {
    const { context, page, errors } = await openPage(browser, options, `#${num}`, init);
    await page.waitForTimeout(1600);
    const btn = page.locator('#shareBtn');
    await btn.scrollIntoViewIfNeeded();
    await (options.hasTouch ? btn.tap() : btn.click());
    await page.waitForTimeout(300);
    const sent = await page.evaluate(() => window.__shared);
    const url = `${ORIGIN}/index.html#${num}`;
    if (kind === 'native') {
      const d = sent[0] || {};
      const want = { title: 'Unlicensed Frequencies', text: `${target.code} · ${target.n} — ${target.tag}`, url };
      const ok = sent.length === 1 && d.title === want.title && d.text === want.text && d.url === want.url;
      check(ok, 'Share opens the share sheet with the frequency, name, tagline and link', ok ? '' : JSON.stringify(sent));
    } else {
      const toastText = await text(page, 'toast');
      const ok = sent.length === 1 && sent[0] === url && toastText === 'Link copied';
      check(ok, 'without a share sheet, Share copies the link and says so', ok ? '' : `${JSON.stringify(sent)} toast "${toastText}"`);
    }
    check(errors.length === 0, `sharing (${kind}) gives no JavaScript errors`, errors.join('; '));
    await context.close();
  }
  for (const hash of ['#banana', '#009', '#apps']) {
    const { context, page, errors } = await openPage(browser, options, hash);
    await page.waitForTimeout(1200);
    const state = { name: await text(page, 'stationName'), hash: await page.evaluate(() => location.hash) };
    const ok = state.name === 'Static' && state.hash === hash && errors.length === 0;
    check(ok, `opening ${hash} leaves the dial alone`, ok ? '' : `${JSON.stringify(state)} ${errors.join('; ')}`);
    await context.close();
  }
}

// URL helpers in js/data.js: which frequency a hash points at, and the hash for a frequency.
async function urlHelpers(browser) {
  console.log('\nURL helpers');
  const { context, page } = await openPage(browser, TARGETS[0][1]);
  const found = await page.evaluate(async () => {
    const { stations, frequencyFromHash } = await import('/js/data.js');
    const pick = (h) => frequencyFromHash(h, stations)?.code ?? null;
    const { hashFor } = await import('/js/data.js');
    if (typeof hashFor !== 'function') return { error: 'hashFor is not exported' };
    return { hash: hashFor(stations[1]), ok: pick('#002'), first: pick('#001'), short: pick('#02'), long: pick('#0020'), missing: pick('#009'),
             section: pick('#apps'), empty: pick(''), bare: pick('#'), noHash: pick('002') };
  }).catch((e) => ({ error: e.message }));
  const quiet = (ok) => (ok ? '' : JSON.stringify(found));
  check(found.hash === '#002', 'hashFor gives #002 for Frequency 002', quiet(found.hash === '#002'));
  check(found.ok === 'Frequency 002' && found.first === 'Frequency 001', 'frequencyFromHash finds #002 and #001', quiet(found.ok === 'Frequency 002'));
  check(['short', 'long', 'missing', 'section', 'empty', 'bare', 'noHash'].every((k) => found[k] === null),
    'frequencyFromHash ignores #02, #0020, #009, #apps, empty, # and 002', quiet(found.short === null && found.section === null));
  await context.close();
}

(async () => {
  const browser = await chromium.launch();
  try {
    try { await urlHelpers(browser); } catch (e) { check(false, 'URL helpers: checks stopped early', e.message.split('\n')[0]); }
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
