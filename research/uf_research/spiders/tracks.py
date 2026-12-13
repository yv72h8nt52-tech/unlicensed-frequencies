"""Collect track metadata from Spotify and SoundCloud for Unlicensed Frequencies research.

Uses the official Web APIs (client-credentials login), not page scraping. Give it
playlist, album or track URLs; it yields one record per track. Records are research
leads only: metadata is NOT VERIFIED and nothing here has been listened to.

Credentials come from environment variables:
    SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET          (developer.spotify.com/dashboard)
    SOUNDCLOUD_CLIENT_ID, SOUNDCLOUD_CLIENT_SECRET    (soundcloud.com/you/apps)

    scrapy crawl tracks -a url_file=urls.txt -O output/leads.jsonl
"""

import base64
import os
import re
from datetime import date
from pathlib import Path
from urllib.parse import urlencode

import scrapy

SPOTIFY_TOKEN_URL = "https://accounts.spotify.com/api/token"
SPOTIFY_API = "https://api.spotify.com/v1"
SOUNDCLOUD_TOKEN_URL = "https://secure.soundcloud.com/oauth/token"
SOUNDCLOUD_API = "https://api.soundcloud.com"

SPOTIFY_RE = re.compile(
    r"(?:open\.spotify\.com/(?:intl-[\w-]+/)?|spotify:)(playlist|album|track)[/:]([A-Za-z0-9]{22})"
)
SOUNDCLOUD_RE = re.compile(r"^https?://(?:www\.|m\.)?soundcloud\.com/[^/?#]+")


def classify(url):
    """-> ('spotify', kind, id) | ('soundcloud', None, url) | None"""
    m = SPOTIFY_RE.search(url)
    if m:
        return ("spotify", m.group(1), m.group(2))
    if SOUNDCLOUD_RE.match(url):
        return ("soundcloud", None, url.split("?")[0])
    return None


def _ms(ms):
    if not ms:
        return None
    s = round(ms / 1000)
    return f"{s // 60}:{s % 60:02d}"


def _basic(client_id, secret):
    return "Basic " + base64.b64encode(f"{client_id}:{secret}".encode()).decode()


def base_record(platform, source_url):
    return {
        "date_discovered": date.today().isoformat(),
        "platform": platform,
        "source_url": source_url,
        "playlist": None,
        "position": None,
        "artist": None,
        "uploader": None,
        "track": None,
        "duration": None,
        "track_url": None,
        "platform_id": None,
        "isrc": None,
        "release": None,
        "release_type": None,
        "label": None,
        "release_date": None,
        "date_note": None,
        "verification_status": "NOT VERIFIED",
        "listening_status": "RESEARCH-ONLY",
        "owner_decision": "PENDING",
        "discovery_rationale": None,
        "notes": None,
    }


def spotify_record(t, source_url, album=None):
    album = album or t.get("album") or {}
    rec = base_record("spotify", source_url)
    rec.update(
        artist=", ".join(a.get("name", "") for a in t.get("artists", [])) or None,
        track=t.get("name"),
        duration=_ms(t.get("duration_ms")),
        track_url=(t.get("external_urls") or {}).get("spotify"),
        platform_id=t.get("id"),
        isrc=(t.get("external_ids") or {}).get("isrc"),
        release=album.get("name"),
        release_type=album.get("album_type"),
        label=album.get("label"),
        release_date=album.get("release_date"),
        date_note="Spotify release date: may be a reissue, remaster or compilation date.",
    )
    if t.get("is_local"):
        rec["notes"] = "Local file in the playlist; not on Spotify's catalogue."
    return rec


def soundcloud_record(t, source_url):
    pm = t.get("publisher_metadata") or {}
    user = t.get("user") or {}
    rec = base_record("soundcloud", source_url)
    notes = []
    artist = pm.get("artist")
    if not artist:
        artist = user.get("username")
        notes.append("Artist is the uploader's name; it may be a label, channel or re-upload.")
    if t.get("release_date"):
        rel, note = t["release_date"][:10], "Release date set by the uploader."
    elif t.get("release_year"):
        parts = [t["release_year"], t.get("release_month"), t.get("release_day")]
        rel = "-".join(f"{p:02d}" if i else str(p) for i, p in enumerate(parts) if p)
        note = "Release date set by the uploader."
    else:
        rel = (t.get("created_at") or "")[:10] or None
        note = "Upload date only: not the release date."
    rec.update(
        artist=artist,
        uploader=user.get("username"),
        track=t.get("title"),
        duration=_ms(t.get("duration") or t.get("full_duration")),
        track_url=t.get("permalink_url"),
        platform_id=t.get("urn") or t.get("id"),
        isrc=t.get("isrc") or pm.get("isrc"),
        release=pm.get("album_title"),
        label=t.get("label_name") or None,
        release_date=rel,
        date_note=note,
        notes=" ".join(notes) or None,
    )
    return rec


class TracksSpider(scrapy.Spider):
    name = "tracks"
    # Official APIs, not crawled pages: no robots.txt, no page cache (tokens expire).
    custom_settings = {"ROBOTSTXT_OBEY": False, "HTTPCACHE_ENABLED": False, "DOWNLOAD_DELAY": 1}

    def __init__(self, urls=None, url_file=None, *args, **kwargs):
        super().__init__(*args, **kwargs)
        raw = [u.strip() for u in (urls or "").split(",") if u.strip()]
        if url_file:
            raw += [ln.strip() for ln in Path(url_file).read_text().splitlines()
                    if ln.strip() and not ln.strip().startswith("#")]
        if not raw:
            raise ValueError("Give Spotify/SoundCloud URLs with -a urls=... or -a url_file=...")
        self.targets = []
        for u in raw:
            c = classify(u)
            if not c:
                raise ValueError(f"Not a Spotify playlist/album/track or SoundCloud URL: {u}")
            self.targets.append((*c, u))

    def _creds(self, prefix):
        cid, secret = os.environ.get(f"{prefix}_CLIENT_ID"), os.environ.get(f"{prefix}_CLIENT_SECRET")
        if not (cid and secret):
            self.logger.error("Set %s_CLIENT_ID and %s_CLIENT_SECRET; skipping those URLs.", prefix, prefix)
            return None
        return _basic(cid, secret)

    async def start(self):
        sp = [t for t in self.targets if t[0] == "spotify"]
        sc = [t for t in self.targets if t[0] == "soundcloud"]
        if sp and (auth := self._creds("SPOTIFY")):
            yield scrapy.FormRequest(SPOTIFY_TOKEN_URL, formdata={"grant_type": "client_credentials"},
                                     headers={"Authorization": auth}, dont_filter=True,
                                     callback=self.spotify_token, cb_kwargs={"targets": sp},
                                     errback=self.api_error)
        if sc and (auth := self._creds("SOUNDCLOUD")):
            yield scrapy.FormRequest(SOUNDCLOUD_TOKEN_URL, formdata={"grant_type": "client_credentials"},
                                     headers={"Authorization": auth, "Accept": "application/json; charset=utf-8"},
                                     dont_filter=True, callback=self.soundcloud_token,
                                     cb_kwargs={"targets": sc}, errback=self.api_error)

    def api_error(self, failure):
        resp = getattr(failure.value, "response", None)
        if resp is not None:
            self.logger.error("%s -> HTTP %s: %s", resp.url, resp.status, resp.text[:300])
        else:
            self.logger.error("Request failed: %r", failure.value)

    def _get(self, url, headers, callback, **cb_kwargs):
        return scrapy.Request(url, headers=headers, callback=callback, errback=self.api_error,
                              cb_kwargs={"headers": headers, **cb_kwargs})

    # ---- Spotify ----------------------------------------------------------

    def spotify_token(self, response, targets):
        h = {"Authorization": f"Bearer {response.json()['access_token']}"}
        for _, kind, id_, src in targets:
            yield self._get(f"{SPOTIFY_API}/{kind}s/{id_}", h, getattr(self, f"spotify_{kind}"), source_url=src)

    def spotify_track(self, response, headers, source_url):
        yield spotify_record(response.json(), source_url)

    def spotify_album(self, response, headers, source_url):
        album = response.json()
        page = album.pop("tracks", {}) or {}
        yield from self._spotify_album_page(page, headers, source_url, album)

    def spotify_album_page(self, response, headers, source_url, album):
        yield from self._spotify_album_page(response.json(), headers, source_url, album)

    def _spotify_album_page(self, page, headers, source_url, album):
        for t in page.get("items", []):
            rec = spotify_record(t, source_url, album)
            rec["position"] = t.get("track_number")
            yield rec
        if page.get("next"):
            yield self._get(page["next"], headers, self.spotify_album_page, source_url=source_url, album=album)

    def spotify_playlist(self, response, headers, source_url):
        p = response.json()
        # The paging object is "tracks" in the older API and "items" in the newer one.
        page = p.get("items") if isinstance(p.get("items"), dict) else p.get("tracks") or {}
        yield from self._spotify_playlist_page(page, headers, source_url, p.get("name"))

    def spotify_playlist_page(self, response, headers, source_url, playlist):
        yield from self._spotify_playlist_page(response.json(), headers, source_url, playlist)

    def _spotify_playlist_page(self, page, headers, source_url, playlist):
        for pos, entry in enumerate(page.get("items", []), page.get("offset", 0) + 1):
            t = entry.get("item") or entry.get("track")
            if not t or t.get("type", "track") != "track":
                continue  # removed tracks, podcast episodes
            rec = spotify_record(t, source_url)
            rec.update(playlist=playlist, position=pos)
            yield rec
        if page.get("next"):
            yield self._get(page["next"], headers, self.spotify_playlist_page,
                            source_url=source_url, playlist=playlist)

    # ---- SoundCloud -------------------------------------------------------

    def soundcloud_token(self, response, targets):
        h = {"Authorization": f"OAuth {response.json()['access_token']}",
             "Accept": "application/json; charset=utf-8"}
        for _, _, url, src in targets:
            yield self._get(f"{SOUNDCLOUD_API}/resolve?{urlencode({'url': url})}", h,
                            self.soundcloud_resolved, source_url=src)

    def soundcloud_resolved(self, response, headers, source_url):
        d = response.json()
        kind = d.get("kind")
        if kind == "track":
            yield soundcloud_record(d, source_url)
        elif kind == "playlist":
            for pos, t in enumerate(d.get("tracks") or [], 1):
                if t.get("title"):
                    rec = soundcloud_record(t, source_url)
                    rec.update(playlist=d.get("title"), position=pos)
                    yield rec
                else:  # stub with only an id: fetch the full track
                    yield self._get(f"{SOUNDCLOUD_API}/tracks/{t.get('urn') or t['id']}", headers,
                                    self.soundcloud_track, source_url=source_url,
                                    playlist=d.get("title"), position=pos)
        else:
            self.logger.warning("%s is a SoundCloud %s, not a track or set; skipped.", source_url, kind)

    def soundcloud_track(self, response, headers, source_url, playlist, position):
        rec = soundcloud_record(response.json(), source_url)
        rec.update(playlist=playlist, position=position)
        yield rec
