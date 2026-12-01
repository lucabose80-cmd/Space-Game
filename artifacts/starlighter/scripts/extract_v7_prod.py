#!/usr/bin/env python3
"""
STARLIGHTER V7 Crisp 1x1 Native Pixel Sheet Extractor (Reusable Pipeline).

Converts raw staging sheets from `assets/staging/` into production sprite strips
under `assets/prod/` using strict V7 quality rules:
- BFS white-background removal (characters/mobs/props) with lower-32% leg-gap cleanup
  so warm ivory ceramic domes (#f2ebd9) are NEVER eroded.
- RGB-distance dark-background removal (#181a24) for bright/ivory flat-pixel VFX smears.
- 2D connected components (reading-order sorted) with uniform sheet scaling.
- Per-cell MEDIAN-of-opaque-pixels downsampling (strict 1x1 pixel grid — zero BOX blur,
  zero 2x2 faux blocks, zero white halos).
- MEDIANCUT palette quantization (dither=NONE) with hard 0/255 alpha.

Usage:
  cd artifacts/starlighter
  uv run python scripts/extract_v7_prod.py
"""

from __future__ import annotations

from collections import deque
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
STAGING = ROOT / "assets/staging"
REFS = ROOT / "assets/refs"
PROD = ROOT / "assets/prod"


def flood_remove_white_bg(img: Image.Image, white_thresh: int = 236, clear_bottom_gaps: bool = True) -> np.ndarray:
    """Remove exterior pure-white background via BFS flood-fill while preserving ivory ceramic highlights."""
    rgba = np.array(img.convert("RGBA"), dtype=np.uint8)
    h, w = rgba.shape[:2]
    rgb = rgba[:, :, :3].astype(np.int16)
    is_white = (rgb[:, :, 0] >= white_thresh) & (rgb[:, :, 1] >= white_thresh) & (rgb[:, :, 2] >= white_thresh)

    bg = np.zeros((h, w), dtype=bool)
    q: deque[tuple[int, int]] = deque()
    for x in range(w):
        if is_white[0, x]:
            bg[0, x] = True
            q.append((0, x))
        if is_white[h - 1, x]:
            bg[h - 1, x] = True
            q.append((h - 1, x))
    for y in range(h):
        if is_white[y, 0] and not bg[y, 0]:
            bg[y, 0] = True
            q.append((y, 0))
        if is_white[y, w - 1] and not bg[y, w - 1]:
            bg[y, w - 1] = True
            q.append((y, w - 1))

    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not bg[ny, nx] and is_white[ny, nx]:
                bg[ny, nx] = True
                q.append((ny, nx))

    out = rgba.copy()
    out[bg, 3] = 0

    if clear_bottom_gaps:
        ys = np.where(out[:, :, 3] > 0)[0]
        if len(ys) > 0:
            y_min, y_max = int(ys.min()), int(ys.max())
            cut_y = int(y_min + (y_max - y_min) * 0.68)
            pure_white = (rgb[:, :, 0] >= 246) & (rgb[:, :, 1] >= 246) & (rgb[:, :, 2] >= 246)
            out[cut_y:, :, 3] = np.where(pure_white[cut_y:], 0, out[cut_y:, :, 3])

    alpha = out[:, :, 3] > 0
    padded = np.pad(alpha, 1, constant_values=False)
    touches_bg = (~padded[:-2, 1:-1]) | (~padded[2:, 1:-1]) | (~padded[1:-1, :-2]) | (~padded[1:-1, 2:])
    near_white_fringe = touches_bg & (rgb[:, :, 0] > 218) & (rgb[:, :, 1] > 218) & (rgb[:, :, 2] > 218)
    sat = rgb.max(axis=2) - rgb.min(axis=2)
    out[near_white_fringe & (sat < 14), 3] = 0
    return out


def remove_dark_bg(img: Image.Image, dist_thresh: float = 44.0) -> np.ndarray:
    """Remove solid dark #181a24 background cleanly for bright flat-pixel VFX sprites."""
    rgba = np.array(img.convert("RGBA"), dtype=np.uint8)
    rgb = rgba[:, :, :3].astype(np.float32)
    corners = np.concatenate([
        rgb[:12, :12].reshape(-1, 3),
        rgb[:12, -12:].reshape(-1, 3),
        rgb[-12:, :12].reshape(-1, 3),
        rgb[-12:, -12:].reshape(-1, 3),
    ], axis=0)
    bg_col = np.median(corners, axis=0)
    dist = np.linalg.norm(rgb - bg_col[None, None, :], axis=2)
    out = rgba.copy()
    out[dist < dist_thresh, 3] = 0
    return out


def find_components(alpha: np.ndarray, min_area: int = 80, merge_gap_x: int = 12, merge_gap_y: int = 12) -> list[tuple[int, int, int, int, int]]:
    """Find 2D connected component bounding boxes (x0, y0, x1, y1, area) and merge close fragments."""
    h, w = alpha.shape
    boxes: list[tuple[int, int, int, int, int]] = []
    step = 2 if max(h, w) > 600 else 1
    sm = alpha[::step, ::step]
    sh, sw = sm.shape
    vis = np.zeros((sh, sw), dtype=bool)
    for y in range(sh):
        for x in range(sw):
            if sm[y, x] and not vis[y, x]:
                q = deque([(y, x)])
                vis[y, x] = True
                x0 = x1 = x
                y0 = y1 = y
                cnt = 0
                while q:
                    cy, cx = q.popleft()
                    cnt += 1
                    if cx < x0: x0 = cx
                    if cx > x1: x1 = cx
                    if cy < y0: y0 = cy
                    if cy > y1: y1 = cy
                    for ny in (cy - 1, cy, cy + 1):
                        for nx in (cx - 1, cx, cx + 1):
                            if 0 <= ny < sh and 0 <= nx < sw and sm[ny, nx] and not vis[ny, nx]:
                                vis[ny, nx] = True
                                q.append((ny, nx))
                area = cnt * step * step
                if area >= min_area:
                    rx0 = max(0, x0 * step - step)
                    ry0 = max(0, y0 * step - step)
                    rx1 = min(w, (x1 + 1) * step + step)
                    ry1 = min(h, (y1 + 1) * step + step)
                    sub = alpha[ry0:ry1, rx0:rx1]
                    sy, sx = np.where(sub)
                    if len(sy) > 0:
                        boxes.append((
                            rx0 + int(sx.min()),
                            ry0 + int(sy.min()),
                            rx0 + int(sx.max()) + 1,
                            ry0 + int(sy.max()) + 1,
                            int(sub.sum()),
                        ))

    merged = True
    while merged:
        merged = False
        new_boxes: list[tuple[int, int, int, int, int]] = []
        used = [False] * len(boxes)
        for i in range(len(boxes)):
            if used[i]:
                continue
            ax0, ay0, ax1, ay1, aa = boxes[i]
            used[i] = True
            for j in range(i + 1, len(boxes)):
                if used[j]:
                    continue
                bx0, by0, bx1, by1, ba = boxes[j]
                if not (bx1 + merge_gap_x < ax0 or bx0 - merge_gap_x > ax1 or by1 + merge_gap_y < ay0 or by0 - merge_gap_y > ay1):
                    ax0, ay0 = min(ax0, bx0), min(ay0, by0)
                    ax1, ay1 = max(ax1, bx1), max(ay1, by1)
                    aa += ba
                    used[j] = True
                    merged = True
            new_boxes.append((ax0, ay0, ax1, ay1, aa))
        boxes = new_boxes
    return boxes


def sort_boxes_reading_order(boxes: list[tuple[int, int, int, int, int]]) -> list[tuple[int, int, int, int, int]]:
    """Sort bounding boxes top-to-bottom by row, then left-to-right."""
    if not boxes:
        return []
    avg_h = float(np.median([b[3] - b[1] for b in boxes]))
    rows: list[list[tuple[int, int, int, int, int]]] = []
    for b in sorted(boxes, key=lambda t: (t[1] + t[3]) * 0.5):
        cy = (b[1] + b[3]) * 0.5
        placed = False
        for row in rows:
            ry = float(np.mean([(r[1] + r[3]) * 0.5 for r in row]))
            if abs(cy - ry) < avg_h * 0.55:
                row.append(b)
                placed = True
                break
        if not placed:
            rows.append([b])
    out: list[tuple[int, int, int, int, int]] = []
    for row in rows:
        out.extend(sorted(row, key=lambda t: t[0]))
    return out


def crisp_median_downsample(crop: np.ndarray, dst_w: int, dst_h: int, alpha_cutoff: float = 0.36) -> np.ndarray:
    """Downsample RGBA crop to (dst_h, dst_w) using per-cell MEDIAN of opaque pixels (strict 1x1 pixel grid)."""
    src_h, src_w = crop.shape[:2]
    out = np.zeros((dst_h, dst_w, 4), dtype=np.uint8)
    for dy in range(dst_h):
        sy0 = int(round(dy * src_h / dst_h))
        sy1 = max(sy0 + 1, int(round((dy + 1) * src_h / dst_h)))
        for dx in range(dst_w):
            sx0 = int(round(dx * src_w / dst_w))
            sx1 = max(sx0 + 1, int(round((dx + 1) * src_w / dst_w)))
            cell = crop[sy0:sy1, sx0:sx1]
            opaque = cell[cell[:, :, 3] >= 128]
            cov = len(opaque) / max(1, cell.shape[0] * cell.shape[1])
            if cov >= alpha_cutoff and len(opaque) > 0:
                med = np.median(opaque[:, :3], axis=0)
                out[dy, dx, :3] = np.clip(np.round(med), 0, 255).astype(np.uint8)
                out[dy, dx, 3] = 255
    return out


def quantize_strip_rgba(strip: Image.Image, colors: int = 18) -> Image.Image:
    """Quantize opaque pixels via MEDIANCUT (dither=NONE) with strict binary 0/255 alpha."""
    arr = np.array(strip.convert("RGBA"), dtype=np.uint8)
    alpha = arr[:, :, 3] >= 128
    if not alpha.any():
        return strip
    rgb = Image.fromarray(arr[:, :, :3], mode="RGB")
    q = rgb.quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")
    q_arr = np.array(q, dtype=np.uint8)
    out = np.zeros_like(arr)
    out[alpha, :3] = q_arr[alpha]
    out[alpha, 3] = 255
    return Image.fromarray(out, mode="RGBA")


def pack_frames_to_strip(
    frames: list[np.ndarray],
    cell_w: int,
    cell_h: int,
    foot_y: int,
    center_mode: str = "bottom",
    y_offsets: list[int] | None = None,
    x_offsets: list[int] | None = None,
    colors: int = 18,
) -> Image.Image:
    """Pack extracted pixel frames cleanly into a horizontal sprite strip."""
    n = len(frames)
    strip = Image.new("RGBA", (n * cell_w, cell_h), (0, 0, 0, 0))
    for i, fr in enumerate(frames):
        fh, fw = fr.shape[:2]
        fr_img = Image.fromarray(fr, mode="RGBA")
        ox = x_offsets[i] if x_offsets else 0
        oy = y_offsets[i] if y_offsets else 0
        if center_mode == "bottom":
            px = i * cell_w + (cell_w - fw) // 2 + ox
            py = foot_y - fh + oy
        else:
            px = i * cell_w + (cell_w - fw) // 2 + ox
            py = (cell_h - fh) // 2 + oy
        strip.alpha_composite(
            fr_img,
            (max(i * cell_w, min((i + 1) * cell_w - fw, px)), max(0, min(cell_h - fh, py))),
        )
    return quantize_strip_rgba(strip, colors=colors)


def make_bot_idle_strip(raw_path: Path, target_h: int = 34, cell_w: int = 64, cell_h: int = 64, foot_y: int = 62) -> Image.Image:
    """Build a 6-frame Retro-Bot idle strip (subtle 1px upper breath + bio-mint eye blink) from a single master sprite."""
    rgba = flood_remove_white_bg(Image.open(raw_path))
    ys, xs = np.where(rgba[:, :, 3] > 0)
    crop = rgba[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    sh, sw = crop.shape[:2]
    dst_h = target_h
    dst_w = max(1, int(round(sw * dst_h / sh)))
    base = crisp_median_downsample(crop, dst_w, dst_h)

    breath = np.zeros_like(base)
    split_y = int(round(dst_h * 0.68))
    breath[split_y:, :] = base[split_y:, :]
    upper = base[:split_y, :]
    for y in range(split_y):
        ty = y + 1
        if ty < dst_h:
            mask = upper[y, :, 3] > 0
            breath[ty, mask] = upper[y, mask]

    blink = base.copy()
    head_lim = int(round(dst_h * 0.60))
    rgb = blink[:head_lim, :, :3].astype(np.int16)
    a_ok = blink[:head_lim, :, 3] > 0
    is_mint_eye = a_ok & (rgb[:, :, 1] > 165) & (rgb[:, :, 1] - rgb[:, :, 0] > 40) & (rgb[:, :, 2] > 130)
    eye_ys, eye_xs = np.where(is_mint_eye)
    if len(eye_ys) > 0:
        ey0, ey1 = max(0, int(eye_ys.min()) - 2), min(head_lim, int(eye_ys.max()) + 3)
        ex0, ex1 = max(0, int(eye_xs.min()) - 2), min(dst_w, int(eye_xs.max()) + 3)
        patch = blink[ey0:ey1, ex0:ex1]
        dark_mask = (patch[:, :, 3] > 0) & (patch[:, :, 0] < 85) & (patch[:, :, 1] < 95)
        screen_col = np.median(patch[dark_mask, :3], axis=0).astype(np.uint8) if dark_mask.any() else np.array([42, 62, 64], dtype=np.uint8)
        mid_y = int(round(np.mean(eye_ys)))
        for ey, ex in zip(eye_ys, eye_xs):
            if ey != mid_y:
                blink[ey, ex, :3] = screen_col

    return pack_frames_to_strip([base, breath, base, base, blink, base], cell_w, cell_h, foot_y, colors=18)


def extract_uniform_strip(
    raw_path: Path,
    expected_frames: int,
    target_h: int,
    cell_w: int,
    cell_h: int,
    foot_y: int,
    select_indices: list[int] | None = None,
    ref_frame_idx: int | None = None,
    preserve_bob: bool = True,
    colors: int = 18,
    min_area: int = 400,
    merge_gap: int = 14,
) -> Image.Image:
    """Extract a uniformly scaled horizontal animation strip from a pure-white background sheet."""
    rgba = flood_remove_white_bg(Image.open(raw_path))
    boxes = sort_boxes_reading_order(
        find_components(rgba[:, :, 3] > 0, min_area=min_area, merge_gap_x=merge_gap, merge_gap_y=merge_gap)
    )
    if select_indices is not None:
        boxes = [boxes[i] for i in select_indices]
    assert len(boxes) == expected_frames, f"{raw_path.name}: expected {expected_frames} frames, got {len(boxes)}"

    heights = [b[3] - b[1] for b in boxes]
    ref_h = float(heights[ref_frame_idx]) if ref_frame_idx is not None else float(np.median(heights))
    scale = target_h / ref_h
    med_bot = float(np.median([b[3] for b in boxes]))

    frames: list[np.ndarray] = []
    y_offsets: list[int] = []
    for (x0, y0, x1, y1, _) in boxes:
        crop = rgba[y0:y1, x0:x1]
        sh, sw = crop.shape[:2]
        dw = max(1, int(round(sw * scale)))
        dh = max(1, int(round(sh * scale)))
        if dw > cell_w - 2:
            k = (cell_w - 2) / dw
            dw = cell_w - 2
            dh = max(1, int(round(dh * k)))
        if dh > cell_h - 4:
            k = (cell_h - 4) / dh
            dh = cell_h - 4
            dw = max(1, int(round(dw * k)))
        frames.append(crisp_median_downsample(crop, dw, dh))
        y_offsets.append(max(-2, min(1, int(round((y1 - med_bot) * scale)))) if preserve_bob else 0)

    return pack_frames_to_strip(frames, cell_w, cell_h, foot_y, y_offsets=y_offsets, colors=colors)


def bake_directional_slash_variants(sheet_path: Path, cell_size: int, frames: int) -> None:
    """Generate lossless 90-degree integer-pixel down/up variants from a right-facing square VFX strip."""
    src = Image.open(sheet_path).convert("RGBA")
    down = Image.new("RGBA", src.size, (0, 0, 0, 0))
    up = Image.new("RGBA", src.size, (0, 0, 0, 0))
    for i in range(frames):
        cell = src.crop((i * cell_size, 0, (i + 1) * cell_size, cell_size))
        down.paste(cell.transpose(Image.Transpose.ROTATE_270), (i * cell_size, 0))
        up.paste(cell.transpose(Image.Transpose.ROTATE_90), (i * cell_size, 0))
    down.save(sheet_path.with_name(f"{sheet_path.stem}_down.png"), optimize=True)
    up.save(sheet_path.with_name(f"{sheet_path.stem}_up.png"), optimize=True)


if __name__ == "__main__":
    print("STARLIGHTER V7 Pixel Extractor Library ready.")
    print(f"Style anchors: {REFS}")
    print(f"Staging input: {STAGING}")
    print(f"Prod output:   {PROD}")
