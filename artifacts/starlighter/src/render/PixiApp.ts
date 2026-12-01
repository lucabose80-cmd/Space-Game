import { Application, Graphics } from 'pixi.js';
import { WORLD_HEIGHT, WORLD_WIDTH, type GoldenRoomSnapshot } from '../core/types.ts';
import { LightLayer } from './LightLayer.ts';
import { PixelWorldLayer, type PixelAuditReport } from './PixelWorldLayer.ts';
import type { SpriteAnimatorRegistry } from './SpriteAnimator.ts';

export interface ViewportMetrics {
  displayScale: number;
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
    displayScale: 1,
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
      antialias: true,
      roundPixels: false,
      resolution: Math.min(2, window.devicePixelRatio || 1),
      autoDensity: true,
      powerPreference: 'high-performance',
    });

    this.app.canvas.style.display = 'block';
    this.app.canvas.style.width = '100%';
    this.app.canvas.style.height = '100%';
    mountEl.innerHTML = '';
    mountEl.appendChild(this.app.canvas);

    this.pixelWorld = new PixelWorldLayer(animator, initialSnapshot);
    this.lightLayer = new LightLayer(initialSnapshot);

    // Layer 1 (Sharp Bilinear 4x-prescaled 640x360) -> Layer 2 (Native Light/Atmosphere)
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

    // Edge-to-edge maximal 16:9 viewport: min(100vw, 100vh * 16 / 9)
    // Works cleanly at 100%, 125%, 150% Windows DPI scaling, 1080p, 1440p, and 4K!
    const viewportWidth = Math.min(cw, ch * (WORLD_WIDTH / WORLD_HEIGHT));
    const viewportHeight = viewportWidth * (WORLD_HEIGHT / WORLD_WIDTH);
    const offsetX = (cw - viewportWidth) / 2;
    const offsetY = (ch - viewportHeight) / 2;
    const displayScale = viewportWidth / WORLD_WIDTH;

    this.metrics = { displayScale, viewportWidth, viewportHeight, offsetX, offsetY };

    this.pixelWorld.displaySprite.position.set(offsetX, offsetY);
    this.pixelWorld.displaySprite.width = viewportWidth;
    this.pixelWorld.displaySprite.height = viewportHeight;

    this.lightLayer.setViewport(offsetX, offsetY, viewportWidth, viewportHeight);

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
