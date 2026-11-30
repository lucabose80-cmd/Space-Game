import { drawGlow } from '../assets/pixelArt';
import type { DoorSide } from '../world/dungeonGen';

export interface DoorStateBounds {
  l: number; r: number; t: number; b: number; cx: number; cy: number;
}

/** Shared by gameplay and HD-lab context previews so review uses the real door graphics. */
export function drawDungeonDoorState(
  ctx: CanvasRenderingContext2D,
  bounds: DoorStateBounds,
  doors: Partial<Record<DoorSide, boolean>>,
  locked: boolean,
  time: number,
): void {
  const pulse = 0.5 + 0.5 * Math.sin(time * 5);
  const drawH = (x: number, y: number) => {
    if (locked) {
      ctx.fillStyle = 'rgba(42, 12, 22, 0.85)';
      ctx.fillRect(x - 16, y - 5, 32, 10);
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(x - 15, y - 3, 30, 2);
      ctx.fillRect(x - 15, y + 1, 30, 2);
      ctx.fillStyle = '#fff1f2';
      ctx.fillRect(x - 14, y - 2.5, 28, 0.8);
      ctx.fillRect(x - 14, y + 1.5, 28, 0.8);
      drawGlow(ctx, x, y, 26, '#fb7185', 0.42);
    } else {
      ctx.fillStyle = 'rgba(8, 30, 42, 0.85)';
      ctx.fillRect(x - 15, y - 5, 30, 10);
      ctx.fillStyle = '#38e8d4';
      ctx.fillRect(x - 13, y - 1.5, 26, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 10, y - 0.5, 20, 1);
      drawGlow(ctx, x, y, 24 + pulse * 4, '#38e8d4', 0.36);
    }
  };
  const drawV = (x: number, y: number) => {
    if (locked) {
      ctx.fillStyle = 'rgba(42, 12, 22, 0.85)';
      ctx.fillRect(x - 5, y - 18, 10, 36);
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(x - 3, y - 16, 2, 32);
      ctx.fillRect(x + 1, y - 16, 2, 32);
      ctx.fillStyle = '#fff1f2';
      ctx.fillRect(x - 2.5, y - 15, 0.8, 30);
      ctx.fillRect(x + 1.5, y - 15, 0.8, 30);
      drawGlow(ctx, x, y, 26, '#fb7185', 0.42);
    } else {
      ctx.fillStyle = 'rgba(8, 30, 42, 0.85)';
      ctx.fillRect(x - 5, y - 16, 10, 32);
      ctx.fillStyle = '#38e8d4';
      ctx.fillRect(x - 1.5, y - 14, 3, 28);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 0.5, y - 11, 1, 22);
      drawGlow(ctx, x, y, 24 + pulse * 4, '#38e8d4', 0.36);
    }
  };
  if (doors.north) drawH(bounds.cx, bounds.t - 6);
  if (doors.south) drawH(bounds.cx, bounds.b + 10);
  if (doors.west) drawV(bounds.l - 10, bounds.cy);
  if (doors.east) drawV(bounds.r + 10, bounds.cy);
}
