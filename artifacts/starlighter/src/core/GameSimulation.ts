import enemyData from '../../data/enemies.json';
import itemData from '../../data/items.json';
import roomData from '../../data/rooms.json';
import { EventBus } from './EventBus';
import { distanceSquared, normalizedDirection, rectanglesOverlap } from './geometry';
import type {
  CrateState,
  EnemyState,
  Facing,
  GameState,
  InputFrame,
  PlayerState,
  ProjectileState,
  Rect,
  RelicState,
} from './types';

const ROOM = roomData.goldenRoom;
const ALIEN = enemyData.enemies[0];
const ITEMS = itemData.items;
const WALK_SPEED = 1.65;
const DASH_SPEED = 7.2;
const DASH_TICKS = 12;
const ATTACK_BUFFER_TICKS = 9;
const PLAYER_HURTBOX = { width: 27, height: 34 };

function makeEnemy(): EnemyState {
  return {
    x: ROOM.enemySpawn.x,
    y: ROOM.enemySpawn.y,
    hp: ALIEN.hp,
    maxHp: ALIEN.hp,
    phase: 'move',
    phaseTicks: 0,
    facing: 'down',
    flashTicks: 0,
    deathTicks: 0,
    attackCooldownTicks: 40,
  };
}

function makePlayer(): PlayerState {
  return {
    x: ROOM.playerSpawn.x,
    y: ROOM.playerSpawn.y,
    hp: 120,
    maxHp: 120,
    energy: 100,
    maxEnergy: 100,
    stim: 2,
    facing: 'up',
    dashTicks: 0,
    dashCooldownTicks: 0,
    dashX: 0,
    dashY: -1,
    invulnerableTicks: 0,
    attackTicks: 0,
    attackBufferTicks: 0,
    comboStep: 0,
    comboResetTicks: 0,
    attackDidHit: false,
    shieldActive: false,
    parryTicks: 0,
    hurtFlashTicks: 0,
  };
}

function crateStates(): CrateState[] {
  return ROOM.crates.map((crate) => ({
    id: crate.id,
    x: crate.x,
    y: crate.y,
    hp: 3,
    destroyed: false,
    dropId: crate.drop,
  }));
}

function facingFromVector(x: number, y: number, fallback: Facing): Facing {
  if (Math.abs(x) < 0.01 && Math.abs(y) < 0.01) return fallback;
  if (Math.abs(x) > Math.abs(y)) return x < 0 ? 'left' : 'right';
  return y < 0 ? 'up' : 'down';
}

function playerBodyRect(x: number, y: number): Rect {
  return { x: x - 9, y: y - 8, width: 18, height: 8 };
}

function playerHurtRect(player: PlayerState): Rect {
  return {
    x: player.x - PLAYER_HURTBOX.width / 2,
    y: player.y - PLAYER_HURTBOX.height,
    width: PLAYER_HURTBOX.width,
    height: PLAYER_HURTBOX.height,
  };
}

function attackRect(player: PlayerState): Rect {
  const reach = 34;
  switch (player.facing) {
    case 'up':
      return { x: player.x - 18, y: player.y - 48, width: 36, height: reach };
    case 'down':
      return { x: player.x - 18, y: player.y - 2, width: 36, height: reach };
    case 'left':
      return { x: player.x - 48, y: player.y - 34, width: reach, height: 30 };
    case 'right':
      return { x: player.x + 14, y: player.y - 34, width: reach, height: 30 };
  }
}

function enemyRect(enemy: EnemyState): Rect {
  return { x: enemy.x - 15, y: enemy.y - 29, width: 30, height: 27 };
}

function projectileRect(projectile: ProjectileState): Rect {
  return { x: projectile.x - 5, y: projectile.y - 5, width: 10, height: 10 };
}

export class GameSimulation {
  readonly state: GameState;
  private nextId = 1;

  constructor(private readonly events: EventBus) {
    this.state = {
      tick: 0,
      player: makePlayer(),
      enemy: makeEnemy(),
      crates: crateStates(),
      relics: [],
      projectiles: [],
      cargo: [],
      hitStopTicks: 0,
      screenFlashTicks: 0,
      screenShake: 0,
      message: 'Frachtdeck · Signal stabil',
      messageTicks: 180,
      debugCredits: 0,
      debugChapter: 1,
      debugSeal: 1,
    };
  }

  step(input: InputFrame): void {
    if (this.state.hitStopTicks > 0) {
      this.state.hitStopTicks -= 1;
      return;
    }

    this.state.tick += 1;
    const player = this.state.player;
    if (this.state.messageTicks > 0) this.state.messageTicks -= 1;
    if (this.state.screenFlashTicks > 0) this.state.screenFlashTicks -= 1;
    this.state.screenShake *= 0.82;
    if (this.state.screenShake < 0.15) this.state.screenShake = 0;

    player.invulnerableTicks = Math.max(0, player.invulnerableTicks - 1);
    player.hurtFlashTicks = Math.max(0, player.hurtFlashTicks - 1);
    player.dashCooldownTicks = Math.max(0, player.dashCooldownTicks - 1);
    player.comboResetTicks = Math.max(0, player.comboResetTicks - 1);
    player.parryTicks = Math.max(0, player.parryTicks - 1);
    player.attackBufferTicks = Math.max(0, player.attackBufferTicks - 1);
    if (input.attackPressed) player.attackBufferTicks = ATTACK_BUFFER_TICKS;

    this.updatePlayer(input);
    this.updateAttack();
    this.updateEnemy();
    this.updateProjectiles();
    this.updateRelics();
  }

  private updatePlayer(input: InputFrame): void {
    const player = this.state.player;
    const move = normalizedDirection(input.moveX, input.moveY);
    if (move.x !== 0 || move.y !== 0) player.facing = facingFromVector(move.x, move.y, player.facing);

    if (input.dashPressed && player.dashCooldownTicks === 0) {
      const dashDirection =
        move.x === 0 && move.y === 0 ? this.vectorForFacing(player.facing) : move;
      player.dashX = dashDirection.x;
      player.dashY = dashDirection.y;
      player.facing = facingFromVector(dashDirection.x, dashDirection.y, player.facing);
      player.dashTicks = DASH_TICKS;
      player.dashCooldownTicks = 26;
      player.invulnerableTicks = DASH_TICKS;
      this.events.sfx('dash');
    }

    const dashing = player.dashTicks > 0;
    const dx = (dashing ? player.dashX * DASH_SPEED : move.x * WALK_SPEED);
    const dy = (dashing ? player.dashY * DASH_SPEED : move.y * WALK_SPEED);
    this.movePlayer(dx, dy, dashing);
    if (dashing) player.dashTicks -= 1;

    player.shieldActive = input.shieldDown && player.energy > 0;
    if (input.shieldPressed && player.shieldActive) {
      player.parryTicks = 8;
    }
    if (player.shieldActive) {
      player.energy = Math.max(0, player.energy - 0.38);
    } else {
      player.energy = Math.min(player.maxEnergy, player.energy + 0.12);
    }

    if (player.attackTicks > 0) player.attackTicks -= 1;
    if (player.attackTicks === 0 && player.attackBufferTicks > 0) {
      player.attackBufferTicks = 0;
      player.comboStep = player.comboResetTicks > 0 ? (player.comboStep % 3) + 1 : 1;
      player.comboResetTicks = 34;
      player.attackTicks = 14;
      player.attackDidHit = false;
      this.events.sfx('slash');
    }
  }

  private movePlayer(dx: number, dy: number, dashing: boolean): void {
    const player = this.state.player;
    const moveAxis = (axis: 'x' | 'y', amount: number): void => {
      if (amount === 0) return;
      const nx = axis === 'x' ? player.x + amount : player.x;
      const ny = axis === 'y' ? player.y + amount : player.y;
      const bounds = ROOM.bounds;
      if (
        nx < bounds.left ||
        nx > bounds.right ||
        ny < bounds.top ||
        ny > bounds.bottom ||
        this.overlapsCrate(nx, ny)
      ) {
        return;
      }
      const body = playerBodyRect(nx, ny);
      const overPit = ROOM.pits.some((pit) =>
        rectanglesOverlap(body, { x: pit.x, y: pit.y, width: pit.width, height: pit.height }),
      );
      if (overPit && !dashing) return;
      player.x = nx;
      player.y = ny;
    };

    moveAxis('x', dx);
    moveAxis('y', dy);
  }

  private overlapsCrate(x: number, y: number): boolean {
    const body = playerBodyRect(x, y);
    return this.state.crates.some(
      (crate) =>
        !crate.destroyed &&
        rectanglesOverlap(body, { x: crate.x - 14, y: crate.y - 20, width: 28, height: 18 }),
    );
  }

  private updateAttack(): void {
    const player = this.state.player;
    if (player.attackTicks <= 0 || player.attackDidHit) return;
    // The blade connects on the middle frames of each 14-tick swing.
    if (player.attackTicks > 9 || player.attackTicks < 5) return;
    player.attackDidHit = true;
    const swing = attackRect(player);
    let madeContact = false;

    const enemy = this.state.enemy;
    if (enemy.phase !== 'dead' && rectanglesOverlap(swing, enemyRect(enemy))) {
      this.damageEnemy(player.comboStep === 3 ? 2 : 1);
      madeContact = true;
    }

    for (const crate of this.state.crates) {
      if (crate.destroyed) continue;
      if (rectanglesOverlap(swing, { x: crate.x - 16, y: crate.y - 20, width: 32, height: 25 })) {
        crate.hp -= 1;
        madeContact = true;
        if (crate.hp <= 0) {
          crate.destroyed = true;
          this.spawnRelic(crate);
          this.events.sfx('crate_break');
          this.events.message('Relikt geborgen · Credits gibt es nicht als Dungeon-Drop.');
        }
      }
    }
    if (madeContact) this.events.sfx('hit');
  }

  private damageEnemy(amount: number): void {
    const enemy = this.state.enemy;
    enemy.hp = Math.max(0, enemy.hp - amount);
    enemy.flashTicks = 5;
    this.state.hitStopTicks = 3;
    this.state.screenFlashTicks = 3;
    this.state.screenShake = Math.max(this.state.screenShake, amount > 1 ? 8 : 5);
    if (enemy.hp === 0) {
      enemy.phase = 'dead';
      enemy.deathTicks = 36;
      this.events.message('Kontakt neutralisiert · Fracht sichern.');
    }
  }

  private updateEnemy(): void {
    const enemy = this.state.enemy;
    if (enemy.phase === 'dead') {
      enemy.deathTicks = Math.max(0, enemy.deathTicks - 1);
      return;
    }
    enemy.flashTicks = Math.max(0, enemy.flashTicks - 1);
    enemy.attackCooldownTicks = Math.max(0, enemy.attackCooldownTicks - 1);

    const player = this.state.player;
    enemy.facing = enemy.x <= player.x ? 'right' : 'left';
    const distance = Math.sqrt(distanceSquared(enemy.x, enemy.y - 14, player.x, player.y - 20));
    if (enemy.phase === 'telegraph') {
      enemy.phaseTicks -= 1;
      if (enemy.phaseTicks <= 0) {
        this.fireProjectile(enemy, player);
        enemy.phase = 'recover';
        enemy.phaseTicks = ALIEN.attackRecoveryTicks;
        this.events.sfx('alien_attack');
      }
      return;
    }
    if (enemy.phase === 'recover') {
      enemy.phaseTicks -= 1;
      if (enemy.phaseTicks <= 0) {
        enemy.phase = 'move';
        enemy.attackCooldownTicks = 32;
      }
      return;
    }
    if (distance < ALIEN.range && enemy.attackCooldownTicks === 0) {
      enemy.phase = 'telegraph';
      enemy.phaseTicks = ALIEN.telegraphTicks;
      this.events.sfx('telegraph');
      return;
    }
    if (distance > 52) {
      const direction = normalizedDirection(player.x - enemy.x, player.y - enemy.y);
      const nx = enemy.x + direction.x * ALIEN.speed;
      const ny = enemy.y + direction.y * ALIEN.speed;
      if (!ROOM.pits.some((pit) => rectanglesOverlap({ x: nx - 10, y: ny - 7, width: 20, height: 7 }, pit))) {
        enemy.x = nx;
        enemy.y = ny;
      }
    }
  }

  private fireProjectile(enemy: EnemyState, player: PlayerState): void {
    const direction = normalizedDirection(
      player.x - enemy.x,
      player.y - 22 - (enemy.y - 17),
    );
    this.state.projectiles.push({
      id: this.nextId++,
      owner: 'alien',
      x: enemy.x + (enemy.facing === 'right' ? 12 : -12),
      y: enemy.y - 17,
      vx: direction.x * ALIEN.projectileSpeed,
      vy: direction.y * ALIEN.projectileSpeed,
      damage: ALIEN.projectileDamage,
      lifeTicks: 100,
    });
  }

  private updateProjectiles(): void {
    const state = this.state;
    const player = state.player;
    const remaining: ProjectileState[] = [];
    for (const projectile of state.projectiles) {
      projectile.x += projectile.vx;
      projectile.y += projectile.vy;
      projectile.lifeTicks -= 1;
      if (projectile.lifeTicks <= 0) continue;

      if (projectile.owner === 'alien' && rectanglesOverlap(projectileRect(projectile), playerHurtRect(player))) {
        if (player.shieldActive) {
          if (player.parryTicks > 0) {
            const direction = normalizedDirection(state.enemy.x - projectile.x, state.enemy.y - projectile.y);
            projectile.owner = 'player';
            projectile.vx = direction.x * 5;
            projectile.vy = direction.y * 5;
            projectile.damage = Math.max(2, Math.round(projectile.damage * 1.4));
            player.energy = Math.min(player.maxEnergy, player.energy + 24);
            player.parryTicks = 0;
            this.events.sfx('parry_perfect');
            this.events.message('PERFEKTE PARADE · ENERGIE ZURÜCK');
            remaining.push(projectile);
          } else {
            player.energy = Math.max(0, player.energy - 16);
          }
          continue;
        }
        this.hurtPlayer(projectile.damage);
        continue;
      }

      if (projectile.owner === 'player' && state.enemy.phase !== 'dead' && rectanglesOverlap(projectileRect(projectile), enemyRect(state.enemy))) {
        this.damageEnemy(projectile.damage);
        continue;
      }
      remaining.push(projectile);
    }
    state.projectiles = remaining;
  }

  private hurtPlayer(amount: number): void {
    const player = this.state.player;
    if (player.invulnerableTicks > 0) return;
    player.hp = Math.max(0, player.hp - amount);
    player.invulnerableTicks = 45;
    player.hurtFlashTicks = 7;
    this.state.hitStopTicks = 3;
    this.state.screenFlashTicks = 3;
    this.state.screenShake = 10;
    this.events.sfx('player_hurt');
    this.events.message('HÜLLE BESCHÄDIGT · AUSWEICHEN');
  }

  private updateRelics(): void {
    const player = this.state.player;
    const remaining: RelicState[] = [];
    for (const relic of this.state.relics) {
      if (relic.collected) continue;
      relic.lifeTicks -= 1;
      if (relic.lifeTicks <= 0) continue;
      relic.x += relic.vx;
      relic.y += relic.vy;
      relic.vy = Math.min(2.6, relic.vy + 0.13);
      relic.vx *= 0.94;

      if (distanceSquared(relic.x, relic.y, player.x, player.y - 18) < 74 * 74) {
        const direction = normalizedDirection(player.x - relic.x, player.y - 18 - relic.y);
        relic.vx = direction.x * 3.3;
        relic.vy = direction.y * 3.3;
      }
      if (distanceSquared(relic.x, relic.y, player.x, player.y - 18) < 14 * 14) {
        relic.collected = true;
        this.state.cargo.push(relic.itemId);
        this.events.sfx('relic_pickup');
        this.events.message(`${this.itemName(relic.itemId)} gesichert`);
        continue;
      }
      remaining.push(relic);
    }
    this.state.relics = remaining;
  }

  private spawnRelic(crate: CrateState): void {
    const direction = crate.x < this.state.player.x ? -1 : 1;
    this.state.relics.push({
      id: this.nextId++,
      itemId: crate.dropId,
      x: crate.x,
      y: crate.y - 18,
      vx: direction * 1.6,
      vy: -2.3,
      lifeTicks: 900,
      collected: false,
    });
  }

  private itemName(itemId: string): string {
    return ITEMS.find((item) => item.id === itemId)?.name ?? itemId;
  }

  private vectorForFacing(facing: Facing): { x: number; y: number } {
    switch (facing) {
      case 'up':
        return { x: 0, y: -1 };
      case 'down':
        return { x: 0, y: 1 };
      case 'left':
        return { x: -1, y: 0 };
      case 'right':
        return { x: 1, y: 0 };
    }
  }

  respawnEnemy(): void {
    this.state.enemy = makeEnemy();
    this.state.projectiles = [];
    this.events.message('Schrottläufer neu initialisiert');
  }

  toggleDebugChapter(): void {
    this.state.debugChapter = this.state.debugChapter === 1 ? 2 : 1;
  }

  toggleDebugSeal(): void {
    this.state.debugSeal = this.state.debugSeal === 1 ? 2 : 1;
  }

  addDebugCredits(): void {
    this.state.debugCredits += 10_000;
  }

  getPlayerHitbox(): Rect {
    return playerBodyRect(this.state.player.x, this.state.player.y);
  }

  getPlayerHurtbox(): Rect {
    return playerHurtRect(this.state.player);
  }

  getEnemyHitbox(): Rect | null {
    return this.state.enemy.phase === 'dead' ? null : enemyRect(this.state.enemy);
  }
}
