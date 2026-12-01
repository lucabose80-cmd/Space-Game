#!/usr/bin/env python3
"""
STARLIGHTER Pixel-Art Aufbereitung (Google AI Studio -> Pixel-Art Prod)

Unterstützte Modi (--mode):
1. sprite (Standard):
   - Außenrand-Flood-Fill gegen weißen/einfarbigen Hintergrund (schützt innere Visier-/Kristall-Highlights)
   - Kanten-Entfransung gegen 1px Anti-Aliasing-Ränder
   - Exakte Zell-Normalisierung ohne Anti-Aliasing (Nearest + binärer Alphakanal)
   - Optionales Palette-Snapping auf eine feste JSON-Hex-Palette
   - Optionale Fußpunkt-Ausrichtung (anchor [0.5, 1.0])
   - Automatische Erstellung einer vergrößerten GIF-Vorschau (.preview.gif)

2. background:
   - Kein Weiß-Flood-Fill, keine Transparenz-Binarisierung, kein --align-foot
   - Seitenverhältnis-sicherer Zuschnitt (Default: center-crop auf 16:9) + Downscale auf 640x360
   - Optionales Palette-Snapping auf die Sektor-Palette
   - Automatische Erstellung einer ganzzahlig skalierten Full-HD-Vorschau (3x = 1920x1080, .preview.png)
"""

import argparse
import json
from collections import deque
from pathlib import Path
from typing import List, Optional, Tuple

import numpy as np
from PIL import Image


def load_palette(palette_path: Optional[Path]) -> Optional[np.ndarray]:
    if not palette_path:
        return None
    raw = json.loads(palette_path.read_text(encoding="utf-8"))
    colors = raw["colors"] if isinstance(raw, dict) and "colors" in raw else raw
    rgb_list = []
    for hex_str in colors:
        h = hex_str.strip().lstrip("#")
        if len(h) == 6:
            rgb_list.append([int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)])
    if not rgb_list:
        raise ValueError(f"Keine gültigen Hex-Farben in {palette_path} gefunden.")
    return np.array(rgb_list, dtype=np.int32)


def edge_flood_fill_transparent(
    rgba: np.ndarray,
    bg_rgb: Tuple[int, int, int] = (255, 255, 255),
    tolerance: int = 38,
) -> np.ndarray:
    """Entfernt Hintergrundfarbe NUR vom Außenrand der Zelle (schützt innere weiße Highlights)."""
    out = rgba.copy()
    h, w, _ = out.shape
    rgb = out[:, :, :3].astype(np.int32)
    target = np.array(bg_rgb, dtype=np.int32)

    dist = np.abs(rgb - target).max(axis=2)
    is_bg_candidate = (dist <= tolerance) | (out[:, :, 3] < 20)

    visited = np.zeros((h, w), dtype=bool)
    queue: deque[Tuple[int, int]] = deque()

    for x in range(w):
        for y in (0, h - 1):
            if is_bg_candidate[y, x] and not visited[y, x]:
                visited[y, x] = True
                queue.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if is_bg_candidate[y, x] and not visited[y, x]:
                visited[y, x] = True
                queue.append((y, x))

    while queue:
        cy, cx = queue.popleft()
        out[cy, cx, 3] = 0
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and is_bg_candidate[ny, nx]:
                visited[ny, nx] = True
                queue.append((ny, nx))

    return out


def remove_light_fringe(rgba: np.ndarray, bg_rgb: Tuple[int, int, int], fringe_tol: int = 60) -> np.ndarray:
    """Entfernt 1px helle Anti-Aliasing-Fransen an transparenten Kanten."""
    out = rgba.copy()
    alpha = out[:, :, 3]
    opaque = alpha > 0

    padded = np.pad(opaque, 1, mode="constant", constant_values=False)
    touches_transparent = (
        ~padded[:-2, 1:-1]
        | ~padded[2:, 1:-1]
        | ~padded[1:-1, :-2]
        | ~padded[1:-1, 2:]
    )
    edge_mask = opaque & touches_transparent
    rgb = out[:, :, :3].astype(np.int32)
    target = np.array(bg_rgb, dtype=np.int32)
    dist = np.abs(rgb - target).max(axis=2)

    fringe = edge_mask & (dist <= fringe_tol)
    out[fringe, 3] = 0
    return out


def snap_to_palette(rgba: np.ndarray, palette: np.ndarray) -> np.ndarray:
    """Rastet alle sichtbaren Pixel auf die nächste Farbe der vorgegebenen Palette."""
    out = rgba.copy()
    mask = out[:, :, 3] > 0
    if not np.any(mask):
        return out

    pixels = out[mask, :3].astype(np.int32)
    diffs = pixels[:, None, :] - palette[None, :, :]
    sq_dist = np.sum(diffs * diffs, axis=2)
    nearest_idx = np.argmin(sq_dist, axis=1)
    out[mask, :3] = palette[nearest_idx].astype(np.uint8)
    return out


def align_footpoint(rgba: np.ndarray, bottom_margin: int = 2) -> np.ndarray:
    """Zentriert den Sprite horizontal und setzt die Unterkante exakt auf (H - bottom_margin)."""
    h, w, _ = rgba.shape
    ys, xs = np.where(rgba[:, :, 3] > 0)
    if len(ys) == 0:
        return rgba

    min_x, max_x = int(xs.min()), int(xs.max())
    min_y, max_y = int(ys.min()), int(ys.max())
    crop = rgba[min_y : max_y + 1, min_x : max_x + 1]
    ch, cw, _ = crop.shape

    out = np.zeros_like(rgba)
    dst_x = (w - cw) // 2
    dst_y = (h - bottom_margin) - ch

    src_x0 = max(0, -dst_x)
    src_y0 = max(0, -dst_y)
    dst_x0 = max(0, dst_x)
    dst_y0 = max(0, dst_y)
    copy_w = min(cw - src_x0, w - dst_x0)
    copy_h = min(ch - src_y0, h - dst_y0)

    if copy_w > 0 and copy_h > 0:
        out[dst_y0 : dst_y0 + copy_h, dst_x0 : dst_x0 + copy_w] = crop[
            src_y0 : src_y0 + copy_h, src_x0 : src_x0 + copy_w
        ]
    return out


def center_crop_to_aspect(img: Image.Image, target_w: int, target_h: int) -> Image.Image:
    """Schneidet zentriert auf das Ziel-Seitenverhältnis zu, damit Kacheln quadratisch bleiben."""
    src_w, src_h = img.size
    src_ratio = src_w / src_h
    target_ratio = target_w / target_h

    if abs(src_ratio - target_ratio) < 1e-4:
        return img

    if src_ratio > target_ratio:
        new_w = round(src_h * target_ratio)
        left = (src_w - new_w) // 2
        box = (left, 0, left + new_w, src_h)
    else:
        new_h = round(src_w / target_ratio)
        top = (src_h - new_h) // 2
        box = (0, top, src_w, top + new_h)

    print(f"[INFO] Seitenverhältnis angepasst (Center-Crop): {src_w}x{src_h} -> {box[2]-box[0]}x{box[3]-box[1]}")
    return img.crop(box)


def process_background(
    input_path: Path,
    output_path: Path,
    bg_w: int,
    bg_h: int,
    palette_path: Optional[Path],
    fit: str,
    resample_mode: str,
    preview_scale: int,
) -> None:
    """Bereitet komplette 640x360-Raumhintergründe ohne Flood-Fill und ohne Fußpunkt-Shift auf."""
    raw_img = Image.open(input_path).convert("RGBA")

    # Eventuelle Rest-Transparenz sauber auf den STARLIGHTER-Outline-Anker (#141828) legen
    base = Image.new("RGBA", raw_img.size, (20, 24, 40, 255))
    base.alpha_composite(raw_img)

    if fit == "crop":
        base = center_crop_to_aspect(base, bg_w, bg_h)

    resampler = Image.Resampling.BOX if resample_mode == "box" else Image.Resampling.NEAREST
    resized = base.resize((bg_w, bg_h), resample=resampler)
    arr = np.array(resized)
    arr[:, :, 3] = 255

    palette = load_palette(palette_path)
    if palette is not None:
        arr = snap_to_palette(arr, palette)

    out_img = Image.fromarray(arr, mode="RGBA")
    output_path.parent.mkdir(parents=True, exist_ok=True)
    out_img.save(output_path)
    print(f"[OK] Hintergrund gespeichert: {output_path} ({bg_w}x{bg_h}, resample={resample_mode})")

    if preview_scale > 0:
        preview_path = output_path.with_suffix(".preview.png")
        preview_img = out_img.resize(
            (bg_w * preview_scale, bg_h * preview_scale),
            resample=Image.Resampling.NEAREST,
        )
        preview_img.save(preview_path)
        print(
            f"[OK] Hintergrund-Vorschau gespeichert: {preview_path} "
            f"({preview_img.size[0]}x{preview_img.size[1]}, {preview_scale}x Integer Scale)"
        )


def shift_frame_by_offset(rgba: np.ndarray, dx: int, dy: int) -> np.ndarray:
    """Verschiebt einen Frame um einen festen (dx, dy)-Offset ohne die Sheet-Baseline zu verzerren."""
    h, w, _ = rgba.shape
    out = np.zeros_like(rgba)
    src_x0 = max(0, -dx)
    src_y0 = max(0, -dy)
    dst_x0 = max(0, dx)
    dst_y0 = max(0, dy)
    copy_w = min(w - src_x0, w - dst_x0)
    copy_h = min(h - src_y0, h - dst_y0)
    if copy_w > 0 and copy_h > 0:
        out[dst_y0 : dst_y0 + copy_h, dst_x0 : dst_x0 + copy_w] = rgba[
            src_y0 : src_y0 + copy_h, src_x0 : src_x0 + copy_w
        ]
    return out


def process_sheet(
    input_path: Path,
    output_path: Path,
    cols: int,
    rows: int,
    cell_w: int,
    cell_h: int,
    tolerance: int,
    palette_path: Optional[Path],
    align_foot: bool,
    bottom_margin: int,
    gif_fps: int,
    gif_scale: int,
    resample_mode: str = "nearest",
    anchor_mode: str = "sheet",
    no_bob: bool = False,
) -> None:
    img = Image.open(input_path).convert("RGBA")
    src_w, src_h = img.size
    raw_cell_w = src_w / cols
    raw_cell_h = src_h / rows

    palette = load_palette(palette_path)
    bg_rgb = (255, 255, 255)
    resampler = Image.Resampling.BOX if resample_mode == "box" else Image.Resampling.NEAREST

    # Pass 1: Clean, downscale, binarize alpha, and snap palette for all cells
    raw_cells: List[Tuple[int, int, np.ndarray]] = []
    sheet_max_y = -1
    sheet_min_x = cell_w
    sheet_max_x = -1

    for r in range(rows):
        for c in range(cols):
            box = (
                round(c * raw_cell_w),
                round(r * raw_cell_h),
                round((c + 1) * raw_cell_w),
                round((r + 1) * raw_cell_h),
            )
            cell_img = img.crop(box)
            cell_arr = np.array(cell_img)

            cell_arr = edge_flood_fill_transparent(cell_arr, bg_rgb=bg_rgb, tolerance=tolerance)
            cell_arr = remove_light_fringe(cell_arr, bg_rgb=bg_rgb, fringe_tol=min(tolerance + 20, 90))

            clean_cell = Image.fromarray(cell_arr, mode="RGBA")
            small_cell = clean_cell.resize((cell_w, cell_h), resample=resampler)
            small_arr = np.array(small_cell)

            small_arr[:, :, 3] = np.where(small_arr[:, :, 3] >= 128, 255, 0).astype(np.uint8)
            small_arr[small_arr[:, :, 3] == 0, :3] = 0

            if palette is not None:
                small_arr = snap_to_palette(small_arr, palette)

            ys, xs = np.where(small_arr[:, :, 3] > 0)
            if len(ys) > 0:
                sheet_max_y = max(sheet_max_y, int(ys.max()))
                sheet_min_x = min(sheet_min_x, int(xs.min()))
                sheet_max_x = max(sheet_max_x, int(xs.max()))

            raw_cells.append((r, c, small_arr))

    # Pass 2: Apply footpoint alignment (default: unified sheet baseline to prevent unwanted hopping!)
    effective_anchor = "sheet" if no_bob else anchor_mode
    target_bottom = (cell_h - bottom_margin) - 1
    sheet_dy = (target_bottom - sheet_max_y) if sheet_max_y >= 0 else 0
    sheet_dx = ((cell_w - 1) // 2 - (sheet_min_x + sheet_max_x) // 2) if sheet_max_x >= sheet_min_x else 0

    frames: List[Image.Image] = []
    out_sheet = Image.new("RGBA", (cols * cell_w, rows * cell_h), (0, 0, 0, 0))

    for r, c, small_arr in raw_cells:
        if align_foot:
            if effective_anchor == "frame":
                small_arr = align_footpoint(small_arr, bottom_margin=bottom_margin)
            else:
                small_arr = shift_frame_by_offset(small_arr, sheet_dx, sheet_dy)

        frame_img = Image.fromarray(small_arr, mode="RGBA")
        frames.append(frame_img)
        out_sheet.paste(frame_img, (c * cell_w, r * cell_h))

    output_path.parent.mkdir(parents=True, exist_ok=True)
    out_sheet.save(output_path)
    print(
        f"[OK] Sprite-Sheet gespeichert: {output_path} "
        f"({out_sheet.size[0]}x{out_sheet.size[1]}, resample={resample_mode}, anchor={effective_anchor})"
    )

    if frames and gif_fps > 0:
        gif_path = output_path.with_suffix(".preview.gif")
        preview_frames = []
        bg_preview = Image.new("RGBA", (cell_w * gif_scale, cell_h * gif_scale), (28, 32, 46, 255))
        for f in frames:
            scaled = f.resize((cell_w * gif_scale, cell_h * gif_scale), resample=Image.Resampling.NEAREST)
            comp = bg_preview.copy()
            comp.alpha_composite(scaled)
            preview_frames.append(comp.convert("P", palette=Image.Palette.ADAPTIVE))

        duration_ms = max(20, round(1000 / gif_fps))
        preview_frames[0].save(
            gif_path,
            save_all=True,
            append_images=preview_frames[1:],
            duration=duration_ms,
            loop=0,
            disposal=2,
        )
        print(f"[OK] Vorschau-GIF gespeichert: {gif_path} ({gif_fps} FPS, {gif_scale}x)")


def main() -> None:
    parser = argparse.ArgumentParser(description="STARLIGHTER Pixel-Art Pipeline (Sprites & Hintergründe)")
    parser.add_argument("input", type=Path, help="Pfad zum Rohbild (z. B. assets/staging/walk.png)")
    parser.add_argument("output", type=Path, help="Zielpfad (z. B. assets/prod/player_walk.png)")
    parser.add_argument(
        "--mode",
        choices=["sprite", "background"],
        default="sprite",
        help="Verarbeitungsmodus: 'sprite' (Default) oder 'background' (640x360 Raum-Hintergrund)",
    )
    parser.add_argument("--palette", type=Path, default=None, help="Optional: Pfad zu JSON-Palette")

    # Optionen für --mode sprite
    parser.add_argument("--cols", type=int, default=None, help="[sprite] Anzahl Spalten im Sheet (Pflicht bei sprite)")
    parser.add_argument("--rows", type=int, default=1, help="[sprite] Anzahl Zeilen im Sheet (Default: 1)")
    parser.add_argument("--cell-w", type=int, default=48, help="[sprite] Ziel-Pixelbreite pro Zelle (Default: 48)")
    parser.add_argument("--cell-h", type=int, default=48, help="[sprite] Ziel-Pixelhöhe pro Zelle (Default: 48)")
    parser.add_argument("--tolerance", type=int, default=38, help="[sprite] Weiß-Toleranz für Flood-Fill (Default: 38)")
    parser.add_argument("--align-foot", action="store_true", help="[sprite] Richtet Unterkante am Fußpunkt aus")
    parser.add_argument(
        "--anchor-mode",
        choices=["sheet", "frame"],
        default="sheet",
        help="[sprite] Fußpunkt-Modus bei --align-foot: 'sheet' (Default: gemeinsame Sheet-Baseline ohne Hüpfen) oder 'frame' (jeder Frame einzeln)",
    )
    parser.add_argument(
        "--no-bob",
        action="store_true",
        help="[sprite] Erzwingt strikte gemeinsame Sheet-Baseline ohne Einzel-Frame-Versatz",
    )
    parser.add_argument("--bottom-margin", type=int, default=2, help="[sprite] Abstand zum unteren Zellrand (Default: 2)")
    parser.add_argument("--fps", type=int, default=12, help="[sprite] FPS für Vorschau-GIF (0 = deaktiviert)")
    parser.add_argument("--gif-scale", type=int, default=6, help="[sprite] Skalierungsfaktor für Vorschau-GIF")

    # Optionen für --mode background
    parser.add_argument("--bg-w", type=int, default=640, help="[background] Zielbreite (Default: 640)")
    parser.add_argument("--bg-h", type=int, default=360, help="[background] Zielhöhe (Default: 360)")
    parser.add_argument(
        "--fit",
        choices=["crop", "stretch"],
        default="crop",
        help="[background] 'crop' (Center-Crop auf 16:9, Default) oder 'stretch'",
    )
    parser.add_argument(
        "--resample",
        choices=["nearest", "box"],
        default="nearest",
        help="[sprite & background] Downscale-Filter: 'nearest' (Default) oder 'box' (Flächenmittelung vor Alpha-Binarisierung & Palette-Snap, ideal für Lineless-Sprites)",
    )
    parser.add_argument(
        "--preview-scale",
        type=int,
        default=3,
        help="[background] Integer-Faktor für .preview.png (Default: 3 -> 1920x1080, 0 = aus)",
    )

    args = parser.parse_args()

    if args.mode == "background":
        process_background(
            input_path=args.input,
            output_path=args.output,
            bg_w=args.bg_w,
            bg_h=args.bg_h,
            palette_path=args.palette,
            fit=args.fit,
            resample_mode=args.resample,
            preview_scale=args.preview_scale,
        )
    else:
        if args.cols is None or args.cols < 1:
            parser.error("Im Modus 'sprite' ist --cols (mindestens 1) erforderlich.")
        process_sheet(
            input_path=args.input,
            output_path=args.output,
            cols=args.cols,
            rows=args.rows,
            cell_w=args.cell_w,
            cell_h=args.cell_h,
            tolerance=args.tolerance,
            palette_path=args.palette,
            align_foot=args.align_foot,
            bottom_margin=args.bottom_margin,
            gif_fps=args.fps,
            gif_scale=args.gif_scale,
            resample_mode=args.resample,
            anchor_mode=args.anchor_mode,
            no_bob=args.no_bob,
        )


if __name__ == "__main__":
    main()
