# Spec: Shareable frequency links

Status: built, waiting for GitHub Pages to be switched on
Branch: `claude/focused-cray-cknzkg`

## Problem

Every frequency on the dial is a playlist, but there is no way to point someone at one. A shared
link always opens the page at the top with the needle parked, so the visitor has to find the
frequency themselves. Playlist descriptions on Spotify can't link back to "their" spot on the dial.

## Goal

A URL like `https://<host>/#002` opens the page already tuned to Frequency 002, with its player
loaded and ready to play. The address bar always holds a shareable link to whatever is locked, and a
Share button sends it.

## Behaviour

### URL format

- A frequency is addressed by the hash `#NNN`: exactly three digits, matching the number in the
  station's `code` (`'Frequency 002'` → `#002`).
- Only `/^#\d{3}$/` counts as a frequency. Every other hash (`#radio`, `#apps`, `#about`, empty)
  is not ours: never read it as a frequency, never overwrite it, never clear it.
- Keep URL parsing and building in one place (for example `frequencyFromUrl(location, stations)` and
  `urlForFrequency(station)` in a new module or in `data.js`), so moving to path URLs (`/002/`)
  later only changes those two functions.

### Arriving on a link

Applies on page load and on `hashchange` (a hash pasted into the address bar or an in-page link).

1. Parse the hash. If it isn't a three-digit frequency, or no station has that number, do nothing:
   the page loads exactly as it does today, with no error and no toast.
2. Scroll the radio section into view.
3. Sweep the needle from the left end of the dial to the station with `sweepTo(station.f, 1100)`,
   the same duration as the hero buttons. With `prefers-reduced-motion`, jump straight there (the
   existing `sweepTo` reduced-motion path).
4. When it locks, everything that already happens on lock happens: readout, meter, now-playing
   text, and the player. Browsers block autoplay, so the player is loaded and ready, not playing.
5. An "on air soon" frequency (no `spotify` or `soundcloud`) is tuned the same way and shows its
   "On air soon" state with no player.

### The URL follows the dial

- When the locked station **changes** to a station, set the hash to that station's `#NNN` with
  `history.replaceState`, so it adds no back-button entries. `tune()` runs every frame of a sweep, so
  hook this where `showPlaylist()` already detects a change, not into every `tune()` call.
- When the dial drifts off (nothing locked), clear the hash with `replaceState` **only if** the
  current hash is a frequency. A `#apps` hash stays as it is.
- Updating the hash must not fire our own `hashchange` handling (`replaceState` doesn't fire
  `hashchange`, but the implementation must not depend on assigning `location.hash`).
- The hero buttons ("Tune in", "Catch a random signal") and station buttons need no special
  handling: they lock a frequency, so the hash follows.

### Share button

- A "Share frequency" button sits next to the player controls, visible **only while a frequency is
  locked**, including on-air-soon frequencies and SoundCloud frequencies, which have no
  Open-in button (`linkOut: false`). It must not be tied to `#openLink`'s visibility.
- On click:
  - If `navigator.share` exists, call it with:
    - `title`: `Unlicensed Frequencies`
    - `text`: `<code> · <name>` plus ` — <tag>` when the station has a tag, for example
      `Frequency 002 · Rokas Unlicensed Frequencies — The main signal`
    - `url`: the full page URL with the station's `#NNN`
    - If the user cancels the share sheet (`AbortError`), do nothing.
  - Otherwise, copy the URL with `navigator.clipboard.writeText` and show the existing toast:
    "Link copied". If copying fails, show the URL in the toast instead.
- Add the button's ID to the page contract table in the README.

## Hosting

The site is served from GitHub Pages: repo Settings → Pages → "Deploy from a branch", branch
`claude/busy-volta-alcz3w` (the repo's default branch, where pull requests merge; `main` was
brought level with it after PR #18 but isn't updated by merges, so it can fall behind again), folder `/` (root). No workflow file. **This is a one-off manual step for the repo owner**;
it can't be done from an agent session. After the first deploy, check that
`https://<user>.github.io/unlicensed-frequencies/#002` locks 002 and the Spotify player loads.

## Tests (`tests/check.js`)

Add these checks, run on every viewport the script already covers:

1. **Deep link locks:** loading the page with `#002` ends with 002 locked (readout and now-playing
   text show it, its station button has `aria-current="true"`).
2. **Hash follows tuning:** pressing a station button sets `location.hash` to that station's
   `#NNN`. Tuning off a station clears it.
3. **Bad hash is harmless:** loading with `#banana` and with `#009` gives no JavaScript errors and
   leaves the dial in its default state. Loading with `#apps` leaves the hash as `#apps`.
4. **Share button visibility:** hidden with nothing locked, visible once a frequency locks, hidden
   again after drifting off.

The checks block other sites, so they don't cover the embedded players or the real share sheet.

## Out of scope

- **Per-frequency preview cards.** Link-preview crawlers ignore the hash, so every shared link shows
  the same generic card. Fixing that needs path URLs (`/002/`) with a small HTML page per frequency.
- **PWA / background play** (the "apps" promise).
- **Scaling the dial past 5 stations** (bands, paging, search).
- **Share links from the published artifact copy.** That copy lives on a different URL and blocks
  embeds; its links are not supported.

## Done when

- All four new checks and the existing ones pass with `npm run check`.
- The README documents the `#NNN` links, the Share button, and the new page-contract ID.
- On the deployed Pages site, a `#NNN` link opened on a phone and on a desktop tunes the right
  frequency, and the Share button works on both.
