# Playlist research spider

Collects track metadata from release pages (Bandcamp, label sites, anything that embeds
schema.org `MusicAlbum` / `MusicRecording` JSON-LD) as leads for Unlicensed Frequencies
playlists. One JSON line per track.

```sh
pip install -r ../requirements.txt
cd research
cp urls.example.txt urls.txt          # add release URLs, one per line
scrapy crawl release_metadata -a url_file=urls.txt -O output/leads.jsonl
# or: scrapy crawl release_metadata -a urls=URL1,URL2 -O output/leads.csv
```

Each record carries `artist`, `track`, `track_number`, `duration`, `track_url`, `release`,
`label`, `release_date`, `source_url`, `date_discovered`, and three status fields that are
always set the same way:

- `verification_status: NOT VERIFIED`: scraped metadata, still to be checked against
  official artist/label sources (dates are often reissue dates, not originals).
- `listening_status: RESEARCH-ONLY`: nothing has been heard.
- `owner_decision: PENDING`.

`discovery_rationale` and `notes` are left for you to fill in.

It is polite by design: it obeys robots.txt, sends one request at a time per site with a
3-second delay, and caches pages in `httpcache/`. It only visits the URLs you give it and
does not follow links. Pages it can't parse are still output, flagged in `notes`.

Tests (offline): `python -m unittest discover -s tests`
