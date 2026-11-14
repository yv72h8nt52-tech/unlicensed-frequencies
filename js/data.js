// Static content for Unlicensed Frequencies.
// Swap these for an API response to make the page data-driven.

/** Archived tapes. t=title, a=artist/crew, g=genre, f=format, bpm, d=duration (seconds). */
export const tracks = [
  { t: 'Solar Halftone (24-bit Master)', a: 'Klara Vex & The Modular Ensemble', g: 'Electronica', f: '24-bit / 192 kHz FLAC', bpm: 96, d: 225 },
  { t: 'Violet Dot-Matrix Dub', a: 'Sub-Surface Tape Unit', g: 'Dub', f: '24-bit / 96 kHz ALAC', bpm: 114, d: 258 },
  { t: 'Midnight on the Soundwave Bridge', a: 'Hiroshi Tanaka Trio', g: 'Jazz', f: '16-bit / 44.1 kHz FLAC', bpm: 88, d: 212 },
  { t: 'Magnetic Skyline (Live at Studio B)', a: 'Opaline Frequency', g: 'House', f: '24-bit / 192 kHz FLAC', bpm: 122, d: 274 },
  { t: 'Warehouse Ghosts', a: 'Kreuz Collective', g: 'Techno', f: '24-bit / 96 kHz FLAC', bpm: 132, d: 301 },
  { t: 'Rain on Platform Nine', a: 'Mio Aoki Quartet', g: 'Jazz', f: '24-bit / 96 kHz FLAC', bpm: 74, d: 246 },
  { t: 'Signal Over Peckham', a: 'Deptford Night School', g: 'House', f: '24-bit / 48 kHz FLAC', bpm: 124, d: 289 }
];

/** Frequencies on the dial. Each one is an Unlicensed Frequencies playlist on Spotify.
 *  f=FM position, n=playlist name, code=series label, spotify=playlist ID,
 *  tone=pitch (Hz) of the synthesised hum heard while tuning in. */
export const stations = [
  { f: 90.1, n: 'Vivre Sur Malavita', code: 'Unlicensed Frequency 001', spotify: '2VhHM6BMQ7Hhbnh5tTEzTF', tone: 110 },
  { f: 100.2, n: 'Vivre Sur Malavita', code: 'Unlicensed Frequency 002', spotify: '3tjSJG0DUkEdkia78Sl5fL', tone: 146.8 },
  { f: 106.6, n: 'No Natural Light', code: 'Unlicensed Frequencies', spotify: '2WsHvEMuZbISN9bPpHrY01', tone: 55 }
];

export const spotifyUrl = (id) => `https://open.spotify.com/playlist/${id}`;
export const spotifyEmbed = (id) => `https://open.spotify.com/embed/playlist/${id}?theme=0`;

/** FM band limits used by the dial. */
export const FM_MIN = 87.5;
export const FM_MAX = 108;
