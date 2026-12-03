import doorWallData from '../../data/door_wall.json';
import damageFxData from '../../data/room_damage_fx.json';
import schottData from '../../data/schott.json';
import { getRoomTemplate } from '../core/SectorGenerator.ts';
const DOOR_WALL_FRAMES = doorWallData.n.frames;
const LIFT_DEPTH_FRAMES = 16;
/** 2.2.1: Kipp-Sheet (scripts/extract_p227_lift_tilt.py): Frame 0 = Tiefen-Frame bei LIFT_TILT_Z, dann zunehmend gekippt. */
const LIFT_TILT_FRAMES = 6;
const LIFT_TILT_Z = 0.6;
const HATCH_RECT = { x: 250, y: 128, w: 142, h: 112 }; // 2.1.5-D: 12 frames per direction
import { ColorMatrixFilter, Container, Graphics, Rectangle, RenderTexture, Sprite, Texture, type Renderer } from 'pixi.js';
import {
  CHEST_OPEN_TICKS,
  LIFT_UP_TICKS,
  DOOR_CLOSE_TICKS,
  getCaptainFootRect,
  getCaptainHurtboxRect,
  getCrateRect,
  getEnemyHurtboxRect,
  getEnemyDef,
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

/** 2.1.3: one shared environment grade for the room AND every environment sprite laid on it (no 'sticker' brightness jump). */
function envTintFor(floorTheme: string | undefined): number {
  return floorTheme === 'sector2_teaser' ? 0x9aa2cc : floorTheme === 'subdeck' ? 0xa4aab8 : V7_ROOM_FLOOR_TINT;
}

function multiplyTint(a: number, b: number): number {
  const r = (((a >> 16) & 255) * ((b >> 16) & 255)) / 255;
  const g = (((a >> 8) & 255) * ((b >> 8) & 255)) / 255;
  const bl = ((a & 255) * (b & 255)) / 255;
  return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(bl);
}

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
  private subDeckImg: HTMLImageElement | null = null;
  private healDeckImg: HTMLImageElement | null = null;
  private campDeckImg: HTMLImageElement | null = null;
  private bossDeckImg: HTMLImageElement | null = null;
  private abyssDepthData: ImageData | null = null;
  private pitRibData: ImageData | null = null;
  /** 2.1.5-G: hand-drawn broken-floor detail sprites (shards, cables, cracks) for the secret chasm */
  private readonly pitBitImgs: Record<string, HTMLImageElement> = {};
  private readonly fxFrameCache = new Map<string, Texture>();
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

  private extractImageData(img: HTMLImageElement): ImageData | null {
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0);
    return ctx.getImageData(0, 0, img.width, img.height);
  }

  private async loadDungeonRoomAssets(): Promise<void> {
    const propList: Array<[string, string]> = [
      ['heal_chamber_spent', '/assets/prod/props/heal_chamber_spent.png'],
      ['heal_chamber_canopy', '/assets/prod/props/heal_chamber_canopy.png'],
      ['boss_hatch_shaft', '/assets/prod/props/boss_hatch_shaft.png'],
      ['boss_lift_depth', '/assets/prod/props/boss_lift_depth.png'],
      ['boss_lift_tilt', '/assets/prod/props/boss_lift_tilt.png'],
      ['pit_broken_glow', '/assets/prod/props/pit_broken_glow.png'],
      ['boss_hatch_leaf_l', '/assets/prod/props/boss_hatch_leaf_l.png'],
      ['boss_hatch_leaf_r', '/assets/prod/props/boss_hatch_leaf_r.png'],
      ['return_grapple', '/assets/prod/props/return_grapple.png'],
      ['schott_halls_0', '/assets/prod/props/schott_halls_0.png'],
      ['schott_halls_1', '/assets/prod/props/schott_halls_1.png'],
      ['schott_lanes_0', '/assets/prod/props/schott_lanes_0.png'],
      ['schott_lanes_1', '/assets/prod/props/schott_lanes_1.png'],
      ['door_wall_n', '/assets/prod/props/door_wall_n.png'],
      ['door_wall_s', '/assets/prod/props/door_wall_s.png'],
      ['door_wall_w', '/assets/prod/props/door_wall_w.png'],
      ['door_wall_e', '/assets/prod/props/door_wall_e.png'],
      ['door_arch_n_closed', '/assets/prod/props/door_arch_n_closed.png'],
      ['door_arch_n_half', '/assets/prod/props/door_arch_n_half.png'],
      ['door_arch_s_closed', '/assets/prod/props/door_arch_s_closed.png'],
      ['door_arch_s_half', '/assets/prod/props/door_arch_s_half.png'],
      ['door_arch_w_closed', '/assets/prod/props/door_arch_w_closed.png'],
      ['door_arch_w_half', '/assets/prod/props/door_arch_w_half.png'],
      ['door_arch_e_closed', '/assets/prod/props/door_arch_e_closed.png'],
      ['door_arch_e_half', '/assets/prod/props/door_arch_e_half.png'],
      ['door_wall_boss_n', '/assets/prod/props/door_wall_boss_n.png'],
      ['door_wall_boss_s', '/assets/prod/props/door_wall_boss_s.png'],
      ['door_wall_boss_w', '/assets/prod/props/door_wall_boss_w.png'],
      ['door_wall_boss_e', '/assets/prod/props/door_wall_boss_e.png'],
      ['door_boss_lamp_n', '/assets/prod/props/door_boss_lamp_n.png'],
      ['door_boss_lamp_s', '/assets/prod/props/door_boss_lamp_s.png'],
      ['door_boss_lamp_w', '/assets/prod/props/door_boss_lamp_w.png'],
      ['door_boss_lamp_e', '/assets/prod/props/door_boss_lamp_e.png'],
      ['pit_sparkle', '/assets/prod/props/pit_sparkle.png'],
      ...(['s', 'm', 'l'] as const).flatMap((sz) => [1, 2, 3].map((v) => [`rubble_${sz}${v}`, `/assets/prod/props/rubble_${sz}${v}.png`] as [string, string])),
      ['debris_barrel', '/assets/prod/props/debris_barrel.png'],
      // 2.1.6-B: Schadensanzeigen (Dampf, Funken, hängende Kabel, Lampe-aus-Ausschnitte)
      ['fx_steam', '/assets/prod/props/fx_steam.png'],
      ['fx_sparks', '/assets/prod/props/fx_sparks.png'],
      ...[1, 2, 3, 4].map((i) => [`pit_broken_cable${i}`, `/assets/prod/props/pit_broken_cable${i}.png`] as [string, string]),
      ...Object.values(damageFxData.rooms).flat()
        .filter((it) => it.type === 'flicker')
        .map((it) => [it.sprite as string, `/assets/prod/props/${it.sprite}.png`] as [string, string]),
    ];

    const propsPromise = Promise.all(
      propList.map(async ([key, url]) => {
        const img = await this.loadImage(url);
        if (img) {
          this.propTextures.set(key, Texture.from({ resource: img, scaleMode: 'nearest' }));
        }
      }),
    );

    const [openImg, subImg, healImg, campImg, bossImg, fallbackImg, pit9, abyssImg, plugN, plugS, plugW, plugE] = await Promise.all([
      this.loadImage('/assets/prod/sector1_open_deck_bg.png'),
      this.loadImage('/assets/prod/sector1_subdeck_bg.png'),
      this.loadImage('/assets/prod/sector1_heal_bg.png'),
      this.loadImage('/assets/prod/sector1_camp_bg.png'),
      this.loadImage('/assets/prod/sector1_boss_bg.png'),
      this.loadImage('/assets/prod/sector1_cargo_deck_bg.png'),
      this.loadImage('/assets/prod/props/pit_9slice.png'),
      this.loadImage('/assets/prod/props/abyss_depth_tile.png'),
      this.loadImage('/assets/prod/props/wall_plug_n.png'),
      this.loadImage('/assets/prod/props/wall_plug_s.png'),
      this.loadImage('/assets/prod/props/wall_plug_w.png'),
      this.loadImage('/assets/prod/props/wall_plug_e.png'),
    ]);
    this.openDeckImg = openImg ?? fallbackImg;
    this.subDeckImg = subImg;
    this.healDeckImg = healImg;
    this.campDeckImg = campImg;
    this.bossDeckImg = bossImg;
    if (abyssImg) this.abyssDepthData = this.extractImageData(abyssImg);
    if (pit9) this.pitRibData = this.extractImageData(pit9);
    await Promise.all(
      (['shard', 'cable', 'crack'] as const).flatMap((k) =>
        [1, 2, 3, 4].map(async (i) => {
          const img = await this.loadImage(`/assets/prod/props/pit_broken_${k}${i}.png`);
          if (img) this.pitBitImgs[`${k}${i}`] = img;
        }),
      ),
    );
    if (plugN) this.wallPlugImgs.north = plugN;
    if (plugS) this.wallPlugImgs.south = plugS;
    if (plugW) this.wallPlugImgs.west = plugW;
    if (plugE) this.wallPlugImgs.east = plugE;
    if (this.openDeckImg) {
      this.prodBgLoaded = true;
      this.lastComposedRoomKey = '';
    }
    await propsPromise;
  }

  /**
   * Connected Union Chasm Compositor:
   * Fuses overlapping/adjacent pit rects seamlessly into ONE continuous dramatic starship chasm
   * (half-map island rings, L-shaped hull ruptures, stepped canyons, twin catwalks) with:
   *   1) Chamfered dark-slate armored deck bezel
   *   2) Deep lower-deck steel cross-girder haze (abyss_depth_tile.png — zero flat black hole!)
   *   3) Real 3/4 vertical ribbed bulkhead drop-walls along every upper ledge fading smoothly into the abyss!
   */
  private drawRoomChasmsOnCanvas(pits: Array<{ x: number; y: number; w: number; h: number }>, brokenIdx: number | null = null): void {
    if (pits.length === 0) return;
    const W = WORLD_WIDTH;
    const H = WORLD_HEIGHT;
    const ctx = this.roomCtx;

    // Build exact union mask of all pits in room
    const mask = new Uint8Array(W * H);
    let minX = W;
    let maxX = 0;
    let minY = H;
    let maxY = 0;
    for (let pi = 0; pi < pits.length; pi++) {
      const pit = pits[pi]!;
      const x0 = Math.max(8, Math.round(pit.x));
      const y0 = Math.max(8, Math.round(pit.y));
      const x1 = Math.min(W - 8, Math.round(pit.x + pit.w));
      const y1 = Math.min(H - 8, Math.round(pit.y + pit.h));
      minX = Math.min(minX, x0);
      maxX = Math.max(maxX, x1);
      minY = Math.min(minY, y0);
      maxY = Math.max(maxY, y1);
      for (let y = y0; y < y1; y++) {
        const rowOff = y * W;
        for (let x = x0; x < x1; x++) {
          mask[rowOff + x] = 1;
        }
      }
      if (pi === brokenIdx) this.carveBrokenEdges(mask, x0, y0, x1, y1);
    }

    const bx0 = Math.max(0, minX - 8);
    const by0 = Math.max(0, minY - 8);
    const bx1 = Math.min(W, maxX + 8);
    const by1 = Math.min(H, maxY + 8);
    const bw = bx1 - bx0;
    const bh = by1 - by0;
    if (bw <= 0 || bh <= 0) return;

    const frame = ctx.getImageData(bx0, by0, bw, bh);
    const dst = frame.data;
    const ab = this.abyssDepthData;
    const rib = this.pitRibData;

    const RIM = 6;
    for (let y = by0; y < by1; y++) {
      const rowOff = y * W;
      const ly = y - by0;
      for (let x = bx0; x < bx1; x++) {
        const di = (ly * bw + (x - bx0)) * 4;
        if (mask[rowOff + x] === 1) {
          // 1) Base deep lower-deck industrial girder haze (abyss_depth_tile.png tiled 1x1!)
          let r = 18;
          let g = 24;
          let b = 40;
          if (ab) {
            const ax = x % ab.width;
            const ay = y % ab.height;
            const ai = (ay * ab.width + ax) * 4;
            // Atmospheric depth lift so distant lower-deck steel cross-girders clearly read as deep starship shaft!
            r = Math.min(255, Math.round(ab.data[ai]! * 1.38 + 6));
            g = Math.min(255, Math.round(ab.data[ai + 1]! * 1.40 + 9));
            b = Math.min(255, Math.round(ab.data[ai + 2]! * 1.44 + 14));
          }

          // 2) Measure exact vertical distance from upper solid deck ledge (up to 26px)
          let dTop = 27;
          for (let k = 1; k <= 26; k++) {
            if (y - k < 0 || mask[(y - k) * W + x] === 0) {
              dTop = k;
              break;
            }
          }

          // Stamp real 3/4 vertical ribbed steel drop-wall along every top chasm edge, fading smoothly into misty lower-deck girders!
          if (dTop <= 26) {
            let wr = 46;
            let wg = 43;
            let wb = 54;
            if (rib) {
              // Sample ribbed vertical bulkhead strip (sx=16..31, sy=16..42)
              const rx = 16 + (x % 16);
              const ry = Math.min(54, 15 + dTop);
              const ri = (ry * rib.width + rx) * 4;
              wr = rib.data[ri]!;
              wg = rib.data[ri + 1]!;
              wb = rib.data[ri + 2]!;
            }
            if (dTop <= 3) {
              // Crisp overhang ledge shadow right under the top steel bevel
              wr = Math.round(wr * 0.55);
              wg = Math.round(wg * 0.55);
              wb = Math.round(wb * 0.62);
            }
            const wallAlpha = dTop <= 14 ? 0.94 : Math.max(0, 0.94 * (1 - (dTop - 14) / 12));
            r = Math.round(wr * wallAlpha + r * (1 - wallAlpha));
            g = Math.round(wg * wallAlpha + g * (1 - wallAlpha));
            b = Math.round(wb * wallAlpha + b * (1 - wallAlpha));
          }

          // 3) Subtle side-wall cast drop shadow on left/right ledges
          const nearL = x >= 4 && mask[rowOff + x - 3] === 0;
          const nearR = x + 4 < W && mask[rowOff + x + 3] === 0;
          if (nearL || nearR) {
            r = Math.round(r * 0.72);
            g = Math.round(g * 0.72);
            b = Math.round(b * 0.78);
          }

          dst[di] = r;
          dst[di + 1] = g;
          dst[di + 2] = b;
          dst[di + 3] = 255;
        } else {
          // Outer chamfered armored steel bezel (matches Sector-1 deck rim!)
          let bestCheb = 99;
          let bestMan = 99;
          let pitAbove = false;
          let pitBelow = false;
          for (let dy = -RIM; dy <= RIM; dy++) {
            const ny = y + dy;
            if (ny < 0 || ny >= H) continue;
            const nOff = ny * W;
            for (let dx = -RIM; dx <= RIM; dx++) {
              const nx = x + dx;
              if (nx < 0 || nx >= W) continue;
              if (mask[nOff + nx] === 1) {
                const ch = Math.max(Math.abs(dx), Math.abs(dy));
                const mn = Math.abs(dx) + Math.abs(dy);
                if (ch < bestCheb || (ch === bestCheb && mn < bestMan)) {
                  bestCheb = ch;
                  bestMan = mn;
                }
                if (dy < 0 && Math.abs(dx) <= 2) pitAbove = true;
                if (dy > 0 && Math.abs(dx) <= 2) pitBelow = true;
              }
            }
          }
          // Chamfered 45-degree corners via Manhattan cut (mn <= RIM + 3)
          if (bestCheb <= RIM && bestMan <= RIM + 3) {
            let rr = 66;
            let rg = 58;
            let rb = 62;
            if (bestCheb === 1) {
              // Dark inner metallic lip bordering the drop-off
              rr = 28;
              rg = 26;
              rb = 36;
            } else if (bestCheb === RIM || bestMan === RIM + 3) {
              // Crisp dark-plum outer bolted rim seam
              rr = 26;
              rg = 22;
              rb = 30;
            } else if (pitAbove && !pitBelow) {
              // Bottom edge catches warm overhead ship light!
              rr = bestCheb === 2 ? 92 : 76;
              rg = bestCheb === 2 ? 78 : 66;
              rb = bestCheb === 2 ? 74 : 66;
            } else if (pitBelow && !pitAbove) {
              // Top rim bevel plate
              rr = bestCheb === 2 ? 78 : 64;
              rg = bestCheb === 2 ? 68 : 56;
              rb = bestCheb === 2 ? 70 : 60;
            } else {
              // Side beveled armor plate
              rr = bestCheb === 2 ? 80 : 64;
              rg = bestCheb === 2 ? 68 : 56;
              rb = bestCheb === 2 ? 68 : 60;
            }
            dst[di] = rr;
            dst[di + 1] = rg;
            dst[di + 2] = rb;
            dst[di + 3] = 255;
          }
        }
      }
    }
    ctx.putImageData(frame, bx0, by0);
  }


  /** 2.1.5-G: torn pit edge – deterministic bites (max 3 px deep) along all four sides + cut corners, so the rim bezel follows a broken outline. */
  private carveBrokenEdges(mask: Uint8Array, x0: number, y0: number, x1: number, y1: number): void {
    const W = WORLD_WIDTH;
    let h = (x0 * 73856093) ^ (y0 * 19349663) ^ (x1 * 83492791) >>> 0;
    const rnd = (): number => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 4294967296; };
    const clear = (x: number, y: number, w: number, hh: number): void => {
      for (let yy = y; yy < y + hh; yy++) for (let xx = x; xx < x + w; xx++) if (xx >= x0 && xx < x1 && yy >= y0 && yy < y1) mask[yy * W + xx] = 0;
    };
    const along = (len: number, fn: (pos: number, w: number, d: number) => void): void => {
      let p = 6 + Math.floor(rnd() * 6);
      while (p < len - 14) {
        const w = 5 + Math.floor(rnd() * 7), d = 2 + Math.floor(rnd() * 2);
        fn(p, w, d);
        p += w + 8 + Math.floor(rnd() * 12);
      }
    };
    along(x1 - x0, (p, w, d) => { clear(x0 + p, y0, w, d); });
    along(x1 - x0, (p, w, d) => { clear(x0 + p, y1 - d, w, d); });
    along(y1 - y0, (p, w, d) => { clear(x0, y0 + p, d, w); });
    along(y1 - y0, (p, w, d) => { clear(x1 - d, y0 + p, d, w); });
    for (let k = 0; k < 5; k++) { // stepped corner cuts
      clear(x0, y0 + k, 5 - k, 1);
      clear(x1 - (5 - k), y0 + k, 5 - k, 1);
      clear(x0, y1 - 1 - k, 5 - k, 1);
      clear(x1 - (5 - k), y1 - 1 - k, 5 - k, 1);
    }
  }

  /** 2.1.5-G: stamp the hand-drawn shard/cable/crack sprites around the secret pit rim (deterministic, baked into the room canvas). */
  private stampBrokenPitDetails(pit: { x: number; y: number; w: number; h: number }): void {
    const ctx = this.roomCtx;
    const im = this.pitBitImgs;
    if (!im.shard1 || !im.cable1 || !im.crack1) return;
    let h = ((pit.x * 2654435761) ^ (pit.y * 40503) ^ (pit.w * 97)) >>> 0;
    const rnd = (): number => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 4294967296; };
    const pick = (k: string): HTMLImageElement => im[`${k}${1 + Math.floor(rnd() * 4)}`]!;
    const clampX = (x: number, w: number): number => Math.max(70, Math.min(570 - w, x));
    const clampY = (y: number, hh: number): number => Math.max(82, Math.min(302 - hh, y));
    // cracks on the floor around the rim (outside, low contrast)
    for (const [fx, fy] of [[0.22, -0.9], [0.8, 1.9], [-0.7, 0.35], [1.6, 0.6]] as const) {
      const c = pick('crack');
      ctx.drawImage(c, Math.round(clampX(pit.x + pit.w * fx - c.width / 2 + (fx < 0 || fx > 1 ? 0 : 0), c.width)), Math.round(clampY(pit.y + pit.h * (fy > 1 ? 1 : fy < 0 ? 0 : fy) + (fy > 1 ? 12 : fy < 0 ? -22 : -c.height / 2), c.height)));
    }
    // cables snapped off the top rim, hanging into the abyss
    for (const fx of [0.24, 0.66]) {
      const c = pick('cable');
      ctx.drawImage(c, Math.round(pit.x + pit.w * fx + rnd() * 6), pit.y - 1);
    }
    // shards of torn plating lying on the rim (two on top, one at the bottom, one at a side)
    const spots: Array<[number, number]> = [[pit.x + pit.w * 0.42, pit.y - 9], [pit.x + pit.w * 0.82, pit.y - 8], [pit.x + pit.w * 0.3, pit.y + pit.h - 4], [pit.x - 10, pit.y + pit.h * 0.55]];
    for (const [sx, sy] of spots) { const sh = pick('shard'); ctx.drawImage(sh, Math.round(clampX(sx, sh.width)), Math.round(clampY(sy, sh.height))); }
  }

  /** Stepped (no gradient/blur) warm-plum AO bands along the inner wall edges; door openings stay bright. */
  private stampWallOcclusion(doorLinks: Record<"north" | "south" | "west" | "east", string | null>): void {
    const doors = { north: !!doorLinks.north, south: !!doorLinks.south, west: !!doorLinks.west, east: !!doorLinks.east };
    const ctx = this.roomCtx;
    const X0 = 64, X1 = 576, Y0 = 76, Y1 = 304;
    const DN = [282, 360], DW = [142, 226]; // door opening spans (x for N/S, y for W/E)
    const band = (x: number, y: number, w: number, h: number, a: number): void => {
      ctx.fillStyle = `rgba(40,30,34,${a})`;
      ctx.fillRect(x, y, w, h);
    };
    const hSpan = (y: number, h: number, a: number, skip: boolean): void => {
      if (!skip) {
        band(X0, y, X1 - X0, h, a);
      } else {
        band(X0, y, DN[0] - X0, h, a);
        band(DN[1], y, X1 - DN[1], h, a);
      }
    };
    const vSpan = (x: number, w: number, a: number, skip: boolean): void => {
      if (!skip) {
        band(x, Y0, w, Y1 - Y0, a);
      } else {
        band(x, Y0, w, DW[0] - Y0, a);
        band(x, DW[1], w, Y1 - DW[1], a);
      }
    };
    const topA = [0.38, 0.24, 0.11];
    for (let i = 0; i < 3; i++) hSpan(Y0 + i * 4, 4, topA[i], doors.north);
    const sideA = [0.3, 0.18, 0.08];
    for (let i = 0; i < 3; i++) {
      vSpan(X0 + i * 3, 3, sideA[i], doors.west);
      vSpan(X1 - (i + 1) * 3, 3, sideA[i], doors.east);
    }
    hSpan(Y1 - 3, 3, 0.2, doors.south);
  }

  private readonly doorLeafCache = new Map<string, Texture>();

  /** 2.1.4-F: wall-variant door sheet (DOOR_WALL_FRAMES frames side by side, 0 = closed ... last = open). */
  private doorFrameTex(code: string, sheet: Texture, idx: number): Texture {
    const key = `${code}:${idx}`;
    const hit = this.doorLeafCache.get(key);
    if (hit) return hit;
    const f = sheet.frame;
    const fw = Math.round(f.width / DOOR_WALL_FRAMES);  // frame width = cavity width per direction
    const t = new Texture({ source: sheet.source, frame: new Rectangle(f.x + idx * fw, f.y, fw, f.height) });
    this.doorLeafCache.set(key, t);
    return t;
  }

  /** 2.1.6-B: n-tes Frame eines horizontalen Sheets (Frame-Breite = Sheetbreite / frames), gecacht. */
  private sheetFrameTex(key: string, frames: number, idx: number): Texture | null {
    const sheet = this.propTextures.get(key);
    if (!sheet) return null;
    const ck = `${key}:${idx}`;
    const hit = this.fxFrameCache.get(ck);
    if (hit) return hit;
    const f = sheet.frame;
    const fw = Math.round(f.width / frames);
    const t = new Texture({ source: sheet.source, frame: new Rectangle(f.x + idx * fw, f.y, fw, f.height) });
    this.fxFrameCache.set(ck, t);
    return t;
  }

  /** 2.1.6-B: Schadensanzeigen des Spezialraums (data/room_damage_fx.json) – deterministisch aus dem Sim-Tick. */
  private drawDamageFx(roomKind: string, tick: number, envTint: number): void {
    const items = (damageFxData.rooms as Record<string, Array<Record<string, unknown>>>)[roomKind];
    if (!items) return;
    for (const it of items) {
      const x = it.x as number, y = it.y as number;
      if (it.type === 'flicker') {
        const period = it.period as number;
        const local = tick % period;
        const off = (it.pattern as number[][]).some(([a, b]) => local >= a && local < b);
        const tex = off ? this.propTextures.get(it.sprite as string) : null;
        if (!tex) continue;
        const r = it.rect as number[];
        const sp = new Sprite(tex);
        sp.position.set(r[0], r[1]);
        sp.tint = envTint;
        sp.zIndex = 2;
        this.ySortLayer.addChild(sp);
        continue;
      }
      const isSteam = it.type === 'steam';
      const frames = isSteam ? 8 : 6;
      const period = it.period as number, len = it.len as number;
      const local = (tick + (it.phase as number)) % period;
      if (local >= len) continue;
      const tex = this.sheetFrameTex(isSteam ? 'fx_steam' : 'fx_sparks', frames, Math.min(frames - 1, Math.floor((local / len) * frames)));
      if (!tex) continue;
      const sp = new Sprite(tex);
      sp.position.set(x, y);
      if (isSteam) {
        sp.tint = envTint;
        sp.alpha = 0.75;
        sp.zIndex = y + 20;
      } else {
        sp.zIndex = 9000; // Funken leuchten selbst: ungetönt, über allem
      }
      this.ySortLayer.addChild(sp);
    }
  }

  /** 2.1.6-C: lift depth 0..1 (0 = flush, fills the hatch opening; 1 = deep in the shaft). */
  private liftDepth(snapshot: GoldenRoomSnapshot, hatchLiftTicks: number): number {
    const ease = (t: number) => 0.5 - 0.5 * Math.cos(Math.max(0, Math.min(1, t)) * Math.PI);
    const seq = snapshot.floor.exitSequence;
    if (seq?.kind === 'hatch') {
      if (seq.phase === 'walk') return 0;
      if (seq.phase === 'sink') return LIFT_TILT_Z * ease(1 - seq.ticks / Math.max(1, seq.totalTicks));
      return LIFT_TILT_Z;   // 2.2.1: hält auf halber Tiefe und kippt dort (tilt/close)
    }

    return 1 - ease(hatchLiftTicks / LIFT_UP_TICKS);
  }

  /** 2.2.1: Kipp-Frame (0..LIFT_TILT_FRAMES-1) während 'tilt'/'close' der Luken-Ausfahrt, sonst -1.
   *  Ablauf (64 Ticks): Ruck (0) -> Schuh reißt bei t 10 (Frame 1, leichtes Nachwippen) -> Absacken t 30..48 (2..5) -> hängt schräg. */
  private liftTiltFrame(snapshot: GoldenRoomSnapshot): number {
    const seq = snapshot.floor.exitSequence;
    if (seq?.kind !== 'hatch') return -1;
    if (seq.phase === 'close') return LIFT_TILT_FRAMES - 1;
    if (seq.phase !== 'tilt') return -1;
    const t = seq.totalTicks - seq.ticks;
    if (t < 10) return 0;
    if (t < 30) return t < 14 || (t >= 20 && t < 24) ? 1 : t < 20 ? 2 : 1;
    return Math.min(LIFT_TILT_FRAMES - 1, 2 + Math.floor((t - 30) / 6));
  }

  /** 2.2.2: Rutsch-/Absturz-Pose des Captains auf der kippenden Plattform (Tick t der Phase 'tilt', 64 Ticks):
   *  0-9 normal auf der Plattform (f -1) · 10-15 erschrocken (0) · 16-23 Gleichgewicht weg (1) · 24-31 rutscht (2) · 32-39 rollt über die Kante (3)
   *  · 40-53 fällt in den Schacht (4, wird dunkler und tiefer) · ab 54 weg (f -2). Offsets in px relativ zur Plattformposition. */
  private liftSlide(snapshot: GoldenRoomSnapshot): { f: number; x: number; y: number; dark: number } | null {
    const seq = snapshot.floor.exitSequence;
    if (seq?.kind !== 'hatch') return null;
    if (seq.phase === 'close') return { f: -2, x: 0, y: 0, dark: 0 };
    if (seq.phase !== 'tilt') return null;
    const t = seq.totalTicks - seq.ticks;
    if (t < 10) return { f: -1, x: 0, y: 0, dark: 1 };
    if (t < 16) return { f: 0, x: 0, y: 0, dark: 1 };
    if (t < 24) return { f: 1, x: 1 + Math.floor((t - 16) / 3), y: 0, dark: 1 };
    if (t < 32) return { f: 2, x: 4 + Math.floor((t - 24) / 2), y: 1 + Math.floor((t - 24) / 4), dark: 0.95 };
    if (t < 40) return { f: 3, x: 8 + Math.floor((t - 32) / 2), y: 3 + Math.floor((t - 32) / 2), dark: 0.85 };
    if (t < 54) return { f: 4, x: 12 + Math.floor((t - 40) / 4), y: 7 + Math.floor(((t - 40) * (t - 40)) / 10), dark: Math.max(0.2, 0.75 - (t - 40) * 0.04) };
    return { f: -2, x: 0, y: 0, dark: 0 };
  }

  /** 2.1.6-C: depth frame index, scale and screen offset (matches scripts/extract_p216_lift.py: S_DEEP 0.42, DROP_DEEP 8). */
  private liftFrame(z: number): { k: number; s: number; z: number; shade: number } {
    const k = Math.round(Math.max(0, Math.min(1, z)) * (LIFT_DEPTH_FRAMES - 1));
    const zq = k / (LIFT_DEPTH_FRAMES - 1);
    const g = Math.round(255 * (1 - 0.8 * zq));
    return { k, s: 1 - (1 - 0.42) * zq, z: zq, shade: (g << 16) | (g << 8) | g };
  }

  private readonly hatchLeafCache = new Map<string, Texture>();
  private readonly doorClipMasks = new Map<string, Graphics>();

  /** 2.1.7-B: robot clip while passing a doorway = exact cavity rows (data/door_wall.json clip) + the room side in front
   *  of the wall line. Whatever is inside the wall / the corridor behind it is hidden by the wall (no poking through). */
  private doorClipMask(code: 'n' | 's' | 'w' | 'e'): Graphics {
    const hit = this.doorClipMasks.get(code);
    if (hit) return hit;
    const g = new Graphics();
    const dm = doorWallData[code];
    for (const [y, x0, x1] of dm.clip) g.rect(x0!, y!, x1! - x0!, 1);
    const top = dm.y, bot = dm.y + dm.h, left = dm.x, right = dm.x + dm.w;
    if (code === 'n') g.rect(0, bot, WORLD_WIDTH, WORLD_HEIGHT - bot);
    else if (code === 's') g.rect(0, 0, WORLD_WIDTH, top);
    else if (code === 'w') g.rect(right, 0, WORLD_WIDTH - right, WORLD_HEIGHT);
    else g.rect(0, 0, left, WORLD_HEIGHT);
    g.fill({ color: 0xffffff });
    this.doorClipMasks.set(code, g);
    return g;
  }

  /** Sub-rect texture of a hatch leaf: left leaf shows columns [0, w-d) sliding left (anchored at HX), right leaf shows [d, w). */
  private hatchLeafTex(side: 'l' | 'r', base: Texture, d: number, w: number): Texture {
    const key = `${side}:${d}`;
    const hit = this.hatchLeafCache.get(key);
    if (hit) return hit;
    const f = base.frame;
    const frame =
      side === 'l'
        ? new Rectangle(f.x + d, f.y, w - d, f.height)
        : new Rectangle(f.x, f.y, w - d, f.height);
    const t = new Texture({ source: base.source, frame });
    this.hatchLeafCache.set(key, t);
    return t;
  }

  private ensureRoomBackgroundComposed(snapshot: GoldenRoomSnapshot): void {
    const node = snapshot.floor.rooms[snapshot.floor.currentRoomId];
    if (!node) return;
    const loadedFlags = `${this.prodBgLoaded ? 1 : 0}${this.subDeckImg ? 1 : 0}${this.healDeckImg ? 1 : 0}${this.campDeckImg ? 1 : 0}${this.bossDeckImg ? 1 : 0}${this.abyssDepthData ? 1 : 0}${this.pitBitImgs.shard1 ? 1 : 0}`;
    const key = `${snapshot.floor.seed}:${snapshot.floor.floor}:${node.id}:${loadedFlags}`;
    if (key === this.lastComposedRoomKey) return;
    this.lastComposedRoomKey = key;

    this.roomCtx.imageSmoothingEnabled = false;
    if (node.kind === 'secret_subdeck' && this.subDeckImg) {
      this.roomCtx.drawImage(this.subDeckImg, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    } else if (this.openDeckImg) {
      const baseRoomImg =
        node.kind === 'heal' && this.healDeckImg
          ? this.healDeckImg
          : node.kind === 'camp' && this.campDeckImg
            ? this.campDeckImg
            : node.kind === 'boss' && this.bossDeckImg
              ? this.bossDeckImg
              : this.openDeckImg;
      this.roomCtx.drawImage(baseRoomImg, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);
      // Seal inactive doorways seamlessly with solid Sector-1 ship hull wall segments!
      if (!node.doors.north && this.wallPlugImgs.north) {
        this.roomCtx.drawImage(this.wallPlugImgs.north, doorWallData.n.plug.x, doorWallData.n.plug.y);
      }
      if (!node.doors.south && this.wallPlugImgs.south) {
        this.roomCtx.drawImage(this.wallPlugImgs.south, doorWallData.s.plug.x, doorWallData.s.plug.y);
      }
      if (!node.doors.west && this.wallPlugImgs.west) {
        this.roomCtx.drawImage(this.wallPlugImgs.west, doorWallData.w.plug.x, doorWallData.w.plug.y);
      }
      if (!node.doors.east && this.wallPlugImgs.east) {
        this.roomCtx.drawImage(this.wallPlugImgs.east, doorWallData.e.plug.x, doorWallData.e.plug.y);
      }
      // 2.1.3: stepped wall ambient-occlusion so the floor sits INSIDE the walls (no 'floor sticker' edge)
      this.stampWallOcclusion(node.doors);
      // Stamp connected dynamic Moonlighter chasms with real deep lower-deck girder depth!
      if (snapshot.room.pits.length > 0) {
        this.drawRoomChasmsOnCanvas(snapshot.room.pits, node.secretPitIndex);
        if (node.secretPitIndex !== null && snapshot.room.pits[node.secretPitIndex]) {
          this.stampBrokenPitDetails(snapshot.room.pits[node.secretPitIndex]!);
        }
      }
    } else {
      const fb = generateGoldenRoomBackground(snapshot.room);
      this.roomCtx.drawImage(fb, 0, 0);
    }

    this.bgSprite.texture.source.update();
    this.bgSprite.tint = envTintFor(node.floorTheme);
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
    const envTint = envTintFor(currNode?.floorTheme);
    // 2.1.11: lift crash hint on arrival (floor >= 2): black screen with short flickers on the impacts, stepped fade-in at the end
    const liftSeq = snapshot.floor.exitSequence;
    if (liftSeq?.kind === 'lift_arrive' && liftSeq.phase === 'rise') {
      const t = liftSeq.totalTicks - liftSeq.ticks;
      const flick = [2, 3, 40, 41, 78, 79].includes(t) || (t > 100 && t < 118 && Math.floor(t / 3) % 2 === 0);
      const fade = t < 118 ? 0 : (t - 118) / Math.max(1, liftSeq.totalTicks - 118);
      const a = flick ? 0.8 : fade <= 0 ? 1 : Math.ceil((1 - fade) * 4) / 4;
      this.overlayLayer.addChild(new Graphics().rect(0, 0, WORLD_WIDTH, WORLD_HEIGHT).fill({ color: 0x07090f, alpha: a }));
    }
    const exitSeq = snapshot.floor.exitSequence; // 2.1.4-G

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

    // 1b) Architecturally Cavity-Clipped Blast Doors (sit physically BEHIND room doorway arches!) & Boss Warning Seals
    if (currNode) {
      const doorMode = snapshot.floor.doorAnimMode;
      const doorTicks = snapshot.floor.doorAnimTicks;
      const showBlastDoor = snapshot.floor.doorsLocked || (doorMode === 'opening' && doorTicks > 0);
      const isHalfOpen =
        (doorMode === 'closing' && doorTicks > 6) ||
        (doorMode === 'opening' && doorTicks > 0);
      const jamBlink = snapshot.floor.doorsLocked && !isHalfOpen && (snapshot.tick % 96) >= 88;

      const cavityDoors: Record<
        'north' | 'south' | 'west' | 'east',
        {
          code: 'n' | 's' | 'w' | 'e';
          x: number;
          y: number;
          z: number;
          bossX: number;
          bossY: number;
          horiz: boolean;
        }
      > = {
        north: { code: 'n', x: 290, y: 32, z: 68, bossX: 320, bossY: 56, horiz: true },
        south: { code: 's', x: 290, y: 308, z: WORLD_HEIGHT + 4, bossX: 320, bossY: 327, horiz: true },
        west: { code: 'w', x: 22, y: 142, z: 12, bossX: 46, bossY: 185, horiz: false },
        east: { code: 'e', x: 576, y: 142, z: 12, bossX: 594, bossY: 185, horiz: false },
      };

      for (const dir of ['north', 'south', 'west', 'east'] as const) {
        if (!currNode.doors[dir]) continue;
        const cfg = cavityDoors[dir];
        const isBossDoor = currNode.isBossRoomDoor[dir];
        // 2.1.4-G: the used door closes behind the captain; on arrival the entry door stays open until the captain is inside
        let showThis = showBlastDoor;
        if (exitSeq?.kind === 'door' && exitSeq.phase === 'close') showThis = dir === exitSeq.dir;
        else if (exitSeq?.kind === 'arrive' && dir === exitSeq.dir) showThis = false;
        if (showThis) {
          // 2.1.3: wall-material bulkhead leaf that rises into the lintel (sub-rect texture, no mask)
          const leafBase = this.propTextures.get(isBossDoor ? `door_wall_boss_${cfg.code}` : `door_wall_${cfg.code}`);
          let openP = 0;
          if (doorMode === 'opening' && doorTicks > 0) {
            openP = Math.max(0, (22 - doorTicks - 4) / 18);
          } else if (doorMode === 'closing' && doorTicks > 0) {
            openP = doorTicks / DOOR_CLOSE_TICKS;
          }
          // frames are pre-eased in the sheet -> linear mapping; open-most frame hides the leaves completely
          const frameIdx = Math.max(0, Math.min(DOOR_WALL_FRAMES - 1, Math.round(Math.min(1, openP) * (DOOR_WALL_FRAMES - 1))));
          const blastTex = leafBase ? this.doorFrameTex(cfg.code, leafBase, frameIdx) : null;
          if (blastTex) {
            const sp = new Sprite(blastTex);
            sp.anchor.set(0, 0);
            const dm = doorWallData[cfg.code]; // 2.1.5-D: sprite = exact wall-opening segment
            sp.position.set(dm.x, dm.y);
            sp.tint = envTint;
            sp.zIndex = cfg.z;
            this.ySortLayer.addChild(sp);
          }
          // Subtle locked bulkhead status LED pulse right on the inner door seam
          if (jamBlink) {
            const jm = doorWallData[cfg.code].jam; // 2.2-T1: LED sitzt auf der Gelb-Schwarz-Fuge des Schotts
            this.vfxPixelGraphics.rect(jm.x, jm.y, 2, 2).fill({ color: isBossDoor ? 0xff3a2e : 0xf46a4e, alpha: 0.85 });
          }
        }
        if (isBossDoor) {
          // 2.2-T1b Boss-Tür: Rahmenlampe + Reststreifen rot (Overlay über dem gemalten Deck, immer sichtbar), Lampe pulsiert,
          // roter Schein im Durchgang; Bodenmarkierung entfällt (Schott selbst ist rot).
          const lampTex = this.propTextures.get(`door_boss_lamp_${cfg.code}`);
          const dm = doorWallData[cfg.code];
          const pulse = 0.5 + 0.5 * Math.sin((snapshot.tick / 48) * Math.PI);
          if (lampTex) {
            const sp = new Sprite(lampTex);
            sp.position.set(dm.lamp.x, dm.lamp.y);
            sp.zIndex = cfg.code === 'w' || cfg.code === 'e' ? 13 : cfg.z;
            sp.alpha = 0.78 + 0.22 * pulse;
            this.ySortLayer.addChild(sp);
          }
          const glowA = 0.05 + 0.07 * pulse;
          if (!showThis) this.vfxPixelGraphics.rect(dm.x, dm.y, dm.w, dm.h).fill({ color: 0xff2a1e, alpha: glowA });
        }
      }

      // 1c) Secret chasm hint (2.1.3): NO star, NO cascade — rare 1px draft-dust motes drift from the rim into the pit,
      //     only visible when the captain is close. Deterministic from tick (no sim state needed).
      if (currNode.secretPitIndex !== null && !currNode.secretDiscovered) {
        const sPit = snapshot.room.pits[currNode.secretPitIndex];
        if (sPit) {
          const dist = Math.hypot(
            snapshot.captain.x - (sPit.x + sPit.w * 0.5),
            snapshot.captain.y - (sPit.y + sPit.h * 0.5),
          );
          let roomHash = 0;
          for (const ch of snapshot.floor.currentRoomId) roomHash = (roomHash * 31 + ch.charCodeAt(0)) >>> 0;
          const MOTE_PERIOD = 150;
          const MOTE_LIFE = 84;
          // 2.1.5-G: painted glow sprite (stepped, dithered) from the depth, alpha pulse 0.10-0.20 over ~4 s, cropped to the pit
          const glowTex = this.propTextures.get('pit_broken_glow');
          if (glowTex) {
            const gf = glowTex.frame;
            const gx = Math.round(sPit.x + sPit.w / 2 - gf.width / 2), gy = Math.round(sPit.y + sPit.h / 2 - gf.height / 2);
            const ix0 = Math.max(gx, Math.round(sPit.x) + 3), iy0 = Math.max(gy, Math.round(sPit.y) + 3);
            const ix1 = Math.min(gx + gf.width, Math.round(sPit.x + sPit.w) - 3), iy1 = Math.min(gy + gf.height, Math.round(sPit.y + sPit.h) - 3);
            if (ix1 > ix0 && iy1 > iy0) {
              const sub = new Texture({ source: glowTex.source, frame: new Rectangle(gf.x + (ix0 - gx), gf.y + (iy0 - gy), ix1 - ix0, iy1 - iy0) });
              const gs = new Sprite(sub);
              gs.position.set(ix0, iy0);
              gs.alpha = 0.15 + 0.05 * Math.sin((snapshot.tick / 240) * Math.PI * 2);
              gs.zIndex = 3;
              this.ySortLayer.addChild(gs);
            }
          }
          const g = this.vfxPixelGraphics;
          const near = dist <= 80 + Math.min(sPit.w, sPit.h) * 0.5;
          // draft-dust motes: always 2, doubled when the captain is near (<= 80 px)
          const moteCount = near ? 4 : 2;
          for (let k = 0; k < moteCount; k++) {
            const off = k * (MOTE_PERIOD / moteCount);
            const cycle = Math.floor((snapshot.tick + off) / MOTE_PERIOD);
            const local = (snapshot.tick + off) % MOTE_PERIOD;
            if (local > MOTE_LIFE) continue;
            const hash = ((cycle * 2654435761 + k * 97 + roomHash * 31) >>> 0) % 1000;
            const fx = 0.2 + (hash / 1000) * 0.6;
            const bell = Math.sin((local / MOTE_LIFE) * Math.PI);
            const px = Math.round(sPit.x + sPit.w * fx + (sPit.w * 0.5 - sPit.w * fx) * (local / MOTE_LIFE) * 0.35);
            const py = Math.round(sPit.y + 3 + local * 0.1);
            g.rect(px, py, 1, 1).fill({ color: 0xa8754f, alpha: bell * 0.4 });
            if (local > 18) g.rect(px - 1, py - 1, 1, 1).fill({ color: 0x897461, alpha: bell * 0.2 });
          }
        }
      }
    }

    // 1c2) 2.1.6-B: Schadensanzeigen (Dampf am abgerissenen Rohr, Funken an hängenden Kabeln, flackernde Wandlampe)
    if (currNode) this.drawDamageFx(currNode.kind, snapshot.tick, envTint);
    // 2.2.0: Schott-Wandsegmente (Art-Gen auf dem echten Deck), je Wand eigene y-Sortierung
    const schottKey = currNode ? getRoomTemplate(currNode.templateId).schott : undefined;
    if (schottKey) {
      const sd = (schottData as Record<string, { pieces: Array<{ x: number; y: number; z: number }> }>)[schottKey];
      sd?.pieces.forEach((pc, i) => {
        const tex = this.propTextures.get(`schott_${schottKey}_${i}`);
        if (!tex) return;
        const sp = new Sprite(tex);
        sp.position.set(pc.x, pc.y);
        sp.tint = envTint;
        sp.zIndex = pc.z - 1;
        this.ySortLayer.addChild(sp);
      });
    }

    // 1d) Integrated Special Room Set-Piece Overlays (Cryo-Med Bay Canopy/Spent, Open Boss Elevator Hatch, Camp CRT Blink, Ceiling Grapple Cable)
    const cryoSeq = snapshot.floor.cryoSequence;
    const grappleSeq = snapshot.floor.grappleSequence;
    for (const prop of snapshot.props) {
      if (prop.kind === 'heal_spring') {
        const isHealingInside = cryoSeq?.propId === prop.id && cryoSeq.phase === 'heal';
        if (prop.used) {
          // Permanently spent darkened glass chamber aligned pixel-exact over sector1_heal_bg.png!
          const spentTex = this.propTextures.get('heal_chamber_spent');
          if (spentTex) {
            const sp = new Sprite(spentTex);
            sp.anchor.set(0, 0);
            sp.position.set(270, 97);
            sp.tint = envTint;
            sp.zIndex = 12;
            this.ySortLayer.addChild(sp);
          }
        } else if (isHealingInside) {
          // Translucent glowing bio-mint glass dome rendered OVER our full-size 34px Captain standing inside!
          const canopyTex = this.propTextures.get('heal_chamber_canopy');
          if (canopyTex) {
            const sp = new Sprite(canopyTex);
            sp.anchor.set(0, 0);
            sp.position.set(270, 97);
            sp.tint = envTint;
            sp.zIndex = Math.round(snapshot.captain.y + 8);
            this.ySortLayer.addChild(sp);
          }
          // Sweeping 1px bio-mint medical cryo scan beam across the glass cylinder!
          // 2.1.3: slow, calm sweep (150-tick period, sine ease) + faint trailing beam
          const heal = cryoSeq ?? undefined;
          const elapsedHeal = heal ? heal.totalTicks - heal.ticks : snapshot.tick;
          const sweepT = (elapsedHeal % 150) / 150;
          const ease = 0.5 - 0.5 * Math.cos(sweepT * Math.PI * 2);
          const scanY = Math.round(148 + ease * 58);
          const trailY = Math.round(148 + (0.5 - 0.5 * Math.cos(Math.max(0, sweepT - 0.04) * Math.PI * 2)) * 58);
          this.vfxPixelGraphics.rect(295, scanY, 50, 1).fill({ color: 0xb2fff4, alpha: 0.7 });
          this.vfxPixelGraphics.rect(296, scanY + 1, 48, 1).fill({ color: 0x4de6d4, alpha: 0.3 });
          if (trailY !== scanY) this.vfxPixelGraphics.rect(296, trailY, 48, 1).fill({ color: 0x4de6d4, alpha: 0.25 });
        }
        continue;
      }

      if (prop.kind === 'return_grapple') {
        const tex = this.propTextures.get('return_grapple');
        if (!tex) continue;
        // Braided salvage cable hangs straight DOWN from ceiling breach (y=0) to claw at y=174!
        let pullUpOffset = 0;
        if (grappleSeq) {
          const t = 1 - grappleSeq.ticks / Math.max(1, grappleSeq.totalTicks);
          pullUpOffset = Math.round(t * t * 150);
        }
        const swayX = grappleSeq ? 0 : Math.round(Math.sin(snapshot.tick * 0.05) * 1);
        const sp = new Sprite(tex);
        sp.anchor.set(0.5, 0.0);
        sp.position.set(Math.round(prop.x + swayX), -pullUpOffset);
        sp.tint = envTint;
        sp.zIndex = Math.round(prop.y + 8);
        this.ySortLayer.addChild(sp);

        // Soft floor shadow directly beneath dangling claw
        if (pullUpOffset < 100) {
          const cShadow = new Sprite(this.relicShadowTex);
          cShadow.anchor.set(0.5, 0.5);
          cShadow.alpha = Math.max(0, 0.42 * (1 - pullUpOffset / 100));
          cShadow.position.set(Math.round(prop.x + swayX), Math.round(prop.y + 10));
          cShadow.zIndex = Math.round(prop.y - 10);
          this.ySortLayer.addChild(cShadow);
        }
        continue;
      }

      if (prop.kind === 'wreck_terminal') {
        // Floor-bolted Blackbox Terminal is baked seamlessly into sector1_camp_bg.png!
        // Add subtle live blinking amber CRT cursor dot on screen so it feels powered & interactive.
        if (snapshot.tick % 48 < 26) {
          this.vfxPixelGraphics.rect(188, 174, 2, 2).fill({ color: 0xffc864, alpha: 0.8 });
        }
        continue;
      }

      if (prop.kind === 'floor_hatch') {
        // Closed hatch frame + leaves are baked into sector1_boss_bg.png. 2.1.3: leaves slide apart into the frame (≈2 s),
        // revealing a simple dark shaft (no mask: sub-rect textures are cropped per integer offset).
        if (prop.unlocked) {
          const HX = 250, HY = 128, HW = 142, HH = 112, SEAM_X = 317;
          const t = prop.openTicks ?? 128;
          const shaftTex = this.propTextures.get('boss_hatch_shaft');
          const leafL = this.propTextures.get('boss_hatch_leaf_l');
          const leafR = this.propTextures.get('boss_hatch_leaf_r');
          if (shaftTex && leafL && leafR) {
            const sh = new Sprite(shaftTex);
            sh.position.set(HX, HY);
            sh.tint = envTint;
            sh.zIndex = 12;
            this.ySortLayer.addChild(sh);
            // 2.1.6-C: lift platform = pre-rendered depth frame (fills the opening exactly when flush; deep = small + dark,
            // vanishing point = shaft centre). Visible from the first unlock tick: the leaves slide open over the deep platform.
            const lf = this.liftFrame(this.liftDepth(snapshot, prop.liftTicks ?? LIFT_UP_TICKS));
            const tiltIdx = this.liftTiltFrame(snapshot);
            const depthTex = tiltIdx >= 0
              ? this.sheetFrameTex('boss_lift_tilt', LIFT_TILT_FRAMES, tiltIdx)
              : this.sheetFrameTex('boss_lift_depth', LIFT_DEPTH_FRAMES, lf.k);
            if (depthTex) {
              const pl = new Sprite(depthTex);
              pl.position.set(HX, HY);
              // 2.1.9: Plattform war heller als der Raum -> ~22 % abdunkeln (nur Laufzeit-Tint, Sheet bleibt)
              const pg = Math.round(255 * 0.78 * (1 - 0.8 * lf.z));
              pl.tint = multiplyTint(envTint, (pg << 16) | (pg << 8) | pg);
              pl.zIndex = 12.5;
              this.ySortLayer.addChild(pl);
            }
            const slideT = Math.max(0, Math.min(1, (t - 36) / 84));
            const eased = 0.5 - 0.5 * Math.cos(slideT * Math.PI);
            const leafW = [SEAM_X - HX, HX + HW - SEAM_X];
            const d = [Math.round(eased * leafW[0]), Math.round(eased * leafW[1])];
            if (d[0] < leafW[0]) {
              const sub = this.hatchLeafTex('l', leafL, d[0], leafW[0]);
              const sp = new Sprite(sub);
              sp.position.set(HX, HY);
              sp.tint = envTint;
              sp.zIndex = 13;
              this.ySortLayer.addChild(sp);
            }
            if (d[1] < leafW[1]) {
              const sub = this.hatchLeafTex('r', leafR, d[1], leafW[1]);
              const sp = new Sprite(sub);
              sp.position.set(SEAM_X + d[1], HY);
              sp.tint = envTint;
              sp.zIndex = 13;
              this.ySortLayer.addChild(sp);
            }
            // Unlock blink: the two red status LEDs turn green (pixel rects, 24 ticks)
            if (t < 24) {
              const green = Math.floor(t / 6) % 2 === 1;
              const c = green ? 0x6ee08a : 0xe04a3a;
              this.vfxPixelGraphics.rect(233, 117, 4, 3).fill({ color: c, alpha: 0.9 });
              this.vfxPixelGraphics.rect(402, 117, 4, 3).fill({ color: c, alpha: 0.9 });
            } else if (t < 128) {
              this.vfxPixelGraphics.rect(233, 117, 4, 3).fill({ color: 0x6ee08a, alpha: 0.9 });
              this.vfxPixelGraphics.rect(402, 117, 4, 3).fill({ color: 0x6ee08a, alpha: 0.9 });
            }
          }
        }
        continue;
      }
    }

    // 1e) Environmental Derelict Ship Scrap & Broken Tech Debris (Solid Cover + Smashable Rubble)
    for (const deb of snapshot.debris) {
      if (deb.broken) continue;
      const isRubble = deb.kind !== 'barrel';
      // 2.1.5-B: rubble piles = 3 variants per size (stable by id), contact shadow is baked into the sprite
      const tex = this.propTextures.get(isRubble ? `${deb.kind}${(deb.id % 3) + 1}` : 'debris_barrel');
      if (!tex) continue;

      if (!isRubble) {
        const dShadow = new Sprite(this.relicShadowTex);
        dShadow.anchor.set(0.5, 0.5);
        dShadow.alpha = 0.26;
        dShadow.position.set(Math.round(deb.x), Math.round(deb.y - 1));
        dShadow.zIndex = Math.round(deb.y - 2);
        this.ySortLayer.addChild(dShadow);
      }

      const sp = new Sprite(tex);
      sp.anchor.set(0.5, 0.88);
      sp.position.set(Math.round(deb.x), Math.round(deb.y + 2));
      sp.tint = envTint;
      sp.zIndex = Math.round(deb.y);
      if (deb.hitFlashTicks > 0) sp.filters = [this.whiteFlashFilter];
      this.ySortLayer.addChild(sp);
    }

    // 2) Openable Sector-1 Salvage Chests (locked during combat -> unlock when enemies defeated!)
    const hasLiveEnemies = snapshot.enemies.some((e) => e.phase !== 'dead');
    for (const crate of snapshot.crates) {
      const shadow = new Sprite(this.crateShadowTex);
      shadow.anchor.set(0.5, 0.5);
      shadow.alpha = 0.3;
      shadow.position.set(Math.round(crate.x), Math.round(crate.y - 1));
      shadow.zIndex = Math.round(crate.y - 1);
      this.ySortLayer.addChild(shadow);

      // 2.1.5-C: 10-frame lid-flip (anticipation -> lid rises -> inner face -> overshoot -> rest), 3 ticks/frame, driven by openingTicks (30 -> 0)
      const sample =
        crate.opened && crate.openingTicks > 0
          ? this.animator.sampleFrame('cargo_crate', 'opening', Math.max(0, Math.min(9, Math.floor((CHEST_OPEN_TICKS - crate.openingTicks) / 3))))
          : this.animator.sample('cargo_crate', crate.opened ? 'open' : 'closed', 0);
      if (sample) {
        const s = new Sprite(sample.texture);
        s.anchor.set(sample.clip.anchor[0], sample.clip.anchor[1]);
        s.position.set(Math.round(crate.x), Math.round(crate.y));
        s.tint = envTint;
        s.zIndex = Math.round(crate.y);
        if (hasLiveEnemies && !crate.opened) {
          s.tint = multiplyTint(envTint, 0xb4bcc8);
        }
        if (crate.openingTicks > CHEST_OPEN_TICKS - 2) s.filters = [this.whiteFlashFilter];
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
        s.tint = envTint;
        s.zIndex = Math.round(loot.y + 1);
        this.ySortLayer.addChild(s);
      }
    }

    // 4) Captain (V7.1 Retro Ceramic Salvage Robot · ALWAYS full 1:1 34px scale — including inside the monumental Cryo-Med Bay!)
    const cap = snapshot.captain;
    const isFalling = cap.action === 'fall' && cap.fallTicks > 0;
    const isInsideCryoPod = cryoSeq?.phase === 'heal';
    const isRidingCable = grappleSeq !== null;
    const inDoorClose = exitSeq?.kind === 'door' && exitSeq.phase === 'close';
    const hatchProp = snapshot.props.find((pp) => pp.kind === 'floor_hatch');
    // 2.1.7: the robot stays on the deep platform while the leaves close over him (leaves z 13 > ride z 12.7);
    // on the landing deck he rides up the same way.
    const onLift = exitSeq?.kind === 'hatch' && (exitSeq.phase === 'sink' || exitSeq.phase === 'tilt' || exitSeq.phase === 'close');
    const hatchRide = onLift ? this.liftFrame(this.liftDepth(snapshot, hatchProp?.liftTicks ?? LIFT_UP_TICKS)) : null;
    // 2.1.3: Captain floats gently inside the Cryo-Med chamber (render-only, whole pixels; shadow stays on the floor)
    let hoverY = 0;
    if (cryoSeq?.phase === 'heal') {
      const el = cryoSeq.totalTicks - cryoSeq.ticks;
      const rise = Math.min(1, el / 30);
      const fall = Math.min(1, cryoSeq.ticks / 24);
      const eased = (t: number) => 1 - (1 - t) * (1 - t);
      const breathe = Math.sin((el / 120) * Math.PI * 2) * 0.5;
      hoverY = -Math.round(Math.min(eased(rise), fall) * (8 + breathe));   // 2.1.13: höher schweben
    }

    if (!isFalling && !isInsideCryoPod && !isRidingCable && !inDoorClose && !(hatchRide && hatchRide.k > 0) && snapshot.debug.showLightLayer) {
      const behindGlow = new Sprite(this.behindGlowTex);
      behindGlow.anchor.set(0.5, 0.5);
      behindGlow.alpha = 0.08;
      behindGlow.position.set(Math.round(cap.x), Math.round(cap.y - 16));
      behindGlow.zIndex = Math.round(cap.y - 2);
      this.ySortLayer.addChild(behindGlow);
    }

    // 2.1.11: lift crash arrival – the captain drops in from above the screen (accelerating), shadow grows on the floor
    const dropSeq = snapshot.floor.exitSequence?.kind === 'lift_arrive' && snapshot.floor.exitSequence.phase === 'sink' ? snapshot.floor.exitSequence : null;
    if (dropSeq) {
      const pr = 1 - dropSeq.ticks / Math.max(1, dropSeq.totalTicks);
      hoverY = -Math.round(230 * (1 - pr * pr));
    }
    if (!isFalling && !isRidingCable && !inDoorClose && !(hatchRide && hatchRide.k > 0)) {
      const capShadow = new Sprite(this.captainShadowTex);
      capShadow.anchor.set(0.5, 0.5);
      capShadow.alpha = dropSeq ? 0.44 * (1 - dropSeq.ticks / Math.max(1, dropSeq.totalTicks)) : isInsideCryoPod ? (hoverY < -2 ? 0.2 : 0.26) : cap.action === 'dash' ? 0.26 : 0.44;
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

    // 2.1.12: crash arrival – tumbling while falling (frame 0), then lying and getting up (Art-Gen sheet armors/<set>/getup.png)
    const lift = snapshot.floor.exitSequence?.kind === 'lift_arrive' ? snapshot.floor.exitSequence : null;
    if (lift && (lift.phase === 'sink' || lift.phase === 'getup')) {
      let gi = 0;
      if (lift.phase === 'getup') {
        const t = lift.totalTicks - lift.ticks;
        gi = t < 22 ? 0 : t < 36 ? 1 : t < 48 ? 2 : t < 60 ? 3 : t < 72 ? 4 : 5;
      }
      const gs = this.animator.sampleFrame('captain', 'getup', gi);
      if (gs) capSample = gs;
    }
    // 2.1.13: Kryo-Kapsel – Arme langsam nach außen, Augen zu (Art-Gen-Sheet armors/<set>/heal.png: 0 Ruhe, 1 Arme hoch, 2 Arme breit/Augen zu)
    if (cryoSeq?.phase === 'heal') {
      const el = cryoSeq.totalTicks - cryoSeq.ticks;
      const hi = el < 22 ? 0 : el < 40 ? 1 : cryoSeq.ticks > 52 ? 2 : cryoSeq.ticks > 30 ? 1 : 0;
      const hs = this.animator.sampleFrame('captain', 'heal', hi);
      if (hs) capSample = hs;
    }
    if (capSample) {
      let capTex = capSample.texture;
      if (hatchRide && hatchRide.k > 0) {
        // 2.1.6-C: riding down = robot depth frame in the same scale as the platform (pre-rendered, no runtime scaling)
        const ride = this.animator.sampleFrame('captain', 'lift_ride', hatchRide.k);
        if (ride) {
          const cx = HATCH_RECT.x + HATCH_RECT.w / 2, cy = HATCH_RECT.y + HATCH_RECT.h / 2;
          const rs = new Sprite(ride.texture);
          rs.anchor.set(ride.clip.anchor[0], ride.clip.anchor[1]);
          // 2.2.2: kippt die Plattform, verliert der Captain den Halt (Art-Gen-Sheet lift_slide, 5 Posen) und stürzt in den Schacht
          const slide = this.liftSlide(snapshot);
          const sl = slide && slide.f >= 0 ? this.animator.sampleFrame('captain', 'lift_slide', slide.f) : null;
          if (sl) rs.texture = sl.texture;
          const ti = this.liftTiltFrame(snapshot);
          const ox = slide ? slide.x : 0, oy = slide ? slide.y : 0;
          rs.position.set(Math.round(cx + (cap.x - cx) * hatchRide.s) + ox, Math.round(cy + 8 * hatchRide.z + (cap.y - cy) * hatchRide.s) + oy);
          const dark = slide ? slide.dark : 1;
          const dg = Math.round(255 * dark);
          rs.tint = multiplyTint(envTint, multiplyTint(hatchRide.shade, (dg << 16) | (dg << 8) | dg));
          rs.visible = ti < LIFT_TILT_FRAMES - 1 && (!slide || slide.f !== -2);
          rs.zIndex = 12.7;
          this.ySortLayer.addChild(rs);
        }
        capTex = Texture.EMPTY;
      }
      // 2.1.11: lift crash hint -> the captain is not on stage yet (black screen overlay is drawn by the world layer)
      if (exitSeq?.kind === 'lift_arrive' && exitSeq.phase === 'rise') capTex = Texture.EMPTY;
      const s = new Sprite(capTex);
      s.anchor.set(capSample.clip.anchor[0], (capSample.clip.anchor[1] * capSample.texture.frame.height) / Math.max(1, capTex.frame.height));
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
        s.position.set(Math.round(cap.x + windupBackX), Math.round(cap.y) + hoverY);
        s.scale.set(capSample.clip.flipX ? -1 : 1, 1);
        // 2.1.7-B: while the leaves close the robot always sorts BEHIND them (door z: N 68, S WORLD_HEIGHT+4, W/E 12)
        s.zIndex = isRidingCable
          ? 260
          : inDoorClose
            ? exitSeq?.dir === 'west' || exitSeq?.dir === 'east'
              ? 6
              : exitSeq?.dir === 'north'
                ? Math.min(Math.round(cap.y), 67)
                : Math.min(Math.round(cap.y), WORLD_HEIGHT + 3)
            : Math.round(cap.y);
        if (cap.hitFlashTicks > 0) {
          s.filters = [this.redFlashFilter];
        } else if (cap.parryFlashTicks > 6) {
          s.filters = [this.whiteFlashFilter];
        } else if (cap.iFrameTicks > 0 && cap.action !== 'dash' && !isInsideCryoPod && Math.floor(cap.iFrameTicks / 3) % 2 === 0) {
          s.alpha = 0.55;
        }
      }
      const doorPass = exitSeq && (exitSeq.kind === 'door' || exitSeq.kind === 'arrive') && exitSeq.dir ? exitSeq.dir : null;
      if (doorPass && !isFalling && (doorPass === 'west' || doorPass === 'east')) {
        // 2.1.13: Seitentüren – die schräge Rahmenöffnung zerschnitt den Roboter (Fetzen/Kante). Statt harter Maske
        // blendet er auf den letzten Pixeln vor/in der Wandlinie weich aus (arrive: umgekehrt, gleiche Formel).
        const dm = doorWallData[doorPass === 'west' ? 'w' : 'e'];
        const edge = doorPass === 'west' ? dm.x + dm.w : dm.x;
        const goalX = doorPass === 'west' ? 44 : 596;
        const d = doorPass === 'west' ? (edge + 6) - cap.x : cap.x - (edge - 6);
        const span = Math.abs(goalX - (doorPass === 'west' ? edge + 6 : edge - 6));
        s.mask = null;
        s.alpha = Math.max(0, Math.min(1, 1 - d / Math.max(1, span)));
      } else if (doorPass === 'south' && !isFalling) {
        // 2.1.13d: Südtür wie die Seitentüren: weich ausblenden statt Maskenkante (Kopf über der Rahmenkante)
        const dm = doorWallData.s;
        s.mask = null;
        s.alpha = Math.max(0, Math.min(1, 1 - (cap.y - (dm.y - 4)) / 22));
      } else if (doorPass && !isFalling) {
        const mk = this.doorClipMask(doorPass === 'north' ? 'n' : doorPass === 'south' ? 's' : doorPass === 'west' ? 'w' : 'e');
        this.ySortLayer.addChild(mk);
        s.mask = mk;
      } else {
        s.mask = null;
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

      // 2.2-A1: neue Archetypen haben eigene recover/hurt-Sheets; idle vs. move über `moving` (Stop-and-Go-Pausen)
      const hasOwnStates = enemy.archetype !== 'crawler' && enemy.archetype !== 'phase_stalker';
      // Bohrer steckt in fester Wand (nicht Abgrund): eigene Pose je Richtung, bleibt auch bei Treffern stehen
      const stuck = enemy.phase === 'recover' && enemy.lungeBlocked && enemy.stuckDir !== null;
      const animPhase =
        enemy.phase === 'dead'
          ? 'death'
          : hasOwnStates && enemy.hitFlashTicks > 0
            ? 'hurt'
            : enemy.phase === 'plant_telegraph'
              ? 'telegraph'
              : enemy.phase === 'lunge'
                ? 'attack'
                : enemy.phase === 'recover' && (hasOwnStates || enemy.archetype === 'phase_stalker')
                  ? 'recover'
                  : enemy.phase === 'stunned' && hasOwnStates
                    ? 'hurt'
                    : enemy.phase === 'stalk' && (enemy.moving || !hasOwnStates)
                      ? 'move'
                      : 'idle';
      const stateKey = stuck ? `stuck_${enemy.stuckDir}` : `${animPhase}_${enemy.facing}`;
      const tracker = this.enemyAnimState.get(enemy.id) ?? { key: '', elapsed: 0 };
      if (tracker.key !== stateKey) {
        tracker.key = stateKey;
        tracker.elapsed = 0;
      } else {
        tracker.elapsed += animDt;
      }
      this.enemyAnimState.set(enemy.id, tracker);

      const eDef = getEnemyDef(enemy.typeId);
      const eShadow = new Sprite(eDef.targetHeightPx <= 26 ? this.mobShadowTex : this.captainShadowTex);
      eShadow.anchor.set(0.5, 0.5);
      eShadow.alpha = enemy.phase === 'dead' ? 0.2 : 0.42;
      eShadow.position.set(Math.round(enemy.x), Math.round(enemy.y - 1));
      eShadow.zIndex = Math.round(enemy.y - 1);
      this.ySortLayer.addChild(eShadow);

      const sample = this.animator.sample(enemy.typeId, stateKey, tracker.elapsed);
      if (sample) {
        const s = new Sprite(sample.texture);
        s.anchor.set(sample.clip.anchor[0], sample.clip.anchor[1]);
        let jitterX = enemy.phase === 'plant_telegraph' ? (snapshot.tick % 2 === 0 ? -1 : 1) : 0;
        let plantY = enemy.phase === 'plant_telegraph' ? 1 : 0;
        if (stuck) {
          // Ruckeln beim Freizerren: entlang der Bohr-Achse, die ersten Ticks nach dem Aufprall stärker
          const amp = tracker.elapsed < 0.22 ? 2 : 1;
          const pull = Math.floor(snapshot.tick / 3) % 2 === 0 ? -amp : 0;
          // Bohrer-Ende im Sheet = Zellspalte 38 (vom Art-Gen an der Wandlinie abgeschnitten, extract_p22a_spider.py),
          // Fußbox-Vorderkante = x+10 (ENEMY_FOOT_HALF_W, Sim schiebt sie bündig an die Kante).
          // Hindernis (Kiste/Trümmer): 3 px zurück -> Bohrer endet genau an der Objektkante statt darüber.
          // Raumwand: die gemalte Wandfläche beginnt ~5 px hinter der Laufgrenze -> 5 px vor, sonst klafft eine Lücke.
          const embed = enemy.stuckOnWall ? -5 : 3;
          if (enemy.stuckDir === 'left' || enemy.stuckDir === 'right') jitterX = enemy.stuckDir === 'right' ? pull - embed : embed - pull;
          else plantY = enemy.stuckDir === 'down' ? pull : -pull;
        }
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
        } else if (enemy.blockFlashTicks > 0) {
          s.tint = 0xc8d4e8; // geblockt: kurzer kühler Metall-Schimmer statt White-Flash
        }
        this.ySortLayer.addChild(s);
      }

      // Authentic sleek Moonlighter mini HP bar: warm tan empty track + yellow damage trail + coral fill + mint end-pips (ZERO ugly black box!)
      if (enemy.phase !== 'dead' && enemy.hp < enemy.maxHp) {
        const barW = 18;
        const bx = Math.round(enemy.x - barW * 0.5);
        const by = Math.round(enemy.y - (enemy.archetype === 'crawler' ? 24 : eDef.targetHeightPx + 6));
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
    for (const bl of snapshot.room.blockers) {
      g.rect(bl.x, bl.y, bl.w, bl.h).stroke({ width: 1, color: 0xf46a4e, alpha: 0.85 });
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
