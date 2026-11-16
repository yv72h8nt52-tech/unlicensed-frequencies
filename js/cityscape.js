// Procedural skyline drawn into <svg id="city">.
// A seeded LCG keeps the skyline identical on every load.

const NS = 'http://www.w3.org/2000/svg';

export function drawCityscape(svg) {
  let seed = 7;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const el = (tag, attrs, parent = svg) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    parent.appendChild(n);
    return n;
  };

  // Retro "sliced" sunset: a coral disc with background-coloured bars cut across it.
  el('circle', { class: 'sun', cx: 600, cy: 230, r: 170 });
  for (let i = 0; i < 8; i++) el('rect', { class: 'cut', x: 380, y: 210 + i * 18, width: 440, height: 2 + i * 1.4 });

  // Buildings, left to right, with random width/height and window pattern.
  let x = -10;
  const masts = [];
  while (x < 1210) {
    const w = 38 + rnd() * 60, h = 70 + rnd() * 190, y = 350 - h;
    const g = el('g', { opacity: (0.75 + rnd() * 0.25).toFixed(2) });
    el('rect', { class: 'bld', x, y, width: w, height: h }, g);
    el('rect', { x: x + 4, y: y + 6, width: w - 8, height: h - 10, fill: rnd() > 0.82 ? 'url(#winHot)' : 'url(#win)' }, g);
    if (rnd() > 0.78 && h > 150) masts.push([x + w / 2, y]); // tall buildings sometimes get a broadcast mast
    x += w + 2 + rnd() * 6;
  }

  // Masts with three animated broadcast arcs each.
  masts.forEach(([mx, my], i) => {
    el('line', { class: 'mast', x1: mx, y1: my, x2: mx, y2: my - 46 });
    for (let r = 1; r <= 3; r++) {
      const rad = r * 14, top = my - 46;
      el('path', {
        class: 'wave soundwave-pulse',
        d: `M ${mx - rad} ${top - rad * 0.2} A ${rad} ${rad} 0 0 1 ${mx + rad} ${top - rad * 0.2}`,
        style: `animation-delay:${(i * 0.4 + r * 0.25).toFixed(2)}s`
      });
    }
  });

  el('rect', { class: 'ground', x: 0, y: 350, width: 1200, height: 30 });
}
