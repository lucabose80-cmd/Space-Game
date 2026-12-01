import type { GoldenRoomSnapshot } from '../core/types.ts';
import type { PixelAuditReport } from '../render/PixelWorldLayer.ts';
import type { ViewportMetrics } from '../render/PixiApp.ts';

export interface HudActions {
  onToggleAudio: () => boolean;
  onToggleTexelGrid: () => void;
  onToggleHitboxes: () => void;
  onToggleLights: () => void;
  onCycleArmor: () => void;
  onSwapWeapon: () => void;
  onToggleControls: () => void;
  onRespawnEnemies: () => void;
  onResetScene: () => void;
  onAddCredits: () => void;
}

export class HudController {
  private readonly rootEl: HTMLElement;
  private readonly roomBanner = document.getElementById('room-banner')!;
  private readonly hpCurrent = document.getElementById('hp-current')!;
  private readonly hpMax = document.getElementById('hp-max')!;
  private readonly hpMeter = document.getElementById('hp-meter')!;
  private readonly hpTrail = document.getElementById('hp-trail')!;
  private readonly enMeter = document.getElementById('en-meter')!;
  private readonly creditValue = document.getElementById('credit-value')!;
  private readonly stimValue = document.getElementById('stim-value')!;
  private readonly cargoCount = document.getElementById('cargo-count')!;
  private readonly orbShield = document.getElementById('orb-shield')!;
  private readonly orbWeapon = document.getElementById('orb-weapon')!;
  private readonly weaponIcon = document.getElementById('weapon-icon')!;
  private readonly slotI = document.getElementById('slot-i')!;
  private readonly slotII = document.getElementById('slot-ii')!;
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
  private readonly debugArmor = document.getElementById('debug-armor') as HTMLButtonElement;
  private readonly debugWeapon = document.getElementById('debug-weapon') as HTMLButtonElement;
  private readonly debugControls = document.getElementById('debug-controls') as HTMLButtonElement;
  private readonly debugRespawn = document.getElementById('debug-respawn') as HTMLButtonElement;
  private readonly debugScene = document.getElementById('debug-scene') as HTMLButtonElement;
  private readonly debugCredits = document.getElementById('debug-credits') as HTMLButtonElement;
  private readonly debugNote = document.getElementById('debug-note')!;

  private displayedTrailPct = 100;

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
    this.debugArmor.addEventListener('click', () => actions.onCycleArmor());
    this.debugWeapon.addEventListener('click', () => actions.onSwapWeapon());
    this.debugControls.addEventListener('click', () => actions.onToggleControls());
    this.debugRespawn.addEventListener('click', () => actions.onRespawnEnemies());
    this.debugScene.addEventListener('click', () => actions.onResetScene());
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
        // Fullscreen may be blocked in restricted iframes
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
    const hpPct = Math.max(0, Math.min(100, (c.hp / c.maxHp) * 100));

    if (hpPct < this.displayedTrailPct) {
      this.displayedTrailPct = Math.max(hpPct, this.displayedTrailPct - 0.55);
    } else {
      this.displayedTrailPct = hpPct;
    }

    this.hpCurrent.textContent = `${Math.ceil(c.hp)}`;
    this.hpMax.textContent = `${c.maxHp}`;
    this.hpMeter.style.width = `calc(${hpPct}% - 0.2cqw)`;
    this.hpTrail.style.width = `calc(${this.displayedTrailPct}% - 0.2cqw)`;

    const enPct = Math.max(0, Math.min(100, (c.en / c.maxEn) * 100));
    this.enMeter.style.width = `${enPct}%`;

    this.creditValue.textContent = c.credits.toLocaleString('de-DE');
    this.stimValue.textContent = `${c.stims}/${c.maxStims}`;

    const totalCargo = c.cargo.reduce((sum, item) => sum + item.count, 0);
    this.cargoCount.textContent = `${totalCargo}/${c.maxCargoSlots}`;

    // Live weapon medallion + I|II [Q] pill update
    const isHeavy = c.weaponId === 'grav_greatsword';
    this.orbWeapon.classList.toggle('is-heavy', isHeavy);
    this.orbShield.classList.toggle('is-disabled', isHeavy);
    this.slotI.classList.toggle('is-active', !isHeavy);
    this.slotII.classList.toggle('is-active', isHeavy);
    this.weaponIcon.textContent = isHeavy ? '⚔' : '✦';

    // Top-center frameless room title fades out after 1.5s then disappears completely (display: none)
    const ticks = snapshot.roomBannerTicks;
    this.roomBanner.classList.toggle('is-fading', ticks > 0 && ticks <= 24);
    this.roomBanner.classList.toggle('is-hidden', ticks <= 0);

    const d = snapshot.debug;
    this.controlStrip.hidden = !d.showControlHint;
    this.debugPanel.hidden = !d.open;
    if (d.open) {
      this.debugFps.textContent = `${Math.round(fps)}`;
      this.debugGrid.setAttribute('aria-pressed', String(d.showTexelGrid));
      this.debugHitboxes.setAttribute('aria-pressed', String(d.showHitboxes));
      this.debugLights.setAttribute('aria-pressed', String(d.showLightLayer));
      this.debugControls.setAttribute('aria-pressed', String(d.showControlHint));
      this.debugArmor.textContent = `RÜSTUNG ${c.armorShortName}`;
      this.debugWeapon.textContent = `WAFFE · ${c.weaponShortLabel}`;
      this.debugNote.textContent = `640×360 · Sharp Bilinear · Rot ${audit.rotatedSprites} · Mixels ${audit.mixels}`;
    }
  }
}
