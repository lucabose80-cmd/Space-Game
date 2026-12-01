import { Container, Sprite, Texture } from 'pixi.js';
import { WORLD_HEIGHT, WORLD_WIDTH, type GoldenRoomSnapshot } from '../core/types.ts';

interface SporeParticle {
  sprite: Sprite;
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  baseAlpha: number;
}

function createRadialGlowTexture(size = 128): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, 'rgba(255,255,255,0.85)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.38)');
  grad.addColorStop(0.7, 'rgba(255,255,255,0.08)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return Texture.from({ resource: canvas, scaleMode: 'linear' });
}

/**
 * Layer 2: Native Display-Resolution Light & Atmosphere Layer.
 * Subtle warm pylon flickering, restrained combat glow (no white washout over Captain),
 * and gentle floating dust/spore particles over the 640x360 Sharp-Bilinear pixel world.
 */
export class LightLayer {
  readonly container = new Container();
  private readonly glowTex: Texture;
  private readonly staticLights: Array<{ sprite: Sprite; wx: number; wy: number; radius: number; baseAlpha: number; phase: number }> = [];
  private readonly combatGlow: Sprite;
  private readonly spores: SporeParticle[] = [];
  private viewportW = WORLD_WIDTH;
  private viewportH = WORLD_HEIGHT;

  constructor(snapshot: GoldenRoomSnapshot) {
    this.glowTex = createRadialGlowTexture(128);

    // Subtle warm pylon & door ambient lights (no blown-out yellow/white)
    snapshot.room.reactorLights.forEach((def, index) => {
      const s = new Sprite(this.glowTex);
      s.anchor.set(0.5);
      s.tint = def.color;
      s.blendMode = 'add';
      s.alpha = def.intensity;
      this.container.addChild(s);
      this.staticLights.push({
        sprite: s,
        wx: def.x,
        wy: def.y,
        radius: def.radius,
        baseAlpha: def.intensity,
        phase: index * 1.17,
      });
    });

    // Restrained combat burst glow (shield/parry/slash only; never burns out Captain silhouette)
    this.combatGlow = new Sprite(this.glowTex);
    this.combatGlow.anchor.set(0.5);
    this.combatGlow.tint = 0x6be3eb;
    this.combatGlow.blendMode = 'add';
    this.combatGlow.alpha = 0;
    this.container.addChild(this.combatGlow);

    // Gentle drifting dust & bio-spore particles in native display resolution
    for (let i = 0; i < 24; i++) {
      const sp = new Sprite(this.glowTex);
      sp.anchor.set(0.5);
      sp.tint = i % 2 === 0 ? 0xf2ad4b : 0x75ccb8;
      sp.blendMode = 'add';
      this.container.addChild(sp);
      this.spores.push({
        sprite: sp,
        x: 68 + ((i * 89) % (WORLD_WIDTH - 136)),
        y: 78 + ((i * 53) % (WORLD_HEIGHT - 136)),
        vx: ((i % 2 === 0 ? 1 : -1) * (2.2 + (i % 4))),
        vy: -(3.0 + (i % 4)),
        phase: i * 0.83,
        baseAlpha: 0.18 + (i % 3) * 0.06,
      });
    }
  }

  setViewport(offsetX: number, offsetY: number, width: number, height: number): void {
    this.container.position.set(offsetX, offsetY);
    this.viewportW = width;
    this.viewportH = height;
  }

  update(snapshot: GoldenRoomSnapshot, dtSeconds: number, elapsedSeconds: number): void {
    this.container.visible = snapshot.debug.showLightLayer;
    if (!this.container.visible) return;

    const sx = this.viewportW / WORLD_WIDTH;
    const sy = this.viewportH / WORLD_HEIGHT;

    for (const light of this.staticLights) {
      const flicker = 0.88 + Math.sin(elapsedSeconds * 2.6 + light.phase) * 0.08 + Math.sin(elapsedSeconds * 6.3 + light.phase) * 0.04;
      light.sprite.position.set(
        (light.wx + snapshot.shakeOffsetX) * sx,
        (light.wy + snapshot.shakeOffsetY) * sy,
      );
      const dia = light.radius * 2 * sx;
      light.sprite.width = dia;
      light.sprite.height = dia;
      light.sprite.alpha = light.baseAlpha * flicker;
    }

    // Restrained combat glow only (no over-captain white circle!)
    const cap = snapshot.captain;
    if (cap.parryFlashTicks > 0) {
      this.combatGlow.position.set((cap.x + snapshot.shakeOffsetX) * sx, (cap.y - 20 + snapshot.shakeOffsetY) * sy);
      this.combatGlow.tint = 0x6be3eb;
      this.combatGlow.width = 110 * sx;
      this.combatGlow.height = 110 * sx;
      this.combatGlow.alpha = 0.24;
    } else if (cap.shieldHeld) {
      this.combatGlow.position.set((cap.x + snapshot.shakeOffsetX) * sx, (cap.y - 20 + snapshot.shakeOffsetY) * sy);
      this.combatGlow.tint = 0x2ca6b5;
      this.combatGlow.width = 86 * sx;
      this.combatGlow.height = 86 * sx;
      this.combatGlow.alpha = 0.14;
    } else if (cap.attackTicks > 0) {
      this.combatGlow.position.set((cap.x + snapshot.shakeOffsetX) * sx, (cap.y - 18 + snapshot.shakeOffsetY) * sy);
      this.combatGlow.tint = cap.comboStep === 3 ? 0xf2ad4b : 0x6be3eb;
      this.combatGlow.width = 92 * sx;
      this.combatGlow.height = 92 * sx;
      this.combatGlow.alpha = 0.12;
    } else {
      this.combatGlow.alpha = Math.max(0, this.combatGlow.alpha - dtSeconds * 4);
    }

    // Ambient dust & bio-spore particles
    for (const sp of this.spores) {
      sp.x += sp.vx * dtSeconds;
      sp.y += sp.vy * dtSeconds;
      if (sp.y < 76) sp.y = WORLD_HEIGHT - 54;
      if (sp.x < 64) sp.x = WORLD_WIDTH - 64;
      if (sp.x > WORLD_WIDTH - 64) sp.x = 64;

      const shimmer = 0.65 + Math.sin(elapsedSeconds * 2.4 + sp.phase) * 0.35;
      sp.sprite.position.set(
        (sp.x + snapshot.shakeOffsetX) * sx,
        (sp.y + snapshot.shakeOffsetY) * sy,
      );
      const size = (3.5 + (sp.phase % 2.5)) * sx;
      sp.sprite.width = size;
      sp.sprite.height = size;
      sp.sprite.alpha = sp.baseAlpha * shimmer;
    }
  }
}
