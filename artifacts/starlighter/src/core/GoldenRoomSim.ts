import enemiesData from '../../data/enemies.json';
import itemsData from '../../data/items.json';
import weaponsData from '../../data/weapons.json';
import { EventBus } from './EventBus.ts';
import { FIXED_STEP_SECONDS } from './FixedStepLoop.ts';
import type {
  CaptainState,
  CrateState,
  DebugState,
  Direction4,
  EnemyState,
  GoldenRoomSnapshot,
  InputSnapshot,
  LootState,
  OverlayVfxState,
  ProjectileState,
  Rect,
  RoomGeometry,
} from './types.ts';

const CAPTAIN_SPEED = 112; // px/s on 640x360 grid
const CAPTAIN_DASH_SPEED = 290;
const CAPTAIN_DASH_TICKS = 12; // 0.20 s i-frames
const CAPTAIN_DASH_COOLDOWN = 24;
const CAPTAIN_SHIELD_EN_START = 8;
const CAPTAIN_SHIELD_EN_DRAIN = 18; // EN/s
const CAPTAIN_EN_REGEN = 22; // EN/s
const PARRY_WINDOW_TICKS = 10; // ~166 ms perfect parry window
const PARRY_EN_RECOVER = 35;

// Hurtbox is intentionally 15-20% smaller than the 32x46 Chibi sprite body for fair combat feel
export const CAPTAIN_FOOT_BOX = { w: 18, h: 12 };
export const CAPTAIN_HURTBOX = { w: 22, h: 30 };
export const CRATE_BOX = { w: 30, h: 22 };
const ENEMY_FOOT_HALF_W = 14;
const ENEMY_FOOT_H = 14;

function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function getCaptainFootRect(c: CaptainState): Rect {
  return {
    x: c.x - CAPTAIN_FOOT_BOX.w * 0.5,
    y: c.y - CAPTAIN_FOOT_BOX.h,
    w: CAPTAIN_FOOT_BOX.w,
    h: CAPTAIN_FOOT_BOX.h,
  };
}

export function getCaptainHurtboxRect(c: CaptainState): Rect {
  return {
    x: c.x - CAPTAIN_HURTBOX.w * 0.5,
    y: c.y - CAPTAIN_HURTBOX.h - 4,
    w: CAPTAIN_HURTBOX.w,
    h: CAPTAIN_HURTBOX.h,
  };
}

export function getEnemyHurtboxRect(e: EnemyState): Rect {
  const def = enemiesData.enemies.corvette_crawler;
  return {
    x: e.x - def.hurtbox.width * 0.5,
    y: e.y - def.hurtbox.height - 4,
    w: def.hurtbox.width,
    h: def.hurtbox.height,
  };
}

export function getCrateRect(crate: CrateState): Rect {
  return {
    x: crate.x - CRATE_BOX.w * 0.5,
    y: crate.y - CRATE_BOX.h,
    w: CRATE_BOX.w,
    h: CRATE_BOX.h,
  };
}

export class GoldenRoomSim {
  readonly bus: EventBus;
  readonly state: GoldenRoomSnapshot;
  private nextId = 1;
  private rngSeed = 0x51a716;

  constructor(bus: EventBus) {
    this.bus = bus;
    const room = this.createRoomGeometry();
    this.state = {
      tick: 0,
      hitStopTicks: 0,
      shakeIntensity: 0,
      shakeOffsetX: 0,
      shakeOffsetY: 0,
      room,
      captain: this.createCaptain(),
      enemies: [],
      projectiles: [],
      crates: [],
      loots: [],
      vfx: [],
      noticeText: 'Frachtdeck · Signal stabil',
      noticeTicks: 0,
      debug: {
        open: false,
        showTexelGrid: false,
        showHitboxes: false,
        showLightLayer: true,
        showControlHint: true,
        sealLevel: 1,
        chapter: 1,
        sceneName: 'GOLDEN ROOM',
      },
    };
    this.populateEntities();
  }

  private nextRand(): number {
    this.rngSeed = (this.rngSeed * 1664525 + 1013904223) >>> 0;
    return this.rngSeed / 0xffffffff;
  }

  private createRoomGeometry(): RoomGeometry {
    // 640x360 = 20x11 tiles (32x32) + 4px top/bottom wall trim
    // Pixel-aligned to warm Sector 1 Cargo Deck background (thick 3/4 walls, 2 clean pit shafts, 4 corner amber pylons)
    return {
      walkBounds: { x: 64, y: 76, w: 512, h: 232 },
      pits: [
        // 2 recessed pit shafts compacted vertically (132..250) so top (56px) & bottom (58px) dodging passages stay roomy
        { x: 148, y: 132, w: 80, h: 118 },
        { x: 412, y: 132, w: 80, h: 118 },
      ],
      doors: [
        { id: 'north', x: 288, y: 20, w: 64, h: 52, orientation: 'horizontal' },
        { id: 'south', x: 288, y: 304, w: 64, h: 44, orientation: 'horizontal' },
        { id: 'west', x: 26, y: 156, w: 36, h: 56, orientation: 'vertical' },
        { id: 'east', x: 578, y: 156, w: 36, h: 56, orientation: 'vertical' },
      ],
      reactorLights: [
        // 4 warm amber energy pylons in room corners (subtle warm flicker, no white blowout)
        { x: 80, y: 90, color: 0xf2ad4b, radius: 108, intensity: 0.18 },
        { x: 560, y: 90, color: 0xf2ad4b, radius: 108, intensity: 0.18 },
        { x: 80, y: 286, color: 0xf2ad4b, radius: 102, intensity: 0.16 },
        { x: 560, y: 286, color: 0xf2ad4b, radius: 102, intensity: 0.16 },
        // Doorway frame subtle ambient lights
        { x: 320, y: 48, color: 0xf2ad4b, radius: 85, intensity: 0.1 },
        { x: 320, y: 322, color: 0x75ccb8, radius: 75, intensity: 0.09 },
        { x: 44, y: 184, color: 0x75ccb8, radius: 75, intensity: 0.09 },
        { x: 596, y: 184, color: 0x75ccb8, radius: 75, intensity: 0.09 },
      ],
    };
  }

  private createCaptain(): CaptainState {
    return {
      x: 104,
      y: 196,
      vx: 0,
      vy: 0,
      facing: 'right',
      action: 'idle',
      hp: 120,
      maxHp: 120,
      en: 100,
      maxEn: 100,
      stims: 2,
      maxStims: 2,
      credits: 0,
      weaponName: weaponsData.weapons.plasma_blade.name,
      dashTicks: 0,
      dashCooldownTicks: 0,
      dashDirX: 1,
      dashDirY: 0,
      iFrameTicks: 0,
      attackTicks: 0,
      attackDuration: 0,
      comboStep: 0,
      comboResetTicks: 0,
      attackBufferTicks: 0,
      attackHitApplied: false,
      activeAttackHitbox: null,
      shieldHeld: false,
      shieldActiveTicks: 0,
      parryWindowTicks: 0,
      parryFlashTicks: 0,
      hitFlashTicks: 0,
      knockVx: 0,
      knockVy: 0,
      cargo: [],
      maxCargoSlots: 24,
    };
  }

  private populateEntities(): void {
    // Spawn enemy strictly clear of the right pit (pit is x: 408..496, wall is 576)
    this.state.enemies = [this.spawnCrawler(536, 196)];
    this.state.crates = [
      {
        id: this.nextId++,
        x: 276,
        y: 124,
        hp: 2,
        maxHp: 2,
        hitFlashTicks: 0,
        breaking: false,
        breakTicks: 0,
        broken: false,
        dropItemId: 'corvette_cell',
      },
      {
        id: this.nextId++,
        x: 364,
        y: 274,
        hp: 2,
        maxHp: 2,
        hitFlashTicks: 0,
        breaking: false,
        breakTicks: 0,
        broken: false,
        dropItemId: 'brass_gyro',
      },
    ];
    this.state.projectiles = [];
    this.state.loots = [];
    this.state.vfx = [];
  }

  private spawnCrawler(x: number, y: number): EnemyState {
    const def = enemiesData.enemies.corvette_crawler;
    return {
      id: `crawler_${this.nextId++}`,
      typeId: def.id,
      x,
      y,
      vx: 0,
      vy: 0,
      facing: 'left',
      hp: def.maxHp,
      maxHp: def.maxHp,
      phase: 'idle',
      phaseTicks: 24,
      attackMode: 'melee',
      attackHitApplied: false,
      activeAttackHitbox: null,
      hitFlashTicks: 0,
      telegraphFlash: false,
      knockVx: 0,
      knockVy: 0,
      deathAnimTicks: 0,
      remove: false,
    };
  }

  // Debug API (F9)
  respawnEnemies(): void {
    this.state.enemies = [this.spawnCrawler(536, 196)];
    this.state.projectiles = [];
    // Also restore broken crates so the player can re-test full room loop
    if (this.state.crates.every((c) => c.broken)) {
      this.state.crates = [
        {
          id: this.nextId++,
          x: 276,
          y: 124,
          hp: 2,
          maxHp: 2,
          hitFlashTicks: 0,
          breaking: false,
          breakTicks: 0,
          broken: false,
          dropItemId: 'corvette_cell',
        },
        {
          id: this.nextId++,
          x: 364,
          y: 274,
          hp: 2,
          maxHp: 2,
          hitFlashTicks: 0,
          breaking: false,
          breakTicks: 0,
          broken: false,
          dropItemId: 'brass_gyro',
        },
      ];
    }
    this.setNotice('Korvetten-Pirscher neu gespawnt', 120);
  }

  addDebugCredits(amount: number): void {
    this.state.captain.credits += amount;
    this.setNotice(`DEBUG: +${amount.toLocaleString('de-DE')} CR (Gesamt: ${this.state.captain.credits.toLocaleString('de-DE')} CR)`, 140);
  }

  cycleSeal(): void {
    this.state.debug.sealLevel = (this.state.debug.sealLevel % 4) + 1;
    this.setNotice(`DEBUG: Siegel-Status ${this.state.debug.sealLevel} / 4`, 120);
  }

  cycleChapter(): void {
    this.state.debug.chapter = (this.state.debug.chapter % 5) + 1;
    this.setNotice(`DEBUG: Kapitel ${this.state.debug.chapter}`, 120);
  }

  resetRoom(): void {
    this.state.captain = this.createCaptain();
    this.populateEntities();
    this.setNotice('Golden Room zurückgesetzt', 120);
  }

  private setNotice(text: string, ticks = 140): void {
    this.state.noticeText = text;
    this.state.noticeTicks = ticks;
    this.bus.notice(text, ticks);
  }

  private triggerHitStop(frames: number): void {
    this.state.hitStopTicks = Math.max(this.state.hitStopTicks, frames);
    this.bus.emit({ type: 'hitstop', frames });
  }

  private triggerShake(intensity: number): void {
    this.state.shakeIntensity = Math.max(this.state.shakeIntensity, intensity);
    this.bus.emit({ type: 'shake', intensity });
  }

  step(input: InputSnapshot): void {
    this.state.tick += 1;

    // Exponentially decaying screenshake (runs even during hit-stop for snappy punch)
    if (this.state.shakeIntensity > 0.15) {
      this.state.shakeOffsetX = Math.round((this.nextRand() * 2 - 1) * this.state.shakeIntensity);
      this.state.shakeOffsetY = Math.round((this.nextRand() * 2 - 1) * this.state.shakeIntensity);
      this.state.shakeIntensity *= 0.8;
    } else {
      this.state.shakeIntensity = 0;
      this.state.shakeOffsetX = 0;
      this.state.shakeOffsetY = 0;
    }

    if (this.state.noticeTicks > 0) {
      this.state.noticeTicks -= 1;
      if (this.state.noticeTicks === 0) {
        this.state.noticeText = 'Frachtdeck · Signal stabil';
      }
    }

    // 3-frame (~50 ms) Hit-Stop freezes combat simulation while preserving crisp shake/flash
    if (this.state.hitStopTicks > 0) {
      this.state.hitStopTicks -= 1;
      return;
    }

    this.updateCaptain(input);
    this.updateEnemies();
    this.updateProjectiles();
    this.updateCrates();
    this.updateLoots();
    this.updateVfx();
  }

  private updateCaptain(input: InputSnapshot): void {
    const c = this.state.captain;
    const blade = weaponsData.weapons.plasma_blade;
    const bufferTicks = Math.round((blade.bufferMs / 1000) / FIXED_STEP_SECONDS); // ~9 ticks for 140ms

    if (c.dashCooldownTicks > 0) c.dashCooldownTicks -= 1;
    if (c.iFrameTicks > 0) c.iFrameTicks -= 1;
    if (c.hitFlashTicks > 0) c.hitFlashTicks -= 1;
    if (c.parryFlashTicks > 0) c.parryFlashTicks -= 1;
    if (c.comboResetTicks > 0) {
      c.comboResetTicks -= 1;
      if (c.comboResetTicks === 0 && c.attackTicks === 0) c.comboStep = 0;
    }

    // Input buffer for 3-hit combo (140 ms)
    if (input.attackPressed) {
      c.attackBufferTicks = bufferTicks;
    } else if (c.attackBufferTicks > 0) {
      c.attackBufferTicks -= 1;
    }

    // Stim heal
    if (input.stimPressed && c.stims > 0 && c.hp < c.maxHp) {
      c.stims -= 1;
      c.hp = Math.min(c.maxHp, c.hp + 45);
      this.bus.sound('sfx:stim');
      this.setNotice(`STIM injiziert (+45 HÜLLE · ${c.stims}/${c.maxStims})`, 110);
    }

    // Normalize 8-way input vector
    let mx = input.moveX;
    let my = input.moveY;
    const mag = Math.hypot(mx, my);
    if (mag > 0.001) {
      mx /= mag;
      my /= mag;
    }

    const updateFacingFromInput = (): void => {
      if (mag <= 0.001) return;
      if (Math.abs(mx) >= Math.abs(my)) {
        c.facing = mx > 0 ? 'right' : 'left';
      } else {
        c.facing = my > 0 ? 'down' : 'up';
      }
    };

    // 1) Active Dash (can cross floor pits!)
    if (c.dashTicks > 0) {
      c.dashTicks -= 1;
      c.action = 'dash';
      c.vx = c.dashDirX * CAPTAIN_DASH_SPEED;
      c.vy = c.dashDirY * CAPTAIN_DASH_SPEED;
      this.moveCaptainWithCollision(c.vx * FIXED_STEP_SECONDS, c.vy * FIXED_STEP_SECONDS, true);
      if (c.dashTicks === 0) {
        // If dash ends over a pit, nudge safely to nearest solid side
        this.pushOutOfPitsIfNeeded(c);
      }
      return;
    }

    // Start Thruster-Dash (SPACE)
    if (input.dashPressed && c.dashCooldownTicks === 0) {
      updateFacingFromInput();
      const dir = this.facingToVec(c.facing);
      c.dashDirX = mag > 0.001 ? mx : dir.x;
      c.dashDirY = mag > 0.001 ? my : dir.y;
      c.dashTicks = CAPTAIN_DASH_TICKS;
      c.iFrameTicks = CAPTAIN_DASH_TICKS;
      c.dashCooldownTicks = CAPTAIN_DASH_COOLDOWN;
      c.attackTicks = 0;
      c.activeAttackHitbox = null;
      c.shieldHeld = false;
      c.parryWindowTicks = 0;
      c.action = 'dash';
      this.spawnVfx('dash_dust_overlay', c.x, c.y, 0.25);
      this.bus.sound('sfx:dash');
      return;
    }

    // 2) Active 3-Hit Plasma Blade Attack
    if (c.attackTicks > 0) {
      c.attackTicks -= 1;
      c.action = 'attack';
      const elapsed = c.attackDuration - c.attackTicks;

      // Slight forward lunge on strike start
      if (elapsed <= 4) {
        const dir = this.facingToVec(c.facing);
        const lunge = c.comboStep === 3 ? 95 : 58;
        this.moveCaptainWithCollision(dir.x * lunge * FIXED_STEP_SECONDS, dir.y * lunge * FIXED_STEP_SECONDS, false);
      }

      if (elapsed >= blade.comboActiveStart && elapsed <= blade.comboActiveEnd) {
        c.activeAttackHitbox = this.computeAttackHitbox(c, blade.reach, blade.arcWidth);
        if (!c.attackHitApplied) {
          this.applyCaptainAttackHits(c, c.activeAttackHitbox);
        }
      } else {
        c.activeAttackHitbox = null;
      }

      // Chain next combo hit seamlessly if buffered near end of swing
      if (c.attackTicks <= 3 && c.attackBufferTicks > 0 && c.comboStep < 3) {
        updateFacingFromInput();
        this.startCaptainAttack(c, (c.comboStep + 1) as 1 | 2 | 3);
      } else if (c.attackTicks === 0) {
        c.activeAttackHitbox = null;
        c.comboResetTicks = 24;
      }
      return;
    }

    // 3) Shield & Perfect Parry (RMB / K)
    if (input.shieldHeld && c.en > 2) {
      updateFacingFromInput();
      if (!c.shieldHeld && input.shieldJustPressed) {
        c.en = Math.max(0, c.en - CAPTAIN_SHIELD_EN_START);
        c.parryWindowTicks = PARRY_WINDOW_TICKS;
        c.shieldActiveTicks = 0;
        this.bus.sound('sfx:shield_up');
      }
      c.shieldHeld = true;
      c.shieldActiveTicks += 1;
      if (c.parryWindowTicks > 0) c.parryWindowTicks -= 1;
      c.en = Math.max(0, c.en - CAPTAIN_SHIELD_EN_DRAIN * FIXED_STEP_SECONDS);
      c.action = 'shield';
      // Slow braced movement while shielding
      const shieldSpeed = CAPTAIN_SPEED * 0.42;
      c.vx = mx * shieldSpeed + c.knockVx;
      c.vy = my * shieldSpeed + c.knockVy;
      this.moveCaptainWithCollision(c.vx * FIXED_STEP_SECONDS, c.vy * FIXED_STEP_SECONDS, false);
      c.knockVx *= 0.78;
      c.knockVy *= 0.78;
      return;
    } else {
      c.shieldHeld = false;
      c.parryWindowTicks = 0;
      c.en = Math.min(c.maxEn, c.en + CAPTAIN_EN_REGEN * FIXED_STEP_SECONDS);
    }

    // 4) Trigger new buffered Attack
    if (c.attackBufferTicks > 0) {
      updateFacingFromInput();
      const nextStep: 1 | 2 | 3 = c.comboStep === 1 ? 2 : c.comboStep === 2 ? 3 : 1;
      this.startCaptainAttack(c, nextStep);
      return;
    }

    // 5) Free 8-way Movement
    updateFacingFromInput();
    c.vx = mx * CAPTAIN_SPEED + c.knockVx;
    c.vy = my * CAPTAIN_SPEED + c.knockVy;
    c.knockVx *= 0.78;
    c.knockVy *= 0.78;

    this.moveCaptainWithCollision(c.vx * FIXED_STEP_SECONDS, c.vy * FIXED_STEP_SECONDS, false);
    c.action = mag > 0.001 ? 'walk' : 'idle';
  }

  private startCaptainAttack(c: CaptainState, step: 1 | 2 | 3): void {
    const blade = weaponsData.weapons.plasma_blade;
    const duration = blade.comboDurationTicks[step - 1] ?? 13;
    c.comboStep = step;
    c.attackTicks = duration;
    c.attackDuration = duration;
    c.attackBufferTicks = 0;
    c.attackHitApplied = false;
    c.comboResetTicks = 30;
    c.action = 'attack';

    const dir = this.facingToVec(c.facing);
    const vfxX = c.x + dir.x * 16;
    const vfxY = c.y + dir.y * 12;
    this.spawnVfx(`attack_slash_${c.facing}`, vfxX, vfxY, 5 / 22, step === 3 ? 0xf7b45c : undefined);
    this.bus.sound(step === 3 ? 'sfx:slash_heavy' : 'sfx:slash');
  }

  private computeAttackHitbox(c: CaptainState, reach: number, arcWidth: number): Rect {
    const cx = c.x;
    const cy = c.y - 14;
    switch (c.facing) {
      case 'right':
        return { x: cx + 4, y: cy - arcWidth * 0.5, w: reach, h: arcWidth };
      case 'left':
        return { x: cx - 4 - reach, y: cy - arcWidth * 0.5, w: reach, h: arcWidth };
      case 'down':
        return { x: cx - arcWidth * 0.5, y: cy + 4, w: arcWidth, h: reach };
      case 'up':
        return { x: cx - arcWidth * 0.5, y: cy - 4 - reach, w: arcWidth, h: reach };
    }
  }

  private applyCaptainAttackHits(c: CaptainState, hitbox: Rect): void {
    const blade = weaponsData.weapons.plasma_blade;
    const dmg = blade.comboDamage[Math.max(0, c.comboStep - 1)] ?? 18;
    const kb = blade.comboKnockback[Math.max(0, c.comboStep - 1)] ?? 110;
    let landed = false;

    for (const enemy of this.state.enemies) {
      if (enemy.phase === 'dead') continue;
      if (rectsOverlap(hitbox, getEnemyHurtboxRect(enemy))) {
        landed = true;
        this.damageEnemy(enemy, dmg, c.x, c.y, kb);
      }
    }

    for (const crate of this.state.crates) {
      if (crate.broken || crate.breaking) continue;
      if (rectsOverlap(hitbox, getCrateRect(crate))) {
        landed = true;
        this.damageCrate(crate);
      }
    }

    if (landed) {
      c.attackHitApplied = true;
      this.triggerHitStop(3); // 3 frames (~50 ms) hit-stop
      this.triggerShake(c.comboStep === 3 ? 5.2 : 3.2);
      this.bus.sound('sfx:hit');
    }
  }

  private damageEnemy(enemy: EnemyState, dmg: number, fromX: number, fromY: number, knockback: number): void {
    const def = enemiesData.enemies.corvette_crawler;
    enemy.hp = Math.max(0, enemy.hp - dmg);
    enemy.hitFlashTicks = 6; // 100% white-flash
    const dx = enemy.x - fromX;
    const dy = enemy.y - fromY;
    const dist = Math.hypot(dx, dy) || 1;
    const kbScale = knockback * (1 - def.knockbackResist);
    enemy.knockVx = (dx / dist) * kbScale;
    enemy.knockVy = (dy / dist) * kbScale;

    if (enemy.hp <= 0) {
      enemy.phase = 'dead';
      enemy.deathAnimTicks = 26;
      enemy.activeAttackHitbox = null;
      this.triggerShake(5.5);
      this.bus.sound('sfx:enemy_death');
      this.bus.emit({ type: 'enemy_death', enemyId: enemy.id, x: enemy.x, y: enemy.y });
      // Drop a Sector 1 relic (NEVER credits!)
      this.spawnRelicDrop('bio_spore_vial', enemy.x, enemy.y);
      this.setNotice('Korvetten-Pirscher besiegt · Relikt geborgen', 140);
    }
  }

  private damageCrate(crate: CrateState): void {
    crate.hp -= 1;
    crate.hitFlashTicks = 5;
    if (crate.hp <= 0) {
      crate.breaking = true;
      crate.breakTicks = 16;
      this.bus.sound('sfx:crate_break');
      this.bus.emit({ type: 'crate_break', x: crate.x, y: crate.y });
      this.spawnRelicDrop(crate.dropItemId, crate.x, crate.y);
    }
  }

  private spawnRelicDrop(itemId: string, x: number, y: number): void {
    const item = itemsData.items[itemId as keyof typeof itemsData.items] ?? itemsData.items.corvette_cell;
    const angle = this.nextRand() * Math.PI * 2;
    const speed = 38 + this.nextRand() * 26;
    this.state.loots.push({
      id: this.nextId++,
      itemId: item.id,
      name: item.name,
      iconState: item.iconState,
      x,
      y,
      z: 6,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      vz: 95,
      ageTicks: 0,
      magnetized: false,
      collected: false,
    });
  }

  private updateEnemies(): void {
    const def = enemiesData.enemies.corvette_crawler;
    const cap = this.state.captain;

    for (const enemy of this.state.enemies) {
      if (enemy.hitFlashTicks > 0) enemy.hitFlashTicks -= 1;

      if (enemy.phase === 'dead') {
        enemy.deathAnimTicks -= 1;
        enemy.x += enemy.knockVx * FIXED_STEP_SECONDS;
        enemy.y += enemy.knockVy * FIXED_STEP_SECONDS;
        enemy.knockVx *= 0.8;
        enemy.knockVy *= 0.8;
        if (enemy.deathAnimTicks <= 0) enemy.remove = true;
        continue;
      }

      const dx = cap.x - enemy.x;
      const dy = cap.y - enemy.y;
      const dist = Math.hypot(dx, dy) || 1;
      enemy.facing = dx >= 0 ? 'right' : 'left';
      enemy.telegraphFlash = false;
      enemy.activeAttackHitbox = null;

      if (enemy.phase === 'stunned') {
        enemy.phaseTicks -= 1;
        this.moveEnemyWithCollision(enemy, enemy.knockVx * FIXED_STEP_SECONDS, enemy.knockVy * FIXED_STEP_SECONDS);
        enemy.knockVx *= 0.82;
        enemy.knockVy *= 0.82;
        if (enemy.phaseTicks <= 0) {
          enemy.phase = 'move';
        }
        continue;
      }

      if (enemy.phase === 'idle') {
        enemy.phaseTicks -= 1;
        if (enemy.phaseTicks <= 0) enemy.phase = 'move';
      } else if (enemy.phase === 'move') {
        if (dist <= def.meleeRange) {
          enemy.phase = 'telegraph';
          enemy.attackMode = 'melee';
          enemy.phaseTicks = def.telegraphTicks;
          enemy.attackHitApplied = false;
          this.bus.sound('sfx:telegraph');
        } else if (dist <= def.rangedRange && dist > def.preferredRange && this.state.tick % 90 === 0) {
          enemy.phase = 'telegraph';
          enemy.attackMode = 'ranged';
          enemy.phaseTicks = def.telegraphTicks;
          enemy.attackHitApplied = false;
          this.bus.sound('sfx:telegraph');
        } else {
          const mvx = (dx / dist) * def.speed + enemy.knockVx;
          const mvy = (dy / dist) * def.speed + enemy.knockVy;
          this.moveEnemyWithCollision(enemy, mvx * FIXED_STEP_SECONDS, mvy * FIXED_STEP_SECONDS);
        }
      } else if (enemy.phase === 'telegraph') {
        enemy.phaseTicks -= 1;
        // White-red flashing warning during 3-frame telegraph
        enemy.telegraphFlash = Math.floor(enemy.phaseTicks / 3) % 2 === 0;
        if (enemy.phaseTicks <= 0) {
          enemy.phase = 'attack';
          enemy.phaseTicks = def.attackTicks;
          if (enemy.attackMode === 'ranged') {
            this.fireEnemyProjectile(enemy, dx / dist, dy / dist);
          } else {
            enemy.vx = (dx / dist) * 165;
            enemy.vy = (dy / dist) * 165;
          }
        }
      } else if (enemy.phase === 'attack') {
        enemy.phaseTicks -= 1;
        if (enemy.attackMode === 'melee') {
          this.moveEnemyWithCollision(enemy, enemy.vx * FIXED_STEP_SECONDS, enemy.vy * FIXED_STEP_SECONDS);
          enemy.vx *= 0.86;
          enemy.vy *= 0.86;
          enemy.activeAttackHitbox = {
            x: enemy.x + (enemy.facing === 'right' ? 2 : -26),
            y: enemy.y - 24,
            w: 24,
            h: 22,
          };
          if (!enemy.attackHitApplied && rectsOverlap(enemy.activeAttackHitbox, getCaptainHurtboxRect(cap))) {
            enemy.attackHitApplied = true;
            this.damageCaptain(def.meleeDamage, enemy.x, enemy.y, enemy);
          }
        }
        if (enemy.phaseTicks <= 0) {
          enemy.phase = 'cooldown';
          enemy.phaseTicks = def.cooldownTicks;
        }
      } else if (enemy.phase === 'cooldown') {
        enemy.phaseTicks -= 1;
        this.moveEnemyWithCollision(enemy, enemy.knockVx * FIXED_STEP_SECONDS, enemy.knockVy * FIXED_STEP_SECONDS);
        if (enemy.phaseTicks <= 0) enemy.phase = 'move';
      }

      enemy.knockVx *= 0.8;
      enemy.knockVy *= 0.8;
    }

    this.state.enemies = this.state.enemies.filter((e) => !e.remove);
  }

  private fireEnemyProjectile(enemy: EnemyState, dirX: number, dirY: number): void {
    const def = enemiesData.enemies.corvette_crawler;
    this.state.projectiles.push({
      id: this.nextId++,
      x: enemy.x + dirX * 12,
      y: enemy.y - 14 + dirY * 6,
      vx: dirX * def.projectileSpeed,
      vy: dirY * def.projectileSpeed,
      radius: 5,
      damage: def.projectileDamage,
      fromPlayer: false,
      lifeTicks: 180,
      color: 'bio',
    });
    this.bus.sound('sfx:projectile');
  }

  private updateProjectiles(): void {
    const cap = this.state.captain;
    const capHurt = getCaptainHurtboxRect(cap);
    const bounds = this.state.room.walkBounds;

    for (const p of this.state.projectiles) {
      p.lifeTicks -= 1;
      p.x += p.vx * FIXED_STEP_SECONDS;
      p.y += p.vy * FIXED_STEP_SECONDS;

      if (
        p.x < bounds.x - 4 ||
        p.x > bounds.x + bounds.w + 4 ||
        p.y < bounds.y - 16 ||
        p.y > bounds.y + bounds.h + 4
      ) {
        p.lifeTicks = 0;
        continue;
      }

      const pRect: Rect = { x: p.x - p.radius, y: p.y - p.radius, w: p.radius * 2, h: p.radius * 2 };

      if (!p.fromPlayer) {
        if (rectsOverlap(pRect, capHurt)) {
          // Check Perfect Parry!
          if (cap.shieldHeld && cap.parryWindowTicks > 0) {
            p.fromPlayer = true;
            p.color = 'parried';
            p.vx = -p.vx * 1.65;
            p.vy = -p.vy * 1.65;
            p.damage = 36;
            p.lifeTicks = 120;
            cap.en = Math.min(cap.maxEn, cap.en + PARRY_EN_RECOVER);
            cap.parryFlashTicks = 10;
            this.triggerHitStop(3);
            this.triggerShake(4.2);
            this.bus.sound('sfx:parry_perfect');
            this.bus.emit({ type: 'parry_perfect', x: p.x, y: p.y });
            this.setNotice('PERFEKT-PARADE! Projektil reflektiert (+35 EN)', 110);
          } else if (cap.shieldHeld && cap.en >= 10) {
            cap.en = Math.max(0, cap.en - 12);
            p.lifeTicks = 0;
            this.triggerShake(2.0);
            this.bus.sound('sfx:block');
          } else if (cap.iFrameTicks === 0) {
            p.lifeTicks = 0;
            this.damageCaptain(p.damage, p.x, p.y);
          }
        }
      } else {
        // Reflected projectile hits enemies!
        for (const enemy of this.state.enemies) {
          if (enemy.phase === 'dead') continue;
          if (rectsOverlap(pRect, getEnemyHurtboxRect(enemy))) {
            p.lifeTicks = 0;
            this.damageEnemy(enemy, p.damage, p.x, p.y, 175);
            this.triggerHitStop(3);
            this.triggerShake(4.5);
            this.bus.sound('sfx:hit');
            break;
          }
        }
      }
    }

    this.state.projectiles = this.state.projectiles.filter((p) => p.lifeTicks > 0);
  }

  private damageCaptain(dmg: number, fromX: number, fromY: number, attacker?: EnemyState): void {
    const c = this.state.captain;
    if (c.iFrameTicks > 0) return;

    // Perfect Parry against melee attack: stun attacker & restore EN!
    if (c.shieldHeld && c.parryWindowTicks > 0) {
      c.en = Math.min(c.maxEn, c.en + PARRY_EN_RECOVER);
      c.parryFlashTicks = 10;
      if (attacker) {
        attacker.phase = 'stunned';
        attacker.phaseTicks = 60;
        attacker.hitFlashTicks = 8;
        const dx = attacker.x - c.x;
        const dy = attacker.y - c.y;
        const d = Math.hypot(dx, dy) || 1;
        attacker.knockVx = (dx / d) * 180;
        attacker.knockVy = (dy / d) * 180;
      }
      this.triggerHitStop(3);
      this.triggerShake(4.2);
      this.bus.sound('sfx:parry_perfect');
      this.bus.emit({ type: 'parry_perfect', x: c.x, y: c.y - 16 });
      this.setNotice('PERFEKT-PARADE! Gegner betäubt (+35 EN)', 110);
      return;
    }

    // Standard Energy Shield block
    if (c.shieldHeld && c.en >= 12) {
      c.en = Math.max(0, c.en - 15);
      const dx = c.x - fromX;
      const dy = c.y - fromY;
      const d = Math.hypot(dx, dy) || 1;
      c.knockVx = (dx / d) * 75;
      c.knockVy = (dy / d) * 75;
      this.triggerShake(2.2);
      this.bus.sound('sfx:block');
      return;
    }

    // Direct Hit
    c.hp = Math.max(0, c.hp - dmg);
    c.hitFlashTicks = 6;
    c.iFrameTicks = 30;
    const dx = c.x - fromX;
    const dy = c.y - fromY;
    const d = Math.hypot(dx, dy) || 1;
    c.knockVx = (dx / d) * 155;
    c.knockVy = (dy / d) * 155;
    this.triggerHitStop(3);
    this.triggerShake(4.8);
    this.bus.sound('sfx:player_hit');

    if (c.hp <= 0) {
      // In Golden Room demo, restore captain cleanly after brief feedback
      c.hp = c.maxHp;
      c.en = c.maxEn;
      c.x = 112;
      c.y = 204;
      this.setNotice('Notfall-Wiederherstellung im Golden Room', 140);
    }
  }

  private updateCrates(): void {
    for (const crate of this.state.crates) {
      if (crate.hitFlashTicks > 0) crate.hitFlashTicks -= 1;
      if (crate.breaking) {
        crate.breakTicks -= 1;
        if (crate.breakTicks <= 0) {
          crate.breaking = false;
          crate.broken = true;
        }
      }
    }
  }

  private updateLoots(): void {
    const cap = this.state.captain;
    for (const loot of this.state.loots) {
      if (loot.collected) continue;
      loot.ageTicks += 1;

      // Parabolic drop arc + bounce
      if (loot.z > 0 || loot.vz > 0) {
        loot.x += loot.vx * FIXED_STEP_SECONDS;
        loot.y += loot.vy * FIXED_STEP_SECONDS;
        loot.z += loot.vz * FIXED_STEP_SECONDS;
        loot.vz -= 360 * FIXED_STEP_SECONDS;
        if (loot.z <= 0) {
          loot.z = 0;
          if (Math.abs(loot.vz) > 28) {
            loot.vz = -loot.vz * 0.42;
            loot.vx *= 0.55;
            loot.vy *= 0.55;
          } else {
            loot.vz = 0;
            loot.vx = 0;
            loot.vy = 0;
          }
        }
      }

      // Clamp loot inside walkable room
      const b = this.state.room.walkBounds;
      loot.x = clamp(loot.x, b.x + 12, b.x + b.w - 12);
      loot.y = clamp(loot.y, b.y + 12, b.y + b.h - 12);

      // Magnetic pickup arc after brief pop delay
      if (loot.ageTicks >= 16) {
        const dx = cap.x - loot.x;
        const dy = (cap.y - 10) - loot.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 68) {
          loot.magnetized = true;
        }
        if (loot.magnetized) {
          const pullSpeed = 220;
          loot.x += (dx / (dist || 1)) * pullSpeed * FIXED_STEP_SECONDS;
          loot.y += (dy / (dist || 1)) * pullSpeed * FIXED_STEP_SECONDS;
          loot.z = Math.min(8, loot.z + 18 * FIXED_STEP_SECONDS);
          if (dist < 14) {
            loot.collected = true;
            this.addCargoItem(loot.itemId, loot.name);
          }
        }
      }
    }
    this.state.loots = this.state.loots.filter((l) => !l.collected);
  }

  private addCargoItem(itemId: string, name: string): void {
    const c = this.state.captain;
    const existing = c.cargo.find((entry) => entry.itemId === itemId);
    if (existing) {
      existing.count += 1;
    } else if (c.cargo.length < c.maxCargoSlots) {
      c.cargo.push({ itemId, name, count: 1 });
    }
    const totalCount = c.cargo.reduce((sum, item) => sum + item.count, 0);
    this.bus.sound('sfx:relic_pickup');
    this.bus.emit({ type: 'relic_pickup', itemId, name, count: totalCount });
    this.setNotice(`Relikt geborgen: ${name}`, 130);
  }

  private spawnVfx(state: string, x: number, y: number, durationSeconds: number, tint?: number): void {
    this.state.vfx.push({
      id: this.nextId++,
      entity: 'captain',
      state,
      x,
      y,
      ageSeconds: 0,
      durationSeconds,
      tint,
    });
  }

  private updateVfx(): void {
    for (const v of this.state.vfx) {
      v.ageSeconds += FIXED_STEP_SECONDS;
    }
    this.state.vfx = this.state.vfx.filter((v) => v.ageSeconds < v.durationSeconds);
  }

  private moveCaptainWithCollision(dx: number, dy: number, ignorePits: boolean): void {
    const c = this.state.captain;
    const b = this.state.room.walkBounds;

    // Move X
    const nextX = clamp(c.x + dx, b.x + CAPTAIN_FOOT_BOX.w * 0.5, b.x + b.w - CAPTAIN_FOOT_BOX.w * 0.5);
    const testRectX: Rect = {
      x: nextX - CAPTAIN_FOOT_BOX.w * 0.5,
      y: c.y - CAPTAIN_FOOT_BOX.h,
      w: CAPTAIN_FOOT_BOX.w,
      h: CAPTAIN_FOOT_BOX.h,
    };
    if (!this.collidesWithObstacles(testRectX, ignorePits)) {
      c.x = nextX;
    }

    // Move Y
    const nextY = clamp(c.y + dy, b.y + CAPTAIN_FOOT_BOX.h, b.y + b.h);
    const testRectY: Rect = {
      x: c.x - CAPTAIN_FOOT_BOX.w * 0.5,
      y: nextY - CAPTAIN_FOOT_BOX.h,
      w: CAPTAIN_FOOT_BOX.w,
      h: CAPTAIN_FOOT_BOX.h,
    };
    if (!this.collidesWithObstacles(testRectY, ignorePits)) {
      c.y = nextY;
    }
  }

  private moveEnemyWithCollision(enemy: EnemyState, dx: number, dy: number): void {
    const b = this.state.room.walkBounds;
    const halfW = ENEMY_FOOT_HALF_W;
    const h = ENEMY_FOOT_H;

    let movedX = false;
    const nextX = clamp(enemy.x + dx, b.x + halfW, b.x + b.w - halfW);
    const rectX: Rect = { x: nextX - halfW, y: enemy.y - h, w: halfW * 2, h };
    if (!this.collidesWithObstacles(rectX, false)) {
      enemy.x = nextX;
      movedX = Math.abs(dx) > 0.01;
    }

    let movedY = false;
    const nextY = clamp(enemy.y + dy, b.y + h, b.y + b.h);
    const rectY: Rect = { x: enemy.x - halfW, y: nextY - h, w: halfW * 2, h };
    if (!this.collidesWithObstacles(rectY, false)) {
      enemy.y = nextY;
      movedY = Math.abs(dy) > 0.01;
    }

    // Smart pit-avoidance steering: if blocked horizontally by a pit, steer cleanly around top/bottom edge
    if (!movedX && Math.abs(dx) > 0.15) {
      const probeX = clamp(enemy.x + Math.sign(dx) * 8, b.x + halfW, b.x + b.w - halfW);
      const probeRect: Rect = { x: probeX - halfW, y: enemy.y - h, w: halfW * 2, h };
      const blockingPit = this.state.room.pits.find((pit) => rectsOverlap(probeRect, pit));
      if (blockingPit) {
        const pitMidY = blockingPit.y + blockingPit.h * 0.5;
        const steerDir = enemy.y < pitMidY ? -1 : 1;
        const steerStep = steerDir * Math.hypot(dx, dy) * 0.95;
        const altY = clamp(enemy.y + steerStep, b.y + h, b.y + b.h);
        const altRect: Rect = { x: enemy.x - halfW, y: altY - h, w: halfW * 2, h };
        if (!this.collidesWithObstacles(altRect, false)) {
          enemy.y = altY;
        }
      }
    } else if (!movedY && Math.abs(dy) > 0.15) {
      const probeY = clamp(enemy.y + Math.sign(dy) * 8, b.y + h, b.y + b.h);
      const probeRect: Rect = { x: enemy.x - halfW, y: probeY - h, w: halfW * 2, h };
      const blockingPit = this.state.room.pits.find((pit) => rectsOverlap(probeRect, pit));
      if (blockingPit) {
        const pitMidX = blockingPit.x + blockingPit.w * 0.5;
        const steerDir = enemy.x < pitMidX ? -1 : 1;
        const steerStep = steerDir * Math.hypot(dx, dy) * 0.95;
        const altX = clamp(enemy.x + steerStep, b.x + halfW, b.x + b.w - halfW);
        const altRect: Rect = { x: altX - halfW, y: enemy.y - h, w: halfW * 2, h };
        if (!this.collidesWithObstacles(altRect, false)) {
          enemy.x = altX;
        }
      }
    }
  }

  private collidesWithObstacles(rect: Rect, ignorePits: boolean): boolean {
    if (!ignorePits) {
      for (const pit of this.state.room.pits) {
        if (rectsOverlap(rect, pit)) return true;
      }
    }
    for (const crate of this.state.crates) {
      if (crate.broken || crate.breaking) continue;
      if (rectsOverlap(rect, getCrateRect(crate))) return true;
    }
    return false;
  }

  private pushOutOfPitsIfNeeded(c: CaptainState): void {
    const foot = getCaptainFootRect(c);
    for (const pit of this.state.room.pits) {
      if (rectsOverlap(foot, pit)) {
        const leftDist = Math.abs(c.x - pit.x);
        const rightDist = Math.abs(pit.x + pit.w - c.x);
        const topDist = Math.abs(c.y - pit.y);
        const botDist = Math.abs(pit.y + pit.h - c.y);
        const minDist = Math.min(leftDist, rightDist, topDist, botDist);
        if (minDist === leftDist) c.x = pit.x - CAPTAIN_FOOT_BOX.w * 0.5 - 2;
        else if (minDist === rightDist) c.x = pit.x + pit.w + CAPTAIN_FOOT_BOX.w * 0.5 + 2;
        else if (minDist === topDist) c.y = pit.y - 2;
        else c.y = pit.y + pit.h + CAPTAIN_FOOT_BOX.h + 2;
      }
    }
  }

  private facingToVec(facing: Direction4): { x: number; y: number } {
    switch (facing) {
      case 'right': return { x: 1, y: 0 };
      case 'left': return { x: -1, y: 0 };
      case 'down': return { x: 0, y: 1 };
      case 'up': return { x: 0, y: -1 };
    }
  }
}
