import armorsData from '../../data/armors.json';
import weaponsData from '../../data/weapons.json';
import { FIXED_STEP_SECONDS } from './FixedStepLoop.ts';
import type { ArmorId, Direction4, Rect, WeaponId } from './types.ts';

export interface WeaponProfile {
  id: WeaponId;
  name: string;
  shortLabel: string;
  weaponClass: 'light_shield' | 'heavy_greatsword';
  comboSteps: number;
  comboDamage: number[];
  comboKnockback: number[];
  windupMs: number[];
  activeMs: number[];
  recoveryMs: number[];
  hitStopFrames: number;
  shakeIntensity: number;
  finisherShakeIntensity: number;
  lungePx: number[];
  reachPx: number;
  arcDeg: number;
  enCost: number;
  canShield: boolean;
  parryHitStopFrames: number;
  bufferMs: number;
  animSet: {
    posePrefix: string;
    slashPrefix: string;
    slashTint: string;
    finisherTint: string;
  };
  sfx: {
    windup: string;
    swing: string;
    finisher: string;
    hit: string;
  };
}

export interface ArmorProfile {
  id: ArmorId;
  spriteSetId: string;
  assetDir: string;
  name: string;
  shortName: string;
  description: string;
  bonusHp: number;
  bonusEn: number;
  dashCooldownTicks: number;
}

export const WEAPON_ORDER: WeaponId[] = ['plasma_blade', 'grav_greatsword'];

export function msToTicks(ms: number): number {
  return Math.max(1, Math.round((ms / 1000) / FIXED_STEP_SECONDS));
}

export function getWeaponProfile(id: WeaponId): WeaponProfile {
  const map = weaponsData.weapons as unknown as Record<WeaponId, WeaponProfile>;
  return map[id] ?? map.plasma_blade;
}

export function getNextWeaponId(current: WeaponId): WeaponId {
  const idx = WEAPON_ORDER.indexOf(current);
  return WEAPON_ORDER[(idx + 1) % WEAPON_ORDER.length]!;
}

export function getAllArmors(): ArmorProfile[] {
  return armorsData.armors as unknown as ArmorProfile[];
}

export function getArmorProfile(id: ArmorId): ArmorProfile {
  const list = getAllArmors();
  return list.find((a) => a.id === id) ?? list[0]!;
}

export function getNextArmorId(current: ArmorId): ArmorId {
  const list = getAllArmors();
  const idx = list.findIndex((a) => a.id === current);
  return list[(idx + 1) % list.length]!.id;
}

export function computeWeaponHitbox(
  cx: number,
  footY: number,
  facing: Direction4,
  weapon: WeaponProfile,
): Rect {
  const cy = footY - 16;
  const reach = weapon.reachPx;
  // Wide 180-degree greatsword sweep covers much broader arc around Captain!
  const arcWidth = weapon.arcDeg >= 165 ? Math.round(reach * 1.45) : Math.round(reach * 1.05);
  const backOffset = weapon.arcDeg >= 165 ? -10 : 4;

  switch (facing) {
    case 'right':
      return { x: cx + backOffset, y: cy - arcWidth * 0.5, w: reach - backOffset + 6, h: arcWidth };
    case 'left':
      return { x: cx - reach - 6, y: cy - arcWidth * 0.5, w: reach - backOffset + 6, h: arcWidth };
    case 'down':
      return { x: cx - arcWidth * 0.5, y: cy + backOffset, w: arcWidth, h: reach - backOffset + 6 };
    case 'up':
      return { x: cx - arcWidth * 0.5, y: cy - reach - 6, w: arcWidth, h: reach - backOffset + 6 };
  }
}

export function parseHexTint(hex: string): number {
  return Number.parseInt(hex.replace(/^0x/i, '').replace(/^#/, ''), 16) || 0xffffff;
}
