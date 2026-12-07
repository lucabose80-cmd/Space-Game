import { EventBus } from '../core/EventBus.ts';
import { FixedStepClock } from '../core/FixedStepLoop.ts';
import { GoldenRoomSim } from '../core/GoldenRoomSim.ts';
import { AudioEngine } from '../render/AudioEngine.ts';
import { PixiApp } from '../render/PixiApp.ts';
import { SpriteAnimatorRegistry } from '../render/SpriteAnimator.ts';
import { HudController } from '../ui/HudController.ts';
import { InputController } from '../ui/InputController.ts';

export class GoldenRoomScene {
  private readonly bus = new EventBus();
  private readonly clock = new FixedStepClock();
  private readonly sim = new GoldenRoomSim(this.bus);
  private readonly animator = new SpriteAnimatorRegistry();
  private readonly pixi = new PixiApp();
  private readonly audio = new AudioEngine(this.bus);
  private hud!: HudController;
  private input!: InputController;

  private rafId = 0;
  private lastRenderMs = 0;
  private elapsedSeconds = 0;
  private smoothFps = 60;

  async start(rootEl: HTMLElement, pixiMountEl: HTMLElement): Promise<void> {
    await this.animator.init();
    if (import.meta.env.DEV) (window as unknown as { __sim: GoldenRoomSim }).__sim = this.sim; // dev-only test hook
    await this.pixi.init(pixiMountEl, this.animator, this.sim.state);

    this.hud = new HudController(rootEl, {
      onToggleAudio: () => this.audio.toggleMute(),
      onToggleInventory: () => this.sim.toggleModal('inventory'),
      onToggleMap: () => this.sim.toggleModal('map'),
      onCloseModal: () => this.sim.closeModal(),
      onTransferSlot: (from, to) => this.sim.transferSlot(from, to),
      onQuickTransferSlot: (from) => this.sim.quickTransferSlot(from),
      onTakeAllChest: () => this.sim.takeAllFromActiveChest(),
      onDiscardSlot: (ref, entireStack) => this.sim.discardSlot(ref, entireStack),
      onToggleTexelGrid: () => {
        this.sim.state.debug.showTexelGrid = !this.sim.state.debug.showTexelGrid;
      },
      onToggleHitboxes: () => {
        this.sim.state.debug.showHitboxes = !this.sim.state.debug.showHitboxes;
      },
      onToggleLights: () => {
        this.sim.state.debug.showLightLayer = !this.sim.state.debug.showLightLayer;
      },
      onCycleArmor: () => this.sim.cycleArmor(),
      onSwapWeapon: () => this.sim.swapWeapon(),
      onToggleControls: () => {
        this.sim.state.debug.showControlHint = !this.sim.state.debug.showControlHint;
      },
      onRespawnEnemies: () => this.sim.respawnEnemies(),
      onSpawnSpider: () => this.sim.spawnEnemyDebug('sector1_scrap_spider'),
      onSpawnMech: () => this.sim.spawnEnemyDebug('sector1_loader_mech'),
      onSpawnRail: () => this.sim.spawnEnemyDebug('sector1_rail_runner'),
      onResetScene: () => this.sim.resetRoom(),
      onAddCredits: () => this.sim.addDebugCredits(10000),
      onDebugDamage: () => this.sim.debugDamageCaptain(35),
      onNewSeed: () => this.sim.newSeedFloor(),
      onRevealMap: () => this.sim.revealEntireFloor(),
      onNextFloor: () => this.sim.advanceFloorDebug(),
      onWarpToHeal: () => this.sim.teleportNearBossDebug(),
      onUiHover: () => this.audio.play('sfx:ui_hover'),
      onWarpToBoss: () => this.sim.debugWarpToRoomKind('boss'),
      onWarpToCamp: () => this.sim.debugWarpToRoomKind('camp'),
    });

    this.hud.syncViewport(this.pixi.viewport);

    this.input = new InputController(rootEl, {
      onToggleDebug: () => {
        this.sim.state.debug.open = !this.sim.state.debug.open;
      },
      onToggleFullscreen: () => {
        void this.hud.toggleFullscreen();
      },
      onToggleInventory: () => {
        if (this.sim.state.activeModal === 'chest' || this.sim.state.activeModal === 'echo_log') {
          this.sim.closeModal();
        } else {
          this.sim.toggleModal('inventory');
        }
      },
      onToggleMap: () => {
        this.sim.toggleModal('map');
      },
      onCloseModal: () => {
        if (this.sim.state.activeModal !== 'none') {
          this.sim.closeModal();
        } else if (this.sim.state.debug.open) {
          this.sim.state.debug.open = false;
        }
      },
      onTakeAllChest: () => {
        if (this.sim.state.activeModal === 'echo_log') {
          this.sim.closeModal();
          return true;
        }
        if (this.sim.state.activeModal === 'chest') {
          const moved = this.sim.takeAllFromActiveChest();
          if (moved === 0) {
            this.sim.closeModal();
          }
          return true;
        }
        return false;
      },
      onUserGesture: () => {
        this.audio.unlock();
      },
    });

    window.addEventListener('resize', this.onResize);
    document.addEventListener('fullscreenchange', this.onFullscreenChange);

    const nowSec = performance.now() / 1000;
    this.clock.reset(nowSec);
    this.lastRenderMs = performance.now();
    this.rafId = requestAnimationFrame(this.frame);
  }

  private readonly onFullscreenChange = (): void => {
    this.onResize();
    requestAnimationFrame(() => this.onResize());
  };

  private readonly onResize = (): void => {
    this.pixi.app.resize();
    const metrics = this.pixi.recomputeLayout();
    this.hud.syncViewport(metrics);
  };

  private readonly frame = (nowMs: number): void => {
    const dtSeconds = Math.min(0.1, Math.max(0, (nowMs - this.lastRenderMs) / 1000));
    this.lastRenderMs = nowMs;
    this.elapsedSeconds += dtSeconds;

    if (dtSeconds > 0.0001) {
      const instantFps = 1 / dtSeconds;
      this.smoothFps = this.smoothFps * 0.9 + instantFps * 0.1;
    }

    const plan = this.clock.advance(nowMs / 1000);
    for (let i = 0; i < plan.steps; i++) {
      const snapshotInput = this.input.poll();
      this.sim.step(snapshotInput);
    }

    const audit = this.pixi.renderFrame(this.sim.state, dtSeconds, this.elapsedSeconds);
    this.hud.update(this.sim.state, this.smoothFps, audit);

    this.rafId = requestAnimationFrame(this.frame);
  };

  destroy(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('fullscreenchange', this.onFullscreenChange);
    this.input.destroy();
    this.audio.destroy();
    this.pixi.destroy();
  }
}
