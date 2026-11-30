"""Verify representative secret-vault and rift-state HD-lab compositions."""
from pathlib import Path
from PIL import Image
import unittest


ROOT = Path(__file__).resolve().parents[1]
STUDIES = ROOT / "public/art/studies"


class DungeonStateStudyTests(unittest.TestCase):
    def test_state_compositions_match_original_and_full_hd_frames(self) -> None:
        for sector in range(1, 5):
            for state in ("secret", "rift"):
                for version, expected in (("original", (960, 540)), ("study", (1920, 1080))):
                    name = f"dungeon-state-{state}-s{sector}-{version}.webp"
                    with self.subTest(asset=name):
                        path = STUDIES / name
                        self.assertTrue(path.is_file(), f"Missing {name}")
                        self.assertLess(path.stat().st_size, 2_000_000, name)
                        with Image.open(path) as image:
                            self.assertEqual(image.format, "WEBP")
                            self.assertEqual(image.size, expected)
                            self.assertEqual(image.mode, "RGB")


if __name__ == "__main__":
    unittest.main()
