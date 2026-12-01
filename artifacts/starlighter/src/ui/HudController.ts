import type { GoldenRoomSnapshot } from '../core/types.ts';
import type { PixelAuditReport } from '../render/PixelWorldLayer.ts';
import type { ViewportMetrics } from '../render/PixiApp.ts';

export interface HudActions {
  onToggleAudio: () => boolean;
  onToggleTexelGrid: () => void;
  onToggleHitboxes: () => void;
  onToggleLights: () => void;
  onToggleControls: () => void;
  onRespawnEnemies: () => void;
  onResetScene: () => void;
  onCycleSeal: () => void;
  onCycleChapter: () => void;
  onAddCredits: () => void;
}

export class HudController {
  private readonly rootEl: HTMLElement;
  private readonly hpValue = document.getElementById('hp-value')!;
  private readonly hpMeter = document.getElementById('hp-meter')!;
  private readonly enValue = document.getElementById('en-value')!;
  private readonly enMeter = document.getElementById('en-meter')!;
  private readonly stimValue = document.getElementById('stim-value')!;
  private readonly cargoCount = document.getElementById('cargo-count')!;
  private readonly controlStrip = document.getElementById('control-strip')!;
  private readonly audioToggle = document.getElementById('audio-toggle') as HTMLButtonElement;
  private readonly fullscreenToggle = document.getElementById('fullscreen-toggle') as HTMLButtonElement;

  // F9 Debug Panel elements
  private readonly debugPanel = document.getElementById('debug-panel')!;
  private readonly debugClose = document.getElementById('debug-close') as HTMLButtonElement;
  private readonly debugFps = document.getElementById('debug-fps')!;
  private readonly debugScale = document.getElementById('debug-scale')!;
  private readonly debugGrid = document.getElementById('debug-grid') as HTMLButtonElement;
  private readonly debugHitboxes = document.getElementById('debug-hitboxes') as HTMLButtonElement;
  private readonly debugLights = document.getElementById('debug-lights') as HTMLButtonElement;
  private readonly debugControls = document.getElementById('debug-controls') as HTMLButtonElement;
  private readonly debugRespawn = document.getElementById('debug-respawn') as HTMLButtonElement;
  private readonly debugScene = document.getElementById('debug-scene') as HTMLButtonElement;
  private readonly debugSeal = document.getElementById('debug-seal') as HTMLButtonElement;
  private readonly debugChapter = document.getElementById('debug-chapter') as HTMLButtonElement;
  private readonly debugCredits = document.getElementById('debug-credits') as HTMLButtonElement;
  private readonly debugNote = document.getElementById('debug-note')!;

  constructor(rootEl: HTMLElement, actions: HudActions) {
    this.rootEl = rootEl;

    this.audioToggle.addEventListener('click', () => {
      const muted = actions.onToggleAudio();
      this.audioToggle.setAttribute('aria-pressed', String(muted));
      this.audioToggle.textContent = muted ? '✕' : '♪';
    });

    this.fullscreenToggle.addEventListener('click', () => {
      void this.toggleFullscreen();
    });

    this.debugClose.addEventListener('click', () => {
      this.debugPanel.hidden = true;
    });
    this.debugGrid.addEventListener('click', () => actions.onToggleTexelGrid());
    this.debugHitboxes.addEventListener('click', () => actions.onToggleHitboxes());
    this.debugLights.addEventListener('click', () => actions.onToggleLights());
    this.debugControls.addEventListener('click', () => actions.onToggleControls());
    this.debugRespawn.addEventListener('click', () => actions.onRespawnEnemies());
    this.debugScene.addEventListener('click', () => actions.onResetScene());
    this.debugSeal.addEventListener('click', () => actions.onCycleSeal());
    this.debugChapter.addEventListener('click', () => actions.onCycleChapter());
    this.debugCredits.addEventListener('click', () => actions.onAddCredits());
  }

  async toggleFullscreen(): Promise<void> {
    try {
      if (!document.fullscreenElement) {
        const target = document.documentElement ?? this.rootEl;
        await target.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      try {
        if (!document.fullscreenElement) {
          await this.rootEl.requestFullscreen();
        }
      } catch {
        // Fullscreen may be blocked in restricted iframes; silently ignore
      }
    }
  }

  syncViewport(metrics: ViewportMetrics): void {
    const style = document.documentElement.style;
    style.setProperty('--vp-left', `${metrics.offsetX}px`);
    style.setProperty('--vp-top', `${metrics.offsetY}px`);
    style.setProperty('--vp-width', `${metrics.viewportWidth}px`);
    style.setProperty('--vp-height', `${metrics.viewportHeight}px`);
    this.debugScale.textContent = `${metrics.displayScale.toFixed(2)}× SB`;
  }

  update(snapshot: GoldenRoomSnapshot, fps: number, audit: PixelAuditReport): void {
    const c = snapshot.captain;
    this.hpValue.textContent = `${Math.ceil(c.hp)}/${c.maxHp}`;
    this.hpMeter.style.width = `${Math.max(0, Math.min(100, (c.hp / c.maxHp) * 100))}%`;

    this.enValue.textContent = `${Math.round(c.en)}/${c.maxEn}`;
    this.enMeter.style.width = `${Math.max(0, Math.min(100, (c.en / c.maxEn) * 100))}%`;

    this.stimValue.innerHTML = `STIM <b>${c.stims}/${c.maxStims}</b>`;

    const totalCargo = c.cargo.reduce((sum, item) => sum + item.count, 0);
    this.cargoCount.textContent = `${totalCargo}/${c.maxCargoSlots}`;

    const d = snapshot.debug;
    this.controlStrip.hidden = !d.showControlHint;
    this.debugPanel.hidden = !d.open;
    if (d.open) {
      this.debugFps.textContent = `${Math.round(fps)}`;
      this.debugGrid.setAttribute('aria-pressed', String(d.showTexelGrid));
      this.debugHitboxes.setAttribute('aria-pressed', String(d.showHitboxes));
      this.debugLights.setAttribute('aria-pressed', String(d.showLightLayer));
      this.debugControls.setAttribute('aria-pressed', String(d.showControlHint));
      this.debugSeal.textContent = `SIEGEL ${d.sealLevel}/4`;
      this.debugChapter.textContent = `KAPITEL ${d.chapter}`;
      this.debugNote.textContent = `640×360 · Nearest · Rot ${audit.rotatedSprites} · Mixels ${audit.mixels}`;
    }
  }
}
