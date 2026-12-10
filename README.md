# Unlicensed Frequencies

Playlists on a radio dial. This is the landing page for **Unlicensed Frequencies**: every frequency on
the dial is a hand-curated Unlicensed Frequencies playlist on Spotify. Drag the needle until the
static breaks and the playlist opens in Spotify's embedded player.

It's a plain static site with no build step and no dependencies apart from GSAP (an optional entrance animation) from
a CDN. It started life as the "Tempo" claude.ai artifact and was rebuilt and renamed here.

## Run it

ES modules don't load over `file://`, so serve the folder:

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

## Check it

`tests/check.js` loads the page in headless Chromium on a desktop, two phones and a tablet, and checks
the counts and dial against `js/data.js`, that every station button tunes the dial, the mobile layout
(no sideways scrolling, tap targets of at least 44px, station list before the player) and that there
are no JavaScript errors. It needs no web server. Requests to other sites are blocked, so it does not
check that the Spotify or SoundCloud players load.

```sh
npm install && npx playwright install chromium   # once
npm run check                                    # exits 1 if any check fails
```

## The idea

The page is built around one interaction: **turning a dial and hunting for a signal.**

1. **Header:** the waveform glyph and wordmark.
2. **Hero:** the approved main banner (brand D-011), then "The signal they never licensed, live on
   your dial". *Tune in* sweeps to the first frequency; *Catch a random signal* scans to a random
   live one.
3. **Radio (the main feature):** a radio dial with five frequencies:

   | Frequency | Playlist | Source |
   |---|---|---|
   | 001 | Vivre Sur Malavita | Spotify `425jVCLtpHSfen0hCyoqyG` |
   | 002 | Rokas Unlicensed Frequencies | Spotify `6i3ubTjXgCC6wANxg1hu03` |
   | 003 | Soundclouditious | SoundCloud: `soundcloud.com/rokaspokas1/likes` |
   | 004 | On air soon | – |
   | 005 | On air soon | – |

   Static fades as you approach a frequency. When it locks, that playlist's player loads under the
   dial: Spotify's with an "Open in Spotify" link, SoundCloud's on its own with no link out. Drift off
   and the player is removed, like a lost signal.
4. **Apps, About:** About uses the approved about-card copy (D-009) and the compact U·F mark.

Nothing is broadcast on air. Music plays only through the Spotify and SoundCloud embeds, and the hiss
and hum while tuning are generated in the browser.

## Adding a frequency

Append to `stations` in `js/data.js`, or put a playlist ID on one of the "on air soon" entries:

```js
{ f: 102.5, n: 'Playlist name', code: 'Frequency 004', spotify: '<playlist id>', tone: 55 }
// or a SoundCloud page (likes, playlist, set):
{ f: 102.5, n: 'Mix name', code: 'Frequency 004', soundcloud: 'https://soundcloud.com/<user>/sets/<set>', tone: 55 }
```

The playlist ID is the part after `/playlist/` and before `?` in the Spotify link. Leave out both `spotify` and `soundcloud`
to show a frequency as "on air soon": hollow dial dot, dashed button, no player, skipped by random scan. The dial dot, button, embed and
counts update automatically. Keep frequencies at least 1.2 MHz apart so their signals don't overlap.

## Published artifact

A copy is published as a claude.ai artifact. Artifacts block embedded players from other sites, so
that copy sets `EMBED_PLAYER = false` in `js/data.js`, and locking a frequency shows an Open in
Spotify / Open on SoundCloud button instead. **Listening on the page itself only works where the site is
hosted normally** (for example GitHub Pages or any static host). There, Spotify frequencies show the
embedded player plus an Open in Spotify button, and SoundCloud frequencies play only on the page,
with no link out. The page file is published without its `<!DOCTYPE>`, `<html>`, `<head>` and `<body>`
wrapper, which the artifact service adds.

## Layout

```
index.html        Page markup (header, banner hero, radio, apps, about)
css/styles.css    Brand tokens (single dark theme) and all component styles
css/fonts.css     DejaVu Sans Mono (brand typeface), subset and embedded as data URIs
assets/brand/     Approved logos: wordmark, glyph, compact mark, banner, favicon, avatar
js/main.js        Entry point: wires modules together, hero CTAs, GSAP entrance
js/data.js        Frequencies (Spotify playlist IDs), dial range
js/ui.js          $(), toast, placeholder app buttons
js/radio.js       Tuner: dial, signal meter, frequency list, static canvas, Spotify embed; sweepTo/scan
js/audio.js       Web Audio synth: hiss vs. hum, cross-faded by signal
```


## How the pieces work

**Brand.** The look follows the Unlicensed Frequencies identity system (D-008, D-011), with tokens in
`css/styles.css`: Field `#0A0A0B`, Signal White `#ECE6D8`, Carrier `#FF5A36` (the only accent, used
sparingly), Noise `#77736B` and Grid `#26252A`, set in DejaVu Sans Mono. The site is dark only. The
logos in `assets/brand/` are the approved files, used as delivered: the wordmark and glyph in the
header and footer, the banner as the hero, the compact mark in About, and the glyph as the favicon.
Brand rules: no purple or magenta gradients, no second accent colour, no planet or space imagery,
and no wordmark over photographs. To regenerate or add assets, use `UF_asset_generator.py` from the
brand pack rather than editing the SVGs by hand.

**Radio tuner.** No FM numbers are shown: the readout and dial labels show only "Frequency 001", "002" and so on.
Internally each frequency has a position `f` between 87.5 and 108, and a hidden `<input type="range">` (step 0.1) covers the dial, so mouse, touch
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

**Accessibility.** `prefers-reduced-motion` turns off the GSAP entrance, the
needle sweeps and the continuous static loop (static then redraws only when you tune).
