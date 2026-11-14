# Tempo

Source for the **Tempo** landing page ("The whole world, one beat at a time"), rebuilt from the
single-file claude.ai artifact into a plain static site. No build step and no dependencies apart
from Google Fonts and GSAP from a CDN.

## Run it

ES modules don't load over `file://`, so serve the folder:

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

## Layout

```
index.html        Page markup (sections: hero, cityscape, library, radio, apps, about, player)
css/styles.css    Design tokens (light/dark) and all component styles
js/main.js        Entry point: wires the modules together, plays the GSAP hero entrance
js/data.js        Track list, pirate stations, FM band limits
js/ui.js          $(), toast, theme toggle (stored as localStorage "tempo-theme"), icons
js/cityscape.js   Seeded procedural SVG skyline with a sliced sun and pulsing radio masts
js/library.js     Genre chips, track list, sticky player (simulated playback, 1s ticks)
js/radio.js       FM tuner: dial, signal meter, station list, static canvas
js/audio.js       Web Audio synth: hiss vs. station drone, cross-faded by signal
```

## How the pieces work

**Theme.** Colours are CSS custom properties on `:root`. Dark mode comes from
`prefers-color-scheme` unless `data-theme` is set on `<html>`; the moon button flips it and
remembers the choice.

**Cityscape.** A linear congruential generator (`seed = 7`) produces the same skyline every load.
Buildings with height > 150 get a mast about 22% of the time, and each mast gets three arcs whose
dash offset animates in CSS.

**Library / player.** Nothing is actually streamed. "Playing" starts a `setInterval` that adds to
`elapsed` once a second and moves on to the next track when it reaches the track's duration.
Track list, chips and player all re-render from a single `state` object.

**Radio tuner.** A hidden `<input type="range">` (87.5–108, step 0.1) covers the dial, so mouse, touch
and keyboard all work. For each position:

| quantity | formula |
|---|---|
| `dist` | distance to the nearest station in MHz |
| `strength` | `max(0, 1 − dist / 0.6)`, which drives the 5-bar meter, the static and the audio mix |
| `locked` | `dist ≤ 0.15`: shows the station name, sparkles and a waveform |

Clicking a station sweeps the needle there over 700 ms with ease-out cubic.

**Static canvas.** 160×20 pixels of random noise per frame, scaled up with `image-rendering: pixelated`.
Noise fades as `strength` rises. When locked, coral pixels and an amplitude-modulated sine appear.

**Audio.** Created on the first click of "Turn sound on", because browsers require a user gesture.
White noise goes through a 2.4 kHz band-pass for the hiss. A sawtooth plus a triangle a fifth above
(`tone × 1.5`) go through a 700 Hz low-pass with a 2 Hz LFO for the station drone. The two gains are
`0.09·(1−s)+0.01` and `0.07·s`.

**Accessibility.** `prefers-reduced-motion` turns off the mast animation, the GSAP entrance, the
needle sweep and the continuous static loop (static then redraws only when you tune).

## Changes from the artifact

Behaviour and visuals are the same. The structure changed:
- inline CSS and JS were split into files, and the JS into ES modules
- the audio graph sits behind a small `update(strength, tone)` API instead of shared globals
- the signal thresholds are named constants (`FADE_RANGE`, `LOCK_RANGE`)
- GSAP loads with `defer`, and the entrance animation runs on `load`
