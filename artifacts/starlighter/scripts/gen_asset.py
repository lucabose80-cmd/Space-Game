#!/usr/bin/env python3
"""
STARLIGHTER Offline Asset Generator (Google AI Studio / Gemini Image API)

Liest GEMINI_API_KEY ausschließlich aus der Umgebungsvariable (nie im Code/Log).
Speichert Rohbilder nach assets/staging/ zur Weiterverarbeitung mit pixelize_sheet.py.
"""

import argparse
import base64
import json
import mimetypes
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path


def load_image_part(path: Path) -> dict:
    mime, _ = mimetypes.guess_type(str(path))
    if not mime:
        mime = "image/png"
    b64 = base64.b64encode(path.read_bytes()).decode("ascii")
    return {
        "inlineData": {
            "mimeType": mime,
            "data": b64,
        }
    }


def generate_image(
    prompt: str,
    out_path: Path,
    model: str = "gemini-2.5-flash-image",
    aspect_ratio: str | None = None,
    refs: list[Path] | None = None,
) -> None:
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    # Ohne Env-Key (z. B. Claude-Code-Cloud-Session) wird KEIN ?key= gesendet: der Proxy injiziert den Schlüssel selbst.

    parts: list[dict] = []
    if refs:
        for ref_path in refs:
            if not ref_path.exists():
                raise FileNotFoundError(f"Referenzbild nicht gefunden: {ref_path}")
            parts.append(load_image_part(ref_path))
    parts.append({"text": prompt})

    generation_config: dict = {
        "responseModalities": ["IMAGE", "TEXT"],
    }
    if aspect_ratio:
        generation_config["imageConfig"] = {"aspectRatio": aspect_ratio}

    payload = {
        "contents": [{"parts": parts}],
        "generationConfig": generation_config,
    }

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    if api_key:
        url += f"?key={api_key}"
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            result = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"HTTP {e.code} von Gemini API: {body[:400]}") from None

    candidates = result.get("candidates", [])
    for cand in candidates:
        for part in cand.get("content", {}).get("parts", []):
            inline = part.get("inlineData") or part.get("inline_data")
            if inline and inline.get("data"):
                raw_bytes = base64.b64decode(inline["data"])
                out_path.parent.mkdir(parents=True, exist_ok=True)
                out_path.write_bytes(raw_bytes)
                print(f"[OK] Rohbild gespeichert: {out_path} ({len(raw_bytes)} bytes, model={model})")
                return

    raise RuntimeError(f"Kein Bild in der API-Antwort enthalten: {json.dumps(result)[:400]}")


def main() -> None:
    parser = argparse.ArgumentParser(description="STARLIGHTER Gemini Image Generator (staging)")
    parser.add_argument("--prompt", required=True, help="Bild-Prompt")
    parser.add_argument("--out", type=Path, required=True, help="Zielpfad unter assets/staging/")
    parser.add_argument("--model", default="gemini-2.5-flash-image", help="Gemini Image Modell")
    parser.add_argument("--aspect", default=None, help="Optionales Seitenverhältnis, z. B. 1:1, 16:9, 21:9")
    parser.add_argument("--ref", type=Path, action="append", default=[], help="Optionales Referenzbild (mehrfach möglich)")
    args = parser.parse_args()

    try:
        generate_image(
            prompt=args.prompt,
            out_path=args.out,
            model=args.model,
            aspect_ratio=args.aspect,
            refs=args.ref,
        )
    except Exception as exc:
        print(f"[ERR] {exc}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
