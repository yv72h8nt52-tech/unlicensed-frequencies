// Entry point for Unlicensed Frequencies: wires each feature module to the page.

import { tracks, stations, FM_MIN, FM_MAX } from './data.js';
import { $, toast, initTheme, initAppButtons, prefersReducedMotion } from './ui.js';
import { drawCityscape } from './cityscape.js';
import { initLibrary } from './library.js';
import { initRadio } from './radio.js';

initTheme();
initAppButtons();
drawCityscape($('city'));
const radio = initRadio(stations, FM_MIN, FM_MAX);
initLibrary(tracks);

// Hero CTAs both lead to the dial: "Tune in" finds the busiest station, "random" scans.
$('startBtn').onclick = () => {
  $('radio').scrollIntoView();
  const busiest = stations.reduce((a, s) => (s.l > a.l ? s : a));
  radio.sweepTo(busiest.f, 1100);
};
$('scanBtn').onclick = () => {
  $('radio').scrollIntoView();
  const s = radio.scan();
  toast(`Signal found: ${s.n}, ${s.c}`);
};

// Hero entrance animation (GSAP is optional; the page works without it).
window.addEventListener('load', () => {
  if (window.gsap && !prefersReducedMotion()) {
    window.gsap.fromTo('.reveal-item',
      { y: 36, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.9, stagger: 0.14, ease: 'power3.out' });
  }
});
