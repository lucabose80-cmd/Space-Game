"""Shared reference-guided Gemini image generation for visual studies."""
import base64
import json
import os
import time
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


MODEL = "gemini-nano-banana-2.1"
ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/interactions"


def _find_image(value: object) -> tuple[str, str] | None:
    if isinstance(value, dict):
        data = value.get("data")
        mime = value.get("mime_type") or value.get("mimeType")
        if isinstance(data, str) and isinstance(mime, str) and mime.startswith("image/"):
            return data, mime
        for child in value.values():
            found = _find_image(child)
            if found:
                return found
    elif isinstance(value, list):
        for child in value:
            found = _find_image(child)
            if found:
                return found
    return None


def generate_reference_4k(
    *,
    prompt_file: Path,
    references: list[tuple[Path, str]],
    output: Path,
    subject: str,
    image_size: str = "4K",
) -> None:
    if image_size not in {"2K", "4K"}:
        raise ValueError(f"Unsupported image size: {image_size}")
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        raise RuntimeError("Set GEMINI_API_KEY through Replit Secrets before generation.")

    inputs: list[dict[str, str]] = [
        {"type": "text", "text": prompt_file.read_text(encoding="utf-8")},
    ]
    mime_by_suffix = {
        ".png": "image/png",
        ".webp": "image/webp",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
    }
    for index, (path, label) in enumerate(references, start=1):
        mime = mime_by_suffix.get(path.suffix.lower())
        if not mime:
            raise ValueError(f"Unsupported reference image type: {path.suffix}")
        inputs.extend([
            {"type": "text", "text": f"Reference {index}: {label}"},
            {
                "type": "image",
                "data": base64.b64encode(path.read_bytes()).decode("ascii"),
                "mime_type": mime,
            },
        ])

    body = json.dumps({
        "model": MODEL,
        "input": inputs,
        "response_format": {
            "type": "image",
            "mime_type": "image/jpeg",
            "aspect_ratio": "16:9",
            "image_size": image_size,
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
                    f"{image_size} {subject} generation failed (HTTP {error.code}): {detail}"
                ) from None
            time.sleep(2 ** attempt)
        except URLError:
            if attempt == 3:
                raise RuntimeError(f"{image_size} {subject} image request failed.") from None
            time.sleep(2 ** attempt)

    image = _find_image(result)
    if not image:
        status = result.get("status", "unknown") if isinstance(result, dict) else "unknown"
        raise RuntimeError(f"{image_size} {subject} generation returned no image (status: {status}).")
    encoded, _mime = image
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_bytes(base64.b64decode(encoded, validate=True))
    print(f"Generated {image_size} {subject} source: {output.name}")
