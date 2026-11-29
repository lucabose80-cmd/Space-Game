"""Generate reference-guided Full-HD studies for every sector special-room background."""
from pathlib import Path
import subprocess
import sys


ROOT = Path(__file__).resolve().parents[1]
REPO = ROOT.parents[1]
ART = ROOT / "public/art"
PROMPTS = ROOT / "docs/art-prompts"
OUTPUT = REPO / "generated-artifacts/special-room-fhd"
GENERATOR = REPO / ".migration-backup/scripts/gen-sheet.py"

SECTORS = {
    1: "dungeon-fullhd.webp",
    2: "dungeon-s2-fullhd.webp",
    3: "dungeon-s3-fullhd.webp",
    4: "dungeon-s4-fullhd.webp",
}
ROOMS = ("spring", "cell", "cell_open")


def main() -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for sector, map_name in SECTORS.items():
        for room in ROOMS:
            output = OUTPUT / f"special-room-{room}-s{sector}-raw.png"
            if output.is_file() and output.stat().st_size > 0:
                print(f"Keeping existing raw image: {output.name}", flush=True)
                continue
            command = [
                sys.executable,
                str(GENERATOR),
                "--model", "gemini-nano-banana-2.1",
                "--ref", str(ART / "rooms" / f"{room}_s{sector}.png"),
                "--ref", str(ART / "studies" / map_name),
                "--prompt-file", str(PROMPTS / f"special-{room.replace('_', '-')}.txt"),
                "--aspect", "16:9",
                "--size", "2K",
                "--out", str(output),
            ]
            print(f"Generating {room} room study for sector {sector}", flush=True)
            subprocess.run(command, check=True)


if __name__ == "__main__":
    main()
