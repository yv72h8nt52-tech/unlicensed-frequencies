import sys
import unittest
from pathlib import Path

from scrapy.http import HtmlResponse, Request

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from uf_research.spiders.release_metadata import ReleaseMetadataSpider  # noqa: E402

FIX = Path(__file__).parent / "fixtures"


def run(name):
    url = f"https://example.test/{name}"
    resp = HtmlResponse(url=url, body=(FIX / name).read_bytes(), encoding="utf-8",
                        request=Request(url))
    return list(ReleaseMetadataSpider(urls=url).parse(resp))


class ReleaseMetadataTests(unittest.TestCase):
    def test_album_yields_one_record_per_track(self):
        recs = run("album.html")
        self.assertEqual([r["track"] for r in recs], ["First", "Second"])
        first = recs[0]
        self.assertEqual(first["artist"], "Test Artist")
        self.assertEqual(first["release"], "Test Release")
        self.assertEqual(first["label"], "Test Label")
        self.assertEqual(first["track_number"], 1)
        self.assertEqual(first["duration"], "3:41")
        self.assertEqual(recs[1]["duration"], "7:05")
        self.assertEqual(first["track_url"], "https://t.example/track/first")

    def test_records_are_never_marked_verified_or_heard(self):
        for r in run("album.html"):
            self.assertEqual(r["verification_status"], "NOT VERIFIED")
            self.assertEqual(r["listening_status"], "RESEARCH-ONLY")
            self.assertEqual(r["owner_decision"], "PENDING")

    def test_single_track_in_graph(self):
        [r] = run("track_graph.html")
        self.assertEqual((r["artist"], r["track"], r["release"], r["label"], r["release_date"]),
                         ("Solo", "Lone Track", "Single", "Small Label", "1991"))
        self.assertEqual(r["duration"], "4:02")

    def test_page_without_metadata_is_flagged(self):
        [r] = run("none.html")
        self.assertEqual(r["release"], "Some Release, by Someone")
        self.assertIsNone(r["track"])
        self.assertIn("No structured metadata", r["notes"])

    def test_requires_urls(self):
        with self.assertRaises(ValueError):
            ReleaseMetadataSpider()


if __name__ == "__main__":
    unittest.main()
