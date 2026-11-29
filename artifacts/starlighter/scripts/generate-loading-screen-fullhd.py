"""Generate a reference-guided 2K source for the STARLIGHTER loading-screen study."""
from pathlib import Path

from generate_reference_4k import generate_reference_4k


ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "public/art"
PROMPT = ROOT / "docs/art-prompts/loading-screen-fullhd.txt"
OUTPUT = ROOT.parent.parent / "generated-artifacts/loading-screen-fullhd/loading-screen.jpg"


def main() -> None:
    generate_reference_4k(
        prompt_file=PROMPT,
        references=[
            (ART / "sprites/title_bg.png", "current STARLIGHTER Port Solaris title atmosphere"),
            (ART / "studies/hero-direction-up.png", "approved sealed astronaut, opaque visor, viewed from behind"),
            (ART / "studies/spaceport-fullhd.webp", "STARLIGHTER station architecture and material palette"),
            (ART / "studies/shop-fullhd.webp", "approved crisp grouped-pixel quality reference"),
        ],
        output=OUTPUT,
        subject="STARLIGHTER Full-HD loading screen",
        image_size="2K",
    )


if __name__ == "__main__":
    main()
