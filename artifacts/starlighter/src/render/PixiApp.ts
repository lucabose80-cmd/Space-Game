import { Application, Graphics } from 'pixi.js';
import { WORLD_HEIGHT, WORLD_WIDTH, type GoldenRoomSnapshot } from '../core/types.ts';
import { LightLayer } from './LightLayer.ts';
import { PixelWorldLayer, type PixelAuditReport } from './PixelWorldLayer.ts';
import type { SpriteAnimatorRegistry } from './SpriteAnimator.ts';

export interface ViewportMetrics {
  integerScale: number;
  viewportWidth: number;
  viewportHeight: number;
  offsetX: number;
  offsetY: number;
}

export class PixiApp {
  readonly app = new Application();
  private pixelWorld!: PixelWorldLayer;
  private lightLayer!: LightLayer;
  private letterboxMask = new Graphics();
  private metrics: ViewportMetrics = {
    integerScale: 1,
    viewportWidth: WORLD_WIDTH,
    viewportHeight: WORLD_HEIGHT,
    offsetX: 0,
    offsetY: 0,
  };
  private mountEl!: HTMLElement;

  async init(
    mountEl: HTMLElement,
    animator: SpriteAnimatorRegistry,
    initialSnapshot: GoldenRoomSnapshot,
  ): Promise<void> {
    this.mountEl = mountEl;
    await this.app.init({
      resizeTo: mountEl,
      background: '#090c14',
      antialias: false,
      roundPixels: true,
      resolution: 1,
      powerPreference: 'high-performance',
    });

    this.app.canvas.style.display = 'block';
    this.app.canvas.style.width = '100%';
    this.app.canvas.style.height = '100%';
    this.app.canvas.style.imageRendering = 'pixelated';
    mountEl.innerHTML = '';
    mountEl.appendChild(this.app.canvas);

    this.pixelWorld = new PixelWorldLayer(animator, initialSnapshot);
    this.lightLayer = new LightLayer(initialSnapshot);

    // Layer 1 (Pixel World 640x360 nearest integer scaled) -> Layer 2 (Native Light/Atmosphere)
    this.app.stage.addChild(this.pixelWorld.displaySprite, this.lightLayer.container, this.letterboxMask);
    this.lightLayer.container.mask = this.letterboxMask;

    this.recomputeLayout();
  }

  get viewport(): ViewportMetrics {
    return this.metrics;
  }

  recomputeLayout(): ViewportMetrics {
    const cw = Math.max(1, this.mountEl.clientWidth || window.innerWidth);
    const ch = Math.max(1, this.mountEl.clientHeight || window.innerHeight);

    // Strict integer scaling for 640x360 pixel world:
    // 1920x1080 -> 3x, 2560x1440 -> 4x, 3840x2160 -> 6x
    const integerScale = Math.max(1, Math.floor(Math.min(cw / WORLD_WIDTH, ch / WORLD_HEIGHT)));
    const viewportWidth = WORLD_WIDTH * integerScale;
    const viewportHeight = WORLD_HEIGHT * integerScale;
    const offsetX = Math.floor((cw - viewportWidth) / 2);
    const offsetY = Math.floor((ch - viewportHeight) / 2);

    this.metrics = { integerScale, viewportWidth, viewportHeight, offsetX, offsetY };

    this.pixelWorld.displaySprite.position.set(offsetX, offsetY);
    this.pixelWorld.displaySprite.scale.set(integerScale, integerScale);

    this.lightLayer.setViewport(offsetX, offsetY, viewportWidth, viewportHeight);

    // Clip native light layer strictly to the 16:9 letterboxed viewport
    this.letterboxMask.clear();
    this.letterboxMask.rect(offsetX, offsetY, viewportWidth, viewportHeight).fill(0xffffff);

    return this.metrics;
  }

  renderFrame(snapshot: GoldenRoomSnapshot, dtSeconds: number, elapsedSeconds: number): PixelAuditReport {
    const audit = this.pixelWorld.render(this.app.renderer, snapshot, dtSeconds);
    this.lightLayer.update(snapshot, dtSeconds, elapsedSeconds);
    return audit;
  }

  destroy(): void {
    this.app.destroy(true, { children: true, texture: true });
  }
}
