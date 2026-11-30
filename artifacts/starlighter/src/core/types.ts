export type Facing = 'up' | 'down' | 'left' | 'right';
export type EnemyPhase = 'move' | 'telegraph' | 'recover' | 'dead';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PlayerState {
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  stim: number;
  facing: Facing;
  dashTicks: number;
  dashCooldownTicks: number;
  dashX: number;
  dashY: number;
  invulnerableTicks: number;
  attackTicks: number;
  attackBufferTicks: number;
  comboStep: number;
  comboResetTicks: number;
  attackDidHit: boolean;
  shieldActive: boolean;
  parryTicks: number;
  hurtFlashTicks: number;
}

export interface EnemyState {
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  phase: EnemyPhase;
  phaseTicks: number;
  facing: Facing;
  flashTicks: number;
  deathTicks: number;
  attackCooldownTicks: number;
}

export interface CrateState {
  id: string;
  x: number;
  y: number;
  hp: number;
  destroyed: boolean;
  dropId: string;
}

export interface RelicState {
  id: number;
  itemId: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  lifeTicks: number;
  collected: boolean;
}

export interface ProjectileState {
  id: number;
  owner: 'alien' | 'player';
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  lifeTicks: number;
}

export interface GameState {
  tick: number;
  player: PlayerState;
  enemy: EnemyState;
  crates: CrateState[];
  relics: RelicState[];
  projectiles: ProjectileState[];
  cargo: string[];
  hitStopTicks: number;
  screenFlashTicks: number;
  screenShake: number;
  message: string;
  messageTicks: number;
  debugCredits: number;
  debugChapter: number;
  debugSeal: number;
}

export interface InputFrame {
  moveX: number;
  moveY: number;
  dashPressed: boolean;
  attackPressed: boolean;
  shieldPressed: boolean;
  shieldDown: boolean;
}

export type GameSfx =
  | 'slash'
  | 'hit'
  | 'parry_perfect'
  | 'dash'
  | 'telegraph'
  | 'relic_pickup'
  | 'crate_break'
  | 'player_hurt'
  | 'alien_attack';

export type GameEvent =
  | { type: 'sfx'; name: GameSfx }
  | { type: 'message'; text: string; ticks: number };
