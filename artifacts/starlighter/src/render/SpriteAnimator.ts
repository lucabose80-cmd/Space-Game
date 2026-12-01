import { Rectangle, Texture } from 'pixi.js';
import animationsManifest from '../../data/animations.json';
import { generatePlaceholderSheet } from './PlaceholderAtlas.ts';

export interface AnimationStateDef {
  sheet: string;
  placeholder?: string;
  frames: number;
  fps: number;
  loop: boolean;
  flipX?: boolean;
  cellWidth?: number;
  cellHeight?: number;
}

export interface EntityAnimationDef {
  cellWidth: number;
  cellHeight: number;
  anchor: [number, number];
  states: Record<string, AnimationStateDef>;
}

export interface AnimationManifest {
  version: number;
  entities: Record<string, EntityAnimationDef>;
}

export interface CompiledClip {
  textures: Texture[];
  fps: number;
  loop: boolean;
  flipX: boolean;
  anchor: [number, number];
  cellWidth: number;
  cellHeight: number;
}

async function tryLoadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function sliceSheetToTextures(
  source: HTMLImageElement | HTMLCanvasElement,
  frames: number,
  cellW: number,
  cellH: number,
): Texture[] {
  const baseTexture = Texture.from({
    resource: source,
    scaleMode: 'nearest',
  });
  const list: Texture[] = [];
  for (let i = 0; i < frames; i++) {
    const frameRect = new Rectangle(i * cellW, 0, cellW, cellH);
    list.push(
      new Texture({
        source: baseTexture.source,
        frame: frameRect,
      }),
    );
  }
  return list;
}

export class SpriteAnimatorRegistry {
  private readonly manifest = animationsManifest as unknown as AnimationManifest;
  private readonly clips = new Map<string, CompiledClip>();
  private readonly sourceCache = new Map<string, HTMLImageElement | HTMLCanvasElement>();

  async init(): Promise<void> {
    const sheetPaths = new Set<string>();
    const placeholderMap = new Map<string, string>();

    for (const entityDef of Object.values(this.manifest.entities)) {
      for (const stateDef of Object.values(entityDef.states)) {
        sheetPaths.add(stateDef.sheet);
        if (stateDef.placeholder) {
          placeholderMap.set(stateDef.sheet, stateDef.placeholder);
        }
      }
    }

    // Attempt loading real PNGs from assets/prod/ first; fall back to palette-locked procedural pixel sheets
    await Promise.all(
      Array.from(sheetPaths).map(async (sheetPath) => {
        const loaded = await tryLoadImage(`/${sheetPath}`);
        if (loaded) {
          this.sourceCache.set(sheetPath, loaded);
        } else {
          const fallbackKey = placeholderMap.get(sheetPath) ?? sheetPath;
          this.sourceCache.set(sheetPath, generatePlaceholderSheet(fallbackKey));
        }
      }),
    );

    // Slice every state in animations.json into crisp nearest-neighbor frame textures
    for (const [entityKey, entityDef] of Object.entries(this.manifest.entities)) {
      for (const [stateKey, stateDef] of Object.entries(entityDef.states)) {
        const source = this.sourceCache.get(stateDef.sheet);
        if (!source) continue;
        const cellW = stateDef.cellWidth ?? entityDef.cellWidth;
        const cellH = stateDef.cellHeight ?? entityDef.cellHeight;
        const textures = sliceSheetToTextures(source, stateDef.frames, cellW, cellH);
        this.clips.set(`${entityKey}:${stateKey}`, {
          textures,
          fps: stateDef.fps,
          loop: stateDef.loop,
          flipX: Boolean(stateDef.flipX),
          anchor: entityDef.anchor,
          cellWidth: cellW,
          cellHeight: cellH,
        });
      }
    }
  }

  getClip(entity: string, state: string): CompiledClip | null {
    return this.clips.get(`${entity}:${state}`) ?? null;
  }

  sample(entity: string, state: string, elapsedSeconds: number): { texture: Texture; clip: CompiledClip; frameIndex: number } | null {
    const clip = this.getClip(entity, state);
    if (!clip || clip.textures.length === 0) return null;
    const rawFrame = Math.floor(Math.max(0, elapsedSeconds) * clip.fps);
    const frameIndex = clip.loop
      ? rawFrame % clip.textures.length
      : Math.min(clip.textures.length - 1, rawFrame);
    return {
      texture: clip.textures[frameIndex]!,
      clip,
      frameIndex,
    };
  }
}
