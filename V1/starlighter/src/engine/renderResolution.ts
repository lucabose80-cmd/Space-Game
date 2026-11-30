/** Scales the isolated shop preview without changing logical world coordinates. */
export function shopRenderScale(width: number, height: number, dpr = 1): number {
  const safeDpr = Number.isFinite(dpr) && dpr > 0 ? dpr : 1;
  const requested = Math.max(width / 480, height / 270) * safeDpr;
  return Math.min(8, Math.max(2, Math.ceil(requested * 2) / 2));
}
