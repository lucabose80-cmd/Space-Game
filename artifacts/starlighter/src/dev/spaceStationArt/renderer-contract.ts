/**
 * STARLIGHTER shop source-art contract.
 * Background verified as 1920x1080 (16:9); rig pieces use 256x256 SVG viewBoxes.
 * Retain crisp sampling when scaling pixel art; never blur/smooth the scene.
 */
export const SPACE_STATION_ART = {
  width: 1920,
  height: 1080,
  background: './station-shop-background-v3.png',
  backgroundSource: './build-background-v3.py',
  astronautParts: {
    helmet: { src: './astronaut-helmet.svg', pivot: [128, 216] },
    helmetBack: { src: './astronaut-helmet-back.svg', pivot: [128, 216] },
    helmetSide: { src: './astronaut-helmet-side.svg', pivot: [128, 216] },
    torso: { src: './astronaut-torso.svg', pivot: [128, 224] },
    torsoBack: { src: './astronaut-torso-back.svg', pivot: [128, 224] },
    torsoSide: { src: './astronaut-torso-side.svg', pivot: [128, 224] },
    backpack: { src: './astronaut-backpack.svg', pivot: [128, 120], layer: 'behind-torso' },
    upperArm: { src: './astronaut-upper-arm.svg', pivot: [128, 52], childPivot: [128, 196] },
    forearm: { src: './astronaut-forearm.svg', pivot: [128, 52] },
    thigh: { src: './astronaut-thigh.svg', pivot: [128, 52], childPivot: [128, 192] },
    boot: { src: './astronaut-boot.svg', pivot: [128, 52] },
  },
  // `front` is down-facing; `back` is up-facing. Side art is right-facing,
  // with left produced by a horizontal mirror rather than body rotation.
  facing: {
    down: { view: 'front', mirrorX: false, helmet: 'helmet', torso: 'torso' },
    up: { view: 'back', mirrorX: false, helmet: 'helmetBack', torso: 'torsoBack' },
    right: { view: 'side', mirrorX: false, helmet: 'helmetSide', torso: 'torsoSide' },
    left: { view: 'side', mirrorX: true, helmet: 'helmetSide', torso: 'torsoSide' },
  },
} as const;

export type RigPartName = 'helmet' | 'torso' | 'backpack' | 'upperArm' | 'forearm' | 'thigh' | 'boot';
export type FacingDirection = keyof typeof SPACE_STATION_ART.facing;
export type CanvasArt = CanvasImageSource;
export type DirectionalRigImages = {
  shared: Record<Exclude<RigPartName, 'helmet' | 'torso'>, CanvasArt>;
  front: { helmet: CanvasArt; torso: CanvasArt };
  back: { helmet: CanvasArt; torso: CanvasArt };
  side: { helmet: CanvasArt; torso: CanvasArt };
};
export type RigPlacement = {
  x: number;
  y: number;
  rotation?: number;
  scale?: number;
};
export type AstronautPose = Partial<Record<RigPartName, RigPlacement | RigPlacement[]>>;

/** Draw the static 1920×1080 plate at its native world size, without smoothing. */
export function drawStationBackground(
  ctx: CanvasRenderingContext2D,
  image: CanvasArt,
  x = 0,
  y = 0,
): void {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(image, x, y, SPACE_STATION_ART.width, SPACE_STATION_ART.height);
  ctx.restore();
}

/** Draw one part at its world-space pivot; angles are radians. */
export function drawRigPart(
  ctx: CanvasRenderingContext2D,
  image: CanvasArt,
  pivot: readonly [number, number],
  worldX: number,
  worldY: number,
  rotation = 0,
  scale = 1,
  mirrorX = false,
): void {
  ctx.save();
  ctx.translate(worldX, worldY);
  ctx.rotate(rotation);
  ctx.scale(mirrorX ? -scale : scale, scale);
  ctx.imageSmoothingEnabled = false;
  // Explicit source-space size: an SVG with only viewBox may decode as 300×300,
  // which would change every joint anchor if we used the browser's natural size.
  ctx.drawImage(image, -pivot[0], -pivot[1], 256, 256);
  ctx.restore();
}

/**
 * Draw a pose using distinct down/front, up/back and side-profile head/torso
 * illustrations. Left mirrors only the side-facing artwork; it is not a
 * 90-degree rotation of the front-facing body. All view art is fully suited.
 *
 * Provide arrays for paired limbs (for example two thigh and two upperArm
 * placements). Connected animation is caller-owned: calculate each child
 * world pivot from its parent joint and pass the placement for this frame.
 */
export function drawAstronaut(
  ctx: CanvasRenderingContext2D,
  images: DirectionalRigImages,
  pose: AstronautPose,
  direction: FacingDirection = 'down',
): void {
  const facing = SPACE_STATION_ART.facing[direction];
  const view = facing.view === 'front' ? images.front : facing.view === 'back' ? images.back : images.side;
  const order: RigPartName[] = [
    'backpack', 'thigh', 'boot', 'upperArm', 'forearm', 'torso', 'helmet',
  ];

  for (const name of order) {
    const value = pose[name];
    if (!value) continue;
    const placements = Array.isArray(value) ? value : [value];
    for (const placement of placements) {
      const art = name === 'helmet'
        ? view.helmet
        : name === 'torso'
          ? view.torso
          : images.shared[name];
      const partName = name === 'helmet' ? 'helmet'
        : name === 'torso' ? 'torso'
          : name;
      const [pivotX, pivotY] = SPACE_STATION_ART.astronautParts[partName].pivot;
      drawRigPart(
        ctx,
        art,
        [pivotX, pivotY],
        placement.x,
        placement.y,
        placement.rotation ?? 0,
        placement.scale ?? 1,
        facing.mirrorX,
      );
    }
  }
}
