"""Generate reference-guided four-frame astronaut strips using the stored Gemini key."""
import argparse
import base64
import json
import os
import time
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


ROOT = Path(__file__).resolve().parents[1]
STUDIES = ROOT / "public/art/studies"
OUTPUT = Path(__file__).resolve().parents[3] / "generated-artifacts/hero-walk"
PROMPT_FILE = ROOT / "docs/art-prompts/hero-walk-strips.txt"
MODEL = "gemini-nano-banana-2.1"
ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/interactions"
REFERENCE_FILES = ("down", "up", "left", "right")
PROMPTS = {
    "down": "Direction: DOWN/front, astronaut faces toward the camera.",
    "up": "Direction: UP/back, astronaut faces away and backpack is visible.",
    "right": "Direction: RIGHT profile. The visor/front of the helmet and chest point toward the RIGHT edge; the backpack is behind the torso on the LEFT.",
}


def image_step(value: object) -> tuple[str, str] | None:
    if isinstance(value, dict):
        data = value.get("data")
        mime = value.get("mime_type") or value.get("mimeType")
        if isinstance(data, str) and isinstance(mime, str) and mime.startswith("image/"):
            return data, mime
        for child in value.values():
            found = image_step(child)
            if found:
                return found
    elif isinstance(value, list):
        for child in value:
            found = image_step(child)
            if found:
                return found
    return None


def generate(direction: str, api_key: str, common_prompt: str) -> None:
    inputs: list[dict[str, str]] = [{"type": "text", "text": common_prompt}]
    reference_labels = {
        "down": "Reference A: front/down pose, visor toward camera.",
        "up": "Reference B: back/up pose, backpack visible.",
        "left": "Reference C: LEFT-facing profile, visor/front toward the left edge.",
        "right": "Reference D: RIGHT-facing profile, visor/front toward the right edge.",
    }
    for reference in REFERENCE_FILES:
        inputs.append({"type": "text", "text": reference_labels[reference]})
        image_bytes = (STUDIES / f"hero-direction-{reference}.png").read_bytes()
        inputs.append({
            "type": "image",
            "data": base64.b64encode(image_bytes).decode("ascii"),
            "mime_type": "image/png",
        })
    inputs.append({"type": "text", "text": PROMPTS[direction]})

    body = json.dumps({
        "model": MODEL,
        "input": inputs,
        "response_format": {
            "type": "image",
            "mime_type": "image/jpeg",
            "aspect_ratio": "4:1",
            "image_size": "2K",
        },
        "store": False,
    }).encode("utf-8")

    request = Request(
        ENDPOINT,
        data=body,
        headers={
            "Content-Type": "application/json",
            "x-goog-api-key": api_key,
        },
        method="POST",
    )
    for attempt in range(4):
        try:
            with urlopen(request, timeout=240) as response:
                result = json.loads(response.read())
            break
        except HTTPError as error:
            try:
                error_body = json.loads(error.read())
                detail = str(error_body.get("error", {}).get("message", ""))[:300]
            except (json.JSONDecodeError, AttributeError):
                detail = ""
            if error.code not in (429, 500, 502, 503, 504) or attempt == 3:
                raise RuntimeError(
                    f"{direction} walk-strip generation failed (HTTP {error.code}): {detail}"
                ) from None
            time.sleep(2 ** attempt)
        except URLError:
            if attempt == 3:
                raise RuntimeError(f"{direction} walk-strip request failed.") from None
            time.sleep(2 ** attempt)

    encoded = image_step(result)
    if not encoded:
        status = result.get("status", "unknown") if isinstance(result, dict) else "unknown"
        raise RuntimeError(f"{direction} returned no image (status: {status}).")
    image_data, _mime_type = encoded
    OUTPUT.mkdir(parents=True, exist_ok=True)
    path = OUTPUT / f"hero-walk-{direction}-raw.jpg"
    path.write_bytes(base64.b64decode(image_data, validate=True))
    print(f"Generated {direction} walk strip: {path.name}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--directions",
        nargs="+",
        choices=tuple(PROMPTS),
        default=tuple(PROMPTS),
        help="Generate selected directions only; profiles use a mirrored right strip.",
    )
    args = parser.parse_args()
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        raise RuntimeError("Set GEMINI_API_KEY through Replit Secrets before generation.")
    common_prompt = PROMPT_FILE.read_text(encoding="utf-8")
    for index, direction in enumerate(args.directions):
        generate(direction, api_key, common_prompt)
        if index < len(args.directions) - 1:
            time.sleep(1)


if __name__ == "__main__":
    main()
