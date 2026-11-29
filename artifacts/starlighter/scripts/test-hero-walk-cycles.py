"""Verify the four-direction astronaut walk study, transparency and sealed helmets."""
from pathlib import Path
import unittest

from PIL import Image, ImageChops


STUDIES = Path(__file__).resolve().parents[1] / "public/art/studies"
HELMETS = {
    "down": (190, 36, 322, 170),
    "up": (185, 32, 324, 170),
    "left": (166, 42, 276, 170),
    "right": (235, 42, 344, 170),
}
FRAME_COUNT = 4
BASELINE = 488


def is_skin_tone(rgb: tuple[int, int, int]) -> bool:
    red, green, blue = rgb
    return (
        130 <= red < 240
        and 65 <= green < 190
        and 35 <= blue < 155
        and red > green * 1.18
        and green > blue * 1.12
    )


class HeroWalkCyclesTest(unittest.TestCase):
    def test_all_frames_are_transparent_and_share_a_baseline(self) -> None:
        for direction in HELMETS:
            for index in range(FRAME_COUNT):
                with self.subTest(direction=direction, frame=index):
                    path = STUDIES / f"hero-walk-{direction}-{index}.png"
                    with Image.open(path) as source:
                        image = source.convert("RGBA")
                    self.assertEqual((512, 512), image.size)
                    self.assertEqual((0, 255), image.getchannel("A").getextrema())
                    bounds = image.getchannel("A").getbbox()
                    self.assertIsNotNone(bounds)
                    self.assertEqual(BASELINE, bounds[3])

    def test_walk_cycle_changes_and_contains_no_skin_in_helmet(self) -> None:
        for direction, helmet_bounds in HELMETS.items():
            frames = [
                Image.open(STUDIES / f"hero-walk-{direction}-{index}.png").convert("RGBA")
                for index in range(FRAME_COUNT)
            ]
            with self.subTest(direction=direction):
                self.assertIsNotNone(ImageChops.difference(frames[0], frames[2]).getbbox())
                for index, frame in enumerate(frames):
                    visor = frame.crop(helmet_bounds)
                    for red, green, blue, alpha in visor.get_flattened_data():
                        if alpha:
                            self.assertFalse(
                                is_skin_tone((red, green, blue)),
                                f"{direction} frame {index} has a skin-tone helmet pixel",
                            )

    def test_left_profile_is_a_consistent_mirror_of_the_right(self) -> None:
        for index in range(FRAME_COUNT):
            with self.subTest(frame=index):
                left = Image.open(STUDIES / f"hero-walk-left-{index}.png").convert("RGBA")
                right = Image.open(STUDIES / f"hero-walk-right-{index}.png").convert("RGBA")
                mirrored = right.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
                self.assertIsNone(ImageChops.difference(left, mirrored).getbbox())


if __name__ == "__main__":
    unittest.main()
