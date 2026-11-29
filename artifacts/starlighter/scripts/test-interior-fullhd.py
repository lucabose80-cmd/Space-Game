"""Check all four tier backgrounds and their original-room comparisons."""
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "public/art"
STUDIES = ART / "studies"
LAB = ROOT / "src/dev/hdLab.ts"
SLUGS = [
    ("main-shop-tier2", "shop_bg_t2.png", "Hauptladen Tier 2"),
    ("main-shop-tier3", "shop_bg_t3.png", "Hauptladen Tier 3"),
    ("captains-quarters-tier2", "backroom_bg.png", "Kapitänsquartier Tier 2"),
    ("captains-quarters-tier3", "backroom_bg_t3.png", "Kapitänsquartier Tier 3"),
]


def main() -> None:
    for slug, original_name, _label in SLUGS:
        original = ART / original_name
        with Image.open(original) as image:
            if image.size != (960, 540):
                raise SystemExit(f"Original {original_name} is not 960×540.")
        study = STUDIES / f"{slug}-fullhd.webp"
        if not study.is_file():
            raise SystemExit(f"Missing Full-HD study: {study.name}")
        with Image.open(study) as image:
            if image.size != (1920, 1080):
                raise SystemExit(f"{study.name} is not 1920×1080.")

    lab_source = LAB.read_text(encoding="utf-8")
    for slug, original_name, label in SLUGS:
        start = lab_source.find(f"id: '{slug}'")
        if start < 0:
            raise SystemExit(f"{label} is missing from the existing HD lab.")
        scene = lab_source[start:lab_source.find("},", start)]
        if (
            f"/art/{original_name}" not in scene
            or f"/art/studies/{slug}-fullhd.webp" not in scene
            or "movementCapable: true" not in scene
        ):
            raise SystemExit(f"{label} does not compare its matching original.")

    shop_scene = (ROOT / "src/scenes/ShopScene.ts").read_text(encoding="utf-8")
    quarters_scene = (ROOT / "src/scenes/BackroomScene.ts").read_text(encoding="utf-8")
    if "shopTier >= 2" not in shop_scene or "shopBgT3" not in shop_scene:
        raise SystemExit("Main-shop production tier mapping changed; verify before continuing.")
    if "this.qTier >= 2" not in quarters_scene or "backroomBgT3" not in quarters_scene:
        raise SystemExit("Captain's Quarters production tier mapping changed; verify before continuing.")
    print("PASS: four 1920×1080 studies compare against the correct tier-2/3 originals.")


if __name__ == "__main__":
    main()
