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

// Calmed V7 room tint (brings cargo deck floor to Luma ~59 so ivory Retro-Bot pops cleanly >= 35%)
const V7_ROOM_FLOOR_TINT = 0xa6b0be;

// Crisp 3x5 hand-crafted 1x1 pixel font bitmaps for Moonlighter-style floating numbers & [E] prompt
const PIXEL_GLYPHS: Record<string, string[]> = {
  '0': ['111', '101', '101', '101', '111'],
  '1': ['010', '110', '010', '010', '111'],
  '2': ['111', '001', '111', '100', '111'],
  '3': ['111', '001', '111', '001', '111'],
  '4': ['101', '101', '111', '001', '001'],
  '5': ['111', '100', '111', '001', '111'],
  '6': ['111', '100', '111', '101', '111'],
  '7': ['111', '001', '010', '010', '010'],
  '8': ['111', '101', '111', '101', '111'],
  '9': ['111', '101', '111', '001', '111'],
  '+': ['000', '010', '111', '010', '000'],
  'E': ['111', '100', '110', '100', '111'],
};

export interface PixelAuditReport {
  mixels: number;
  rotatedSprites: number;
  checkedSprites: number;
}

function createSubtleBehindGlowTexture(size = 36): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, 'rgba(130, 232, 204, 1)');
  grad.addColorStop(0.5, 'rgba(130, 232, 204, 0.32)');
  grad.addColorStop(1, 'rgba(130, 232, 204, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return Texture.from({ resource: canvas, scaleMode: 'nearest' });
}

function drawPixelRing(g: Graphics, cx: number, cy: number, radius: number, color: number, alpha: number): void {
  const r = Math.round(radius);
  if (r < 2) return;
  let x = r;
  let y = 0;
  let err = 1 - x;
  const plot = (px: number, py: number): void => {
    g.rect(px, py, 1, 1).fill({ color, alpha });
  };
  while (x >= y) {
    plot(cx + x, cy + y);
    plot(cx + y, cy + x);
    plot(cx - y, cy + x);
    plot(cx - x, cy + y);
    plot(cx - x, cy - y);
    plot(cx - y, cy - x);
    plot(cx + y, cy - x);
    plot(cx + x, cy - y);
    y += 1;
    if (err < 0) {
      err += 2 * y + 1;
    } else {
      x -= 1;
      err += 2 * (y - x + 1);
    }
  }
}

function drawPixelDisc(
  g: Graphics,
  cx: number,
  cy: number,
  radius: number,
  color: number,
  shadeColor?: number,
): void {
  const r = Math.round(radius);
  if (r < 1) return;
  const r2 = r * r;
  for (let dy = -r; dy <= r; dy++) {
    const span = Math.floor(Math.sqrt(Math.max(0, r2 - dy * dy)));
    if (span < 0) continue;
    g.rect(cx - span, cy + dy, span * 2 + 1, 1).fill(color);
    if (shadeColor !== undefined && dy >= Math.floor(r * 0.35)) {
      g.rect(cx - Math.max(0, span - 1), cy + dy, Math.max(1, span * 2 - 1), 1).fill(shadeColor);
    }
  }
}

function drawPixelString(g: Graphics, cx: number, y: number, str: string, color: number): void {
  const totalW = str.length * 4 - 1;
  const startX = Math.round(cx - totalW * 0.5);
  const startY = Math.round(y);
  const outline = 0x241b20;

  for (let i = 0; i < str.length; i++) {
    const glyph = PIXEL_GLYPHS[str[i]!] ?? PIXEL_GLYPHS['0']!;
    const gx = startX + i * 4;
    for (let row = 0; row < glyph.length; row++) {
      const line = glyph[row]!;
      for (let col = 0; col < line.length; col++) {
        if (line[col] !== '1') continue;
        const px = gx + col;
        const py = startY + row;
        g.rect(px - 1, py, 3, 1).fill(outline);
        g.rect(px, py - 1, 1, 3).fill(outline);
        g.rect(px + 1, py + 1, 1, 1).fill(outline);
      }
    }
  }

  for (let i = 0; i < str.length; i++) {
    const glyph = PIXEL_GLYPHS[str[i]!] ?? PIXEL_GLYPHS['0']!;
    const gx = startX + i * 4;
    for (let row = 0; row < glyph.length; row++) {
      const line = glyph[row]!;
      for (let col = 0; col < line.length; col++) {
        if (line[col] === '1') {
          g.rect(gx + col, startY + row, 1, 1).fill(color);
        }
      }
    }
  }
}

function drawInteractPromptBadge(g: Graphics, cx: number, cy: number, key: string): void {
  const x = Math.round(cx - 6);
  const y = Math.round(cy - 6);
  // Crisp warm cream Moonlighter keycap pill with dark-plum 1px outline & small bottom pointer
  g.rect(x - 1, y, 13, 11).fill(0x241b20);
  g.rect(x, y - 1, 11, 13).fill(0x241b20);
  g.rect(x, y, 11, 11).fill(0xf2e5cb);
  g.rect(x, y + 9, 11, 2).fill(0xcab792);
  // Little down caret pointer
  g.rect(cx - 2, y + 11, 5, 1).fill(0x241b20);
  g.rect(cx - 1, y + 12, 3, 1).fill(0x241b20);
  g.rect(cx - 1, y + 11, 3, 1).fill(0xcab792);
  // Crisp key glyph inside pill
  const glyph = PIXEL_GLYPHS[key] ?? PIXEL_GLYPHS['E']!;
  for (let row = 0; row < glyph.length; row++) {
    const line = glyph[row]!;
    for (let col = 0; col < line.length; col++) {
      if (line[col] === '1') {
        g.rect(x + 4 + col, y + 3 + row, 1, 1).fill(0x241b20);
      }
    }
  }
}

export class PixelWorldLayer {
  readonly renderTexture: RenderTexture;
  readonly sharpTexture: RenderTexture;
  readonly displaySprite: Sprite;
  private readonly prescaleSprite: Sprite;
  private readonly worldStage = new Container();
  private readonly bgLayer = new Container();
  private readonly floorFxGraphics = new Graphics();
  private readonly ySortLayer = new Container();
  private readonly overlayLayer = new Container();
  private readonly vfxPixelGraphics = new Graphics();
  private readonly debugGraphics = new Graphics();

  private readonly animator: SpriteAnimatorRegistry;
  private readonly bgSprite: Sprite;
  private readonly roomCanvas: HTMLCanvasElement;
  private readonly roomCtx: CanvasRenderingContext2D;
  private readonly captainShadowTex: Texture;
  private readonly mobShadowTex: Texture;
  private readonly crateShadowTex: Texture;
  private readonly relicShadowTex: Texture;
  private readonly behindGlowTex: Texture;
  private readonly doorHorizTex: Texture;
  private readonly doorVertTex: Texture;
  private readonly projBioTex: Texture;
  private readonly projParriedTex: Texture;
  private readonly whiteFlashFilter: ColorMatrixFilter;
  private readonly redFlashFilter: ColorMatrixFilter;

  private prodBgLoaded = false;
  private openDeckImg: HTMLImageElement | null = null;
  private pit9Img: HTMLImageElement | null = null;
  private readonly wallPlugImgs: Partial<Record<'north' | 'south' | 'west' | 'east', HTMLImageElement>> = {};
  private readonly propTextures = new Map<string, Texture>();
  private lastComposedRoomKey = '';
  private captainAnimKey = '';
  private captainAnimElapsed = 0;
  private readonly enemyAnimState = new Map<string, { key: string; elapsed: number }>();

  constructor(animator: SpriteAnimatorRegistry, roomSnapshot: GoldenRoomSnapshot) {
    this.animator = animator;

    this.renderTexture = RenderTexture.create({
      width: WORLD_WIDTH,
      height: WORLD_HEIGHT,
      scaleMode: 'nearest',
      antialias: false,
      resolution: 1,
    });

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
    this.worldStage.addChild(
      this.bgLayer,
      this.floorFxGraphics,
      this.ySortLayer,
      this.overlayLayer,
      this.vfxPixelGraphics,
      this.debugGraphics,
    );

    this.roomCanvas = document.createElement('canvas');
    this.roomCanvas.width = WORLD_WIDTH;
    this.roomCanvas.height = WORLD_HEIGHT;
    this.roomCtx = this.roomCanvas.getContext('2d')!;
    this.roomCtx.imageSmoothingEnabled = false;
    const fallbackCanvas = generateGoldenRoomBackground(roomSnapshot.room);
    this.roomCtx.drawImage(fallbackCanvas, 0, 0);

    const bgTex = Texture.from({ resource: this.roomCanvas, scaleMode: 'nearest' });
    this.bgSprite = new Sprite(bgTex);
    this.bgSprite.position.set(0, 0);
    this.bgSprite.tint = V7_ROOM_FLOOR_TINT;
    this.bgLayer.addChild(this.bgSprite);
    void this.loadDungeonRoomAssets();

    this.captainShadowTex = Texture.from({ resource: generateOvalShadowCanvas(18, 7), scaleMode: 'nearest' });
    this.mobShadowTex = Texture.from({ resource: generateOvalShadowCanvas(18, 6), scaleMode: 'nearest' });
    this.crateShadowTex = Texture.from({ resource: generateOvalShadowCanvas(26, 9), scaleMode: 'nearest' });
    this.relicShadowTex = Texture.from({ resource: generateOvalShadowCanvas(12, 5), scaleMode: 'nearest' });
    this.behindGlowTex = createSubtleBehindGlowTexture(36);
    this.doorHorizTex = Texture.from({ resource: generateDoorFrameCanvas('horizontal'), scaleMode: 'nearest' });
    this.doorVertTex = Texture.from({ resource: generateDoorFrameCanvas('vertical'), scaleMode: 'nearest' });
    this.projBioTex = Texture.from({ resource: generateProjectileCanvas('bio'), scaleMode: 'nearest' });
    this.projParriedTex = Texture.from({ resource: generateProjectileCanvas('parried'), scaleMode: 'nearest' });

    this.whiteFlashFilter = new ColorMatrixFilter();
    this.whiteFlashFilter.matrix = [
      0, 0, 0, 0, 1,
      0, 0, 0, 0, 1,
      0, 0, 0, 0, 1,
      0, 0, 0, 1, 0,
    ];

    this.redFlashFilter = new ColorMatrixFilter();
    this.redFlashFilter.matrix = [
      0, 0, 0, 0, 1,
      0, 0, 0, 0, 0.14,
      0, 0, 0, 0, 0.14,
      0, 0, 0, 1, 0,
    ];
  }

  private loadImage(url: string): Promise<HTMLImageElement | null> {
    return new Promise((resolve) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = () => resolve(null);
      el.src = url;
    });
  }

  private async loadDungeonRoomAssets(): Promise<void> {
    const [openImg, fallbackImg, pit9, plugN, plugS, plugW, plugE] = await Promise.all([
      this.loadImage('/assets/prod/sector1_open_deck_bg.png'),
      this.loadImage('/assets/prod/sector1_cargo_deck_bg.png'),
      this.loadImage('/assets/prod/props/pit_9slice.png'),
      this.loadImage('/assets/prod/props/wall_plug_n.png'),
      this.loadImage('/assets/prod/props/wall_plug_s.png'),
      this.loadImage('/assets/prod/props/wall_plug_w.png'),
      this.loadImage('/assets/prod/props/wall_plug_e.png'),
    ]);
    this.openDeckImg = openImg ?? fallbackImg;
    this.pit9Img = pit9;
    if (plugN) this.wallPlugImgs.north = plugN;
    if (plugS) this.wallPlugImgs.south = plugS;
    if (plugW) this.wallPlugImgs.west = plugW;
    if (plugE) this.wallPlugImgs.east = plugE;
    if (this.openDeckImg) {
      this.prodBgLoaded = true;
      this.lastComposedRoomKey = '';
    }

    const propList: Array<[string, string]> = [
      ['heal_spring', '/assets/prod/props/heal_spring.png'],
      ['wreck_terminal', '/assets/prod/props/wreck_terminal.png'],
      ['floor_hatch_closed', '/assets/prod/props/floor_hatch_closed.png'],
      ['floor_hatch_open', '/assets/prod/props/floor_hatch_open.png'],
      ['return_grapple', '/assets/prod/props/return_grapple.png'],
      ['door_seal_h', '/assets/prod/props/door_seal_h.png'],
      ['door_seal_v', '/assets/prod/props/door_seal_v.png'],
      ['door_boss_h', '/assets/prod/props/door_boss_h.png'],
      ['door_boss_v', '/assets/prod/props/door_boss_v.png'],
      ['pit_sparkle', '/assets/prod/props/pit_sparkle.png'],
    ];
    await Promise.all(
      propList.map(async ([key, url]) => {
        const img = await this.loadImage(url);
        if (img) {
          this.propTextures.set(key, Texture.from({ resource: img, scaleMode: 'nearest' }));
        }
      }),
    );
  }

  private drawModularPitOnRoomCanvas(pit: { x: number; y: number; w: number; h: number }): void {
    const ctx = this.roomCtx;
    const p9 = this.pit9Img;
    const ox = Math.round(pit.x - 8);
    const oy = Math.round(pit.y - 8);
    const ow = Math.round(pit.w + 16);
    const oh = Math.round(pit.h + 16);

    if (!p9) {
      ctx.fillStyle = '#111622';
      ctx.fillRect(pit.x, pit.y, pit.w, pit.h);
      return;
    }

    // Fill abyss interior at crisp 1x1 tile steps (zero stretching!)
    for (let y = oy + 16; y < oy + oh - 16; y += 16) {
      const sh = Math.min(16, oy + oh - 16 - y);
      for (let x = ox + 16; x < ox + ow - 16; x += 16) {
        const sw = Math.min(16, ox + ow - 16 - x);
        ctx.drawImage(p9, 16, 16, sw, sh, x, y, sw, sh);
      }
    }
    // Top & bottom beveled rims
    for (let x = ox + 16; x < ox + ow - 16; x += 16) {
      const sw = Math.min(16, ox + ow - 16 - x);
      ctx.drawImage(p9, 16, 0, sw, 16, x, oy, sw, 16);
      ctx.drawImage(p9, 16, 32, sw, 16, x, oy + oh - 16, sw, 16);
    }
    // Left & right beveled rims
    for (let y = oy + 16; y < oy + oh - 16; y += 16) {
      const sh = Math.min(16, oy + oh - 16 - y);
      ctx.drawImage(p9, 0, 16, 16, sh, ox, y, 16, sh);
      ctx.drawImage(p9, 32, 16, 16, sh, ox + ow - 16, y, 16, sh);
    }
    // 4 chamfered armored corners
    ctx.drawImage(p9, 0, 0, 16, 16, ox, oy, 16, 16);
    ctx.drawImage(p9, 32, 0, 16, 16, ox + ow - 16, oy, 16, 16);
    ctx.drawImage(p9, 0, 32, 16, 16, ox, oy + oh - 16, 16, 16);
    ctx.drawImage(p9, 32, 32, 16, 16, ox + ow - 16, oy + oh - 16, 16, 16);
  }

  private ensureRoomBackgroundComposed(snapshot: GoldenRoomSnapshot): void {
    const node = snapshot.floor.rooms[snapshot.floor.currentRoomId];
    if (!node) return;
    const key = `${snapshot.floor.seed}:${snapshot.floor.floor}:${node.id}:${this.prodBgLoaded ? 1 : 0}`;
    if (key === this.lastComposedRoomKey) return;
    this.lastComposedRoomKey = key;

    this.roomCtx.imageSmoothingEnabled = false;
    if (this.openDeckImg) {
      this.roomCtx.drawImage(this.openDeckImg, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);
      // Seal inactive doorways seamlessly with solid Sector-1 ship hull wall segments!
      if (!node.doors.north && this.wallPlugImgs.north) {
        this.roomCtx.drawImage(this.wallPlugImgs.north, 282, 12);
      }
      if (!node.doors.south && this.wallPlugImgs.south) {
        this.roomCtx.drawImage(this.wallPlugImgs.south, 282, 308);
      }
      if (!node.doors.west && this.wallPlugImgs.west) {
        this.roomCtx.drawImage(this.wallPlugImgs.west, 12, 136);
      }
      if (!node.doors.east && this.wallPlugImgs.east) {
        this.roomCtx.drawImage(this.wallPlugImgs.east, 574, 136);
      }
      // Stamp every modular pit for this room template at exact 1x1 pixel resolution!
      for (const pit of snapshot.room.pits) {
        this.drawModularPitOnRoomCanvas(pit);
      }
    } else {
      const fb = generateGoldenRoomBackground(snapshot.room);
      this.roomCtx.drawImage(fb, 0, 0);
    }

    this.bgSprite.texture.source.update();
    this.bgSprite.tint =
      node.floorTheme === 'sector2_teaser'
        ? 0x9aa2cc
        : node.floorTheme === 'subdeck'
          ? 0x7e8ea8
          : V7_ROOM_FLOOR_TINT;
  }

  render(renderer: Renderer, snapshot: GoldenRoomSnapshot, dtSeconds: number): PixelAuditReport {
    const animDt = snapshot.hitStopTicks > 0 || snapshot.activeModal !== 'none' ? 0 : dtSeconds;

    this.animator.setCaptainArmor(snapshot.captain.armorId);
    this.ensureRoomBackgroundComposed(snapshot);

    this.floorFxGraphics.clear();
    this.ySortLayer.removeChildren();
    this.overlayLayer.removeChildren();
    this.vfxPixelGraphics.clear();
    this.debugGraphics.clear();

    this.worldStage.position.set(
      Math.round(snapshot.shakeOffsetX),
      Math.round(snapshot.shakeOffsetY),
    );

    const currNode = snapshot.floor.rooms[snapshot.floor.currentRoomId];

    // 1) Fallback door frames only when prod room background isn't loaded
    if (!this.prodBgLoaded) {
      for (const door of snapshot.room.doors) {
        if (currNode && !currNode.doors[door.id]) continue;
        const sprite = new Sprite(door.orientation === 'horizontal' ? this.doorHorizTex : this.doorVertTex);
        sprite.position.set(Math.round(door.x), Math.round(door.y));
        sprite.zIndex = door.id === 'south' ? WORLD_HEIGHT + 5 : Math.round(door.y + door.h);
        this.ySortLayer.addChild(sprite);
      }
    }

    // 1b) Active Airlock Combat Seals & Boss-Chamber Warning Seals
    if (currNode) {
      const doorCenters: Record<'north' | 'south' | 'west' | 'east', { x: number; y: number; horiz: boolean; z: number }> = {
        north: { x: 320, y: 69, horiz: true, z: 72 },
        south: { x: 320, y: 314, horiz: true, z: WORLD_HEIGHT + 4 },
        west: { x: 64, y: 188, horiz: false, z: 192 },
        east: { x: 576, y: 188, horiz: false, z: 192 },
      };
      for (const dir of ['north', 'south', 'west', 'east'] as const) {
        if (!currNode.doors[dir]) continue;
        const pos = doorCenters[dir];
        const isBossDoor = currNode.isBossRoomDoor[dir];
        if (snapshot.floor.doorsLocked) {
          const sealTex = this.propTextures.get(pos.horiz ? 'door_seal_h' : 'door_seal_v');
          if (sealTex) {
            const sp = new Sprite(sealTex);
            sp.anchor.set(0.5, 0.5);
            sp.position.set(pos.x, pos.y);
            sp.alpha = 0.86 + Math.sin(snapshot.tick * 0.22) * 0.14;
            sp.zIndex = pos.z;
            this.ySortLayer.addChild(sp);
          }
        } else if (isBossDoor) {
          const bossTex = this.propTextures.get(pos.horiz ? 'door_boss_h' : 'door_boss_v');
          if (bossTex) {
            const sp = new Sprite(bossTex);
            sp.anchor.set(0.5, 0.5);
            const ox = dir === 'west' ? -18 : dir === 'east' ? 18 : 0;
            const oy = dir === 'north' ? -10 : dir === 'south' ? 10 : 0;
            sp.position.set(pos.x + ox, pos.y + oy);
            sp.alpha = 0.94;
            sp.zIndex = pos.z;
            this.ySortLayer.addChild(sp);
          }
        }
      }

      // 1c) Secret Chasm 1.5 s Shimmer Sparkles (Invariant 5!)
      if (currNode.secretPitIndex !== null && currNode.secretShimmerTicks > 0) {
        const sPit = snapshot.room.pits[currNode.secretPitIndex];
        const sparkTex = this.propTextures.get('pit_sparkle');
        if (sPit && sparkTex) {
          const sp = new Sprite(sparkTex);
          sp.anchor.set(0.5, 0.5);
          const bobY = Math.round(Math.sin(snapshot.tick * 0.28) * 2);
          sp.position.set(Math.round(sPit.x + sPit.w * 0.5), Math.round(sPit.y + sPit.h * 0.5 + bobY));
          sp.alpha = Math.min(1, currNode.secretShimmerTicks / 24) * (0.72 + Math.sin(snapshot.tick * 0.45) * 0.28);
          sp.zIndex = 60;
          this.ySortLayer.addChild(sp);
        }
      }
    }

    // 1d) Interactive Sector-1 Room Props (Healing Spring, Echo-Log Terminal, Deck Hatch, Return Grapple)
    for (const prop of snapshot.props) {
      const texKey =
        prop.kind === 'floor_hatch'
          ? prop.unlocked
            ? 'floor_hatch_open'
            : 'floor_hatch_closed'
          : prop.kind;
      const tex = this.propTextures.get(texKey);
      if (!tex) continue;
      const sp = new Sprite(tex);
      if (prop.kind === 'wreck_terminal' || prop.kind === 'return_grapple') {
        sp.anchor.set(0.5, 0.85);
        sp.position.set(Math.round(prop.x), Math.round(prop.y));
        sp.zIndex = Math.round(prop.y);
      } else {
        // Floor pads (heal_spring, floor_hatch) sit cleanly under Captain feet!
        sp.anchor.set(0.5, 0.5);
        sp.position.set(Math.round(prop.x), Math.round(prop.y));
        sp.zIndex = 12;
      }
      this.ySortLayer.addChild(sp);
    }

    // 2) Openable Moonlighter Salvage Chests (closed -> [E] -> open!)
    for (const crate of snapshot.crates) {
      const shadow = new Sprite(this.crateShadowTex);
      shadow.anchor.set(0.5, 0.5);
      shadow.alpha = 0.42;
      shadow.position.set(Math.round(crate.x), Math.round(crate.y - 1));
      shadow.zIndex = Math.round(crate.y - 1);
      this.ySortLayer.addChild(shadow);

      const stateName = crate.opened ? 'open' : 'closed';
      const sample = this.animator.sample('cargo_crate', stateName, 0);
      if (sample) {
        const s = new Sprite(sample.texture);
        s.anchor.set(sample.clip.anchor[0], sample.clip.anchor[1]);
        const openPopY = crate.openingTicks > 10 ? -2 : crate.openingTicks > 5 ? -1 : 0;
        s.position.set(Math.round(crate.x), Math.round(crate.y + openPopY));
        s.zIndex = Math.round(crate.y);
        if (crate.openingTicks > 12) s.filters = [this.whiteFlashFilter];
        this.ySortLayer.addChild(s);
      }
    }

    // 3) Relic Loots
    for (const loot of snapshot.loots) {
      const shadow = new Sprite(this.relicShadowTex);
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

    // 4) Captain (V7.1 Retro Ceramic Salvage Robot · exact phase-locked animations!)
    const cap = snapshot.captain;
    const isFalling = cap.action === 'fall' && cap.fallTicks > 0;

    if (!isFalling && snapshot.debug.showLightLayer) {
      const behindGlow = new Sprite(this.behindGlowTex);
      behindGlow.anchor.set(0.5, 0.5);
      behindGlow.alpha = 0.08;
      behindGlow.position.set(Math.round(cap.x), Math.round(cap.y - 16));
      behindGlow.zIndex = Math.round(cap.y - 2);
      this.ySortLayer.addChild(behindGlow);
    }

    if (!isFalling) {
      const capShadow = new Sprite(this.captainShadowTex);
      capShadow.anchor.set(0.5, 0.5);
      capShadow.alpha = cap.action === 'dash' ? 0.26 : 0.44;
      capShadow.position.set(Math.round(cap.x), Math.round(cap.y - 1));
      capShadow.zIndex = Math.round(cap.y - 1);
      this.ySortLayer.addChild(capShadow);
    }

    // Resolve exact Captain sprite sample (phase-locked for attack/roll/stim/fall -> ZERO desync!)
    let capSample: ReturnType<SpriteAnimatorRegistry['sampleFrame']> | ReturnType<SpriteAnimatorRegistry['sample']> = null;
    if (isFalling) {
      // Tumble head-over-heels using tucked somersault frames 2 & 3 while dropping into chasm!
      const fallFrame = Math.floor((cap.fallTotalTicks - cap.fallTicks) / 5) % 2 === 0 ? 2 : 3;
      const fallKey = cap.facing === 'left' ? 'dash_left' : 'dash_right';
      capSample = this.animator.sampleFrame('captain', fallKey, fallFrame);
    } else if (cap.action === 'attack' && cap.attackTicks > 0) {
      const isHeavy = cap.weaponId === 'grav_greatsword';
      const stateKey = `${isHeavy ? 'attack_heavy' : 'attack_light'}_${cap.facing}`;
      const elapsed = cap.attackDuration - cap.attackTicks;
      let frameIdx = 0;
      if (isHeavy) {
        const isSide = cap.facing === 'right' || cap.facing === 'left';
        if (isSide) {
          // 5-frame weighty overhead slam: 0=High Windup, 1=Mid-Slam Arc, 2=Low Impact Slam, 3=Strained Drag, 4=Ready
          if (cap.attackSubPhase === 'windup') {
            frameIdx = 0;
          } else if (cap.attackSubPhase === 'active') {
            const at = (elapsed - cap.attackWindupTicks) / Math.max(1, cap.attackActiveEndTicks - cap.attackWindupTicks);
            frameIdx = at < 0.55 ? 1 : 2;
          } else {
            const rt = (elapsed - cap.attackActiveEndTicks) / Math.max(1, cap.attackDuration - cap.attackActiveEndTicks);
            frameIdx = rt < 0.36 ? 2 : rt < 0.74 ? 3 : 4;
          }
        } else {
          // 4-frame directional down/up heavy sweep: 0=Shoulder Windup, 1=Full Sweeping Arc, 2=Low Follow-Through, 3=Recovery
          if (cap.attackSubPhase === 'windup') {
            frameIdx = 0;
          } else if (cap.attackSubPhase === 'active') {
            frameIdx = 1;
          } else {
            const rt = (elapsed - cap.attackActiveEndTicks) / Math.max(1, cap.attackDuration - cap.attackActiveEndTicks);
            frameIdx = rt < 0.58 ? 2 : 3;
          }
        }
      } else {
        // 4-frame Glowing Plasma Saber strictly locked to Windup (0) -> Active (1-2) -> Recovery (3)
        if (cap.attackSubPhase === 'windup') {
          frameIdx = 0;
        } else if (cap.attackSubPhase === 'active') {
          const at = (elapsed - cap.attackWindupTicks) / Math.max(1, cap.attackActiveEndTicks - cap.attackWindupTicks);
          frameIdx = at < 0.5 ? 1 : 2;
        } else {
          frameIdx = 3;
        }
      }
      capSample = this.animator.sampleFrame('captain', stateKey, frameIdx);
      this.captainAnimKey = `${stateKey}:${cap.attackId}`;
      this.captainAnimElapsed = 0;
    } else if (cap.action === 'dash' && cap.dashTicks > 0) {
      const progress = 1 - cap.dashTicks / Math.max(1, cap.dashTotalTicks);
      const rollFrame = Math.min(5, Math.floor(progress * 6));
      const rollState = cap.dashDirX < -0.1 ? 'dash_left' : 'dash_right';
      capSample = this.animator.sampleFrame('captain', rollState, rollFrame);
      this.captainAnimKey = 'dash';
      this.captainAnimElapsed = 0;
    } else if (cap.action === 'stim' && cap.stimTicks > 0) {
      const progress = 1 - cap.stimTicks / Math.max(1, cap.stimTotalTicks);
      const stimFrame = Math.min(3, Math.floor(progress * 4));
      const stimState = cap.facing === 'left' ? 'stim_left' : 'stim_right';
      capSample = this.animator.sampleFrame('captain', stimState, stimFrame);
      this.captainAnimKey = 'stim';
      this.captainAnimElapsed = 0;
    } else {
      const capActionPrefix = cap.shieldHeld || cap.action === 'shield' ? 'block' : cap.action;
      const capStateKey = `${capActionPrefix}_${cap.facing}`;
      if (capStateKey !== this.captainAnimKey) {
        this.captainAnimKey = capStateKey;
        this.captainAnimElapsed = 0;
      } else {
        this.captainAnimElapsed += animDt;
      }
      capSample = this.animator.sample('captain', capStateKey, this.captainAnimElapsed);
    }

    if (capSample) {
      const s = new Sprite(capSample.texture);
      s.anchor.set(capSample.clip.anchor[0], capSample.clip.anchor[1]);
      if (isFalling) {
        const progress = 1 - cap.fallTicks / Math.max(1, cap.fallTotalTicks);
        const dropY = Math.round(progress * progress * 34);
        const fade = Math.max(0, 1 - Math.max(0, progress - 0.35) / 0.65);
        const darkC = Math.round(255 * Math.max(0.18, 1 - progress * 0.85));
        s.position.set(Math.round(cap.x), Math.round(cap.y + dropY));
        s.scale.set(capSample.clip.flipX ? -1 : 1, 1);
        s.tint = (darkC << 16) | (darkC << 8) | darkC;
        s.alpha = fade;
        s.zIndex = Math.round(cap.y - 20);
      } else {
        const windupBackX =
          cap.weaponId === 'grav_greatsword' && cap.attackSubPhase === 'windup'
            ? (cap.facing === 'right' ? -2 : cap.facing === 'left' ? 2 : 0)
            : 0;
        s.position.set(Math.round(cap.x + windupBackX), Math.round(cap.y));
        s.scale.set(capSample.clip.flipX ? -1 : 1, 1);
        s.zIndex = Math.round(cap.y);
        if (cap.hitFlashTicks > 0) {
          s.filters = [this.redFlashFilter];
        } else if (cap.parryFlashTicks > 6) {
          s.filters = [this.whiteFlashFilter];
        } else if (cap.iFrameTicks > 0 && cap.action !== 'dash' && Math.floor(cap.iFrameTicks / 3) % 2 === 0) {
          s.alpha = 0.55;
        }
      }
      this.ySortLayer.addChild(s);
    }

    // 4-Way Directional Matte Flat-Pixel Energy Shield (ZERO body clipping on all 4 directions!)
    if (cap.shieldHeld && !isFalling) {
      const shieldState = `vfx_energy_shield_${cap.facing}`;
      const shieldFrame =
        cap.parryFlashTicks > 0
          ? 2
          : cap.shieldActiveTicks < 4
            ? 0
            : 1;
      const shieldSample = this.animator.sampleFrame('captain', shieldState, shieldFrame);
      if (shieldSample) {
        const sh = new Sprite(shieldSample.texture);
        sh.anchor.set(0.5, 0.5);
        let offsetX = 0;
        let offsetY = -15;
        let zOff = 2;
        if (cap.facing === 'right') {
          offsetX = 17;
          offsetY = -15;
          zOff = 2;
        } else if (cap.facing === 'left') {
          offsetX = -17;
          offsetY = -15;
          zOff = 2;
        } else if (cap.facing === 'down') {
          offsetX = 0;
          offsetY = 1;
          zOff = 4;
        } else {
          // facing === 'up': shield arc sits cleanly behind/above the ceramic dome & antenna!
          offsetX = 0;
          offsetY = -35;
          zOff = -2;
        }
        sh.position.set(Math.round(cap.x + offsetX), Math.round(cap.y + offsetY));
        sh.scale.set(shieldSample.clip.flipX ? -1 : 1, 1);
        sh.alpha = shieldSample.clip.isRealPng ? 1 : (cap.parryWindowTicks > 0 ? 0.85 : 0.62);
        sh.zIndex = Math.round(cap.y + zOff);
        this.ySortLayer.addChild(sh);
      }
    }

    // 5) Enemies (Sector-1 Bio-Core Crab-Drone · 20px in 32x32 + 2-Step Signal-Red Impact Flash!)
    for (const enemy of snapshot.enemies) {
      if (enemy.archetype === 'phase_stalker' && enemy.phase === 'phase_telegraph') {
        const progress = 1 - enemy.phaseTicks / Math.max(1, enemy.telegraphTotalTicks);
        const outerR = Math.round(24 - progress * 10);
        const innerR = Math.round(6 + progress * 7);
        const pulseAlpha = 0.55 + (snapshot.tick % 4 < 2 ? 0.3 : 0);

        this.floorFxGraphics
          .ellipse(Math.round(enemy.targetX), Math.round(enemy.targetY - 3), outerR, Math.round(outerR * 0.58))
          .stroke({ width: 1, color: 0x6be3eb, alpha: pulseAlpha });
        this.floorFxGraphics
          .ellipse(Math.round(enemy.targetX), Math.round(enemy.targetY - 3), innerR, Math.round(innerR * 0.58))
          .fill({ color: 0x2ca6b5, alpha: 0.25 + progress * 0.25 });
        continue;
      }

      if (enemy.archetype === 'phase_stalker' && enemy.phase === 'phase_vanish') {
        const fade = Math.max(0.15, enemy.phaseTicks / 24);
        this.floorFxGraphics
          .ellipse(Math.round(enemy.x), Math.round(enemy.y - 3), Math.round(12 * fade), Math.round(5 * fade))
          .fill({ color: 0x2ca6b5, alpha: 0.4 * fade });
        continue;
      }

      const animPhase =
        enemy.phase === 'dead'
          ? 'death'
          : enemy.phase === 'plant_telegraph'
            ? 'telegraph'
            : enemy.phase === 'lunge'
              ? 'attack'
              : enemy.phase === 'recover' && enemy.archetype === 'phase_stalker'
                ? 'recover'
                : enemy.phase === 'stalk'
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

      const eShadow = new Sprite(enemy.archetype === 'crawler' ? this.mobShadowTex : this.captainShadowTex);
      eShadow.anchor.set(0.5, 0.5);
      eShadow.alpha = enemy.phase === 'dead' ? 0.2 : 0.42;
      eShadow.position.set(Math.round(enemy.x), Math.round(enemy.y - 1));
      eShadow.zIndex = Math.round(enemy.y - 1);
      this.ySortLayer.addChild(eShadow);

      const sample = this.animator.sample(enemy.typeId, stateKey, tracker.elapsed);
      if (sample) {
        const s = new Sprite(sample.texture);
        s.anchor.set(sample.clip.anchor[0], sample.clip.anchor[1]);
        const jitterX = enemy.phase === 'plant_telegraph' ? (snapshot.tick % 2 === 0 ? -1 : 1) : 0;
        const plantY = enemy.phase === 'plant_telegraph' ? 1 : 0;
        s.position.set(Math.round(enemy.x + jitterX), Math.round(enemy.y + plantY));
        s.scale.set(sample.clip.flipX ? -1 : 1, 1);
        s.zIndex = Math.round(enemy.y);

        if (enemy.phase === 'dead') {
          s.filters = [enemy.deathAnimTicks > 2 ? this.whiteFlashFilter : this.redFlashFilter];
        } else if (enemy.hitFlashTicks > 0) {
          s.filters = [enemy.hitFlashTicks >= 6 ? this.whiteFlashFilter : this.redFlashFilter];
        } else if (enemy.telegraphFlash) {
          s.tint = 0xff6b5b;
        } else if (enemy.phase === 'stunned') {
          s.tint = 0x6be3eb;
        }
        this.ySortLayer.addChild(s);
      }

      // Authentic sleek Moonlighter mini HP bar: warm tan empty track + yellow damage trail + coral fill + mint end-pips (ZERO ugly black box!)
      if (enemy.phase !== 'dead' && enemy.hp < enemy.maxHp) {
        const barW = 18;
        const bx = Math.round(enemy.x - barW * 0.5);
        const by = Math.round(enemy.y - (enemy.archetype === 'crawler' ? 24 : 34));
        const trailW = Math.max(0, Math.round((enemy.displayHp / enemy.maxHp) * barW));
        const fillW = Math.max(1, Math.round((enemy.hp / enemy.maxHp) * barW));

        // Subtle soft ground shadow line below bar
        this.vfxPixelGraphics.rect(bx, by + 2, barW, 1).fill({ color: 0x16141c, alpha: 0.55 });
        // Warm Moonlighter parchment-tan empty track
        this.vfxPixelGraphics.rect(bx, by, barW, 2).fill({ color: 0xb7a685, alpha: 0.72 });
        // Smooth yellow damage trail
        if (trailW > fillW) {
          this.vfxPixelGraphics.rect(bx, by, trailW, 2).fill(0xf4c752);
        }
        // Flat vibrant coral HP fill
        this.vfxPixelGraphics.rect(bx, by, fillW, 2).fill(0xf44f3a);
        // Tiny 1px bio-mint end-pips (matching Moonlighter's boss bar accent!)
        this.vfxPixelGraphics.rect(bx - 1, by, 1, 2).fill(0x52c9a6);
        this.vfxPixelGraphics.rect(bx + barW, by, 1, 2).fill(0x52c9a6);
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

    // 7) Matte Flat-Pixel Slash, Follow-Captain Shield-Break Shards & Dust Overlays
    for (const vfx of snapshot.vfx) {
      const sample = this.animator.sample(vfx.entity, vfx.state, vfx.ageSeconds);
      if (!sample) continue;
      const s = new Sprite(sample.texture);
      s.anchor.set(0.5, 0.5);
      const isGroundDust = vfx.state === 'foot_dust_overlay' || vfx.state === 'dash_dust_overlay';
      const isShieldBreak = vfx.state.startsWith('vfx_shield_break');
      const drawX = vfx.followCaptainOffset ? cap.x + vfx.followCaptainOffset.x : vfx.x;
      const drawY = vfx.followCaptainOffset
        ? cap.y + vfx.followCaptainOffset.y
        : isGroundDust
          ? vfx.y - 4
          : vfx.y - 15;
      s.position.set(Math.round(drawX), Math.round(drawY));
      s.scale.set(sample.clip.flipX ? -1 : 1, 1);
      if (vfx.tint) s.tint = vfx.tint;
      if (isShieldBreak) {
        const lifeT = vfx.ageSeconds / Math.max(0.01, vfx.durationSeconds);
        s.alpha = Math.max(0, 1 - lifeT);
      }
      if (isGroundDust) {
        s.zIndex = Math.round(drawY - 1);
        this.ySortLayer.addChild(s);
      } else {
        this.overlayLayer.addChild(s);
      }
    }

    // 8) V7.1 Crisp 1x1 Impact Rings, Smoke-Puff Death, Rising Heal '+' Particles, Numbers & [E] Chest Prompt!
    for (const puff of snapshot.smokePuffs) {
      const t = puff.ageTicks / Math.max(1, puff.maxTicks);
      const rad = t < 0.22 ? puff.maxRadius * (0.45 + (t / 0.22) * 0.55) : puff.maxRadius * (1 - (t - 0.22) / 0.78);
      if (rad >= 1) {
        drawPixelDisc(this.vfxPixelGraphics, Math.round(puff.x), Math.round(puff.y), rad, puff.color, 0xc7bea9);
      }
    }

    for (const ring of snapshot.impactRings) {
      const t = ring.ageTicks / Math.max(1, ring.maxTicks);
      const r = 3 + t * (ring.maxRadius - 3);
      const alpha = t < 0.65 ? 0.95 : Math.max(0.25, 1 - (t - 0.65) / 0.35);
      drawPixelRing(this.vfxPixelGraphics, Math.round(ring.x), Math.round(ring.y), r, ring.color, alpha);
      if (ring.withPuff && ring.ageTicks < 4) {
        const puffR = Math.max(2, 6 - ring.ageTicks);
        drawPixelDisc(this.vfxPixelGraphics, Math.round(ring.x), Math.round(ring.y), puffR, 0xfffdf8);
      }
    }

    // Crisp 3x3 rising bio-mint '+' heal sparkles when injecting Stim [R]
    for (const hp of snapshot.healParticles) {
      const hx = Math.round(hp.x);
      const hy = Math.round(hp.y);
      this.vfxPixelGraphics.rect(hx - 1, hy, 3, 1).fill(0x6be8c4);
      this.vfxPixelGraphics.rect(hx, hy - 1, 1, 3).fill(0x6be8c4);
      this.vfxPixelGraphics.rect(hx, hy, 1, 1).fill(0xfffdf8);
    }

    for (const dn of snapshot.damageNumbers) {
      const col = dn.isHeal ? 0x6be8c4 : dn.isCrit ? 0xffe08c : 0xff9c3b;
      const text = dn.isHeal ? `+${Math.round(dn.value)}` : String(Math.round(dn.value));
      drawPixelString(this.vfxPixelGraphics, Math.round(dn.x), Math.round(dn.y), text, col);
    }

    // Max 1 crisp [E] interaction prompt floating gently over nearest unopened chest!
    if (snapshot.interactPrompt && snapshot.activeModal === 'none') {
      const bob = Math.floor(snapshot.tick / 18) % 2 === 0 ? 0 : -1;
      drawInteractPromptBadge(
        this.vfxPixelGraphics,
        Math.round(snapshot.interactPrompt.x),
        Math.round(snapshot.interactPrompt.y + bob),
        snapshot.interactPrompt.key,
      );
    }

    // Snappy airlock room-to-room transition fade (0.23 s)
    if (snapshot.floor.transitionTicks > 0) {
      const t = snapshot.floor.transitionTicks / Math.max(1, snapshot.floor.transitionTotalTicks);
      const fadeAlpha = t > 0.55 ? 0.88 : (t / 0.55) * 0.88;
      this.vfxPixelGraphics.rect(0, 0, WORLD_WIDTH, WORLD_HEIGHT).fill({ color: 0x090c14, alpha: fadeAlpha });
    }

    this.ySortLayer.sortChildren();

    if (snapshot.debug.showTexelGrid) {
      this.drawTexelGrid();
    }
    if (snapshot.debug.showHitboxes) {
      this.drawHitboxes(snapshot);
    }

    const audit = this.runPixelAudit();

    renderer.render({
      container: this.worldStage,
      target: this.renderTexture,
      clear: true,
    });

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
      if (enemy.phase === 'dead' || enemy.invulnerable) continue;
      const eh = getEnemyHurtboxRect(enemy);
      g.rect(eh.x, eh.y, eh.w, eh.h).stroke({ width: 1, color: 0xd96c52, alpha: 0.95 });
      if (enemy.activeAttackHitbox) {
        const ea = enemy.activeAttackHitbox;
        g.rect(ea.x, ea.y, ea.w, ea.h).stroke({ width: 1, color: 0xff4444, alpha: 1 });
      }
    }

    for (const crate of snapshot.crates) {
      const cr = getCrateRect(crate);
      g.rect(cr.x, cr.y, cr.w, cr.h).stroke({ width: 1, color: crate.opened ? 0x75ccb8 : 0xb88a3b, alpha: 0.85 });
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
