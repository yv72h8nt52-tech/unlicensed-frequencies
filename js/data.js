// Static content for Unlicensed Frequencies.
// Swap these for an API response to make the page data-driven.

/** Frequencies on the dial. Each live one is an Unlicensed Frequencies playlist on Spotify.
 *  f=position on the dial (internal only, never shown), n=playlist name, code=series label, spotify=playlist ID (null = on air soon),
 *  tone=pitch (Hz) of the synthesised hum heard while tuning in. */
export const stations = [
  { f: 89.3, n: 'Vivre Sur Malavita', code: 'Frequency 001', spotify: '425jVCLtpHSfen0hCyoqyG', tone: 110 },
  { f: 93.7, n: 'Rokas Unlicensed Frequencies', code: 'Frequency 002', spotify: '6i3ubTjXgCC6wANxg1hu03', tone: 146.8 },
  { f: 98.1, n: 'On air soon', code: 'Frequency 003', spotify: null, tone: 130.8 },
  { f: 102.5, n: 'On air soon', code: 'Frequency 004', spotify: null, tone: 55 },
  { f: 106.9, n: 'On air soon', code: 'Frequency 005', spotify: null, tone: 98 }
];

/** Only frequencies with a playlist are live. */
export const isLive = (s) => Boolean(s.spotify);

/** Show Spotify's embedded player under the dial when a frequency locks.
 *  Set to false where iframes are blocked; the Open in Spotify button still appears. */
export const EMBED_PLAYER = true;

export const spotifyUrl = (id) => `https://open.spotify.com/playlist/${id}`;
export const spotifyEmbed = (id) => `https://open.spotify.com/embed/playlist/${id}?theme=0`;

/** Dial range (internal positioning only; not shown on the page). */
export const FM_MIN = 87.5;
export const FM_MAX = 108;
