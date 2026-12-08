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
  interactPressed: boolean;
}

export type CaptainAction = 'idle' | 'walk' | 'run' | 'dash' | 'attack' | 'shield' | 'stim' | 'fall';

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

  // Dodge Roll (true somersault roll)
  dashTicks: number;
  dashTotalTicks: number;
  dashCooldownTicks: number;
  dashDirX: number;
  dashDirY: number;
  iFrameTicks: number;

  // Pit-Fall State & Safe Floor Anchor
  lastSafeX: number;
  lastSafeY: number;
  fallTicks: number;
  fallTotalTicks: number;
  fallPitCenterY: number;

  // Stim Animation
  stimTicks: number;
  stimTotalTicks: number;

  // Weapon-Specific Combo State (monotonic attackId ensures every combo hit resets animation!)
  attackId: number;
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

  // Shield, Perfect Parry & Guard-Break Lockout
  shieldHeld: boolean;
  shieldActiveTicks: number;
  shieldBrokenTicks: number;
  parryWindowTicks: number;
  parryFlashTicks: number;

  // Feedback & Movement weight
  hitFlashTicks: number;
  knockVx: number;
  knockVy: number;
  prevMoveX: number;
  prevMoveY: number;
  moveHoldTicks: number;
  footDustCooldownTicks: number;
  /** 2.2-S4: Ticks bis zum nächsten Schritt-Geräusch (Takt passend zur Lauf-/Geh-Animation). */
  stepSoundTicks?: number;

  // Cargo (24 fixed slots: 0..3 quick-belt, 4..23 backpack — preserves exact drag-and-drop placement!)
  cargoSlots: (CargoEntry | null)[];
  maxCargoSlots: number;
}

export type ContainerSlotRef =
  | { container: 'cargo'; index: number }
  | { container: 'chest'; chestId: number; index: number };

export type EnemyArchetype =
  | 'crawler'
  | 'phase_stalker'
  | 'skitter_charger'
  | 'axis_patrol_shooter'
  | 'directional_shield_bearer';

/** Eintrag in data/enemies.json (Schema siehe ENEMY_DESIGN_AI_GUIDELINE.md §7; Zeiten in Ticks à 1/60 s). */
export interface EnemyDef {
  id: string;
  name: string;
  archetype: EnemyArchetype;
  movementMode?: string;
  defenseMode?: 'none' | 'front_shield' | 'armored_until_recover';
  shieldArcDeg?: number;
  attackPattern?: string;
  canFlyOverPits?: boolean;
  sizeTier: string;
  targetHeightPx: number;
  sector: number;
  /** false = Sprites fehlen noch -> wird nicht gespawnt (kein Programmer Art). */
  spriteReady?: boolean;
  maxHp: number;
  speed: number;
  preferredRange: number;
  meleeRange: number;
  rangedRange: number;
  phaseVanishTicks?: number;
  telegraphTicks: number;
  attackTicks: number;
  recoverTicks: number;
  meleeDamage: number;
  projectileDamage: number;
  projectileSpeed: number;
  knockbackResist: number;
  hurtbox: { width: number; height: number };
  dropTable: string[];
  ai?: EnemyAiParams;
  /** 2.2-S: gegner-eigene Töne (Schlüssel aus data/sfx.json, ohne „sfx:“). Fehlt ein Eintrag -> allgemeiner Ton. */
  sfx?: EnemySfx;
}

export interface EnemySfx {
  telegraph?: string;
  attack?: string;
  hurt?: string;
  death?: string;
  step?: string;
  stuck?: string;
}

/** Archetyp-Parameter (`ai`-Block in data/enemies.json), gelesen von src/core/enemyAi.ts. */
export interface EnemyAiParams {
  engageRange?: number;
  /** Anteil der Telegraph-Phase, ab dem die Richtung eingefroren ist (0..1). */
  aimLockAt?: number;
  stepTicks?: number;
  pauseTicks?: number[];
  stepSpeed?: number;
  stepAngleDeg?: number;
  /** Länge der Rückzugs-Etappe nach dem Erholen (Ticks). */
  retreatTicks?: number;
  lungeSpeed?: number;
  lungeDrag?: number;
  stuckRecoverTicks?: number;
  hitbox?: { w: number; h: number; reach: number };
  minRange?: number;
  alignTolerance?: number;
  burst?: number;
  burstGapTicks?: number;
  cooldownTicks?: number;
  projectileRadius?: number;
  turnDegPerTick?: number;
  /** 2.2-A4c Lade-Mech: Ticks zwischen zwei Stampfschritten (Staub, Ton, leichtes Wackeln) */
  footstepTicks?: number;
}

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
  typeId: string;
  archetype: EnemyArchetype;
  /** Blick-/Schildrichtung (Einheitsvektor) – Lade-Mech dreht sie träge nach, Telegraph friert sie ein. */
  aimX: number;
  aimY: number;
  /** Stop-and-Go: verbleibende Ticks der aktuellen Etappe bzw. Pause / Abklingzeit. */
  stepTicks: number;
  pauseTicks: number;
  /** Achsen-Schütze: verbleibende Schüsse der Salve. */
  shotsLeft: number;
  /** Front-Schild ist zur Seite genommen (Telegraph/Execute/Recover) -> Treffer gehen durch. */
  shieldOpen: boolean;
  /** Vorstoß ist gegen ein FESTES Hindernis geprallt (nicht Abgrund) -> Bohrer steckt fest, längeres Konterfenster. */
  lungeBlocked: boolean;
  /** Richtung, in der der Bohrer feststeckt (Renderer: stuck_<dir>), sonst null. */
  stuckDir: Direction4 | null;
  /** festgerammt in die Raumwand (true) oder in ein Hindernis wie Kiste/Trümmer (false) – Renderer richtet den Bohrer daran aus */
  stuckOnWall: boolean;
  /** Bewegt sich gerade (Renderer: move statt idle). */
  moving: boolean;
  /** Abklingzeit bis zum nächsten Angriff (Spinne: kein Dauer-Vorstoß direkt neben dem Spieler). */
  attackCooldownTicks: number;
  /** Ticks des Abprall-Funkens nach einem geblockten Treffer. */
  blockFlashTicks: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: Direction2;
  /** 2.2-A3b: senkrechte Ansicht (Schienenläufer fährt/schießt hoch/runter); null = Seitenansicht nach `facing`. */
  view?: 'down' | 'up' | null;
  hp: number;
  displayHp: number;
  hpTrailDelayTicks: number;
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
  opened: boolean;
  openingTicks: number;
  slots: (CargoEntry | null)[];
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
  followCaptainOffset?: { x: number; y: number };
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
  isHeal?: boolean;
  ageTicks: number;
  maxTicks: number;
}

export interface HealParticleState {
  id: number;
  x: number;
  y: number;
  vy: number;
  ageTicks: number;
  maxTicks: number;
}

export interface InteractPromptState {
  x: number;
  y: number;
  key: string;
  label: string;
}

export type DoorDir = 'north' | 'south' | 'west' | 'east';

export interface DoorFrameDef {
  id: DoorDir;
  x: number;
  y: number;
  w: number;
  h: number;
  orientation: 'horizontal' | 'vertical';
}

export type RoomKind = 'start' | 'combat' | 'heal' | 'camp' | 'teaser' | 'boss' | 'secret_subdeck';

export interface RoomPropState {
  id: string;
  kind: 'heal_spring' | 'wreck_terminal' | 'floor_hatch' | 'return_grapple';
  x: number;
  y: number;
  w: number;
  h: number;
  used: boolean;
  unlocked: boolean;
  /** floor_hatch: ticks since unlock (opening sequence 0..HATCH_OPEN_TICKS) */
  openTicks?: number;
  /** floor_hatch: ticks since fully open while the lift platform rises (0..LIFT_UP_TICKS); [E] only when complete */
  liftTicks?: number;
  echoTitle?: string;
  echoText?: string;
}

export type DebrisKind = 'rubble_s' | 'rubble_m' | 'rubble_l' | 'barrel';

export interface RoomDebrisState {
  id: number;
  kind: DebrisKind;
  x: number;
  y: number;
  w: number;
  h: number;
  destructible: boolean;
  broken: boolean;
  hitFlashTicks: number;
}

export interface FloorRoomNode {
  id: string;
  gx: number;
  gy: number;
  kind: RoomKind;
  templateId: string;
  label: string;
  doors: Record<DoorDir, string | null>;
  visited: boolean;
  revealed: boolean;
  cleared: boolean;
  isBossRoomDoor: Record<DoorDir, boolean>;
  secretPitIndex: number | null;
  secretSubDeckId: string | null;
  secretDiscovered: boolean;
  secretShimmerTicks: number;
  parentRoomId: string | null;
  returnX: number;
  returnY: number;
  floorTheme: 'sector1' | 'sector2_teaser' | 'subdeck';
  persistedCrates: CrateState[] | null;
  persistedProps: RoomPropState[] | null;
  persistedDebris: RoomDebrisState[] | null;
  hasLiveEnemies: boolean;
  hasLootCrates: boolean;
}

export interface CryoSequenceState {
  propId: string;
  phase: 'enter' | 'heal' | 'exit';
  ticks: number;
  totalTicks: number;
  podX: number;
  podY: number;
  startX: number;
  startY: number;
}

export interface GrappleSequenceState {
  ticks: number;
  totalTicks: number;
  startX: number;
  startY: number;
  returnRoomId: string;
}

/** 2.1.4-G: scripted room exit (door closes behind the captain / captain sinks into the hatch) and the matching arrival walk-in. */
export interface ExitSequenceState {
  /** 2.1.11: 'lift_arrive' = lift crash/arrival hinted by black screen + rumble + shake (phase 'rise'), then phase 'sink' = the captain falls into the start deck, phase 'getup' = he lies there and gets up */
  kind: 'door' | 'hatch' | 'arrive' | 'lift_arrive';
  dir: DoorDir | null;
  targetRoomId: string;
  phase: 'walk' | 'sink' | 'tilt' | 'close' | 'rise' | 'getup';
  ticks: number;
  totalTicks: number;
  startX: number;
  startY: number;
  goalX: number;
  goalY: number;
  /** arrival into a locked combat room: the entry door seals AFTER the captain walked in */
  lockAfter: boolean;
}

export interface FloorMapState {
  sector: number;
  floor: number;
  seed: number;
  gridSize: number;
  currentRoomId: string;
  rooms: Record<string, FloorRoomNode>;
  transitionTicks: number;
  transitionTotalTicks: number;
  transitionDir: DoorDir | 'down' | 'up' | null;
  doorsLocked: boolean;
  doorAnimTicks: number;
  doorAnimMode: 'none' | 'closing' | 'opening';
  enemiesClearedNotified: boolean;
  cryoSequence: CryoSequenceState | null;
  grappleSequence: GrappleSequenceState | null;
  exitSequence: ExitSequenceState | null;
  roomTitle: string;
  echoLog: { title: string; body: string } | null;
}

export interface RoomGeometry {
  walkBounds: Rect;
  pits: Rect[];
  /** 2.1.4-D: feste Fußflächen gebackener Set-Piece-Objekte (blockieren Kapitän, Gegner-Nav) */
  blockers: Rect[];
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

export type ActiveModal = 'none' | 'inventory' | 'map' | 'chest' | 'echo_log';

export interface GoldenRoomSnapshot {
  tick: number;
  hitStopTicks: number;
  shakeIntensity: number;
  shakeOffsetX: number;
  shakeOffsetY: number;
  room: RoomGeometry;
  floor: FloorMapState;
  props: RoomPropState[];
  debris: RoomDebrisState[];
  captain: CaptainState;
  enemies: EnemyState[];
  projectiles: ProjectileState[];
  crates: CrateState[];
  loots: LootState[];
  vfx: OverlayVfxState[];
  impactRings: ImpactRingState[];
  smokePuffs: SmokePuffState[];
  damageNumbers: DamageNumberState[];
  healParticles: HealParticleState[];
  interactPrompt: InteractPromptState | null;
  activeModal: ActiveModal;
  activeChestId: number | null;
  noticeText: string;
  noticeTicks: number;
  roomBannerTicks: number;
  debug: DebugState;
}
