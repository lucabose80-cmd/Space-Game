"""Generate 2K reference-guided studies for the remaining dungeon variants."""
from pathlib import Path
import subprocess
import sys


ROOT = Path(__file__).resolve().parents[1]
REPO = ROOT.parents[1]
ART = ROOT / "public/art"
PROMPTS = ROOT / "docs/art-prompts"
OUTPUT = REPO / "generated-artifacts/dungeon-fhd"
GENERATOR = REPO / ".migration-backup/scripts/gen-sheet.py"

VARIANTS = {
    "s2": ("dungeon_bg_s2.png", "dungeon-sector-2.txt"),
    "s3": ("dungeon_bg_s3.png", "dungeon-sector-3.txt"),
    "s4": ("dungeon_bg_s4.png", "dungeon-sector-4.txt"),
    "spiral": ("dungeon_bg_spiral.png", "dungeon-spiral.txt"),
}


def main() -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for variant, (reference_name, prompt_name) in VARIANTS.items():
        output = OUTPUT / f"dungeon-{variant}-raw.png"
        if output.is_file() and output.stat().st_size > 0:
            print(f"Keeping existing raw image: {output.name}", flush=True)
            continue
        command = [
            sys.executable,
            str(GENERATOR),
            "--model", "gemini-nano-banana-2.1",
            "--ref", str(ART / reference_name),
            "--ref", str(ART / "studies/dungeon-fullhd.webp"),
            "--prompt-file", str(PROMPTS / prompt_name),
            "--aspect", "16:9",
            "--size", "2K",
            "--out", str(output),
        ]
        print(f"Generating Full-HD study: {variant}", flush=True)
        subprocess.run(command, check=True)


if __name__ == "__main__":
    main()
