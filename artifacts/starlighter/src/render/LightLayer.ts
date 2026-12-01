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
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.28, 'rgba(255,255,255,0.55)');
  grad.addColorStop(0.65, 'rgba(255,255,255,0.14)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return Texture.from({ resource: canvas, scaleMode: 'linear' });
}

/**
 * Layer 2: Native Display-Resolution Light & Atmosphere Layer.
 * Renders soft additive light sprites (reactor cores, door lights, visor glow, combat bursts)
 * and floating ambient bio-spore particles completely decoupled from the 640x360 pixel buffer.
 */
export class LightLayer {
  readonly container = new Container();
  private readonly glowTex: Texture;
  private readonly staticLights: Array<{ sprite: Sprite; wx: number; wy: number; radius: number; baseAlpha: number; phase: number }> = [];
  private readonly visorGlow: Sprite;
  private readonly combatGlow: Sprite;
  private readonly spores: SporeParticle[] = [];
  private viewportW = WORLD_WIDTH;
  private viewportH = WORLD_HEIGHT;

  constructor(snapshot: GoldenRoomSnapshot) {
    this.glowTex = createRadialGlowTexture(128);

    // Reactor & door ambient lights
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

    // Dynamic captain visor glow
    this.visorGlow = new Sprite(this.glowTex);
    this.visorGlow.anchor.set(0.5);
    this.visorGlow.tint = 0x6be3eb;
    this.visorGlow.blendMode = 'add';
    this.container.addChild(this.visorGlow);

    // Dynamic slash / shield / parry burst glow
    this.combatGlow = new Sprite(this.glowTex);
    this.combatGlow.anchor.set(0.5);
    this.combatGlow.tint = 0x6be3eb;
    this.combatGlow.blendMode = 'add';
    this.combatGlow.alpha = 0;
    this.container.addChild(this.combatGlow);

    // Floating dust & bio-spore particles in native display resolution
    for (let i = 0; i < 30; i++) {
      const sp = new Sprite(this.glowTex);
      sp.anchor.set(0.5);
      sp.tint = i % 2 === 0 ? 0xffe08c : 0x75ccb8;
      sp.blendMode = 'add';
      this.container.addChild(sp);
      this.spores.push({
        sprite: sp,
        x: 68 + ((i * 89) % (WORLD_WIDTH - 136)),
        y: 78 + ((i * 53) % (WORLD_HEIGHT - 136)),
        vx: ((i % 2 === 0 ? 1 : -1) * (2.5 + (i % 4))),
        vy: -(3.5 + (i % 4)),
        phase: i * 0.83,
        baseAlpha: 0.36 + (i % 4) * 0.09,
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
      const pulse = 0.92 + Math.sin(elapsedSeconds * 2.0 + light.phase) * 0.08;
      light.sprite.position.set(
        (light.wx + snapshot.shakeOffsetX) * sx,
        (light.wy + snapshot.shakeOffsetY) * sy,
      );
      const dia = light.radius * 2 * sx;
      light.sprite.width = dia;
      light.sprite.height = dia;
      light.sprite.alpha = light.baseAlpha * pulse;
    }

    // Soft cyan visor glow centered on the Chibi captain's oversized helmet
    const cap = snapshot.captain;
    this.visorGlow.position.set(
      (cap.x + snapshot.shakeOffsetX) * sx,
      (cap.y - 34 + snapshot.shakeOffsetY) * sy,
    );
    const visorDia = (cap.action === 'dash' ? 112 : 84) * sx;
    this.visorGlow.width = visorDia;
    this.visorGlow.height = visorDia;
    this.visorGlow.alpha = cap.action === 'dash' ? 0.56 : 0.38;

    // Combat glow (shield, parry flash, active slash)
    if (cap.parryFlashTicks > 0) {
      this.combatGlow.position.set((cap.x + snapshot.shakeOffsetX) * sx, (cap.y - 16 + snapshot.shakeOffsetY) * sy);
      this.combatGlow.tint = 0xd9fcff;
      this.combatGlow.width = 160 * sx;
      this.combatGlow.height = 160 * sx;
      this.combatGlow.alpha = 0.72;
    } else if (cap.shieldHeld) {
      this.combatGlow.position.set((cap.x + snapshot.shakeOffsetX) * sx, (cap.y - 16 + snapshot.shakeOffsetY) * sy);
      this.combatGlow.tint = 0x2ca6b5;
      this.combatGlow.width = 110 * sx;
      this.combatGlow.height = 110 * sx;
      this.combatGlow.alpha = 0.42;
    } else if (cap.attackTicks > 0) {
      this.combatGlow.position.set((cap.x + snapshot.shakeOffsetX) * sx, (cap.y - 14 + snapshot.shakeOffsetY) * sy);
      this.combatGlow.tint = cap.comboStep === 3 ? 0xf7b45c : 0x6be3eb;
      this.combatGlow.width = 128 * sx;
      this.combatGlow.height = 128 * sx;
      this.combatGlow.alpha = 0.36;
    } else {
      this.combatGlow.alpha = Math.max(0, this.combatGlow.alpha - dtSeconds * 4);
    }

    // Ambient bio-spore particles
    for (const sp of this.spores) {
      sp.x += sp.vx * dtSeconds;
      sp.y += sp.vy * dtSeconds;
      if (sp.y < 68) sp.y = WORLD_HEIGHT - 44;
      if (sp.x < 48) sp.x = WORLD_WIDTH - 48;
      if (sp.x > WORLD_WIDTH - 48) sp.x = 48;

      const shimmer = 0.65 + Math.sin(elapsedSeconds * 2.8 + sp.phase) * 0.35;
      sp.sprite.position.set(
        (sp.x + snapshot.shakeOffsetX) * sx,
        (sp.y + snapshot.shakeOffsetY) * sy,
      );
      const size = (4 + (sp.phase % 3)) * sx;
      sp.sprite.width = size;
      sp.sprite.height = size;
      sp.sprite.alpha = sp.baseAlpha * shimmer;
    }
  }
}
