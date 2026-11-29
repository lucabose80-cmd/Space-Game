"""Check that HD-lab scenes are reachable from ?hdlab and their image assets exist."""
import re
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
LAB = ROOT / "src/dev/hdLab.ts"
MAIN = ROOT / "src/main.ts"

REQUIRED_SCENES = (
    "shop-player",
    "dungeon-map",
    "hero",
    "drone",
    "dungeon-encounter",
    "hero-directions",
    "shop-4k",
    "dungeon-4k",
    "dungeon-encounter-4k",
    "dungeon-s2",
    "dungeon-s3",
    "dungeon-s4",
    "dungeon-spiral",
    "port-solaris",
    "market-terrace",
    "spaceport",
    "port-closed-buildings",
    "port-shop-tiers",
    "spaceport-ships",
    "object-studies",
    "main-shop-tier2",
    "main-shop-tier3",
    "captains-quarters-tier2",
    "captains-quarters-tier3",
    "loading-screen",
)


def fail(message: str) -> None:
    raise SystemExit(message)


def main() -> None:
    lab = LAB.read_text(encoding="utf-8")
    entry = MAIN.read_text(encoding="utf-8")
    references = sorted(
        set(re.findall(r"(?:oldUrl|newUrl|movementBackground):\s*'(/art/[^']+)'", lab))
    )
    missing = [url for url in references if not (PUBLIC / url.lstrip("/")).is_file()]
    if missing:
        fail("HD-lab image files missing:\n" + "\n".join(missing))

    for scene_id in REQUIRED_SCENES:
        if f"id: '{scene_id}'" not in lab:
            fail(f"Required HD-lab scene is missing: {scene_id}")

    for sector in range(1, 5):
        for room in ("spring", "cell", "cell_open"):
            for url in (
                f"/art/rooms/{room}_s{sector}.png",
                f"/art/studies/special-room-{room}-s{sector}-fullhd.webp",
            ):
                if not (PUBLIC / url.lstrip("/")).is_file():
                    fail(f"Special-room asset missing: {url}")
        for room in ("secret", "rift"):
            for version in ("original", "study"):
                url = f"/art/studies/dungeon-state-{room}-s{sector}-{version}.webp"
                if not (PUBLIC / url.lstrip("/")).is_file():
                    fail(f"Special-room comparison asset missing: {url}")

    for expected in (
        "const ALL_SCENES = [...SCENES, ...SPECIAL_SCENES];",
        "urlKeys.includes('hdlab')",
        "const openMenus = new Set<string>(movementEnabled ? ['movement'] : []);",
        "flex-direction:row;flex-wrap:wrap",
        "#hdlab .hl-menu[open]{flex:1 0 100%}",
        "window.requestAnimationFrame(layout)",
        "Einpassen",
        "query.get('zoom')",
        "requestedZoom === 'native'",
        'data-zoom="native"',
        "image.naturalWidth",
        "setNativeImageSize",
        "[1, 2, 4]",
        "<details class=\"hl-menu\" data-menu=\"views\"",
        "<details class=\"hl-menu\" data-menu=\"rooms\"",
        "<details class=\"hl-menu\" data-menu=\"tools\"",
        "<details class=\"hl-menu\" data-menu=\"movement\"",
    ):
        if expected not in lab and expected not in entry:
            fail(f"HD-lab routing, fitting, or collapsible-menu behavior is missing: {expected}")

    if re.search(r"(?:window\.)?location\.href\s*=|history\.pushState\s*\(", lab):
        fail("HD-lab scene selection must stay on the existing ?hdlab route.")

    print(
        f"PASS: {len(REQUIRED_SCENES)} main scenes, {len(references)} static image references, "
        "all special-room assets, collapsed menus, fit-to-space, and one ?hdlab route."
    )


if __name__ == "__main__":
    main()
