/**
 * 2.2-A1: Archetyp-Verhalten der Sektor-1-Gegner (renderfrei, deterministisch).
 *
 * Jeder Archetyp ist ein eigenes kleines Kampf-Rätsel (ENEMY_DESIGN_AI_GUIDELINE.md §3) und durchläuft
 * dieselbe 4-Phasen-Kampflogik (§4):
 *   POSITION ('stalk')  →  TELEGRAPH ('plant_telegraph', aimLock)  →  EXECUTE ('lunge')  →  RECOVER ('recover')
 * Die Zahlen kommen ausschließlich aus data/enemies.json (`ai`-Block) – keine Sonderwerte pro Monster im Code.
 *
 * - skitter_charger (Schrott-Spinne): Stop-and-Go in kurzen Etappen schräg auf den Spieler zu (kein Homing-Kleben),
 *   stoppt, zittert, Richtung rastet nach `aimLockAt` ein, gerader Bohr-Vorstoß. Danach verwundbar; prallt der
 *   Vorstoß gegen ein Hindernis, steckt der Bohrer länger fest (`stuckRecoverTicks`).
 *   Lösung: im rechten Winkel zur eingerasteten Linie ausweichen und von der Seite kontern.
 * - axis_patrol_shooter (Sensor-Schienenläufer): fährt nur auf EINER Achse in die Zeile/Spalte des Spielers,
 *   hält Abstand, lädt auf und feuert eine gerade Salve. Lösung: aus der Linie treten oder perfekt parieren
 *   (reflektiert – vorhandene Parade-Logik in updateProjectiles).
 * - directional_shield_bearer (Lade-Mech): rückt langsam vor, Schild-Richtung dreht nur träge nach
 *   (`turnDegPerTick`) → Frontaltreffer prallen ab (`isFrontBlocked`). Holt zum Schildstoß aus, danach ist der
 *   Schild offen. Lösung: umrollen in den Rücken oder Stoß provozieren und das offene Fenster nutzen.
 */
import type { CaptainState, EnemyDef, EnemyState, ProjectileState, Rect } from './types';

type EnemyAiDef = EnemyDef;

/** 2.2-S: gegner-eigener Ton (enemies.json `sfx`) oder allgemeiner Ersatz. */
export function enemySfx(def: { sfx?: EnemyAiDef['sfx'] }, slot: keyof NonNullable<EnemyAiDef['sfx']>, fallback: string): string {
  const k = def.sfx?.[slot];
  return k ? `sfx:${k}` : fallback;
}

/** Dienste der Simulation, die ein Archetyp benutzen darf (hält die KI frei von Sim-Interna). */
export interface EnemyAiHost {
  captain: CaptainState;
  move(e: EnemyState, dx: number, dy: number): void;
  clearPath(x1: number, y1: number, x2: number, y2: number): boolean;
  /** Linie ohne Abgrund (feste Hindernisse sind erlaubt – die Spinne rammt sich dann fest). Endpunkt-Nähe zählt nicht. */
  pitFreePath(x1: number, y1: number, x2: number, y2: number): boolean;
  flowDir(x: number, y: number): { x: number; y: number };
  hitCaptain(dmg: number, fromX: number, fromY: number, e: EnemyState): void;
  captainHurtbox(): Rect;
  spawnProjectile(p: Omit<ProjectileState, 'id'>): void;
  /** Festes Hindernis (Wand, Raumrand, Trennwand, Truhe, Trümmer) an Fußposition x/y – Abgründe zählen NICHT. */
  solidAt(x: number, y: number): boolean;
  /** nur Raumgrenze (Wand), ohne Hindernisse */
  wallAt(x: number, y: number): boolean;
  dust(x: number, y: number): void;
  /** Aufprall-Effekt (Funken + Bröckel) an x/y. */
  impact(x: number, y: number): void;
  sound(id: string): void;
  shake(intensity: number): void;
  rand(): number;
}

const DT = 1 / 60;
const DEG = Math.PI / 180;

function overlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function faceX(e: EnemyState, dirX: number): void {
  if (Math.abs(dirX) > 0.08) e.facing = dirX >= 0 ? 'right' : 'left';
}

function setAim(e: EnemyState, x: number, y: number): void {
  const l = Math.hypot(x, y) || 1;
  e.aimX = x / l;
  e.aimY = y / l;
}

/** Gemeinsamer TELEGRAPH-Schritt: Richtung folgt dem Spieler bis `aimLockAt`, danach eingefroren. Gibt true zurück, wenn die Phase endet. */
function telegraphTick(e: EnemyState, def: EnemyAiDef, h: EnemyAiHost, track: boolean): boolean {
  e.phaseTicks -= 1;
  const lockAt = def.ai?.aimLockAt ?? 0.4;
  const elapsed = 1 - e.phaseTicks / Math.max(1, e.telegraphTotalTicks);
  if (track && elapsed < lockAt) {
    setAim(e, h.captain.x - e.x, h.captain.y - e.y);
    e.lungeDirX = e.aimX;
    e.lungeDirY = e.aimY;
  }
  faceX(e, e.lungeDirX);
  e.telegraphFlash = Math.floor(e.phaseTicks / 4) % 2 === 0;
  return e.phaseTicks <= 0;
}

function startTelegraph(e: EnemyState, def: EnemyAiDef, h: EnemyAiHost, dirX: number, dirY: number): void {
  e.phase = 'plant_telegraph';
  e.phaseTicks = def.telegraphTicks;
  e.telegraphTotalTicks = def.telegraphTicks;
  setAim(e, dirX, dirY);
  e.lungeDirX = e.aimX;
  e.lungeDirY = e.aimY;
  e.attackHitApplied = false;
  e.moving = false;
  h.sound(enemySfx(def, 'telegraph', 'sfx:telegraph'));
}

function startRecover(e: EnemyState, ticks: number): void {
  e.phase = 'recover';
  e.phaseTicks = ticks;
  e.vx = 0;
  e.vy = 0;
  e.moving = false;
  e.activeAttackHitbox = null;
}

function lungeHitbox(e: EnemyState, def: EnemyAiDef): Rect {
  const hb = def.ai?.hitbox ?? { w: 20, h: 16, reach: 10 };
  const cx = e.x + e.lungeDirX * hb.reach;
  const cy = e.y - hb.h * 0.5 + e.lungeDirY * hb.reach * 0.6;
  return { x: cx - hb.w * 0.5, y: cy - hb.h * 0.5, w: hb.w, h: hb.h };
}

/** EXECUTE für Vorstoß-Angriffe (Spinne: Bohr-Lunge, Lade-Mech: Schildstoß). Gibt zurück, ob gegen ein Hindernis geprallt. */
function lungeTick(e: EnemyState, def: EnemyAiDef, h: EnemyAiHost): boolean {
  e.phaseTicks -= 1;
  const px = e.x;
  const py = e.y;
  h.move(e, e.vx * DT, e.vy * DT);
  const expected = Math.hypot(e.vx, e.vy) * DT;
  // Fortschritt entlang der Stoßrichtung: rutscht ein diagonaler Vorstoß nur noch an einer Kante entlang (eine Achse
  // gesperrt), sind das ~50 % -> zählt als Aufprall statt als stilles Vorbeischlittern.
  const along = (e.x - px) * e.lungeDirX + (e.y - py) * e.lungeDirY;
  const blocked = expected > 1 && along < expected * 0.6;
  const drag = def.ai?.lungeDrag ?? 0.9;
  e.vx = blocked ? 0 : e.vx * drag;
  e.vy = blocked ? 0 : e.vy * drag;
  e.activeAttackHitbox = lungeHitbox(e, def);
  if (!e.attackHitApplied && h.captain.fallTicks === 0 && overlap(e.activeAttackHitbox, h.captainHurtbox())) {
    e.attackHitApplied = true;
    h.hitCaptain(def.meleeDamage, e.x, e.y, e);
  }
  return blocked;
}

// ---------------------------------------------------------------------------------------------------------------
// skitter_charger · Schrott-Spinne
// ---------------------------------------------------------------------------------------------------------------
export function updateSkitterCharger(e: EnemyState, def: EnemyAiDef, h: EnemyAiHost): void {
  const ai = def.ai ?? {};
  const cap = h.captain;
  const dx = cap.x - e.x;
  const dy = cap.y - e.y;
  const dist = Math.hypot(dx, dy) || 1;
  e.telegraphFlash = false;
  e.activeAttackHitbox = null;
  e.invulnerable = false;

  if (e.phase === 'stalk') {
    const engage = ai.engageRange ?? 80;
    if (e.attackCooldownTicks > 0) e.attackCooldownTicks -= 1;
    // Angriff nur aus einer Pause heraus (Stop → Telegraph), nie mitten aus der Etappe und nicht während der Abklingzeit
    // Kiste/Tonne/Schrott zwischen Spinne und Spieler hält sie NICHT ab: sie stößt trotzdem und rammt sich ggf. fest.
    // Nur ein Abgrund in der Bahn verhindert den Angriff.
    if (e.stepTicks <= 0 && e.attackCooldownTicks <= 0 && dist <= engage && cap.fallTicks === 0 && h.pitFreePath(e.x, e.y, cap.x, cap.y)) {
      startTelegraph(e, def, h, dx, dy);
      return;
    }
    if (e.stepTicks > 0) {
      // Etappe: schräg versetzt auf den Spieler zu, um Gruben herum über das Flow-Field
      e.stepTicks -= 1;
      e.moving = true;
      let dirX = e.aimX;
      let dirY = e.aimY;
      if (!h.clearPath(e.x, e.y, cap.x, cap.y)) {
        const f = h.flowDir(e.x, e.y);
        // Flow-Field kennt in Spielernähe keine Richtung (gleiche Zelle) -> direkt weiter statt stehen zu bleiben
        if (Math.hypot(f.x, f.y) > 0.1) { dirX = f.x; dirY = f.y; }
      }
      faceX(e, dirX);
      const sp = ai.stepSpeed ?? def.speed;
      const bx = e.x, by = e.y;
      h.move(e, (dirX * sp + e.knockVx) * DT, (dirY * sp + e.knockVy) * DT);
      if (Math.hypot(e.x - bx, e.y - by) < sp * DT * 0.3) {
        // Etappe läuft gegen ein Hindernis -> um 90° drehen (freie Seite), damit sie nie auf der Stelle hängt
        const side = h.rand() < 0.5 ? 1 : -1;
        const ok = !h.solidAt(e.x - dirY * side * 6, e.y + dirX * side * 6);
        setAim(e, -dirY * (ok ? side : -side), dirX * (ok ? side : -side));
      }
      if (e.stepTicks === 0) {
        const [a = 16, b = 28] = ai.pauseTicks ?? [];
        e.pauseTicks = Math.round(a + h.rand() * (b - a));
      }
    } else {
      // Pause: ruhig stehen (Idle), dann neue Etappe mit seitlichem Versatz wählen
      e.moving = false;
      h.move(e, e.knockVx * DT, e.knockVy * DT);
      e.pauseTicks -= 1;
      if (e.pauseTicks <= 0) {
        const off = (h.rand() * 2 - 1) * (ai.stepAngleDeg ?? 35) * DEG;
        const base = Math.atan2(dy, dx);
        setAim(e, Math.cos(base + off), Math.sin(base + off));
        e.stepTicks = ai.stepTicks ?? 16;
        h.sound(enemySfx(def, 'step', ''));
      }
    }
  } else if (e.phase === 'plant_telegraph') {
    if (telegraphTick(e, def, h, true)) {
      // Vorstoß würde sofort in einen Abgrund laufen (Spieler über Grube gerollt) → abbrechen statt hineinstürzen.
      // Eine Wand direkt davor ist dagegen erlaubt: dann rammt sie sich fest (großes Konterfenster).
      const ahead = { x: e.x + e.lungeDirX * 24, y: e.y + e.lungeDirY * 24 };
      if (!h.clearPath(e.x, e.y, ahead.x, ahead.y) && !h.solidAt(ahead.x, ahead.y)) {
        e.phase = 'stalk';
        e.pauseTicks = 12;
        return;
      }
      e.phase = 'lunge';
      e.phaseTicks = def.attackTicks;
      const sp = ai.lungeSpeed ?? 250;
      e.vx = e.lungeDirX * sp;
      e.vy = e.lungeDirY * sp;
      e.lungeBlocked = false;
      e.stuckDir = null;
      h.dust(e.x - e.lungeDirX * 10, e.y);
      h.sound(enemySfx(def, 'attack', 'sfx:dash'));
    }
  } else if (e.phase === 'lunge') {
    if (lungeTick(e, def, h)) {
      // Gestoppt: festes Hindernis → Bohrer steckt fest. Abgrundkante → nur abgebremst (normales Recover).
      // Welche Achse ist zu? (diagonal: nur die gesperrte Achse zählt; beide zu -> die dominante)
      const sgx = Math.abs(e.lungeDirX) > 0.2 ? Math.sign(e.lungeDirX) : 0;
      const sgy = Math.abs(e.lungeDirY) > 0.2 ? Math.sign(e.lungeDirY) : 0;
      const xHit = sgx !== 0 && h.solidAt(e.x + sgx * 8, e.y); // 8 px > ein Vorstoß-Tick (~5,7 px): Bewegung stoppt evtl. vor der Kante
      const yHit = sgy !== 0 && h.solidAt(e.x, e.y + sgy * 8);
      if (xHit || yHit) {
        e.lungeBlocked = true;
        const useX = xHit && (!yHit || Math.abs(e.lungeDirX) >= Math.abs(e.lungeDirY));
        e.stuckDir = useX ? (sgx > 0 ? 'right' : 'left') : sgy > 0 ? 'down' : 'up';
        // bündig an die Kante (Fußbox berührt das Hindernis) -> Renderer kann den Bohrer exakt an der Kante enden lassen
        const sx = e.stuckDir === 'right' ? 1 : e.stuckDir === 'left' ? -1 : 0;
        const sy = e.stuckDir === 'down' ? 1 : e.stuckDir === 'up' ? -1 : 0;
        for (let i = 0; i < 8 && !h.solidAt(e.x + sx, e.y + sy); i++) { e.x += sx; e.y += sy; }
        e.stuckOnWall = h.wallAt(e.x + sx, e.y + sy);
        h.sound(enemySfx(def, 'stuck', 'sfx:hit_blocked'));
        const ix = e.x + sx * 10;
        const iy = e.stuckDir === 'up' ? e.y - 26 : e.stuckDir === 'down' ? e.y : e.y - 10;
        h.impact(ix, iy);
        h.shake(2.2);
        h.sound('sfx:hit_blocked');
      }
      startRecover(e, e.lungeBlocked ? ai.stuckRecoverTicks ?? def.recoverTicks : def.recoverTicks);
    } else if (e.phaseTicks <= 0) {
      startRecover(e, def.recoverTicks);
    }
  } else if (e.phase === 'recover') {
    e.phaseTicks -= 1;
    // festgerammt: Rückstoß schiebt sie nicht aus der Wand
    if (e.lungeBlocked) {
      e.knockVx = 0; e.knockVy = 0;
      // Bohrer mahlt im Hindernis: alle 24 Ticks kleine Bröckel an der Eintrittsstelle (große Funken nur beim Aufprall)
      if (e.stuckDir && e.phaseTicks > 12 && e.phaseTicks % 24 === 0) {
        const tx = e.stuckDir === 'right' ? 10 : e.stuckDir === 'left' ? -10 : 0;
        const ty = e.stuckDir === 'up' ? -22 : e.stuckDir === 'down' ? 0 : -6;
        h.dust(e.x + tx, e.y + ty);
      }
    }
    else h.move(e, e.knockVx * DT, e.knockVy * DT);
    if (e.phaseTicks <= 0) {
      // Rückzugs-Etappe vom Spieler weg + Abklingzeit → klarer Rhythmus statt Dauer-Vorstoß auf Kontaktdistanz
      e.phase = 'stalk';
      e.lungeBlocked = false;
      e.stuckDir = null;
      const away = Math.atan2(-dy, -dx) + (h.rand() * 2 - 1) * 40 * DEG;
      setAim(e, Math.cos(away), Math.sin(away));
      e.stepTicks = ai.retreatTicks ?? 14;
      e.attackCooldownTicks = ai.cooldownTicks ?? 60;
    }
  }
}

// ---------------------------------------------------------------------------------------------------------------
// axis_patrol_shooter · Sensor-Schienenläufer
// ---------------------------------------------------------------------------------------------------------------
export function updateAxisShooter(e: EnemyState, def: EnemyAiDef, h: EnemyAiHost): void {
  const ai = def.ai ?? {};
  const cap = h.captain;
  const dx = cap.x - e.x;
  const dy = cap.y - e.y;
  e.telegraphFlash = false;
  e.activeAttackHitbox = null;
  e.invulnerable = false;
  const tol = ai.alignTolerance ?? 5;

  if (e.phase === 'stalk') {
    if (e.pauseTicks > 0) e.pauseTicks -= 1; // Abklingzeit nach einer Salve
    // Achse wählen, auf der der Spieler schneller „in die Linie“ zu bekommen ist
    const alignRow = Math.abs(dy) <= Math.abs(dx); // gleiche Zeile → horizontal schießen
    const off = alignRow ? dy : dx;
    const along = alignRow ? dx : dy;
    const aligned = Math.abs(off) <= tol;
    const range = Math.abs(along);
    if (aligned && e.pauseTicks <= 0 && range <= def.rangedRange && cap.fallTicks === 0 && h.clearPath(e.x, e.y, cap.x, cap.y)) {
      e.view = alignRow ? null : dy > 0 ? 'down' : 'up';
      if (alignRow) faceX(e, dx);
      startTelegraph(e, def, h, alignRow ? Math.sign(dx) || 1 : 0, alignRow ? 0 : Math.sign(dy) || 1);
      return;
    }
    let mx = 0;
    let my = 0;
    if (!aligned) {
      // Schiene: nur senkrecht zur Schussachse fahren
      if (alignRow) my = Math.sign(off);
      else mx = Math.sign(off);
    } else if (range < (ai.minRange ?? 80)) {
      // zu nah: entlang der Schussachse zurückweichen
      if (alignRow) mx = -Math.sign(along);
      else my = -Math.sign(along);
    }
    e.moving = mx !== 0 || my !== 0;
    if (e.moving) {
      // 2.2-A3: Magnet-Rollen surren beim Fahren (Takt = Länge von rail_move)
      e.stepTicks -= 1;
      if (e.stepTicks <= 0) {
        h.sound(enemySfx(def, 'step', ''));
        e.stepTicks = ai.footstepTicks ?? 26;
      }
    } else {
      e.stepTicks = 0;
    }
    // 2.2-A3b: in Fahrtrichtung drehen (senkrecht -> Front-/Rückansicht, Räder rollen sichtbar); steht er, schaut die Linse
    // auf der Schussachse zum Spieler (bei senkrechter Achse also hoch/runter).
    if (my !== 0) e.view = my > 0 ? 'down' : 'up';
    else if (mx !== 0) { e.view = null; faceX(e, mx); }
    else if (!alignRow && aligned) e.view = dy > 0 ? 'down' : 'up';
    else { e.view = null; faceX(e, dx); }
    const px = e.x;
    const py = e.y;
    h.move(e, (mx * def.speed + e.knockVx) * DT, (my * def.speed + e.knockVy) * DT);
    if (e.moving && Math.hypot(e.x - px, e.y - py) < 0.05) {
      // Schiene blockiert (Grube/Wand) → kurz über das Flow-Field ausweichen
      const f = h.flowDir(e.x, e.y);
      h.move(e, f.x * def.speed * DT, f.y * def.speed * DT);
    }
  } else if (e.phase === 'plant_telegraph') {
    // Richtung ist achsgebunden und steht von Beginn an fest (aimLock)
    if (e.lungeDirY !== 0) e.view = e.lungeDirY > 0 ? 'down' : 'up';
    else { e.view = null; faceX(e, e.lungeDirX); }
    if (telegraphTick(e, def, h, false)) {
      e.phase = 'lunge';
      e.shotsLeft = ai.burst ?? 3;
      e.phaseTicks = 0;
    }
  } else if (e.phase === 'lunge') {
    e.phaseTicks -= 1;
    if (e.phaseTicks <= 0 && e.shotsLeft > 0) {
      e.shotsLeft -= 1;
      e.phaseTicks = ai.burstGapTicks ?? 9;
      const muzzle = 15; // 2.2-A3: Schuss kommt aus der Linse (Sprite: ~15 px vor, ~12 px über der Radlinie)
      h.spawnProjectile({
        x: e.x + e.lungeDirX * muzzle,
        y: e.y - 12 + e.lungeDirY * muzzle,
        vx: e.lungeDirX * def.projectileSpeed,
        vy: e.lungeDirY * def.projectileSpeed,
        radius: ai.projectileRadius ?? 3,
        damage: def.projectileDamage,
        fromPlayer: false,
        lifeTicks: Math.ceil((def.rangedRange + 40) / Math.max(1, def.projectileSpeed) * 60),
        color: 'bio',
      });
      h.sound(enemySfx(def, 'attack', 'sfx:projectile'));
    }
    if (e.shotsLeft <= 0 && e.phaseTicks <= 0) {
      startRecover(e, def.recoverTicks);
    }
  } else if (e.phase === 'recover') {
    e.phaseTicks -= 1;
    h.move(e, e.knockVx * DT, e.knockVy * DT);
    if (e.phaseTicks <= 0) {
      e.phase = 'stalk';
      e.pauseTicks = ai.cooldownTicks ?? 45;
    }
  }
}

// ---------------------------------------------------------------------------------------------------------------
// directional_shield_bearer · Lade-Mech
// ---------------------------------------------------------------------------------------------------------------
export function updateShieldBearer(e: EnemyState, def: EnemyAiDef, h: EnemyAiHost): void {
  const ai = def.ai ?? {};
  const cap = h.captain;
  const dx = cap.x - e.x;
  const dy = cap.y - e.y;
  const dist = Math.hypot(dx, dy) || 1;
  e.telegraphFlash = false;
  e.activeAttackHitbox = null;
  e.invulnerable = false;

  if (e.phase === 'stalk') {
    e.shieldOpen = false;
    if (e.pauseTicks > 0) e.pauseTicks -= 1;
    // Schild dreht nur träge nach → Rollen um ihn herum öffnet den Rücken
    const want = Math.atan2(dy, dx);
    const cur = Math.atan2(e.aimY, e.aimX);
    let diff = want - cur;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const maxTurn = (ai.turnDegPerTick ?? 1.6) * DEG;
    const next = cur + Math.max(-maxTurn, Math.min(maxTurn, diff));
    setAim(e, Math.cos(next), Math.sin(next));
    faceX(e, e.aimX);

    const engage = ai.engageRange ?? 56;
    const facingPlayer = Math.abs(diff) < 30 * DEG;
    if (dist <= engage && facingPlayer && e.pauseTicks <= 0 && cap.fallTicks === 0 && h.clearPath(e.x, e.y, cap.x, cap.y)) {
      startTelegraph(e, def, h, e.aimX, e.aimY);
      return;
    }
    // langsam vorrücken, aber nur grob in Blickrichtung (kein seitliches Gleiten)
    let mx = e.aimX;
    let my = e.aimY;
    if (!h.clearPath(e.x, e.y, cap.x, cap.y)) {
      const f = h.flowDir(e.x, e.y);
      mx = f.x;
      my = f.y;
    }
    const step = dist > engage * 0.8 ? def.speed : 0;
    e.moving = step > 0;
    h.move(e, (mx * step + e.knockVx) * DT, (my * step + e.knockVy) * DT);
    // 2.2-A4c: schwere Stampfschritte (träge, bedrohlich) – im Laufen alle footstepTicks ein Schritt
    if (e.moving) {
      e.stepTicks -= 1;
      if (e.stepTicks <= 0) {
        e.stepTicks = ai.footstepTicks ?? 36;
        h.dust(e.x, e.y);
        h.shake(0.7);
        h.sound(enemySfx(def, 'step', ''));
      }
    } else {
      e.stepTicks = Math.min(e.stepTicks, 8);
    }
  } else if (e.phase === 'plant_telegraph') {
    // Ausholen: Schild geht zur Seite (offen), Richtung rastet bei aimLockAt ein
    e.shieldOpen = true;
    if (telegraphTick(e, def, h, true)) {
      e.phase = 'lunge';
      e.phaseTicks = def.attackTicks;
      const sp = ai.lungeSpeed ?? 150;
      e.vx = e.lungeDirX * sp;
      e.vy = e.lungeDirY * sp;
      setAim(e, e.lungeDirX, e.lungeDirY);
      h.dust(e.x, e.y);
      h.shake(3.6);
      h.sound(enemySfx(def, 'attack', 'sfx:heavy_swing'));
    }
  } else if (e.phase === 'lunge') {
    e.shieldOpen = true;
    const blocked = lungeTick(e, def, h);
    if (e.phaseTicks <= 0 || blocked) {
      // 2.2-A4c: Schild schlägt auf (Ende des Vorstoßes oder Wand) -> Staub + Wackeln, auch ohne Treffer spürbar
      h.dust(e.x + e.lungeDirX * 14, e.y + e.lungeDirY * 8);
      h.shake(blocked ? 4.2 : 2.8);
      h.sound(enemySfx(def, 'stuck', 'sfx:heavy_hit'));
      startRecover(e, def.recoverTicks);
    }
  } else if (e.phase === 'recover') {
    e.shieldOpen = true; // Konterfenster: Schild zur Seite
    e.phaseTicks -= 1;
    h.move(e, e.knockVx * DT, e.knockVy * DT);
    if (e.phaseTicks <= 0) {
      e.phase = 'stalk';
      e.shieldOpen = false;
      e.pauseTicks = ai.cooldownTicks ?? 40;
    }
  }
}

/**
 * Treffer abgewehrt? (Leitlinie §5: 0 Schaden, Funken, `sfx:hit_blocked`)
 * - `armored_until_recover` (Schrott-Spinne): Messingpanzer, nur in RECOVER (nach jedem Vorstoß; festgerammt länger) und im Stun verwundbar.
 * - `front_shield` (Lade-Mech): siehe isFrontBlocked.
 */
export function isHitBlocked(e: EnemyState, def: EnemyAiDef, fromX: number, fromY: number): boolean {
  if (e.phase === 'dead') return false;
  if (def.defenseMode === 'armored_until_recover') return e.phase !== 'recover' && e.phase !== 'stunned';
  return isFrontBlocked(e, def, fromX, fromY);
}

/** Front-Schild: blockt Treffer aus dem Kegel `shieldArcDeg` um die Blickrichtung, solange der Schild nicht offen ist. */
export function isFrontBlocked(e: EnemyState, def: EnemyAiDef, fromX: number, fromY: number): boolean {
  if (def.defenseMode !== 'front_shield' || e.shieldOpen || e.phase === 'dead') return false;
  const vx = fromX - e.x;
  const vy = fromY - (e.y - 10);
  const l = Math.hypot(vx, vy) || 1;
  const cos = (vx / l) * e.aimX + (vy / l) * e.aimY;
  return cos >= Math.cos(((def.shieldArcDeg ?? 140) / 2) * DEG);
}

export const ARCHETYPE_UPDATERS: Record<string, (e: EnemyState, def: EnemyAiDef, h: EnemyAiHost) => void> = {
  skitter_charger: updateSkitterCharger,
  axis_patrol_shooter: updateAxisShooter,
  directional_shield_bearer: updateShieldBearer,
};
