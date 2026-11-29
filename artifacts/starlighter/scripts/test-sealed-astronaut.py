"""Regression checks for the deterministic anonymous astronaut edit."""
import importlib.util
from pathlib import Path
import tempfile
import unittest

from PIL import Image


SCRIPT = Path(__file__).with_name("seal-astronaut-study.py")
spec = importlib.util.spec_from_file_location("seal_study", SCRIPT)
seal = importlib.util.module_from_spec(spec)
spec.loader.exec_module(seal)


class SealedAstronautTest(unittest.TestCase):
    def test_sealed_face_gloves_and_unchanged_alpha(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            # Warm synthetic source makes any missed covered facial area obvious.
            path = Path(directory) / "hero.png"
            source = Image.new("RGBA", (512, 512), (180, 130, 85, 255))
            source.putpixel((0, 0), (0, 0, 0, 0))
            source.save(path)
            original_path = seal.SPRITE
            try:
                seal.SPRITE = path
                # Suppress relative-path presentation, not the actual operation.
                original_root = seal.ROOT
                seal.ROOT = Path(directory)
                seal.main()
                result = Image.open(path).convert("RGBA")
                self.assertEqual(source.getchannel("A").tobytes(),
                                 result.getchannel("A").tobytes())
                self.assertEqual(result.size, (512, 512))
                for y in range(132, 213):
                    for x in range(202, 307):
                        r, g, b, alpha = result.getpixel((x, y))
                        self.assertEqual(alpha, 255)
                        self.assertLess(r, max(g, b), "Face area must be opaque cool visor")
                for xy in [(145, 344), (360, 344)]:
                    r, g, b, alpha = result.getpixel(xy)
                    self.assertLess(r, b, "Gloves must be charcoal/blue, not skin")
                self.assertEqual(source.getpixel((250, 300)), result.getpixel((250, 300)))
                first = result.tobytes()
                seal.main()
                self.assertEqual(first, Image.open(path).convert("RGBA").tobytes(),
                                 "Repeated runs must not progressively alter the sprite")
            finally:
                seal.SPRITE = original_path
                seal.ROOT = original_root

    def test_wrong_canvas_is_rejected(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "wrong.png"
            Image.new("RGBA", (64, 64)).save(path)
            original = seal.SPRITE
            try:
                seal.SPRITE = path
                with self.assertRaises(ValueError):
                    seal.main()
            finally:
                seal.SPRITE = original


if __name__ == "__main__":
    unittest.main()
