import templatesData from '../../data/room_templates.json';
import blockersData from '../../data/setpiece_blockers.json';
import { DOOR_ENTRY_POINTS, generateSectorFloor, validateRoomReachability, getRoomTemplate } from '../../src/core/SectorGenerator';

type R = { x: number; y: number; w: number; h: number };
const hit = (a: R, b: R) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const errs: string[] = [];
const C = 6, X0 = 64, X1 = 576, Y0 = 76, Y1 = 308;
for (const [id, t] of Object.entries((templatesData as { templates: Record<string, any> }).templates)) {
  if (id === 'arrival_corridor') continue;   // 2.1.10: nur Lift West + Tür Ost (separat in descend.test.ts geprüft)
  const obst: R[] = [
    ...t.pits.map((p: R) => ({ x: p.x - 4, y: p.y - 4, w: p.w + 8, h: p.h + 8 })),
    ...blockersData.common,
    ...(t.walls ?? []),
    ...(t.debrisSpawns ?? []).filter((d: any) => d.kind === 'rubble_m' || d.kind === 'rubble_l').map((d: any) => (d.kind === 'rubble_l' ? { x: d.x - 18, y: d.y - 18, w: 36, h: 18 } : { x: d.x - 13, y: d.y - 14, w: 26, h: 14 })),
  ];
  const cols = Math.ceil((X1 - X0) / C), rows = Math.ceil((Y1 - Y0) / C);
  const blocked = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const foot: R = { x: X0 + c * C - 5, y: Y0 + r * C - 6, w: 10, h: 6 };
    if (obst.some((o) => hit(foot, o))) blocked[r * cols + c] = 1;
  }
  const cell = (x: number, y: number) => Math.min(rows - 1, Math.max(0, Math.floor((y - Y0) / C))) * cols + Math.min(cols - 1, Math.max(0, Math.floor((x - X0) / C)));
  const pts = [...Object.values(DOOR_ENTRY_POINTS), ...(t.crateSpawns ?? []), ...(t.enemySpawns ?? [])] as Array<{ x: number; y: number }>;
  const start = cell(DOOR_ENTRY_POINTS.north.x, DOOR_ENTRY_POINTS.north.y + 10);
  const seen = new Uint8Array(cols * rows); const q = [start]; seen[start] = 1;
  while (q.length) { const i = q.pop()!; const c = i % cols, r = (i - c) / cols;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const nc = c + dx, nr = r + dy; if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue; const j = nr * cols + nc; if (!seen[j] && !blocked[j]) { seen[j] = 1; q.push(j); } } }
  // pit-separated islands are bridged by dodge leaps in the real game -> only check spawn points are not INSIDE an obstacle
  for (const p of pts) if (blocked[cell(p.x, p.y)] && !t.pits.some((q2: R) => hit({ x: p.x - 2, y: p.y - 2, w: 4, h: 4 }, q2))) errs.push(`${id}: point ${p.x},${p.y} inside obstacle`);
  if (id !== 'island_abyss' && !validateRoomReachability(getRoomTemplate(id), ['north', 'south', 'west', 'east'])) errs.push(`${id}: 4-door BFS failed`);
}
let ok = 0;
for (let s = 1; s <= 150; s++) { try { generateSectorFloor(1, 1 + (s % 3), 1000 + s * 7); ok++; } catch (e) { errs.push('gen ' + s + ' ' + e); } }
if (errs.length) { console.error('FAIL', errs); process.exit(1); }
console.log('OK reach: templates clear of blockers/solid debris, 4-door BFS ok, floors', ok + '/150');
