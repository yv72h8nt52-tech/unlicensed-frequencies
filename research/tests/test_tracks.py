import asyncio
import json
import os
import sys
import unittest
from pathlib import Path
from unittest import mock

from scrapy import Request
from scrapy.http import TextResponse

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from uf_research.spiders.tracks import TracksSpider, classify  # noqa: E402

SP_PL = "https://open.spotify.com/playlist/425jVCLtpHSfen0hCyoqyG"
SC_SET = "https://soundcloud.com/someone/sets/a-set"


def resp(data, url="https://api.test/x"):
    return TextResponse(url=url, body=json.dumps(data).encode(), encoding="utf-8", request=Request(url))


def sp_track(name, id_, **extra):
    return {"type": "track", "id": id_, "name": name, "duration_ms": 221000,
            "artists": [{"name": "A1"}, {"name": "A2"}],
            "external_urls": {"spotify": f"https://open.spotify.com/track/{id_}"},
            "external_ids": {"isrc": "GBXXX8400001"},
            "album": {"name": "Rel", "album_type": "album", "release_date": "1984-03-14"}, **extra}


def split(out):
    return ([o for o in out if isinstance(o, dict)], [o for o in out if isinstance(o, Request)])


class ClassifyTests(unittest.TestCase):
    def test_urls(self):
        self.assertEqual(classify(SP_PL), ("spotify", "playlist", "425jVCLtpHSfen0hCyoqyG"))
        self.assertEqual(classify("https://open.spotify.com/intl-de/album/6i3ubTjXgCC6wANxg1hu03?si=x")[:2],
                         ("spotify", "album"))
        self.assertEqual(classify("spotify:track:6i3ubTjXgCC6wANxg1hu03")[1], "track")
        self.assertEqual(classify(SC_SET + "?si=abc"), ("soundcloud", None, SC_SET))
        self.assertIsNone(classify("https://x.bandcamp.com/album/y"))

    def test_rejects_other_sites(self):
        with self.assertRaises(ValueError):
            TracksSpider(urls="https://x.bandcamp.com/album/y")
        with self.assertRaises(ValueError):
            TracksSpider()


class SpotifyTests(unittest.TestCase):
    def setUp(self):
        self.s = TracksSpider(urls=SP_PL)

    def test_playlist_old_shape_with_paging(self):
        data = {"name": "Vivre", "tracks": {"offset": 0, "next": "https://api.spotify.com/v1/next",
                "items": [{"track": sp_track("One", "a" * 22)},
                          {"track": None},
                          {"track": {"type": "episode", "name": "pod"}}]}}
        recs, reqs = split(list(self.s.spotify_playlist(resp(data), headers={}, source_url=SP_PL)))
        self.assertEqual(len(recs), 1)
        r = recs[0]
        self.assertEqual((r["artist"], r["track"], r["duration"], r["isrc"], r["playlist"], r["position"]),
                         ("A1, A2", "One", "3:41", "GBXXX8400001", "Vivre", 1))
        self.assertEqual((r["verification_status"], r["listening_status"], r["owner_decision"]),
                         ("NOT VERIFIED", "RESEARCH-ONLY", "PENDING"))
        self.assertEqual(reqs[0].url, "https://api.spotify.com/v1/next")

    def test_playlist_new_shape(self):
        data = {"name": "P", "items": {"offset": 100, "next": None,
                "items": [{"item": sp_track("Two", "b" * 22)}]}}
        [r] = list(self.s.spotify_playlist(resp(data), headers={}, source_url=SP_PL))
        self.assertEqual((r["track"], r["position"]), ("Two", 101))

    def test_album_uses_album_label_and_date(self):
        data = {"name": "LP", "label": "Lbl", "album_type": "album", "release_date": "1983",
                "tracks": {"next": None, "items": [
                    {"type": "track", "id": "c" * 22, "name": "T", "track_number": 4, "duration_ms": 60000,
                     "artists": [{"name": "X"}]}]}}
        [r] = list(self.s.spotify_album(resp(data), headers={}, source_url=SP_PL))
        self.assertEqual((r["label"], r["release"], r["release_date"], r["position"], r["duration"]),
                         ("Lbl", "LP", "1983", 4, "1:00"))

    def test_token_requests_each_target(self):
        out = list(self.s.spotify_token(resp({"access_token": "tok"}), targets=self.s.targets))
        self.assertEqual(out[0].url, "https://api.spotify.com/v1/playlists/425jVCLtpHSfen0hCyoqyG")
        self.assertEqual(out[0].headers["Authorization"], b"Bearer tok")


class SoundCloudTests(unittest.TestCase):
    def setUp(self):
        self.s = TracksSpider(urls=SC_SET)

    def test_set_with_full_and_stub_tracks(self):
        data = {"kind": "playlist", "title": "Soundclouditious", "tracks": [
            {"id": 1, "title": "Full", "duration": 300000, "permalink_url": "https://soundcloud.com/u/full",
             "user": {"username": "some-label"}, "created_at": "2020/01/02 10:00:00 +0000",
             "publisher_metadata": {"artist": "Real Artist", "isrc": "DEXXX9100001"}},
            {"id": 2}]}
        recs, reqs = split(list(self.s.soundcloud_resolved(resp(data), headers={"Authorization": "OAuth t"},
                                                           source_url=SC_SET)))
        r = recs[0]
        self.assertEqual((r["artist"], r["uploader"], r["isrc"], r["position"], r["release_date"]),
                         ("Real Artist", "some-label", "DEXXX9100001", 1, "2020/01/02"))
        self.assertIn("Upload date only", r["date_note"])
        self.assertEqual(reqs[0].url, "https://api.soundcloud.com/tracks/2")

    def test_track_without_artist_metadata_flags_uploader(self):
        data = {"kind": "track", "title": "T", "user": {"username": "uploader"},
                "release_year": 1991, "release_month": 6, "label_name": "Lbl"}
        [r] = list(self.s.soundcloud_resolved(resp(data), headers={}, source_url=SC_SET))
        self.assertEqual((r["artist"], r["release_date"], r["label"]), ("uploader", "1991-06", "Lbl"))
        self.assertIn("uploader's name", r["notes"])

    def test_token_resolves_url(self):
        [req] = list(self.s.soundcloud_token(resp({"access_token": "tok"}), targets=self.s.targets))
        self.assertIn("api.soundcloud.com/resolve?url=https%3A%2F%2Fsoundcloud.com", req.url)
        self.assertEqual(req.headers["Authorization"], b"OAuth tok")


class StartTests(unittest.TestCase):
    def collect(self, spider):
        async def go():
            return [r async for r in spider.start()]
        return asyncio.run(go())

    def test_skips_platform_without_credentials(self):
        s = TracksSpider(urls=f"{SP_PL},{SC_SET}")
        with mock.patch.dict(os.environ, {"SPOTIFY_CLIENT_ID": "i", "SPOTIFY_CLIENT_SECRET": "s"}, clear=True):
            reqs = self.collect(s)
        self.assertEqual([r.url for r in reqs], ["https://accounts.spotify.com/api/token"])
        self.assertTrue(reqs[0].headers["Authorization"].startswith(b"Basic "))


if __name__ == "__main__":
    unittest.main()
