"""Check dimensions, format, colour mode and file size for special-room studies."""
from pathlib import Path
from PIL import Image
import unittest


ROOT = Path(__file__).resolve().parents[1]
STUDIES = ROOT / "public/art/studies"


class SpecialRoomFullHDTests(unittest.TestCase):
    def test_all_sector_special_room_studies_are_full_hd(self) -> None:
        for sector in range(1, 5):
            for room in ("spring", "cell", "cell_open"):
                name = f"special-room-{room}-s{sector}-fullhd.webp"
                with self.subTest(asset=name):
                    path = STUDIES / name
                    self.assertTrue(path.is_file(), f"Missing {name}")
                    self.assertLess(path.stat().st_size, 2_000_000, name)
                    with Image.open(path) as image:
                        self.assertEqual(image.format, "WEBP")
                        self.assertEqual(image.size, (1920, 1080))
                        self.assertEqual(image.mode, "RGB")


if __name__ == "__main__":
    unittest.main()
