"""Offline contract tests for the local dashboard."""
import json
import unittest
from unittest.mock import patch

import web


class DashboardTests(unittest.TestCase):
    def test_polygon_hole_and_coordinates(self):
        outline = [[0, 0], [10, 0], [10, 5], [0, 5], [0, 0]]
        hole = [[1, 1], [2, 1], [2, 2], [1, 2], [1, 1]]
        area = {"type": "MultiPolygon", "coordinates": [[outline, hole]]}
        self.assertTrue(web._covers(area, 8, 3))
        self.assertFalse(web._covers(area, 3, 8))
        self.assertFalse(web._covers(area, 1.5, 1.5))

    @patch("web._bulletins")
    def test_inmet_distinguishes_missing_incomplete_and_empty(self, bulletins):
        bulletins.return_value = None
        self.assertIsNone(web.alerts(-23, -46))
        bulletins.return_value = [{}]
        self.assertTrue(web.alerts(-23, -46)["partial"])
        bulletins.return_value = []
        self.assertEqual(web.alerts(-23, -46), {"items": [], "partial": False})

    @patch("web.requests.get")
    def test_region_uses_one_batch(self, get):
        get.return_value.json.return_value = [{}] * 9
        self.assertEqual(len(web.region(-23, -46)), 9)
        get.assert_called_once()
        params = get.call_args.kwargs["params"]
        self.assertEqual(len(params["latitude"].split(",")), 9)
        self.assertEqual(params["longitude"].split(",")[4], "-46.0000")

    def test_shell_assets(self):
        for name, _ in web.STATIC.values():
            self.assertTrue((web.BASE_DIR / name).is_file(), name)
        manifest = json.loads((web.BASE_DIR / "manifest.webmanifest").read_text(encoding="utf-8"))
        for icon in manifest["icons"]:
            self.assertIn("/" + icon["src"].removeprefix("./"), web.STATIC)
        self.assertNotIn("/data/history.csv", web.STATIC)
