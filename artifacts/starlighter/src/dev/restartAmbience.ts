/** New, local effects only. Does not borrow any production animation/rig. */
export function drawRestartAmbience(ctx: CanvasRenderingContext2D, seconds: number, repaired: boolean): void {
  ctx.save();
  // Window aperture: small, independently twinkling stars, clipped to the glass.
  ctx.beginPath();
  ctx.rect(896, 140, 128, 96);
  ctx.clip();
  for (let i = 0; i < 9; i++) {
    ctx.globalAlpha = 0.15 + (Math.sin(seconds * 0.7 + i * 2.3) + 1) * 0.25;
    ctx.fillStyle = i % 3 ? '#eac99b' : '#9abec5';
    ctx.fillRect(900 + ((i * 37) % 118), 143 + ((i * 29) % 83), 3, 3);
  }
  ctx.restore();
  // Light is additive and restrained; it must not hide walkways or flatten pixel edges.
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const [x, y, strength] of [[650, 285, 0.13], [1308, 285, 0.1], [215, 545, 0.09]]) {
    const glow = ctx.createRadialGradient(x, y, 6, x, y, 150);
    const alpha = strength * (0.94 + Math.sin(seconds * 2.4 + x) * 0.06);
    glow.addColorStop(0, `rgba(246,174,75,${alpha})`);
    glow.addColorStop(1, 'rgba(246,174,75,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 150, y - 150, 300, 300);
  }
  if (repaired) {
    const glow = ctx.createRadialGradient(490, 340, 3, 490, 340, 140);
    glow.addColorStop(0, 'rgba(93,221,182,0.16)');
    glow.addColorStop(1, 'rgba(93,221,182,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(350, 200, 280, 280);
  }
  ctx.restore();
  // Tiny drifting motes, not baked into the room plate.
  ctx.save();
  ctx.fillStyle = '#d1b586';
  for (let i = 0; i < 14; i++) {
    const x = 150 + ((i * 131 + seconds * (2 + i % 3)) % 1550);
    const y = 300 + ((i * 59 + seconds * 1.5) % 600);
    ctx.globalAlpha = (Math.sin(seconds * 0.5 + i) + 1) * 0.09;
    ctx.fillRect(Math.round(x / 2) * 2, Math.round(y / 2) * 2, 2, 2);
  }
  ctx.restore();
}
