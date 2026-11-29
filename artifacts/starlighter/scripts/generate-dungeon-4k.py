"""Generate a reference-guided 4K dungeon background study."""
from pathlib import Path

from generate_reference_4k import generate_reference_4k


ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "public/art"
OUTPUT = Path(__file__).resolve().parents[3] / "generated-artifacts/dungeon"


def main() -> None:
    generate_reference_4k(
        prompt_file=ROOT / "docs/art-prompts/dungeon-four-k.txt",
        references=[
            (
                ART / "studies/dungeon-fullhd.webp",
                "approved Full-HD dungeon study; preserve its exact room geometry",
            ),
            (
                ART / "dungeon_bg.png",
                "original gameplay room; confirm boundaries and doorway locations",
            ),
        ],
        output=OUTPUT / "dungeon-4k-raw.jpg",
        subject="dungeon",
    )


if __name__ == "__main__":
    main()
