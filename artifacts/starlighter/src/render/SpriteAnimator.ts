import { Rectangle, Texture } from 'pixi.js';
import animationsManifest from '../../data/animations.json';
import { getAllArmors, getArmorProfile } from '../core/combat.ts';
import type { ArmorId } from '../core/types.ts';
import { generatePlaceholderSheet } from './PlaceholderAtlas.ts';

export interface AnimationStateDef {
  sheet: string;
  armorFile?: string;
  fallbackState?: string;
  placeholder?: string;
  frames: number;
  startFrame?: number;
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
  armorSets?: Record<string, string>;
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
  isRealPng: boolean;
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
  startFrame = 0,
): Texture[] {
  const baseTexture = Texture.from({
    resource: source,
    scaleMode: 'nearest',
  });
  const list: Texture[] = [];
  for (let i = 0; i < frames; i++) {
    const frameRect = new Rectangle((startFrame + i) * cellW, 0, cellW, cellH);
    list.push(
      new Texture({
        source: baseTexture.source,
        frame: frameRect,
      }),
    );
  }
  return list;
}

/**
 * Data-driven sprite registry supporting dedicated per-armor sprite sets
 * (`assets/prod/armors/<spriteSetId>/*.png`) and pure PNG combat VFX overlays
 * (`assets/prod/vfx/*.png`). Falls back cleanly to `captain_mk1` real PNGs
 * while new armor sheets are still being produced (zero code-drawn character placeholders).
 */
export class SpriteAnimatorRegistry {
  private readonly manifest = animationsManifest as unknown as AnimationManifest;
  private readonly clips = new Map<string, CompiledClip>();
  private readonly sourceCache = new Map<string, HTMLImageElement | HTMLCanvasElement>();
  private readonly realPngSet = new Set<string>();
  private readonly armorClips = new Map<string, Map<string, CompiledClip>>();
  private activeArmorId: ArmorId = 'salvage_mk1';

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

    // Also probe per-armor sprite directories (`assets/prod/armors/<spriteSetId>/<armorFile>`)
    const captainDef = this.manifest.entities.captain;
    const armorProbePaths = new Set<string>();
    if (captainDef) {
      for (const armor of getAllArmors()) {
        for (const stateDef of Object.values(captainDef.states)) {
          if (stateDef.armorFile) {
            armorProbePaths.add(`${armor.assetDir}/${stateDef.armorFile}`);
          }
        }
      }
    }

    const allLoads = Array.from(new Set([...sheetPaths, ...armorProbePaths]));
    await Promise.all(
      allLoads.map(async (sheetPath) => {
        const loaded = await tryLoadImage(`/${sheetPath}`);
        if (loaded) {
          this.sourceCache.set(sheetPath, loaded);
          this.realPngSet.add(sheetPath);
        } else if (placeholderMap.has(sheetPath)) {
          this.sourceCache.set(sheetPath, generatePlaceholderSheet(placeholderMap.get(sheetPath)!));
        }
      }),
    );

    // Compile base entity clips (never fall back to code placeholders for characters!)
    for (const [entityKey, entityDef] of Object.entries(this.manifest.entities)) {
      for (const [stateKey, stateDef] of Object.entries(entityDef.states)) {
        const source = this.sourceCache.get(stateDef.sheet);
        if (!source) continue;
        this.clips.set(
          `${entityKey}:${stateKey}`,
          this.compileClip(source, stateDef, entityDef, this.realPngSet.has(stateDef.sheet)),
        );
      }

      // Resolve clean fallbackState pointers (e.g. attack_light_right -> walk_right until PNG is added)
      for (const [stateKey, stateDef] of Object.entries(entityDef.states)) {
        if (this.clips.has(`${entityKey}:${stateKey}`)) continue;
        if (stateDef.fallbackState) {
          const fb = this.clips.get(`${entityKey}:${stateDef.fallbackState}`);
          if (fb) {
            this.clips.set(`${entityKey}:${stateKey}`, {
              ...fb,
              flipX: Boolean(stateDef.flipX ?? fb.flipX),
            });
          }
        }
      }
    }

    // Compile per-armor sprite sets (`captain_mk1`, `captain_mk2_titan`, `captain_mk3_crystal`, `captain_mk4_elder`)
    if (captainDef) {
      for (const armor of getAllArmors()) {
        const clipMap = new Map<string, CompiledClip>();
        for (const [stateKey, stateDef] of Object.entries(captainDef.states)) {
          if (!stateDef.armorFile) continue;
          const armorSheetPath = `${armor.assetDir}/${stateDef.armorFile}`;
          const armorSource = this.sourceCache.get(armorSheetPath);
          if (armorSource) {
            clipMap.set(stateKey, this.compileClip(armorSource, stateDef, captainDef, true));
          }
        }
        // Within an armor set, allow missing combat states to fall back to that same armor's walk/idle first
        for (const [stateKey, stateDef] of Object.entries(captainDef.states)) {
          if (!stateDef.armorFile || clipMap.has(stateKey)) continue;
          if (stateDef.fallbackState && clipMap.has(stateDef.fallbackState)) {
            const fb = clipMap.get(stateDef.fallbackState)!;
            clipMap.set(stateKey, { ...fb, flipX: Boolean(stateDef.flipX ?? fb.flipX) });
          }
        }
        this.armorClips.set(armor.spriteSetId, clipMap);
      }
    }
  }

  private compileClip(
    source: HTMLImageElement | HTMLCanvasElement,
    stateDef: AnimationStateDef,
    entityDef: EntityAnimationDef,
    isRealPng: boolean,
  ): CompiledClip {
    const cellW = stateDef.cellWidth ?? entityDef.cellWidth;
    const cellH = stateDef.cellHeight ?? entityDef.cellHeight;
    const maxFrames = Math.max(1, Math.floor(source.width / cellW));
    const startFrame = Math.min(stateDef.startFrame ?? 0, maxFrames - 1);
    const frameCount = Math.min(stateDef.frames, maxFrames - startFrame);
    const textures = sliceSheetToTextures(source, frameCount, cellW, cellH, startFrame);
    return {
      textures,
      fps: stateDef.fps,
      loop: stateDef.loop,
      flipX: Boolean(stateDef.flipX),
      anchor: entityDef.anchor,
      cellWidth: cellW,
      cellHeight: cellH,
      isRealPng,
    };
  }

  /**
   * Selects active Captain armor sprite set (`captain_mk1`, `captain_mk2_titan`, etc.).
   * Automatically uses real PNGs under `assets/prod/armors/<spriteSetId>/` when present,
   * and falls back cleanly to `captain_mk1` otherwise.
   */
  setCaptainArmor(armorId: ArmorId): void {
    this.activeArmorId = armorId;
  }

  getClip(entity: string, state: string): CompiledClip | null {
    if (entity === 'captain') {
      const armor = getArmorProfile(this.activeArmorId);
      const armorClip = this.armorClips.get(armor.spriteSetId)?.get(state);
      if (armorClip) return armorClip;
      // Fallback to captain_mk1 folder if populated
      const mk1Clip = this.armorClips.get('captain_mk1')?.get(state);
      if (mk1Clip) return mk1Clip;
    }
    return this.clips.get(`${entity}:${state}`) ?? null;
  }

  sample(
    entity: string,
    state: string,
    elapsedSeconds: number,
  ): { texture: Texture; clip: CompiledClip; frameIndex: number } | null {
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

  sampleFrame(
    entity: string,
    state: string,
    frameIndex: number,
  ): { texture: Texture; clip: CompiledClip } | null {
    const clip = this.getClip(entity, state);
    if (!clip || clip.textures.length === 0) return null;
    const clamped = Math.max(0, Math.min(clip.textures.length - 1, frameIndex));
    return {
      texture: clip.textures[clamped]!,
      clip,
    };
  }
}
