/** Runtime contract for the isolated ?newgame animation probe. Fails loudly; no static fallback. */
export const DIRECTIONS = ['down', 'up', 'left', 'right'] as const;
export const ACTIONS = ['idle', 'walk', 'roll'] as const;
export type Direction = (typeof DIRECTIONS)[number];
export type Action = (typeof ACTIONS)[number];
export type ClipId = `${Action}-${Direction}`;

export const CELL_WIDTH = 48;
export const CELL_HEIGHT = 64;
export const SCALE = 3;
export const FOOT_X = 24;
export const FOOT_Y = 60;
export const EXPECTED_FRAMES: Record<Action, number> = { idle: 6, walk: 8, roll: 8 };
export const EXPECTED_TOTAL_FRAMES = 88;

export interface ClipSpec { url: string; frames: number; fps: number; loop: boolean }
export interface LoadedClip extends ClipSpec { id: ClipId; image: HTMLImageElement }
export interface LoadedAnimation { clips: Record<ClipId, LoadedClip>; totalFrames: number; provenance: unknown }

const base = (): string => import.meta.env.BASE_URL;
const withBase = (path: string): string => `${base()}${path.replace(/^\/+/, '')}`;

export const clipId = (action: Action, dir: Direction): ClipId => `${action}-${dir}`;

function fail(msg: string): never {
  throw new Error(msg);
}

export async function loadAnimation(onProgress?: (done: number, total: number) => void): Promise<LoadedAnimation> {
  const res = await fetch(withBase('art/newgame/animation/manifest.json'), { cache: 'no-cache' });
  if (!res.ok) fail(`Animations-Manifest fehlt (HTTP ${res.status}).`);
  let raw: unknown;
  try { raw = await res.json(); } catch { fail('Animations-Manifest ist kein gültiges JSON.'); }
  const m = raw as { cellWidth?: unknown; cellHeight?: unknown; scale?: unknown; clips?: Record<string, Partial<ClipSpec>>; provenance?: unknown };
  if (m.cellWidth !== CELL_WIDTH || m.cellHeight !== CELL_HEIGHT || m.scale !== SCALE) {
    fail(`Manifest-Raster ungültig: erwartet ${CELL_WIDTH}x${CELL_HEIGHT} bei Faktor ${SCALE}.`);
  }
  if (!m.clips || typeof m.clips !== 'object') fail('Manifest enthält keine Clips.');

  const specs: Array<[ClipId, ClipSpec]> = [];
  for (const action of ACTIONS) {
    for (const dir of DIRECTIONS) {
      const id = clipId(action, dir);
      const c = m.clips[id];
      if (!c) fail(`Clip „${id}“ fehlt im Manifest.`);
      if (typeof c.url !== 'string' || !c.url) fail(`Clip „${id}“ hat keine URL.`);
      if (c.frames !== EXPECTED_FRAMES[action]) fail(`Clip „${id}“: ${String(c.frames)} Bilder, erwartet ${EXPECTED_FRAMES[action]}.`);
      if (typeof c.fps !== 'number' || !(c.fps > 0 && c.fps <= 60)) fail(`Clip „${id}“ hat ungültige fps.`);
      if (typeof c.loop !== 'boolean') fail(`Clip „${id}“ hat kein loop-Flag.`);
      if (action === 'roll' && c.loop) fail(`Clip „${id}“ darf nicht loopen.`);
      specs.push([id, { url: c.url, frames: c.frames, fps: c.fps, loop: c.loop }]);
    }
  }
  const totalFrames = specs.reduce((n, [, s]) => n + s.frames, 0);
  if (totalFrames !== EXPECTED_TOTAL_FRAMES) fail(`Insgesamt ${totalFrames} Bilder, erwartet ${EXPECTED_TOTAL_FRAMES}.`);

  let done = 0;
  onProgress?.(0, specs.length);
  const loaded = await Promise.all(specs.map(async ([id, spec]) => {
    const image = new Image();
    image.decoding = 'async';
    image.src = withBase(spec.url);
    try { await image.decode(); } catch { fail(`Sprite-Streifen „${id}“ konnte nicht geladen werden.`); }
    const w = spec.frames * CELL_WIDTH;
    if (image.naturalWidth !== w || image.naturalHeight !== CELL_HEIGHT) {
      fail(`Streifen „${id}“ ist ${image.naturalWidth}x${image.naturalHeight}, erwartet ${w}x${CELL_HEIGHT}.`);
    }
    done += 1;
    onProgress?.(done, specs.length);
    return { id, ...spec, image } as LoadedClip;
  }));
  const clips = Object.fromEntries(loaded.map((c) => [c.id, c])) as Record<ClipId, LoadedClip>;
  return { clips, totalFrames, provenance: m.provenance ?? null };
}
