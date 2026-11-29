"""Generate a reference-guided 4K shop background using the stored Gemini key."""
from pathlib import Path

from generate_reference_4k import generate_reference_4k


ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "public/art"
OUTPUT = Path(__file__).resolve().parents[3] / "generated-artifacts/shop"
PROMPT_FILE = ROOT / "docs/art-prompts/shop-four-k.txt"

def main() -> None:
    generate_reference_4k(
        prompt_file=PROMPT_FILE,
        references=[
            (ART / "studies/shop-fullhd.webp", "approved Full-HD art study; preserve this composition"),
            (ART / "shop_bg.png", "original gameplay room; confirm identity and architecture"),
        ],
        output=OUTPUT / "shop-4k-raw.jpg",
        subject="shop",
    )


if __name__ == "__main__":
    main()
