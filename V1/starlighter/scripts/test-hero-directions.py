"""Verify the four sealed poses exist and their helmet views show no skin."""
from pathlib import Path
import unittest

from PIL import Image


STUDIES = Path(__file__).resolve().parents[1] / "public/art/studies"
DIRECTIONS = {
    "down": (190, 36, 322, 188),
    "up": (185, 32, 324, 183),
    "left": (166, 42, 276, 189),
    "right": (235, 42, 344, 189),
}


def is_skin_tone(rgb: tuple[int, int, int]) -> bool:
    red, green, blue = rgb
    return (
        130 <= red < 240
        and 65 <= green < 190
        and 35 <= blue < 155
        and red > green * 1.18
        and green > blue * 1.12
    )


class HeroDirectionsTest(unittest.TestCase):
    def test_all_four_transparent_poses_are_present(self) -> None:
        for direction in DIRECTIONS:
            with self.subTest(direction=direction):
                with Image.open(STUDIES / f"hero-direction-{direction}.png") as source:
                    image = source.convert("RGBA")
                self.assertEqual((512, 512), image.size)
                self.assertEqual((0, 255), image.getchannel("A").getextrema())
                self.assertIsNotNone(image.getchannel("A").getbbox())

    def test_helmet_views_contain_no_skin_color(self) -> None:
        for direction, bounds in DIRECTIONS.items():
            with self.subTest(direction=direction):
                with Image.open(STUDIES / f"hero-direction-{direction}.png") as source:
                    visor = source.convert("RGBA").crop(bounds)
                for red, green, blue, alpha in visor.get_flattened_data():
                    if alpha:
                        self.assertFalse(
                            is_skin_tone((red, green, blue)),
                            f"{direction} helmet has visible skin-tone pixel {(red, green, blue)}",
                        )


if __name__ == "__main__":
    unittest.main()
