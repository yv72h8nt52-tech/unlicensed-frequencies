// Radio tuner: dial, signal meter, frequency list, static canvas and sound toggle.
// Each frequency is a Spotify playlist; locking onto one loads Spotify's embedded player.
//
// Signal model:
//   dist     = |nearest station freq - dial freq|
//   strength = max(0, 1 - dist / 0.6)     -> audible within ±0.6 MHz
//   locked   = dist <= 0.15               -> playlist shown and embedded, waveform drawn

import { $, toast, prefersReducedMotion } from './ui.js';
import { createRadioAudio } from './audio.js';
import { isLive, sourceOf, EMBED_PLAYER, hashFor, frequencyFromHash, spotifyUri, SPOTIFY_IFRAME_API } from './data.js';

const FADE_RANGE = 0.6;
const LOCK_RANGE = 0.15;

// Short frequency number for labels, e.g. "Frequency 001" -> "001".
const num = (s) => s.code.replace('Frequency ', '');

/** Static dial markup from the station data: number labels, station dots and the station list. */
function buildDial(stations, pct) {
  // Dial labels: each frequency's number at its position (no FM scale shown).
  $('dialMarks').innerHTML = stations.map((s) => `<span style="left:${pct(s.f)}%">${num(s)}</span>`).join('');
  stations.forEach((s) => {
    const d = document.createElement('div');
    d.className = isLive(s) ? 'dial-station' : 'dial-station is-soon';
    d.style.left = pct(s.f) + '%';
    $('dial').appendChild(d);
  });
  $('stationList').innerHTML = stations
    .map((s, i) => `<li><button data-i="${i}" class="${isLive(s) ? '' : 'is-soon'}"><b>${s.n}</b>${s.code}${s.tag ? `<span class="station-tag">${s.tag}</span>` : ''}</button></li>`)
    .join('');
}

export function initRadio(stations, FM_MIN, FM_MAX) {
  const reduce = prefersReducedMotion();
  const pct = (f) => ((f - FM_MIN) / (FM_MAX - FM_MIN)) * 100;
  const tuner = $('tuner');
  let strength = 0, locked = null, audio = null, embedded = null;

  buildDial(stations, pct);

  const nearest = (f) => stations.reduce((a, s) => (Math.abs(s.f - f) < Math.abs(a.f - f) ? s : a));

  function tune(f) {
    f = Math.round(f * 10) / 10;
    tuner.value = f;
    $('needle').style.left = pct(f) + '%';

    const best = nearest(f), dist = Math.abs(best.f - f);
    strength = Math.max(0, 1 - dist / FADE_RANGE);
    locked = dist <= LOCK_RANGE ? best : null;

    // Readout shows the nearest frequency's number once there's any signal; dimmed until locked.
    $('freqNum').textContent = strength > 0 ? num(best) : '– – –';
    $('freq').classList.toggle('is-dim', !locked);

    const bars = Math.round(strength * 5);
    $('signal').querySelectorAll('span').forEach((b, i) => b.classList.toggle('on', i < bars));

    if (locked) {
      $('stationName').textContent = locked.n;
      $('stationMeta').textContent = isLive(locked)
        ? `${locked.code} · ${locked.tag ? locked.tag + ' · ' : ''}on air`
        : `${locked.code} · ${locked.tag || 'Nothing broadcasting here yet. Check back soon.'}`;
    } else if (strength > 0) {
      $('stationName').textContent = 'Faint signal…';
      $('stationMeta').textContent = `Something’s out there near ${best.code}. Get closer.`;
    } else {
      $('stationName').textContent = 'Static';
      $('stationMeta').textContent = 'No signal on this frequency. Keep turning.';
    }
    $('stationList').querySelectorAll('button')
      .forEach((b) => b.setAttribute('aria-current', locked === stations[+b.dataset.i]));

    showPlaylist(locked);
    if (audio) audio.update(strength, best.tone);
    if (reduce) drawStatic();
  }

  // Autoplay: browsers only let a player start straight after a tap, click, key or drag, so a frequency
  // starts playing when it locks within a few seconds of one (a sweep takes about a second), and a
  // #NNN link opened from elsewhere loads the player without starting it.
  let lastGesture = -Infinity;
  for (const type of ['pointerdown', 'keydown', 'input'])
    document.addEventListener(type, () => { lastGesture = performance.now(); }, true);
  const justTapped = () => performance.now() - lastGesture < 4000;

  // Spotify's iFrame API, loaded once up front so it's ready when a frequency locks. If it can't
  // load (blocked, offline), Spotify frequencies fall back to the plain player.
  let spotifyApi = null;
  function loadSpotifyApi() {
    spotifyApi ??= new Promise((resolve, reject) => {
      window.onSpotifyIframeApiReady = resolve;
      const tag = document.createElement('script');
      tag.src = SPOTIFY_IFRAME_API;
      tag.async = true;
      tag.onerror = reject;
      document.head.append(tag);
    });
    return spotifyApi;
  }
  if (EMBED_PLAYER && stations.some((s) => s.spotify)) loadSpotifyApi().catch(() => {});

  // Load the Spotify player only when the locked frequency changes (tune() runs every frame of a sweep).
  // Drifting off the frequency removes the player, so the music cuts out like a lost signal.
  function showPlaylist(s) {
    if (s === embedded) return;
    embedded = s;
    syncHash(s);
    $('shareBtn').hidden = !s;
    const box = $('embed'), link = $('openLink');
    if (!s || !isLive(s)) {
      box.innerHTML = '';
      box.hidden = true;
      link.hidden = true;
      return;
    }
    const src = sourceOf(s);
    if (!src) {
      box.innerHTML = '';
      box.hidden = true;
      link.hidden = true;
      return;
    }
    link.href = src.href;
    link.textContent = src.label;
    // SoundCloud plays only on the page, with no link out. The link is kept as a fallback
    // where the player can't be embedded (EMBED_PLAYER = false), or nothing could play.
    link.hidden = EMBED_PLAYER && !src.linkOut;
    // Spotify's player plays 30-second previews unless it can see a Spotify login, which phone
    // browsers block, so the app is the main way to hear the whole playlist.
    const spotify = Boolean(s.spotify);
    link.classList.toggle('solid', spotify);
    if (!EMBED_PLAYER) return;
    const play = justTapped();
    const note = spotify ? '<p class="embed-note">Hearing 30-second previews? Open in Spotify for full tracks.</p>' : '';
    const frame = (embed) => `<iframe title="${s.n} — ${s.code} on ${src.name}" src="${embed}" width="100%" height="${src.height}" frameborder="0" loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    box.hidden = false;
    if (!(spotify && play)) {
      box.innerHTML = frame(sourceOf(s, play).embed) + note;
      return;
    }
    // Spotify, after a tap: build the player through its API so it can be told to play.
    box.innerHTML = `<div class="spotify-mount"></div>${note}`;
    const mount = box.firstElementChild;
    loadSpotifyApi().then(
      (api) => {
        if (embedded !== s || !mount.isConnected) return; // tuned away while it loaded
        api.createController(mount, { uri: spotifyUri(s.spotify), width: '100%', height: src.height }, (player) => {
          if (embedded === s) player.play();
        });
      },
      () => { if (embedded === s && mount.isConnected) mount.outerHTML = frame(src.embed); },
    );
  }

  // Keep the address bar a shareable link to whatever is locked. replaceState adds no back-button
  // entries and fires no hashchange. Only a frequency hash is cleared, so #apps and friends stay.
  function syncHash(s) {
    if (s) history.replaceState(null, '', hashFor(s));
    else if (frequencyFromHash(location.hash, stations)) history.replaceState(null, '', location.pathname + location.search);
  }

  // Share the locked frequency: the native share sheet where there is one, otherwise copy the link.
  $('shareBtn').onclick = async () => {
    if (!locked) return;
    const url = location.origin + location.pathname + location.search + hashFor(locked);
    const text = `${locked.code} · ${locked.n}${locked.tag ? ` — ${locked.tag}` : ''}`;
    if (navigator.share) {
      try { await navigator.share({ title: 'Unlicensed Frequencies', text, url }); }
      catch (e) { if (e.name !== 'AbortError') toast(url); } // cancelled: do nothing
      return;
    }
    try { await navigator.clipboard.writeText(url); toast('Link copied'); }
    catch { toast(url); }
  };

  tuner.addEventListener('input', (e) => tune(+e.target.value));

  // Sweep the needle to a frequency with an ease-out cubic (default 700ms).
  function sweepTo(target, dur = 700, onDone) {
    const start = +tuner.value;
    if (reduce) { tune(target); onDone?.(); return; }
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      tune(start + (target - start) * e);
      if (k < 1) requestAnimationFrame(step);
      else onDone?.();
    };
    requestAnimationFrame(step);
  }

  // After tapping a station, bring what it loaded into view: on phones the list sits
  // above the player, so the player would otherwise open off screen. No-op if visible.
  function revealResult() {
    const box = $('embed');
    const target = box.hidden ? document.querySelector('.now-on') : box;
    const r = target.getBoundingClientRect();
    if (r.top >= 0 && r.bottom <= innerHeight) return;
    target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: r.height > innerHeight ? 'start' : 'nearest' });
  }
  $('stationList').querySelectorAll('button').forEach((b) =>
    (b.onclick = () => sweepTo(stations[+b.dataset.i].f, 700, revealResult)));

  // --- Static canvas: 160x20 pixels, scaled up with pixelated rendering ---
  const cv = $('static'), ctx = cv.getContext('2d'), img = ctx.createImageData(cv.width, cv.height);
  function drawStatic() {
    const noise = 1 - strength, d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = Math.random() * 255 * noise;
      const hot = !!locked && Math.random() < 0.07; // Carrier sparkles when locked
      d[i] = hot ? 255 : v;          // hot pixels in Carrier #FF5A36
      d[i + 1] = hot ? 90 : v;
      d[i + 2] = hot ? 54 : v * 0.92; // noise leans warm, towards Signal White
      d[i + 3] = 40 + 215 * Math.max(noise, hot ? 1 : 0.15);
    }
    ctx.putImageData(img, 0, 0);
    if (locked) { // amplitude-modulated sine as the "signal"
      ctx.strokeStyle = '#FF5A36'; ctx.lineWidth = 1; ctx.beginPath();
      const t = performance.now() / 300;
      for (let x = 0; x < cv.width; x++) {
        const y = 10 + Math.sin(x / 6 + t) * 5 * Math.sin(x / 23 + t / 2);
        x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
  }
  const loop = () => { drawStatic(); requestAnimationFrame(loop); };
  if (reduce) drawStatic(); else requestAnimationFrame(loop);

  // --- Sound toggle (AudioContext must be created from a user gesture) ---
  $('soundBtn').onclick = () => {
    const btn = $('soundBtn');
    if (!audio) {
      audio = createRadioAudio();
      if (!audio) { toast('Sound isn’t supported in this browser.'); return; }
    }
    if (audio.ac.state === 'running' && btn.getAttribute('aria-pressed') === 'true') {
      audio.ac.suspend();
      btn.setAttribute('aria-pressed', 'false'); btn.textContent = 'Tuning sound on'; btn.classList.remove('solid');
    } else {
      audio.ac.resume();
      btn.setAttribute('aria-pressed', 'true'); btn.textContent = 'Tuning sound off'; btn.classList.add('solid');
      audio.update(strength, nearest(+tuner.value).tone);
    }
  };

  tune(FM_MIN);

  /** Sweep to a random live frequency other than the one currently locked. Returns it. */
  function scan() {
    const live = stations.filter(isLive);
    if (!live.length) {
      toast('No live frequencies available.');
      return null;
    }

    const pool = live.length > 1 ? live.filter((s) => s !== locked) : live;
    if (!pool.length) {
      toast('No alternate signal found.');
      return null;
    }

    const s = pool[Math.floor(Math.random() * pool.length)];
    sweepTo(s.f, 1100);
    return s;
  }

  return { sweepTo, scan };
}
