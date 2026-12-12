// Static content for Unlicensed Frequencies.
// Swap these for an API response to make the page data-driven.

/** Frequencies on the dial. Each live one is an Unlicensed Frequencies playlist on Spotify.
 *  f=position on the dial (internal only, never shown), n=playlist name, code=series label,
 *  spotify=Spotify playlist ID, or soundcloud=full SoundCloud URL (neither = on air soon),
 *  tag=short tagline shown in the readout and the frequency list (optional),
 *  tone=pitch (Hz) of the synthesised hum heard while tuning in. */
export const stations = [
  { f: 89.3, n: 'Vivre Sur Malavita', code: 'Frequency 001', tag: 'French rap, after dark', spotify: '425jVCLtpHSfen0hCyoqyG', tone: 110 },
  { f: 93.7, n: 'Rokas Unlicensed Frequencies', code: 'Frequency 002', tag: 'The main signal', spotify: '6i3ubTjXgCC6wANxg1hu03', tone: 146.8 },
  { f: 98.1, n: 'Soundclouditious', code: 'Frequency 003', tag: 'Off the record, SoundCloud cuts', soundcloud: 'https://soundcloud.com/rokaspokas1/sets/unlicensd-frequencies', tone: 130.8 },
  { f: 102.5, n: 'On air soon', code: 'Frequency 004', spotify: null, tone: 55 },
  { f: 106.9, n: 'On air soon', code: 'Frequency 005', tag: 'Signal detected. Not yet decoded.', spotify: null, tone: 98 }
];

/** A frequency is live when it has a Spotify playlist or a SoundCloud page. */
export const isLive = (s) => Boolean(s.spotify || s.soundcloud);

/** Show the embedded Spotify/SoundCloud player under the dial when a frequency locks.
 *  Set to false where iframes are blocked; the Open in Spotify/SoundCloud button still appears. */
export const EMBED_PLAYER = true;

export const spotifyUrl = (id) => `https://open.spotify.com/playlist/${id}`;
export const spotifyEmbed = (id) => `https://open.spotify.com/embed/playlist/${id}?theme=0`;
export const spotifyUri = (id) => `spotify:playlist:${id}`;
/** Spotify's iFrame API: the only way to start its player from the page (its embed URL has no autoplay). */
export const SPOTIFY_IFRAME_API = 'https://open.spotify.com/embed/iframe-api/v1';
export const soundcloudEmbed = (url, play = false) =>
  `https://w.soundcloud.com/player/?url=${encodeURIComponent(url)}&color=%23ff4d4d&visual=false&show_comments=false&auto_play=${play}`;

/** Where a live frequency plays: link to open, embed URL, button label, embed height,
 *  and whether to show the link-out button next to the embedded player.
 *  play: start playing as soon as it loads (only after a tap; browsers block it otherwise). */
export function sourceOf(s, play = false) {
  if (s.spotify) return { name: 'Spotify', href: spotifyUrl(s.spotify), embed: spotifyEmbed(s.spotify), height: 352, label: 'Open in Spotify ↗', linkOut: true };
  if (s.soundcloud) return { name: 'SoundCloud', href: s.soundcloud, embed: soundcloudEmbed(s.soundcloud, play), height: 450, label: 'Open on SoundCloud ↗', linkOut: false };
  return null;
}

/** Shareable links: a frequency is addressed by the hash #NNN, the number in its code ('Frequency 002' -> #002).
 *  Any other hash (#radio, #apps, ...) is not a frequency. Change only these helpers to move to path URLs. */
const numberOf = (s) => s.code.replace(/\D/g, '');

/** The hash that points at a station: '#002'. */
export const hashFor = (s) => `#${numberOf(s)}`;

/** The station a hash points at, or null. */
export function frequencyFromHash(hash, stations) {
  const m = /^#(\d{3})$/.exec(hash);
  return m ? stations.find((s) => numberOf(s) === m[1]) ?? null : null;
}

/** Dial range (internal positioning only; not shown on the page). */
export const FM_MIN = 87.5;
export const FM_MAX = 108;
