"""Check all Full-HD dungeon studies and variant files used by the HD lab."""
from pathlib import Path
import unittest

from PIL import Image


STUDIES = Path(__file__).resolve().parents[1] / "public/art/studies"
ASSETS = {
    "main": "dungeon-fullhd.webp",
    "sector 2": "dungeon-s2-fullhd.webp",
    "sector 3": "dungeon-s3-fullhd.webp",
    "sector 4": "dungeon-s4-fullhd.webp",
    "spiral study": "dungeon-spiral-fullhd.webp",
}


class DungeonFullHDVariantsTest(unittest.TestCase):
    def test_every_variant_is_a_full_hd_webp(self) -> None:
        for label, filename in ASSETS.items():
            with self.subTest(variant=label):
                path = STUDIES / filename
                self.assertTrue(path.is_file(), f"Missing {filename}")
                with Image.open(path) as image:
                    self.assertEqual("WEBP", image.format)
                    self.assertEqual((1920, 1080), image.size)
                    self.assertEqual("RGB", image.mode)
                self.assertLess(path.stat().st_size, 2_000_000)


if __name__ == "__main__":
    unittest.main()
