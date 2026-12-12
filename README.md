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
are no JavaScript errors. It also checks the shareable `#NNN` links and the Share button. It needs no web server. Requests to other sites are blocked, so it does not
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
   | 003 | Soundclouditious | SoundCloud: `soundcloud.com/rokaspokas1/sets/unlicensd-frequencies` |
   | 004 | On air soon | – |
   | 005 | On air soon | – |

   Static fades as you approach a frequency. When it locks, that playlist's player loads under the
   dial: Spotify's with an "Open in Spotify" link, SoundCloud's on its own with no link out.
   Spotify's player plays only 30-second previews unless it can see a Spotify login, which phone
   browsers block, so for Spotify frequencies "Open in Spotify" is the main (solid) button and a note
   under the player points there for full tracks. Drift off and the player is removed, like a lost
   signal.

   **Autoplay.** Browsers only let a player start right after a tap, click, key press or drag, so a
   frequency starts playing when it locks within 4 seconds of one (station buttons, the hero
   buttons, the dial). A `#NNN` link opened from elsewhere loads the player without starting it.
   SoundCloud starts through its `auto_play` setting. Spotify's player has no such setting, so after
   a tap it is built through Spotify's iFrame API (loaded once on page load) and told to play; if
   that script can't load, the plain player appears instead. iPhones often block autoplay inside
   players from other sites, so there the listener may still need to press play.
4. **Apps, About:** About uses the approved about-card copy (D-009) and the compact U·F mark.

Nothing is broadcast on air. Music plays only through the Spotify and SoundCloud embeds, and the hiss
and hum while tuning are generated in the browser.

## Sharing a frequency

Every frequency has its own link: the page address plus `#` and its number, for example
`https://<host>/#002` for Frequency 002. Opening one scrolls to the radio and sweeps the needle to that
frequency, with its player loaded and ready to play (browsers don't allow autoplay). An "on air soon"
frequency tunes in the same way, with no player.

- **The address bar follows the dial.** When a frequency locks, its `#NNN` replaces the hash (no
  back-button entries); drifting off clears it. Pasting a new `#NNN` tunes without a reload.
- **Only `#` plus three digits counts.** Section links like `#radio` and `#apps` are never read or
  cleared, and a link to a number that isn't on the dial (`#009`) is ignored.
- **Share frequency** appears while a frequency is locked. It opens the device's share sheet with
  `Frequency 002 · <name> — <tagline>` and the link, or, where there is no share sheet, copies the link.
- Every shared link shows the same preview card, because link previews ignore the hash. Giving each
  frequency its own card needs path links (`/002/`); `frequencyFromHash()` and `hashFor()` in
  `js/data.js` are the only code that would change. See `docs/specs/shareable-frequency-links.md`.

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
js/main.js        Entry point: wires modules together, station counts, hero CTAs, GSAP entrance
js/data.js        Frequencies (Spotify / SoundCloud sources), dial range, embed URLs, #NNN link helpers
js/ui.js          $(), toast, reduced-motion check
js/radio.js       Tuner: dial, signal meter, frequency list, static canvas, player embed; sweepTo/scan
js/audio.js       Web Audio synth: hiss vs. hum, cross-faded by signal
graphify-out/     Code graph of the repo (open graph.html); see Architecture below
```

## Architecture

Five ES modules, no build step and no framework. `main.js` is the only module the page loads; it
pulls in the rest:

```
index.html ── <script type="module"> ──> main.js
                                           ├── data.js    stations, FM_MIN, FM_MAX, isLive
                                           ├── ui.js      $, toast, prefersReducedMotion
                                           └── radio.js   initRadio
                                                 ├── data.js    isLive, sourceOf, EMBED_PLAYER
                                                 ├── ui.js      $, toast, prefersReducedMotion
                                                 └── audio.js   createRadioAudio
```

`data.js`, `ui.js` and `audio.js` import nothing, so data and helpers flow one way: into `radio.js`
and `main.js`, never back.

**Startup** (`main.js`, in order):
1. `renderCounts(stations)` fills the station counts in the hero and About section.
2. `initRadio(stations, FM_MIN, FM_MAX)` builds the tuner and returns `{ sweepTo, scan }`, which the
   hero's "Tune in" and "Catch a random signal" buttons use to drive the dial.

**Inside `radio.js`.** `buildDial()` writes the static dial markup once: number labels, station dots
and the station list. `initRadio()` holds the tuning state (`strength`, `locked`, `audio`, `embedded`)
in a closure shared by its inner functions: `tune()` (needle, readout, meter, now-playing text),
`showPlaylist()` (player or link), `sweepTo()`, `drawStatic()` and `scan()`. The audio graph is only
created when "Tuning sound on" is first pressed, and `createRadioAudio()` returns `null` where Web
Audio isn't available.

**The page contract: element IDs.** The modules find page elements by ID with `$('id')`, not through
imports, so these IDs are the interface between `index.html` and the code. Renaming one in the HTML
breaks the matching feature with no error.

| ID in `index.html` | Used by | For |
|---|---|---|
| `heroStations`, `stationCount`, `soonCount` | `main.js` `renderCounts()` | station counts in hero and About |
| `startBtn`, `scanBtn`, `radio` | `main.js` | hero buttons, scroll to the radio |
| `dialMarks`, `dial`, `stationList` | `radio.js` `buildDial()` | dial labels, station dots, station buttons |
| `tuner` | `radio.js` `initRadio()` | the hidden range input over the dial |
| `needle`, `freq`, `freqNum`, `signal`, `stationName`, `stationMeta` | `radio.js` `tune()` | needle, readout, meter, now-playing text |
| `embed`, `openLink` | `radio.js` `showPlaylist()` | player embed, Open in Spotify / SoundCloud link |
| `shareBtn` | `radio.js` `initRadio()`, shown by `showPlaylist()` | Share frequency button |
| `static` | `radio.js` `initRadio()`, drawn by `drawStatic()` | noise canvas |
| `soundBtn` | `radio.js` `initRadio()` | tuning sound toggle |
| `toast` | `ui.js` `toast()` | status messages |

**Code graph.** `graphify-out/graph.html` is an interactive map of the modules, the page sections and
the docs, built with [graphify](https://github.com/Graphify-Labs/graphify); `GRAPH_REPORT.md` lists the
most connected parts. graphify reads imports and calls, not `$('id')` strings, so
`graphify-out/scripts/add_dom_links.py` adds the links in the table above. After changing code, refresh
it with:

```
graphify update .
PY=$(head -1 "$(command -v graphify)" | sed 's/^#!//')
"$PY" graphify-out/scripts/add_dom_links.py .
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
