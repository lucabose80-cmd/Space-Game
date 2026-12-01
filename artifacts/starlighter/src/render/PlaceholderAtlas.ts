import captainPalette from '../../data/palettes/captain.json';
import corvettePalette from '../../data/palettes/sector1_corvette.json';
import { WORLD_HEIGHT, WORLD_WIDTH, type RoomGeometry } from '../core/types.ts';

// Strictly palette-locked colors from captain.json & warm sector1_corvette.json (#141828 outline anchor, NO #000000)
const CAP = {
  outline: captainPalette.colors[0],      // #141828
  suitDark: captainPalette.colors[1],     // #232940
  suitMid: captainPalette.colors[2],      // #3a4259
  suitLight: captainPalette.colors[3],    // #5c6680
  orgShadow: captainPalette.colors[4],    // #8b451e
  orgDark: captainPalette.colors[5],      // #c95b22
  orgMid: captainPalette.colors[6],       // #ef8633
  orgHigh: captainPalette.colors[7],      // #f7b45c
  brassDark: captainPalette.colors[8],    // #7a5828
  brassMid: captainPalette.colors[9],     // #b88a3b
  brassHigh: captainPalette.colors[10],   // #e5c165
  visorDark: captainPalette.colors[11],   // #185e6b
  visorMid: captainPalette.colors[12],    // #2ca6b5
  visorBright: captainPalette.colors[13], // #6be3eb
  visorSpec: captainPalette.colors[14],   // #d9fcff
};

const SEC = {
  outline: corvettePalette.colors[0],  // #141828
  abyss: corvettePalette.colors[1],    // #1e2130
  slate1: corvettePalette.colors[2],   // #2c2934
  slate2: corvettePalette.colors[3],   // #3c353d
  slate3: corvettePalette.colors[4],   // #4d4346
  slate4: corvettePalette.colors[5],   // #5f5350
  slate5: corvettePalette.colors[6],   // #73665d
  bronze1: corvettePalette.colors[7],  // #362e30
  bronze2: corvettePalette.colors[8],  // #493d39
  bronze3: corvettePalette.colors[9],  // #5d4d44
  bronze4: corvettePalette.colors[10], // #725f51
  bronze5: corvettePalette.colors[11], // #897461
  rust1: corvettePalette.colors[12],   // #4f382e
  rust2: corvettePalette.colors[13],   // #6b4938
  rust3: corvettePalette.colors[14],   // #8a5d42
  rust4: corvettePalette.colors[15],   // #a8754f
  amber1: corvettePalette.colors[16],  // #8a4f25
  amber2: corvettePalette.colors[17],  // #c97a32
  amber3: corvettePalette.colors[18],  // #f2ad4b
  amber4: corvettePalette.colors[19],  // #ffe08c
  bio1: corvettePalette.colors[20],    // #19383c
  bio2: corvettePalette.colors[21],    // #235254
  bio3: corvettePalette.colors[22],    // #2f726f
  bio4: corvettePalette.colors[23],    // #469c8f
  bio5: corvettePalette.colors[24],    // #75ccb8
  bio6: corvettePalette.colors[25],    // #b8efe0
  warn1: corvettePalette.colors[26],   // #9c4138
  warn2: corvettePalette.colors[27],   // #d96c52
};

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [canvas, ctx];
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function outlinedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  outline = CAP.outline,
): void {
  px(ctx, x, y, w, h, outline);
  if (w > 2 && h > 2) {
    px(ctx, x + 1, y + 1, w - 2, h - 2, fill);
  }
}

/**
 * Draws the Chibi-proportioned anonymous salvage Captain (46px tall x 32px wide inside a 64x64 cell, foot at y = 62).
 * Oversized round helmet (~44% height) with opaque blue-teal visor, chunky orange-charcoal suit, prominent backpack.
 */
function drawCaptainChibiFrame(
  ctx: CanvasRenderingContext2D,
  ox: number,
  dir: 'down' | 'up' | 'right',
  action: 'idle' | 'walk' | 'dash' | 'attack' | 'shield',
  frame: number,
): void {
  const bob =
    action === 'idle'
      ? (frame === 1 || frame === 2 ? -1 : 0)
      : action === 'walk'
        ? (frame % 3 === 1 ? -2 : frame % 3 === 2 ? -1 : 0)
        : action === 'dash'
          ? -3
          : 0;
  const lean = action === 'dash' ? (dir === 'right' ? 4 : 0) : action === 'attack' && frame >= 2 && frame <= 4 ? (dir === 'right' ? 3 : 0) : 0;
  const cx = ox + 32 + lean;
  const footY = 62;
  const legCycle = action === 'walk' ? [-3, -1, 1, 3, 1, -1][frame % 6] : action === 'dash' ? 4 : 0;

  // Dash thruster plume
  if (action === 'dash') {
    const flameLen = 9 + (frame % 3) * 3;
    const fx = dir === 'right' ? cx - 18 - flameLen : cx - 5;
    const fy = dir === 'up' ? footY - 12 : footY - 26;
    px(ctx, fx, fy, dir === 'right' ? flameLen : 10, dir === 'right' ? 8 : flameLen, CAP.visorMid);
    px(ctx, fx + 1, fy + 1, dir === 'right' ? Math.max(3, flameLen - 2) : 8, dir === 'right' ? 6 : Math.max(3, flameLen - 2), CAP.visorBright);
    px(ctx, fx + 2, fy + 2, 3, 3, CAP.visorSpec);
  }

  // Chunky boots
  if (dir === 'right') {
    outlinedRect(ctx, cx - 7 - legCycle, footY - 12 + bob, 9, 12, CAP.suitDark);
    px(ctx, cx - 6 - legCycle, footY - 4 + bob, 7, 3, CAP.orgDark);
    outlinedRect(ctx, cx - 1 + legCycle, footY - 12 + bob, 10, 12, CAP.suitMid);
    px(ctx, cx + legCycle, footY - 4 + bob, 8, 3, CAP.orgMid);
  } else {
    const lLift = action === 'walk' && frame < 3 ? -2 : 0;
    const rLift = action === 'walk' && frame >= 3 ? -2 : 0;
    outlinedRect(ctx, cx - 10, footY - 12 + bob + lLift, 9, 12, CAP.suitMid);
    px(ctx, cx - 9, footY - 4 + bob + lLift, 7, 3, CAP.orgMid);
    outlinedRect(ctx, cx + 1, footY - 12 + bob + rLift, 9, 12, CAP.suitMid);
    px(ctx, cx + 2, footY - 4 + bob + rLift, 7, 3, CAP.orgMid);
  }

  // Prominent backpack/jetpack
  if (dir === 'right') {
    outlinedRect(ctx, cx - 17, footY - 30 + bob, 10, 16, CAP.orgDark);
    px(ctx, cx - 16, footY - 29 + bob, 8, 5, CAP.orgMid);
    px(ctx, cx - 15, footY - 22 + bob, 5, 4, CAP.brassMid);
    px(ctx, cx - 15, footY - 16 + bob, 5, 3, CAP.suitLight);
  }

  // Compact chunky torso
  const torsoW = dir === 'right' ? 18 : 22;
  const torsoX = cx - Math.floor(torsoW / 2);
  const torsoY = footY - 27 + bob;
  outlinedRect(ctx, torsoX, torsoY, torsoW, 17, CAP.orgMid);
  px(ctx, torsoX + 1, torsoY + 1, torsoW - 2, 4, CAP.orgHigh);
  px(ctx, torsoX + 1, torsoY + 11, torsoW - 2, 5, CAP.orgDark);
  px(ctx, torsoX + 1, torsoY + 9, torsoW - 2, 4, CAP.brassMid);
  px(ctx, cx - 3, torsoY + 9, 6, 4, CAP.brassHigh);

  if (dir === 'up') {
    outlinedRect(ctx, cx - 9, torsoY, 18, 15, CAP.orgDark);
    px(ctx, cx - 8, torsoY + 1, 16, 5, CAP.orgMid);
    px(ctx, cx - 6, torsoY + 6, 5, 5, CAP.brassMid);
    px(ctx, cx + 1, torsoY + 6, 5, 5, CAP.brassMid);
  }

  // Arms
  const armSwing = action === 'attack' ? (frame < 2 ? -4 : frame < 5 ? 7 : 2) : action === 'shield' ? 4 : Math.round(legCycle * 0.6);
  if (dir === 'right') {
    outlinedRect(ctx, cx + 3 + Math.max(0, armSwing), torsoY + 3, 9, 10, CAP.orgDark);
    px(ctx, cx + 4 + Math.max(0, armSwing), torsoY + 9, 7, 3, CAP.suitMid);
    px(ctx, cx + 4 + Math.max(0, armSwing), torsoY + 7, 7, 2, CAP.brassHigh);
  } else {
    outlinedRect(ctx, torsoX - 5, torsoY + 3 - Math.floor(armSwing / 2), 7, 11, CAP.orgDark);
    outlinedRect(ctx, torsoX + torsoW - 2, torsoY + 3 + Math.floor(armSwing / 2), 7, 11, CAP.orgMid);
  }

  // Oversized round Chibi Helmet (~21px tall = ~45% of 46px height!)
  const headW = 24;
  const headH = 21;
  const headX = cx - 12;
  const headY = torsoY - 19;
  px(ctx, headX + 3, headY, headW - 6, headH, CAP.outline);
  px(ctx, headX + 1, headY + 2, headW - 2, headH - 4, CAP.outline);
  px(ctx, headX, headY + 4, headW, headH - 8, CAP.outline);

  px(ctx, headX + 3, headY + 2, headW - 6, headH - 4, CAP.orgMid);
  px(ctx, headX + 2, headY + 4, headW - 4, headH - 8, CAP.orgMid);
  px(ctx, headX + 4, headY + 2, headW - 8, 5, CAP.orgHigh);
  px(ctx, headX + 3, headY + headH - 5, headW - 6, 3, CAP.orgShadow);

  // Large opaque blue-teal glass visor (NO face/eyes/skin/hair!)
  if (dir === 'down') {
    outlinedRect(ctx, headX + 3, headY + 5, 18, 13, CAP.visorMid);
    px(ctx, headX + 5, headY + 6, 14, 5, CAP.visorBright);
    px(ctx, headX + 11, headY + 6, 5, 3, CAP.visorSpec);
    px(ctx, headX + 4, headY + 13, 16, 4, CAP.visorDark);
  } else if (dir === 'right') {
    outlinedRect(ctx, headX + 7, headY + 5, 16, 13, CAP.visorMid);
    px(ctx, headX + 9, headY + 6, 12, 5, CAP.visorBright);
    px(ctx, headX + 14, headY + 6, 5, 3, CAP.visorSpec);
    px(ctx, headX + 8, headY + 13, 14, 4, CAP.visorDark);
  } else {
    px(ctx, headX + 1, headY + 7, 3, 6, CAP.brassMid);
    px(ctx, headX + headW - 4, headY + 7, 3, 6, CAP.brassMid);
  }
}

function generateCaptainSheet(
  dir: 'down' | 'up' | 'right',
  action: 'idle' | 'walk' | 'dash' | 'attack' | 'shield',
  frames: number,
): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(frames * 64, 64);
  for (let i = 0; i < frames; i++) {
    drawCaptainChibiFrame(ctx, i * 64, dir, action, i);
  }
  return canvas;
}

function generatePlasmaSlashSheet(dir: 'right' | 'down' | 'up'): HTMLCanvasElement {
  const frames = 5;
  const size = 96;
  const [canvas, ctx] = makeCanvas(frames * size, size);

  for (let f = 0; f < frames; f++) {
    const ox = f * size;
    const cx = ox + 48;
    const cy = 48;
    const alpha = f === 4 ? 0.45 : f === 3 ? 0.78 : 1.0;
    ctx.save();
    ctx.globalAlpha = alpha;

    const startAngle = dir === 'right' ? -1.15 : dir === 'down' ? 0.42 : -2.72;
    const sweep = 2.3;
    const progress = (f + 1) / frames;
    const segStart = startAngle + (f >= 3 ? (f - 2) * 0.55 : 0);
    const segEnd = startAngle + sweep * Math.min(1, progress * 1.18);
    const outerR = f === 1 || f === 2 ? 36 : 31;
    const thickness = f === 1 || f === 2 ? 12 : f === 0 ? 8 : 5;

    for (let y = -42; y <= 42; y++) {
      for (let x = -42; x <= 42; x++) {
        const r = Math.hypot(x, y);
        if (r < outerR - thickness || r > outerR) continue;
        let a = Math.atan2(y, x);
        while (a < startAngle - Math.PI) a += Math.PI * 2;
        while (a > startAngle + Math.PI) a -= Math.PI * 2;
        if (a < segStart || a > segEnd) continue;

        const isEdge = r > outerR - 2 || r < outerR - thickness + 1.5;
        const isCore = r > outerR - thickness * 0.6 && r < outerR - 3;
        ctx.fillStyle = isEdge ? CAP.visorDark : isCore ? CAP.visorSpec : CAP.visorBright;
        ctx.fillRect(cx + x, cy + y, 1, 1);
      }
    }
    ctx.restore();
  }
  return canvas;
}

function generateHeavySlashSheet(dir: 'right' | 'down' | 'up'): HTMLCanvasElement {
  const frames = 6;
  const size = 128;
  const [canvas, ctx] = makeCanvas(frames * size, size);

  for (let f = 0; f < frames; f++) {
    const ox = f * size;
    const cx = ox + 64;
    const cy = 64;
    const alpha = f === 5 ? 0.35 : f === 4 ? 0.68 : 1.0;
    ctx.save();
    ctx.globalAlpha = alpha;

    // Massive sweeping 180-degree heavy gravity greatsword smear arc!
    const startAngle = dir === 'right' ? -1.58 : dir === 'down' ? 0.0 : -3.14;
    const sweep = 3.16;
    const progress = (f + 1) / frames;
    const segStart = startAngle + (f >= 3 ? (f - 2) * 0.72 : 0);
    const segEnd = startAngle + sweep * Math.min(1, progress * 1.32);
    const outerR = f === 1 || f === 2 ? 54 : 49;
    const thickness = f === 1 || f === 2 ? 20 : f === 0 ? 14 : 9;

    for (let y = -58; y <= 58; y++) {
      for (let x = -58; x <= 58; x++) {
        const r = Math.hypot(x, y);
        if (r < outerR - thickness || r > outerR) continue;
        let a = Math.atan2(y, x);
        while (a < startAngle - Math.PI) a += Math.PI * 2;
        while (a > startAngle + Math.PI) a -= Math.PI * 2;
        if (a < segStart || a > segEnd) continue;

        const isOuter = r > outerR - 3;
        const isCore = r > outerR - thickness * 0.62 && r < outerR - 4;
        ctx.fillStyle = isOuter ? SEC.amber2 : isCore ? '#ffffff' : SEC.amber3;
        ctx.fillRect(cx + x, cy + y, 1, 1);
      }
    }
    ctx.restore();
  }
  return canvas;
}

export function generateWeaponLayerCanvas(
  kind:
    | 'plasma_ready'
    | 'plasma_swing'
    | 'heavy_shouldered'
    | 'heavy_windup'
    | 'heavy_swing'
    | 'heavy_recovery'
    | 'shield_held',
): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(64, 64);

  if (kind === 'plasma_ready') {
    // Sleek lineless cyan plasma blade held ready at side (pointing forward-down)
    px(ctx, 26, 36, 4, 5, CAP.brassMid);
    px(ctx, 27, 35, 3, 2, CAP.brassHigh);
    for (let i = 0; i < 14; i++) {
      px(ctx, 30 + i, 37 + Math.floor(i * 0.25), 3, 3, CAP.visorMid);
      px(ctx, 30 + i, 38 + Math.floor(i * 0.25), 2, 1, CAP.visorSpec);
    }
  } else if (kind === 'plasma_swing') {
    // Extended forward plasma slash lunge
    px(ctx, 30, 32, 5, 4, CAP.brassHigh);
    for (let i = 0; i < 20; i++) {
      px(ctx, 35 + i, 31 - Math.floor(i * 0.15), 3, 4, CAP.visorBright);
      px(ctx, 36 + i, 32 - Math.floor(i * 0.15), 2, 2, '#ffffff');
    }
  } else if (kind === 'heavy_shouldered') {
    // Massive Gravity Greatsword visibly resting across Captain's shoulder!
    // Broad hilt near chest
    px(ctx, 26, 32, 7, 4, CAP.brassMid);
    px(ctx, 28, 31, 4, 2, CAP.brassHigh);
    // Heavy broad diagonal slate-and-amber blade extending back-up over shoulder
    for (let i = 0; i < 24; i++) {
      const bx = 24 - Math.floor(i * 0.72);
      const by = 30 - Math.floor(i * 0.92);
      px(ctx, bx, by, 7, 5, SEC.slate4);
      px(ctx, bx + 1, by + 1, 5, 3, '#8894a8');
      px(ctx, bx + 2, by + 2, 2, 2, SEC.amber3);
    }
  } else if (kind === 'heavy_windup') {
    // Hoisted HIGH behind shoulder for unmistakable heavy telegraph!
    px(ctx, 20, 22, 6, 4, CAP.brassHigh);
    for (let i = 0; i < 28; i++) {
      const bx = 18 - Math.floor(i * 0.35);
      const by = 20 - Math.floor(i * 0.75);
      px(ctx, bx, by, 8, 5, SEC.slate4);
      px(ctx, bx + 1, by + 1, 6, 3, SEC.amber3);
      px(ctx, bx + 2, by + 1, 3, 2, '#ffe08c');
    }
  } else if (kind === 'heavy_swing') {
    // Massive horizontal cleave extending far forward
    px(ctx, 28, 34, 6, 5, CAP.brassHigh);
    for (let i = 0; i < 28; i++) {
      px(ctx, 34 + i, 32, 3, 9, SEC.slate5);
      px(ctx, 34 + i, 34, 3, 5, SEC.amber3);
      px(ctx, 35 + i, 35, 2, 2, '#ffffff');
    }
  } else if (kind === 'heavy_recovery') {
    // Heavy blade planted low forward in follow-through
    px(ctx, 30, 40, 6, 4, CAP.brassMid);
    for (let i = 0; i < 22; i++) {
      const bx = 34 + Math.floor(i * 0.85);
      const by = 42 + Math.floor(i * 0.55);
      px(ctx, bx, by, 6, 5, SEC.slate4);
      px(ctx, bx + 1, by + 1, 4, 3, SEC.amber2);
    }
  } else if (kind === 'shield_held') {
    // Visible glowing blue-cyan energy shield raised directly in front of Captain
    px(ctx, 38, 18, 8, 28, CAP.visorDark);
    px(ctx, 40, 20, 6, 24, CAP.visorMid);
    px(ctx, 42, 22, 4, 20, CAP.visorBright);
    px(ctx, 43, 25, 2, 14, CAP.visorSpec);
    // Brass projector boss
    px(ctx, 39, 29, 4, 6, CAP.brassHigh);
  }

  return canvas;
}

function generateDashDustSheet(): HTMLCanvasElement {
  const frames = 5;
  const size = 48;
  const [canvas, ctx] = makeCanvas(frames * size, size);
  for (let f = 0; f < frames; f++) {
    const ox = f * size;
    const spread = 4 + f * 4;
    const r = Math.max(2, 8 - f);
    const puffs = [
      { x: 24 - spread, y: 36 - f },
      { x: 24 + spread - 3, y: 38 - Math.floor(f * 0.5) },
      { x: 24, y: 32 - f * 2 },
    ];
    for (const puff of puffs) {
      px(ctx, ox + puff.x - r, puff.y - r, r * 2, r * 2, f < 2 ? CAP.visorBright : SEC.bronze5);
      if (r > 3) {
        px(ctx, ox + puff.x - r + 1, puff.y - r + 1, r, r, f < 2 ? CAP.visorSpec : SEC.amber4);
      }
    }
  }
  return canvas;
}

function generateFootDustSheet(): HTMLCanvasElement {
  const frames = 4;
  const size = 24;
  const [canvas, ctx] = makeCanvas(frames * size, size);
  for (let f = 0; f < frames; f++) {
    const ox = f * size;
    const spread = 2 + f * 2;
    const w = Math.max(2, 6 - f);
    const h = Math.max(2, 4 - Math.floor(f * 0.6));
    const col = f < 2 ? '#d8cfc0' : '#9c8f80';
    px(ctx, ox + 12 - spread - w, 17 - f, w, h, col);
    px(ctx, ox + 12 + spread, 18 - Math.floor(f * 0.5), Math.max(2, w - 1), h, col);
    if (f < 2) {
      px(ctx, ox + 10, 15 - f, 4, 2, '#efe9dc');
    }
  }
  return canvas;
}

function generateShieldOverlaySheet(): HTMLCanvasElement {
  const frames = 4;
  const size = 64;
  const [canvas, ctx] = makeCanvas(frames * size, size);
  for (let f = 0; f < frames; f++) {
    const ox = f * size;
    const cx = ox + 32;
    const cy = 32;
    const r = 26 + (f % 2);
    for (let y = -28; y <= 28; y++) {
      for (let x = -28; x <= 28; x++) {
        const d = Math.hypot(x, y);
        if (d <= r && d >= r - 2.6) {
          ctx.fillStyle = d >= r - 1.1 ? CAP.visorSpec : CAP.visorBright;
          ctx.fillRect(cx + x, cy + y, 1, 1);
        } else if (d < r - 2.6 && (x + y + f * 2) % 7 === 0) {
          ctx.fillStyle = CAP.visorMid;
          ctx.fillRect(cx + x, cy + y, 1, 1);
        }
      }
    }
  }
  return canvas;
}

function generateCrawlerSheet(phase: 'idle' | 'move' | 'telegraph' | 'attack' | 'death', frames: number): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(frames * 64, 64);
  for (let f = 0; f < frames; f++) {
    const ox = f * 64;
    const cx = ox + 32;
    const footY = 62;

    if (phase === 'death') {
      const w = Math.max(12, 34 - f * 3);
      const h = Math.max(6, 22 - f * 3);
      outlinedRect(ctx, cx - Math.floor(w / 2), footY - h, w, h, f % 2 === 0 ? SEC.bio4 : SEC.bronze2, SEC.outline);
      px(ctx, cx - 6 - f * 2, footY - 6 - (f % 2) * 4, 4, 4, SEC.bio5);
      px(ctx, cx + 5 + f * 2, footY - 7 - (f % 3) * 3, 4, 4, SEC.amber3);
      continue;
    }

    const bob = phase === 'move' ? (f % 2 === 0 ? -2 : 0) : phase === 'telegraph' ? -4 - f : phase === 'attack' ? -1 : f % 2;
    const lunge = phase === 'attack' ? 6 : phase === 'telegraph' ? -4 : 0;
    const bodyX = cx + lunge;
    const legShift = phase === 'move' ? (f % 2 === 0 ? 3 : -3) : 0;

    for (const offset of [-14, -5, 4, 13]) {
      const lx = bodyX + offset + (offset < 0 ? legShift : -legShift);
      outlinedRect(ctx, lx - 3, footY - 16 + Math.floor(bob * 0.4), 6, 16, SEC.slate3, SEC.outline);
      px(ctx, lx - 2, footY - 6, 4, 4, SEC.rust3);
    }

    const carY = footY - 38 + bob;
    outlinedRect(ctx, bodyX - 18, carY, 36, 24, SEC.rust2, SEC.outline);
    px(ctx, bodyX - 16, carY + 2, 32, 6, SEC.rust3);
    px(ctx, bodyX - 14, carY + 10, 26, 8, SEC.bronze2);

    const orbColor = phase === 'telegraph' ? (f % 2 === 0 ? SEC.warn2 : CAP.visorSpec) : SEC.bio5;
    outlinedRect(ctx, bodyX - 10, carY + 4, 8, 8, orbColor, SEC.outline);
    outlinedRect(ctx, bodyX + 2, carY + 6, 8, 8, orbColor, SEC.outline);
    outlinedRect(ctx, bodyX - 2, carY - 3, 8, 7, orbColor, SEC.outline);

    const jawOpen = phase === 'attack' ? 4 : phase === 'telegraph' ? 2 : 0;
    outlinedRect(ctx, bodyX + 14, carY + 14 - jawOpen, 7, 4, SEC.amber3, SEC.outline);
    outlinedRect(ctx, bodyX + 14, carY + 19 + jawOpen, 7, 4, SEC.amber2, SEC.outline);
  }
  return canvas;
}

function generateCrateSheet(variant: 'intact' | 'damaged' | 'break'): HTMLCanvasElement {
  const frames = variant === 'break' ? 4 : 1;
  const size = 40;
  const [canvas, ctx] = makeCanvas(frames * size, size);

  for (let f = 0; f < frames; f++) {
    const ox = f * size;
    if (variant === 'break') {
      const spread = 3 + f * 4;
      const chunks = [
        { x: 12 - spread, y: 22 - f, w: 8, h: 6, c: SEC.rust3 },
        { x: 22 + spread, y: 20 - f, w: 8, h: 6, c: SEC.amber2 },
        { x: 16, y: 28 + Math.min(5, f * 2), w: 9, h: 5, c: SEC.slate3 },
      ];
      for (const ch of chunks) {
        outlinedRect(ctx, ox + ch.x, ch.y, ch.w, ch.h, ch.c, SEC.outline);
      }
      continue;
    }

    // 3/4 top-down chunky bronze-and-timber salvage crate (40x40)
    outlinedRect(ctx, ox + 5, 8, 30, 30, SEC.rust2, SEC.outline);
    px(ctx, ox + 6, 9, 28, 12, SEC.rust4);
    px(ctx, ox + 6, 21, 28, 2, SEC.outline);
    px(ctx, ox + 6, 23, 28, 14, SEC.rust1);
    // Corner bronze brackets + glowing bio-latch
    px(ctx, ox + 6, 9, 5, 5, SEC.amber2);
    px(ctx, ox + 29, 9, 5, 5, SEC.amber2);
    px(ctx, ox + 6, 32, 5, 5, SEC.slate4);
    px(ctx, ox + 29, 32, 5, 5, SEC.slate4);
    outlinedRect(ctx, ox + 16, 17, 8, 9, SEC.amber3, SEC.outline);
    px(ctx, ox + 18, 19, 4, 4, SEC.bio5);

    if (variant === 'damaged') {
      px(ctx, ox + 11, 12, 3, 3, SEC.outline);
      px(ctx, ox + 14, 15, 2, 4, SEC.outline);
      px(ctx, ox + 22, 26, 4, 2, SEC.outline);
      px(ctx, ox + 25, 28, 3, 4, SEC.outline);
    }
  }
  return canvas;
}

function generateRelicSheet(kind: 'corvette_cell' | 'bio_spore_vial' | 'brass_gyro'): HTMLCanvasElement {
  const frames = 4;
  const size = 28;
  const [canvas, ctx] = makeCanvas(frames * size, size);

  for (let f = 0; f < frames; f++) {
    const ox = f * size;
    const bob = f === 1 || f === 2 ? -1 : 0;
    const glint = f === 2;

    if (kind === 'corvette_cell') {
      outlinedRect(ctx, ox + 8, 6 + bob, 12, 17, SEC.slate4, SEC.outline);
      px(ctx, ox + 10, 9 + bob, 8, 11, SEC.bio4);
      px(ctx, ox + 11, 10 + bob, 4, 9, glint ? SEC.bio6 : SEC.bio5);
      px(ctx, ox + 9, 6 + bob, 10, 3, SEC.amber3);
      px(ctx, ox + 9, 20 + bob, 10, 3, SEC.amber2);
    } else if (kind === 'bio_spore_vial') {
      outlinedRect(ctx, ox + 10, 5 + bob, 8, 5, SEC.amber3, SEC.outline);
      outlinedRect(ctx, ox + 8, 10 + bob, 12, 13, SEC.bio3, SEC.outline);
      px(ctx, ox + 10, 12 + bob, 8, 9, SEC.bio5);
      px(ctx, ox + 11, 13 + bob, 3, 5, glint ? CAP.visorSpec : SEC.bio6);
    } else {
      outlinedRect(ctx, ox + 7, 7 + bob, 14, 14, SEC.amber2, SEC.outline);
      outlinedRect(ctx, ox + 9, 9 + bob, 10, 10, SEC.amber3, SEC.outline);
      px(ctx, ox + 11, 11 + bob, 6, 6, glint ? CAP.visorSpec : SEC.amber4);
    }
  }
  return canvas;
}

/**
 * Warm weathered bronze/brown-grey fallback 640x360 background (32x32 tiles) if prod PNG is absent.
 */
export function generateGoldenRoomBackground(room: RoomGeometry): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(WORLD_WIDTH, WORLD_HEIGHT);
  px(ctx, 0, 0, WORLD_WIDTH, WORLD_HEIGHT, SEC.outline);

  const b = room.walkBounds;
  for (let y = b.y; y < b.y + b.h; y += 32) {
    for (let x = b.x; x < b.x + b.w; x += 32) {
      const hash = ((x * 73856093) ^ (y * 19349663)) >>> 0;
      const fill = hash % 4 === 0 ? SEC.bronze3 : hash % 3 === 0 ? SEC.slate3 : SEC.bronze2;
      px(ctx, x, y, 32, 32, fill);
      px(ctx, x, y, 32, 1, SEC.bronze4);
      px(ctx, x, y, 1, 32, SEC.bronze4);
      px(ctx, x, y + 31, 32, 1, SEC.bronze1);
      px(ctx, x + 31, y, 1, 32, SEC.bronze1);
    }
  }

  // Thick 3/4 walls
  px(ctx, 0, 4, WORLD_WIDTH, 24, SEC.slate2);
  px(ctx, 64, 28, WORLD_WIDTH - 128, 48, SEC.slate3);
  px(ctx, 0, 28, 64, WORLD_HEIGHT - 32, SEC.slate2);
  px(ctx, WORLD_WIDTH - 64, 28, 64, WORLD_HEIGHT - 32, SEC.slate2);
  px(ctx, 0, 308, WORLD_WIDTH, 48, SEC.slate2);

  // Clean recessed dark pit shafts (no yellow hazard stripes)
  for (const pit of room.pits) {
    outlinedRect(ctx, pit.x - 2, pit.y - 2, pit.w + 4, pit.h + 4, SEC.slate3, SEC.outline);
    px(ctx, pit.x, pit.y, pit.w, pit.h, SEC.outline);
    px(ctx, pit.x + 2, pit.y + 2, pit.w - 4, 24, SEC.abyss);
  }
  return canvas;
}

export function generateDoorFrameCanvas(orientation: 'horizontal' | 'vertical'): HTMLCanvasElement {
  const w = orientation === 'horizontal' ? 64 : 32;
  const h = orientation === 'horizontal' ? 44 : 56;
  const [canvas, ctx] = makeCanvas(w, h);
  if (orientation === 'horizontal') {
    outlinedRect(ctx, 2, 4, 60, 38, SEC.slate3, SEC.outline);
    outlinedRect(ctx, 10, 10, 44, 30, SEC.abyss, SEC.outline);
    outlinedRect(ctx, 26, 2, 12, 6, SEC.amber3, SEC.outline);
  } else {
    outlinedRect(ctx, 4, 2, 24, 52, SEC.slate3, SEC.outline);
    outlinedRect(ctx, 8, 8, 16, 40, SEC.abyss, SEC.outline);
    outlinedRect(ctx, 12, 22, 8, 12, SEC.bio4, SEC.outline);
  }
  return canvas;
}

export function generateOvalShadowCanvas(w = 32, h = 12): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(w, h);
  const rx = w / 2;
  const ry = h / 2;
  ctx.fillStyle = SEC.outline;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const nx = (x + 0.5 - rx) / rx;
      const ny = (y + 0.5 - ry) / ry;
      if (nx * nx + ny * ny <= 1) {
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  return canvas;
}

export function generateProjectileCanvas(color: 'bio' | 'parried'): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(14, 14);
  const outer = color === 'parried' ? CAP.visorMid : SEC.bio4;
  const inner = color === 'parried' ? CAP.visorSpec : SEC.bio6;
  outlinedRect(ctx, 2, 2, 10, 10, outer, SEC.outline);
  px(ctx, 4, 4, 6, 6, inner);
  return canvas;
}

export function generatePlaceholderSheet(key: string): HTMLCanvasElement {
  switch (key) {
    case 'captain_idle_down': return generateCaptainSheet('down', 'idle', 4);
    case 'captain_idle_up': return generateCaptainSheet('up', 'idle', 4);
    case 'captain_idle_right': return generateCaptainSheet('right', 'idle', 4);
    case 'captain_walk_down': return generateCaptainSheet('down', 'walk', 5);
    case 'captain_walk_up': return generateCaptainSheet('up', 'walk', 6);
    case 'captain_walk_right': return generateCaptainSheet('right', 'walk', 6);
    case 'captain_dash_down': return generateCaptainSheet('down', 'dash', 6);
    case 'captain_dash_up': return generateCaptainSheet('up', 'dash', 6);
    case 'captain_dash_right': return generateCaptainSheet('right', 'dash', 6);
    case 'captain_attack_down': return generateCaptainSheet('down', 'attack', 6);
    case 'captain_attack_up': return generateCaptainSheet('up', 'attack', 6);
    case 'captain_attack_right': return generateCaptainSheet('right', 'attack', 6);
    case 'captain_shield_down': return generateCaptainSheet('down', 'shield', 4);
    case 'captain_shield_up': return generateCaptainSheet('up', 'shield', 4);
    case 'captain_shield_right': return generateCaptainSheet('right', 'shield', 4);
    case 'vfx_plasma_slash_right': return generatePlasmaSlashSheet('right');
    case 'vfx_plasma_slash_down': return generatePlasmaSlashSheet('down');
    case 'vfx_plasma_slash_up': return generatePlasmaSlashSheet('up');
    case 'vfx_heavy_slash_right': return generateHeavySlashSheet('right');
    case 'vfx_heavy_slash_down': return generateHeavySlashSheet('down');
    case 'vfx_heavy_slash_up': return generateHeavySlashSheet('up');
    case 'vfx_dash_dust': return generateDashDustSheet();
    case 'vfx_foot_dust': return generateFootDustSheet();
    case 'vfx_energy_shield': return generateShieldOverlaySheet();
    case 'crawler_idle_right': return generateCrawlerSheet('idle', 4);
    case 'crawler_move_right': return generateCrawlerSheet('move', 5);
    case 'crawler_telegraph_right': return generateCrawlerSheet('telegraph', 3);
    case 'crawler_attack_right': return generateCrawlerSheet('attack', 4);
    case 'crawler_death_right': return generateCrawlerSheet('death', 6);
    case 'crate_intact': return generateCrateSheet('intact');
    case 'crate_damaged': return generateCrateSheet('damaged');
    case 'crate_break': return generateCrateSheet('break');
    case 'relic_corvette_cell': return generateRelicSheet('corvette_cell');
    case 'relic_bio_spore_vial': return generateRelicSheet('bio_spore_vial');
    case 'relic_brass_gyro': return generateRelicSheet('brass_gyro');
    default: {
      const [c, ctx] = makeCanvas(64, 64);
      outlinedRect(ctx, 12, 12, 40, 40, CAP.orgMid, CAP.outline);
      return c;
    }
  }
}
