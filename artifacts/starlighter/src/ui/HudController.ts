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
  onSpawnSpider?: () => void;
  onSpawnMech?: () => void;
  onSpawnRail?: () => void;
  onResetScene: () => void;
  onAddCredits: () => void;
  onDebugDamage: () => void;
  onNewSeed: () => void;
  onRevealMap: () => void;
  onNextFloor: () => void;
  onWarpToHeal: () => void;
  onUiHover?: () => void;
  onWarpToBoss: () => void;
  onWarpToCamp: () => void;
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
  private readonly minimapGrid = document.getElementById('minimap-sprite-grid')!;

  // [I] & [E] Art-Gen Retro-Sci-Fi Cargo Datapad + Open Salvage Chest Menu elements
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

  // [M] Dynamic Art-Gen Sci-Fi Tactical Radar Map elements
  private readonly mapModal = document.getElementById('map-modal')!;
  private readonly mapSpriteGrid = document.getElementById('map-sprite-grid')!;
  private readonly mapLiveSummary = document.getElementById('map-live-summary')!;

  // [E] Echo-Log Modal elements
  private readonly echoLogModal = document.getElementById('echo-log-modal')!;
  private readonly echoLogTitle = document.getElementById('echo-log-title')!;
  private readonly echoLogBody = document.getElementById('echo-log-body')!;
  private readonly echoLogClose = document.getElementById('echo-log-close') as HTMLButtonElement;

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
  private readonly debugSpawnSpider = document.getElementById('debug-spawn-spider') as HTMLButtonElement | null;
  private readonly debugSpawnMech = document.getElementById('debug-spawn-mech') as HTMLButtonElement | null;
  private readonly debugSpawnRail = document.getElementById('debug-spawn-rail') as HTMLButtonElement | null;
  private readonly debugDamage = document.getElementById('debug-damage') as HTMLButtonElement;
  private readonly debugScene = document.getElementById('debug-scene') as HTMLButtonElement;
  private readonly debugNewSeed = document.getElementById('debug-new-seed') as HTMLButtonElement;
  private readonly debugRevealMap = document.getElementById('debug-reveal-map') as HTMLButtonElement;
  private readonly debugWarpHeal = document.getElementById('debug-warp-heal') as HTMLButtonElement;
  private readonly debugWarpBoss = document.getElementById('debug-warp-boss') as HTMLButtonElement;
  private readonly debugWarpCamp = document.getElementById('debug-warp-camp') as HTMLButtonElement;
  private readonly debugNextFloor = document.getElementById('debug-next-floor') as HTMLButtonElement;
  private readonly debugCredits = document.getElementById('debug-credits') as HTMLButtonElement;
  private readonly debugNote = document.getElementById('debug-note')!;

  private displayedTrailPct = 100;
  private selectedSlot: ContainerSlotRef | null = null;
  private pickedSlot: ContainerSlotRef | null = null;
  private draggingSlot: ContainerSlotRef | null = null;
  private lastSnapshot: GoldenRoomSnapshot | null = null;
  private lastModalRenderHash = '';
  private lastMinimapHash = '';
  private lastFullMapHash = '';
  private lastRoomTitle = '';
  private lastWeaponHeavy: boolean | null = null;
  private lastHeroPreviewArmor: ArmorId | null = null;
  private readonly heroPreviewImages = new Map<string, HTMLImageElement>();
  private readonly preloadedMapImages: HTMLImageElement[] = [];
  private disintegratorSprite: HTMLImageElement | null = null;
  private disintegratorRafId = 0;
  private disintegratorNotice: string | null = null;
  private disintegratorNoticeUntil = 0;

  constructor(rootEl: HTMLElement, actions: HudActions) {
    this.rootEl = rootEl;
    this.actions = actions;

    // 2.1.3: quiet hover tick on interactive inventory slots / gadget docks (Moonlighter-style)
    let lastHover: Element | null = null;
    this.rootEl.addEventListener('pointerover', (ev) => {
      const el = (ev.target as Element | null)?.closest?.('.art-beacon, .inv-slot.has-item');
      if (el && el !== lastHover) this.actions.onUiHover?.();
      lastHover = el ?? null;
    });

    this.preloadHeroPreview('salvage_mk1', '/assets/prod/armors/captain_mk1/idle_down.png');
    this.preloadHeroPreview('titan_mk2', '/assets/prod/armors/captain_mk2_titan/idle_right.png');
    const vfxImg = new Image();
    vfxImg.crossOrigin = 'anonymous';
    vfxImg.onload = () => {
      this.disintegratorSprite = vfxImg;
    };
    vfxImg.src = '/assets/prod/ui/vfx_disintegrator.png';

    // Preload and keep decoded Tactical Radar Map sprites pinned so [M] paints every bridge & icon on frame 1!
    for (const file of [
      'room_current.png',
      'room_adj.png',
      'door_h.png',
      'door_v.png',
      'marker_bot.png',
      'marker_skull.png',
      'marker_chest.png',
      'marker_stairs.png',
      'marker_heal.png',
      'marker_camp.png',
      'marker_boss.png',
      'marker_secret.png',
    ]) {
      const preload = new Image();
      preload.src = `/assets/prod/ui/map/${file}`;
      void preload.decode().catch(() => {});
      this.preloadedMapImages.push(preload);
    }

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

    this.echoLogModal.addEventListener('click', (e) => {
      if (e.target === this.echoLogModal) actions.onCloseModal();
    });
    this.echoLogClose.addEventListener('click', () => actions.onCloseModal());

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
    this.debugSpawnSpider?.addEventListener('click', () => actions.onSpawnSpider?.());
    this.debugSpawnMech?.addEventListener('click', () => actions.onSpawnMech?.());
    this.debugSpawnRail?.addEventListener('click', () => actions.onSpawnRail?.());
    this.debugDamage.addEventListener('click', () => actions.onDebugDamage());
    this.debugScene.addEventListener('click', () => actions.onResetScene());
    this.debugNewSeed.addEventListener('click', () => actions.onNewSeed());
    this.debugRevealMap.addEventListener('click', () => actions.onRevealMap());
    this.debugWarpHeal.addEventListener('click', () => actions.onWarpToHeal());
    this.debugWarpBoss.addEventListener('click', () => actions.onWarpToBoss());
    this.debugWarpCamp.addEventListener('click', () => actions.onWarpToCamp());
    this.debugNextFloor.addEventListener('click', () => actions.onNextFloor());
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

      slot.append(img);
      if (entry.count >= 2) {
        // 2.1.4-B: pixel-digit sprite badge (integer art-pixel grid), only shown for stacks >= 2
        const cnt = document.createElement('b');
        cnt.className = 'slot-count';
        cnt.setAttribute('aria-label', `${entry.count}`);
        for (const ch of `${entry.count}`) {
          const d = document.createElement('i');
          d.style.setProperty('--d', ch);
          cnt.append(d);
        }
        slot.append(cnt);
      }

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

    if (this.lastRoomTitle !== snapshot.floor.roomTitle) {
      this.lastRoomTitle = snapshot.floor.roomTitle;
      this.roomBanner.textContent = snapshot.floor.roomTitle;
    }

    const ticks = snapshot.roomBannerTicks;
    const anyModal = snapshot.activeModal !== 'none';
    this.roomBanner.classList.toggle('is-fading', !anyModal && ticks > 0 && ticks <= 24);
    this.roomBanner.classList.toggle('is-hidden', anyModal || ticks <= 0);

    this.renderLiveMinimap(snapshot);

    const logbookOrChestOpen = snapshot.activeModal === 'inventory' || snapshot.activeModal === 'chest';
    const mapOpen = snapshot.activeModal === 'map';
    const echoOpen = snapshot.activeModal === 'echo_log' && snapshot.floor.echoLog !== null;
    if (!logbookOrChestOpen && this.pickedSlot) {
      this.pickedSlot = null;
    }
    this.invModal.hidden = !logbookOrChestOpen;
    this.mapModal.hidden = !mapOpen;
    this.echoLogModal.hidden = !echoOpen;

    if (logbookOrChestOpen) {
      this.renderLogbookOrChestModal(snapshot);
    } else if (mapOpen) {
      this.renderDynamicRadarMap(snapshot);
    } else if (echoOpen && snapshot.floor.echoLog) {
      this.echoLogTitle.textContent = snapshot.floor.echoLog.title;
      this.echoLogBody.textContent = snapshot.floor.echoLog.body;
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
      this.debugNote.textContent = `E${snapshot.floor.floor} #${snapshot.floor.seed % 10000} · Rot ${audit.rotatedSprites} · Mixels ${audit.mixels}`;
    }
  }

  private renderLiveMinimap(snapshot: GoldenRoomSnapshot): void {
    const floor = snapshot.floor;
    const curr = floor.rooms[floor.currentRoomId];
    if (!curr) return;

    // Anchor 3x3 HUD minimap cleanly on current room's (gx, gy) coordinates!
    const byCoord = new Map<string, typeof curr>();
    for (const r of Object.values(floor.rooms)) {
      if (r.kind !== 'secret_subdeck' && r.revealed) {
        byCoord.set(`${r.gx}_${r.gy}`, r);
      }
    }

    const hashParts: string[] = [floor.seed.toString(), floor.floor.toString(), curr.id];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nb = byCoord.get(`${curr.gx + dx}_${curr.gy + dy}`);
        hashParts.push(nb ? `${nb.id}:${nb.visited ? 1 : 0}:${nb.kind}` : '_');
      }
    }
    const hash = hashParts.join('|');
    if (hash === this.lastMinimapHash) return;
    this.lastMinimapHash = hash;

    this.minimapGrid.innerHTML = '';
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const gx = curr.gx + dx;
        const gy = curr.gy + dy;
        const node = byCoord.get(`${gx}_${gy}`);
        if (!node) {
          const empty = document.createElement('span');
          empty.className = 'mm-sp-empty';
          this.minimapGrid.appendChild(empty);
          continue;
        }
        const isCurrent = dx === 0 && dy === 0;
        const wrap = document.createElement('span');
        wrap.className = 'mm-sp-current';
        wrap.title = node.visited ? node.label : 'Unentdecktes Deck';

        const frame = document.createElement('img');
        frame.className = isCurrent ? 'mm-sp-room' : 'mm-sp-room mm-sp-adj';
        frame.src = isCurrent ? '/assets/prod/ui/map/room_current.png' : '/assets/prod/ui/map/room_adj.png';
        frame.alt = '';
        frame.draggable = false;
        wrap.appendChild(frame);

        let iconUrl: string | null = null;
        if (isCurrent) {
          iconUrl = '/assets/prod/ui/map/marker_bot.png';
        } else if (node.kind === 'boss') {
          iconUrl = '/assets/prod/ui/map/marker_boss.png';
        } else if (node.visited && node.kind === 'heal') {
          iconUrl = '/assets/prod/ui/map/marker_heal.png';
        } else if (node.visited && node.kind === 'camp') {
          iconUrl = '/assets/prod/ui/map/marker_camp.png';
        } else if (node.visited && node.kind === 'start') {
          iconUrl = '/assets/prod/ui/map/marker_stairs.png';
        }
        if (iconUrl) {
          const ic = document.createElement('img');
          ic.className = 'mm-sp-bot';
          ic.src = iconUrl;
          ic.alt = '';
          ic.draggable = false;
          wrap.appendChild(ic);
        }
        this.minimapGrid.appendChild(wrap);
      }
    }
  }

  private renderDynamicRadarMap(snapshot: GoldenRoomSnapshot): void {
    const floor = snapshot.floor;
    const curr = floor.rooms[floor.currentRoomId];
    if (!curr) return;

    const mainRooms = Object.values(floor.rooms).filter((r) => r.kind !== 'secret_subdeck');
    const revealedRooms = mainRooms.filter((r) => r.revealed);
    const visitedCount = mainRooms.filter((r) => r.visited).length;

    const hash = [
      floor.seed,
      floor.floor,
      curr.id,
      ...revealedRooms.map(
        (r) =>
          `${r.id}:${r.visited ? 1 : 0}:${r.cleared ? 1 : 0}:${r.hasLiveEnemies ? 1 : 0}:${r.hasLootCrates ? 1 : 0}:${r.secretDiscovered ? 1 : 0}`,
      ),
    ].join('|');

    const subTag = curr.kind === 'secret_subdeck' ? ' · UNTERDECK' : '';
    this.mapLiveSummary.textContent = `SEKTOR ${floor.sector} · EBENE ${floor.floor}/3 · RÄUME ${visitedCount}/${mainRooms.length}${subTag} · SEED #${floor.seed % 10000}`;

    if (hash === this.lastFullMapHash) return;
    this.lastFullMapHash = hash;

    // Trim 7x7 grid cleanly to revealed bounding box (min 3x3 so small early map looks spacious!)
    let minX = 6;
    let maxX = 0;
    let minY = 6;
    let maxY = 0;
    for (const r of revealedRooms) {
      minX = Math.min(minX, r.gx);
      maxX = Math.max(maxX, r.gx);
      minY = Math.min(minY, r.gy);
      maxY = Math.max(maxY, r.gy);
    }
    const cols = Math.max(3, maxX - minX + 1);
    const rows = Math.max(3, maxY - minY + 1);

    this.mapSpriteGrid.style.setProperty('--map-cols', String(cols));
    this.mapSpriteGrid.style.setProperty('--map-rows', String(rows));
    this.mapSpriteGrid.innerHTML = '';

    const byCoord = new Map<string, (typeof mainRooms)[number]>();
    for (const r of revealedRooms) {
      byCoord.set(`${r.gx}_${r.gy}`, r);
    }

    const activeMainGx = curr.gx;
    const activeMainGy = curr.gy;

    for (let gy = minY; gy < minY + rows; gy++) {
      for (let gx = minX; gx < minX + cols; gx++) {
        const node = byCoord.get(`${gx}_${gy}`);
        if (!node) {
          const empty = document.createElement('div');
          empty.className = 'smap-empty';
          this.mapSpriteGrid.appendChild(empty);
          continue;
        }

        const isCurrent = node.gx === activeMainGx && node.gy === activeMainGy;
        const cell = document.createElement('div');
        cell.className = 'smap-room';
        if (isCurrent) {
          cell.classList.add('smap-current');
        } else if (node.visited) {
          cell.classList.add('smap-visited');
        } else {
          cell.classList.add('smap-adj');
        }
        if (node.kind === 'boss') {
          cell.classList.add('smap-boss-room');
        }
        cell.title = node.visited ? node.label : 'Unentdeckter Sektor-Raum';

        const frame = document.createElement('img');
        frame.className = 'smap-frame';
        frame.src = isCurrent ? '/assets/prod/ui/map/room_current.png' : '/assets/prod/ui/map/room_adj.png';
        frame.alt = '';
        frame.draggable = false;
        cell.appendChild(frame);

        // Render twin-rail airlock bridges to revealed East & South neighbors
        if (node.doors.east && byCoord.has(`${gx + 1}_${gy}`)) {
          const connE = document.createElement('img');
          connE.className = 'smap-conn-e';
          connE.src = '/assets/prod/ui/map/door_h.png';
          connE.alt = '';
          connE.draggable = false;
          cell.appendChild(connE);
        }
        if (node.doors.south && byCoord.has(`${gx}_${gy + 1}`)) {
          const connS = document.createElement('img');
          connS.className = 'smap-conn-s';
          connS.src = '/assets/prod/ui/map/door_v.png';
          connS.alt = '';
          connS.draggable = false;
          cell.appendChild(connS);
        }

        // Room markers
        if (!node.visited) {
          if (node.kind === 'boss') {
            const m = document.createElement('img');
            m.className = 'smap-marker';
            m.src = '/assets/prod/ui/map/marker_boss.png';
            m.alt = 'Wächter';
            m.draggable = false;
            cell.appendChild(m);
          } else {
            const q = document.createElement('span');
            q.className = 'smap-q';
            q.textContent = '?';
            cell.appendChild(q);
          }
        } else {
          const markers = document.createElement('div');
          markers.className = 'smap-markers';
          const addMarker = (src: string, alt: string): void => {
            const img = document.createElement('img');
            img.className = 'smap-marker';
            img.src = src;
            img.alt = alt;
            img.draggable = false;
            markers.appendChild(img);
          };

          if (isCurrent) addMarker('/assets/prod/ui/map/marker_bot.png', 'Kapitän');
          if (node.kind === 'boss') {
            addMarker(
              node.cleared ? '/assets/prod/ui/map/marker_stairs.png' : '/assets/prod/ui/map/marker_boss.png',
              node.cleared ? 'Nächste Ebene' : 'Wächter',
            );
          } else if (node.kind === 'heal') {
            addMarker('/assets/prod/ui/map/marker_heal.png', 'Heilquelle');
          } else if (node.kind === 'camp') {
            addMarker('/assets/prod/ui/map/marker_camp.png', 'Wrack-Lager');
          } else if (node.kind === 'start' && !isCurrent) {
            addMarker('/assets/prod/ui/map/marker_stairs.png', 'Einstieg');
          }
          if (node.hasLiveEnemies && node.kind !== 'boss') {
            addMarker('/assets/prod/ui/map/marker_skull.png', 'Drohnen');
          }
          if (node.hasLootCrates) {
            addMarker('/assets/prod/ui/map/marker_chest.png', 'Truhe');
          }
          if (node.secretDiscovered) {
            addMarker('/assets/prod/ui/map/marker_secret.png', 'Unterdeck');
          }

          if (markers.childElementCount > 0) {
            cell.appendChild(markers);
          }
        }

        this.mapSpriteGrid.appendChild(cell);
      }
    }
  }
}
