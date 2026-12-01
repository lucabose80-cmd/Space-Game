import itemsData from '../../data/items.json';
import type { ArmorId, GoldenRoomSnapshot } from '../core/types.ts';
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

export class HudController {
  private readonly rootEl: HTMLElement;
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

  // [I] Moonlighter Parchment Logbook Inventory elements
  private readonly invModal = document.getElementById('inventory-modal')!;
  private readonly invBeltGrid = document.getElementById('inv-belt-grid')!;
  private readonly invGrid = document.getElementById('inv-grid')!;
  private readonly invNameplate = document.getElementById('inv-nameplate')!;
  private readonly invDiscardBtn = document.getElementById('inv-discard-btn') as HTMLButtonElement;
  private readonly invSet1 = document.getElementById('inv-set-1') as HTMLButtonElement;
  private readonly invSet2 = document.getElementById('inv-set-2') as HTMLButtonElement;
  private readonly invArmorHead = document.getElementById('inv-armor-slot-head') as HTMLButtonElement;
  private readonly invArmorBody = document.getElementById('inv-armor-slot-body') as HTMLButtonElement;
  private readonly invHeroCanvas = document.getElementById('inv-hero-canvas') as HTMLCanvasElement;
  private readonly invArmorCaption = document.getElementById('inv-armor-caption')!;
  private readonly statHp = document.getElementById('stat-hp')!;
  private readonly statAtk = document.getElementById('stat-atk')!;
  private readonly statEn = document.getElementById('stat-en')!;
  private readonly statSpd = document.getElementById('stat-spd')!;
  private readonly statCargo = document.getElementById('stat-cargo')!;

  // [M] Floating Wireframe Dungeon Map elements
  private readonly mapModal = document.getElementById('map-modal')!;
  private readonly wfMobPip = document.getElementById('wf-mob-pip')!;
  private readonly wfChestPip = document.getElementById('wf-chest-pip')!;
  private readonly mapLiveSummary = document.getElementById('map-live-summary')!;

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
  private lastHeroPreviewArmor: ArmorId | null = null;
  private readonly heroPreviewImages = new Map<string, HTMLImageElement>();

  constructor(rootEl: HTMLElement, actions: HudActions) {
    this.rootEl = rootEl;

    this.preloadHeroPreview('salvage_mk1', '/assets/prod/armors/captain_mk1/idle_down.png');
    this.preloadHeroPreview('titan_mk2', '/assets/prod/armors/captain_mk2_titan/idle_right.png');

    this.audioToggle.addEventListener('click', () => {
      const muted = actions.onToggleAudio();
      this.audioToggle.setAttribute('aria-pressed', String(muted));
      this.audioToggle.textContent = muted ? '✕' : '♪';
    });

    this.fullscreenToggle.addEventListener('click', () => {
      void this.toggleFullscreen();
    });

    this.hudCargoBtn.addEventListener('click', () => actions.onToggleInventory());
    this.hudMinimapBtn.addEventListener('click', () => actions.onToggleMap());

    this.invModal.addEventListener('click', (e) => {
      if (e.target === this.invModal) actions.onCloseModal();
    });
    this.mapModal.addEventListener('click', () => actions.onCloseModal());

    this.invSet1.addEventListener('click', () => {
      if (!this.invSet1.classList.contains('is-active')) actions.onSwapWeapon();
    });
    this.invSet2.addEventListener('click', () => {
      if (!this.invSet2.classList.contains('is-active')) actions.onSwapWeapon();
    });
    this.invArmorHead.addEventListener('click', () => actions.onCycleArmor());
    this.invArmorBody.addEventListener('click', () => actions.onCycleArmor());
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

  private preloadHeroPreview(key: string, url: string): void {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      this.heroPreviewImages.set(key, img);
      this.lastHeroPreviewArmor = null;
    };
    img.src = url;
  }

  private drawHeroPreview(armorId: ArmorId): void {
    if (this.lastHeroPreviewArmor === armorId) return;
    const img =
      this.heroPreviewImages.get(armorId) ??
      this.heroPreviewImages.get('salvage_mk1');
    if (!img) return;
    this.lastHeroPreviewArmor = armorId;

    const ctx = this.invHeroCanvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 64, 64);

    // Subtle soft oval shadow under our Retro-Bot inside the parchment character box
    ctx.fillStyle = 'rgba(136, 118, 90, 0.45)';
    ctx.beginPath();
    ctx.ellipse(32, 56, 11, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Draw Frame 0 of the real 64x64 Retro-Bot sprite centered cleanly
    ctx.drawImage(img, 0, 0, 64, 64, 0, -5, 64, 64);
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

  private buildSlotElement(
    entry: { itemId: string; name: string; count: number } | undefined,
    itemCatalog: Record<string, ItemMeta>,
    snapshot: GoldenRoomSnapshot,
    unused = false,
  ): HTMLElement {
    const slot = document.createElement('div');
    slot.className = 'inv-slot';
    if (unused) {
      slot.classList.add('is-belt-unused');
      return slot;
    }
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
    return slot;
  }

  private renderInventoryModal(snapshot: GoldenRoomSnapshot): void {
    const c = snapshot.captain;
    const isHeavy = c.weaponId === 'grav_greatsword';
    this.drawHeroPreview(c.armorId);
    this.invArmorCaption.textContent = c.armorName.toUpperCase();
    this.invSet1.classList.toggle('is-active', !isHeavy);
    this.invSet2.classList.toggle('is-active', isHeavy);

    const totalCount = c.cargo.reduce((sum, entry) => sum + entry.count, 0);
    this.statHp.textContent = `${Math.ceil(c.hp)}`;
    this.statAtk.textContent = isHeavy ? '46' : '18';
    this.statEn.textContent = `${Math.round(c.maxEn)}`;
    this.statSpd.textContent = '114';
    this.statCargo.textContent = `${totalCount}/${c.maxCargoSlots}`;

    const hash = `${c.cargo.map((e) => `${e.itemId}:${e.count}`).join(',')}|${this.selectedCargoItemId ?? ''}|${c.weaponId}|${c.armorId}`;
    if (hash === this.lastCargoRenderHash) return;
    this.lastCargoRenderHash = hash;

    const itemCatalog = itemsData.items as unknown as Record<string, ItemMeta>;
    if (this.selectedCargoItemId && !c.cargo.some((e) => e.itemId === this.selectedCargoItemId)) {
      this.selectedCargoItemId = c.cargo[0]?.itemId ?? null;
    } else if (!this.selectedCargoItemId && c.cargo.length > 0) {
      this.selectedCargoItemId = c.cargo[0]!.itemId;
    }

    // Top Belt Row: 4 active slots + 1 reserved slot (4 + 20 = 24 cargo slots)
    this.invBeltGrid.innerHTML = '';
    for (let i = 0; i < 5; i++) {
      this.invBeltGrid.appendChild(
        this.buildSlotElement(i < 4 ? c.cargo[i] : undefined, itemCatalog, snapshot, i === 4),
      );
    }

    // Main Cargo Grid: 4 rows x 5 cols = 20 backpack slots
    this.invGrid.innerHTML = '';
    for (let i = 0; i < 20; i++) {
      this.invGrid.appendChild(
        this.buildSlotElement(c.cargo[4 + i], itemCatalog, snapshot, false),
      );
    }

    const activeEntry = c.cargo.find((e) => e.itemId === this.selectedCargoItemId);
    this.invDiscardBtn.disabled = !activeEntry;
    if (!activeEntry) {
      this.invNameplate.textContent = 'Frachtraum leer — öffne Truhen mit [E] oder besiege Drohnen';
    } else {
      const meta = itemCatalog[activeEntry.itemId];
      const val = meta?.baseValue ?? 140;
      this.invNameplate.textContent = `${meta?.name ?? activeEntry.name} (${activeEntry.count}×) · Basiswert ${val} CR — ${meta?.description ?? ''}`;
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

    const invOpen = snapshot.activeModal === 'inventory';
    const mapOpen = snapshot.activeModal === 'map';
    this.invModal.hidden = !invOpen;
    this.mapModal.hidden = !mapOpen;
    if (invOpen) {
      this.renderInventoryModal(snapshot);
    } else if (mapOpen) {
      const unopened = snapshot.crates.filter((ch) => !ch.opened).length;
      const aliveMobs = snapshot.enemies.filter((e) => e.phase !== 'dead').length;
      this.wfMobPip.classList.toggle('is-cleared', aliveMobs === 0);
      this.wfChestPip.classList.toggle('is-cleared', unopened === 0);
      this.mapLiveSummary.textContent = `SEKTOR 1 · FRACHTDECK · ${aliveMobs} DROHNEN · ${unopened} TRUHEN`;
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
