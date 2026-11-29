"""Generate a reference-guided 4K shop background using the stored Gemini key."""
import base64
import json
import os
import time
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "public/art"
OUTPUT = Path(__file__).resolve().parents[3] / "generated-artifacts/shop"
PROMPT_FILE = ROOT / "docs/art-prompts/shop-four-k.txt"
MODEL = "gemini-nano-banana-2.1"
ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/interactions"


def find_image(value: object) -> tuple[str, str] | None:
    if isinstance(value, dict):
        data = value.get("data")
        mime = value.get("mime_type") or value.get("mimeType")
        if isinstance(data, str) and isinstance(mime, str) and mime.startswith("image/"):
            return data, mime
        for child in value.values():
            found = find_image(child)
            if found:
                return found
    elif isinstance(value, list):
        for child in value:
            found = find_image(child)
            if found:
                return found
    return None


def main() -> None:
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        raise RuntimeError("Set GEMINI_API_KEY through Replit Secrets before generation.")

    prompt = PROMPT_FILE.read_text(encoding="utf-8")
    inputs: list[dict[str, str]] = [
        {"type": "text", "text": prompt},
        {"type": "text", "text": "Reference 1: approved Full-HD art study; preserve this composition."},
    ]
    for path in (
        ART / "studies/shop-fullhd.webp",
        ART / "shop_bg.png",
    ):
        mime = "image/webp" if path.suffix == ".webp" else "image/png"
        inputs.append({
            "type": "image",
            "data": base64.b64encode(path.read_bytes()).decode("ascii"),
            "mime_type": mime,
        })
        if path.name == "shop-fullhd.webp":
            inputs.append({
                "type": "text",
                "text": "Reference 2: original gameplay room; use only to confirm identity and architecture.",
            })

    body = json.dumps({
        "model": MODEL,
        "input": inputs,
        "response_format": {
            "type": "image",
            "mime_type": "image/jpeg",
            "aspect_ratio": "16:9",
            "image_size": "4K",
        },
        "store": False,
    }).encode("utf-8")
    request = Request(
        ENDPOINT,
        data=body,
        headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
        method="POST",
    )
    for attempt in range(4):
        try:
            with urlopen(request, timeout=300) as response:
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
                    f"4K shop generation failed (HTTP {error.code}): {detail}"
                ) from None
            time.sleep(2 ** attempt)
        except URLError:
            if attempt == 3:
                raise RuntimeError("4K shop image request failed.") from None
            time.sleep(2 ** attempt)

    image = find_image(result)
    if not image:
        status = result.get("status", "unknown") if isinstance(result, dict) else "unknown"
        raise RuntimeError(f"4K shop generation returned no image (status: {status}).")
    encoded, _mime = image
    OUTPUT.mkdir(parents=True, exist_ok=True)
    output = OUTPUT / "shop-4k-raw.jpg"
    output.write_bytes(base64.b64decode(encoded, validate=True))
    print(f"Generated 4K shop source: {output.name}")


if __name__ == "__main__":
    main()
