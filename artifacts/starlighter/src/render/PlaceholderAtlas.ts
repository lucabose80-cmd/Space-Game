import captainPalette from '../../data/palettes/captain.json';
import corvettePalette from '../../data/palettes/sector1_corvette.json';
import { WORLD_HEIGHT, WORLD_WIDTH, type RoomGeometry } from '../core/types.ts';

// Strictly palette-locked colors from captain.json & sector1_corvette.json (#141828 outline anchor, NO #000000)
const CAP = {
  outline: captainPalette.colors[0],    // #141828
  suitDark: captainPalette.colors[1],   // #232940
  suitMid: captainPalette.colors[2],    // #3a4259
  suitLight: captainPalette.colors[3],  // #5c6680
  orgShadow: captainPalette.colors[4],  // #8b451e
  orgDark: captainPalette.colors[5],    // #c95b22
  orgMid: captainPalette.colors[6],     // #ef8633
  orgHigh: captainPalette.colors[7],    // #f7b45c
  brassDark: captainPalette.colors[8],  // #7a5828
  brassMid: captainPalette.colors[9],   // #b88a3b
  brassHigh: captainPalette.colors[10], // #e5c165
  visorDark: captainPalette.colors[11], // #185e6b
  visorMid: captainPalette.colors[12],  // #2ca6b5
  visorBright: captainPalette.colors[13], // #6be3eb
  visorSpec: captainPalette.colors[14], // #d9fcff
};

const SEC = {
  outline: corvettePalette.colors[0],   // #141828
  abyss: corvettePalette.colors[1],     // #202638
  steel1: corvettePalette.colors[2],    // #293246
  steel2: corvettePalette.colors[3],    // #333E52
  steel3: corvettePalette.colors[4],    // #3D4A5D
  steel4: corvettePalette.colors[5],    // #4A586A
  steel5: corvettePalette.colors[6],    // #586779
  grate1: corvettePalette.colors[7],    // #31404A
  grate2: corvettePalette.colors[8],    // #3B4D55
  grate3: corvettePalette.colors[9],    // #465A60
  rust1: corvettePalette.colors[10],    // #563B32
  rust2: corvettePalette.colors[11],    // #70483A
  rust3: corvettePalette.colors[12],    // #8A5942
  rust4: corvettePalette.colors[13],    // #A56B49
  wood1: corvettePalette.colors[14],    // #594B3B
  wood2: corvettePalette.colors[15],    // #776247
  wood3: corvettePalette.colors[16],    // #988056
  brass1: corvettePalette.colors[17],   // #715A3E
  brass2: corvettePalette.colors[18],   // #8F7044
  brass3: corvettePalette.colors[19],   // #AD8A50
  bio1: corvettePalette.colors[20],     // #15464F
  bio2: corvettePalette.colors[21],     // #1C626B
  bio3: corvettePalette.colors[22],     // #25848A
  bio4: corvettePalette.colors[23],     // #36A7A6
  bio5: corvettePalette.colors[24],     // #61CBC0
  bio6: corvettePalette.colors[25],     // #A2E5D4
  warn1: corvettePalette.colors[26],    // #A9473F
  warn2: corvettePalette.colors[27],    // #E17455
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
 * Draws the anonymous fully sealed salvage Captain (~32x40 inside a 48x48 cell, foot aligned at y = 46).
 * Strictly enforces: closed orange-and-charcoal suit, brass trim, small backpack/jetpack,
 * opaque blue-teal visor — NEVER face, eyes, skin, or hair.
 */
function drawCaptainFrame(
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
          ? -2
          : 0;

  const lean = action === 'dash' ? (dir === 'right' ? 3 : 0) : action === 'attack' && frame >= 2 && frame <= 4 ? (dir === 'right' ? 2 : 0) : 0;
  const cx = ox + 24 + lean;
  const footY = 46;
  const legCycle = action === 'walk' ? [-2, -1, 1, 2, 1, -1][frame % 6] : action === 'dash' ? 3 : 0;

  // Thruster jet flame during dash
  if (action === 'dash') {
    const flameLen = 6 + (frame % 3) * 2;
    const fx = dir === 'right' ? cx - 14 - flameLen : cx - 4;
    const fy = dir === 'up' ? footY - 8 : footY - 19;
    px(ctx, fx, fy, dir === 'right' ? flameLen : 8, dir === 'right' ? 6 : flameLen, CAP.visorMid);
    px(ctx, fx + 1, fy + 1, dir === 'right' ? Math.max(2, flameLen - 2) : 6, dir === 'right' ? 4 : Math.max(2, flameLen - 2), CAP.visorBright);
    px(ctx, fx + 2, fy + 2, 2, 2, CAP.visorSpec);
  }

  // Boots / Legs (charcoal armored boots with brass ankle clasp)
  if (dir === 'right') {
    const backLegX = cx - 4 - legCycle;
    const frontLegX = cx - 1 + legCycle;
    outlinedRect(ctx, backLegX, footY - 11 + bob, 6, 11, CAP.suitDark);
    px(ctx, backLegX + 1, footY - 4 + bob, 4, 2, CAP.brassDark);
    outlinedRect(ctx, frontLegX, footY - 11 + bob, 7, 11, CAP.suitMid);
    px(ctx, frontLegX + 1, footY - 10 + bob, 5, 3, CAP.orgDark);
    px(ctx, frontLegX + 1, footY - 4 + bob, 5, 2, CAP.brassMid);
  } else {
    const leftLift = action === 'walk' && frame < 3 ? -2 : 0;
    const rightLift = action === 'walk' && frame >= 3 ? -2 : 0;
    outlinedRect(ctx, cx - 8, footY - 11 + bob + leftLift, 7, 11, CAP.suitMid);
    px(ctx, cx - 7, footY - 4 + bob + leftLift, 5, 2, CAP.brassMid);
    outlinedRect(ctx, cx + 1, footY - 11 + bob + rightLift, 7, 11, CAP.suitMid);
    px(ctx, cx + 2, footY - 4 + bob + rightLift, 5, 2, CAP.brassMid);
  }

  // Backpack / Jetpack (behind body when facing right, prominent when facing up)
  if (dir === 'right') {
    outlinedRect(ctx, cx - 12, footY - 26 + bob, 8, 13, CAP.suitMid);
    px(ctx, cx - 11, footY - 25 + bob, 6, 4, CAP.suitLight);
    px(ctx, cx - 10, footY - 18 + bob, 4, 3, CAP.brassMid);
    px(ctx, cx - 10, footY - 14 + bob, 3, 2, CAP.visorMid);
  }

  // Torso (sealed orange-and-charcoal salvage suit + brass belt & chest rig)
  const torsoW = dir === 'right' ? 14 : 18;
  const torsoX = cx - Math.floor(torsoW / 2);
  const torsoY = footY - 26 + bob;
  outlinedRect(ctx, torsoX, torsoY, torsoW, 16, CAP.orgMid);
  // Suit shading
  px(ctx, torsoX + 1, torsoY + 1, torsoW - 2, 3, CAP.orgHigh);
  px(ctx, torsoX + 1, torsoY + 10, torsoW - 2, 5, CAP.orgDark);
  // Charcoal chest harness + brass belt
  px(ctx, torsoX + 3, torsoY + 2, torsoW - 6, 6, CAP.suitDark);
  px(ctx, torsoX + 4, torsoY + 3, torsoW - 8, 4, CAP.suitMid);
  px(ctx, torsoX + 1, torsoY + 11, torsoW - 2, 3, CAP.brassDark);
  px(ctx, cx - 2, torsoY + 11, 4, 3, CAP.brassHigh);

  // Jetpack on top of torso when facing up
  if (dir === 'up') {
    outlinedRect(ctx, cx - 7, torsoY + 1, 14, 12, CAP.suitMid);
    px(ctx, cx - 6, torsoY + 2, 12, 4, CAP.suitLight);
    px(ctx, cx - 5, torsoY + 7, 4, 4, CAP.brassMid);
    px(ctx, cx + 1, torsoY + 7, 4, 4, CAP.brassMid);
    px(ctx, cx - 4, torsoY + 11, 3, 2, CAP.visorBright);
    px(ctx, cx + 1, torsoY + 11, 3, 2, CAP.visorBright);
  }

  // Arms / Gauntlets (animated for attack & shield)
  const armSwing = action === 'attack' ? (frame < 2 ? -3 : frame < 5 ? 5 : 2) : action === 'shield' ? 3 : Math.round(legCycle * 0.6);
  if (dir === 'right') {
    outlinedRect(ctx, cx + 2 + Math.max(0, armSwing), torsoY + 3, 7, 9, CAP.orgDark);
    px(ctx, cx + 3 + Math.max(0, armSwing), torsoY + 8, 5, 3, CAP.suitMid);
    px(ctx, cx + 3 + Math.max(0, armSwing), torsoY + 7, 5, 1, CAP.brassHigh);
  } else {
    outlinedRect(ctx, torsoX - 4, torsoY + 3 - Math.floor(armSwing / 2), 6, 10, CAP.orgDark);
    px(ctx, torsoX - 3, torsoY + 9 - Math.floor(armSwing / 2), 4, 3, CAP.suitMid);
    outlinedRect(ctx, torsoX + torsoW - 2, torsoY + 3 + Math.floor(armSwing / 2), 6, 10, CAP.orgMid);
    px(ctx, torsoX + torsoW - 1, torsoY + 9 + Math.floor(armSwing / 2), 4, 3, CAP.suitMid);
  }

  // Helmet (fully sealed round salvage dome, NO face/skin/eyes/hair!)
  const headW = 18;
  const headH = 15;
  const headX = cx - 9;
  const headY = torsoY - 13;
  // Dome outer silhouette
  px(ctx, headX + 2, headY, headW - 4, headH, CAP.outline);
  px(ctx, headX + 1, headY + 1, headW - 2, headH - 2, CAP.outline);
  px(ctx, headX, headY + 3, headW, headH - 6, CAP.outline);
  // Dome inner orange & brass collar
  px(ctx, headX + 2, headY + 1, headW - 4, headH - 2, CAP.orgMid);
  px(ctx, headX + 1, headY + 3, headW - 2, headH - 6, CAP.orgMid);
  px(ctx, headX + 3, headY + 1, headW - 6, 4, CAP.orgHigh);
  px(ctx, headX + 2, headY + headH - 4, headW - 4, 3, CAP.orgShadow);
  // Brass helmet ring + side ear-pods
  px(ctx, headX + 2, headY + headH - 2, headW - 4, 2, CAP.brassMid);
  px(ctx, headX, headY + 5, 2, 5, CAP.brassMid);
  px(ctx, headX + headW - 2, headY + 5, 2, 5, CAP.brassMid);

  // Opaque Blue-Teal Visor (down & right only; up shows sealed rear charcoal plate)
  if (dir === 'down') {
    outlinedRect(ctx, headX + 3, headY + 4, 12, 8, CAP.visorMid);
    px(ctx, headX + 4, headY + 5, 10, 3, CAP.visorBright);
    px(ctx, headX + 5, headY + 5, 4, 2, CAP.visorSpec);
    px(ctx, headX + 4, headY + 9, 10, 2, CAP.visorDark);
  } else if (dir === 'right') {
    outlinedRect(ctx, headX + 7, headY + 4, 10, 8, CAP.visorMid);
    px(ctx, headX + 9, headY + 5, 7, 3, CAP.visorBright);
    px(ctx, headX + 11, headY + 5, 3, 2, CAP.visorSpec);
    px(ctx, headX + 8, headY + 9, 8, 2, CAP.visorDark);
  } else {
    // Back of helmet: sealed charcoal sensor plate + brass ridge
    outlinedRect(ctx, headX + 4, headY + 4, 10, 7, CAP.suitDark);
    px(ctx, headX + 5, headY + 5, 8, 2, CAP.suitLight);
    px(ctx, headX + 7, headY + 8, 4, 2, CAP.visorMid);
  }
}

function generateCaptainSheet(
  dir: 'down' | 'up' | 'right',
  action: 'idle' | 'walk' | 'dash' | 'attack' | 'shield',
  frames: number,
): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(frames * 48, 48);
  for (let i = 0; i < frames; i++) {
    drawCaptainFrame(ctx, i * 48, dir, action, i);
  }
  return canvas;
}

function generatePlasmaSlashSheet(dir: 'right' | 'down' | 'up'): HTMLCanvasElement {
  const frames = 5;
  const size = 64;
  const [canvas, ctx] = makeCanvas(frames * size, size);

  for (let f = 0; f < frames; f++) {
    const ox = f * size;
    const cx = ox + 32;
    const cy = 32;
    const alpha = f === 4 ? 0.45 : f === 3 ? 0.78 : 1.0;
    ctx.save();
    ctx.globalAlpha = alpha;

    // Draw crisp pixel smear arc without rotation
    const startAngle = dir === 'right' ? -1.15 : dir === 'down' ? 0.42 : -2.72;
    const sweep = 2.3;
    const progress = (f + 1) / frames;
    const segStart = startAngle + (f >= 3 ? (f - 2) * 0.55 : 0);
    const segEnd = startAngle + sweep * Math.min(1, progress * 1.18);
    const outerR = f === 1 || f === 2 ? 24 : 21;
    const thickness = f === 1 || f === 2 ? 9 : f === 0 ? 6 : 4;

    for (let y = -28; y <= 28; y++) {
      for (let x = -28; x <= 28; x++) {
        const r = Math.hypot(x, y);
        if (r < outerR - thickness || r > outerR) continue;
        let a = Math.atan2(y, x);
        // Normalize relative to startAngle
        while (a < startAngle - Math.PI) a += Math.PI * 2;
        while (a > startAngle + Math.PI) a -= Math.PI * 2;
        if (a < segStart || a > segEnd) continue;

        const isEdge = r > outerR - 1.5 || r < outerR - thickness + 1.3;
        const isCore = r > outerR - thickness * 0.6 && r < outerR - 2.2;
        ctx.fillStyle = isEdge ? CAP.visorDark : isCore ? CAP.visorSpec : CAP.visorBright;
        ctx.fillRect(cx + x, cy + y, 1, 1);
      }
    }
    ctx.restore();
  }
  return canvas;
}

function generateDashDustSheet(): HTMLCanvasElement {
  const frames = 5;
  const size = 32;
  const [canvas, ctx] = makeCanvas(frames * size, size);
  for (let f = 0; f < frames; f++) {
    const ox = f * size;
    const spread = 3 + f * 3;
    const r = Math.max(2, 6 - f);
    const puffs = [
      { x: 16 - spread, y: 24 - f },
      { x: 16 + spread - 2, y: 26 - Math.floor(f * 0.5) },
      { x: 16, y: 22 - f * 2 },
    ];
    for (const puff of puffs) {
      outlinedRect(ctx, ox + puff.x - r, puff.y - r, r * 2, r * 2, f < 2 ? CAP.visorBright : CAP.suitLight, CAP.outline);
      if (r > 2) {
        px(ctx, ox + puff.x - r + 1, puff.y - r + 1, r, r, f < 2 ? CAP.visorSpec : CAP.visorMid);
      }
    }
  }
  return canvas;
}

function generateShieldOverlaySheet(): HTMLCanvasElement {
  const frames = 4;
  const size = 48;
  const [canvas, ctx] = makeCanvas(frames * size, size);
  for (let f = 0; f < frames; f++) {
    const ox = f * size;
    const cx = ox + 24;
    const cy = 24;
    const r = 18 + (f % 2);
    for (let y = -20; y <= 20; y++) {
      for (let x = -20; x <= 20; x++) {
        const d = Math.hypot(x, y);
        if (d <= r && d >= r - 2.2) {
          ctx.fillStyle = d >= r - 1 ? CAP.visorSpec : CAP.visorBright;
          ctx.fillRect(cx + x, cy + y, 1, 1);
        } else if (d < r - 2.2 && (x + y + f * 2) % 6 === 0) {
          ctx.fillStyle = CAP.visorMid;
          ctx.fillRect(cx + x, cy + y, 1, 1);
        }
      }
    }
  }
  return canvas;
}

/**
 * Generates Corvette Crawler (Sector 1 derelict-hull alien stalker, 48x48 cells, facing right).
 */
function generateCrawlerSheet(phase: 'idle' | 'move' | 'telegraph' | 'attack' | 'death', frames: number): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(frames * 48, 48);
  for (let f = 0; f < frames; f++) {
    const ox = f * 48;
    const cx = ox + 24;
    const footY = 46;

    if (phase === 'death') {
      const collapse = f * 3;
      const w = Math.max(8, 24 - f * 2);
      const h = Math.max(4, 16 - collapse);
      outlinedRect(ctx, cx - Math.floor(w / 2), footY - h, w, h, f % 2 === 0 ? SEC.bio3 : SEC.steel2, SEC.outline);
      px(ctx, cx - 4 - f * 2, footY - 4 - (f % 2) * 3, 3, 3, SEC.bio5);
      px(ctx, cx + 3 + f * 2, footY - 5 - (f % 3) * 2, 3, 3, SEC.warn2);
      continue;
    }

    const bob = phase === 'move' ? (f % 2 === 0 ? -2 : 0) : phase === 'telegraph' ? -3 - f : phase === 'attack' ? -1 : f % 2;
    const lunge = phase === 'attack' ? 5 : phase === 'telegraph' ? -3 : 0;
    const bodyX = cx + lunge;

    // 4 chitinous spider-stalker legs
    const legShift = phase === 'move' ? (f % 2 === 0 ? 2 : -2) : 0;
    for (const offset of [-10, -4, 3, 9]) {
      const lx = bodyX + offset + (offset < 0 ? legShift : -legShift);
      outlinedRect(ctx, lx - 2, footY - 12 + Math.floor(bob * 0.4), 5, 12, SEC.steel2, SEC.outline);
      px(ctx, lx - 1, footY - 5, 3, 3, SEC.rust3);
    }

    // Armored carapace (desaturated steel + rust + bio-teal glowing dorsal vents)
    const carY = footY - 26 + bob;
    outlinedRect(ctx, bodyX - 13, carY, 26, 16, SEC.steel3, SEC.outline);
    px(ctx, bodyX - 11, carY + 1, 22, 4, SEC.steel5);
    px(ctx, bodyX - 10, carY + 6, 18, 6, SEC.rust2);

    // Bioluminescent dorsal crest (flashes bright reactor-orange/white during telegraph!)
    const crestColor = phase === 'telegraph' ? (f % 2 === 0 ? SEC.warn2 : CAP.visorSpec) : SEC.bio5;
    px(ctx, bodyX - 7, carY - 3, 4, 4, SEC.outline);
    px(ctx, bodyX - 6, carY - 2, 2, 3, crestColor);
    px(ctx, bodyX - 1, carY - 4, 5, 5, SEC.outline);
    px(ctx, bodyX, carY - 3, 3, 4, crestColor);
    px(ctx, bodyX + 6, carY - 2, 4, 3, SEC.outline);
    px(ctx, bodyX + 7, carY - 1, 2, 2, crestColor);

    // Head / Mandibles facing right
    outlinedRect(ctx, bodyX + 6, carY + 3, 10, 10, SEC.steel2, SEC.outline);
    // Glowing alien eye-cluster (red-orange on telegraph/attack, bio-cyan otherwise)
    const eyeColor = phase === 'telegraph' || phase === 'attack' ? SEC.warn2 : SEC.bio6;
    px(ctx, bodyX + 10, carY + 5, 4, 3, eyeColor);
    px(ctx, bodyX + 11, carY + 6, 2, 1, CAP.visorSpec);
    // Snapping mandibles
    const jawOpen = phase === 'attack' ? 3 : phase === 'telegraph' ? 2 : 0;
    px(ctx, bodyX + 14, carY + 9 - jawOpen, 4, 2, SEC.brass3);
    px(ctx, bodyX + 14, carY + 11 + jawOpen, 4, 2, SEC.brass2);
  }
  return canvas;
}

function generateCrateSheet(variant: 'intact' | 'damaged' | 'break'): HTMLCanvasElement {
  const frames = variant === 'break' ? 4 : 1;
  const size = 32;
  const [canvas, ctx] = makeCanvas(frames * size, size);

  for (let f = 0; f < frames; f++) {
    const ox = f * size;
    if (variant === 'break') {
      const spread = 2 + f * 3;
      const chunks = [
        { x: 10 - spread, y: 18 - f, w: 6, h: 5, c: SEC.wood2 },
        { x: 18 + spread, y: 16 - f, w: 6, h: 5, c: SEC.brass2 },
        { x: 13, y: 22 + Math.min(4, f * 2), w: 7, h: 4, c: SEC.steel3 },
      ];
      for (const ch of chunks) {
        outlinedRect(ctx, ox + ch.x, ch.y, ch.w, ch.h, ch.c, SEC.outline);
      }
      continue;
    }

    // 3/4 top-down riveted salvage cargo crate
    outlinedRect(ctx, ox + 4, 8, 24, 22, SEC.wood2, SEC.outline);
    // Top lid surface (lighter 3/4 top face)
    px(ctx, ox + 5, 9, 22, 9, SEC.wood3);
    px(ctx, ox + 5, 18, 22, 1, SEC.outline);
    // Front face
    px(ctx, ox + 5, 19, 22, 10, SEC.wood1);
    // Steel corner brackets & brass latch
    px(ctx, ox + 5, 9, 4, 4, SEC.steel4);
    px(ctx, ox + 23, 9, 4, 4, SEC.steel4);
    px(ctx, ox + 5, 25, 4, 4, SEC.steel3);
    px(ctx, ox + 23, 25, 4, 4, SEC.steel3);
    outlinedRect(ctx, ox + 13, 15, 6, 7, SEC.brass3, SEC.outline);
    px(ctx, ox + 15, 17, 2, 2, SEC.bio5);

    if (variant === 'damaged') {
      // Crisp diagonal crack
      px(ctx, ox + 9, 11, 2, 2, SEC.outline);
      px(ctx, ox + 11, 13, 2, 3, SEC.outline);
      px(ctx, ox + 18, 21, 3, 2, SEC.outline);
      px(ctx, ox + 20, 23, 2, 3, SEC.outline);
    }
  }
  return canvas;
}

function generateRelicSheet(kind: 'corvette_cell' | 'bio_spore_vial' | 'brass_gyro'): HTMLCanvasElement {
  const frames = 4;
  const size = 24;
  const [canvas, ctx] = makeCanvas(frames * size, size);

  for (let f = 0; f < frames; f++) {
    const ox = f * size;
    const bob = f === 1 || f === 2 ? -1 : 0;
    const glint = f === 2;

    if (kind === 'corvette_cell') {
      outlinedRect(ctx, ox + 7, 6 + bob, 10, 14, SEC.steel4, SEC.outline);
      px(ctx, ox + 9, 8 + bob, 6, 10, SEC.bio4);
      px(ctx, ox + 10, 9 + bob, 3, 8, glint ? SEC.bio6 : SEC.bio5);
      px(ctx, ox + 8, 6 + bob, 8, 2, SEC.brass3);
      px(ctx, ox + 8, 18 + bob, 8, 2, SEC.brass2);
    } else if (kind === 'bio_spore_vial') {
      outlinedRect(ctx, ox + 9, 5 + bob, 6, 4, SEC.brass3, SEC.outline);
      outlinedRect(ctx, ox + 7, 9 + bob, 10, 11, SEC.bio3, SEC.outline);
      px(ctx, ox + 9, 11 + bob, 6, 7, SEC.bio5);
      px(ctx, ox + 10, 12 + bob, 2, 4, glint ? CAP.visorSpec : SEC.bio6);
    } else {
      outlinedRect(ctx, ox + 6, 6 + bob, 12, 12, SEC.brass2, SEC.outline);
      outlinedRect(ctx, ox + 8, 8 + bob, 8, 8, SEC.brass3, SEC.outline);
      px(ctx, ox + 10, 10 + bob, 4, 4, glint ? CAP.visorSpec : CAP.orgHigh);
    }
  }
  return canvas;
}

/**
 * Generates the static 640x360 3/4-top-down Sector 1 Cargo Deck background
 * strictly using sector1_corvette.json (desaturated dark steel floors, controlled bio-teal vents, 2 recessed pits).
 * Dynamic doors, crates, shadows, and characters are NEVER baked into this background.
 */
export function generateGoldenRoomBackground(room: RoomGeometry): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(WORLD_WIDTH, WORLD_HEIGHT);

  // Fill base outline anchor
  px(ctx, 0, 0, WORLD_WIDTH, WORLD_HEIGHT, SEC.outline);

  // 1) Desaturated 16x16 dark-steel floor tiles inside walkable area
  const b = room.walkBounds;
  for (let ty = 4; ty < 21; ty++) {
    for (let tx = 3; tx < 37; tx++) {
      const x = tx * 16;
      const y = ty * 16 + 4;
      const hash = ((tx * 73856093) ^ (ty * 19349663)) >>> 0;
      const isGrate = (tx === 12 || tx === 27 || ty === 11) && hash % 3 !== 0;
      const baseColor = isGrate ? SEC.grate1 : hash % 5 === 0 ? SEC.steel2 : SEC.steel1;

      px(ctx, x, y, 16, 16, baseColor);
      // Subtle bevel & panel seams (low contrast so sprites stand out!)
      px(ctx, x, y, 16, 1, SEC.steel2);
      px(ctx, x, y, 1, 16, SEC.steel2);
      px(ctx, x, y + 15, 16, 1, SEC.abyss);
      px(ctx, x + 15, y, 1, 16, SEC.abyss);

      if (isGrate) {
        for (let gx = 2; gx < 14; gx += 3) {
          px(ctx, x + gx, y + 3, 1, 10, SEC.abyss);
          px(ctx, x + gx + 1, y + 3, 1, 10, SEC.grate2);
        }
      } else {
        // Subtle corner rivets
        px(ctx, x + 2, y + 2, 1, 1, SEC.steel3);
        px(ctx, x + 13, y + 2, 1, 1, SEC.steel3);
        px(ctx, x + 2, y + 13, 1, 1, SEC.abyss);
        px(ctx, x + 13, y + 13, 1, 1, SEC.abyss);
        if (hash % 17 === 0) {
          // Small rust patina
          px(ctx, x + 4, y + 6, 5, 3, SEC.rust1);
          px(ctx, x + 5, y + 7, 3, 1, SEC.rust2);
        }
      }
    }
  }

  // 2) 3/4 Top-Down Bulkhead Walls (showing top cap + front vertical wall face)
  // Top wall cap (y: 4..28)
  px(ctx, 0, 4, WORLD_WIDTH, 24, SEC.steel2);
  px(ctx, 0, 27, WORLD_WIDTH, 1, SEC.outline);
  // Top wall front face (y: 28..68)
  px(ctx, 48, 28, WORLD_WIDTH - 96, 40, SEC.steel3);
  for (let x = 48; x < WORLD_WIDTH - 48; x += 32) {
    // Bulkhead vertical ribs
    px(ctx, x, 28, 4, 40, SEC.steel4);
    px(ctx, x + 4, 28, 1, 40, SEC.abyss);
    px(ctx, x + 5, 34, 24, 2, SEC.steel2);
    px(ctx, x + 5, 62, 24, 4, SEC.rust1);
  }
  // Controlled reactor/conduit accents on top bulkhead
  for (const rx of [104, 520]) {
    outlinedRect(ctx, rx, 36, 16, 22, SEC.abyss, SEC.outline);
    px(ctx, rx + 3, 39, 10, 16, SEC.warn1);
    px(ctx, rx + 5, 41, 6, 12, SEC.warn2);
    px(ctx, rx + 7, 43, 2, 8, CAP.orgHigh);
  }
  // Bio-teal conduit pipes along top wall
  px(ctx, 144, 46, 120, 4, SEC.bio2);
  px(ctx, 144, 47, 120, 1, SEC.bio4);
  px(ctx, 376, 46, 120, 4, SEC.bio2);
  px(ctx, 376, 47, 120, 1, SEC.bio4);

  // Left & Right side walls
  px(ctx, 0, 28, 48, WORLD_HEIGHT - 32, SEC.steel2);
  px(ctx, 44, 28, 4, WORLD_HEIGHT - 64, SEC.steel4);
  px(ctx, 47, 68, 1, b.h, SEC.outline);

  px(ctx, WORLD_WIDTH - 48, 28, 48, WORLD_HEIGHT - 32, SEC.steel2);
  px(ctx, WORLD_WIDTH - 48, 28, 4, WORLD_HEIGHT - 64, SEC.steel4);
  px(ctx, WORLD_WIDTH - 48, 68, 1, b.h, SEC.outline);

  // Bottom wall trim
  px(ctx, 0, 324, WORLD_WIDTH, 32, SEC.steel2);
  px(ctx, 48, 324, b.w, 3, SEC.steel4);
  px(ctx, 48, 327, b.w, 1, SEC.outline);
  px(ctx, 0, 356, WORLD_WIDTH, 4, SEC.outline);

  // 3) Two recessed floor pits (with 3/4 depth inner front wall & hazard rim)
  for (const pit of room.pits) {
    // Hazard border rim (1px outer)
    px(ctx, pit.x - 2, pit.y - 2, pit.w + 4, pit.h + 4, SEC.outline);
    for (let hx = pit.x; hx < pit.x + pit.w; hx += 8) {
      px(ctx, hx, pit.y - 2, 4, 2, SEC.brass2);
      px(ctx, hx, pit.y + pit.h, 4, 2, SEC.brass2);
    }
    // Deep void interior
    px(ctx, pit.x, pit.y, pit.w, pit.h, SEC.outline);
    // 3/4 oblique visible inner back wall of the pit
    px(ctx, pit.x + 1, pit.y + 1, pit.w - 2, 12, SEC.abyss);
    px(ctx, pit.x + 1, pit.y + 13, pit.w - 2, 2, SEC.steel1);
    // Faint bio-teal reactor cables down in the abyss
    px(ctx, pit.x + 8, pit.y + 16, 2, pit.h - 20, SEC.bio1);
    px(ctx, pit.x + pit.w - 10, pit.y + 16, 2, pit.h - 20, SEC.bio1);
    px(ctx, pit.x + 14, pit.y + 34, pit.w - 28, 2, SEC.bio2);
  }

  return canvas;
}

export function generateDoorFrameCanvas(orientation: 'horizontal' | 'vertical'): HTMLCanvasElement {
  const w = orientation === 'horizontal' ? 64 : 32;
  const h = orientation === 'horizontal' ? 44 : 56;
  const [canvas, ctx] = makeCanvas(w, h);

  if (orientation === 'horizontal') {
    outlinedRect(ctx, 2, 4, 60, 38, SEC.steel3, SEC.outline);
    outlinedRect(ctx, 10, 10, 44, 30, SEC.abyss, SEC.outline);
    // Sealed blast door ribs
    px(ctx, 31, 11, 2, 28, SEC.outline);
    px(ctx, 14, 18, 14, 3, SEC.steel2);
    px(ctx, 36, 18, 14, 3, SEC.steel2);
    // Top cyan status beacon
    outlinedRect(ctx, 26, 2, 12, 6, SEC.bio4, SEC.outline);
    px(ctx, 28, 4, 8, 2, SEC.bio6);
  } else {
    outlinedRect(ctx, 4, 2, 24, 52, SEC.steel3, SEC.outline);
    outlinedRect(ctx, 8, 8, 16, 40, SEC.abyss, SEC.outline);
    px(ctx, 9, 27, 14, 2, SEC.outline);
    outlinedRect(ctx, 12, 22, 8, 12, SEC.bio4, SEC.outline);
    px(ctx, 14, 24, 4, 8, SEC.bio6);
  }
  return canvas;
}

export function generateOvalShadowCanvas(w = 24, h = 10): HTMLCanvasElement {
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
  const [canvas, ctx] = makeCanvas(12, 12);
  const outer = color === 'parried' ? CAP.visorMid : SEC.bio3;
  const inner = color === 'parried' ? CAP.visorSpec : SEC.bio6;
  outlinedRect(ctx, 2, 2, 8, 8, outer, SEC.outline);
  px(ctx, 4, 4, 4, 4, inner);
  return canvas;
}

export function generatePlaceholderSheet(key: string): HTMLCanvasElement {
  switch (key) {
    case 'captain_idle_down': return generateCaptainSheet('down', 'idle', 4);
    case 'captain_idle_up': return generateCaptainSheet('up', 'idle', 4);
    case 'captain_idle_right': return generateCaptainSheet('right', 'idle', 4);
    case 'captain_walk_down': return generateCaptainSheet('down', 'walk', 6);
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
    case 'vfx_dash_dust': return generateDashDustSheet();
    case 'vfx_energy_shield': return generateShieldOverlaySheet();
    case 'crawler_idle_right': return generateCrawlerSheet('idle', 4);
    case 'crawler_move_right': return generateCrawlerSheet('move', 6);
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
      const [c, ctx] = makeCanvas(48, 48);
      outlinedRect(ctx, 8, 8, 32, 32, CAP.orgMid, CAP.outline);
      return c;
    }
  }
}
