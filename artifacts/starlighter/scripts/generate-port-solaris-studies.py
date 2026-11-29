"""Generate reference-guided 2K sources for Port Solaris and the spaceport studies."""
import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

from generate_reference_4k import generate_reference_4k


ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "public" / "art"
PROMPTS = ROOT / "docs" / "art-prompts"
OUTPUT = ROOT.parent.parent / "generated-artifacts" / "port-solaris-fullhd"
STYLE = ART / "studies" / "shop-fullhd.webp"

TASKS = [
    (
        "port-solaris",
        "port-solaris-fullhd.txt",
        [(ART / "hub_bg.png", "existing Port Solaris hub layout"), (STYLE, "approved Full-HD pixel-art quality reference")],
    ),
    (
        "market-terrace",
        "market-terrace-fullhd.txt",
        [(ART / "market_terrace_bg.png", "existing market terrace layout"), (STYLE, "approved Full-HD pixel-art quality reference")],
    ),
    (
        "spaceport",
        "spaceport-fullhd.txt",
        [(ART / "hangar_bg.png", "existing hangar layout"), (STYLE, "approved Full-HD pixel-art quality reference")],
    ),
    (
        "port-closed-buildings",
        "port-closed-buildings-fullhd.txt",
        [(ART / "hub_bg.png", "existing Port Solaris layout"), (STYLE, "approved Full-HD pixel-art quality reference")],
    ),
    (
        "port-shop-tiers",
        "port-shop-tiers-fullhd.txt",
        [
            (ART / "sprites" / "hub_tier_forge1.png", "current forge storefront, tier 1"),
            (ART / "sprites" / "hub_tier_forge2.png", "current forge storefront, tier 2"),
            (ART / "sprites" / "hub_tier_med1.png", "current medical storefront, tier 1"),
            (ART / "sprites" / "hub_tier_med2.png", "current medical storefront, tier 2"),
            (ART / "sprites" / "hub_tier_tech1.png", "current technology storefront, tier 1"),
            (ART / "sprites" / "hub_tier_tech2.png", "current technology storefront, tier 2"),
            (ART / "sprites" / "hub_tier_shop1.png", "current Astro-Barter storefront, tier 1"),
            (ART / "sprites" / "hub_tier_shop2.png", "current Astro-Barter storefront, tier 2"),
            (STYLE, "approved Full-HD pixel-art quality reference"),
        ],
    ),
    (
        "spaceport-ships",
        "spaceport-ships-fullhd.txt",
        [
            (ART / "sprites" / "ship_corvette_docked.png", "docked corvette"),
            (ART / "sprites" / "ship_corvette_docked_open.png", "docked corvette with boarding ramp open"),
            (ART / "sprites" / "ship_crystal_docked.png", "docked crystal ship"),
            (ART / "sprites" / "ship_crystal_docked_open.png", "docked crystal ship with boarding ramp open"),
            (ART / "sprites" / "ship_monolith_docked.png", "docked monolith ship"),
            (ART / "sprites" / "ship_monolith_docked_open.png", "docked monolith ship with boarding ramp open"),
            (ART / "sprites" / "ship_solar_docked.png", "docked solar ship"),
            (ART / "sprites" / "ship_solar_docked_open.png", "docked solar ship with boarding ramp open"),
            *[
                (ART / "sprites" / f"traffic_ship_{index}.png", f"Port Solaris traffic ship {index}")
                for index in range(1, 7)
            ],
            (STYLE, "approved Full-HD pixel-art quality reference"),
        ],
    ),
]


def generate(task: tuple[str, str, list[tuple[Path, str]]]) -> Path:
    slug, prompt_name, references = task
    output = OUTPUT / f"{slug}.jpg"
    generate_reference_4k(
        prompt_file=PROMPTS / prompt_name,
        references=references,
        output=output,
        subject=slug.replace("-", " "),
        image_size="2K",
    )
    return output


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--only", choices=[task[0] for task in TASKS], help="Generate a single study.")
    parser.add_argument("--skip", action="append", default=[], choices=[task[0] for task in TASKS], help="Skip a study.")
    args = parser.parse_args()
    tasks = [task for task in TASKS if (args.only is None or task[0] == args.only) and task[0] not in args.skip]
    if not tasks:
        parser.error("No studies selected.")
    OUTPUT.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(max_workers=2) as executor:
        futures = [executor.submit(generate, task) for task in tasks]
        for future in as_completed(futures):
            print(f"Finished source: {future.result()}")


if __name__ == "__main__":
    main()
