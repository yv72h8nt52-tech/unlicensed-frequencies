// Track library, genre filter chips and the sticky player.
// Playback is simulated: a 1s interval advances `elapsed`; no audio files are loaded.

import { $, fmtTime, toast, ICON_PLAY, ICON_PAUSE } from './ui.js';

export function initLibrary(tracks) {
  const genres = ['All', ...new Set(tracks.map((t) => t.g))];
  const state = { filter: 'All', cur: 0, playing: false, elapsed: 0, timer: null };

  function renderChips() {
    $('chips').innerHTML = genres
      .map((g) => `<button class="chip" aria-pressed="${g === state.filter}">${g}</button>`)
      .join('');
    $('chips').querySelectorAll('.chip').forEach((c) => (c.onclick = () => {
      state.filter = c.textContent;
      renderChips();
      renderTracks();
    }));
  }

  function renderTracks() {
    const { cur, playing, filter } = state;
    $('tracks').innerHTML = tracks.map((t, i) => (filter !== 'All' && t.g !== filter) ? '' : `
      <li class="track ${i === cur ? 'is-current' : ''}">
        <button class="play-btn" data-i="${i}" aria-label="${i === cur && playing ? 'Pause' : 'Play'} ${t.t}">${i === cur && playing ? ICON_PAUSE : ICON_PLAY}</button>
        <div><div class="t-name">${t.t}</div><div class="t-artist">${t.a}</div><span class="t-genre">${t.g}</span></div>
        <div class="t-meta">${t.f}<br><strong>${t.bpm} BPM</strong> · ${fmtTime(t.d)}</div>
      </li>`).join('');
    $('tracks').querySelectorAll('.play-btn').forEach((b) => (b.onclick = () => {
      const i = +b.dataset.i;
      if (i === state.cur) toggle(); else load(i, true);
    }));
  }

  function renderPlayer() {
    const t = tracks[state.cur];
    $('pTitle').textContent = `${t.t} — ${t.a}`;
    $('pTime').textContent = `${fmtTime(state.elapsed)} / ${fmtTime(t.d)}`;
    $('pBar').style.width = `${(state.elapsed / t.d) * 100}%`;
    $('pPlay').innerHTML = state.playing ? ICON_PAUSE : ICON_PLAY;
    $('pPlay').setAttribute('aria-label', state.playing ? 'Pause' : 'Play');
  }

  function tick() {
    state.elapsed++;
    if (state.elapsed >= tracks[state.cur].d) { load((state.cur + 1) % tracks.length, true); return; }
    renderPlayer();
  }

  function setPlaying(p) {
    state.playing = p;
    clearInterval(state.timer);
    if (p) state.timer = setInterval(tick, 1000);
    renderPlayer();
    renderTracks();
  }
  const toggle = () => setPlaying(!state.playing);
  function load(i, play) { state.cur = i; state.elapsed = 0; setPlaying(play); }

  $('pPlay').onclick = toggle;
  $('pNext').onclick = () => load((state.cur + 1) % tracks.length, true);
  $('startBtn').onclick = () => { load(0, true); $('library').scrollIntoView(); };
  $('shuffleBtn').onclick = () => {
    let n;
    do { n = Math.floor(Math.random() * tracks.length); } while (n === state.cur);
    load(n, true);
    toast(`Shuffled: ${tracks[n].t}`);
  };

  renderChips();
  renderTracks();
  renderPlayer();
}
