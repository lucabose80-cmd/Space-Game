import enemiesData from '../../data/enemies.json';
import { ARCHETYPE_UPDATERS, enemySfx, isHitBlocked, type EnemyAiHost } from './enemyAi';
import itemsData from '../../data/items.json';
import blockersData from '../../data/setpiece_blockers.json';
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
import {
  DOOR_ENTRY_POINTS,
  SECTOR1_ECHO_LOGS,
  generateSectorFloor,
  getRoomTemplate,
} from './SectorGenerator.ts';
import type {
  EnemyDef,
  ActiveModal,
  ArmorId,
  CaptainState,
  CargoEntry,
  ContainerSlotRef,
  CrateState,
  DebrisKind,
  Direction4,
  DoorDir,
  EnemyState,
  FloorRoomNode,
  GoldenRoomSnapshot,
  InputSnapshot,
  Rect,
  RoomGeometry,
  RoomPropState,
  WeaponId,
} from './types.ts';

const NAV_CELL = 16;
const NAV_COLS = 40;
const NAV_ROWS = 22;
const CHEST_SLOT_COUNT = 21; // 7x3 pixel-art salvage crate bay grid

const BASE_CAPTAIN_HP = 120;
const BASE_CAPTAIN_EN = 100;
const CAPTAIN_STEP_SPEED = 112;
const CAPTAIN_RUN_SPEED = 166;
const CAPTAIN_RUN_RAMP_TICKS = 9; // ~0.15 s short taps use upright step walk, holding snaps cleanly into full athletic sprint!
const CAPTAIN_ROLL_TICKS = 18; // 0.30 s athletic somersault dodge-roll (~84 px reach, clears 80 px chasm cleanly!)
const CAPTAIN_ROLL_PEAK_SPEED = 335;
const CAPTAIN_ROLL_END_SPEED = 225;
const CAPTAIN_SHIELD_EN_START = 8;
const CAPTAIN_SHIELD_EN_DRAIN = 20;
const CAPTAIN_EN_REGEN = 22;
const CAPTAIN_EN_BROKEN_REGEN = 14;
const SHIELD_BROKEN_LOCKOUT_TICKS = 120; // 2.0 s true guard-break lockout (eliminates 0-EN jitter!)
const PARRY_WINDOW_TICKS = 10; // ~166 ms perfect parry window
const PARRY_EN_RECOVER = 35;
const STIM_ANIM_TICKS = 24; // 0.40 s stim canister animation + happy ^ ^ eyes
const PIT_FALL_TICKS = 40; // 0.67 s visible drop into chasm before safe respawn
const PIT_FALL_DAMAGE = 15;
const PIT_EDGE_GRACE_PX = 5; // forgiving ledge rim before tipping into chasm
const CHEST_INTERACT_RADIUS = 42;

const OPPOSITE_DIR: Record<DoorDir, DoorDir> = {
  north: 'south',
  south: 'north',
  west: 'east',
  east: 'west',
};

// Hurtbox is intentionally ~18% smaller than the 22x34 V7 Retro-Bot body for fair Moonlighter combat feel
export const CAPTAIN_FOOT_BOX = { w: 14, h: 10 };
export const CAPTAIN_HURTBOX = { w: 16, h: 22 };
export const CRATE_BOX = { w: 26, h: 18 };
const ENEMY_FOOT_HALF_W = 10;
const ENEMY_FOOT_H = 9;
/** Gegner stoßen schon 6 px vor dem Bodenstreifen von Kiste/Schrott/Tonne an (sonst fliegt der Körper optisch hindurch). */
const ENEMY_PROP_PAD = 6;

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

const ENEMY_DEFS = enemiesData.enemies as unknown as Record<string, EnemyDef>;
/** Gegner-Definition aus data/enemies.json (unbekannte IDs fallen auf die Krabbeldrohne zurück). */
export function getEnemyDef(typeId: string): EnemyDef {
  return ENEMY_DEFS[typeId] ?? ENEMY_DEFS.corvette_crawler!;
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
  const def = getEnemyDef(e.typeId);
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

// 2.1.13: calm Cryo-Med heal (4.8 s, 6 gentle steps)
export const CRYO_HEAL_TICKS = 288;
export const CRYO_HEAL_STEP_TICKS = 48;
// 2.1.3: boss hatch opening sequence (unlock blink 0-24 -> pressure steam 24-36 -> slide 36-120 -> settle 120-128)
export const HATCH_OPEN_TICKS = 128;
/** 2.1.5-C: 10 Öffnungs-Frames à 3 Ticks (20 FPS) */
export const CHEST_OPEN_TICKS = 30;
// 2.1.3: bulkhead leaf slide — close 12 ticks, open = 4 unlock + 18 slide
export const DOOR_CLOSE_TICKS = 24; // 2.1.5-D: 12 Frames à 2 Ticks
/** 2.1.4-G: points INSIDE the doorway cavity where the captain disappears / appears (door -> where the leaves sit). */
export const DOOR_DOORWAY_POINTS: Record<DoorDir, { x: number; y: number }> = {
  north: { x: 320, y: 62 },
  south: { x: 320, y: 326 },
  west: { x: 44, y: 196 },
  east: { x: 596, y: 196 },
};
const HATCH_PLATFORM_POINT = { x: 320, y: 190 };
/** 2.1.11: arrival on floor >= 2 = lift crash hinted only (black screen, rumble, shakes, creaks), then the captain drops into the start deck. */
const LIFT_ARRIVE_TICKS = 150;
const LIFT_DROP_TICKS = 20;
const LIFT_GETUP_TICKS = 84;
const SECRET_DROP_TICKS = 26; // 2.2.1: Sturz ins Geheim-Unterdeck (startet nach der 14-Tick-Blende)
const LIFT_LAND_POINT = { x: 320, y: 208 };
const DOOR_OUT_VEC: Record<DoorDir, { x: number; y: number }> = {
  north: { x: 0, y: -1 }, south: { x: 0, y: 1 }, west: { x: -1, y: 0 }, east: { x: 1, y: 0 },
};
const DOOR_OUT_SPEED = 1.4;
/** 2.1.6-C: lift platform rises from the depth of the shaft (72 ticks) / rides down into it with the captain (100 ticks).
 *  Render: pre-rendered depth frames (props/boss_lift_depth.png, armors/<set>/lift_ride.png), no 2D travel. */
export const LIFT_UP_TICKS = 72;
const HATCH_SINK_TICKS = 100;
/** 2.2.1: Plattform hält auf halber Tiefe, ein Führungsschuh reißt, sie kippt, der Captain rutscht ab (Renderer: boss_lift_tilt). */
export const HATCH_TILT_TICKS = 64;
const HATCH_CLOSE_SPEED = 2; // openTicks per tick while closing (128 -> 0 in 64 ticks)
export const DOOR_OPEN_TICKS = 22;

/** 2.1.5-B: collision footprint per debris kind (anchor = bottom centre). m/l are solid cover, s/barrel can be smashed. */
export const DEBRIS_SIZES: Record<DebrisKind, { w: number; h: number; destructible: boolean }> = {
  rubble_s: { w: 18, h: 10, destructible: true },
  rubble_m: { w: 26, h: 14, destructible: false },
  rubble_l: { w: 36, h: 18, destructible: false },
  barrel: { w: 18, h: 12, destructible: true },
};

export class GoldenRoomSim {
  readonly bus: EventBus;
  readonly state: GoldenRoomSnapshot;
  private nextId = 1;
  private rngSeed = 0x51a716;
  private runSeed = 202601;
  private roomEntryGraceTicks = 0;
  private readonly navDist = new Int16Array(NAV_COLS * NAV_ROWS);
  private readonly navQueue = new Int16Array(NAV_COLS * NAV_ROWS);
  private navTargetCell = -1;
  /** 2.2.1: Ziel-Unterdeck, wenn der laufende Sturz in die Geheimschlucht führt (sonst null = normaler Abgrund). */
  private pendingSecretDrop: string | null = null;

  constructor(bus: EventBus, initialSeed = 202601) {
    this.bus = bus;
    this.runSeed = initialSeed >>> 0;
    const floor = generateSectorFloor(1, 1, this.runSeed);
    const room = this.createRoomGeometry([]);
    this.state = {
      tick: 0,
      hitStopTicks: 0,
      shakeIntensity: 0,
      shakeOffsetX: 0,
      shakeOffsetY: 0,
      room,
      floor,
      props: [],
      debris: [],
      captain: this.createCaptain('plasma_blade', 'salvage_mk1'),
      enemies: [],
      projectiles: [],
      crates: [],
      loots: [],
      vfx: [],
      impactRings: [],
      smokePuffs: [],
      damageNumbers: [],
      healParticles: [],
      interactPrompt: null,
      activeModal: 'none',
      activeChestId: null,
      noticeText: 'Sektor 1 · Ebene 1 · Signal stabil',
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
        sceneName: 'SEKTOR 1 · EBENE 1',
      },
    };
    this.enterRoom(floor.currentRoomId, null, true);
  }

  private nextRand(): number {
    this.rngSeed = (this.rngSeed * 1664525 + 1013904223) >>> 0;
    return this.rngSeed / 0xffffffff;
  }

  private createRoomGeometry(pits: Rect[], isSubDeck = false): RoomGeometry {
    if (isSubDeck) {
      return {
        walkBounds: { x: 198, y: 108, w: 244, h: 156 },
        pits: [],
        blockers: [],
        doors: [],
        reactorLights: [
          { x: 320, y: 170, color: 0xf6cf88, radius: 132, intensity: 0.22 },
          { x: 78, y: 92, color: 0xf2ad4b, radius: 88, intensity: 0.13 },
          { x: 562, y: 92, color: 0xf2ad4b, radius: 88, intensity: 0.13 },
          { x: 78, y: 278, color: 0xf2ad4b, radius: 88, intensity: 0.13 },
          { x: 562, y: 278, color: 0xf2ad4b, radius: 88, intensity: 0.13 },
        ],
      };
    }
    return {
      walkBounds: { x: 64, y: 76, w: 512, h: 232 },
      pits: pits.map((p) => ({ ...p })),
      blockers: [],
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
      x: 320,
      y: 196,
      vx: 0,
      vy: 0,
      facing: 'down',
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
      dashTotalTicks: CAPTAIN_ROLL_TICKS,
      dashCooldownTicks: 0,
      dashDirX: 1,
      dashDirY: 0,
      iFrameTicks: 0,
      lastSafeX: 104,
      lastSafeY: 196,
      fallTicks: 0,
      fallTotalTicks: PIT_FALL_TICKS,
      fallPitCenterY: 196,
      stimTicks: 0,
      stimTotalTicks: STIM_ANIM_TICKS,
      attackId: 0,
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
      shieldBrokenTicks: 0,
      parryWindowTicks: 0,
      parryFlashTicks: 0,
      hitFlashTicks: 0,
      knockVx: 0,
      knockVy: 0,
      prevMoveX: 0,
      prevMoveY: 0,
      moveHoldTicks: 0,
      footDustCooldownTicks: 0,
      stepSoundTicks: 0,
      cargoSlots: Array.from({ length: 24 }, () => null),
      maxCargoSlots: 24,
    };
  }

  private createChestSlots(entries: Array<{ slot: number; itemId: keyof typeof itemsData.items; count: number }>): (CargoEntry | null)[] {
    const slots: (CargoEntry | null)[] = Array.from({ length: CHEST_SLOT_COUNT }, () => null);
    for (const e of entries) {
      const meta = itemsData.items[e.itemId];
      if (meta && e.slot >= 0 && e.slot < CHEST_SLOT_COUNT) {
        slots[e.slot] = { itemId: meta.id, name: meta.name, count: e.count };
      }
    }
    return slots;
  }

  private getCurrentNode(): FloorRoomNode {
    return this.state.floor.rooms[this.state.floor.currentRoomId]!;
  }

  private persistCurrentRoomState(): void {
    const node = this.state.floor.rooms[this.state.floor.currentRoomId];
    if (!node) return;
    node.persistedCrates = this.state.crates.map((cr) => ({
      ...cr,
      slots: cr.slots.map((s) => (s ? { ...s } : null)),
    }));
    node.persistedProps = this.state.props.map((p) => ({ ...p }));
    node.persistedDebris = this.state.debris.map((d) => ({ ...d }));
    node.hasLootCrates = this.state.crates.some((cr) => cr.slots.some((s) => s !== null));
    node.hasLiveEnemies = !node.cleared && this.state.enemies.some((e) => e.phase !== 'dead');
  }

  private createCrateAt(x: number, y: number, tier: 'starter' | 'normal' | 'rich'): CrateState {
    const roll = this.nextRand();
    const entries: Array<{ slot: number; itemId: keyof typeof itemsData.items; count: number }> =
      tier === 'rich'
        ? [
            { slot: 1, itemId: 'brass_gyro', count: 2 },
            { slot: 3, itemId: 'bio_spore_vial', count: 2 },
            { slot: 5, itemId: 'corvette_cell', count: 2 },
          ]
        : tier === 'starter'
          ? [
              { slot: 1, itemId: 'corvette_cell', count: 2 },
              { slot: 3, itemId: 'bio_spore_vial', count: 1 },
            ]
          : roll < 0.5
            ? [
                { slot: 1, itemId: 'corvette_cell', count: 2 },
                { slot: 3, itemId: 'bio_spore_vial', count: 1 },
                { slot: 5, itemId: 'brass_gyro', count: 1 },
              ]
            : [
                { slot: 0, itemId: 'brass_gyro', count: 2 },
                { slot: 2, itemId: 'corvette_cell', count: 1 },
                { slot: 4, itemId: 'bio_spore_vial', count: 2 },
              ];
    return {
      id: this.nextId++,
      x,
      y,
      opened: false,
      openingTicks: 0,
      slots: this.createChestSlots(entries),
    };
  }

  enterRoom(
    targetRoomId: string,
    travelDir: DoorDir | 'down' | 'up' | null,
    isInitial = false,
    customPos?: { x: number; y: number },
    skipPersist = false,
  ): void {
    if (!isInitial && !skipPersist) {
      this.persistCurrentRoomState();
    }

    const floor = this.state.floor;
    const node = floor.rooms[targetRoomId];
    if (!node) return;

    const firstVisit = !node.visited;
    floor.currentRoomId = node.id;
    node.visited = true;
    node.revealed = true;
    floor.roomTitle = node.label;
    floor.echoLog = null;

    // Reveal adjacent main-grid rooms on tactical radar map
    for (const dir of ['north', 'south', 'west', 'east'] as DoorDir[]) {
      const nbId = node.doors[dir];
      if (nbId && floor.rooms[nbId]) {
        floor.rooms[nbId]!.revealed = true;
      }
    }

    const isSubDeck = node.kind === 'secret_subdeck';
    const doorArrival =
      !isInitial && !customPos && (travelDir === 'north' || travelDir === 'south' || travelDir === 'west' || travelDir === 'east');
    const template = getRoomTemplate(node.templateId);
    this.state.room = this.createRoomGeometry(template.pits, isSubDeck);
    if (!isSubDeck) {
      const extra = (blockersData as unknown as Record<string, Array<{ x: number; y: number; w: number; h: number }> | undefined>)[node.kind] ?? [];
      this.state.room.blockers = [...blockersData.common, ...extra, ...(template.walls ?? [])].map((b) => ({ x: b.x, y: b.y, w: b.w, h: b.h }));
    }
    floor.cryoSequence = null;
    floor.grappleSequence = null;
    floor.exitSequence = null;
    floor.enemiesClearedNotified = false;
    floor.doorAnimTicks = 0;
    floor.doorAnimMode = 'none';

    // Position Captain safely at the matching entry airlock or sub-deck anchor
    const c = this.state.captain;
    if (customPos) {
      c.x = customPos.x;
      c.y = customPos.y;
    } else if (travelDir === 'north' || travelDir === 'south' || travelDir === 'west' || travelDir === 'east') {
      const entryDoor = OPPOSITE_DIR[travelDir];
      const pt = DOOR_ENTRY_POINTS[entryDoor];
      c.x = pt.x;
      c.y = pt.y;
      if (!isInitial) {
        // 2.1.4-G: arrive inside the doorway and walk in (set up below once the room state exists)
        c.x = DOOR_DOORWAY_POINTS[entryDoor].x;
        c.y = DOOR_DOORWAY_POINTS[entryDoor].y;
      }
      c.facing = travelDir === 'north' ? 'up' : travelDir === 'south' ? 'down' : travelDir === 'west' ? 'left' : 'right';
    } else if (isSubDeck) {
      c.x = 320;
      c.y = 228;
      c.facing = 'up';
    } else if (node.kind === 'heal') {
      c.x = 320;
      c.y = 258;
      c.facing = 'up';
    } else if (travelDir === 'down') {
      c.x = 320;
      c.y = 232;
      c.facing = 'down';
    } else {
      c.x = 320;
      c.y = 196;
      c.facing = 'down';
    }
    c.vx = 0;
    c.vy = 0;
    c.knockVx = 0;
    c.knockVy = 0;
    c.fallTicks = 0;
    c.dashTicks = 0;
    c.attackTicks = 0;
    c.attackSubPhase = 'none';
    c.activeAttackHitbox = null;
    c.shieldHeld = false;
    c.moveHoldTicks = 0;
    c.action = 'idle';
    c.lastSafeX = c.x;
    c.lastSafeY = c.y;

    // Restore or create crates & interactive room props
    if (node.persistedCrates) {
      this.state.crates = node.persistedCrates.map((cr) => ({
        ...cr,
        slots: cr.slots.map((s) => (s ? { ...s } : null)),
      }));
    } else if (node.kind === 'start') {
      this.state.crates = [this.createCrateAt(208, 126, 'starter')];
    } else if (node.kind === 'camp') {
      this.state.crates = [this.createCrateAt(436, 184, 'rich')];
    } else if (node.kind === 'secret_subdeck') {
      this.state.crates = [
        this.createCrateAt(232, 168, 'rich'),
        this.createCrateAt(408, 168, 'rich'),
      ];
    } else if (node.kind === 'combat' || node.kind === 'teaser') {
      const tier = node.kind === 'teaser' ? 'rich' : 'normal';
      const maxCrates = node.kind === 'teaser' ? 2 : 1 + (this.nextRand() < 0.45 ? 1 : 0);
      this.state.crates = template.crateSpawns
        .slice(0, maxCrates)
        .map((pt) => this.createCrateAt(pt.x, pt.y, tier));
    } else {
      this.state.crates = [];
    }
    node.hasLootCrates = this.state.crates.some((cr) => cr.slots.some((s) => s !== null));

    if (node.persistedProps) {
      this.state.props = node.persistedProps.map((p) => ({ ...p }));
    } else if (node.kind === 'heal') {
      // Integrated monumental Cryo-Med Bay baked into sector1_heal_bg.png!
      this.state.props = [
        { id: `heal_${node.id}`, kind: 'heal_spring', x: 320, y: 214, w: 68, h: 52, used: false, unlocked: true },
      ];
    } else if (node.kind === 'camp') {
      // Floor-bolted Blackbox Terminal baked seamlessly into sector1_camp_bg.png!
      const log = SECTOR1_ECHO_LOGS[(floor.floor + floor.seed) % SECTOR1_ECHO_LOGS.length]!;
      this.state.props = [
        {
          id: `camp_${node.id}`,
          kind: 'wreck_terminal',
          x: 192,
          y: 212,
          w: 62,
          h: 54,
          used: false,
          unlocked: true,
          echoTitle: log.title,
          echoText: log.body,
        },
      ];
    } else if (node.kind === 'boss') {
      // Monumental central Deck-Transfer Cargo Elevator Hatch baked into sector1_boss_bg.png!
      this.state.props = [
        {
          id: `hatch_${node.id}`,
          kind: 'floor_hatch',
          x: 320,
          y: 182,
          w: 170,
          h: 148,
          used: false,
          unlocked: node.cleared,
          openTicks: node.cleared ? HATCH_OPEN_TICKS : 0,
          liftTicks: node.cleared ? LIFT_UP_TICKS : 0,
        },
      ];
    } else if (node.kind === 'secret_subdeck') {
      this.state.props = [
        { id: `grapple_${node.id}`, kind: 'return_grapple', x: 320, y: 174, w: 28, h: 28, used: false, unlocked: true },
      ];
    } else {
      this.state.props = [];
    }

    // Restore or create environmental derelict ship scrap & broken tech debris props (Moonlighter rocks/rubble equivalent!)
    if (node.persistedDebris) {
      this.state.debris = node.persistedDebris.map((d) => ({ ...d }));
    } else if (node.kind === 'start') {
      this.state.debris = [
        { id: this.nextId++, kind: 'barrel', x: 486, y: 128, w: 18, h: 12, destructible: true, broken: false, hitFlashTicks: 0 },
        { id: this.nextId++, kind: 'rubble_s', x: 142, y: 262, w: 18, h: 10, destructible: true, broken: false, hitFlashTicks: 0 },
      ];
    } else if (node.kind === 'combat' || node.kind === 'teaser') {
      this.state.debris = (template.debrisSpawns ?? []).map((ds) => {
        // 2.1.5-B: Trümmer aus Deckmaterial. s = zerbrechlich, m/l = feste Deckung (Reihen/Cluster)
        const size = DEBRIS_SIZES[ds.kind];
        return {
          id: this.nextId++,
          kind: ds.kind,
          x: ds.x,
          y: ds.y,
          w: size.w,
          h: size.h,
          destructible: size.destructible,
          broken: false,
          hitFlashTicks: 0,
        };
      });
    } else {
      this.state.debris = [];
    }

    // Spawn enemies if room is an uncleared combat / teaser / boss deck!
    this.state.enemies = [];
    if (!node.cleared && (node.kind === 'combat' || node.kind === 'teaser' || node.kind === 'boss')) {
      const desiredCount =
        node.kind === 'boss'
          ? Math.min(4, 2 + floor.floor)
          : Math.min(template.enemySpawns.length, floor.floor === 1 ? 2 : 3);
      const safeSpawns = template.enemySpawns
        .filter((pt) => Math.hypot(pt.x - c.x, pt.y - c.y) >= 88)
        .concat(template.enemySpawns.filter((pt) => Math.hypot(pt.x - c.x, pt.y - c.y) < 88));
      for (let i = 0; i < desiredCount && i < safeSpawns.length; i++) {
        const sp = safeSpawns[i]!;
        const e = this.spawnEnemy(this.pickEnemyType(floor.floor), sp.x, sp.y);
        if (node.kind === 'boss') {
          e.maxHp = Math.round(e.maxHp * (1.25 + floor.floor * 0.15));
          e.hp = e.maxHp;
          e.displayHp = e.maxHp;
        }
        this.state.enemies.push(e);
      }
      floor.doorsLocked = this.state.enemies.length > 0;
      node.hasLiveEnemies = this.state.enemies.length > 0;
      if (!isInitial && floor.doorsLocked && !doorArrival) {
        floor.doorAnimMode = 'closing';
        floor.doorAnimTicks = DOOR_CLOSE_TICKS;
        this.triggerShake(1.8);
        this.bus.sound('sfx:door_lock');
      }
    } else {
      floor.doorsLocked = false;
      node.hasLiveEnemies = false;
    }

    // Invariant 5 (2.1.3): quiet secret chasm — no entry cascade, only rare draft-dust motes when the captain is close.
    if (firstVisit && node.secretPitIndex !== null && !node.secretDiscovered) {
      node.secretShimmerTicks = 0; // 2.1.3: no entry cascade / chime — only a faint draft-dust hint when close
    }

    this.state.projectiles = [];
    this.state.loots = [];
    this.state.vfx = [];
    this.state.impactRings = [];
    this.state.smokePuffs = [];
    this.state.damageNumbers = [];
    this.state.healParticles = [];
    this.state.interactPrompt = null;
    this.state.roomBannerTicks = 90;
    this.roomEntryGraceTicks = 24; // 0.4 s spawn-in poise before enemies engage
    if (doorArrival) {
      const entryDoor = OPPOSITE_DIR[travelDir as DoorDir];
      const from = DOOR_DOORWAY_POINTS[entryDoor];
      const to = DOOR_ENTRY_POINTS[entryDoor];
      const ticks = entryDoor === 'west' || entryDoor === 'east' ? 22 : 16;
      floor.exitSequence = {
        kind: 'arrive', dir: entryDoor, targetRoomId: node.id, phase: 'walk', ticks, totalTicks: ticks,
        startX: from.x, startY: from.y, goalX: to.x, goalY: to.y, lockAfter: floor.doorsLocked,
      };
      this.roomEntryGraceTicks = 24 + ticks;
    }
    this.navTargetCell = -1;

    if (!isInitial) {
      floor.transitionTicks = floor.transitionTotalTicks;
      floor.transitionDir = travelDir;
      this.bus.sound(travelDir === 'down' || travelDir === 'up' ? 'sfx:secret_drop' : 'sfx:door_enter');
    }
  }


  private lockCaptainForSequence(facing: Direction4): void {
    const cap = this.state.captain;
    cap.vx = 0; cap.vy = 0; cap.knockVx = 0; cap.knockVy = 0;
    cap.shieldHeld = false; cap.attackTicks = 0; cap.dashTicks = 0;
    cap.attackSubPhase = 'none'; cap.activeAttackHitbox = null;
    cap.facing = facing; cap.moveHoldTicks = 0;
  }

  /** 2.1.4-G: walk into the doorway, the bulkhead closes behind the captain, THEN the room changes. */
  private beginDoorExit(dir: DoorDir, targetRoomId: string): void {
    const cap = this.state.captain;
    const goal = DOOR_DOORWAY_POINTS[dir];
    const dist = Math.hypot(goal.x - cap.x, goal.y - cap.y);
    const ticks = Math.max(8, Math.min(26, Math.ceil(dist / 2.6)));
    this.lockCaptainForSequence(dir === 'north' ? 'up' : dir === 'south' ? 'down' : dir === 'west' ? 'left' : 'right');
    this.state.floor.exitSequence = {
      kind: 'door', dir, targetRoomId, phase: 'walk', ticks, totalTicks: ticks,
      startX: cap.x, startY: cap.y, goalX: goal.x, goalY: goal.y, lockAfter: false,
    };
  }

  /** 2.1.4-G: [E] on the open hatch: walk onto the lift platform, sink, hatch leaves close, then descend. */
  private beginHatchExit(prop: RoomPropState): void {
    const cap = this.state.captain;
    const dist = Math.hypot(HATCH_PLATFORM_POINT.x - cap.x, HATCH_PLATFORM_POINT.y - cap.y);
    const ticks = Math.max(6, Math.min(30, Math.ceil(dist / 2.2)));
    this.lockCaptainForSequence('down');
    this.state.floor.exitSequence = {
      kind: 'hatch', dir: null, targetRoomId: prop.id, phase: 'walk', ticks, totalTicks: ticks,
      startX: cap.x, startY: cap.y, goalX: HATCH_PLATFORM_POINT.x, goalY: HATCH_PLATFORM_POINT.y, lockAfter: false,
    };
    this.bus.sound('sfx:door_enter');
  }

  private updateExitSequence(): void {
    const seq = this.state.floor.exitSequence;
    if (!seq) return;
    const cap = this.state.captain;
    const floor = this.state.floor;
    seq.ticks -= 1;

    if (seq.phase === 'walk') {
      const t = 1 - seq.ticks / Math.max(1, seq.totalTicks);
      cap.x = seq.startX + (seq.goalX - seq.startX) * t;
      cap.y = seq.startY + (seq.goalY - seq.startY) * t;
      const moving = Math.hypot(seq.goalX - seq.startX, seq.goalY - seq.startY) / seq.totalTicks > 2.2;
      cap.action = seq.ticks > 0 ? (moving ? 'run' : 'walk') : 'idle';
      if (seq.ticks > 0) return;
      cap.x = seq.goalX; cap.y = seq.goalY; cap.action = 'idle';
      if (seq.kind === 'arrive') {
        floor.exitSequence = null;
        if (seq.lockAfter) {
          floor.doorAnimMode = 'closing';
          floor.doorAnimTicks = DOOR_CLOSE_TICKS;
          this.triggerShake(1.8);
          this.bus.sound('sfx:door_lock');
        }
        return;
      }
      if (seq.kind === 'door') {
        seq.phase = 'close'; seq.totalTicks = DOOR_CLOSE_TICKS + 5; seq.ticks = seq.totalTicks;
        floor.doorAnimMode = 'closing';
        floor.doorAnimTicks = DOOR_CLOSE_TICKS;
        this.bus.sound('sfx:door_lock');
      } else {
        seq.phase = 'sink'; seq.totalTicks = HATCH_SINK_TICKS; seq.ticks = seq.totalTicks;
        this.bus.sound('sfx:secret_drop');
      }
      return;
    }

    if (seq.phase === 'rise') {
      // 2.1.11 lift crash hint: black screen, rumble + shakes + creaks; then the stored door walk-in starts (render hides the captain)
      cap.action = 'idle';
      const t = seq.totalTicks - seq.ticks;
      if (t === 2 || t === 40 || t === 78) this.triggerShake(t === 2 ? 1.6 : 1.0);
      if (t === 2) this.bus.sound('sfx:secret_drop');
      if (t === 40) this.bus.sound('sfx:door_lock');
      if (t === 78) this.bus.sound('sfx:door_lock');
      if (t % 14 === 6 && t < 120) this.triggerShake(0.35);
      if (t === 118) this.bus.sound('sfx:door_unlock');
      if (seq.ticks > 0) return;
      seq.phase = 'sink'; seq.totalTicks = LIFT_DROP_TICKS; seq.ticks = LIFT_DROP_TICKS;   // drop into the room
      this.bus.sound('sfx:secret_drop');
      return;
    }

    if (seq.phase === 'sink' && seq.kind === 'lift_arrive') {
      cap.action = 'idle';
      if (seq.ticks > 0) return;
      this.triggerShake(2.2);
      this.bus.sound('sfx:door_lock');
      cap.lastSafeX = cap.x; cap.lastSafeY = cap.y;
      seq.phase = 'getup'; seq.totalTicks = LIFT_GETUP_TICKS; seq.ticks = LIFT_GETUP_TICKS;
      return;
    }

    if (seq.phase === 'getup') {
      cap.action = 'idle';
      if (seq.totalTicks - seq.ticks === 44) this.bus.sound('sfx:door_unlock');
      if (seq.ticks > 0) return;
      floor.exitSequence = null;
      return;
    }

    if (seq.phase === 'sink') {
      cap.action = 'idle';
      if (seq.ticks > 0) return;
      if (seq.kind === 'hatch') {
        seq.phase = 'tilt'; seq.totalTicks = HATCH_TILT_TICKS; seq.ticks = HATCH_TILT_TICKS;
        this.triggerShake(1.2);
        this.bus.sound('sfx:door_lock');            // Ruck: Plattform bleibt hängen
        return;
      }
      seq.phase = 'close';
      seq.totalTicks = Math.ceil(HATCH_OPEN_TICKS / HATCH_CLOSE_SPEED) + 8;
      seq.ticks = seq.totalTicks;
      this.bus.sound('sfx:door_enter');
      return;
    }

    if (seq.phase === 'tilt') {
      // 2.2.1: Schuh reißt (t 10) -> Plattform kippt (t 30..44), Captain rutscht ab; danach schließt die Luke
      cap.action = 'idle';
      const t = seq.totalTicks - seq.ticks;
      if (t === 10) { this.triggerShake(2.0); this.bus.sound('sfx:player_hit'); }
      if (t === 30) { this.triggerShake(1.6); this.bus.sound('sfx:secret_drop'); }
      if (seq.ticks > 0) return;
      seq.phase = 'close';
      seq.totalTicks = Math.ceil(HATCH_OPEN_TICKS / HATCH_CLOSE_SPEED) + 8;
      seq.ticks = seq.totalTicks;
      this.bus.sound('sfx:door_enter');
      return;
    }

    // phase 'close'
    cap.action = 'idle';
    if (seq.kind === 'door' && seq.dir) {
      // 2.1.7: keep stepping out through the doorway while the leaves close (render clips him to the cavity)
      const v = DOOR_OUT_VEC[seq.dir];
      cap.x += v.x * DOOR_OUT_SPEED; cap.y += v.y * DOOR_OUT_SPEED;
      cap.action = 'walk';
    }
    if (seq.kind === 'hatch') {
      for (const p of this.state.props) {
        if (p.kind === 'floor_hatch') {
          const t = Math.max(0, (p.openTicks ?? HATCH_OPEN_TICKS) - HATCH_CLOSE_SPEED);
          if (t === 0 && (p.openTicks ?? 0) > 0) { this.triggerShake(1.4); this.bus.sound('sfx:door_unlock'); }
          p.openTicks = t;
        }
      }
      if (seq.ticks > 0) return;
      floor.exitSequence = null;
      this.descendToNextFloor();
      return;
    }
    if (seq.ticks > 0) return;
    const target = seq.targetRoomId, dir = seq.dir!;
    floor.exitSequence = null;
    this.enterRoom(target, dir);
  }

  /** 2.1.11: new floor: the lift 'crashes' (hint only: black + rumble), then the captain drops into the start deck (no door: a door would lead back into the floor). */
  private beginLiftArrival(): void {
    const floor = this.state.floor;
    const node = floor.rooms[floor.currentRoomId];
    if (!node) return;
    const cap = this.state.captain;
    this.lockCaptainForSequence('down');
    cap.x = LIFT_LAND_POINT.x; cap.y = LIFT_LAND_POINT.y;
    cap.lastSafeX = cap.x; cap.lastSafeY = cap.y;
    floor.exitSequence = {
      kind: 'lift_arrive', dir: null, targetRoomId: node.id, phase: 'rise', ticks: LIFT_ARRIVE_TICKS, totalTicks: LIFT_ARRIVE_TICKS,
      startX: cap.x, startY: cap.y, goalX: cap.x, goalY: cap.y, lockAfter: false,
    };
    this.roomEntryGraceTicks = LIFT_ARRIVE_TICKS + LIFT_DROP_TICKS + LIFT_GETUP_TICKS + 40;
  }

  descendToNextFloor(): void {
    // 2.1.4-A: save the boss room BEFORE the floor object is replaced, and never persist it into the new floor's start node
    this.persistCurrentRoomState();
    const nextFloor = this.state.floor.floor + 1;
    if (nextFloor > 3) {
      this.runSeed = (this.runSeed + 7919) >>> 0;
      this.state.floor = generateSectorFloor(1, 1, this.runSeed);
      this.state.debug.sceneName = 'SEKTOR 1 · EBENE 1';
      this.enterRoom(this.state.floor.currentRoomId, 'down', false, undefined, true);
      this.setNotice('SEKTOR 1 ABGESCHLOSSEN · Neuer Sektor-Seed gestartet!', 180);
      return;
    }
    this.state.floor = generateSectorFloor(1, nextFloor, this.runSeed);
    this.state.debug.sceneName = `SEKTOR 1 · EBENE ${nextFloor}`;
    this.enterRoom(this.state.floor.currentRoomId, 'down', false, undefined, true);
    this.beginLiftArrival();
    this.setNotice(`Abstieg auf Sektor 1 · Ebene ${nextFloor}/3`, 150);
  }

  private spawnEnemy(typeId: string, x: number, y: number): EnemyState {
    const def = getEnemyDef(typeId);
    return {
      id: `${typeId}_${this.nextId++}`,
      typeId,
      archetype: def.archetype,
      x,
      y,
      vx: 0,
      vy: 0,
      facing: 'left',
      hp: def.maxHp,
      displayHp: def.maxHp,
      hpTrailDelayTicks: 0,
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
      aimX: -1,
      aimY: 0,
      stepTicks: 0,
      pauseTicks: 20 + Math.floor(this.nextRand() * 20),
      shotsLeft: 0,
      shieldOpen: false,
      lungeBlocked: false,
      moving: false,
      blockFlashTicks: 0,
      attackCooldownTicks: 0,
      stuckDir: null,
      stuckOnWall: false,
    };
  }

  /** Gewichtete Gegnerwahl aus `spawnPools` (nur spriteReady, ab minFloor). */
  private pickEnemyType(floorNo: number): string {
    const pool = (enemiesData as unknown as { spawnPools?: Record<string, { id: string; weight: number; minFloor: number }[]> }).spawnPools?.sector1 ?? [];
    const ok = pool.filter((p) => floorNo >= p.minFloor && getEnemyDef(p.id).spriteReady !== false && ENEMY_DEFS[p.id]);
    const total = ok.reduce((a, p) => a + p.weight, 0);
    if (!total) return 'corvette_crawler';
    let r = this.nextRand() * total;
    for (const p of ok) {
      r -= p.weight;
      if (r <= 0) return p.id;
    }
    return ok[ok.length - 1]!.id;
  }

  /** Dienste für die Archetyp-KI (src/core/enemyAi.ts). */
  private aiHost(): EnemyAiHost {
    if (this.cachedAiHost) return this.cachedAiHost;
    const sim = this;
    this.cachedAiHost = {
      get captain() { return sim.state.captain; },
      move: (e, dx, dy) => this.moveEnemyWithCollision(e, dx, dy),
      clearPath: (x1, y1, x2, y2) => this.hasClearGroundPath(x1, y1, x2, y2, 12),
      pitFreePath: (x1, y1, x2, y2) => {
        const d = Math.hypot(x2 - x1, y2 - y1);
        const n = Math.max(2, Math.ceil(d / 6));
        for (let i = 1; i <= n; i++) {
          const t = i / n;
          if (d * (1 - t) < 10) break; // Spielerposition selbst nicht prüfen
          const sx = x1 + (x2 - x1) * t, sy = y1 + (y2 - y1) * t;
          if (this.state.room.pits.some((p) => sx > p.x && sx < p.x + p.w && sy - 3 > p.y && sy - 3 < p.y + p.h)) return false;
        }
        return true;
      },
      flowDir: (x, y) => this.sampleNavFlowDir(x, y),
      hitCaptain: (dmg, fx, fy, e) => this.damageCaptain(dmg, fx, fy, e),
      captainHurtbox: () => getCaptainHurtboxRect(this.state.captain),
      spawnProjectile: (p) => { this.state.projectiles.push({ id: this.nextId++, ...p }); },
      dust: (x, y) => this.spawnVfx('foot_dust_overlay', x, y, 0.22),
      wallAt: (x, y) => {
        const b = this.state.room.walkBounds;
        return x - ENEMY_FOOT_HALF_W < b.x || x + ENEMY_FOOT_HALF_W > b.x + b.w || y - ENEMY_FOOT_H < b.y || y > b.y + b.h;
      },
      solidAt: (x, y) => {
        const b = this.state.room.walkBounds;
        if (x - ENEMY_FOOT_HALF_W < b.x || x + ENEMY_FOOT_HALF_W > b.x + b.w || y - ENEMY_FOOT_H < b.y || y > b.y + b.h) return true;
        return this.collidesWithObstacles({ x: x - ENEMY_FOOT_HALF_W, y: y - ENEMY_FOOT_H, w: ENEMY_FOOT_HALF_W * 2, h: ENEMY_FOOT_H }, true, ENEMY_PROP_PAD);
      },
      impact: (x, y) => this.spawnVfx('drill_sparks_overlay', x, y, 0.36),
      sound: (id) => this.bus.sound(id),
      shake: (i) => this.triggerShake(i),
      rand: () => this.nextRand(),
    };
    return this.cachedAiHost;
  }
  private cachedAiHost: EnemyAiHost | null = null;

  /** F9: einen Gegner eines Typs neben dem Captain spawnen (Abnahme einzelner Gegner). */
  spawnEnemyDebug(typeId: string): void {
    const c = this.state.captain;
    const spot = this.findSafeEmergenceSpot(c.x + 90, c.y);
    const e = this.spawnEnemy(typeId, spot.x, spot.y);
    this.state.enemies.push(e);
    this.getCurrentNode().cleared = false;
    this.state.floor.doorsLocked = true;
    this.getCurrentNode().hasLiveEnemies = true;
    this.setNotice(`${getEnemyDef(typeId).name} gespawnt (F9)`, 90);
  }

  // Modal API ([I] Cargo Inventory, [M] Sector Map, [E] Chest Split-Screen Menu & Echo-Log)
  toggleModal(modal: Exclude<ActiveModal, 'none' | 'chest' | 'echo_log'>): void {
    if (this.state.activeModal === modal) {
      this.state.activeModal = 'none';
      this.state.activeChestId = null;
      this.state.floor.echoLog = null;
    } else {
      this.state.activeModal = modal;
      this.state.activeChestId = null;
      this.state.floor.echoLog = null;
    }
    this.bus.sound('sfx:ui_toggle');
  }

  closeModal(): void {
    if (this.state.activeModal !== 'none') {
      this.state.activeModal = 'none';
      this.state.activeChestId = null;
      this.state.floor.echoLog = null;
      this.bus.sound('sfx:ui_toggle');
    }
  }

  private getSlotArray(ref: ContainerSlotRef): (CargoEntry | null)[] | null {
    if (ref.container === 'cargo') {
      return this.state.captain.cargoSlots;
    }
    const chest = this.state.crates.find((ch) => ch.id === ref.chestId);
    return chest ? chest.slots : null;
  }

  transferSlot(from: ContainerSlotRef, to: ContainerSlotRef): boolean {
    if (
      from.container === to.container &&
      from.index === to.index &&
      (from.container === 'cargo' || (to.container === 'chest' && from.chestId === to.chestId))
    ) {
      return false;
    }
    const srcArr = this.getSlotArray(from);
    const dstArr = this.getSlotArray(to);
    if (!srcArr || !dstArr) return false;
    if (from.index < 0 || from.index >= srcArr.length || to.index < 0 || to.index >= dstArr.length) return false;

    const srcItem = srcArr[from.index];
    if (!srcItem) return false;
    const dstItem = dstArr[to.index];

    if (!dstItem) {
      dstArr[to.index] = { ...srcItem };
      srcArr[from.index] = null;
    } else if (dstItem.itemId === srcItem.itemId) {
      dstItem.count += srcItem.count;
      srcArr[from.index] = null;
    } else {
      dstArr[to.index] = { ...srcItem };
      srcArr[from.index] = { ...dstItem };
    }
    this.bus.sound('sfx:relic_pickup');
    return true;
  }

  quickTransferSlot(from: ContainerSlotRef): boolean {
    const srcArr = this.getSlotArray(from);
    if (!srcArr) return false;
    const item = srcArr[from.index];
    if (!item) return false;

    if (from.container === 'chest') {
      const moved = this.insertEntryIntoArray(this.state.captain.cargoSlots, item);
      if (moved) {
        srcArr[from.index] = null;
        this.bus.sound('sfx:relic_pickup');
        return true;
      }
      return false;
    }

    if (this.state.activeModal === 'chest' && this.state.activeChestId !== null) {
      const chest = this.state.crates.find((ch) => ch.id === this.state.activeChestId);
      if (chest && this.insertEntryIntoArray(chest.slots, item)) {
        srcArr[from.index] = null;
        this.bus.sound('sfx:ui_toggle');
        return true;
      }
    }
    return false;
  }

  takeAllFromActiveChest(): number {
    if (this.state.activeModal !== 'chest' || this.state.activeChestId === null) return 0;
    const chest = this.state.crates.find((ch) => ch.id === this.state.activeChestId);
    if (!chest) return 0;

    let movedCount = 0;
    for (let i = 0; i < chest.slots.length; i++) {
      const entry = chest.slots[i];
      if (!entry) continue;
      if (this.insertEntryIntoArray(this.state.captain.cargoSlots, entry)) {
        movedCount += entry.count;
        chest.slots[i] = null;
      }
    }
    if (movedCount > 0) {
      this.bus.sound('sfx:relic_pickup');
      this.setNotice(`${movedCount}× Relikte in Frachtraum übernommen`, 110);
    }
    return movedCount;
  }

  private insertEntryIntoArray(arr: (CargoEntry | null)[], entry: CargoEntry): boolean {
    // 1) Try stacking onto existing identical relic first
    for (let i = 0; i < arr.length; i++) {
      const existing = arr[i];
      if (existing && existing.itemId === entry.itemId) {
        existing.count += entry.count;
        return true;
      }
    }
    // 2) Otherwise put in first empty slot
    for (let i = 0; i < arr.length; i++) {
      if (!arr[i]) {
        arr[i] = { ...entry };
        return true;
      }
    }
    return false;
  }

  discardSlot(ref: ContainerSlotRef, entireStack = false): void {
    const arr = this.getSlotArray(ref);
    if (!arr) return;
    const entry = arr[ref.index];
    if (!entry) return;
    if (!entireStack && entry.count > 1) {
      entry.count -= 1;
    } else {
      arr[ref.index] = null;
    }
    this.bus.sound('sfx:disintegrate');
  }

  // Public Weapon & Armor API (Q key & F9 Debug)
  swapWeapon(): void {
    const c = this.state.captain;
    const nextId = getNextWeaponId(c.weaponId);
    const weapon = getWeaponProfile(nextId);
    c.weaponId = weapon.id;
    c.weaponName = weapon.name;
    c.weaponShortLabel = weapon.shortLabel;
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
    const node = this.getCurrentNode();
    node.cleared = false;
    node.persistedCrates = null;
    this.enterRoom(node.id, null, true, { x: this.state.captain.x, y: this.state.captain.y });
    this.setNotice('Raum-Drohnen & Truhen neu geladen', 120);
  }

  newSeedFloor(): void {
    this.runSeed = ((this.runSeed + 104729 + this.state.tick) >>> 0) || 1337;
    this.state.floor = generateSectorFloor(1, 1, this.runSeed);
    this.state.debug.sceneName = 'SEKTOR 1 · EBENE 1';
    this.state.activeModal = 'none';
    this.state.activeChestId = null;
    this.enterRoom(this.state.floor.currentRoomId, null, true);
    this.setNotice(`Neuer Sektor-Seed #${this.state.floor.seed % 10000}`, 130);
  }

  revealEntireFloor(): void {
    for (const node of Object.values(this.state.floor.rooms)) {
      if (node.kind !== 'secret_subdeck') {
        node.revealed = true;
      }
    }
    this.bus.sound('sfx:ui_toggle');
    this.setNotice('Gesamte Ebene auf Radar aufgedeckt [M]', 120);
  }

  advanceFloorDebug(): void {
    this.descendToNextFloor();
  }

  teleportNearBossDebug(): void {
    const healNode = Object.values(this.state.floor.rooms).find((r) => r.kind === 'heal');
    if (healNode) {
      this.state.activeModal = 'none';
      this.enterRoom(healNode.id, null);
      this.setNotice('Sprung zur Kryo-Heilquelle vor der Boss-Kammer', 120);
    }
  }

  /** F9 scene jump: warp to the first room of a kind; boss -> hatch unlock sequence starts immediately. */
  debugWarpToRoomKind(kind: 'boss' | 'camp' | 'heal'): void {
    const node = Object.values(this.state.floor.rooms).find((r) => r.kind === kind);
    if (!node) return;
    this.state.activeModal = 'none';
    this.enterRoom(node.id, null);
    if (kind === 'boss') {
      for (const p of this.state.props) {
        if (p.kind === 'floor_hatch') {
          p.unlocked = true;
          p.openTicks = 0; p.liftTicks = 0;
        }
      }
    }
    this.setNotice(`DEBUG: Sprung zu ${kind.toUpperCase()}`, 100);
  }

  debugDamageCaptain(amount = 35): void {
    const c = this.state.captain;
    c.hp = Math.max(10, c.hp - amount);
    c.hitFlashTicks = 6;
    this.spawnDamageNumber(c.x, c.y - 26, amount, false, false);
    this.triggerShake(3.2);
    this.bus.sound('sfx:player_hit');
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
    this.state.floor = generateSectorFloor(1, 1, this.runSeed);
    this.state.debug.sceneName = 'SEKTOR 1 · EBENE 1';
    this.state.activeModal = 'none';
    this.state.activeChestId = null;
    this.enterRoom(this.state.floor.currentRoomId, null, true);
    this.setNotice('Sektor 1 · Ebene 1 zurückgesetzt', 120);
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
    // Pause live combat simulation cleanly while any UI modal is open
    if (this.state.activeModal !== 'none') {
      return;
    }

    this.state.tick += 1;

    if (this.state.roomBannerTicks > 0) {
      this.state.roomBannerTicks -= 1;
    }

    if (this.state.floor.transitionTicks > 0) {
      this.state.floor.transitionTicks -= 1;
      if (this.state.floor.transitionTicks === 0) {
        this.state.floor.transitionDir = null;
      }
    }

    if (this.state.floor.doorAnimTicks > 0) {
      this.state.floor.doorAnimTicks -= 1;
      if (this.state.floor.doorAnimTicks === 0) {
        if (this.state.floor.doorAnimMode === 'closing') {
          // heavy bulkhead thud when the leaf seats
          this.triggerShake(1.2);
          this.bus.sound('sfx:door_unlock');
        }
        this.state.floor.doorAnimMode = 'none';
      }
    }

    const currNode = this.getCurrentNode();
    if (currNode.secretShimmerTicks > 0) {
      currNode.secretShimmerTicks -= 1;
    }
    if (this.roomEntryGraceTicks > 0) {
      this.roomEntryGraceTicks -= 1;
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
        this.state.noticeText = `${this.state.floor.roomTitle} · Signal stabil`;
      }
    }

    if (this.state.hitStopTicks > 0) {
      this.state.hitStopTicks -= 1;
      return;
    }

    // Pause briefly during the first half of an airlock room transition wipe
    if (this.state.floor.transitionTicks > 8) {
      return;
    }

    this.updateHatchSequence();

    // 2.1.4-G: door / hatch exit and arrival walk-in (input locked, enemies paused)
    if (this.state.floor.exitSequence) {
      this.state.interactPrompt = null;   // 2.2.1: kein stehengebliebener [E]-Prompt während Luke/Tür/Ankunft
      this.updateExitSequence();
      this.updateVfx();
      return;
    }

    // Active scripted Cryo-Med Pod enter -> heal -> exit animation sequence!
    if (this.state.floor.cryoSequence) {
      this.updateCryoSequence();
      this.updateVfx();
      return;
    }

    // Active scripted Winch-Cable extraction ascent out of Secret Sub-Deck!
    if (this.state.floor.grappleSequence) {
      this.updateGrappleSequence();
      this.updateVfx();
      return;
    }

    this.updateCaptain(input);
    if (this.roomEntryGraceTicks === 0) {
      this.updateEnemies();
    }
    this.updateProjectiles();
    this.updateCrates(input);
    this.updateLoots();
    this.updateVfx();

    // Check room combat clear -> doors unlock ONLY when all enemies are defeated AND all room chests are opened!
    const liveEnemies = this.state.enemies.some((e) => e.phase !== 'dead');
    const unopenedCrates = this.state.crates.some((cr) => !cr.opened);
    currNode.hasLiveEnemies = liveEnemies;
    currNode.hasLootCrates = this.state.crates.some((cr) => cr.slots.some((s) => s !== null));
    if (this.state.floor.doorsLocked && !liveEnemies) {
      if (unopenedCrates) {
        if (!this.state.floor.enemiesClearedNotified) {
          this.state.floor.enemiesClearedNotified = true;
          this.setNotice('Drohnen besiegt · Frachttruhe(n) mit [E] öffnen, um Schleusen zu entriegeln!', 160);
        }
      } else {
        this.state.floor.doorsLocked = false;
        this.state.floor.doorAnimMode = 'opening';
        this.state.floor.doorAnimTicks = DOOR_OPEN_TICKS;
        currNode.cleared = true;
        this.bus.sound('sfx:door_unlock');
        if (currNode.kind === 'boss') {
          for (const p of this.state.props) {
            if (p.kind === 'floor_hatch') {
              p.unlocked = true;
              p.openTicks = 0; p.liftTicks = 0;
            }
          }
          const nextLabel = this.state.floor.floor < 3 ? `Luke zu Ebene ${this.state.floor.floor + 1}` : 'Rückkehr-Luke';
          this.setNotice(`WÄCHTER BESIEGT · ${nextLabel} geöffnet!`, 160);
        } else {
          this.setNotice('Schleusen entriegelt', 110);
        }
      }
    }
  }

  private triggerShieldBreak(c: CaptainState): void {
    c.shieldHeld = false;
    c.parryWindowTicks = 0;
    c.shieldActiveTicks = 0;
    c.shieldBrokenTicks = SHIELD_BROKEN_LOCKOUT_TICKS;
    c.en = 0;
    const followOffset =
      c.facing === 'right'
        ? { x: 17, y: -15 }
        : c.facing === 'left'
          ? { x: -17, y: -15 }
          : c.facing === 'down'
            ? { x: 0, y: 1 }
            : { x: 0, y: -35 };
    this.spawnVfx(
      `vfx_shield_break_${c.facing}`,
      c.x + followOffset.x,
      c.y + followOffset.y,
      0.24,
      0xb8f5ff,
      followOffset,
    );
    this.spawnImpactRing(c.x, c.y - 14, 18, 0x6be3eb, false);
    this.triggerShake(2.6);
    this.bus.sound('sfx:shield_break');
    this.setNotice('SCHILD ERSCHÖPFT (2,0 s Aufladung)', 110);
  }

  private findContainingPit(x: number, y: number, margin = PIT_EDGE_GRACE_PX): Rect | null {
    for (const pit of this.state.room.pits) {
      if (
        x > pit.x + margin &&
        x < pit.x + pit.w - margin &&
        y > pit.y + margin &&
        y < pit.y + pit.h - margin
      ) {
        return pit;
      }
    }
    return null;
  }

  private isSafeFromPits(x: number, y: number): boolean {
    const safeMargin = 9;
    for (const pit of this.state.room.pits) {
      if (
        x > pit.x - safeMargin &&
        x < pit.x + pit.w + safeMargin &&
        y > pit.y - safeMargin &&
        y < pit.y + pit.h + safeMargin
      ) {
        return false;
      }
    }
    return true;
  }

  /** 2.2.1: Ende des Sturzes in die Geheimschlucht -> Unterdeck betreten, dort von oben aufschlagen und aufstehen
   *  (gleiche Phasen 'sink' -> 'getup' wie die Lift-Ankunft, ohne Schwarzbild). Kein Schaden: gewollter Weg. */
  private landInSecretSubDeck(subDeckId: string): void {
    this.pendingSecretDrop = null;
    const node = this.getCurrentNode();
    node.secretDiscovered = true;
    node.secretShimmerTicks = 0;
    const floor = this.state.floor;
    const subNode = floor.rooms[subDeckId];
    if (subNode) subNode.revealed = true;
    this.setNotice('GEHEIMES UNTERDECK ENTDECKT!', 150);
    this.enterRoom(subDeckId, 'down');
    const cap = this.state.captain;
    this.lockCaptainForSequence('down');
    cap.action = 'idle';
    cap.lastSafeX = cap.x; cap.lastSafeY = cap.y;
    floor.exitSequence = {
      kind: 'lift_arrive', dir: null, targetRoomId: subDeckId, phase: 'sink', ticks: SECRET_DROP_TICKS, totalTicks: SECRET_DROP_TICKS,
      startX: cap.x, startY: cap.y, goalX: cap.x, goalY: cap.y, lockAfter: false,
    };
    this.roomEntryGraceTicks = SECRET_DROP_TICKS + LIFT_GETUP_TICKS + 24;
  }

  private startPitFall(c: CaptainState, pit: Rect): void {
    const node = this.getCurrentNode();
    const pitIdx = this.state.room.pits.indexOf(pit);
    // 2.2.1: Geheimschlucht = sichtbarer Sturz wie beim normalen Abgrund, danach Absturz + Aufstehen im Unterdeck
    this.pendingSecretDrop =
      node.secretPitIndex !== null && pitIdx === node.secretPitIndex && node.secretSubDeckId ? node.secretSubDeckId : null;
    c.action = 'fall';
    c.fallTicks = PIT_FALL_TICKS;
    c.fallTotalTicks = PIT_FALL_TICKS;
    c.fallPitCenterY = pit.y + pit.h * 0.5;
    c.dashTicks = 0;
    c.attackTicks = 0;
    c.attackSubPhase = 'none';
    c.activeAttackHitbox = null;
    c.shieldHeld = false;
    c.parryWindowTicks = 0;
    c.stimTicks = 0;
    c.vx = 0;
    c.vy = 0;
    c.knockVx = 0;
    c.knockVy = 0;
    // Gently pull X slightly inside pit opening so the fall looks centered inside the shaft
    c.x = clamp(c.x, pit.x + 12, pit.x + pit.w - 12);
    this.spawnVfx('foot_dust_overlay', c.x, c.y, 0.24);
    this.bus.sound('sfx:pit_fall');
  }

  private updateCaptain(input: InputSnapshot): void {
    const c = this.state.captain;
    const armor = getArmorProfile(c.armorId);

    if (c.dashCooldownTicks > 0) c.dashCooldownTicks -= 1;
    if (c.iFrameTicks > 0) c.iFrameTicks -= 1;
    if (c.hitFlashTicks > 0) c.hitFlashTicks -= 1;
    if (c.parryFlashTicks > 0) c.parryFlashTicks -= 1;
    if (c.footDustCooldownTicks > 0) c.footDustCooldownTicks -= 1;
    if (c.shieldBrokenTicks > 0) {
      c.shieldBrokenTicks -= 1;
      c.en = Math.min(c.maxEn, c.en + CAPTAIN_EN_BROKEN_REGEN * FIXED_STEP_SECONDS);
    }

    // 0) Active Pit Fall sequence: visible drop into abyss -> 15 HP damage -> respawn at lastSafeX/Y!
    if (c.fallTicks > 0) {
      c.fallTicks -= 1;
      c.action = 'fall';
      c.iFrameTicks = Math.max(c.iFrameTicks, 2);
      if (c.fallTicks === 0 && this.pendingSecretDrop) {
        this.landInSecretSubDeck(this.pendingSecretDrop);
        return;
      }
      if (c.fallTicks === 0) {
        c.hp = Math.max(0, c.hp - PIT_FALL_DAMAGE);
        c.x = c.lastSafeX;
        c.y = c.lastSafeY;
        c.iFrameTicks = 36;
        c.hitFlashTicks = 8;
        c.action = 'idle';
        this.spawnImpactRing(c.x, c.y - 12, 16, 0xf44f3a, false);
        this.spawnDamageNumber(c.x, c.y - 24, PIT_FALL_DAMAGE, false, false);
        this.triggerShake(3.2);
        this.bus.sound('sfx:player_hit');
        if (c.hp <= 0) {
          c.hp = c.maxHp;
          c.en = c.maxEn;
          c.x = 104;
          c.y = 196;
          c.lastSafeX = 104;
          c.lastSafeY = 196;
          this.setNotice('Notfall-Wiederherstellung nach Absturz', 140);
        }
      }
      return;
    }

    // Update safe respawn anchor whenever standing clearly on solid floor away from pit rims
    if (c.dashTicks === 0 && this.isSafeFromPits(c.x, c.y - 4)) {
      c.lastSafeX = c.x;
      c.lastSafeY = c.y;
    }

    if (input.swapWeaponPressed) {
      this.swapWeapon();
    }

    const weapon = getWeaponProfile(c.weaponId);
    const bufferTicks = msToTicks(weapon.bufferMs);

    if (c.comboResetTicks > 0) {
      c.comboResetTicks -= 1;
      if (c.comboResetTicks === 0 && c.attackTicks === 0) c.comboStep = 0;
    }

    if (input.attackPressed) {
      c.attackBufferTicks = bufferTicks;
    } else if (c.attackBufferTicks > 0) {
      c.attackBufferTicks -= 1;
    }

    // 0b) Active Bio-Stim Animation ([R]) with rising emerald '+' particles & happy ^ ^ eyes!
    if (c.stimTicks > 0) {
      c.stimTicks -= 1;
      c.action = 'stim';
      c.vx = 0;
      c.vy = 0;
      if (c.stimTicks === 0) {
        c.action = 'idle';
      }
      return;
    }

    if (input.stimPressed && c.dashTicks === 0 && c.attackTicks === 0) {
      if (c.stims > 0 && c.hp < c.maxHp) {
        c.stims -= 1;
        const healAmt = Math.min(45, c.maxHp - c.hp);
        c.hp = Math.min(c.maxHp, c.hp + 45);
        c.stimTicks = STIM_ANIM_TICKS;
        c.stimTotalTicks = STIM_ANIM_TICKS;
        c.action = 'stim';
        c.shieldHeld = false;
        this.spawnHealBurst(c.x, c.y - 14, healAmt);
        this.bus.sound('sfx:stim');
        this.setNotice(`STIM injiziert (+${healAmt} HP · ${c.stims}/${c.maxStims})`, 110);
        return;
      } else if (c.stims > 0 && c.hp >= c.maxHp) {
        this.setNotice('HP bereits voll (F9: -35 HP zum Testen)', 90);
      }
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

    // 1) Active Somersault Dodge-Roll (SPACE) — smooth ease-out roll arc, crosses narrow gaps, falls if landing in pit!
    if (c.dashTicks > 0) {
      c.dashTicks -= 1;
      c.action = 'dash';
      c.attackSubPhase = 'none';
      const progress = 1 - c.dashTicks / Math.max(1, c.dashTotalTicks);
      const rollSpeed = CAPTAIN_ROLL_PEAK_SPEED + (CAPTAIN_ROLL_END_SPEED - CAPTAIN_ROLL_PEAK_SPEED) * progress;
      c.vx = c.dashDirX * rollSpeed;
      c.vy = c.dashDirY * rollSpeed;
      this.moveCaptainWithCollision(c.vx * FIXED_STEP_SECONDS, c.vy * FIXED_STEP_SECONDS);
      if (c.dashTicks === 0) {
        // Check if roll ended over a pit chasm -> REAL FALL instead of silent teleport!
        const pit = this.findContainingPit(c.x, c.y - 4);
        if (pit) {
          this.startPitFall(c, pit);
        } else {
          this.spawnVfx('foot_dust_overlay', c.x, c.y, 0.24);
        }
      }
      return;
    }

    if (input.dashPressed && c.dashCooldownTicks === 0) {
      updateFacingFromInput();
      const dir = this.facingToVec(c.facing);
      c.dashDirX = mag > 0.001 ? mx : dir.x;
      c.dashDirY = mag > 0.001 ? my : dir.y;
      c.dashTicks = CAPTAIN_ROLL_TICKS;
      c.dashTotalTicks = CAPTAIN_ROLL_TICKS;
      c.iFrameTicks = CAPTAIN_ROLL_TICKS - 3; // crisp roll invulnerability
      c.dashCooldownTicks = armor.dashCooldownTicks;
      c.attackTicks = 0;
      c.attackSubPhase = 'none';
      c.activeAttackHitbox = null;
      c.shieldHeld = false;
      c.parryWindowTicks = 0;
      c.action = 'dash';
      this.spawnVfx('dash_dust_overlay', c.x - c.dashDirX * 6, c.y, 0.28);
      this.bus.sound('sfx:dash');
      return;
    }

    // 2) Active Weapon-Specific Attack (Windup -> Active Sweep -> Recovery, synced via attackId!)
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
        if (!c.attackSlashSpawned) {
          c.attackSlashSpawned = true;
          const dir = this.facingToVec(c.facing);
          // Offset slash arc cleanly FORWARD past the blade hilt (aligned along outer blade tip!)
          const isHeavy = weapon.weaponClass === 'heavy_greatsword';
          const offsetX = isHeavy ? 32 : 21;
          const offsetY = isHeavy ? 26 : 18;
          const isFinisher = c.comboStep === weapon.comboSteps;
          const tint = parseHexTint(isFinisher ? weapon.animSet.finisherTint : weapon.animSet.slashTint);
          const slashDur = isHeavy ? 5 / 18 : 4 / 22;
          this.spawnVfx(
            `${weapon.animSet.slashPrefix}_${c.facing}`,
            c.x + dir.x * offsetX,
            c.y + dir.y * offsetY,
            slashDur,
            tint,
          );
          this.spawnVfx('foot_dust_overlay', c.x - dir.x * 5, c.y, 0.2);
          this.bus.sound(isFinisher ? weapon.sfx.finisher : weapon.sfx.swing);
          if (isHeavy) {
            this.triggerShake(2.2);
          }
        }

        const activeLen = Math.max(1, c.attackActiveEndTicks - c.attackWindupTicks);
        const totalLunge = weapon.lungePx[stepIdx] ?? 5;
        const dir = this.facingToVec(c.facing);
        this.moveCaptainWithCollision(dir.x * (totalLunge / activeLen), dir.y * (totalLunge / activeLen));

        c.activeAttackHitbox = computeWeaponHitbox(c.x, c.y, c.facing, weapon);
        if (!c.attackHitApplied) {
          this.applyCaptainAttackHits(c, c.activeAttackHitbox);
        }

        // Check if lunge stepped into a pit
        const pit = this.findContainingPit(c.x, c.y - 4);
        if (pit) {
          this.startPitFall(c, pit);
          return;
        }
      } else {
        c.attackSubPhase = 'recovery';
        c.activeAttackHitbox = null;
      }

      // Chain next combo hit cleanly at end of recovery (never fire VFX while blade is frozen!)
      if (c.attackSubPhase === 'recovery' && c.attackTicks <= 3 && c.attackBufferTicks > 0 && c.comboStep < weapon.comboSteps) {
        updateFacingFromInput();
        this.startCaptainAttack(c, (c.comboStep + 1) as 1 | 2 | 3);
      } else if (c.attackTicks === 0) {
        c.attackSubPhase = 'none';
        c.activeAttackHitbox = null;
        c.comboResetTicks = 28;
      }
      return;
    }

    // 3) Energy Shield & Perfect Parry with TRUE Guard-Break Lockout (ZERO 0-EN jitter!)
    if (weapon.canShield && c.shieldBrokenTicks === 0 && input.shieldHeld && c.en > 0) {
      updateFacingFromInput();
      if (!c.shieldHeld && input.shieldJustPressed) {
        c.en = Math.max(0, c.en - CAPTAIN_SHIELD_EN_START);
        if (c.en <= 0) {
          this.triggerShieldBreak(c);
          return;
        }
        c.parryWindowTicks = PARRY_WINDOW_TICKS;
        c.shieldActiveTicks = 0;
        this.bus.sound('sfx:shield_up');
      }
      c.shieldHeld = true;
      c.shieldActiveTicks += 1;
      if (c.parryWindowTicks > 0) c.parryWindowTicks -= 1;
      c.en = Math.max(0, c.en - CAPTAIN_SHIELD_EN_DRAIN * FIXED_STEP_SECONDS);
      if (c.en <= 0) {
        this.triggerShieldBreak(c);
        return;
      }
      c.action = 'shield';
      c.attackSubPhase = 'none';
      c.moveHoldTicks = 0;
      const shieldSpeed = CAPTAIN_STEP_SPEED * 0.48;
      c.vx = mx * shieldSpeed + c.knockVx;
      c.vy = my * shieldSpeed + c.knockVy;
      this.moveCaptainWithCollision(c.vx * FIXED_STEP_SECONDS, c.vy * FIXED_STEP_SECONDS);
      c.knockVx *= 0.72;
      c.knockVy *= 0.72;
      const pit = this.findContainingPit(c.x, c.y - 4);
      if (pit) this.startPitFall(c, pit);
      return;
    } else {
      c.shieldHeld = false;
      c.parryWindowTicks = 0;
      if (c.shieldBrokenTicks === 0) {
        c.en = Math.min(c.maxEn, c.en + CAPTAIN_EN_REGEN * FIXED_STEP_SECONDS);
      }
    }

    // 4) Trigger new buffered Attack
    if (c.attackBufferTicks > 0) {
      updateFacingFromInput();
      c.moveHoldTicks = 0;
      const nextStep = (c.comboStep >= weapon.comboSteps ? 1 : c.comboStep + 1) as 1 | 2 | 3;
      this.startCaptainAttack(c, nextStep);
      return;
    }

    // 5) 2-Stage Responsive 8-Way Locomotion:
    //    Short taps / micro-steps (<= 9 ticks) -> crisp upright step walk (112 -> 136 px/s)
    //    Sustained movement (> 9 ticks) -> fast athletic forward-leaning sprint (166 px/s) matching stride length!
    const wasMoving = Math.hypot(c.prevMoveX, c.prevMoveY) > 0.001;
    const isMoving = mag > 0.001;
    let moveSpeed = CAPTAIN_STEP_SPEED;
    let isSprinting = false;

    if (isMoving) {
      const sharpReversal = wasMoving && (mx * c.prevMoveX + my * c.prevMoveY) < -0.35;
      if (sharpReversal) {
        c.moveHoldTicks = 2;
      } else {
        c.moveHoldTicks = Math.min(60, c.moveHoldTicks + 1);
      }

      if (c.moveHoldTicks <= CAPTAIN_RUN_RAMP_TICKS) {
        const ramp = c.moveHoldTicks / CAPTAIN_RUN_RAMP_TICKS;
        moveSpeed = CAPTAIN_STEP_SPEED + (136 - CAPTAIN_STEP_SPEED) * ramp;
      } else {
        isSprinting = true;
        moveSpeed = CAPTAIN_RUN_SPEED;
      }

      // 2.2-S4 Schritte: Takt = Animation (Laufen 6 Bilder @15 fps -> Schritt alle 0,2 s = 12 Ticks;
      // Gehen 8 Bilder @12 fps -> alle 0,33 s = 20 Ticks, hoch/runter 6 Bilder -> 15 Ticks). Erster Schritt kurz nach dem Losgehen.
      if (!wasMoving) c.stepSoundTicks = 5;
      c.stepSoundTicks = (c.stepSoundTicks ?? 0) - 1;
      if (c.stepSoundTicks <= 0) {
        this.bus.sound('sfx:step');
        const vertical = Math.abs(my) > Math.abs(mx);
        c.stepSoundTicks = isSprinting ? 12 : vertical ? 15 : 20;
      }

      if (c.footDustCooldownTicks === 0) {
        const sprintKickoff = c.moveHoldTicks === CAPTAIN_RUN_RAMP_TICKS + 1;
        const sharpTurn = wasMoving && (mx * c.prevMoveX + my * c.prevMoveY) < 0.25;
        if (sprintKickoff || sharpTurn || (isSprinting && c.moveHoldTicks % 18 === 0)) {
          this.spawnVfx('foot_dust_overlay', c.x - mx * 6, c.y, 0.22);
          c.footDustCooldownTicks = 10;
        }
      }
    } else {
      c.moveHoldTicks = 0;
    }
    c.prevMoveX = mx;
    c.prevMoveY = my;

    updateFacingFromInput();
    if (Math.hypot(c.knockVx, c.knockVy) < 8) {
      c.knockVx = 0;
      c.knockVy = 0;
    }
    c.vx = mx * moveSpeed + c.knockVx;
    c.vy = my * moveSpeed + c.knockVy;
    c.knockVx *= 0.72;
    c.knockVy *= 0.72;

    if (isMoving || c.knockVx !== 0 || c.knockVy !== 0) {
      this.moveCaptainWithCollision(c.vx * FIXED_STEP_SECONDS, c.vy * FIXED_STEP_SECONDS);
    }

    const pit = this.findContainingPit(c.x, c.y - 4);
    if (pit) {
      this.startPitFall(c, pit);
      return;
    }

    if (this.checkDoorTransition(c, mx, my)) {
      return;
    }

    c.action = isMoving ? (isSprinting ? 'run' : 'walk') : 'idle';
    c.attackSubPhase = 'none';
  }

  private checkDoorTransition(c: CaptainState, mx: number, my: number): boolean {
    if (this.state.floor.doorsLocked || this.state.floor.transitionTicks > 0 || c.fallTicks > 0) {
      return false;
    }
    // 2.1.3: bulkhead leaf must be >= 70 % raised before the doorway is passable (matches the slide animation)
    if (this.state.floor.doorAnimMode === 'opening' && this.state.floor.doorAnimTicks > 5) {
      return false;
    }
    const node = this.getCurrentNode();
    const b = this.state.room.walkBounds;
    if (node.doors.north && my < -0.15 && c.x >= 286 && c.x <= 354 && c.y <= b.y + CAPTAIN_FOOT_BOX.h + 4) {
      this.beginDoorExit('north', node.doors.north!);
      return true;
    }
    if (node.doors.south && my > 0.15 && c.x >= 286 && c.x <= 354 && c.y >= b.y + b.h - 4) {
      this.beginDoorExit('south', node.doors.south!);
      return true;
    }
    if (node.doors.west && mx < -0.15 && c.y >= 166 && c.y <= 228 && c.x <= b.x + CAPTAIN_FOOT_BOX.w * 0.5 + 4) {
      this.beginDoorExit('west', node.doors.west!);
      return true;
    }
    if (node.doors.east && mx > 0.15 && c.y >= 166 && c.y <= 228 && c.x >= b.x + b.w - CAPTAIN_FOOT_BOX.w * 0.5 - 4) {
      this.beginDoorExit('east', node.doors.east!);
      return true;
    }
    return false;
  }

  private startCaptainAttack(c: CaptainState, step: 1 | 2 | 3): void {
    const weapon = getWeaponProfile(c.weaponId);
    const idx = Math.min(weapon.comboSteps - 1, Math.max(0, step - 1));
    const windup = msToTicks(weapon.windupMs[idx] ?? 70);
    const active = msToTicks(weapon.activeMs[idx] ?? 85);
    const recovery = msToTicks(weapon.recoveryMs[idx] ?? 110);
    const total = windup + active + recovery;

    c.attackId += 1; // Guarantees sprite animation resets to Frame 0 on EVERY swing!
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
    let damaged = false;

    for (const enemy of this.state.enemies) {
      if (enemy.phase === 'dead' || enemy.invulnerable) continue;
      if (rectsOverlap(hitbox, getEnemyHurtboxRect(enemy))) {
        landed = true;
        if (this.tryBlockHit(enemy, c.x, c.y - 12)) continue;
        damaged = true;
        this.damageEnemy(enemy, dmg, c.x, c.y, kb, isFinisher || isHeavy);
      }
    }

    // Smashable derelict scrap piles & coolant drums break cleanly into pixel smoke puffs!
    for (const deb of this.state.debris) {
      if (deb.broken || !deb.destructible) continue;
      const debRect: Rect = { x: deb.x - deb.w * 0.5, y: deb.y - deb.h, w: deb.w, h: deb.h };
      if (rectsOverlap(hitbox, debRect)) {
        deb.broken = true;
        this.navTargetCell = -1;
        this.spawnSmokeBurst(deb.x, deb.y - 6, 4);
        this.triggerShake(1.6);
        this.bus.sound('sfx:crate_break');
      }
    }

    // Moonlighter chests are OPENABLE via [E], NOT destructible by sword hits!
    if (landed) {
      c.attackHitApplied = true;
      this.triggerHitStop(weapon.hitStopFrames);
      this.triggerShake(isFinisher ? weapon.finisherShakeIntensity : weapon.shakeIntensity);
      // 2.2-S3: Treffer-Ton nur bei echtem Schaden. Nur abgeprallt -> allein `sfx:hit_blocked` (vorher klangen
      // Abprallen und Treffer gleichzeitig = widersprüchlich).
      if (damaged) this.bus.sound(weapon.sfx.hit);
    }
  }

  /** Abgewehrter Treffer (Lade-Mech-Schild, Spinnen-Panzer): 0 Schaden, graue/blaue Funken, Rückstoß für den Captain, `sfx:hit_blocked` (Leitlinie §5). */
  private tryBlockHit(enemy: EnemyState, fromX: number, fromY: number): boolean {
    const def = getEnemyDef(enemy.typeId);
    if (!isHitBlocked(enemy, def, fromX, fromY)) return false;
    const c = this.state.captain;
    enemy.blockFlashTicks = 8;
    const shield = def.defenseMode === 'front_shield';
    this.spawnImpactRing(shield ? enemy.x + enemy.aimX * 12 : enemy.x, enemy.y - (shield ? 14 : 12) + (shield ? enemy.aimY * 8 : 0), 12, 0xb8c8e0, false);
    const dx = c.x - enemy.x;
    const dy = c.y - enemy.y;
    const d = Math.hypot(dx, dy) || 1;
    c.knockVx = (dx / d) * 150;
    c.knockVy = (dy / d) * 150;
    this.triggerShake(1.4);
    this.bus.sound('sfx:hit_blocked');
    return true;
  }

  private damageEnemy(
    enemy: EnemyState,
    dmg: number,
    fromX: number,
    fromY: number,
    knockback: number,
    isCrit = false,
  ): void {
    const def = getEnemyDef(enemy.typeId);
    enemy.hp = Math.max(0, enemy.hp - dmg);
    enemy.hpTrailDelayTicks = 10;
    enemy.hitFlashTicks = 7;
    if (enemy.hp > 0) this.bus.sound(enemySfx(def, 'hurt', '')); // 2.2-S: Material-Ton des Gegners zusätzlich zum Waffen-Treffer
    const dx = enemy.x - fromX;
    const dy = enemy.y - fromY;
    const dist = Math.hypot(dx, dy) || 1;
    const kbScale = knockback * (1 - def.knockbackResist);
    enemy.knockVx = (dx / dist) * kbScale;
    enemy.knockVy = (dy / dist) * kbScale;

    this.spawnImpactRing(enemy.x, enemy.y - 10, isCrit ? 22 : 16, 0xfffaf0, true);
    this.spawnDamageNumber(enemy.x, enemy.y - 18, dmg, isCrit, false);

    if (enemy.hp <= 0) {
      enemy.phase = 'dead';
      enemy.invulnerable = false;
      enemy.deathAnimTicks = 5;
      enemy.activeAttackHitbox = null;
      this.spawnSmokeBurst(enemy.x, enemy.y - 9, 5);
      this.spawnImpactRing(enemy.x, enemy.y - 10, 26, 0xfffaf0, false);
      this.triggerShake(5.0);
      this.bus.sound(enemySfx(def, 'death', 'sfx:enemy_death'));
      this.bus.emit({ type: 'enemy_death', enemyId: enemy.id, x: enemy.x, y: enemy.y });
      const dropId = def.dropTable[0] ?? 'bio_spore_vial';
      this.spawnRelicDrop(dropId, enemy.x, enemy.y);
      this.setNotice(`${def.name} besiegt · Relikt geborgen`, 140);
    }
  }

  private openChest(chest: CrateState): void {
    if (!chest.opened) {
      chest.opened = true;
      chest.openingTicks = CHEST_OPEN_TICKS;
      this.spawnImpactRing(chest.x, chest.y - 12, 20, 0xffe8a3, false);
      this.bus.sound('sfx:chest_open');
    } else {
      this.bus.sound('sfx:ui_toggle');
    }
    this.state.activeModal = 'chest';
    this.state.activeChestId = chest.id;
  }

  private spawnRelicDrop(itemId: string, x: number, y: number, fixedAngle?: number): void {
    const item = itemsData.items[itemId as keyof typeof itemsData.items] ?? itemsData.items.corvette_cell;
    const angle = fixedAngle ?? this.nextRand() * Math.PI * 2;
    const speed = 42 + this.nextRand() * 24;
    this.state.loots.push({
      id: this.nextId++,
      itemId: item.id,
      name: item.name,
      iconState: item.iconState,
      x,
      y,
      z: 8,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      vz: 105,
      ageTicks: 0,
      magnetized: false,
      collected: false,
    });
  }

  private updateEnemies(): void {
    const cap = this.state.captain;
    // Recompute ultra-fast 40x22 BFS flow-field around pits & chests whenever Captain moves cells
    this.updateNavFlowField(cap.x, cap.y);

    for (const enemy of this.state.enemies) {
      if (enemy.hitFlashTicks > 0) enemy.hitFlashTicks -= 1;
      if (enemy.hpTrailDelayTicks > 0) {
        enemy.hpTrailDelayTicks -= 1;
      } else if (enemy.displayHp > enemy.hp) {
        enemy.displayHp = Math.max(enemy.hp, enemy.displayHp - 1.8);
      }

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
          enemy.stepTicks = 0;
          enemy.pauseTicks = 12;
        }
        continue;
      }

      if (enemy.blockFlashTicks > 0) enemy.blockFlashTicks -= 1;
      const archetypeUpdate = ARCHETYPE_UPDATERS[enemy.archetype];
      if (archetypeUpdate) {
        archetypeUpdate(enemy, getEnemyDef(enemy.typeId), this.aiHost());
      } else if (enemy.archetype === 'phase_stalker') {
        this.updatePhaseStalker(enemy, cap);
      } else {
        enemy.moving = enemy.phase === 'stalk';
        this.updateCrawler(enemy, cap);
      }

      enemy.knockVx *= 0.78;
      enemy.knockVy *= 0.78;
    }

    this.state.enemies = this.state.enemies.filter((e) => !e.remove);
  }

  private updateCrawler(enemy: EnemyState, cap: CaptainState): void {
    const def = enemiesData.enemies.corvette_crawler;
    const dx = cap.x - enemy.x;
    const dy = cap.y - enemy.y;
    const dist = Math.hypot(dx, dy) || 1;
    enemy.telegraphFlash = false;
    enemy.activeAttackHitbox = null;
    enemy.invulnerable = false;

    if (enemy.phase === 'stalk') {
      const clearPath = this.hasClearGroundPath(enemy.x, enemy.y, cap.x, cap.y);
      // Smallest standard mob is MELEE-ONLY & NEVER attacks across a pit!
      if (dist <= def.meleeRange && clearPath && cap.fallTicks === 0) {
        enemy.facing = dx >= 0 ? 'right' : 'left';
        enemy.phase = 'plant_telegraph';
        enemy.attackMode = 'melee';
        enemy.phaseTicks = def.telegraphTicks;
        enemy.telegraphTotalTicks = def.telegraphTicks;
        enemy.lungeDirX = dx / dist;
        enemy.lungeDirY = dy / dist;
        enemy.attackHitApplied = false;
        this.bus.sound(enemySfx(def, 'telegraph', 'sfx:telegraph'));
      } else {
        let dirX = dx / dist;
        let dirY = dy / dist;
        if (!clearPath) {
          const flow = this.sampleNavFlowDir(enemy.x, enemy.y);
          dirX = flow.x;
          dirY = flow.y;
        }
        if (Math.abs(dirX) > 0.08) {
          enemy.facing = dirX >= 0 ? 'right' : 'left';
        }
        const mvx = dirX * def.speed + enemy.knockVx;
        const mvy = dirY * def.speed + enemy.knockVy;
        this.moveEnemyWithCollision(enemy, mvx * FIXED_STEP_SECONDS, mvy * FIXED_STEP_SECONDS);
      }
    } else if (enemy.phase === 'plant_telegraph') {
      enemy.phaseTicks -= 1;
      enemy.facing = enemy.lungeDirX >= 0 ? 'right' : 'left';
      enemy.telegraphFlash = Math.floor(enemy.phaseTicks / 4) % 2 === 0;
      if (enemy.phaseTicks <= 0) {
        // Re-verify lunge won't immediately slam into a pit wall (if player rolled across a pit!)
        if (!this.hasClearGroundPath(enemy.x, enemy.y, enemy.x + enemy.lungeDirX * 26, enemy.y + enemy.lungeDirY * 26)) {
          enemy.phase = 'stalk';
          return;
        }
        enemy.phase = 'lunge';
        enemy.phaseTicks = def.attackTicks;
        this.spawnVfx('foot_dust_overlay', enemy.x - enemy.lungeDirX * 10, enemy.y, 0.22);
        this.bus.sound(enemySfx(def, 'attack', ''));
        enemy.vx = enemy.lungeDirX * 215;
        enemy.vy = enemy.lungeDirY * 215;
      }
    } else if (enemy.phase === 'lunge') {
      enemy.phaseTicks -= 1;
      const prevX = enemy.x;
      const prevY = enemy.y;
      this.moveEnemyWithCollision(enemy, enemy.vx * FIXED_STEP_SECONDS, enemy.vy * FIXED_STEP_SECONDS);
      // If blocked by pit edge mid-lunge, halt velocity cleanly instead of vibrating against chasm!
      if (Math.hypot(enemy.x - prevX, enemy.y - prevY) < 0.25) {
        enemy.vx = 0;
        enemy.vy = 0;
      } else {
        enemy.vx *= 0.88;
        enemy.vy *= 0.88;
      }
      enemy.activeAttackHitbox = {
        x: enemy.x + (enemy.facing === 'right' ? 2 : -22),
        y: enemy.y - 18,
        w: 20,
        h: 16,
      };
      if (!enemy.attackHitApplied && rectsOverlap(enemy.activeAttackHitbox, getCaptainHurtboxRect(cap))) {
        enemy.attackHitApplied = true;
        this.damageCaptain(def.meleeDamage, enemy.x, enemy.y, enemy);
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
        const spot = this.findSafeEmergenceSpot(cap.x, cap.y);
        enemy.targetX = spot.x;
        enemy.targetY = spot.y;
        enemy.x = spot.x;
        enemy.y = spot.y;
        enemy.facing = cap.x >= spot.x ? 'right' : 'left';
        enemy.phase = 'phase_telegraph';
        enemy.phaseTicks = def.telegraphTicks;
        enemy.telegraphTotalTicks = def.telegraphTicks;
        enemy.attackHitApplied = false;
        this.bus.sound('sfx:phase_ring');
      }
    } else if (enemy.phase === 'phase_telegraph') {
      enemy.invulnerable = true;
      enemy.phaseTicks -= 1;
      enemy.facing = cap.x >= enemy.x ? 'right' : 'left';
      if (enemy.phaseTicks <= 0) {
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
      enemy.activeAttackHitbox = { x: enemy.x - 30, y: enemy.y - 30, w: 60, h: 36 };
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
        this.boltImpact(p);
        continue;
      }

      const pRect: Rect = { x: p.x - p.radius, y: p.y - p.radius, w: p.radius * 2, h: p.radius * 2 };

      if (!p.fromPlayer) {
        if (cap.fallTicks === 0 && rectsOverlap(pRect, capHurt)) {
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
            this.triggerHitStop(weapon.parryHitStopFrames);
            this.triggerShake(4.6);
            this.bus.sound('sfx:parry_perfect');
            this.bus.emit({ type: 'parry_perfect', x: p.x, y: p.y });
            this.setNotice('PERFEKT-PARADE! Projektil reflektiert (+35 EN)', 110);
          } else if (cap.shieldHeld) {
            p.lifeTicks = 0;
            this.boltImpact(p);
            cap.en = Math.max(0, cap.en - 14);
            if (cap.en <= 0) {
              this.triggerShieldBreak(cap);
            } else {
              this.spawnImpactRing(p.x, p.y, 12, 0x8ee8cc, false);
              this.triggerShake(2.0);
              this.bus.sound('sfx:block');
            }
          } else if (cap.iFrameTicks === 0) {
            p.lifeTicks = 0;
            this.boltImpact(p);
            this.damageCaptain(p.damage, p.x, p.y);
          }
        }
      } else {
        for (const enemy of this.state.enemies) {
          if (enemy.phase === 'dead' || enemy.invulnerable) continue;
          if (rectsOverlap(pRect, getEnemyHurtboxRect(enemy))) {
            p.lifeTicks = 0;
            this.boltImpact(p);
            if (this.tryBlockHit(enemy, p.x - p.vx, p.y - p.vy)) break;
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
    if (c.iFrameTicks > 0 || c.fallTicks > 0) return;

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

    if (c.shieldHeld) {
      c.en = Math.max(0, c.en - 18);
      const dx = c.x - fromX;
      const dy = c.y - fromY;
      const d = Math.hypot(dx, dy) || 1;
      c.knockVx = (dx / d) * 75;
      c.knockVy = (dy / d) * 75;
      if (c.en <= 0) {
        this.triggerShieldBreak(c);
      } else {
        this.spawnImpactRing(c.x, c.y - 14, 13, 0x8ee8cc, false);
        this.triggerShake(2.2);
        this.bus.sound('sfx:block');
      }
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
    this.spawnDamageNumber(c.x, c.y - 26, dmg, false, false);
    this.triggerHitStop(3);
    this.triggerShake(4.8);
    this.bus.sound('sfx:player_hit');

    if (c.hp <= 0) {
      c.hp = c.maxHp;
      c.en = c.maxEn;
      const startRoom = Object.values(this.state.floor.rooms).find((r) => r.kind === 'start');
      if (startRoom) {
        this.enterRoom(startRoom.id, null);
      }
      this.setNotice('Notfall-Rückholung zum Einstiegsdeck', 140);
    }
  }

  private startCryoSequence(prop: RoomPropState): void {
    if (prop.used) return;
    const cap = this.state.captain;
    cap.vx = 0;
    cap.vy = 0;
    cap.knockVx = 0;
    cap.knockVy = 0;
    cap.shieldHeld = false;
    cap.attackTicks = 0;
    cap.dashTicks = 0;
    cap.hitFlashTicks = 0;
    cap.iFrameTicks = 130;
    cap.facing = 'up';
    cap.action = 'walk';
    this.state.floor.cryoSequence = {
      propId: prop.id,
      phase: 'enter',
      ticks: 24,
      totalTicks: 24,
      podX: prop.x,
      podY: prop.y,
      startX: cap.x,
      startY: cap.y,
    };
    this.bus.sound('sfx:door_enter');
    this.setNotice('Steige in Kryo-Med-Kapsel ein…', 100);
  }

  private updateHatchSequence(): void {
    for (const p of this.state.props) {
      if (p.kind !== 'floor_hatch' || !p.unlocked) continue;
      const t = p.openTicks ?? HATCH_OPEN_TICKS;
      if (this.state.floor.exitSequence?.kind === 'hatch') continue; // closing is driven by the exit sequence
      if (t >= HATCH_OPEN_TICKS) {
        // 2.1.5-E: after the leaves are open the lift platform rises into view; [E] unlocks when it is flush
        const lt = p.liftTicks ?? LIFT_UP_TICKS;
        if (lt < LIFT_UP_TICKS) {
          p.liftTicks = lt + 1;
          if (lt === 0) this.bus.sound('sfx:door_enter');
          if (lt === LIFT_UP_TICKS - 1) { this.triggerShake(0.9); this.bus.sound('sfx:door_unlock'); }
        }
        continue;
      }
      p.openTicks = t + 1;
      if (t === 0) this.bus.sound('sfx:door_unlock');
      if (t === 24) {
        // pneumatic pressure release at both pistons
        this.spawnVfx('foot_dust_overlay', p.x - 62, p.y + 18, 0.3);
        this.spawnVfx('foot_dust_overlay', p.x + 62, p.y + 18, 0.3);
      }
      if (t === 36) this.bus.sound('sfx:door_enter');
      if (t > 36 && t < 120 && t % 28 === 0) this.triggerShake(0.8);
      if (t === HATCH_OPEN_TICKS - 1) {
        this.triggerShake(1.4);
        this.bus.sound('sfx:door_unlock');
      }
    }
  }

  private updateCryoSequence(): void {
    const seq = this.state.floor.cryoSequence;
    if (!seq) return;
    const cap = this.state.captain;
    const prop = this.state.props.find((p) => p.id === seq.propId);

    seq.ticks -= 1;
    const progress = 1 - seq.ticks / Math.max(1, seq.totalTicks);

    if (seq.phase === 'enter') {
      cap.facing = 'up';
      cap.action = 'walk';
      cap.x = seq.startX + (seq.podX - seq.startX) * progress;
      cap.y = seq.startY + (seq.podY - 10 - seq.startY) * progress;
      if (seq.ticks <= 0) {
        seq.phase = 'heal';
        seq.ticks = CRYO_HEAL_TICKS;
        seq.totalTicks = CRYO_HEAL_TICKS;
        cap.x = seq.podX;
        cap.y = seq.podY - 10;
        cap.facing = 'down';
        cap.action = 'idle';
        this.bus.sound('sfx:heal_spring');
        this.spawnImpactRing(seq.podX, seq.podY - 22, 32, 0x8ef7e0, false);
      }
      return;
    }

    if (seq.phase === 'heal') {
      cap.x = seq.podX;
      cap.y = seq.podY - 10;
      cap.facing = 'down';
      cap.action = 'idle';
      // Progressive smooth HP & EN regeneration + floating mint motes during cryo scan!
      if (seq.ticks % CRYO_HEAL_STEP_TICKS === 0 && seq.ticks > 0) {
        const missingHp = Math.max(0, cap.maxHp - cap.hp);
        const stepHeal = missingHp > 0 ? Math.min(missingHp, Math.ceil(cap.maxHp * 0.24)) : 0;
        if (stepHeal > 0) {
          cap.hp = Math.min(cap.maxHp, cap.hp + stepHeal);
          this.spawnDamageNumber(seq.podX + (this.nextRand() * 18 - 9), seq.podY - 46, stepHeal, false, true);
        }
        cap.en = Math.min(cap.maxEn, cap.en + Math.ceil(cap.maxEn * 0.3));
        for (let i = 0; i < 2; i++) {
          this.state.healParticles.push({
            id: this.nextId++,
            x: seq.podX + (this.nextRand() * 34 - 17),
            y: seq.podY - 10 - this.nextRand() * 38,
            vy: -10 - this.nextRand() * 6,
            ageTicks: 0,
            maxTicks: 40,
          });
        }
      }
      if (seq.ticks <= 0) {
        cap.hp = cap.maxHp;
        cap.en = cap.maxEn;
        if (prop) prop.used = true; // Strictly ONE-TIME use!
        seq.phase = 'exit';
        seq.ticks = 24;
        seq.totalTicks = 24;
        seq.startX = seq.podX;
        seq.startY = seq.podY - 8;
        this.bus.sound('sfx:door_unlock');
        // Pneumatic cryo-vapor release puffs when canopy slides open
        this.spawnVfx('foot_dust_overlay', seq.podX - 16, seq.podY + 8, 0.3);
        this.spawnVfx('foot_dust_overlay', seq.podX + 16, seq.podY + 8, 0.3);
      }
      return;
    }

    // phase === 'exit': Captain steps cleanly out in front of spent Cryo-Med Bay!
    cap.facing = 'down';
    cap.action = 'walk';
    const exitY = seq.podY + 42;
    cap.x = seq.startX;
    cap.y = seq.startY + (exitY - seq.startY) * progress;
    if (seq.ticks <= 0) {
      cap.x = seq.podX;
      cap.y = exitY;
      cap.lastSafeX = cap.x;
      cap.lastSafeY = cap.y;
      cap.action = 'idle';
      cap.iFrameTicks = 24;
      this.state.floor.cryoSequence = null;
      this.setNotice('Kryo-Heilung abgeschlossen · Kammer erschöpft', 140);
    }
  }

  private startGrappleSequence(prop: RoomPropState, returnRoomId: string): void {
    const cap = this.state.captain;
    cap.vx = 0;
    cap.vy = 0;
    cap.knockVx = 0;
    cap.knockVy = 0;
    cap.shieldHeld = false;
    cap.attackTicks = 0;
    cap.dashTicks = 0;
    cap.facing = 'up';
    cap.action = 'idle';
    cap.x = prop.x;
    this.state.floor.grappleSequence = {
      ticks: 26,
      totalTicks: 26,
      startX: prop.x,
      startY: Math.max(prop.y + 8, cap.y),
      returnRoomId,
    };
    this.bus.sound('sfx:door_enter');
    this.setNotice('Winde zieht ein · Aufstieg zum Hauptdeck…', 90);
  }

  private updateGrappleSequence(): void {
    const seq = this.state.floor.grappleSequence;
    if (!seq) return;
    const cap = this.state.captain;
    seq.ticks -= 1;
    const t = 1 - seq.ticks / Math.max(1, seq.totalTicks);
    const eased = t * t;
    cap.x = seq.startX;
    cap.y = seq.startY + (18 - seq.startY) * eased;
    cap.facing = 'up';
    cap.action = 'idle';
    if (seq.ticks <= 0) {
      const node = this.getCurrentNode();
      const targetId = seq.returnRoomId;
      this.state.floor.grappleSequence = null;
      this.enterRoom(targetId, 'up', false, { x: node.returnX, y: node.returnY });
    }
  }

  private updateCrates(input: InputSnapshot): void {
    const cap = this.state.captain;
    const liveEnemies = this.state.enemies.some((e) => e.phase !== 'dead');
    let nearestChest: CrateState | null = null;
    let nearestProp: RoomPropState | null = null;
    let nearestDist = CHEST_INTERACT_RADIUS;

    for (const crate of this.state.crates) {
      if (crate.openingTicks > 0) crate.openingTicks -= 1;
      const dist = Math.hypot(cap.x - crate.x, cap.y - crate.y);
      if (dist <= nearestDist) {
        nearestDist = dist;
        nearestChest = crate;
      }
    }

    for (const prop of this.state.props) {
      const dist = Math.hypot(cap.x - prop.x, cap.y - prop.y);
      const interactRadius =
        prop.kind === 'floor_hatch'
          ? 104
          : prop.kind === 'heal_spring'
            ? 84
            : prop.kind === 'wreck_terminal'
              ? 68
              : 48;
      if (dist <= interactRadius && (!nearestProp || dist < nearestDist)) {
        if (prop.kind === 'floor_hatch' && (!prop.unlocked || (prop.openTicks ?? HATCH_OPEN_TICKS) < HATCH_OPEN_TICKS || (prop.liftTicks ?? LIFT_UP_TICKS) < LIFT_UP_TICKS)) continue;
        if (prop.kind === 'heal_spring' && prop.used) continue;
        nearestDist = dist;
        nearestProp = prop;
        nearestChest = null;
      }
    }

    if (nearestProp && cap.fallTicks === 0) {
      const label =
        nearestProp.kind === 'heal_spring'
          ? 'KRYO-KAMMER'
          : nearestProp.kind === 'wreck_terminal'
            ? 'ECHO-LOG'
            : nearestProp.kind === 'floor_hatch'
              ? this.state.floor.floor < 3
                ? `EBENE ${this.state.floor.floor + 1}`
                : 'ABSCHLIESSEN'
              : 'SEILWINDE';
      this.state.interactPrompt = {
        x: nearestProp.x,
        y:
          nearestProp.kind === 'heal_spring'
            ? nearestProp.y - 84
            : nearestProp.kind === 'floor_hatch'
              ? nearestProp.y - 54
              : nearestProp.kind === 'wreck_terminal'
                ? nearestProp.y - 54
                : nearestProp.y - 32,
        key: 'E',
        label,
      };
      if (input.interactPressed) {
        if (nearestProp.kind === 'heal_spring' && !nearestProp.used) {
          this.startCryoSequence(nearestProp);
        } else if (nearestProp.kind === 'wreck_terminal') {
          nearestProp.used = true;
          this.state.floor.echoLog = {
            title: nearestProp.echoTitle ?? 'ECHO-LOG · SEKTOR 1',
            body: nearestProp.echoText ?? 'Signal aufgezeichnet.',
          };
          this.state.activeModal = 'echo_log';
          this.bus.sound('sfx:chest_open');
        } else if (nearestProp.kind === 'floor_hatch' && nearestProp.unlocked) {
          this.beginHatchExit(nearestProp);
        } else if (nearestProp.kind === 'return_grapple') {
          const node = this.getCurrentNode();
          if (node.parentRoomId) {
            this.startGrappleSequence(nearestProp, node.parentRoomId);
          }
        }
        this.state.interactPrompt = null;
      }
      return;
    }

    // Chests stay strictly LOCKED while live enemies remain in the room!
    if (nearestChest && cap.fallTicks === 0) {
      if (liveEnemies) {
        this.state.interactPrompt = null;
        if (input.interactPressed) {
          this.bus.sound('sfx:hit_blocked');
          this.setNotice('Truhe verriegelt · Erst alle Drohnen besiegen!', 110);
        }
        return;
      }
      const remaining = nearestChest.slots.reduce((sum, s) => sum + (s ? s.count : 0), 0);
      this.state.interactPrompt = {
        x: nearestChest.x,
        y: nearestChest.y - 26,
        key: 'E',
        label: !nearestChest.opened ? 'ÖFFNEN' : remaining > 0 ? `TRUHE (${remaining})` : 'TRUHE',
      };
      if (input.interactPressed) {
        this.openChest(nearestChest);
        this.state.interactPrompt = null;
      }
    } else {
      this.state.interactPrompt = null;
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

      if (loot.ageTicks >= 16 && cap.fallTicks === 0) {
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
    this.insertEntryIntoArray(c.cargoSlots, { itemId, name, count: 1 });
    const totalCount = c.cargoSlots.reduce((sum, item) => sum + (item ? item.count : 0), 0);
    this.bus.sound('sfx:relic_pickup');
    this.bus.emit({ type: 'relic_pickup', itemId, name, count: totalCount });
    this.setNotice(`Relikt geborgen: ${name}`, 130);
  }

  /** 2.2-A3b: Einschlag des Plasma-Projektils (Kugel bläht auf, zerfällt als Ring). Overlay-VFX werden 15 px höher gezeichnet. */
  private boltImpact(p: { x: number; y: number; color: 'bio' | 'parried' }): void {
    this.spawnVfx(p.color === 'parried' ? 'vfx_rail_bolt_hit_parried' : 'vfx_rail_bolt_hit', p.x, p.y + 15, 0.14);
  }

  private spawnVfx(
    state: string,
    x: number,
    y: number,
    durationSeconds: number,
    tint?: number,
    followCaptainOffset?: { x: number; y: number },
  ): void {
    this.state.vfx.push({
      id: this.nextId++,
      entity: 'captain',
      state,
      x,
      y,
      ageSeconds: 0,
      durationSeconds,
      tint,
      followCaptainOffset,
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

  private spawnHealBurst(x: number, y: number, healAmt: number): void {
    this.spawnImpactRing(x, y, 22, 0x6be8c4, false);
    this.spawnDamageNumber(x, y - 16, healAmt, false, true);
    for (let i = 0; i < 8; i++) {
      this.state.healParticles.push({
        id: this.nextId++,
        x: x + (this.nextRand() - 0.5) * 22,
        y: y + (this.nextRand() - 0.5) * 14,
        vy: -(18 + this.nextRand() * 18),
        ageTicks: 0,
        maxTicks: 24 + Math.floor(this.nextRand() * 10),
      });
    }
  }

  private spawnDamageNumber(x: number, y: number, value: number, isCrit: boolean, isHeal = false): void {
    const jitterX = Math.round((this.nextRand() - 0.5) * 10);
    this.state.damageNumbers.push({
      id: this.nextId++,
      x: x + jitterX,
      y,
      vy: isCrit ? -44 : -34,
      value,
      isCrit,
      isHeal,
      ageTicks: 0,
      maxTicks: 36,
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

    for (const hp of this.state.healParticles) {
      hp.ageTicks += 1;
      hp.y += hp.vy * FIXED_STEP_SECONDS;
    }
    this.state.healParticles = this.state.healParticles.filter((hp) => hp.ageTicks < hp.maxTicks);
  }

  // ============================================================================
  // DETERMINISTIC 40x22 BFS FLOW-FIELD NAVIGATION (ZERO PIT-STUCK ENEMIES!)
  // ============================================================================
  private isNavCellWalkable(cx: number, cy: number): boolean {
    if (cx < 0 || cx >= NAV_COLS || cy < 0 || cy >= NAV_ROWS) return false;
    const b = this.state.room.walkBounds;
    const wx = cx * NAV_CELL + NAV_CELL * 0.5;
    const wy = cy * NAV_CELL + NAV_CELL * 0.5;
    if (wx < b.x + ENEMY_FOOT_HALF_W || wx > b.x + b.w - ENEMY_FOOT_HALF_W) return false;
    if (wy < b.y + ENEMY_FOOT_H || wy > b.y + b.h) return false;
    const rect: Rect = {
      x: wx - (ENEMY_FOOT_HALF_W + 2),
      y: wy - (ENEMY_FOOT_H + 2),
      w: (ENEMY_FOOT_HALF_W + 2) * 2,
      h: ENEMY_FOOT_H + 4,
    };
    return !this.collidesWithObstacles(rect, false);
  }

  private findNearestWalkableCell(wx: number, wy: number): number {
    const startCx = clamp(Math.floor(wx / NAV_CELL), 0, NAV_COLS - 1);
    const startCy = clamp(Math.floor(wy / NAV_CELL), 0, NAV_ROWS - 1);
    if (this.isNavCellWalkable(startCx, startCy)) {
      return startCy * NAV_COLS + startCx;
    }
    for (let r = 1; r <= 6; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
          const cx = startCx + dx;
          const cy = startCy + dy;
          if (this.isNavCellWalkable(cx, cy)) {
            return cy * NAV_COLS + cx;
          }
        }
      }
    }
    return -1;
  }

  private updateNavFlowField(targetX: number, targetY: number): void {
    const targetCell = this.findNearestWalkableCell(targetX, targetY);
    if (targetCell < 0 || targetCell === this.navTargetCell) return;
    this.navTargetCell = targetCell;
    this.navDist.fill(-1);

    let head = 0;
    let tail = 0;
    this.navDist[targetCell] = 0;
    this.navQueue[tail++] = targetCell;

    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];

    while (head < tail) {
      const idx = this.navQueue[head++]!;
      const cx = idx % NAV_COLS;
      const cy = (idx - cx) / NAV_COLS;
      const nextDist = this.navDist[idx]! + 1;

      for (const [ox, oy] of dirs) {
        const nx = cx + ox!;
        const ny = cy + oy!;
        if (!this.isNavCellWalkable(nx, ny)) continue;
        const nIdx = ny * NAV_COLS + nx;
        if (this.navDist[nIdx] === -1) {
          this.navDist[nIdx] = nextDist;
          this.navQueue[tail++] = nIdx;
        }
      }
    }
  }

  /** `skipEnd`: die letzten px vor dem Ziel nicht prüfen (KI-Sicht: steht der Spieler direkt vor Kiste/Schrott, ragte
   *  die Gegner-Fußbox am Zielpunkt ins Objekt -> Sicht galt fälschlich als verdeckt, Gegner blieb tatenlos stehen). */
  private hasClearGroundPath(x1: number, y1: number, x2: number, y2: number, skipEnd = 0): boolean {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.max(2, Math.ceil(dist / 6));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      if (skipEnd > 0 && dist * (1 - t) < skipEnd) break;
      const sx = x1 + (x2 - x1) * t;
      const sy = y1 + (y2 - y1) * t;
      const rect: Rect = {
        x: sx - ENEMY_FOOT_HALF_W,
        y: sy - ENEMY_FOOT_H,
        w: ENEMY_FOOT_HALF_W * 2,
        h: ENEMY_FOOT_H,
      };
      if (this.collidesWithObstacles(rect, false)) return false;
    }
    return true;
  }

  private sampleNavFlowDir(ex: number, ey: number): { x: number; y: number } {
    const startIdx = this.findNearestWalkableCell(ex, ey);
    if (startIdx < 0) return { x: 0, y: 0 };
    const cx = startIdx % NAV_COLS;
    const cy = (startIdx - cx) / NAV_COLS;
    let bestDist = this.navDist[startIdx]!;
    if (bestDist < 0) bestDist = 9999;
    let bestCx = cx;
    let bestCy = cy;

    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        if (ox === 0 && oy === 0) continue;
        const nx = cx + ox;
        const ny = cy + oy;
        if (nx < 0 || nx >= NAV_COLS || ny < 0 || ny >= NAV_ROWS) continue;
        // Prevent diagonal corner clipping into pit corner
        if (ox !== 0 && oy !== 0) {
          if (!this.isNavCellWalkable(cx + ox, cy) || !this.isNavCellWalkable(cx, cy + oy)) {
            continue;
          }
        }
        const d = this.navDist[ny * NAV_COLS + nx]!;
        if (d >= 0 && d < bestDist) {
          bestDist = d;
          bestCx = nx;
          bestCy = ny;
        }
      }
    }

    const goalX = bestCx * NAV_CELL + NAV_CELL * 0.5;
    const goalY = bestCy * NAV_CELL + NAV_CELL * 0.5;
    const vx = goalX - ex;
    const vy = goalY - ey;
    const mag = Math.hypot(vx, vy) || 1;
    return { x: vx / mag, y: vy / mag };
  }

  /** Captain moves freely over pit rims (triggers real pit fall on entry!), still collides with room walls & chests. */
  private moveCaptainWithCollision(dx: number, dy: number): void {
    const c = this.state.captain;
    const b = this.state.room.walkBounds;

    const nextX = clamp(c.x + dx, b.x + CAPTAIN_FOOT_BOX.w * 0.5, b.x + b.w - CAPTAIN_FOOT_BOX.w * 0.5);
    const testRectX: Rect = {
      x: nextX - CAPTAIN_FOOT_BOX.w * 0.5,
      y: c.y - CAPTAIN_FOOT_BOX.h,
      w: CAPTAIN_FOOT_BOX.w,
      h: CAPTAIN_FOOT_BOX.h,
    };
    if (!this.collidesWithObstacles(testRectX, true)) {
      c.x = nextX;
    }

    const nextY = clamp(c.y + dy, b.y + CAPTAIN_FOOT_BOX.h, b.y + b.h);
    const testRectY: Rect = {
      x: c.x - CAPTAIN_FOOT_BOX.w * 0.5,
      y: nextY - CAPTAIN_FOOT_BOX.h,
      w: CAPTAIN_FOOT_BOX.w,
      h: CAPTAIN_FOOT_BOX.h,
    };
    if (!this.collidesWithObstacles(testRectY, true)) {
      c.y = nextY;
    }
  }

  private moveEnemyWithCollision(enemy: EnemyState, dx: number, dy: number): void {
    const b = this.state.room.walkBounds;
    const halfW = ENEMY_FOOT_HALF_W;
    const h = ENEMY_FOOT_H;

    const nextX = clamp(enemy.x + dx, b.x + halfW, b.x + b.w - halfW);
    const rectX: Rect = { x: nextX - halfW, y: enemy.y - h, w: halfW * 2, h };
    if (!this.collidesWithObstacles(rectX, false, ENEMY_PROP_PAD)) {
      enemy.x = nextX;
    }

    const nextY = clamp(enemy.y + dy, b.y + h, b.y + b.h);
    const rectY: Rect = { x: enemy.x - halfW, y: nextY - h, w: halfW * 2, h };
    if (!this.collidesWithObstacles(rectY, false, ENEMY_PROP_PAD)) {
      enemy.y = nextY;
    }
  }

  /** `propPad`: Kisten/Schrott/Tonnen nach oben verlängern (Gegner: Sprite ragt über den Bodenstreifen hinaus). */
  private collidesWithObstacles(rect: Rect, ignorePits: boolean, propPad = 0): boolean {
    if (!ignorePits) {
      for (const pit of this.state.room.pits) {
        if (rectsOverlap(rect, pit)) return true;
      }
    }
    for (const bl of this.state.room.blockers) {
      if (rectsOverlap(rect, bl)) return true;
    }
    for (const crate of this.state.crates) {
      const cr = getCrateRect(crate);
      if (rectsOverlap(rect, propPad ? { x: cr.x, y: cr.y - propPad, w: cr.w, h: cr.h + propPad } : cr)) return true;
    }
    for (const prop of this.state.props) {
      if (prop.kind === 'wreck_terminal' || prop.kind === 'heal_spring') {
        const pRect: Rect = { x: prop.x - prop.w * 0.5, y: prop.y - prop.h, w: prop.w, h: prop.h };
        if (rectsOverlap(rect, pRect)) return true;
      }
    }
    for (const deb of this.state.debris) {
      if (deb.broken) continue;
      const dRect: Rect = { x: deb.x - deb.w * 0.5, y: deb.y - deb.h - propPad, w: deb.w, h: deb.h + propPad };
      if (rectsOverlap(rect, dRect)) return true;
    }
    return false;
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
