"""Collect track metadata from release pages for Unlicensed Frequencies research.

Reads the schema.org JSON-LD that Bandcamp, many label sites and other music
pages embed, and yields one record per track. Records are research leads only:
scraped metadata is NOT VERIFIED and nothing here has been listened to.

    scrapy crawl release_metadata -a urls=https://x.bandcamp.com/album/y -O output/leads.jsonl
    scrapy crawl release_metadata -a url_file=urls.txt -O output/leads.jsonl
"""

import json
import re
from datetime import date
from pathlib import Path

import scrapy

ALBUM_TYPES = {"MusicAlbum", "MusicRelease", "MusicPlaylist"}
TRACK_TYPES = {"MusicRecording"}


def _types(node):
    t = node.get("@type", [])
    return set(t if isinstance(t, list) else [t])


def _name(value):
    if isinstance(value, dict):
        return value.get("name")
    if isinstance(value, list) and value:
        return _name(value[0])
    return value


def _iso_duration(value):
    """'P00H03M41S' / 'PT3M41S' -> '3:41'. Returns the input if it doesn't parse."""
    if not value:
        return None
    m = re.fullmatch(r"P(?:T)?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?", value)
    if not m:
        return value
    h, mi, s = (int(float(x or 0)) for x in m.groups())
    mi += h * 60
    return f"{mi}:{s:02d}"


def _flatten(data):
    """Yield every JSON-LD node, unpacking lists and @graph."""
    if isinstance(data, list):
        for d in data:
            yield from _flatten(d)
    elif isinstance(data, dict):
        if "@graph" in data:
            yield from _flatten(data["@graph"])
        else:
            yield data


class ReleaseMetadataSpider(scrapy.Spider):
    name = "release_metadata"

    def __init__(self, urls=None, url_file=None, *args, **kwargs):
        super().__init__(*args, **kwargs)
        start = [u.strip() for u in (urls or "").split(",") if u.strip()]
        if url_file:
            for line in Path(url_file).read_text().splitlines():
                line = line.strip()
                if line and not line.startswith("#"):
                    start.append(line)
        if not start:
            raise ValueError("Give release URLs with -a urls=... or -a url_file=...")
        self.start_urls = start

    def parse(self, response):
        nodes = []
        for raw in response.css('script[type="application/ld+json"]::text').getall():
            try:
                nodes.extend(_flatten(json.loads(raw)))
            except json.JSONDecodeError:
                self.logger.warning("Unparseable JSON-LD on %s", response.url)

        found = False
        for node in nodes:
            types = _types(node)
            if types & ALBUM_TYPES:
                found = True
                yield from self._album_records(node, response)
            elif types & TRACK_TYPES:
                found = True
                yield self._record(node, node.get("inAlbum") or {}, response)

        if not found:
            self.logger.warning("No music JSON-LD on %s; check it by hand", response.url)
            yield self._base(response) | {
                "release": response.css('meta[property="og:title"]::attr(content)').get(),
                "notes": "No structured metadata found; page title only.",
            }

    def _album_records(self, album, response):
        tracks = album.get("track") or []
        if isinstance(tracks, dict):  # ItemList
            tracks = tracks.get("itemListElement", [])
        for pos, entry in enumerate(tracks, 1):
            item = entry.get("item", entry) if isinstance(entry, dict) else {}
            rec = self._record(item, album, response)
            rec["track_number"] = entry.get("position") or item.get("position") or pos
            yield rec

    def _base(self, response):
        return {
            "date_discovered": date.today().isoformat(),
            "source_url": response.url,
            "artist": None,
            "track": None,
            "track_number": None,
            "duration": None,
            "track_url": None,
            "release": None,
            "label": None,
            "release_date": None,
            "verification_status": "NOT VERIFIED",
            "listening_status": "RESEARCH-ONLY",
            "owner_decision": "PENDING",
            "discovery_rationale": None,
            "notes": None,
        }

    def _record(self, track, album, response):
        rec = self._base(response)
        rec.update(
            artist=_name(track.get("byArtist")) or _name(album.get("byArtist")),
            track=track.get("name"),
            duration=_iso_duration(track.get("duration")),
            track_url=track.get("url") or track.get("@id"),
            release=album.get("name"),
            label=_name(album.get("recordLabel")) or _name(album.get("publisher")),
            release_date=album.get("datePublished") or track.get("datePublished"),
        )
        return rec
