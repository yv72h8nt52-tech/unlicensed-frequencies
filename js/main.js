// Entry point for Unlicensed Frequencies: wires each feature module to the page.

import { stations, FM_MIN, FM_MAX, isLive, frequencyFromHash } from './data.js';
import { $, toast, prefersReducedMotion } from './ui.js';
import { initRadio } from './radio.js';

// Station counts in the hero and About section come from the data.
function renderCounts(list) {
  $('heroStations').textContent = list.length;
  $('stationCount').textContent = list.filter(isLive).length;
  $('soonCount').textContent = list.filter((s) => !isLive(s)).length;
}

renderCounts(stations);
const radio = initRadio(stations, FM_MIN, FM_MAX);

// Hero CTAs both lead to the dial: "Tune in" goes to the first frequency, "random" scans.
$('startBtn').onclick = () => {
  $('radio').scrollIntoView();
  radio.sweepTo(stations[0].f, 1100);
};
$('scanBtn').onclick = () => {
  $('radio').scrollIntoView();
  const s = radio.scan();
  if (s) toast(`Signal found: ${s.n} · ${s.code}`); // scan() returns null and toasts itself when nothing is live
};

// Shareable links: a #NNN hash tunes the dial to that frequency. Any other hash is left to the browser.
function tuneToHash() {
  const s = frequencyFromHash(location.hash, stations);
  if (!s) return;
  $('radio').scrollIntoView();
  radio.sweepTo(s.f, 1100);
}
tuneToHash();
window.addEventListener('hashchange', tuneToHash);

// Hero entrance animation (GSAP is optional; the page works without it).
window.addEventListener('load', () => {
  if (window.gsap && !prefersReducedMotion()) {
    window.gsap.fromTo('.reveal-item',
      { y: 36, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.9, stagger: 0.14, ease: 'power3.out' });
  }
});
