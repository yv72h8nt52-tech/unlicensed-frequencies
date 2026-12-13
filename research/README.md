# Playlist research spider

Pulls track metadata from **Spotify** and **SoundCloud** playlists, albums, sets and tracks
for Unlicensed Frequencies research, through each service's official API (no page scraping).
One record per track.

## Setup (once)

1. Spotify: create an app at developer.spotify.com/dashboard and copy its Client ID and secret.
2. SoundCloud: register an app at soundcloud.com/you/apps and copy its Client ID and secret.
3. Put them in your shell, not in any file in this repo:

```sh
export SPOTIFY_CLIENT_ID=...    SPOTIFY_CLIENT_SECRET=...
export SOUNDCLOUD_CLIENT_ID=... SOUNDCLOUD_CLIENT_SECRET=...
pip install -r ../requirements.txt
```

If one platform's keys are missing, its URLs are skipped and the other still runs.

## Run

```sh
cd research
cp urls.example.txt urls.txt          # edit: one URL per line
scrapy crawl tracks -a url_file=urls.txt -O output/leads.jsonl
# or: scrapy crawl tracks -a urls=URL1,URL2 -O output/leads.csv
```

Accepted: `open.spotify.com/{playlist,album,track}/…` (or `spotify:` URIs) and
`soundcloud.com/…` track or set links. `urls.example.txt` lists the current frequencies, so
their tracklists can be pulled for duplicate checks.

## Output

`platform`, `source_url`, `playlist`, `position`, `artist`, `uploader` (SoundCloud), `track`,
`duration`, `track_url`, `platform_id`, `isrc`, `release`, `release_type`, `label`,
`release_date`, `date_note`, `date_discovered`, plus:

- `verification_status: NOT VERIFIED`, `listening_status: RESEARCH-ONLY`,
  `owner_decision: PENDING`. These are always set this way.
- `discovery_rationale` and `notes` are for you; the spider adds a note when something
  needs checking.

Things to check before trusting a record:

- Spotify release dates are often reissue/remaster/compilation dates. Labels only come
  through for album URLs; playlist and track URLs don't include them.
- SoundCloud's "artist" falls back to the uploader's name, which may be a label or a
  re-upload (flagged in `notes`). Without a release date set by the uploader, the date is
  the upload date (flagged in `date_note`).
- Use `isrc` to spot the same recording across platforms and versions.

## Known limits

- Spotify restricts what new "development mode" apps can read; if a playlist returns
  403/404, the log shows Spotify's message. Spotify-owned editorial playlists are not
  available to new apps.
- SoundCloud profile URLs are skipped; give a track or set link.

Tests (offline, sample API responses): `python -m unittest discover -s tests`
