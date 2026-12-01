export const WORLD_WIDTH = 640;
export const WORLD_HEIGHT = 360;
export const TILE_SIZE = 32;
export const GRID_COLS = 20;
export const GRID_ROWS = 11;
export const WALL_TRIM_Y = 4;

export type Direction4 = 'down' | 'up' | 'right' | 'left';
export type Direction2 = 'right' | 'left';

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
  weaponName: string;

  // Dash
  dashTicks: number;
  dashCooldownTicks: number;
  dashDirX: number;
  dashDirY: number;
  iFrameTicks: number;

  // 3-Hit Combo
  attackTicks: number;
  attackDuration: number;
  comboStep: 0 | 1 | 2 | 3;
  comboResetTicks: number;
  attackBufferTicks: number;
  attackHitApplied: boolean;
  activeAttackHitbox: Rect | null;

  // Shield & Perfect Parry
  shieldHeld: boolean;
  shieldActiveTicks: number;
  parryWindowTicks: number;
  parryFlashTicks: number;

  // Feedback
  hitFlashTicks: number;
  knockVx: number;
  knockVy: number;

  // Cargo (24 slots max)
  cargo: CargoEntry[];
  maxCargoSlots: number;
}

export type EnemyPhase = 'idle' | 'move' | 'telegraph' | 'attack' | 'cooldown' | 'stunned' | 'dead';

export interface EnemyState {
  id: string;
  typeId: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: Direction2;
  hp: number;
  maxHp: number;
  phase: EnemyPhase;
  phaseTicks: number;
  attackMode: 'melee' | 'ranged';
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
  noticeText: string;
  noticeTicks: number;
  debug: DebugState;
}
