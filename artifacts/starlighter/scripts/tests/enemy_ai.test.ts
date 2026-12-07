// 2.2-A1: Archetyp-KI (src/core/enemyAi.ts) – Phasenfolge, aimLock, Achsen-Schütze, Front-Schild, Spawn-Pool.
import { EventBus } from '../../src/core/EventBus';
import { GoldenRoomSim, getEnemyDef } from '../../src/core/GoldenRoomSim';
import { isFrontBlocked } from '../../src/core/enemyAi';
import type { EnemyState, InputSnapshot } from '../../src/core/types';

const idle: InputSnapshot = { moveX: 0, moveY: 0, attackPressed: false, dashPressed: false, shieldHeld: false, shieldJustPressed: false, stimPressed: false, swapWeaponPressed: false, interactPressed: false };
const errs: string[] = [];

function freshSim(): GoldenRoomSim {
  const sim = new GoldenRoomSim(new EventBus());
  for (let i = 0; i < 30; i++) sim.step(idle);
  sim.state.enemies = [];
  return sim;
}
function inPit(sim: GoldenRoomSim, e: EnemyState): boolean {
  return sim.state.room.pits.some((p) => e.x > p.x && e.x < p.x + p.w && e.y > p.y && e.y < p.y + p.h);
}
function place(sim: GoldenRoomSim, typeId: string, x: number, y: number): EnemyState {
  sim.spawnEnemyDebug(typeId);
  const e = sim.state.enemies[sim.state.enemies.length - 1]!;
  e.x = x; e.y = y;
  return e;
}

// --- 1) Schrott-Spinne: Stop-and-Go -> Telegraph -> Lunge -> Recover, aimLock hält -----------------------------
{
  const sim = freshSim();
  const c = sim.state.captain;
  c.x = 200; c.y = 200; c.hp = c.maxHp = 9999;
  const e = place(sim, 'sector1_scrap_spider', 330, 200);
  const seq: string[] = [];
  let paused = 0, moved = 0, lockedDir: [number, number] | null = null, lockBroken = false, telegraphTicks = 0;
  for (let t = 0; t < 900; t++) {
    sim.state.captain.hp = 9999;
    if (e.phase === 'plant_telegraph') {
      telegraphTicks++;
      const elapsed = 1 - e.phaseTicks / e.telegraphTotalTicks;
      if (elapsed > 0.5) {
        if (!lockedDir) { lockedDir = [e.lungeDirX, e.lungeDirY]; c.y += 30; } // Spieler weicht seitlich aus
        else if (Math.abs(lockedDir[0] - e.lungeDirX) > 1e-6 || Math.abs(lockedDir[1] - e.lungeDirY) > 1e-6) lockBroken = true;
      }
    } else if (lockedDir && e.phase !== 'lunge') lockedDir = null;
    if (e.phase === 'stalk') (e.moving ? moved++ : paused++);
    if (seq[seq.length - 1] !== e.phase) seq.push(e.phase);
    if (inPit(sim, e)) errs.push(`spider in pit at t=${t}`);
    sim.step(idle);
    if (e.phase === 'dead') break;
  }
  const s = seq.join('>');
  if (!s.includes('stalk>plant_telegraph>lunge>recover>stalk')) errs.push(`spider phase order: ${s.slice(0, 120)}`);
  if (paused < 30 || moved < 30) errs.push(`spider stop-and-go missing: paused=${paused} moved=${moved}`);
  if (lockBroken) errs.push('spider aimLock changed after lock point');
  if (telegraphTicks === 0) errs.push('spider never telegraphed');
  // kein Dauer-Vorstoß: zwischen zwei Recover-Phasen muss immer eine stalk-Phase liegen
  if (/recover>plant_telegraph/.test(s)) errs.push(`spider chains attacks without stalk: ${s.slice(0, 160)}`);
}

// --- 1b) Spinne: Wand -> festgerammt (stuckDir, langes Fenster), Abgrund -> nur abgebremst; Panzer außerhalb Recover ----
function lungeOnce(sim: GoldenRoomSim, e: EnemyState): { stuck: boolean; dir: string | null; recover: number } {
  e.phase = 'plant_telegraph'; e.phaseTicks = 1; e.telegraphTotalTicks = 32; e.attackCooldownTicks = 0;
  for (let t = 0; t < 120; t++) {
    sim.state.captain.hp = 9999;
    sim.step(idle);
    if (e.phase === 'recover') return { stuck: e.lungeBlocked, dir: e.stuckDir, recover: e.phaseTicks };
  }
  return { stuck: false, dir: null, recover: -1 };
}
{
  const sim = freshSim();
  const b = sim.state.room.walkBounds;
  sim.state.room.pits = [];
  sim.state.room.blockers = [];
  sim.state.debris = [];
  sim.state.crates = [];
  const c = sim.state.captain;
  // rechte Wand
  c.x = b.x + b.w - 18; c.y = b.y + 120;
  let e = place(sim, 'sector1_scrap_spider', b.x + b.w - 42, b.y + 120);
  e.lungeDirX = 1; e.lungeDirY = 0; e.aimX = 1; e.aimY = 0;
  let r = lungeOnce(sim, e);
  if (!r.stuck || r.dir !== 'right' || r.recover < 80) errs.push(`spider right wall: ${JSON.stringify(r)}`);
  if (Math.abs(e.x + 10 - (b.x + b.w)) > 1) errs.push(`spider not flush with wall: ${e.x}`);
  // obere Wand
  sim.state.enemies = [];
  c.x = b.x + 200; c.y = b.y + 22;
  e = place(sim, 'sector1_scrap_spider', b.x + 200, b.y + 45);
  e.lungeDirX = 0; e.lungeDirY = -1; e.aimX = 0; e.aimY = -1;
  r = lungeOnce(sim, e);
  if (!r.stuck || r.dir !== 'up') errs.push(`spider top wall: ${JSON.stringify(r)}`);
  // Abgrund: Kante bremst nur ab (kein Festrammen, kurzes normales Recover)
  sim.state.enemies = [];
  const px = b.x + 260;
  sim.state.room.pits = [{ x: px, y: b.y + 60, w: 80, h: 140 }];
  c.x = px + 120; c.y = b.y + 130;
  e = place(sim, 'sector1_scrap_spider', px - 40, b.y + 130);
  e.lungeDirX = 1; e.lungeDirY = 0; e.aimX = 1; e.aimY = 0;
  r = lungeOnce(sim, e);
  if (r.stuck || r.recover > 60) errs.push(`spider pit edge got stuck: ${JSON.stringify(r)}`);
  if (inPit(sim, e)) errs.push('spider fell into pit');
  // Vorstoß-Reichweite im Freien (Nutzerwunsch: doppelt so weit wie zuvor ~52 px)
  sim.state.enemies = []; sim.state.room.pits = [];
  c.x = b.x + 200; c.y = b.y + 120;
  e = place(sim, 'sector1_scrap_spider', b.x + 150, b.y + 120);
  e.lungeDirX = 1; e.lungeDirY = 0; e.aimX = 1; e.aimY = 0;
  const x0 = e.x;
  r = lungeOnce(sim, e);
  if (r.stuck || e.x - x0 < 90) errs.push(`spider lunge reach ${Math.round(e.x - x0)} px (want >= 90)`);
  // Panzer: außerhalb Recover 0 Schaden, im Recover Schaden
  sim.state.enemies = []; sim.state.room.pits = [];
  e = place(sim, 'sector1_scrap_spider', 320, 200);
  c.x = 300; c.y = 200;
  const hit = () => (sim as unknown as { applyCaptainAttackHits(c: unknown, r: unknown): void }).applyCaptainAttackHits(c, { x: 300, y: 175, w: 40, h: 40 });
  e.phase = 'stalk'; const hp0 = e.hp; hit();
  if (e.hp !== hp0) errs.push(`spider armor: stalk hit dealt damage (${hp0}->${e.hp})`);
  e.phase = 'lunge'; hit();
  if (e.hp !== hp0) errs.push('spider armor: lunge hit dealt damage');
  e.phase = 'recover'; hit();
  if (e.hp >= hp0) errs.push('spider armor: recover hit dealt no damage');
}

// --- 1c) Spinne an Objekten: Kiste dazwischen -> greift trotzdem an und rammt sich fest; Spieler direkt vor Schrott/Tonne
//         -> greift an; dicht neben Hindernis nie tatenlos; diagonaler Aufprall -> festgerammt; nicht durch Schrott ----------
function runSpider(setup: (sim: GoldenRoomSim) => EnemyState, ticks: number) {
  const sim = freshSim();
  sim.state.room.pits = []; sim.state.room.blockers = []; sim.state.crates = []; sim.state.debris = [];
  const e = setup(sim);
  const c = sim.state.captain; const cx = c.x, cy = c.y;
  let lunges = 0, stuck = 0, still = 0, maxStill = 0, lx = e.x, ly = e.y, prev = e.phase;
  for (let t = 0; t < ticks; t++) {
    c.hp = 9999; c.x = cx; c.y = cy; c.iFrameTicks = 0;
    sim.step(idle);
    if (e.phase === 'lunge' && prev !== 'lunge') lunges++;
    if (e.phase === 'recover' && prev !== 'recover' && e.lungeBlocked) stuck++;
    prev = e.phase;
    if (e.phase === 'stalk' && Math.hypot(e.x - lx, e.y - ly) < 0.01) still++; else still = 0;
    maxStill = Math.max(maxStill, still); lx = e.x; ly = e.y;
  }
  return { lunges, stuck, maxStill, sim, e };
}
const deb = (kind: 'rubble_s' | 'rubble_m' | 'barrel', x: number, y: number, w: number, h: number) =>
  ({ id: 900 + Math.round(x), kind, x, y, w, h, destructible: kind !== 'rubble_m', broken: false, hitFlashTicks: 0 });
{
  // Kiste zwischen Spinne und Spieler
  let r = runSpider((sim) => {
    sim.state.crates = [{ id: 901, x: 320, y: 200, opened: false, openingTicks: 0, slots: [] }];
    const c = sim.state.captain; c.x = 350; c.y = 196;
    return place(sim, 'sector1_scrap_spider', 285, 196);
  }, 600);
  if (r.lunges < 2 || r.stuck < 1) errs.push(`spider vs crate in between: lunges=${r.lunges} stuck=${r.stuck}`);
  // Spieler steht direkt vor Schrott / Tonne
  for (const kind of ['rubble_m', 'barrel'] as const) {
    r = runSpider((sim) => {
      sim.state.debris = [deb(kind, 320, 200, kind === 'barrel' ? 18 : 26, kind === 'barrel' ? 12 : 14)];
      const c = sim.state.captain; c.x = 320; c.y = 214;
      return place(sim, 'sector1_scrap_spider', 260, 214);
    }, 600);
    if (r.lunges < 2) errs.push(`spider no attack with captain in front of ${kind}: lunges=${r.lunges}`);
    if (r.maxStill > 90) errs.push(`spider frozen near ${kind}: ${r.maxStill} ticks`);
  }
  // dicht am Spieler neben einer Wand-Barriere: nie länger als 90 Ticks regungslos im stalk
  r = runSpider((sim) => {
    sim.state.room.blockers = [{ x: 300, y: 150, w: 40, h: 40 }];
    const c = sim.state.captain; c.x = 320; c.y = 205;
    return place(sim, 'sector1_scrap_spider', 334, 206);
  }, 900);
  if (r.maxStill > 90 || r.lunges < 2) errs.push(`spider close to captain near blocker: still=${r.maxStill} lunges=${r.lunges}`);
  // diagonal in Schrott -> festgerammt, Fußbox nie im Schrott
  {
    const sim = freshSim();
    sim.state.room.pits = []; sim.state.crates = []; sim.state.room.blockers = [];
    sim.state.debris = [deb('rubble_m', 320, 200, 26, 14)];
    const e = place(sim, 'sector1_scrap_spider', 280, 240);
    sim.state.captain.x = 330; sim.state.captain.y = 160;
    e.lungeDirX = 0.707; e.lungeDirY = -0.707;
    const res = lungeOnce(sim, e);
    if (!res.stuck) errs.push(`spider diagonal into scrap not stuck: ${JSON.stringify(res)}`);
    const d = sim.state.debris[0]!;
    if (e.x + 10 > d.x - d.w / 2 && e.x - 10 < d.x + d.w / 2 && e.y > d.y - d.h - 6 && e.y - 9 < d.y) errs.push('spider foot inside scrap');
  }
}

// --- 2) Schienenläufer: Bewegung nur auf einer Achse, Schüsse achsparallel -------------------------------------
{
  const sim = freshSim();
  const c = sim.state.captain;
  c.x = 220; c.y = 170; c.hp = c.maxHp = 9999;
  const e = place(sim, 'sector1_rail_runner', 420, 230);
  let diagonal = 0, shots = 0, bad = 0;
  for (let t = 0; t < 600; t++) {
    sim.state.captain.hp = 9999;
    const px = e.x, py = e.y, ph = e.phase;
    sim.step(idle);
    if (ph === 'stalk' && e.phase === 'stalk' && Math.abs(e.x - px) > 0.05 && Math.abs(e.y - py) > 0.05 && e.knockVx === 0) diagonal++;
    for (const p of sim.state.projectiles) {
      if (p.fromPlayer || (p as { _seen?: boolean })._seen) continue;
      (p as { _seen?: boolean })._seen = true;
      shots++;
      if (Math.abs(p.vx) > 1e-6 && Math.abs(p.vy) > 1e-6) bad++;
    }
  }
  if (shots < 3) errs.push(`rail runner fired ${shots} shots`);
  if (bad) errs.push(`rail runner fired ${bad} diagonal shots`);
  if (diagonal > 6) errs.push(`rail runner moved diagonally ${diagonal} ticks`);
}

// --- 3) Lade-Mech: Front blockt, Rücken und offener Schild nicht ---------------------------------------------------
{
  const sim = freshSim();
  const e = place(sim, 'sector1_loader_mech', 320, 200);
  const def = getEnemyDef(e.typeId);
  e.aimX = 1; e.aimY = 0; e.shieldOpen = false;
  if (!isFrontBlocked(e, def, 360, 190)) errs.push('mech: frontal hit not blocked');
  if (isFrontBlocked(e, def, 280, 190)) errs.push('mech: hit from behind blocked');
  e.shieldOpen = true;
  if (isFrontBlocked(e, def, 360, 190)) errs.push('mech: open shield still blocks');
  // über die echte Trefferlogik: Schwerthieb von vorne -> 0 Schaden
  e.shieldOpen = false; e.phase = 'stalk';
  const hp0 = e.hp;
  const c = sim.state.captain; c.x = 350; c.y = 200;
  (sim as unknown as { applyCaptainAttackHits(c: unknown, r: unknown): void }).applyCaptainAttackHits(c, { x: 320, y: 170, w: 40, h: 40 });
  if (e.hp !== hp0) errs.push(`mech: frontal sword hit dealt damage (${hp0}->${e.hp})`);
  c.x = 290;
  (sim as unknown as { applyCaptainAttackHits(c: unknown, r: unknown): void }).applyCaptainAttackHits(c, { x: 290, y: 170, w: 40, h: 40 });
  if (e.hp >= hp0) errs.push('mech: hit from behind dealt no damage');
}

// --- 3b) Lade-Mech (2.2-A4c): Vorstoß trifft auf ~70 px, Schritte stampfen ------------------------------------------
{
  const sim = freshSim();
  const c = sim.state.captain;
  c.x = 250; c.y = 200; c.hp = c.maxHp = 9999;
  const e = place(sim, 'sector1_loader_mech', 330, 200);
  e.aimX = -1; e.aimY = 0;
  let lungeX0 = 0, lungeDist = 0, steps = 0, hit = false;
  void lungeX0;
  const hp0 = c.hp;
  const origSound = (sim as unknown as { bus: EventBus }).bus;
  origSound.subscribe((ev) => { if (ev.type === 'sound' && ev.name === 'sfx:mech_step') steps++; });
  for (let t = 0; t < 400 && !hit; t++) {
    sim.step(idle);
    if (c.hp < hp0) hit = true;
  }
  if (!hit) errs.push('mech: lunge from 80 px did not hit');
  // Vorstoß-Weite im freien Raum: Kapitän weicht beim Losstoßen weit aus
  {
    const s3 = freshSim();
    const c3 = s3.state.captain; c3.x = 250; c3.y = 200; c3.hp = c3.maxHp = 9999;
    const m = place(s3, 'sector1_loader_mech', 330, 200);
    m.aimX = -1; m.aimY = 0;
    for (let t = 0; t < 300; t++) {
      const before = m.phase;
      s3.step(idle);
      if (before !== 'lunge' && m.phase === 'lunge') { lungeX0 = m.x; c3.x = 60; }
      if (before === 'lunge' && m.phase !== 'lunge') { lungeDist = lungeX0 - m.x; break; }
    }
  }
  if (lungeDist < 45) errs.push(`mech: lunge only ${lungeDist.toFixed(1)} px`);
  // weit weg -> läuft -> Stampfschritte
  const sim2 = freshSim();
  const c2 = sim2.state.captain; c2.x = 120; c2.y = 200; c2.hp = c2.maxHp = 9999;
  place(sim2, 'sector1_loader_mech', 420, 200);
  let st2 = 0;
  (sim2 as unknown as { bus: EventBus }).bus.subscribe((ev) => { if (ev.type === 'sound' && ev.name === 'sfx:mech_step') st2++; });
  for (let t = 0; t < 240; t++) sim2.step(idle);
  if (st2 < 4) errs.push(`mech: only ${st2} footsteps in 4 s of walking`);
  void steps;
}

// --- 4) Spawn-Pool: nur Gegner mit fertigen Sprites ------------------------------------------------------------------
{
  const sim = freshSim();
  const seen = new Set<string>();
  for (let i = 0; i < 400; i++) seen.add((sim as unknown as { pickEnemyType(f: number): string }).pickEnemyType(1 + (i % 3)));
  for (const id of seen) if (getEnemyDef(id).spriteReady === false) errs.push(`pool spawned ${id} without sprites`);
  if (!seen.has('sector1_scrap_spider')) errs.push('pool never spawns the spider');
}

if (errs.length) { console.error('FAIL', errs); process.exit(1); }
console.log('OK enemy_ai: Spinne Stop-and-Go/Telegraph/Lunge/Recover + aimLock, Wand=fest/Abgrund=Bremsen, Panzer, Schienenläufer achsgebunden, Lade-Mech Front-Schild, Pool nur spriteReady');
