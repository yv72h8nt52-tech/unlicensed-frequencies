// Entry point: wires each feature module to the page.

import { tracks, stations, FM_MIN, FM_MAX } from './data.js';
import { $, initTheme, initAppButtons, prefersReducedMotion } from './ui.js';
import { drawCityscape } from './cityscape.js';
import { initLibrary } from './library.js';
import { initRadio } from './radio.js';

initTheme();
initAppButtons();
drawCityscape($('city'));
initLibrary(tracks);
initRadio(stations, FM_MIN, FM_MAX);

// Hero entrance animation (GSAP is optional; the page works without it).
window.addEventListener('load', () => {
  if (window.gsap && !prefersReducedMotion()) {
    window.gsap.fromTo('.reveal-item',
      { y: 36, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.9, stagger: 0.14, ease: 'power3.out' });
  }
});
