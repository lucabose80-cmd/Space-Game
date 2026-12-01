import { ColorMatrixFilter, Container, Graphics, RenderTexture, Sprite, Texture, type Renderer } from 'pixi.js';
import {
  getCaptainFootRect,
  getCaptainHurtboxRect,
  getCrateRect,
  getEnemyHurtboxRect,
} from '../core/GoldenRoomSim.ts';
import {
  TILE_SIZE,
  WALL_TRIM_Y,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type GoldenRoomSnapshot,
} from '../core/types.ts';
import {
  generateDoorFrameCanvas,
  generateGoldenRoomBackground,
  generateOvalShadowCanvas,
  generateProjectileCanvas,
} from './PlaceholderAtlas.ts';
import type { SpriteAnimatorRegistry } from './SpriteAnimator.ts';

export const SHARP_PRESCALE = 4; // 640x360 -> 2560x1440 exact nearest prescale -> linear display (Sharp Bilinear)

export interface PixelAuditReport {
  mixels: number;
  rotatedSprites: number;
  checkedSprites: number;
}

function createSubtleBehindGlowTexture(size = 48): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, 'rgba(107, 227, 235, 1)');
  grad.addColorStop(0.5, 'rgba(107, 227, 235, 0.35)');
  grad.addColorStop(1, 'rgba(107, 227, 235, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return Texture.from({ resource: canvas, scaleMode: 'nearest' });
}

export class PixelWorldLayer {
  readonly renderTexture: RenderTexture;
  readonly sharpTexture: RenderTexture;
  readonly displaySprite: Sprite;
  private readonly prescaleSprite: Sprite;
  private readonly worldStage = new Container();
  private readonly bgLayer = new Container();
  private readonly ySortLayer = new Container();
  private readonly overlayLayer = new Container();
  private readonly debugGraphics = new Graphics();

  private readonly animator: SpriteAnimatorRegistry;
  private readonly bgSprite: Sprite;
  private readonly shadowTex: Texture;
  private readonly behindGlowTex: Texture;
  private readonly doorHorizTex: Texture;
  private readonly doorVertTex: Texture;
  private readonly projBioTex: Texture;
  private readonly projParriedTex: Texture;
  private readonly whiteFlashFilter: ColorMatrixFilter;

  private prodBgLoaded = false;
  private captainAnimKey = '';
  private captainAnimElapsed = 0;
  private readonly enemyAnimState = new Map<string, { key: string; elapsed: number }>();

  constructor(animator: SpriteAnimatorRegistry, roomSnapshot: GoldenRoomSnapshot) {
    this.animator = animator;

    // Step 1: Exact 640x360 logical pixel world (nearest)
    this.renderTexture = RenderTexture.create({
      width: WORLD_WIDTH,
      height: WORLD_HEIGHT,
      scaleMode: 'nearest',
      antialias: false,
      resolution: 1,
    });

    // Step 2: Internal exact 4x (2560x1440) integer prescale (nearest -> linear) for Sharp Bilinear edge-to-edge fullscreen
    this.prescaleSprite = new Sprite(this.renderTexture);
    this.prescaleSprite.scale.set(SHARP_PRESCALE, SHARP_PRESCALE);
    this.prescaleSprite.position.set(0, 0);

    this.sharpTexture = RenderTexture.create({
      width: WORLD_WIDTH * SHARP_PRESCALE,
      height: WORLD_HEIGHT * SHARP_PRESCALE,
      scaleMode: 'linear',
      antialias: false,
      resolution: 1,
    });

    this.displaySprite = new Sprite(this.sharpTexture);

    this.ySortLayer.sortableChildren = true;
    this.worldStage.addChild(this.bgLayer, this.ySortLayer, this.overlayLayer, this.debugGraphics);

    // Static background texture with subtle darker/cooler slate-bronze tint so orange Captain & crates pop like Moonlighter
    const bgCanvas = generateGoldenRoomBackground(roomSnapshot.room);
    const bgTex = Texture.from({ resource: bgCanvas, scaleMode: 'nearest' });
    this.bgSprite = new Sprite(bgTex);
    this.bgSprite.position.set(0, 0);
    this.bgSprite.tint = 0xc2c9d4;
    this.bgLayer.addChild(this.bgSprite);
    void this.tryLoadProdBackground('/assets/prod/sector1_cargo_deck_bg.png');

    this.shadowTex = Texture.from({ resource: generateOvalShadowCanvas(32, 12), scaleMode: 'nearest' });
    this.behindGlowTex = createSubtleBehindGlowTexture(48);
    this.doorHorizTex = Texture.from({ resource: generateDoorFrameCanvas('horizontal'), scaleMode: 'nearest' });
    this.doorVertTex = Texture.from({ resource: generateDoorFrameCanvas('vertical'), scaleMode: 'nearest' });
    this.projBioTex = Texture.from({ resource: generateProjectileCanvas('bio'), scaleMode: 'nearest' });
    this.projParriedTex = Texture.from({ resource: generateProjectileCanvas('parried'), scaleMode: 'nearest' });

    // 100% pure white flash filter for hit feedback
    this.whiteFlashFilter = new ColorMatrixFilter();
    this.whiteFlashFilter.matrix = [
      0, 0, 0, 0, 1,
      0, 0, 0, 0, 1,
      0, 0, 0, 0, 1,
      0, 0, 0, 1, 0,
    ];
  }

  private async tryLoadProdBackground(url: string): Promise<void> {
    const img = await new Promise<HTMLImageElement | null>((resolve) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = () => resolve(null);
      el.src = url;
    });
    if (img && img.naturalWidth === WORLD_WIDTH && img.naturalHeight === WORLD_HEIGHT) {
      this.bgSprite.texture = Texture.from({ resource: img, scaleMode: 'nearest' });
      this.bgSprite.tint = 0xc2c9d4; // Darker & slightly cooler slate-bronze floor contrast
      this.prodBgLoaded = true;
    }
  }

  render(renderer: Renderer, snapshot: GoldenRoomSnapshot, dtSeconds: number): PixelAuditReport {
    const animDt = snapshot.hitStopTicks > 0 ? 0 : dtSeconds;

    this.ySortLayer.removeChildren();
    this.overlayLayer.removeChildren();
    this.debugGraphics.clear();

    this.worldStage.position.set(
      Math.round(snapshot.shakeOffsetX),
      Math.round(snapshot.shakeOffsetY),
    );

    // 1) Fallback door frames only when prod room background isn't loaded
    if (!this.prodBgLoaded) {
      for (const door of snapshot.room.doors) {
        const sprite = new Sprite(door.orientation === 'horizontal' ? this.doorHorizTex : this.doorVertTex);
        sprite.position.set(Math.round(door.x), Math.round(door.y));
        sprite.zIndex = door.id === 'south' ? WORLD_HEIGHT + 5 : Math.round(door.y + door.h);
        this.ySortLayer.addChild(sprite);
      }
    }

    // 2) Destructible Cargo Crates
    for (const crate of snapshot.crates) {
      if (crate.broken) continue;
      const shadow = new Sprite(this.shadowTex);
      shadow.anchor.set(0.5, 0.5);
      shadow.alpha = 0.44;
      shadow.position.set(Math.round(crate.x), Math.round(crate.y - 2));
      shadow.zIndex = Math.round(crate.y - 1);
      this.ySortLayer.addChild(shadow);

      const stateName = crate.breaking ? 'break' : crate.hp < crate.maxHp ? 'damaged' : 'intact';
      const elapsed = crate.breaking ? (16 - crate.breakTicks) / 60 : 0;
      const sample = this.animator.sample('cargo_crate', stateName, elapsed);
      if (sample) {
        const s = new Sprite(sample.texture);
        s.anchor.set(sample.clip.anchor[0], sample.clip.anchor[1]);
        s.position.set(Math.round(crate.x), Math.round(crate.y));
        s.zIndex = Math.round(crate.y);
        if (crate.hitFlashTicks > 0) s.filters = [this.whiteFlashFilter];
        this.ySortLayer.addChild(s);
      }
    }

    // 3) Relic Loots
    for (const loot of snapshot.loots) {
      const shadow = new Sprite(this.shadowTex);
      shadow.anchor.set(0.5, 0.5);
      shadow.alpha = 0.36;
      shadow.position.set(Math.round(loot.x), Math.round(loot.y));
      shadow.zIndex = Math.round(loot.y - 1);
      this.ySortLayer.addChild(shadow);

      const sample = this.animator.sample('relic', loot.iconState, loot.ageTicks / 60);
      if (sample) {
        const s = new Sprite(sample.texture);
        s.anchor.set(sample.clip.anchor[0], sample.clip.anchor[1]);
        s.position.set(Math.round(loot.x), Math.round(loot.y - loot.z));
        s.zIndex = Math.round(loot.y + 1);
        this.ySortLayer.addChild(s);
      }
    }

    // 4) Captain (with oval shadow + ultra-subtle cyan glow strictly BEHIND the figure, alpha <= 0.10)
    const cap = snapshot.captain;
    const capStateKey = `${cap.action}_${cap.facing}`;
    if (capStateKey !== this.captainAnimKey) {
      this.captainAnimKey = capStateKey;
      this.captainAnimElapsed = 0;
    } else {
      this.captainAnimElapsed += animDt;
    }

    if (snapshot.debug.showLightLayer) {
      const behindGlow = new Sprite(this.behindGlowTex);
      behindGlow.anchor.set(0.5, 0.5);
      behindGlow.alpha = 0.1;
      behindGlow.position.set(Math.round(cap.x), Math.round(cap.y - 24));
      behindGlow.zIndex = Math.round(cap.y - 2);
      this.ySortLayer.addChild(behindGlow);
    }

    const capShadow = new Sprite(this.shadowTex);
    capShadow.anchor.set(0.5, 0.5);
    capShadow.alpha = cap.action === 'dash' ? 0.28 : 0.46;
    capShadow.position.set(Math.round(cap.x), Math.round(cap.y - 2));
    capShadow.zIndex = Math.round(cap.y - 1);
    this.ySortLayer.addChild(capShadow);

    const capSample = this.animator.sample('captain', capStateKey, this.captainAnimElapsed);
    if (capSample) {
      const s = new Sprite(capSample.texture);
      s.anchor.set(capSample.clip.anchor[0], capSample.clip.anchor[1]);
      s.position.set(Math.round(cap.x), Math.round(cap.y));
      s.scale.set(capSample.clip.flipX ? -1 : 1, 1);
      s.zIndex = Math.round(cap.y);
      if (cap.hitFlashTicks > 0 || cap.parryFlashTicks > 6) {
        s.filters = [this.whiteFlashFilter];
      } else if (cap.action === 'dash') {
        s.tint = 0xbef5ff;
      }
      this.ySortLayer.addChild(s);
    }

    if (cap.shieldHeld) {
      const shieldSample = this.animator.sample('captain', 'shield_overlay', cap.shieldActiveTicks / 60);
      if (shieldSample) {
        const sh = new Sprite(shieldSample.texture);
        sh.anchor.set(0.5, 0.5);
        sh.position.set(Math.round(cap.x), Math.round(cap.y - 22));
        sh.alpha = cap.parryWindowTicks > 0 ? 0.88 : 0.62;
        if (cap.parryWindowTicks > 0) sh.tint = 0xd9fcff;
        sh.zIndex = Math.round(cap.y + 2);
        this.ySortLayer.addChild(sh);
      }
    }

    // 5) Corvette Crawler Enemies (always uses prod Chibi PNG + crisp telegraph/attack/death visual feedback)
    for (const enemy of snapshot.enemies) {
      const animPhase =
        enemy.phase === 'dead'
          ? 'death'
          : enemy.phase === 'telegraph'
            ? 'telegraph'
            : enemy.phase === 'attack'
              ? 'attack'
              : enemy.phase === 'move'
                ? 'move'
                : 'idle';
      const stateKey = `${animPhase}_${enemy.facing}`;
      const tracker = this.enemyAnimState.get(enemy.id) ?? { key: '', elapsed: 0 };
      if (tracker.key !== stateKey) {
        tracker.key = stateKey;
        tracker.elapsed = 0;
      } else {
        tracker.elapsed += animDt;
      }
      this.enemyAnimState.set(enemy.id, tracker);

      const eShadow = new Sprite(this.shadowTex);
      eShadow.anchor.set(0.5, 0.5);
      eShadow.alpha = enemy.phase === 'dead' ? Math.max(0, (enemy.deathAnimTicks / 26) * 0.4) : 0.46;
      eShadow.position.set(Math.round(enemy.x), Math.round(enemy.y - 2));
      eShadow.zIndex = Math.round(enemy.y - 1);
      this.ySortLayer.addChild(eShadow);

      const sample = this.animator.sample('corvette_crawler', stateKey, tracker.elapsed);
      if (sample) {
        const s = new Sprite(sample.texture);
        s.anchor.set(sample.clip.anchor[0], sample.clip.anchor[1]);
        // Subtle 1px coil tremble during telegraph so attack windup is unmistakable
        const jitterX = enemy.phase === 'telegraph' ? (snapshot.tick % 2 === 0 ? -1 : 1) : 0;
        const lungeY = enemy.phase === 'attack' ? -2 : 0;
        s.position.set(Math.round(enemy.x + jitterX), Math.round(enemy.y + lungeY));
        s.scale.set(sample.clip.flipX ? -1 : 1, 1);
        s.zIndex = Math.round(enemy.y);

        if (enemy.phase === 'dead') {
          s.alpha = Math.max(0, enemy.deathAnimTicks / 26);
          if (Math.floor(enemy.deathAnimTicks / 3) % 2 === 0) s.filters = [this.whiteFlashFilter];
        } else if (enemy.hitFlashTicks > 0) {
          s.filters = [this.whiteFlashFilter];
        } else if (enemy.telegraphFlash) {
          s.tint = 0xff6b5b;
        } else if (enemy.phase === 'stunned') {
          s.tint = 0x6be3eb;
        }
        this.ySortLayer.addChild(s);
      }

      if (enemy.phase !== 'dead' && enemy.hp < enemy.maxHp) {
        const barW = 28;
        const bx = Math.round(enemy.x - barW * 0.5);
        const by = Math.round(enemy.y - 46);
        this.debugGraphics.rect(bx - 1, by - 1, barW + 2, 5).fill(0x141828);
        const fillW = Math.max(1, Math.round((enemy.hp / enemy.maxHp) * barW));
        this.debugGraphics.rect(bx, by, fillW, 3).fill(0xd96c52);
      }
    }

    // 6) Projectiles
    for (const p of snapshot.projectiles) {
      const s = new Sprite(p.color === 'parried' ? this.projParriedTex : this.projBioTex);
      s.anchor.set(0.5, 0.5);
      s.position.set(Math.round(p.x), Math.round(p.y));
      s.zIndex = Math.round(p.y + 4);
      this.ySortLayer.addChild(s);
    }

    // 7) Separate Overlay VFX (96x96 Plasma Smear Slash, 48x48 Dash Dust)
    for (const vfx of snapshot.vfx) {
      const sample = this.animator.sample(vfx.entity, vfx.state, vfx.ageSeconds);
      if (!sample) continue;
      const s = new Sprite(sample.texture);
      s.anchor.set(0.5, 0.5);
      s.position.set(Math.round(vfx.x), Math.round(vfx.y - 20));
      s.scale.set(sample.clip.flipX ? -1 : 1, 1);
      if (vfx.tint) s.tint = vfx.tint;
      this.overlayLayer.addChild(s);
    }

    this.ySortLayer.sortChildren();

    if (snapshot.debug.showTexelGrid) {
      this.drawTexelGrid();
    }
    if (snapshot.debug.showHitboxes) {
      this.drawHitboxes(snapshot);
    }

    const audit = this.runPixelAudit();

    // Pass 1: Render 640x360 pixel world (nearest)
    renderer.render({
      container: this.worldStage,
      target: this.renderTexture,
      clear: true,
    });

    // Pass 2: Integer 4x nearest prescale into 2560x1440 linear texture (Sharp Bilinear)
    renderer.render({
      container: this.prescaleSprite,
      target: this.sharpTexture,
      clear: true,
    });

    return audit;
  }

  private drawTexelGrid(): void {
    const g = this.debugGraphics;
    for (let x = 0; x <= WORLD_WIDTH; x += TILE_SIZE) {
      g.moveTo(x, 0).lineTo(x, WORLD_HEIGHT).stroke({ width: 1, color: 0x6be3eb, alpha: 0.16 });
    }
    for (let y = WALL_TRIM_Y; y <= WORLD_HEIGHT; y += TILE_SIZE) {
      g.moveTo(0, y).lineTo(WORLD_WIDTH, y).stroke({ width: 1, color: 0x6be3eb, alpha: 0.16 });
    }
  }

  private drawHitboxes(snapshot: GoldenRoomSnapshot): void {
    const g = this.debugGraphics;
    const wb = snapshot.room.walkBounds;
    g.rect(wb.x, wb.y, wb.w, wb.h).stroke({ width: 1, color: 0x6be3eb, alpha: 0.4 });
    for (const pit of snapshot.room.pits) {
      g.rect(pit.x, pit.y, pit.w, pit.h).stroke({ width: 1, color: 0xe5c165, alpha: 0.7 });
    }

    const foot = getCaptainFootRect(snapshot.captain);
    const hurt = getCaptainHurtboxRect(snapshot.captain);
    g.rect(foot.x, foot.y, foot.w, foot.h).stroke({ width: 1, color: 0x6be3eb, alpha: 0.9 });
    g.rect(hurt.x, hurt.y, hurt.w, hurt.h).stroke({ width: 1, color: 0x75ccb8, alpha: 0.95 });
    if (snapshot.captain.activeAttackHitbox) {
      const a = snapshot.captain.activeAttackHitbox;
      g.rect(a.x, a.y, a.w, a.h).stroke({ width: 1, color: 0xf7b45c, alpha: 1 });
    }

    for (const enemy of snapshot.enemies) {
      if (enemy.phase === 'dead') continue;
      const eh = getEnemyHurtboxRect(enemy);
      g.rect(eh.x, eh.y, eh.w, eh.h).stroke({ width: 1, color: 0xd96c52, alpha: 0.95 });
      if (enemy.activeAttackHitbox) {
        const ea = enemy.activeAttackHitbox;
        g.rect(ea.x, ea.y, ea.w, ea.h).stroke({ width: 1, color: 0xff4444, alpha: 1 });
      }
    }

    for (const crate of snapshot.crates) {
      if (crate.broken) continue;
      const cr = getCrateRect(crate);
      g.rect(cr.x, cr.y, cr.w, cr.h).stroke({ width: 1, color: 0xb88a3b, alpha: 0.85 });
    }
  }

  private runPixelAudit(): PixelAuditReport {
    let mixels = 0;
    let rotatedSprites = 0;
    let checkedSprites = 0;

    const inspect = (container: Container): void => {
      for (const child of container.children) {
        if (child instanceof Sprite) {
          checkedSprites += 1;
          if (child.rotation !== 0) {
            rotatedSprites += 1;
            child.rotation = 0;
          }
          if (Math.abs(child.scale.x) !== 1 || child.scale.y !== 1) {
            mixels += 1;
            child.scale.set(child.scale.x < 0 ? -1 : 1, 1);
          }
          if (!Number.isInteger(child.x) || !Number.isInteger(child.y)) {
            mixels += 1;
            child.position.set(Math.round(child.x), Math.round(child.y));
          }
        }
      }
    };

    inspect(this.bgLayer);
    inspect(this.ySortLayer);
    inspect(this.overlayLayer);

    return { mixels, rotatedSprites, checkedSprites };
  }
}
