export const WORLD_WIDTH = 640;
export const WORLD_HEIGHT = 360;
export const TILE_SIZE = 32;
export const GRID_COLS = 20;
export const GRID_ROWS = 11;
export const WALL_TRIM_Y = 4;

export type Direction4 = 'down' | 'up' | 'right' | 'left';
export type Direction2 = 'right' | 'left';
export type WeaponId = 'plasma_blade' | 'grav_greatsword';
export type ArmorId = 'salvage_mk1' | 'titan_mk2' | 'crystal_mk3' | 'elder_mk4';
export type AttackSubPhase = 'none' | 'windup' | 'active' | 'recovery';

export interface Vec2 {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface InputSnapshot {
  moveX: number;
  moveY: number;
  attackPressed: boolean;
  dashPressed: boolean;
  shieldHeld: boolean;
  shieldJustPressed: boolean;
  stimPressed: boolean;
  swapWeaponPressed: boolean;
}

export type CaptainAction = 'idle' | 'walk' | 'dash' | 'attack' | 'shield';

export interface CargoEntry {
  itemId: string;
  name: string;
  count: number;
}

export interface CaptainState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: Direction4;
  action: CaptainAction;
  hp: number;
  maxHp: number;
  en: number;
  maxEn: number;
  stims: number;
  maxStims: number;
  credits: number;

  // Equipped Weapon & Armor
  weaponId: WeaponId;
  weaponName: string;
  weaponShortLabel: string;
  armorId: ArmorId;
  armorName: string;
  armorShortName: string;

  // Dash
  dashTicks: number;
  dashCooldownTicks: number;
  dashDirX: number;
  dashDirY: number;
  iFrameTicks: number;

  // Weapon-Specific Combo State
  attackTicks: number;
  attackDuration: number;
  attackWindupTicks: number;
  attackActiveEndTicks: number;
  attackSubPhase: AttackSubPhase;
  comboStep: 0 | 1 | 2 | 3;
  comboResetTicks: number;
  attackBufferTicks: number;
  attackHitApplied: boolean;
  attackSlashSpawned: boolean;
  activeAttackHitbox: Rect | null;

  // Shield & Perfect Parry
  shieldHeld: boolean;
  shieldActiveTicks: number;
  parryWindowTicks: number;
  parryFlashTicks: number;

  // Feedback & Movement weight
  hitFlashTicks: number;
  knockVx: number;
  knockVy: number;
  prevMoveX: number;
  prevMoveY: number;
  footDustCooldownTicks: number;

  // Cargo (24 slots max)
  cargo: CargoEntry[];
  maxCargoSlots: number;
}

export type EnemyArchetype = 'crawler' | 'phase_stalker';

export type EnemyPhase =
  | 'stalk'
  | 'plant_telegraph'
  | 'phase_vanish'
  | 'phase_telegraph'
  | 'lunge'
  | 'recover'
  | 'stunned'
  | 'dead';

export interface EnemyState {
  id: string;
  typeId: 'corvette_crawler' | 'phase_stalker';
  archetype: EnemyArchetype;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: Direction2;
  hp: number;
  maxHp: number;
  phase: EnemyPhase;
  phaseTicks: number;
  telegraphTotalTicks: number;
  attackMode: 'melee' | 'ranged' | 'phase_sweep';
  lungeDirX: number;
  lungeDirY: number;
  targetX: number;
  targetY: number;
  invulnerable: boolean;
  attackHitApplied: boolean;
  activeAttackHitbox: Rect | null;
  hitFlashTicks: number;
  telegraphFlash: boolean;
  knockVx: number;
  knockVy: number;
  deathAnimTicks: number;
  remove: boolean;
}

export interface ProjectileState {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  fromPlayer: boolean;
  lifeTicks: number;
  color: 'bio' | 'parried';
}

export interface CrateState {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  hitFlashTicks: number;
  breaking: boolean;
  breakTicks: number;
  broken: boolean;
  dropItemId: string;
}

export interface LootState {
  id: number;
  itemId: string;
  name: string;
  iconState: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  ageTicks: number;
  magnetized: boolean;
  collected: boolean;
}

export interface OverlayVfxState {
  id: number;
  entity: 'captain';
  state: string;
  x: number;
  y: number;
  ageSeconds: number;
  durationSeconds: number;
  tint?: number;
}

export interface ImpactRingState {
  id: number;
  x: number;
  y: number;
  ageTicks: number;
  maxTicks: number;
  maxRadius: number;
  color: number;
  withPuff: boolean;
}

export interface SmokePuffState {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  ageTicks: number;
  maxTicks: number;
  maxRadius: number;
  color: number;
}

export interface DamageNumberState {
  id: number;
  x: number;
  y: number;
  vy: number;
  value: number;
  isCrit: boolean;
  ageTicks: number;
  maxTicks: number;
}

export interface DoorFrameDef {
  id: 'north' | 'south' | 'west' | 'east';
  x: number;
  y: number;
  w: number;
  h: number;
  orientation: 'horizontal' | 'vertical';
}

export interface RoomGeometry {
  walkBounds: Rect;
  pits: Rect[];
  doors: DoorFrameDef[];
  reactorLights: Array<{ x: number; y: number; color: number; radius: number; intensity: number }>;
}

export interface DebugState {
  open: boolean;
  showTexelGrid: boolean;
  showHitboxes: boolean;
  showLightLayer: boolean;
  showControlHint: boolean;
  sealLevel: number;
  chapter: number;
  sceneName: string;
}

export interface GoldenRoomSnapshot {
  tick: number;
  hitStopTicks: number;
  shakeIntensity: number;
  shakeOffsetX: number;
  shakeOffsetY: number;
  room: RoomGeometry;
  captain: CaptainState;
  enemies: EnemyState[];
  projectiles: ProjectileState[];
  crates: CrateState[];
  loots: LootState[];
  vfx: OverlayVfxState[];
  impactRings: ImpactRingState[];
  smokePuffs: SmokePuffState[];
  damageNumbers: DamageNumberState[];
  noticeText: string;
  noticeTicks: number;
  roomBannerTicks: number;
  debug: DebugState;
}
