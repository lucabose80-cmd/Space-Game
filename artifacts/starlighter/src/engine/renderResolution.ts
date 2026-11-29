/** Keep world coordinates unchanged; spend extra pixels only on the PC-first shop. */
export function shopRenderScale(width: number, height: number, dpr = 1): number {
  const safeDpr = Number.isFinite(dpr) && dpr > 0 ? dpr : 1;
  const requested = Math.max(width / 480, height / 270) * safeDpr;
  // Half-step buffers avoid constant reallocations and cap memory at a 4K canvas.
  return Math.min(8, Math.max(2, Math.ceil(requested * 2) / 2));
}
