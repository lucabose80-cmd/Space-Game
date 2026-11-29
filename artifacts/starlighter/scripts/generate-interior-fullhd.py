"""Generate reference-guided 2K sources for the main shop and Captain's Quarters."""
import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

from generate_reference_4k import generate_reference_4k


ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "public/art"
PROMPTS = ROOT / "docs/art-prompts"
OUTPUT = ROOT.parent.parent / "generated-artifacts/interior-tier-fullhd"
STYLE = ART / "studies/shop-fullhd.webp"

TASKS = [
    (
        "main-shop-tier2",
        "main-shop-tier2-fullhd.txt",
        [
            (ART / "shop_bg_t2.png", "current main shop, visible tier 2, exact layout"),
            (ART / "shop_bg_t3.png", "same main shop, visible tier 3 progression"),
            (STYLE, "approved Full-HD grouped-pixel quality reference"),
        ],
    ),
    (
        "main-shop-tier3",
        "main-shop-tier3-fullhd.txt",
        [
            (ART / "shop_bg_t3.png", "current main shop, visible tier 3, exact layout"),
            (ART / "shop_bg_t2.png", "same main shop, visible tier 2 progression"),
            (STYLE, "approved Full-HD grouped-pixel quality reference"),
        ],
    ),
    (
        "captains-quarters-tier2",
        "captains-quarters-tier2-fullhd.txt",
        [
            (ART / "backroom_bg.png", "current Captain's Quarters, visible tier 2, exact layout"),
            (ART / "backroom_bg_t1.png", "same quarters, tier 1 reference"),
            (ART / "backroom_bg_t3.png", "same quarters, tier 3 progression"),
            (STYLE, "approved Full-HD grouped-pixel quality reference"),
        ],
    ),
    (
        "captains-quarters-tier3",
        "captains-quarters-tier3-fullhd.txt",
        [
            (ART / "backroom_bg_t3.png", "current Captain's Quarters, visible tier 3, exact layout"),
            (ART / "backroom_bg.png", "same quarters, visible tier 2 progression"),
            (STYLE, "approved Full-HD grouped-pixel quality reference"),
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
    parser.add_argument("--only", choices=[task[0] for task in TASKS], help="Generate one tier study.")
    args = parser.parse_args()
    tasks = [task for task in TASKS if args.only is None or task[0] == args.only]
    OUTPUT.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(max_workers=2) as executor:
        futures = [executor.submit(generate, task) for task in tasks]
        for future in as_completed(futures):
            print(f"Finished source: {future.result()}")


if __name__ == "__main__":
    main()
