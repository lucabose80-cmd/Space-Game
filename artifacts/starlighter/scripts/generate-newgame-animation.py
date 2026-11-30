#!/usr/bin/env python3
"""Offline Google AI Studio sprite-sheet generation. Never exposes the key."""
import argparse
import base64
import concurrent.futures
import hashlib
import json
import os
from pathlib import Path
import time
import urllib.error
import urllib.request
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[3]
OUTPUT = ROOT / "generated-artifacts/newgame-animation"
MODEL = "gemini-nano-banana-2.1"
ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/interactions"
DIRECTIONS = {
    "down": "towards the viewer, front visible",
    "up": "away from the viewer, back and backpack visible, no visor visible",
    "right": "towards the right side of the canvas, helmet and toes pointing right",
    "left": "towards the left side of the canvas, helmet and toes pointing left",
}
IDENTITY = """An ORIGINAL STARLIGHTER anonymous salvage astronaut, not a Moonlighter character.
Fully sealed burnt-orange and charcoal spacesuit, brass belt clasp, opaque teal visor,
dark gloves and boots, small charcoal backpack. NO face, eyes, hair, skin or fingers.
Cozy chunky 16-bit RPG pixel animation, 3/4 top-down camera, orthographic not isometric.
IMPORTANT: CHIBI GAME SPRITE proportions, huge helmet occupying 40 percent of total
height, short chunky torso and very short legs. Only about 36x44 logical art pixels
per character, deliberately large square pixel clusters, 16-20 colors, dark navy
one-pixel outlines. No intricate armor, tiny bolts, realistic anatomy, antialiasing,
smooth shading, 3D or detailed illustration. Same suit, proportions, light and colors
in EVERY frame. Palette: ink navy, dark purple shadows, charcoal, muted orange,
amber highlights, desaturated steel and opaque blue-teal glass.
References provide only palette/identity and chunky pixel-cluster style respectively.
Never copy a reference game's character, costume, logo or scene."""


def prompt_for(action, direction):
    count = 6 if action == "idle" else 8
    cols = 3 if count == 6 else 4
    direction_rule = ""
    if direction in ("left", "right"):
        target = "LEFT ←" if direction == "left" else "RIGHT →"
        pack = "RIGHT" if direction == "left" else "LEFT"
        direction_rule = f"""
CRITICAL DIRECTION OVERRIDE: Every sprite is a TRUE SIDE PROFILE facing screen {target}.
Helmet visor/nose protrudes towards screen {direction.upper()}; boots point screen {direction.upper()}.
Backpack is on the screen {pack} edge of the body. Show ONE side of the torso,
not a frontal chest or two symmetric shoulders. Do NOT copy the facing angle
from the reference. Turn the reference astronaut 90 degrees into an unmistakable
side-on {direction.upper()} facing profile in EVERY cell. No front-facing poses.
"""
    base = f"""{direction_rule}
{IDENTITY}
Create ONE sprite sheet with EXACTLY {cols} columns and 2 rows, exactly {count}
equal cells in reading order. One full-body character per cell. Solid PURE
WHITE background, large empty margins, no ground shadow, floor, borders, labels,
text, numbers, checkerboard, effects or extra objects. Each pose fits its own cell.
Character facing {DIRECTIONS[direction]}. Same camera and direction throughout.
Every frame shares the SAME fixed canvas, body scale and grounded foot pivot.
This is a sequence of different DRAWN poses, not copies moved around.
"""
    if action == "idle":
        base += """A seamless six-frame relaxed IDLE BREATHING LOOP. Frames:
1 neutral; 2 chest lifts one art pixel; 3 shoulders and helmet rise slightly;
4 relaxed midpoint; 5 shoulders sink one pixel and hands settle; 6 return toward 1.
Boots stay planted on the identical baseline. Delicate breathing and weight shift,
not walking, no horizontal drift, no large shape change. Frame 6 flows into 1."""
    elif action == "walk":
        base += """An eight-frame seamless WALK CYCLE, feet and arms articulating.
1 left-foot contact/right arm forward; 2 left-foot weight/down pose; 3 right-foot
passing under hips; 4 right-foot lift/up pose; 5 right-foot contact/left arm forward;
6 right-foot weight/down pose; 7 left-foot passing; 8 left-foot lift/up pose.
Clearly alternate legs and arms, distinct foot contacts and passing poses.
Small rhythmic helmet bob. Body stays centered on the same ground anchor;
no movement across the sheet. Frame 8 flows naturally into frame 1."""
    else:
        base += """An eight-frame DODGE SOMERSAULT ROLL in the facing direction.
1 anticipatory crouch with bent knees; 2 push off low; 3 tucked helmet forward;
4 compact curled body mid-somersault; 5 opposite curled pose with boots rotating
over helmet; 6 feet coming down, hands extending; 7 low landing absorb;
8 recover to upright stance. Must show a REAL drawn tumble with bending limbs
and changing silhouette, not a rigid standing sprite rotated as one piece.
Each pose is grounded around the same center. Keep total character scale, no
huge or tiny duplicate characters. The suit stays sealed even while curled."""
    return base + "\n" + direction_rule


def request_sheet(action, direction, references):
    name = f"{action}-{direction}"
    destination = OUTPUT / f"{name}-raw.jpg"
    if destination.exists():
        print(f"Keeping existing source {name}", flush=True)
        return
    content = [{"type": "text", "text": prompt_for(action, direction)}]
    for path in references:
        content.append({
            "type": "image",
            "data": base64.b64encode(path.read_bytes()).decode(),
            "mime_type": "image/png" if path.suffix == ".png" else "image/jpeg",
        })
    body = json.dumps({
        "model": MODEL,
        "input": content,
        "response_format": {
            "type": "image", "mime_type": "image/jpeg",
            "aspect_ratio": "3:2" if action == "idle" else "16:9",
            "image_size": "2K",
        },
    }).encode()
    for attempt in range(3):
        req = urllib.request.Request(
            ENDPOINT, data=body, method="POST",
            headers={"Content-Type": "application/json",
                     "x-goog-api-key": os.environ["GEMINI_API_KEY"]},
        )
        try:
            with urllib.request.urlopen(req, timeout=300) as response:
                result = json.load(response)
            break
        except urllib.error.HTTPError as error:
            if error.code in (429, 500, 502, 503, 504) and attempt < 2:
                print(f"Retrying {name} after HTTP {error.code}", flush=True)
                time.sleep(8 * (attempt + 1))
                continue
            # Provider responses may include request content: do not log body.
            raise RuntimeError(f"{name}: provider HTTP {error.code}") from None
    images = [
        part for step in result.get("steps", [])
        if step.get("type") == "model_output"
        for part in step.get("content", [])
        if part.get("type") == "image" and part.get("data")
    ]
    if not images:
        raise RuntimeError(f"{name}: no output image, status={result.get('status')}")
    destination.write_bytes(base64.b64decode(images[-1]["data"]))
    receipt = {
        "model": MODEL, "action": action, "direction": direction,
        "interactionId": result.get("id"),
        "prompt": prompt_for(action, direction),
        "references": [str(path.relative_to(ROOT)) for path in references],
        "sourceSha256": hashlib.sha256(destination.read_bytes()).hexdigest(),
    }
    (OUTPUT / f"{name}-receipt.json").write_text(json.dumps(receipt, indent=2))
    print(f"Generated {name}: {destination.stat().st_size} bytes", flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--master", action="store_true")
    parser.add_argument("--only", nargs="+", help="Explicit action-direction names")
    parser.add_argument("--revision", help="Preserve superseded sources before regeneration")
    parser.add_argument("--direction-guides", action="store_true",
                        help="Use explicit oriented reference images instead of the front master")
    parser.add_argument("--prepare-direction-guides", action="store_true")
    args = parser.parse_args()
    if not os.environ.get("GEMINI_API_KEY"):
        raise SystemExit("GEMINI_API_KEY is not configured.")
    OUTPUT.mkdir(parents=True, exist_ok=True)
    if args.prepare_direction_guides:
        # This rejected multi-pose sheet contains one useful right-facing profile.
        # Mirroring here guides the next AI request. Final left-strip derivation,
        # if needed, is separately and explicitly recorded by the preparation step.
        sheet = Image.open(OUTPUT / "idle-left-raw.jpg")
        right = sheet.crop((round(sheet.width * 2 / 3), 0, sheet.width, round(sheet.height / 2)))
        right.save(OUTPUT / "reference-right.png")
        ImageOps.mirror(right).save(OUTPUT / "reference-left.png")
        back = Image.open(OUTPUT / "walk-up-raw.jpg")
        back.crop((0, 0, round(back.width / 4), round(back.height / 2))).save(
            OUTPUT / "reference-up.png")
        print("Prepared direction-reference images only; final poses still require AI generation.")
        return
    original = ROOT / "artifacts/starlighter/public/art/newgame/player-idle.png"
    style = ROOT / "attached_assets/downloadfile(3)_1795944071142.jpg"
    if args.master:
        request_sheet("idle", "down", [original, style])
        return
    master = OUTPUT / "idle-down-raw.jpg"
    if not master.exists():
        raise SystemExit("Generate and inspect the master with --master first.")
    jobs = [(action, direction) for action in ("idle", "walk", "roll")
            for direction in DIRECTIONS if (action, direction) != ("idle", "down")]
    if args.only:
        jobs = [(action, direction) for action, direction in jobs
                if f"{action}-{direction}" in args.only]
    if args.revision:
        archive = OUTPUT / args.revision
        archive.mkdir(exist_ok=True)
        for action, direction in jobs:
            for suffix in ("raw.jpg", "receipt.json"):
                old = OUTPUT / f"{action}-{direction}-{suffix}"
                if old.exists():
                    old.rename(archive / old.name)
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        futures = []
        for action, direction in jobs:
            guide = OUTPUT / f"reference-{direction}.png"
            reference = guide if args.direction_guides and guide.exists() else master
            futures.append(pool.submit(request_sheet, action, direction, [reference, style]))
        for future in concurrent.futures.as_completed(futures):
            future.result()


if __name__ == "__main__":
    main()
