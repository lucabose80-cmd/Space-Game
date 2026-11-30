"""Check Full-HD dimensions and HD-lab entries for Port Solaris studies."""
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
STUDIES = ROOT / "public" / "art" / "studies"
LAB_SOURCE = ROOT / "src" / "dev" / "hdLab.ts"
EXPECTED = [
    "port-solaris-fullhd.webp",
    "market-terrace-fullhd.webp",
    "spaceport-fullhd.webp",
    "port-closed-buildings-fullhd.webp",
    "port-shop-tiers-fullhd.webp",
    "spaceport-ships-fullhd.webp",
    "port-shop-tiers-original.webp",
    "spaceport-ships-original.webp",
]
SCENES = [
    "port-solaris",
    "market-terrace",
    "spaceport",
    "port-closed-buildings",
    "port-shop-tiers",
    "spaceport-ships",
]
SHOP_SOURCES = [
    f"hub_tier_{kind}{tier}.png"
    for kind in ("forge", "med", "tech", "shop")
    for tier in (1, 2)
]
ORIGINAL_BACKGROUNDS = ["hub_bg.png", "market_terrace_bg.png", "hangar_bg.png"]


def main() -> None:
    for name in EXPECTED:
        path = STUDIES / name
        if not path.is_file():
            raise SystemExit(f"Missing study image: {name}")
        with Image.open(path) as image:
            if image.size != (1920, 1080):
                raise SystemExit(f"{name} has unexpected dimensions {image.size}.")
        if path.stat().st_size > 2_000_000:
            raise SystemExit(f"{name} exceeds the 2 MB study-image budget.")

    source = LAB_SOURCE.read_text(encoding="utf-8")
    for scene in SCENES:
        if f"id: '{scene}'" not in source:
            raise SystemExit(f"HD-lab view is missing: {scene}")
    for name in SHOP_SOURCES:
        if not (ROOT / "public" / "art" / "sprites" / name).is_file():
            raise SystemExit(f"Missing original shop tier source: {name}")
    for name in ORIGINAL_BACKGROUNDS:
        with Image.open(ROOT / "public" / "art" / name) as image:
            if image.size != (960, 540):
                raise SystemExit(f"Original background changed size: {name}")
    print(
        f"PASS: {len(EXPECTED)} Full-HD images, {len(SCENES)} HD-lab views, "
        f"{len(SHOP_SOURCES)} shop-tier sources, and original backgrounds."
    )


if __name__ == "__main__":
    main()
