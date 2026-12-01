import itemsData from '../../data/items.json';
import type { ArmorId, CargoEntry, ContainerSlotRef, GoldenRoomSnapshot } from '../core/types.ts';
import type { PixelAuditReport } from '../render/PixelWorldLayer.ts';
import type { ViewportMetrics } from '../render/PixiApp.ts';

export interface HudActions {
  onToggleAudio: () => boolean;
  onToggleInventory: () => void;
  onToggleMap: () => void;
  onCloseModal: () => void;
  onTransferSlot: (from: ContainerSlotRef, to: ContainerSlotRef) => boolean;
  onQuickTransferSlot: (from: ContainerSlotRef) => boolean;
  onTakeAllChest: () => number;
  onDiscardSlot: (ref: ContainerSlotRef, entireStack?: boolean) => void;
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

const ITEM_ICON_URLS: Record<string, string> = {
  corvette_cell: '/assets/prod/ui/icons/corvette_cell.png',
  bio_spore_vial: '/assets/prod/ui/icons/bio_spore_vial.png',
  brass_gyro: '/assets/prod/ui/icons/brass_gyro.png',
};

function sameSlotRef(a: ContainerSlotRef | null, b: ContainerSlotRef | null): boolean {
  if (!a || !b || a.container !== b.container || a.index !== b.index) return false;
  if (a.container === 'chest' && b.container === 'chest') {
    return a.chestId === b.chestId;
  }
  return true;
}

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
  private readonly weaponIcon = document.getElementById('weapon-icon') as HTMLImageElement;
  private readonly slotI = document.getElementById('slot-i')!;
  private readonly slotII = document.getElementById('slot-ii')!;
  private readonly controlStrip = document.getElementById('control-strip')!;
  private readonly audioToggle = document.getElementById('audio-toggle') as HTMLButtonElement;
  private readonly fullscreenToggle = document.getElementById('fullscreen-toggle') as HTMLButtonElement;
  private readonly hudCargoBtn = document.getElementById('hud-cargo-btn')!;
  private readonly hudMinimapBtn = document.getElementById('hud-minimap-btn')!;

  // [I] & [E] Art-Gen Parchment Logbook + Open Salvage Chest Menu elements
  private readonly invModal = document.getElementById('inventory-modal')!;
  private readonly invBeltGrid = document.getElementById('inv-belt-grid')!;
  private readonly invGrid = document.getElementById('inv-grid')!;
  private readonly invRightEquipment = document.getElementById('inv-right-equipment')!;
  private readonly invRightChest = document.getElementById('inv-right-chest')!;
  private readonly chestSlotGrid = document.getElementById('chest-slot-grid')!;
  private readonly chestTakeAllBtn = document.getElementById('chest-take-all-btn') as HTMLButtonElement;
  private readonly chestCloseBtn = document.getElementById('chest-close-btn') as HTMLButtonElement;
  private readonly invNameplate = document.getElementById('inv-nameplate')!;
  private readonly invKeyHints = document.getElementById('inv-key-hints')!;
  private readonly invDiscardBtn = document.getElementById('inv-discard-btn') as HTMLButtonElement;
  private readonly discardGhostItem = document.getElementById('discard-ghost-item') as HTMLImageElement;
  private readonly discardVfxCanvas = document.getElementById('discard-vfx-canvas') as HTMLCanvasElement;
  private readonly invSet1 = document.getElementById('inv-set-1') as HTMLButtonElement;
  private readonly invSet2 = document.getElementById('inv-set-2') as HTMLButtonElement;
  private readonly invArmorBody = document.getElementById('inv-armor-slot-body') as HTMLButtonElement;
  private readonly invArmorChip = document.getElementById('inv-armor-chip')!;
  private readonly invHeroCanvas = document.getElementById('inv-hero-canvas') as HTMLCanvasElement;
  private readonly invArmorCaption = document.getElementById('inv-armor-caption')!;
  private readonly statHp = document.getElementById('stat-hp')!;
  private readonly statAtk = document.getElementById('stat-atk')!;
  private readonly statEn = document.getElementById('stat-en')!;
  private readonly statSpd = document.getElementById('stat-spd')!;
  private readonly statCargo = document.getElementById('stat-cargo')!;

  // [M] Art-Gen Sci-Fi Tactical Radar Map elements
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
  private selectedSlot: ContainerSlotRef | null = null;
  private pickedSlot: ContainerSlotRef | null = null;
  private draggingSlot: ContainerSlotRef | null = null;
  private lastSnapshot: GoldenRoomSnapshot | null = null;
  private lastModalRenderHash = '';
  private lastWeaponHeavy: boolean | null = null;
  private lastHeroPreviewArmor: ArmorId | null = null;
  private readonly heroPreviewImages = new Map<string, HTMLImageElement>();
  private disintegratorSprite: HTMLImageElement | null = null;
  private disintegratorRafId = 0;
  private disintegratorNotice: string | null = null;
  private disintegratorNoticeUntil = 0;

  constructor(rootEl: HTMLElement, actions: HudActions) {
    this.rootEl = rootEl;
    this.actions = actions;

    this.preloadHeroPreview('salvage_mk1', '/assets/prod/armors/captain_mk1/idle_down.png');
    this.preloadHeroPreview('titan_mk2', '/assets/prod/armors/captain_mk2_titan/idle_right.png');
    const vfxImg = new Image();
    vfxImg.crossOrigin = 'anonymous';
    vfxImg.onload = () => {
      this.disintegratorSprite = vfxImg;
    };
    vfxImg.src = '/assets/prod/ui/vfx_disintegrator.png';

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
      if (e.target === this.invModal) {
        this.pickedSlot = null;
        actions.onCloseModal();
      }
    });
    this.mapModal.addEventListener('click', () => actions.onCloseModal());

    this.chestTakeAllBtn.addEventListener('click', () => {
      actions.onTakeAllChest();
      this.pickedSlot = null;
      this.lastModalRenderHash = '';
    });
    this.chestCloseBtn.addEventListener('click', () => {
      this.pickedSlot = null;
      actions.onCloseModal();
    });

    this.invSet1.addEventListener('click', () => {
      if (!this.invSet1.classList.contains('is-active')) actions.onSwapWeapon();
    });
    this.invSet2.addEventListener('click', () => {
      if (!this.invSet2.classList.contains('is-active')) actions.onSwapWeapon();
    });
    this.invArmorBody.addEventListener('click', () => actions.onCycleArmor());

    // Plasma Disintegrator: click discards 1x of selected slot, OR drop an item onto it to vaporize stack!
    this.invDiscardBtn.addEventListener('click', () => {
      const target = this.pickedSlot ?? this.selectedSlot;
      if (target) {
        const entry = this.lastSnapshot ? this.lookupEntry(this.lastSnapshot, target) : null;
        if (entry) {
          this.playDisintegratorAnimation(entry.itemId, entry.name, 1);
          actions.onDiscardSlot(target, false);
          this.pickedSlot = null;
          this.lastModalRenderHash = '';
        }
      }
    });
    this.invDiscardBtn.addEventListener('dragover', (e) => {
      e.preventDefault();
      this.invDiscardBtn.classList.add('is-drag-over');
    });
    this.invDiscardBtn.addEventListener('dragleave', () => {
      this.invDiscardBtn.classList.remove('is-drag-over');
    });
    this.invDiscardBtn.addEventListener('drop', (e) => {
      e.preventDefault();
      this.invDiscardBtn.classList.remove('is-drag-over');
      if (this.draggingSlot) {
        const entry = this.lastSnapshot ? this.lookupEntry(this.lastSnapshot, this.draggingSlot) : null;
        if (entry) {
          this.playDisintegratorAnimation(entry.itemId, entry.name, entry.count);
        }
        actions.onDiscardSlot(this.draggingSlot, true);
        this.draggingSlot = null;
        this.pickedSlot = null;
        this.lastModalRenderHash = '';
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

  private playDisintegratorAnimation(itemId: string, itemName: string, removedCount: number): void {
    if (this.disintegratorRafId) {
      cancelAnimationFrame(this.disintegratorRafId);
      this.disintegratorRafId = 0;
    }

    this.disintegratorNotice = `${itemName} (${removedCount}×) im Plasma-Zersetzer aufgelöst`;
    this.disintegratorNoticeUntil = performance.now() + 1700;
    this.invNameplate.textContent = this.disintegratorNotice;

    // 1) Spin & shrink the exact relic icon right into the glowing core
    this.discardGhostItem.src = ITEM_ICON_URLS[itemId] ?? '/assets/prod/ui/icons/corvette_cell.png';
    this.discardGhostItem.hidden = false;
    this.discardGhostItem.style.animation = 'none';
    void this.discardGhostItem.offsetWidth;
    this.discardGhostItem.style.animation = '';

    // 2) Play our 5-frame Art-Gen pixel-art plasma vortex burst over the circular wheel
    this.invDiscardBtn.classList.add('is-firing');
    this.discardVfxCanvas.hidden = false;
    const ctx = this.discardVfxCanvas.getContext('2d');
    const sheet = this.disintegratorSprite;
    const totalFrames = 5;
    const frameDurationMs = 64; // ~15.6 FPS crisp pixel burst (320 ms total)
    const startTime = performance.now();

    const tick = (now: number): void => {
      const elapsed = now - startTime;
      const frame = Math.floor(elapsed / frameDurationMs);
      if (elapsed >= 210) {
        this.discardGhostItem.hidden = true;
      }
      if (frame >= totalFrames) {
        this.discardVfxCanvas.hidden = true;
        this.discardGhostItem.hidden = true;
        this.invDiscardBtn.classList.remove('is-firing');
        this.disintegratorRafId = 0;
        if (ctx) ctx.clearRect(0, 0, 64, 64);
        return;
      }
      if (ctx) {
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, 64, 64);
        if (sheet) {
          ctx.drawImage(sheet, frame * 64, 0, 64, 64, 0, 0, 64, 64);
        }
      }
      this.disintegratorRafId = requestAnimationFrame(tick);
    };

    this.disintegratorRafId = requestAnimationFrame(tick);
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
    // Draw Frame 0 of our real Retro-Bot PNG directly over the hand-drawn oval shadow on the parchment!
    ctx.drawImage(img, 0, 0, 64, 64, 0, -2, 64, 64);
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

  private lookupEntry(snapshot: GoldenRoomSnapshot, ref: ContainerSlotRef | null): CargoEntry | null {
    if (!ref) return null;
    if (ref.container === 'cargo') {
      return snapshot.captain.cargoSlots[ref.index] ?? null;
    }
    const chest = snapshot.crates.find((c) => c.id === ref.chestId);
    return chest?.slots[ref.index] ?? null;
  }

  private buildSlotElement(
    entry: CargoEntry | null,
    ref: ContainerSlotRef | null,
    snapshot: GoldenRoomSnapshot,
    unused = false,
  ): HTMLElement {
    const slot = document.createElement('div');
    slot.className = 'inv-slot';
    if (unused || !ref) {
      slot.classList.add('is-belt-unused');
      return slot;
    }

    if (sameSlotRef(ref, this.selectedSlot)) {
      slot.classList.add('is-selected');
    }
    if (sameSlotRef(ref, this.pickedSlot)) {
      slot.classList.add('is-picked');
    }

    if (entry) {
      slot.classList.add('has-item');
      slot.draggable = true;
      slot.title = `${entry.name} (${entry.count}×) · Ziehen oder Rechtsklick`;

      const img = document.createElement('img');
      img.className = 'slot-item-img';
      img.src = ITEM_ICON_URLS[entry.itemId] ?? '/assets/prod/ui/icons/corvette_cell.png';
      img.alt = entry.name;
      img.draggable = false;

      const cnt = document.createElement('b');
      cnt.className = 'slot-count';
      cnt.textContent = `${entry.count}`;
      slot.append(img, cnt);

      slot.addEventListener('dragstart', (e) => {
        this.draggingSlot = ref;
        this.selectedSlot = ref;
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', `${ref.container}:${ref.index}`);
        }
      });

      slot.addEventListener('dragend', () => {
        this.draggingSlot = null;
      });
    }

    // Drop target on EVERY active slot (both filled & empty!)
    slot.addEventListener('dragover', (e) => {
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
      slot.classList.add('is-drag-over');
    });

    slot.addEventListener('dragleave', () => {
      slot.classList.remove('is-drag-over');
    });

    slot.addEventListener('drop', (e) => {
      e.preventDefault();
      slot.classList.remove('is-drag-over');
      if (this.draggingSlot) {
        this.actions.onTransferSlot(this.draggingSlot, ref);
        this.selectedSlot = ref;
        this.pickedSlot = null;
        this.draggingSlot = null;
        this.lastModalRenderHash = '';
      }
    });

    // Click: Shift-click quick-transfers; otherwise Click-Pick & Click-Place for effortless Moonlighter moving!
    slot.addEventListener('click', (e) => {
      if (e.shiftKey && entry) {
        this.actions.onQuickTransferSlot(ref);
        this.pickedSlot = null;
        this.selectedSlot = null;
        this.lastModalRenderHash = '';
        return;
      }

      if (this.pickedSlot) {
        if (sameSlotRef(this.pickedSlot, ref)) {
          this.pickedSlot = null;
        } else {
          this.actions.onTransferSlot(this.pickedSlot, ref);
          this.pickedSlot = null;
          this.selectedSlot = ref;
        }
        this.lastModalRenderHash = '';
        return;
      }

      if (entry) {
        this.selectedSlot = ref;
        this.pickedSlot = ref;
      } else {
        this.selectedSlot = ref;
      }
      this.lastModalRenderHash = '';
      this.renderLogbookOrChestModal(snapshot);
    });

    // Right-click or Double-click: instant Moonlighter Quick-Transfer between Chest <-> Backpack!
    slot.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      if (entry) {
        this.actions.onQuickTransferSlot(ref);
        this.pickedSlot = null;
        this.lastModalRenderHash = '';
      }
    });

    slot.addEventListener('dblclick', () => {
      if (entry) {
        this.actions.onQuickTransferSlot(ref);
        this.pickedSlot = null;
        this.lastModalRenderHash = '';
      }
    });

    return slot;
  }

  private renderLogbookOrChestModal(snapshot: GoldenRoomSnapshot): void {
    const c = snapshot.captain;
    const isChestMode = snapshot.activeModal === 'chest';
    const activeChest = isChestMode
      ? snapshot.crates.find((ch) => ch.id === snapshot.activeChestId) ?? null
      : null;

    this.invRightEquipment.hidden = isChestMode;
    this.invRightChest.hidden = !isChestMode;

    const isHeavy = c.weaponId === 'grav_greatsword';
    const totalCount = c.cargoSlots.reduce((sum, entry) => sum + (entry ? entry.count : 0), 0);

    if (!isChestMode) {
      this.drawHeroPreview(c.armorId);
      this.invArmorCaption.textContent = c.armorName.toUpperCase();
      const hasUpgradedArmor = c.armorId !== 'salvage_mk1';
      this.invArmorChip.hidden = !hasUpgradedArmor;
      this.invArmorChip.textContent = c.armorShortName;
      this.invArmorBody.classList.toggle('has-upgrade', hasUpgradedArmor);
      this.invArmorBody.classList.toggle('is-empty-socket', !hasUpgradedArmor);
      this.invArmorBody.title = hasUpgradedArmor
        ? `${c.armorName} angelegt (Klick zum Wechseln)`
        : 'Rüstungs-Slot (Leer · Standard-Outfit aktiv · Klick: MK-II Vorschau)';
      this.invSet1.classList.toggle('is-active', !isHeavy);
      this.invSet2.classList.toggle('is-active', isHeavy);
      this.statHp.textContent = `${Math.ceil(c.hp)}`;
      this.statAtk.textContent = isHeavy ? '46' : '18';
      this.statEn.textContent = `${Math.round(c.maxEn)}`;
      this.statSpd.textContent = '166';
      this.statCargo.textContent = `${totalCount}/${c.maxCargoSlots}`;
    }

    const cargoHash = c.cargoSlots.map((e, i) => (e ? `${i}:${e.itemId}:${e.count}` : '')).join(',');
    const chestHash = activeChest
      ? activeChest.slots.map((e, i) => (e ? `${i}:${e.itemId}:${e.count}` : '')).join(',')
      : '';
    const selHash = this.selectedSlot ? `${this.selectedSlot.container}:${this.selectedSlot.index}` : '';
    const pickHash = this.pickedSlot ? `${this.pickedSlot.container}:${this.pickedSlot.index}` : '';
    const hash = `${snapshot.activeModal}|${snapshot.activeChestId ?? ''}|${cargoHash}|${chestHash}|${selHash}|${pickHash}|${c.weaponId}|${c.armorId}`;
    if (hash === this.lastModalRenderHash) return;
    this.lastModalRenderHash = hash;

    // 1) Left Console Belt Row (slots 0..3 active, slot 4 reserved)
    this.invBeltGrid.innerHTML = '';
    for (let i = 0; i < 5; i++) {
      this.invBeltGrid.appendChild(
        this.buildSlotElement(
          i < 4 ? (c.cargoSlots[i] ?? null) : null,
          i < 4 ? { container: 'cargo', index: i } : null,
          snapshot,
          i === 4,
        ),
      );
    }

    // 2) Left Console Main Cargo Grid (slots 4..23 = 20 slots)
    this.invGrid.innerHTML = '';
    for (let i = 0; i < 20; i++) {
      const slotIdx = 4 + i;
      this.invGrid.appendChild(
        this.buildSlotElement(
          c.cargoSlots[slotIdx] ?? null,
          { container: 'cargo', index: slotIdx },
          snapshot,
          false,
        ),
      );
    }

    // 3) Right Panel Chest Grid (21 slots: 7x3) in Chest Mode
    if (isChestMode && activeChest) {
      this.chestSlotGrid.innerHTML = '';
      let chestRemaining = 0;
      for (let i = 0; i < activeChest.slots.length; i++) {
        const entry = activeChest.slots[i] ?? null;
        if (entry) chestRemaining += entry.count;
        this.chestSlotGrid.appendChild(
          this.buildSlotElement(entry, { container: 'chest', chestId: activeChest.id, index: i }, snapshot, false),
        );
      }
      this.chestTakeAllBtn.disabled = chestRemaining === 0;
      this.invKeyHints.innerHTML =
        '<span><kbd>ZIEHEN</kbd> Verschieben</span>' +
        '<span><kbd>RECHTSKLICK</kbd> Schnell-Transfer</span>' +
        '<span><kbd>E</kbd> Alles nehmen</span>' +
        '<span><kbd>ESC</kbd> Schließen</span>';
    } else {
      this.invKeyHints.innerHTML =
        '<span><kbd>ZIEHEN</kbd> Sortieren</span>' +
        '<span><kbd>ZERSETZER</kbd> Entsorgen</span>' +
        '<span><kbd>Q</kbd> Waffe</span>' +
        '<span><kbd>I</kbd> / <kbd>ESC</kbd> Zurück</span>';
    }

    // 4) Bottom Sci-Fi Telemetry Nameplate
    const itemCatalog = itemsData.items as unknown as Record<string, ItemMeta>;
    const inspected = this.lookupEntry(snapshot, this.pickedSlot ?? this.selectedSlot);
    if (this.disintegratorNotice && performance.now() < this.disintegratorNoticeUntil && !this.pickedSlot) {
      this.invNameplate.textContent = this.disintegratorNotice;
    } else if (!inspected) {
      this.invNameplate.textContent = isChestMode
        ? 'Frachttruhe — Relikte per Drag & Drop verschieben oder [E] für Alles nehmen'
        : 'Fracht-Konsole — öffne Truhen mit [E] oder ziehe Relikte auf den Plasma-Zersetzer';
    } else {
      const meta = itemCatalog[inspected.itemId];
      const val = meta?.baseValue ?? 140;
      const pickedHint = this.pickedSlot ? ' [AUSGEWÄHLT — Zielslot anklicken]' : '';
      this.invNameplate.textContent = `${meta?.name ?? inspected.name} (${inspected.count}×) · Basiswert ${val} CR — ${meta?.description ?? ''}${pickedHint}`;
    }
  }

  update(snapshot: GoldenRoomSnapshot, fps: number, audit: PixelAuditReport): void {
    this.lastSnapshot = snapshot;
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

    const totalCargo = c.cargoSlots.reduce((sum, item) => sum + (item ? item.count : 0), 0);
    this.cargoCount.textContent = `${totalCargo}/${c.maxCargoSlots}`;

    const isHeavy = c.weaponId === 'grav_greatsword';
    this.orbWeapon.classList.toggle('is-heavy', isHeavy);
    this.orbShield.classList.toggle('is-disabled', isHeavy);
    this.orbShield.classList.toggle('is-broken', !isHeavy && shieldBroken);
    this.slotI.classList.toggle('is-active', !isHeavy);
    this.slotII.classList.toggle('is-active', isHeavy);
    if (this.lastWeaponHeavy !== isHeavy) {
      this.lastWeaponHeavy = isHeavy;
      this.weaponIcon.src = isHeavy
        ? '/assets/prod/ui/icons/laser_greatsword.png'
        : '/assets/prod/ui/icons/plasma_saber.png';
    }

    const ticks = snapshot.roomBannerTicks;
    const anyModal = snapshot.activeModal !== 'none';
    this.roomBanner.classList.toggle('is-fading', !anyModal && ticks > 0 && ticks <= 24);
    this.roomBanner.classList.toggle('is-hidden', anyModal || ticks <= 0);

    const logbookOrChestOpen = snapshot.activeModal === 'inventory' || snapshot.activeModal === 'chest';
    const mapOpen = snapshot.activeModal === 'map';
    if (!logbookOrChestOpen && this.pickedSlot) {
      this.pickedSlot = null;
    }
    this.invModal.hidden = !logbookOrChestOpen;
    this.mapModal.hidden = !mapOpen;

    if (logbookOrChestOpen) {
      this.renderLogbookOrChestModal(snapshot);
    } else if (mapOpen) {
      const chestsWithLoot = snapshot.crates.filter((ch) => ch.slots.some((s) => s !== null)).length;
      const aliveMobs = snapshot.enemies.filter((e) => e.phase !== 'dead').length;
      this.wfMobPip.classList.toggle('is-cleared', aliveMobs === 0);
      this.wfChestPip.classList.toggle('is-cleared', chestsWithLoot === 0);
      this.mapLiveSummary.textContent = `SEKTOR 1 · FRACHTDECK · ${aliveMobs} DROHNEN · ${chestsWithLoot} TRUHEN`;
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
