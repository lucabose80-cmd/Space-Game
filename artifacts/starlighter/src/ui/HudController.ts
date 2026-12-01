import itemsData from '../../data/items.json';
import type { GoldenRoomSnapshot } from '../core/types.ts';
import type { PixelAuditReport } from '../render/PixelWorldLayer.ts';
import type { ViewportMetrics } from '../render/PixiApp.ts';

export interface HudActions {
  onToggleAudio: () => boolean;
  onToggleInventory: () => void;
  onToggleMap: () => void;
  onCloseModal: () => void;
  onDiscardItem: (itemId: string) => void;
  onToggleTexelGrid: () => void;
  onToggleHitboxes: () => void;
  onToggleLights: () => void;
  onCycleArmor: () => void;
  onSwapWeapon: () => void;
  onToggleControls: () => void;
  onRespawnEnemies: () => void;
  onResetScene: () => void;
  onAddCredits: () => void;
  onDebugDamage: () => void;
}

interface ItemMeta {
  id: string;
  name: string;
  sector: number;
  baseValue: number;
  rarity: string;
  iconState: string;
  description: string;
}

const ITEM_GLYPHS: Record<string, string> = {
  corvette_cell: '⚡',
  bio_spore_vial: '❖',
  brass_gyro: '◎',
};

const RARITY_LABELS: Record<string, string> = {
  common: 'GEWÖHNLICH',
  uncommon: 'UNGEWÖHNLICH',
  rare: 'SELTEN',
};

export class HudController {
  private readonly rootEl: HTMLElement;
  private readonly actions: HudActions;
  private readonly roomBanner = document.getElementById('room-banner')!;
  private readonly hpCurrent = document.getElementById('hp-current')!;
  private readonly hpMax = document.getElementById('hp-max')!;
  private readonly hpMeter = document.getElementById('hp-meter')!;
  private readonly hpTrail = document.getElementById('hp-trail')!;
  private readonly enTrack = document.getElementById('en-track')!;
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
  private readonly hudCargoBtn = document.getElementById('hud-cargo-btn')!;
  private readonly hudMinimapBtn = document.getElementById('hud-minimap-btn')!;

  // [I] Inventory Modal elements
  private readonly invModal = document.getElementById('inventory-modal')!;
  private readonly invClose = document.getElementById('inv-close') as HTMLButtonElement;
  private readonly invGrid = document.getElementById('inv-grid')!;
  private readonly invSlotsLabel = document.getElementById('inv-slots-label')!;
  private readonly invValueLabel = document.getElementById('inv-value-label')!;
  private readonly invDetailEmpty = document.getElementById('inv-detail-empty')!;
  private readonly invDetailCard = document.getElementById('inv-detail-card')!;
  private readonly invDetailIcon = document.getElementById('inv-detail-icon')!;
  private readonly invDetailName = document.getElementById('inv-detail-name')!;
  private readonly invDetailRarity = document.getElementById('inv-detail-rarity')!;
  private readonly invDetailDesc = document.getElementById('inv-detail-desc')!;
  private readonly invDetailValue = document.getElementById('inv-detail-value')!;
  private readonly invDetailCount = document.getElementById('inv-detail-count')!;
  private readonly invDiscardBtn = document.getElementById('inv-discard-btn') as HTMLButtonElement;

  // [M] Map Modal elements
  private readonly mapModal = document.getElementById('map-modal')!;
  private readonly mapClose = document.getElementById('map-close') as HTMLButtonElement;
  private readonly mapRoomStatus = document.getElementById('map-room-status')!;
  private readonly mapChestsLeft = document.getElementById('map-chests-left')!;
  private readonly mapMobsLeft = document.getElementById('map-mobs-left')!;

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
  private readonly debugDamage = document.getElementById('debug-damage') as HTMLButtonElement;
  private readonly debugScene = document.getElementById('debug-scene') as HTMLButtonElement;
  private readonly debugCredits = document.getElementById('debug-credits') as HTMLButtonElement;
  private readonly debugNote = document.getElementById('debug-note')!;

  private displayedTrailPct = 100;
  private selectedCargoItemId: string | null = null;
  private lastCargoRenderHash = '';

  constructor(rootEl: HTMLElement, actions: HudActions) {
    this.rootEl = rootEl;
    this.actions = actions;

    this.audioToggle.addEventListener('click', () => {
      const muted = actions.onToggleAudio();
      this.audioToggle.setAttribute('aria-pressed', String(muted));
      this.audioToggle.textContent = muted ? '✕' : '♪';
    });

    this.fullscreenToggle.addEventListener('click', () => {
      void this.toggleFullscreen();
    });

    // Clickable HUD corner widgets for Inventory [I] & Map [M]
    this.hudCargoBtn.addEventListener('click', () => actions.onToggleInventory());
    this.hudMinimapBtn.addEventListener('click', () => actions.onToggleMap());
    this.invClose.addEventListener('click', () => actions.onCloseModal());
    this.mapClose.addEventListener('click', () => actions.onCloseModal());
    this.invModal.addEventListener('click', (e) => {
      if (e.target === this.invModal) actions.onCloseModal();
    });
    this.mapModal.addEventListener('click', (e) => {
      if (e.target === this.mapModal) actions.onCloseModal();
    });
    this.invDiscardBtn.addEventListener('click', () => {
      if (this.selectedCargoItemId) {
        actions.onDiscardItem(this.selectedCargoItemId);
        this.lastCargoRenderHash = '';
      }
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
    this.debugDamage.addEventListener('click', () => actions.onDebugDamage());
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

  private renderInventoryModal(snapshot: GoldenRoomSnapshot): void {
    const c = snapshot.captain;
    const hash = `${c.cargo.map((e) => `${e.itemId}:${e.count}`).join(',')}|${this.selectedCargoItemId ?? ''}`;
    if (hash === this.lastCargoRenderHash) return;
    this.lastCargoRenderHash = hash;

    const itemCatalog = itemsData.items as unknown as Record<string, ItemMeta>;
    const totalCount = c.cargo.reduce((sum, entry) => sum + entry.count, 0);
    const totalVal = c.cargo.reduce((sum, entry) => {
      const meta = itemCatalog[entry.itemId];
      return sum + (meta?.baseValue ?? 100) * entry.count;
    }, 0);

    this.invSlotsLabel.textContent = `${c.cargo.length} / ${c.maxCargoSlots} SLOTS (${totalCount} STÜCK)`;
    this.invValueLabel.textContent = `${totalVal.toLocaleString('de-DE')} CR SCHÄTZWERT`;

    if (this.selectedCargoItemId && !c.cargo.some((e) => e.itemId === this.selectedCargoItemId)) {
      this.selectedCargoItemId = c.cargo[0]?.itemId ?? null;
    } else if (!this.selectedCargoItemId && c.cargo.length > 0) {
      this.selectedCargoItemId = c.cargo[0]!.itemId;
    }

    this.invGrid.innerHTML = '';
    for (let i = 0; i < c.maxCargoSlots; i++) {
      const entry = c.cargo[i];
      const slot = document.createElement('div');
      slot.className = 'inv-slot';
      if (entry) {
        const meta = itemCatalog[entry.itemId];
        slot.classList.add('has-item');
        if (entry.itemId === this.selectedCargoItemId) {
          slot.classList.add('is-selected');
        }
        const glyph = document.createElement('span');
        glyph.className = `slot-glyph ${meta?.rarity ?? 'common'}`;
        glyph.textContent = ITEM_GLYPHS[entry.itemId] ?? '◆';
        const cnt = document.createElement('b');
        cnt.className = 'slot-count';
        cnt.textContent = `${entry.count}`;
        slot.append(glyph, cnt);
        slot.title = `${entry.name} (${entry.count}×)`;
        slot.addEventListener('click', () => {
          this.selectedCargoItemId = entry.itemId;
          this.lastCargoRenderHash = '';
          this.renderInventoryModal(snapshot);
        });
      }
      this.invGrid.appendChild(slot);
    }

    const activeEntry = c.cargo.find((e) => e.itemId === this.selectedCargoItemId);
    if (!activeEntry) {
      this.invDetailEmpty.hidden = false;
      this.invDetailCard.hidden = true;
    } else {
      const meta = itemCatalog[activeEntry.itemId];
      this.invDetailEmpty.hidden = true;
      this.invDetailCard.hidden = false;
      this.invDetailIcon.textContent = ITEM_GLYPHS[activeEntry.itemId] ?? '◆';
      this.invDetailName.textContent = meta?.name ?? activeEntry.name;
      this.invDetailRarity.textContent = RARITY_LABELS[meta?.rarity ?? 'common'] ?? 'RELIKT';
      this.invDetailDesc.textContent = meta?.description ?? 'Geborgenes Raumfahrt-Relikt aus Sektor 1.';
      this.invDetailValue.textContent = `${meta?.baseValue ?? 140} CR`;
      this.invDetailCount.textContent = `${activeEntry.count}×`;
    }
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
    const shieldBroken = c.shieldBrokenTicks > 0;
    this.enTrack.classList.toggle('is-broken', shieldBroken);

    this.creditValue.textContent = c.credits.toLocaleString('de-DE');
    this.stimValue.textContent = `${c.stims}/${c.maxStims}`;

    const totalCargo = c.cargo.reduce((sum, item) => sum + item.count, 0);
    this.cargoCount.textContent = `${totalCargo}/${c.maxCargoSlots}`;

    const isHeavy = c.weaponId === 'grav_greatsword';
    this.orbWeapon.classList.toggle('is-heavy', isHeavy);
    this.orbShield.classList.toggle('is-disabled', isHeavy);
    this.orbShield.classList.toggle('is-broken', !isHeavy && shieldBroken);
    this.slotI.classList.toggle('is-active', !isHeavy);
    this.slotII.classList.toggle('is-active', isHeavy);
    this.weaponIcon.textContent = isHeavy ? '⚔' : '✦';

    const ticks = snapshot.roomBannerTicks;
    this.roomBanner.classList.toggle('is-fading', ticks > 0 && ticks <= 24);
    this.roomBanner.classList.toggle('is-hidden', ticks <= 0);

    // Sync [I] Inventory & [M] Sector Map modals
    const invOpen = snapshot.activeModal === 'inventory';
    const mapOpen = snapshot.activeModal === 'map';
    this.invModal.hidden = !invOpen;
    this.mapModal.hidden = !mapOpen;
    if (invOpen) {
      this.renderInventoryModal(snapshot);
    } else if (mapOpen) {
      const unopened = snapshot.crates.filter((ch) => !ch.opened).length;
      const aliveMobs = snapshot.enemies.filter((e) => e.phase !== 'dead').length;
      this.mapChestsLeft.textContent = String(unopened);
      this.mapMobsLeft.textContent = String(aliveMobs);
      this.mapRoomStatus.textContent = `Aktiv · ${aliveMobs} Drohnen · ${unopened} Truhen`;
    }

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
