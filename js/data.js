// Static content for Unlicensed Frequencies.
// Swap these for an API response to make the page data-driven.

/** Archived tapes. t=title, a=artist/crew, g=genre, f=format, bpm, d=duration (seconds),
 *  via=the station that first aired it (must match a station name below). */
export const tracks = [
  { t: 'Solar Halftone (24-bit Master)', a: 'Klara Vex & The Modular Ensemble', g: 'Electronica', f: '24-bit / 192 kHz FLAC', bpm: 96, d: 225, via: 'Kreuzberg Sub-Bass Vault' },
  { t: 'Violet Dot-Matrix Dub', a: 'Sub-Surface Tape Unit', g: 'Dub', f: '24-bit / 96 kHz ALAC', bpm: 114, d: 258, via: 'Lagos Rooftop Signal' },
  { t: 'Midnight on the Soundwave Bridge', a: 'Hiroshi Tanaka Trio', g: 'Jazz', f: '16-bit / 44.1 kHz FLAC', bpm: 88, d: 212, via: 'Shibuya Late Night Tape' },
  { t: 'Magnetic Skyline (Live at Studio B)', a: 'Opaline Frequency', g: 'House', f: '24-bit / 192 kHz FLAC', bpm: 122, d: 274, via: 'Hackney Pirate Frequency' },
  { t: 'Warehouse Ghosts', a: 'Kreuz Collective', g: 'Techno', f: '24-bit / 96 kHz FLAC', bpm: 132, d: 301, via: 'Detroit Basement Relay' },
  { t: 'Rain on Platform Nine', a: 'Mio Aoki Quartet', g: 'Jazz', f: '24-bit / 96 kHz FLAC', bpm: 74, d: 246, via: 'Shibuya Late Night Tape' },
  { t: 'Signal Over Peckham', a: 'Deptford Night School', g: 'House', f: '24-bit / 48 kHz FLAC', bpm: 124, d: 289, via: 'Hackney Pirate Frequency' }
];

/** Unlicensed frequencies (stations). f=FM frequency, n=name, c=city, h=host, l=listeners, tone=drone pitch (Hz). */
export const stations = [
  { f: 88.4, n: 'Hackney Pirate Frequency', c: 'London', h: 'Opaline Collective', l: 3410, tone: 110 },
  { f: 91.3, n: 'Shibuya Late Night Tape', c: 'Tokyo', h: 'Hiroshi Tanaka', l: 4820, tone: 146.8 },
  { f: 95.8, n: 'Lagos Rooftop Signal', c: 'Lagos', h: 'Ade “Rooftop” Bello', l: 2960, tone: 130.8 },
  { f: 99.2, n: 'Kreuzberg Sub-Bass Vault', c: 'Berlin', h: 'Klara Vex', l: 6190, tone: 55 },
  { f: 104.7, n: 'Detroit Basement Relay', c: 'Detroit', h: 'Motor Ward Soundsystem', l: 2275, tone: 98 }
];

/** FM band limits used by the dial. */
export const FM_MIN = 87.5;
export const FM_MAX = 108;
