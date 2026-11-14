# Unlicensed Frequencies

Playlists on an FM dial. This is the landing page for **Unlicensed Frequencies**: every frequency on
the dial is a hand-curated Unlicensed Frequencies playlist on Spotify. Drag the needle until the
static breaks and the playlist opens in Spotify's embedded player.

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

1. **Hero:** "The signal they never licensed, live on your dial". *Tune in* sweeps to the first
   frequency; *Catch a random signal* scans to a random one.
2. **Cityscape:** a night skyline with rooftop masts sending out broadcast arcs.
3. **Radio (the main feature):** an FM tuner from 87.5 to 108 with three frequencies:

   | FM | Playlist | Spotify |
   |---|---|---|
   | 90.1 | Vivre Sur Malavita — Unlicensed Frequency 001 | `2VhHM6BMQ7Hhbnh5tTEzTF` |
   | 100.2 | Vivre Sur Malavita — Unlicensed Frequency 002 | `3tjSJG0DUkEdkia78Sl5fL` |
   | 106.6 | Unlicensed Frequencies — No Natural Light | `2WsHvEMuZbISN9bPpHrY01` |

   Static fades as you approach a frequency. When it locks, Spotify's player for that playlist loads
   under the dial with an "Open in Spotify" link. Drift off and the player is removed, like a lost signal.
4. **Tapes:** sample tracks with a simulated player (placeholder content, no real audio).
5. **Apps, About:** why playlists you tune into beat ones an algorithm pushes at you.

Nothing is broadcast on air. Music plays only through Spotify's embed, and the hiss and hum while
tuning are generated in the browser.

## Adding a frequency

Append to `stations` in `js/data.js`:

```js
{ f: 95.5, n: 'Playlist name', code: 'Unlicensed Frequency 003', spotify: '<playlist id>', tone: 130.8 }
```

The playlist ID is the part after `/playlist/` in the Spotify link. The dial dot, button, embed and
counts update automatically. Keep frequencies at least 1.2 MHz apart so their signals don't overlap.

## Layout

```
index.html        Page markup (hero, cityscape, radio, tapes, apps, about, player)
css/styles.css    Design tokens (light/dark) and all component styles
js/main.js        Entry point: wires modules together, hero CTAs, GSAP entrance
js/data.js        Frequencies (Spotify playlist IDs), sample tapes, FM band limits
js/ui.js          $(), toast, theme toggle (stored as localStorage "uf-theme"), icons
js/cityscape.js   Seeded procedural SVG skyline with a sliced sun and pulsing radio masts
js/radio.js       FM tuner: dial, signal meter, frequency list, static canvas, Spotify embed; sweepTo/scan
js/audio.js       Web Audio synth: hiss vs. hum, cross-faded by signal
js/library.js     Tape archive: genre chips, tape list, sticky player (simulated playback)
```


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
| `dist` | distance to the nearest frequency in MHz |
| `strength` | `max(0, 1 − dist / 0.6)`, which drives the 5-bar meter, the static and the audio mix |
| `locked` | `dist ≤ 0.15`: shows the playlist, loads the Spotify embed, sparkles and a waveform |

`sweepTo(freq, ms)` animates the needle with ease-out cubic. Frequency buttons use 700 ms and the hero
buttons use 1100 ms.

**Static canvas.** 160×20 pixels of random noise per frame, scaled up with `image-rendering: pixelated`.
Noise fades as `strength` rises. When locked, coral pixels and an amplitude-modulated sine appear.

**Tuning sound.** Created on the first click of "Tuning sound on", because browsers require a user gesture.
White noise goes through a 2.4 kHz band-pass for the hiss. A sawtooth plus a triangle a fifth above
(`tone × 1.5`) go through a 700 Hz low-pass with a 2 Hz LFO for the hum. The two gains are
`0.09·(1−s)+0.01` and `0.07·s`.

**Tapes / player.** Nothing is actually streamed. "Playing" starts a `setInterval` that adds to
`elapsed` once a second and moves on to the next tape when it reaches the tape's duration.

**Accessibility.** `prefers-reduced-motion` turns off the mast animation, the GSAP entrance, the
needle sweeps and the continuous static loop (static then redraws only when you tune).
