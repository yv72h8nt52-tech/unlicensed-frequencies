# Unlicensed Frequencies

Underground radio, relayed. This is the landing page for **Unlicensed Frequencies**, a service that relays
unlicensed frequencies from rooftops and basements around the world online, and archives the tapes their
crews play.

It's a plain static site with no build step and no dependencies apart from Google Fonts and GSAP from
a CDN. It started life as the "Tempo" claude.ai artifact and was rebuilt and renamed here.

## Run it

ES modules don't load over `file://`, so serve the folder:

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

## The idea

The page is built around one interaction: **turning a dial and hunting for a signal.**

1. **Hero:** "The signal they never licensed, live on your dial". *Tune in* sweeps the dial to the
   busiest station; *Catch a random signal* scans to a random one.
2. **Cityscape:** a night skyline with rooftop masts sending out broadcast arcs.
3. **Radio (the main feature):** an FM tuner from 87.5 to 108. Static fades into a station as you get
   close, then locks on and shows who's broadcasting, from where, and how many are listening.
4. **Tapes:** sets and pressings from the crews, each tagged with the station that first aired it,
   and played in the sticky bottom player.
5. **Apps, About:** keep the signal in range; why underground radio matters; crews get paid directly.

The fine print stays explicit: every station is rebroadcast with its crew's consent, and the service
relays online only. It never transmits on air.

## Layout

```
index.html        Page markup (hero, cityscape, radio, tapes, apps, about, player)
css/styles.css    Design tokens (light/dark) and all component styles
js/main.js        Entry point: wires modules together, hero CTAs, GSAP entrance
js/data.js        Tapes (with `via` station), unlicensed frequencies (stations), FM band limits
js/ui.js          $(), toast, theme toggle (stored as localStorage "uf-theme"), icons
js/cityscape.js   Seeded procedural SVG skyline with a sliced sun and pulsing radio masts
js/radio.js       FM tuner: dial, signal meter, station list, static canvas; exposes sweepTo/scan
js/audio.js       Web Audio synth: hiss vs. station drone, cross-faded by signal
js/library.js     Tape archive: genre chips, tape list, sticky player (simulated playback)
```

To add a station, append it to `stations` in `js/data.js`. The dial dot, the station button and the
counts in the hero and About section all update from that list. To credit a tape to a station, set
its `via` to the station's exact name.

## How the pieces work

**Theme.** Colours are CSS custom properties on `:root`. Dark mode comes from
`prefers-color-scheme` unless `data-theme` is set on `<html>`; the moon button flips it and
remembers the choice.

**Cityscape.** A linear congruential generator (`seed = 7`) produces the same skyline every load.
Buildings with height > 150 get a mast about 22% of the time, and each mast gets three arcs whose
dash offset animates in CSS.

**Radio tuner.** A hidden `<input type="range">` (87.5–108, step 0.1) covers the dial, so mouse, touch
and keyboard all work. For each position:

| quantity | formula |
|---|---|
| `dist` | distance to the nearest station in MHz |
| `strength` | `max(0, 1 − dist / 0.6)`, which drives the 5-bar meter, the static and the audio mix |
| `locked` | `dist ≤ 0.15`: shows the station name, sparkles and a waveform |

`sweepTo(freq, ms)` animates the needle with ease-out cubic. Station buttons use 700 ms and the hero
buttons use 1100 ms.

**Static canvas.** 160×20 pixels of random noise per frame, scaled up with `image-rendering: pixelated`.
Noise fades as `strength` rises. When locked, coral pixels and an amplitude-modulated sine appear.

**Audio.** Created on the first click of "Turn sound on", because browsers require a user gesture.
White noise goes through a 2.4 kHz band-pass for the hiss. A sawtooth plus a triangle a fifth above
(`tone × 1.5`) go through a 700 Hz low-pass with a 2 Hz LFO for the station drone. The two gains are
`0.09·(1−s)+0.01` and `0.07·s`.

**Tapes / player.** Nothing is actually streamed. "Playing" starts a `setInterval` that adds to
`elapsed` once a second and moves on to the next tape when it reaches the tape's duration.

**Accessibility.** `prefers-reduced-motion` turns off the mast animation, the GSAP entrance, the
needle sweeps and the continuous static loop (static then redraws only when you tune).
