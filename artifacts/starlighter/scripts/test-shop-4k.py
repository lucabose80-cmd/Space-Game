"""Verify the 4K shop study is a bounded-size, exact-resolution WebP."""
from pathlib import Path
import unittest

from PIL import Image


ASSET = Path(__file__).resolve().parents[1] / "public/art/studies/shop-4k.webp"


class Shop4KStudyTest(unittest.TestCase):
    def test_full_resolution_asset_is_available(self) -> None:
        self.assertTrue(ASSET.is_file())
        with Image.open(ASSET) as image:
            self.assertEqual("WEBP", image.format)
            self.assertEqual((3840, 2160), image.size)
            self.assertEqual("RGB", image.mode)
        self.assertLess(ASSET.stat().st_size, 2_000_000)


if __name__ == "__main__":
    unittest.main()
