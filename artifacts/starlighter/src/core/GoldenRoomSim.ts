import enemiesData from '../../data/enemies.json';
import itemsData from '../../data/items.json';
import {
  computeWeaponHitbox,
  getArmorProfile,
  getNextArmorId,
  getNextWeaponId,
  getWeaponProfile,
  msToTicks,
  parseHexTint,
} from './combat.ts';
import { EventBus } from './EventBus.ts';
import { FIXED_STEP_SECONDS } from './FixedStepLoop.ts';
import type {
  ArmorId,
  CaptainState,
  CrateState,
  Direction4,
  EnemyState,
  GoldenRoomSnapshot,
  InputSnapshot,
  Rect,
  RoomGeometry,
  WeaponId,
} from './types.ts';

const BASE_CAPTAIN_HP = 120;
const BASE_CAPTAIN_EN = 100;
const CAPTAIN_SPEED = 114;
const CAPTAIN_DASH_SPEED = 296;
const CAPTAIN_DASH_TICKS = 12; // 0.20 s i-frames
const CAPTAIN_SHIELD_EN_START = 8;
const CAPTAIN_SHIELD_EN_DRAIN = 18;
const CAPTAIN_EN_REGEN = 22;
const PARRY_WINDOW_TICKS = 10; // ~166 ms perfect parry window
const PARRY_EN_RECOVER = 35;

// Hurtbox is intentionally ~18% smaller than the 22x34 V7 Retro-Bot body for fair Moonlighter combat feel
export const CAPTAIN_FOOT_BOX = { w: 14, h: 10 };
export const CAPTAIN_HURTBOX = { w: 16, h: 22 };
export const CRATE_BOX = { w: 26, h: 18 };
const ENEMY_FOOT_HALF_W = 10;
const ENEMY_FOOT_H = 9;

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
    y: c.y - CAPTAIN_HURTBOX.h - 3,
    w: CAPTAIN_HURTBOX.w,
    h: CAPTAIN_HURTBOX.h,
  };
}

export function getEnemyHurtboxRect(e: EnemyState): Rect {
  const def = enemiesData.enemies[e.typeId];
  return {
    x: e.x - def.hurtbox.width * 0.5,
    y: e.y - def.hurtbox.height - 2,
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
      captain: this.createCaptain('plasma_blade', 'salvage_mk1'),
      enemies: [],
      projectiles: [],
      crates: [],
      loots: [],
      vfx: [],
      impactRings: [],
      smokePuffs: [],
      damageNumbers: [],
      noticeText: 'Frachtdeck · Signal stabil',
      noticeTicks: 0,
      roomBannerTicks: 90,
      debug: {
        open: false,
        showTexelGrid: false,
        showHitboxes: false,
        showLightLayer: true,
        showControlHint: false,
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
    return {
      walkBounds: { x: 64, y: 76, w: 512, h: 232 },
      pits: [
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
        { x: 80, y: 90, color: 0xf2ad4b, radius: 108, intensity: 0.16 },
        { x: 560, y: 90, color: 0xf2ad4b, radius: 108, intensity: 0.16 },
        { x: 80, y: 286, color: 0xf2ad4b, radius: 102, intensity: 0.14 },
        { x: 560, y: 286, color: 0xf2ad4b, radius: 102, intensity: 0.14 },
        { x: 320, y: 48, color: 0xf2ad4b, radius: 85, intensity: 0.09 },
        { x: 320, y: 322, color: 0x75ccb8, radius: 75, intensity: 0.08 },
        { x: 44, y: 184, color: 0x75ccb8, radius: 75, intensity: 0.08 },
        { x: 596, y: 184, color: 0x75ccb8, radius: 75, intensity: 0.08 },
      ],
    };
  }

  private createCaptain(weaponId: WeaponId, armorId: ArmorId): CaptainState {
    const weapon = getWeaponProfile(weaponId);
    const armor = getArmorProfile(armorId);
    const maxHp = BASE_CAPTAIN_HP + armor.bonusHp;
    const maxEn = BASE_CAPTAIN_EN + armor.bonusEn;
    return {
      x: 104,
      y: 196,
      vx: 0,
      vy: 0,
      facing: 'right',
      action: 'idle',
      hp: maxHp,
      maxHp,
      en: maxEn,
      maxEn,
      stims: 2,
      maxStims: 2,
      credits: 0,
      weaponId: weapon.id,
      weaponName: weapon.name,
      weaponShortLabel: weapon.shortLabel,
      armorId: armor.id,
      armorName: armor.name,
      armorShortName: armor.shortName,
      dashTicks: 0,
      dashCooldownTicks: 0,
      dashDirX: 1,
      dashDirY: 0,
      iFrameTicks: 0,
      attackTicks: 0,
      attackDuration: 0,
      attackWindupTicks: 0,
      attackActiveEndTicks: 0,
      attackSubPhase: 'none',
      comboStep: 0,
      comboResetTicks: 0,
      attackBufferTicks: 0,
      attackHitApplied: false,
      attackSlashSpawned: false,
      activeAttackHitbox: null,
      shieldHeld: false,
      shieldActiveTicks: 0,
      parryWindowTicks: 0,
      parryFlashTicks: 0,
      hitFlashTicks: 0,
      knockVx: 0,
      knockVy: 0,
      prevMoveX: 0,
      prevMoveY: 0,
      footDustCooldownTicks: 0,
      cargo: [],
      maxCargoSlots: 24,
    };
  }

  private populateEntities(): void {
    // Only spawn enemies that have approved production pixel-art PNGs in assets/prod/
    this.state.enemies = [
      this.spawnEnemy('corvette_crawler', 462, 112),
      this.spawnEnemy('corvette_crawler', 526, 252),
    ];
    this.state.crates = [
      {
        id: this.nextId++,
        x: 278,
        y: 120,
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
        x: 362,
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
    this.state.impactRings = [];
    this.state.smokePuffs = [];
    this.state.damageNumbers = [];
  }

  private spawnEnemy(typeId: 'corvette_crawler' | 'phase_stalker', x: number, y: number): EnemyState {
    const def = enemiesData.enemies[typeId];
    return {
      id: `${typeId}_${this.nextId++}`,
      typeId,
      archetype: def.archetype as 'crawler' | 'phase_stalker',
      x,
      y,
      vx: 0,
      vy: 0,
      facing: 'left',
      hp: def.maxHp,
      maxHp: def.maxHp,
      phase: 'stalk',
      phaseTicks: typeId === 'phase_stalker' ? 95 : 0,
      telegraphTotalTicks: def.telegraphTicks,
      attackMode: typeId === 'phase_stalker' ? 'phase_sweep' : 'melee',
      lungeDirX: -1,
      lungeDirY: 0,
      targetX: x,
      targetY: y,
      invulnerable: false,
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

  // Public Weapon & Armor API (Q key & F9 Debug)
  swapWeapon(): void {
    const c = this.state.captain;
    const nextId = getNextWeaponId(c.weaponId);
    const weapon = getWeaponProfile(nextId);
    c.weaponId = weapon.id;
    c.weaponName = weapon.name;
    c.weaponShortLabel = weapon.shortLabel;
    // Cleanly reset active combo / shield when switching weapon
    c.attackTicks = 0;
    c.attackSubPhase = 'none';
    c.activeAttackHitbox = null;
    c.comboStep = 0;
    c.attackBufferTicks = 0;
    if (!weapon.canShield) {
      c.shieldHeld = false;
      c.parryWindowTicks = 0;
    }
    this.bus.sound('sfx:weapon_swap');
    this.setNotice(`Waffe: ${weapon.name}`, 100);
  }

  cycleArmor(): void {
    const c = this.state.captain;
    const nextId = getNextArmorId(c.armorId);
    this.applyArmor(nextId);
  }

  applyArmor(armorId: ArmorId): void {
    const c = this.state.captain;
    const armor = getArmorProfile(armorId);
    const hpRatio = c.maxHp > 0 ? c.hp / c.maxHp : 1;
    const enRatio = c.maxEn > 0 ? c.en / c.maxEn : 1;
    c.armorId = armor.id;
    c.armorName = armor.name;
    c.armorShortName = armor.shortName;
    c.maxHp = BASE_CAPTAIN_HP + armor.bonusHp;
    c.maxEn = BASE_CAPTAIN_EN + armor.bonusEn;
    c.hp = Math.min(c.maxHp, Math.max(1, Math.round(c.maxHp * hpRatio)));
    c.en = Math.min(c.maxEn, Math.round(c.maxEn * enRatio));
    this.bus.sound('sfx:weapon_swap');
    this.setNotice(`Rüstung: ${armor.name}`, 120);
  }

  // Debug API (F9)
  respawnEnemies(): void {
    this.state.enemies = [
      this.spawnEnemy('corvette_crawler', 462, 112),
      this.spawnEnemy('corvette_crawler', 526, 252),
    ];
    this.state.projectiles = [];
    if (this.state.crates.every((c) => c.broken)) {
      this.state.crates = [
        {
          id: this.nextId++,
          x: 278,
          y: 120,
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
          x: 362,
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
    this.setNotice('Bio-Kern Krabbeldrohnen neu gespawnt', 120);
  }

  addDebugCredits(amount: number): void {
    this.state.captain.credits += amount;
    this.setNotice(`DEBUG: +${amount.toLocaleString('de-DE')} CR`, 120);
  }

  cycleSeal(): void {
    this.state.debug.sealLevel = (this.state.debug.sealLevel % 4) + 1;
    this.setNotice(`DEBUG: Siegel ${this.state.debug.sealLevel}/4`, 120);
  }

  cycleChapter(): void {
    this.state.debug.chapter = (this.state.debug.chapter % 5) + 1;
    this.setNotice(`DEBUG: Kapitel ${this.state.debug.chapter}`, 120);
  }

  resetRoom(): void {
    const prevWeapon = this.state.captain.weaponId;
    const prevArmor = this.state.captain.armorId;
    this.state.captain = this.createCaptain(prevWeapon, prevArmor);
    this.populateEntities();
    this.state.roomBannerTicks = 90;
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

    if (this.state.roomBannerTicks > 0) {
      this.state.roomBannerTicks -= 1;
    }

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
    const armor = getArmorProfile(c.armorId);

    if (input.swapWeaponPressed) {
      this.swapWeapon();
    }

    const weapon = getWeaponProfile(c.weaponId);
    const bufferTicks = msToTicks(weapon.bufferMs);

    if (c.dashCooldownTicks > 0) c.dashCooldownTicks -= 1;
    if (c.iFrameTicks > 0) c.iFrameTicks -= 1;
    if (c.hitFlashTicks > 0) c.hitFlashTicks -= 1;
    if (c.parryFlashTicks > 0) c.parryFlashTicks -= 1;
    if (c.footDustCooldownTicks > 0) c.footDustCooldownTicks -= 1;
    if (c.comboResetTicks > 0) {
      c.comboResetTicks -= 1;
      if (c.comboResetTicks === 0 && c.attackTicks === 0) c.comboStep = 0;
    }

    if (input.attackPressed) {
      c.attackBufferTicks = bufferTicks;
    } else if (c.attackBufferTicks > 0) {
      c.attackBufferTicks -= 1;
    }

    if (input.stimPressed && c.stims > 0 && c.hp < c.maxHp) {
      c.stims -= 1;
      c.hp = Math.min(c.maxHp, c.hp + 45);
      this.bus.sound('sfx:stim');
      this.setNotice(`STIM injiziert (+45 HP · ${c.stims}/${c.maxStims})`, 110);
    }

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

    // 1) Active Dash Roll (SPACE) — immediate takeoff dust + landing dust + crisp direction lock + 0.20s i-Frames
    if (c.dashTicks > 0) {
      c.dashTicks -= 1;
      c.action = 'dash';
      c.attackSubPhase = 'none';
      c.vx = c.dashDirX * CAPTAIN_DASH_SPEED;
      c.vy = c.dashDirY * CAPTAIN_DASH_SPEED;
      this.moveCaptainWithCollision(c.vx * FIXED_STEP_SECONDS, c.vy * FIXED_STEP_SECONDS, true);
      if (c.dashTicks === 0) {
        this.pushOutOfPitsIfNeeded(c);
        this.spawnVfx('foot_dust_overlay', c.x, c.y, 0.24);
      }
      return;
    }

    if (input.dashPressed && c.dashCooldownTicks === 0) {
      updateFacingFromInput();
      const dir = this.facingToVec(c.facing);
      c.dashDirX = mag > 0.001 ? mx : dir.x;
      c.dashDirY = mag > 0.001 ? my : dir.y;
      c.dashTicks = CAPTAIN_DASH_TICKS;
      c.iFrameTicks = CAPTAIN_DASH_TICKS;
      c.dashCooldownTicks = armor.dashCooldownTicks;
      c.attackTicks = 0;
      c.attackSubPhase = 'none';
      c.activeAttackHitbox = null;
      c.shieldHeld = false;
      c.parryWindowTicks = 0;
      c.action = 'dash';
      this.spawnVfx('dash_dust_overlay', c.x, c.y, 0.24);
      this.spawnVfx('foot_dust_overlay', c.x, c.y, 0.2);
      this.bus.sound('sfx:dash');
      return;
    }

    // 2) Active Weapon-Specific Attack (distinct Windup -> Active Sweep -> Recovery!)
    if (c.attackTicks > 0) {
      c.attackTicks -= 1;
      c.action = 'attack';
      const elapsed = c.attackDuration - c.attackTicks;
      const stepIdx = Math.max(0, c.comboStep - 1);

      if (elapsed <= c.attackWindupTicks) {
        c.attackSubPhase = 'windup';
        c.activeAttackHitbox = null;
      } else if (elapsed <= c.attackActiveEndTicks) {
        c.attackSubPhase = 'active';
        // Trigger matte flat-pixel slash smear & forward lunge cleanly right at start of active swing!
        if (!c.attackSlashSpawned) {
          c.attackSlashSpawned = true;
          const dir = this.facingToVec(c.facing);
          const offset = weapon.weaponClass === 'heavy_greatsword' ? 20 : 14;
          const isFinisher = c.comboStep === weapon.comboSteps;
          const tint = parseHexTint(isFinisher ? weapon.animSet.finisherTint : weapon.animSet.slashTint);
          const slashDur = weapon.weaponClass === 'heavy_greatsword' ? 5 / 18 : 4 / 22;
          this.spawnVfx(`${weapon.animSet.slashPrefix}_${c.facing}`, c.x + dir.x * offset, c.y + dir.y * 10, slashDur, tint);
          this.spawnVfx('foot_dust_overlay', c.x - dir.x * 5, c.y, 0.2);
          this.bus.sound(isFinisher ? weapon.sfx.finisher : weapon.sfx.swing);
          if (weapon.weaponClass === 'heavy_greatsword') {
            this.triggerShake(2.2);
          }
        }

        // Distribute weapon-specific forward lunge across active frames
        const activeLen = Math.max(1, c.attackActiveEndTicks - c.attackWindupTicks);
        const totalLunge = weapon.lungePx[stepIdx] ?? 5;
        const dir = this.facingToVec(c.facing);
        this.moveCaptainWithCollision(dir.x * (totalLunge / activeLen), dir.y * (totalLunge / activeLen), false);

        c.activeAttackHitbox = computeWeaponHitbox(c.x, c.y, c.facing, weapon);
        if (!c.attackHitApplied) {
          this.applyCaptainAttackHits(c, c.activeAttackHitbox);
        }
      } else {
        c.attackSubPhase = 'recovery';
        c.activeAttackHitbox = null;
      }

      // Chain next combo hit seamlessly during late recovery if buffered
      if (c.attackSubPhase === 'recovery' && c.attackTicks <= 5 && c.attackBufferTicks > 0 && c.comboStep < weapon.comboSteps) {
        updateFacingFromInput();
        this.startCaptainAttack(c, (c.comboStep + 1) as 1 | 2 | 3);
      } else if (c.attackTicks === 0) {
        c.attackSubPhase = 'none';
        c.activeAttackHitbox = null;
        c.comboResetTicks = 28;
      }
      return;
    }

    // 3) Energy Shield & Perfect Parry (only for shield-capable weapons like Plasma Blade!)
    if (weapon.canShield && input.shieldHeld && c.en > 2) {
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
      c.attackSubPhase = 'none';
      const shieldSpeed = CAPTAIN_SPEED * 0.42;
      c.vx = mx * shieldSpeed + c.knockVx;
      c.vy = my * shieldSpeed + c.knockVy;
      this.moveCaptainWithCollision(c.vx * FIXED_STEP_SECONDS, c.vy * FIXED_STEP_SECONDS, false);
      c.knockVx *= 0.72;
      c.knockVy *= 0.72;
      return;
    } else {
      c.shieldHeld = false;
      c.parryWindowTicks = 0;
      c.en = Math.min(c.maxEn, c.en + CAPTAIN_EN_REGEN * FIXED_STEP_SECONDS);
    }

    // 4) Trigger new buffered Attack
    if (c.attackBufferTicks > 0) {
      updateFacingFromInput();
      const nextStep = (c.comboStep >= weapon.comboSteps ? 1 : c.comboStep + 1) as 1 | 2 | 3;
      this.startCaptainAttack(c, nextStep);
      return;
    }

    // 5) Snappy 8-way Movement with direct stop & grounded footstep dust puffs
    const wasMoving = Math.hypot(c.prevMoveX, c.prevMoveY) > 0.001;
    const isMoving = mag > 0.001;
    if (isMoving && c.footDustCooldownTicks === 0) {
      const sharpTurn = wasMoving && (mx * c.prevMoveX + my * c.prevMoveY) < 0.25;
      if (!wasMoving || sharpTurn) {
        this.spawnVfx('foot_dust_overlay', c.x - mx * 5, c.y, 0.22);
        c.footDustCooldownTicks = 10;
      }
    }
    c.prevMoveX = mx;
    c.prevMoveY = my;

    updateFacingFromInput();
    if (Math.hypot(c.knockVx, c.knockVy) < 8) {
      c.knockVx = 0;
      c.knockVy = 0;
    }
    c.vx = mx * CAPTAIN_SPEED + c.knockVx;
    c.vy = my * CAPTAIN_SPEED + c.knockVy;
    c.knockVx *= 0.72;
    c.knockVy *= 0.72;

    if (isMoving || c.knockVx !== 0 || c.knockVy !== 0) {
      this.moveCaptainWithCollision(c.vx * FIXED_STEP_SECONDS, c.vy * FIXED_STEP_SECONDS, false);
    }
    c.action = isMoving ? 'walk' : 'idle';
    c.attackSubPhase = 'none';
  }

  private startCaptainAttack(c: CaptainState, step: 1 | 2 | 3): void {
    const weapon = getWeaponProfile(c.weaponId);
    const idx = Math.min(weapon.comboSteps - 1, Math.max(0, step - 1));
    const windup = msToTicks(weapon.windupMs[idx] ?? 70);
    const active = msToTicks(weapon.activeMs[idx] ?? 85);
    const recovery = msToTicks(weapon.recoveryMs[idx] ?? 110);
    const total = windup + active + recovery;

    c.comboStep = step;
    c.attackWindupTicks = windup;
    c.attackActiveEndTicks = windup + active;
    c.attackDuration = total;
    c.attackTicks = total;
    c.attackSubPhase = 'windup';
    c.attackBufferTicks = 0;
    c.attackHitApplied = false;
    c.attackSlashSpawned = false;
    c.comboResetTicks = 32;
    c.action = 'attack';

    if (weapon.weaponClass === 'heavy_greatsword') {
      this.bus.sound(weapon.sfx.windup);
    }
  }

  private applyCaptainAttackHits(c: CaptainState, hitbox: Rect): void {
    const weapon = getWeaponProfile(c.weaponId);
    const idx = Math.min(weapon.comboSteps - 1, Math.max(0, c.comboStep - 1));
    const dmg = weapon.comboDamage[idx] ?? 18;
    const kb = weapon.comboKnockback[idx] ?? 120;
    const isFinisher = c.comboStep === weapon.comboSteps;
    const isHeavy = weapon.weaponClass === 'heavy_greatsword';
    let landed = false;

    for (const enemy of this.state.enemies) {
      if (enemy.phase === 'dead' || enemy.invulnerable) continue;
      if (rectsOverlap(hitbox, getEnemyHurtboxRect(enemy))) {
        landed = true;
        this.damageEnemy(enemy, dmg, c.x, c.y, kb, isFinisher || isHeavy);
      }
    }

    for (const crate of this.state.crates) {
      if (crate.broken || crate.breaking) continue;
      if (rectsOverlap(hitbox, getCrateRect(crate))) {
        landed = true;
        this.damageCrate(crate, isHeavy ? 2 : 1);
      }
    }

    if (landed) {
      c.attackHitApplied = true;
      this.triggerHitStop(weapon.hitStopFrames);
      this.triggerShake(isFinisher ? weapon.finisherShakeIntensity : weapon.shakeIntensity);
      this.bus.sound(weapon.sfx.hit);
    }
  }

  private damageEnemy(
    enemy: EnemyState,
    dmg: number,
    fromX: number,
    fromY: number,
    knockback: number,
    isCrit = false,
  ): void {
    const def = enemiesData.enemies[enemy.typeId];
    enemy.hp = Math.max(0, enemy.hp - dmg);
    enemy.hitFlashTicks = 7;
    const dx = enemy.x - fromX;
    const dy = enemy.y - fromY;
    const dist = Math.hypot(dx, dy) || 1;
    const kbScale = knockback * (1 - def.knockbackResist);
    enemy.knockVx = (dx / dist) * kbScale;
    enemy.knockVy = (dy / dist) * kbScale;

    // 2-Step Moonlighter Impact Punch: flat white impact puff + expanding crisp white shockwave ring + floating orange damage number!
    this.spawnImpactRing(enemy.x, enemy.y - 10, isCrit ? 22 : 16, 0xfffaf0, true);
    this.spawnDamageNumber(enemy.x, enemy.y - 18, dmg, isCrit);

    if (enemy.hp <= 0) {
      enemy.phase = 'dead';
      enemy.invulnerable = false;
      enemy.deathAnimTicks = 5; // crisp 5-tick pop snap, immediately bursts into 5 pixel smoke puffs!
      enemy.activeAttackHitbox = null;
      this.spawnSmokeBurst(enemy.x, enemy.y - 9, 5);
      this.spawnImpactRing(enemy.x, enemy.y - 10, 26, 0xfffaf0, false);
      this.triggerShake(5.0);
      this.bus.sound('sfx:enemy_death');
      this.bus.emit({ type: 'enemy_death', enemyId: enemy.id, x: enemy.x, y: enemy.y });
      const dropId = def.dropTable[0] ?? 'bio_spore_vial';
      this.spawnRelicDrop(dropId, enemy.x, enemy.y);
      this.setNotice(`${def.name} besiegt · Relikt geborgen`, 140);
    }
  }

  private damageCrate(crate: CrateState, dmg = 1): void {
    crate.hp -= dmg;
    crate.hitFlashTicks = 5;
    this.spawnImpactRing(crate.x, crate.y - 10, 14, 0xfffaf0, true);
    if (crate.hp <= 0) {
      crate.breaking = true;
      crate.breakTicks = 12;
      this.spawnSmokeBurst(crate.x, crate.y - 10, 4);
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
    const cap = this.state.captain;

    for (const enemy of this.state.enemies) {
      if (enemy.hitFlashTicks > 0) enemy.hitFlashTicks -= 1;

      if (enemy.phase === 'dead') {
        enemy.deathAnimTicks -= 1;
        this.moveEnemyWithCollision(enemy, enemy.knockVx * FIXED_STEP_SECONDS, enemy.knockVy * FIXED_STEP_SECONDS);
        enemy.knockVx *= 0.8;
        enemy.knockVy *= 0.8;
        if (enemy.deathAnimTicks <= 0) enemy.remove = true;
        continue;
      }

      if (enemy.phase === 'stunned') {
        enemy.invulnerable = false;
        enemy.phaseTicks -= 1;
        this.moveEnemyWithCollision(enemy, enemy.knockVx * FIXED_STEP_SECONDS, enemy.knockVy * FIXED_STEP_SECONDS);
        enemy.knockVx *= 0.82;
        enemy.knockVy *= 0.82;
        if (enemy.phaseTicks <= 0) {
          enemy.phase = 'stalk';
          enemy.phaseTicks = enemy.archetype === 'phase_stalker' ? 85 : 0;
        }
        continue;
      }

      if (enemy.archetype === 'phase_stalker') {
        this.updatePhaseStalker(enemy, cap);
      } else {
        this.updateCrawler(enemy, cap);
      }

      enemy.knockVx *= 0.78;
      enemy.knockVy *= 0.78;
    }

    this.state.enemies = this.state.enemies.filter((e) => !e.remove);
  }

  /**
   * Archetype 1: Small Sector-1 Corvette Crawler (~60% player size)
   * Flat Stop-and-Go: STALK -> PLANT_TELEGRAPH (0.45s) -> LUNGE (+dust) -> RECOVER (0.50s)
   */
  private updateCrawler(enemy: EnemyState, cap: CaptainState): void {
    const def = enemiesData.enemies.corvette_crawler;
    const dx = cap.x - enemy.x;
    const dy = cap.y - enemy.y;
    const dist = Math.hypot(dx, dy) || 1;
    enemy.telegraphFlash = false;
    enemy.activeAttackHitbox = null;
    enemy.invulnerable = false;

    if (enemy.phase === 'stalk') {
      enemy.facing = dx >= 0 ? 'right' : 'left';
      if (dist <= def.meleeRange) {
        enemy.phase = 'plant_telegraph';
        enemy.attackMode = 'melee';
        enemy.phaseTicks = def.telegraphTicks;
        enemy.telegraphTotalTicks = def.telegraphTicks;
        enemy.lungeDirX = dx / dist;
        enemy.lungeDirY = dy / dist;
        enemy.attackHitApplied = false;
        this.bus.sound('sfx:telegraph');
      } else if (dist <= def.rangedRange && dist > 110 && this.state.tick % 115 === 0) {
        enemy.phase = 'plant_telegraph';
        enemy.attackMode = 'ranged';
        enemy.phaseTicks = def.telegraphTicks;
        enemy.telegraphTotalTicks = def.telegraphTicks;
        enemy.lungeDirX = dx / dist;
        enemy.lungeDirY = dy / dist;
        enemy.attackHitApplied = false;
        this.bus.sound('sfx:telegraph');
      } else {
        const mvx = (dx / dist) * def.speed + enemy.knockVx;
        const mvy = (dy / dist) * def.speed + enemy.knockVy;
        this.moveEnemyWithCollision(enemy, mvx * FIXED_STEP_SECONDS, mvy * FIXED_STEP_SECONDS);
      }
    } else if (enemy.phase === 'plant_telegraph') {
      enemy.phaseTicks -= 1;
      enemy.facing = enemy.lungeDirX >= 0 ? 'right' : 'left';
      enemy.telegraphFlash = Math.floor(enemy.phaseTicks / 4) % 2 === 0;
      if (enemy.phaseTicks <= 0) {
        enemy.phase = 'lunge';
        enemy.phaseTicks = def.attackTicks;
        this.spawnVfx('foot_dust_overlay', enemy.x - enemy.lungeDirX * 10, enemy.y, 0.22);
        if (enemy.attackMode === 'ranged') {
          this.fireEnemyProjectile(enemy, enemy.lungeDirX, enemy.lungeDirY);
        } else {
          enemy.vx = enemy.lungeDirX * 230;
          enemy.vy = enemy.lungeDirY * 230;
        }
      }
    } else if (enemy.phase === 'lunge') {
      enemy.phaseTicks -= 1;
      if (enemy.attackMode === 'melee') {
        this.moveEnemyWithCollision(enemy, enemy.vx * FIXED_STEP_SECONDS, enemy.vy * FIXED_STEP_SECONDS);
        enemy.vx *= 0.88;
        enemy.vy *= 0.88;
        enemy.activeAttackHitbox = {
          x: enemy.x + (enemy.facing === 'right' ? 2 : -24),
          y: enemy.y - 20,
          w: 22,
          h: 18,
        };
        if (!enemy.attackHitApplied && rectsOverlap(enemy.activeAttackHitbox, getCaptainHurtboxRect(cap))) {
          enemy.attackHitApplied = true;
          this.damageCaptain(def.meleeDamage, enemy.x, enemy.y, enemy);
        }
      }
      if (enemy.phaseTicks <= 0) {
        enemy.phase = 'recover';
        enemy.phaseTicks = def.recoverTicks;
        enemy.vx = 0;
        enemy.vy = 0;
      }
    } else if (enemy.phase === 'recover') {
      enemy.phaseTicks -= 1;
      this.moveEnemyWithCollision(enemy, enemy.knockVx * FIXED_STEP_SECONDS, enemy.knockVy * FIXED_STEP_SECONDS);
      if (enemy.phaseTicks <= 0) {
        enemy.phase = 'stalk';
      }
    }
  }

  /**
   * Archetype 2: Phase-Stalker (Moonlighter-inspired Phase-Shadow Jumper)
   * STALK -> PHASE_VANISH (invulnerable shadow) -> PHASE_TELEGRAPH (0.60s glowing cyan target ring)
   *       -> LUNGE (burst emergence + wide sweep) -> RECOVER (vulnerable punish window)
   */
  private updatePhaseStalker(enemy: EnemyState, cap: CaptainState): void {
    const def = enemiesData.enemies.phase_stalker;
    const dx = cap.x - enemy.x;
    const dy = cap.y - enemy.y;
    const dist = Math.hypot(dx, dy) || 1;
    enemy.telegraphFlash = false;
    enemy.activeAttackHitbox = null;

    if (enemy.phase === 'stalk') {
      enemy.invulnerable = false;
      enemy.facing = dx >= 0 ? 'right' : 'left';
      enemy.phaseTicks -= 1;
      const mvx = (dx / dist) * def.speed + enemy.knockVx;
      const mvy = (dy / dist) * def.speed + enemy.knockVy;
      this.moveEnemyWithCollision(enemy, mvx * FIXED_STEP_SECONDS, mvy * FIXED_STEP_SECONDS);

      if (enemy.phaseTicks <= 0) {
        enemy.phase = 'phase_vanish';
        enemy.phaseTicks = def.phaseVanishTicks;
        enemy.invulnerable = true;
        this.bus.sound('sfx:phase_vanish');
      }
    } else if (enemy.phase === 'phase_vanish') {
      enemy.invulnerable = true;
      enemy.phaseTicks -= 1;
      if (enemy.phaseTicks <= 0) {
        // Pick clean emergence target slightly offset from player, strictly outside pits & walls!
        const spot = this.findSafeEmergenceSpot(cap.x, cap.y);
        enemy.targetX = spot.x;
        enemy.targetY = spot.y;
        enemy.x = spot.x;
        enemy.y = spot.y;
        enemy.facing = cap.x >= spot.x ? 'right' : 'left';
        enemy.phase = 'phase_telegraph';
        enemy.phaseTicks = def.telegraphTicks; // 0.60 s = 36 ticks
        enemy.telegraphTotalTicks = def.telegraphTicks;
        enemy.attackHitApplied = false;
        this.bus.sound('sfx:phase_ring');
      }
    } else if (enemy.phase === 'phase_telegraph') {
      enemy.invulnerable = true;
      enemy.phaseTicks -= 1;
      enemy.facing = cap.x >= enemy.x ? 'right' : 'left';
      if (enemy.phaseTicks <= 0) {
        // Burst out with wide sweeping energy scythe attack!
        enemy.invulnerable = false;
        enemy.phase = 'lunge';
        enemy.phaseTicks = def.attackTicks;
        this.spawnVfx('foot_dust_overlay', enemy.x, enemy.y, 0.24);
        this.triggerShake(2.6);
        this.bus.sound('sfx:phase_burst');
      }
    } else if (enemy.phase === 'lunge') {
      enemy.invulnerable = false;
      enemy.phaseTicks -= 1;
      // Wide sweeping energy arc around emergence spot
      enemy.activeAttackHitbox = {
        x: enemy.x - 32,
        y: enemy.y - 34,
        w: 64,
        h: 40,
      };
      if (!enemy.attackHitApplied && enemy.phaseTicks >= 6 && rectsOverlap(enemy.activeAttackHitbox, getCaptainHurtboxRect(cap))) {
        enemy.attackHitApplied = true;
        this.damageCaptain(def.meleeDamage, enemy.x, enemy.y, enemy);
      }
      if (enemy.phaseTicks <= 0) {
        enemy.phase = 'recover';
        enemy.phaseTicks = def.recoverTicks;
      }
    } else if (enemy.phase === 'recover') {
      enemy.invulnerable = false;
      enemy.phaseTicks -= 1;
      this.moveEnemyWithCollision(enemy, enemy.knockVx * FIXED_STEP_SECONDS, enemy.knockVy * FIXED_STEP_SECONDS);
      if (enemy.phaseTicks <= 0) {
        enemy.phase = 'stalk';
        enemy.phaseTicks = 95;
      }
    }
  }

  private findSafeEmergenceSpot(targetX: number, targetY: number): { x: number; y: number } {
    const b = this.state.room.walkBounds;
    const offsets = [
      { ox: 26, oy: 0 },
      { ox: -26, oy: 0 },
      { ox: 0, oy: 24 },
      { ox: 0, oy: -24 },
      { ox: 0, oy: 0 },
    ];
    for (const { ox, oy } of offsets) {
      const cx = clamp(targetX + ox, b.x + ENEMY_FOOT_HALF_W + 4, b.x + b.w - ENEMY_FOOT_HALF_W - 4);
      const cy = clamp(targetY + oy, b.y + ENEMY_FOOT_H + 4, b.y + b.h - 4);
      const r: Rect = { x: cx - ENEMY_FOOT_HALF_W, y: cy - ENEMY_FOOT_H, w: ENEMY_FOOT_HALF_W * 2, h: ENEMY_FOOT_H };
      if (!this.collidesWithObstacles(r, false)) {
        return { x: Math.round(cx), y: Math.round(cy) };
      }
    }
    return { x: 320, y: 184 };
  }

  private fireEnemyProjectile(enemy: EnemyState, dirX: number, dirY: number): void {
    const def = enemiesData.enemies.corvette_crawler;
    this.state.projectiles.push({
      id: this.nextId++,
      x: enemy.x + dirX * 12,
      y: enemy.y - 12 + dirY * 6,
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
    const weapon = getWeaponProfile(cap.weaponId);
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
          if (cap.shieldHeld && cap.parryWindowTicks > 0) {
            p.fromPlayer = true;
            p.color = 'parried';
            p.vx = -p.vx * 1.65;
            p.vy = -p.vy * 1.65;
            p.damage = 38;
            p.lifeTicks = 120;
            cap.en = Math.min(cap.maxEn, cap.en + PARRY_EN_RECOVER);
            cap.parryFlashTicks = 12;
            this.spawnImpactRing(p.x, p.y, 24, 0xffe8a3, true);
            this.triggerHitStop(weapon.parryHitStopFrames); // 5 frames crisp parry hit-stop
            this.triggerShake(4.6);
            this.bus.sound('sfx:parry_perfect');
            this.bus.emit({ type: 'parry_perfect', x: p.x, y: p.y });
            this.setNotice('PERFEKT-PARADE! Projektil reflektiert (+35 EN)', 110);
          } else if (cap.shieldHeld && cap.en >= 10) {
            cap.en = Math.max(0, cap.en - 12);
            p.lifeTicks = 0;
            this.spawnImpactRing(p.x, p.y, 12, 0x8ee8cc, false);
            this.triggerShake(2.0);
            this.bus.sound('sfx:block');
          } else if (cap.iFrameTicks === 0) {
            p.lifeTicks = 0;
            this.damageCaptain(p.damage, p.x, p.y);
          }
        }
      } else {
        for (const enemy of this.state.enemies) {
          if (enemy.phase === 'dead' || enemy.invulnerable) continue;
          if (rectsOverlap(pRect, getEnemyHurtboxRect(enemy))) {
            p.lifeTicks = 0;
            this.damageEnemy(enemy, p.damage, p.x, p.y, 175, true);
            this.triggerHitStop(4);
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
    const weapon = getWeaponProfile(c.weaponId);
    if (c.iFrameTicks > 0) return;

    // Perfect Parry against melee attack: 5 frames hit-stop, stun attacker & restore EN!
    if (c.shieldHeld && c.parryWindowTicks > 0) {
      c.en = Math.min(c.maxEn, c.en + PARRY_EN_RECOVER);
      c.parryFlashTicks = 12;
      this.spawnImpactRing(c.x, c.y - 14, 24, 0xffe8a3, true);
      if (attacker) {
        attacker.phase = 'stunned';
        attacker.invulnerable = false;
        attacker.phaseTicks = 64;
        attacker.hitFlashTicks = 8;
        const dx = attacker.x - c.x;
        const dy = attacker.y - c.y;
        const d = Math.hypot(dx, dy) || 1;
        attacker.knockVx = (dx / d) * 185;
        attacker.knockVy = (dy / d) * 185;
      }
      this.triggerHitStop(weapon.parryHitStopFrames);
      this.triggerShake(4.6);
      this.bus.sound('sfx:parry_perfect');
      this.bus.emit({ type: 'parry_perfect', x: c.x, y: c.y - 14 });
      this.setNotice('PERFEKT-PARADE! Gegner betäubt (+35 EN)', 110);
      return;
    }

    if (c.shieldHeld && c.en >= 12) {
      c.en = Math.max(0, c.en - 15);
      this.spawnImpactRing(c.x, c.y - 14, 13, 0x8ee8cc, false);
      const dx = c.x - fromX;
      const dy = c.y - fromY;
      const d = Math.hypot(dx, dy) || 1;
      c.knockVx = (dx / d) * 75;
      c.knockVy = (dy / d) * 75;
      this.triggerShake(2.2);
      this.bus.sound('sfx:block');
      return;
    }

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
      c.hp = c.maxHp;
      c.en = c.maxEn;
      c.x = 104;
      c.y = 196;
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

      const b = this.state.room.walkBounds;
      loot.x = clamp(loot.x, b.x + 12, b.x + b.w - 12);
      loot.y = clamp(loot.y, b.y + 12, b.y + b.h - 12);

      if (loot.ageTicks >= 16) {
        const dx = cap.x - loot.x;
        const dy = (cap.y - 10) - loot.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 68) loot.magnetized = true;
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

  private spawnImpactRing(x: number, y: number, maxRadius: number, color: number, withPuff: boolean): void {
    this.state.impactRings.push({
      id: this.nextId++,
      x,
      y,
      ageTicks: 0,
      maxTicks: 11,
      maxRadius,
      color,
      withPuff,
    });
  }

  private spawnSmokeBurst(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (this.nextRand() - 0.5) * 0.55;
      const speed = 22 + this.nextRand() * 24;
      this.state.smokePuffs.push({
        id: this.nextId++,
        x: x + Math.cos(angle) * 3,
        y: y + Math.sin(angle) * 2,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * 0.7 - 10,
        ageTicks: 0,
        maxTicks: 18 + Math.floor(this.nextRand() * 7),
        maxRadius: 5 + Math.floor(this.nextRand() * 4),
        color: i % 2 === 0 ? 0xfffaf0 : 0xe4dccb,
      });
    }
  }

  private spawnDamageNumber(x: number, y: number, value: number, isCrit: boolean): void {
    const jitterX = Math.round((this.nextRand() - 0.5) * 10);
    this.state.damageNumbers.push({
      id: this.nextId++,
      x: x + jitterX,
      y,
      vy: isCrit ? -44 : -34,
      value,
      isCrit,
      ageTicks: 0,
      maxTicks: 34,
    });
  }

  private updateVfx(): void {
    for (const v of this.state.vfx) {
      v.ageSeconds += FIXED_STEP_SECONDS;
    }
    this.state.vfx = this.state.vfx.filter((v) => v.ageSeconds < v.durationSeconds);

    for (const r of this.state.impactRings) {
      r.ageTicks += 1;
    }
    this.state.impactRings = this.state.impactRings.filter((r) => r.ageTicks < r.maxTicks);

    for (const p of this.state.smokePuffs) {
      p.ageTicks += 1;
      p.x += p.vx * FIXED_STEP_SECONDS;
      p.y += p.vy * FIXED_STEP_SECONDS;
      p.vx *= 0.88;
      p.vy *= 0.88;
    }
    this.state.smokePuffs = this.state.smokePuffs.filter((p) => p.ageTicks < p.maxTicks);

    for (const d of this.state.damageNumbers) {
      d.ageTicks += 1;
      d.y += d.vy * FIXED_STEP_SECONDS;
      d.vy *= 0.9;
    }
    this.state.damageNumbers = this.state.damageNumbers.filter((d) => d.ageTicks < d.maxTicks);
  }

  private moveCaptainWithCollision(dx: number, dy: number, ignorePits: boolean): void {
    const c = this.state.captain;
    const b = this.state.room.walkBounds;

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
        if (!this.collidesWithObstacles(altRect, false)) enemy.y = altY;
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
        if (!this.collidesWithObstacles(altRect, false)) enemy.x = altX;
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
