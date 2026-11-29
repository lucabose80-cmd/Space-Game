import './style.css';
import { preloadHDArt } from './assets/artLoader';
import { getAtlas } from './assets/sprites';
import { MARKET_EVENT_META } from './data/companions';
import { NPC_META, TRUST_PERKS } from './data/story/storyChapters';
import { STORY_SCENES } from './data/story/storyScenes';
import { CREW_DEFS, crewHintScene, SPRING_TUTORIAL } from './data/crew';
import { sound } from './engine/audio';
import { InputManager, VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from './engine/input';
import { shopRenderScale } from './engine/renderResolution';
import { BackroomScene } from './scenes/BackroomScene';
import type { DungeonScene } from './scenes/DungeonScene';
import { HangarScene } from './scenes/HangarScene';
import { HubScene } from './scenes/HubScene';
import { DungeonMapCutscene } from './dungeon/dungeonCutscene';
import { MarketTerraceScene } from './scenes/MarketTerraceScene';
import { SectorApproachCutscene } from './scenes/SectorApproachCutscene';
import { SectorReturnCutscene } from './scenes/SectorReturnCutscene';
import { HubCutsceneOverlay, type HubCutsceneId } from './scenes/HubCutsceneOverlay';
import {
  StoryPanelCutscene,
  type PanelCutsceneId,
  type ReplayableCutsceneId,
} from './scenes/StoryPanelCutscene';
import { CompanionRescueCutscene, rescueIdFor, type RescueCompanionId, type RescueOptions } from './scenes/CompanionRescueCutscene';
import { ShopShiftCutscene, type ShopShiftConfig } from './scenes/ShopShiftCutscene';
import { UpgradeCutsceneOverlay, type UpgradeCutsceneConfig } from './scenes/UpgradeCutsceneOverlay';
import { ContinueIntroCutscene } from './scenes/ContinueIntroCutscene';
import { TitleBackdrop } from './scenes/TitleBackdrop';
import { ShopScene } from './scenes/ShopScene';
import { firebaseService } from './services/firebaseService';
import { galacticNetwork } from './services/galacticNetwork';
import { GameState, SAVE_SLOTS } from './systems/gameState';
import type { BossLab } from './dev/bossLab';
import type { StoryResult } from './ui/StoryModals';
import type { MusicTrack, RunSummary, SceneId, SectorId, StoryNpcId, WeeklyTrialInfo } from './types';
import { TouchControls } from './ui/TouchControls';
import { UIManager } from './ui/UIManager';
import { StartupLoadingScreen } from './ui/StartupLoadingScreen';

const RENDER_SCALE = 2; // 960x540 native HD pixel-art backing buffer (2x logical 480x270)

class StarlighterGame {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private input: InputManager;
  private state: GameState;
  private ui: UIManager;
  private touch: TouchControls;
  private loadingScreen: StartupLoadingScreen;
  private shopScene: ShopScene;
  private backroomScene: BackroomScene;
  private hubScene: HubScene;
  private hangarScene: HangarScene;
  private marketTerraceScene: MarketTerraceScene;
  /** Perf Teil 3: Dungeon-Code (eigener Chunk) lädt nach dem Start nach; bis dahin `null`. */
  private dungeonScene: DungeonScene | null = null;
  /** Wird fertig, sobald die Dungeon-Szene geladen und erzeugt ist (Tests: `await __game.dungeonReady`). */
  public dungeonReady: Promise<DungeonScene>;
  /** Behelfsmäßiges Boss-Labor (nur mit ?bosslab in der Adresse) */
  private bossLab: BossLab | null = null;
  /** Sektor-Anflug-Cutscene (läuft zwischen Hangar und Dungeon) */
  private approachCutscene: SectorApproachCutscene | null = null;
  /** In-Map-Cutscene direkt auf der Dungeon-Karte (Drop-Pod-Landung, Teleporter-Abholung, Med-Drohnen-Rettung) */
  private mapCutscene: DungeonMapCutscene | null = null;
  /** Rückkehr-Cutscene (Extraktion oder verletzte Med-Evac-Bergung → Port Solaris) */
  private returnCutscene: SectorReturnCutscene | null = null;
  /** 16:9 Kino-Panel-Cutscene (Spielstart-Intro, 5. Tor, Omega-Finale) */
  private storyPanelCutscene: StoryPanelCutscene | null = null;
  private storyPanelOnDone: (() => void) | null = null;
  /** Live-Regie auf Port Solaris (Sektor-Siegesfeiern, Omega-Fest, Kaels Gehilfin Mina) */
  private hubCutscene: HubCutsceneOverlay | null = null;
  private hubCutsceneOnDone: (() => void) | null = null;
  /** P7: pro Begleiter der Tag, an dem der Besitzer seinen Hinweis schon gegeben hat */
  private crewHintShownDay: Partial<Record<'mina' | 'pip' | 'ping' | 'midnight', number>> = {};
  /** Knackige Upgrade-Cutscene (Waffe geschmiedet, Laden-Ausbau, Stufen-Upgrades) */
  private upgradeCutscene: UpgradeCutsceneOverlay | null = null;
  private shiftCutscene: ShopShiftCutscene | null = null;
  private rescueCutscene: CompanionRescueCutscene | null = null;
  private rescueOnDone: (() => void) | null = null;
  private shiftCutsceneOnDone: (() => void) | null = null;
  private upgradeCutsceneOnDone: (() => void) | null = null;
  /** Animierter Pixel-Art-Hintergrund für den Startscreen */
  private titleBackdrop = new TitleBackdrop();
  /** Kurze Rückkehr-Startanimation beim „Weiterspielen“ */
  private continueCutscene: ContinueIntroCutscene | null = null;
  private pendingReturnSummary: RunSummary | null = null;

  private activeScene: SceneId = 'shop';
  private pendingDungeonSector: SectorId = 1;
  private pendingEndlessRift = false;
  private pendingWeeklyTrial: WeeklyTrialInfo | null = null;
  private lastReturnedSector: SectorId = 1;
  private transitionAlpha = 0;
  private transitionDir: -1 | 0 | 1 = 0;
  private pendingTransition: (() => void) | null = null;
  private lastTime = 0;
  private renderScale = RENDER_SCALE;
  private shopScale = RENDER_SCALE;

  constructor() {
    const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
    if (!canvas) throw new Error('Missing #game-canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Unable to acquire 2D canvas context');

    this.canvas = canvas;
    this.canvas.width = VIRTUAL_WIDTH * RENDER_SCALE;
    this.canvas.height = VIRTUAL_HEIGHT * RENDER_SCALE;
    this.canvas.tabIndex = 0;
    this.ctx = ctx;
    this.ctx.imageSmoothingEnabled = false;
    const measureShop = (): void => {
      const rect = this.canvas.getBoundingClientRect();
      this.shopScale = shopRenderScale(rect.width, rect.height, window.devicePixelRatio);
    };
    new ResizeObserver(measureShop).observe(this.canvas);
    window.addEventListener('resize', measureShop);
    measureShop();

    const loadingScreenRoot = document.getElementById('loading-screen');
    if (!loadingScreenRoot) throw new Error('Missing #loading-screen');
    this.loadingScreen = new StartupLoadingScreen(loadingScreenRoot);
    this.loadingScreen.begin();

    getAtlas();
    void preloadHDArt().then(() => {
      this.ui.renderHud();
      this.loadingScreen.complete();
    }).catch((error: unknown) => {
      console.error('[STARLIGHTER] Startup art preload failed; continuing with fallbacks.', error);
      this.loadingScreen.fail();
      this.ui.renderHud();
    });

    this.input = new InputManager(this.canvas);
    this.state = new GameState();
    if (this.state.hasSave()) {
      this.state.load();
      sound.setMuted(this.state.muted);
      sound.setMusicMuted(this.state.musicMuted);
    }

    this.touch = new TouchControls(this.input, {
      onToggleShop: () => {
        if (this.activeScene === 'shop') {
          this.shopScene.toggleShopOpen();
          this.ui.shopIsOpen = this.shopScene.shopOpen;
          this.ui.renderHud();
          this.syncTouch();
        }
      },
      onOpenBag: () => {
        if (!this.ui.modalOpen && !this.ui.titleVisible) {
          this.ui.openInventoryModal(
            this.activeScene === 'shop' || this.activeScene === 'backroom',
            'bag',
          );
        }
      },
      onSwapWeapon: () => {
        this.handleSwapWeapon();
      },
    });

    this.ui = new UIManager(this.state, {
      onStartNewGame: () => {
        const preservedCaptain =
          firebaseService.currentUser?.displayName ||
          (this.state.captainName && this.state.captainName !== 'Sternen-Kapitän' ? this.state.captainName : null);
        this.state.resetSave();
        if (preservedCaptain) {
          this.state.captainName = preservedCaptain.slice(0, 22);
          this.state.save();
        }
        this.continueCutscene?.dispose();
        this.continueCutscene = null;
        this.activeScene = 'shop';
        this.ui.currentScene = 'shop';
        this.shopScene.onEnter('default');
        this.ui.shopIsOpen = false;
        this.syncMusic();
        this.ui.renderHud();
        this.syncTouch();
        this.transitionAlpha = 0.72;
        this.transitionDir = -1;
        this.playPanelCutscene('intro_arrival', () => {
          this.ui.toast(
            'Willkommen in Astro-Barter! Hinten links: Kapitäns-Quartier (Bett, Truhen, Drohnen & Logbuch), rechts: Port Solaris!',
            'good',
          );
        });
      },
      onSlotChanged: () => {
        sound.setMuted(this.state.muted);
        sound.setMusicMuted(this.state.musicMuted);
        const u = firebaseService.currentUser;
        if (u) this.reconcileCloud(u);
      },
      onContinueGame: () => {
        this.state.load();
        sound.setMuted(this.state.muted);
        sound.setMusicMuted(this.state.musicMuted);
        this.activeScene = 'shop';
        this.ui.currentScene = 'shop';
        this.shopScene.onEnter('default');
        this.ui.shopIsOpen = false;
        this.syncMusic();
        this.continueCutscene?.dispose();
        this.continueCutscene = new ContinueIntroCutscene(this.state);
        this.setHudVisible(false);
        this.ui.renderHud();
        this.syncTouch();
      },
      onToggleShopOpen: () => {
        if (this.activeScene === 'shop') {
          this.shopScene.toggleShopOpen();
          this.ui.shopIsOpen = this.shopScene.shopOpen;
          this.ui.renderHud();
          this.syncTouch();
        }
      },
      onSwapWeapon: () => {
        this.handleSwapWeapon();
      },
      onModalStateChange: (open) => {
        this.input.locked = open;
        this.syncTouch();
        if (!open) {
          window.focus();
          this.canvas.focus({ preventScroll: true });
          if (this.activeScene === 'hub' && !this.hasActiveCutscene()) {
            this.checkPendingHubCutscenes();
          }
        }
      },
      onMuteToggle: () => {
        const muted = sound.toggleMute();
        this.state.muted = muted;
        this.state.save();
        this.ui.renderHud();
      },
      onMusicToggle: () => {
        const musicMuted = sound.toggleMusicMute();
        this.state.musicMuted = musicMuted;
        this.state.save();
        this.ui.renderHud();
      },
      onReplayCutscene: (id) => {
        this.replayCutscene(id);
      },
      onUpgradeCutscene: (config, onDone) => {
        this.playUpgradeCutscene(config, onDone);
      },
    });

    this.shopScene = new ShopScene(this.state, {
      onOpenPedestal: (ped) => this.ui.openPedestalModal(ped),
      onOpenWorkbench: () => this.ui.openShopUpgradeModal(),
      onEnterBackroom: () => this.transitionTo('backroom', 'shop'),
      onOpenBounties: () => this.ui.openBountiesModal(),
      onOpenSaleBox: () => this.ui.openSaleBoxModal(),
      onOpenHaggle: (payload) =>
        this.ui.openHaggleModal(payload, (res) => {
          this.shopScene.resolveHaggleCheckout(
            payload.customerId,
            res.accepted,
            res.finalPrice,
            res.bonusCredits,
          );
        }),
      onOpenShiftSummary: (summary) =>
        // Rolltor fährt herunter („Ladenschluss“), danach erst die Schicht-Bilanz
        this.playShiftCutscene(
          {
            mode: 'close',
            itemsSold: summary.itemsSold,
            credits: summary.totalCredits,
            nextLabel: summary.newDay ? `MORGEN BRICHT AN · TAG ${summary.nextDay}` : 'DIE NACHT BRICHT AN',
          },
          () => this.ui.openShiftSummaryModal(summary),
        ),
      onShopOpened: () => this.playShiftCutscene({ mode: 'open' }),
      onEnterDungeon: () => this.transitionTo('hub', 'shop'),
      onToast: (msg, tone) => this.ui.toast(msg, tone),
      onHudDirty: () => {
        this.ui.shopIsOpen = this.shopScene.shopOpen;
        this.ui.renderHud();
        this.syncTouch();
      },
    });

    this.backroomScene = new BackroomScene(this.state, {
      onReturnToShop: () => this.transitionTo('shop', 'backroom'),
      onOpenChest: () => this.ui.openInventoryModal(true, 'bag'),
      onOpenLogbook: () => this.ui.openLogbookModal(),
      onOpenWeaponRack: () => this.ui.openLoadoutModal(),
      onOpenCompanionDock: () => this.ui.openCompanionDockModal(),
      onOpenJukebox: () => this.ui.openJukeboxModal(),
      onAdvanceTime: () => this.handleAdvanceTime(),
      onToast: (msg, tone) => this.ui.toast(msg, tone),
    });

    this.hubScene = new HubScene(this.state, {
      onEnterShop: () => this.transitionTo('shop', 'hub'),
      onOpenForge: () => this.withNpcScene('kael', () => this.ui.openForgeModal()),
      onOpenMedBay: () => this.withNpcScene('lyra', () => this.ui.openMedBayModal()),
      onOpenTechLab: () => this.withNpcScene('vex', () => this.ui.openTechLabModal()),
      onOpenBlackMarket: () => this.withNpcScene('nyx', () => this.ui.openBlackMarketModal()),
      onFestivalDue: () => this.startFestival(),
      onOpenGuildBoard: () => this.ui.openGuildBoardModal(),
      onEnterMarketTerrace: () => this.transitionTo('market_terrace', 'hub'),
      onEnterDungeon: () => this.transitionTo('hangar', 'hub'),
      onToast: (msg, tone) => this.ui.toast(msg, tone),
    });

    this.marketTerraceScene = new MarketTerraceScene(this.state, {
      onReturnToHub: () => this.transitionTo('hub', 'market_terrace'),
      onOpenAlchemyBar: () => this.ui.openAlchemyBarModal(),
      onOpenPatrons: () => this.ui.openPatronsModal(false),
      onOpenTradeBank: () => this.ui.openTradeBankModal(),
      onToast: (msg, tone) => this.ui.toast(msg, tone),
    });

    // Seamless Firebase Cloud-Save & Captain Profile Sync on Login (Handy <-> PC)
    firebaseService.onAuthChange((user) => {
      this.ui.refreshTitle();
      if (!user) return;
      if (!this.state.captainName || this.state.captainName === 'Sternen-Kapitän') {
        this.state.captainName = user.displayName;
      }
      galacticNetwork.prefetchGhostCaptains();
      this.reconcileCloud(user);
    });

    this.hangarScene = new HangarScene(this.state, {
      onReturnToHub: () => this.transitionTo('hub', 'hangar'),
      onLaunchSector1: () => this.launchSectorWithCutscene(1, false),
      onLaunchSector2: () => this.launchSectorWithCutscene(2, false),
      onLaunchSector3: () => this.launchSectorWithCutscene(3, false),
      onLaunchSector4: () => this.launchSectorWithCutscene(4, false),
      onLaunchOmegaGate: () => {
        this.ui.openOmegaGateModal(
          () => this.launchSectorWithCutscene(5, false),
          () => this.launchSectorWithCutscene(5, true),
          (info) => {
            this.pendingDungeonSector = info.sector;
            this.pendingEndlessRift = false;
            this.pendingWeeklyTrial = info;
            this.transitionTo('dungeon', 'hangar');
          },
        );
      },
      onToast: (msg, tone) => this.ui.toast(msg, tone),
    });

    this.dungeonReady = this.loadDungeon();

    this.shopScene.onEnter('default');
    this.syncMusic();
    this.ui.showTitle();
    this.syncTouch();
    const urlKeys = [...new URLSearchParams(window.location.search).keys()].map((k) => k.toLowerCase());
    if (urlKeys.includes('bosslab')) this.startBossLab();
    else if (urlKeys.includes('cutscenelab')) this.startCutsceneLab();
    else if (urlKeys.includes('hdlab')) this.startHdLab();

    this.canvas.addEventListener('pointerdown', () => {
      sound.unlock();
      window.focus();
      this.canvas.focus({ preventScroll: true });
    });
    window.addEventListener('pointerdown', () => sound.unlock(), { once: true });
    // App/Tab im Hintergrund: Musik anhalten, speichern, ausstehenden Cloud-Sync sofort senden
    const onHidden = (): void => {
      sound.suspendForBackground();
      if (!this.ui.titleVisible) this.state.save(); // am Titelbild nichts überschreiben
      firebaseService.flushAutoSync(this.state);
    };
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') onHidden();
      else sound.resumeFromBackground();
    });
    window.addEventListener('pagehide', onHidden);
    window.addEventListener('keydown', () => sound.unlock(), { once: true });

    // Nur im Vite-Dev-Server (Headless-Tests): Spielinstanz erreichbar machen. Im Produktions-Build entfällt das.
    if (import.meta.env.DEV) {
      (window as unknown as { __game?: StarlighterGame }).__game = this;
    }

    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  // ==================== DUNGEON-CODE NACHLADEN (Perf Teil 3) ====================
  private get dng(): DungeonScene {
    if (!this.dungeonScene) throw new Error('Dungeon-Szene noch nicht geladen (dungeonReady abwarten)');
    return this.dungeonScene;
  }

  private loadDungeon(): Promise<DungeonScene> {
    return import('./scenes/DungeonScene').then(({ DungeonScene }) => {
      const d = new DungeonScene(this.state, {
        onReturnToHub: (summary) => this.handleReturnFromDungeon(summary),
        onOpenDungeonChest: (chest) => this.ui.openDungeonChestModal(chest),
        onToast: (msg, tone) => this.ui.toast(msg, tone),
        onCrewRescued: (crew, wx, wy) => {
          // Rettungsdrohne (bzw. Schiff) holt den Befreiten direkt im Käfig-Raum ab
          this.playRescueCutscene(crew, undefined, {
            mode: 'pickup',
            screenX: wx - this.dng.camera.x,
            screenY: wy - this.dng.camera.y,
          });
        },
        onHudDirty: () => {
          this.ui.dungeonSector = this.dng.currentSector;
          this.ui.dungeonFloor = this.dng.currentFloor;
          this.ui.dungeonEndlessRift = this.dng.isEndlessRift;
          this.ui.dungeonWeeklyTrial = this.dng.isWeeklyTrial;
          this.ui.dungeonRiftDepth = this.dng.riftDepth;
          this.ui.renderHud();
          this.syncTouch();
        },
      });
      this.dungeonScene = d;
      return d;
    });
  }

  // ==================== NEUE SPIELUMGEBUNG (?hdlab) ====================
  private startHdLab(): void {
    this.ui.hideTitle();
    this.state.saveLocked = true;
    this.input.setEnabled(false);
    void import('./dev/restartPlayLab').then(({ startRestartPlayLab }) => startRestartPlayLab());
  }

  // ==================== ARCHIV: BISHERIGE HD-VERGLEICHSANSICHT ===============
  /** Unverändertes Altmaterial; nicht mehr Standardansicht unter ?hdlab. */
  private startArchivedHdCompare(): void {
    this.ui.hideTitle();
    this.state.saveLocked = true;
    this.input.setEnabled(false);
    void import('./dev/hdLab').then(({ startHdLab }) => startHdLab({
      replayCutscene: (id) => this.replayCutscene(id),
      playUpgradeCutscene: (config) => this.playUpgradeCutscene(config),
      playApproach: (sector) => this.launchSectorWithCutscene(sector, false),
      playReturn: (mode, sector) => {
        this.lastReturnedSector = sector;
        const summary: RunSummary = {
          victory: mode === 'extract',
          reason: mode === 'rescue' ? 'defeat' : 'warp',
          sector,
          floorReached: 3,
          roomsCleared: 8,
          enemiesDefeated: 12,
          itemsSaved: 4,
          itemsLost: mode === 'rescue' ? 2 : 0,
          warpedToChest: [],
          shatteredItems: [],
        };
        this.pendingReturnSummary = summary;
        this.startSpaceReturnCutscene(summary);
      },
      playShift: (mode) => {
        const play = (): void => this.playShiftCutscene(
          mode === 'open'
            ? { mode }
            : { mode, itemsSold: 7, credits: 1240, nextLabel: 'MORGEN BRICHT AN · TAG 4' },
        );
        if (this.activeScene === 'shop') play();
        else {
          this.transitionDir = 0;
          this.transitionAlpha = 0;
          this.transitionTo('shop', this.activeScene, play);
        }
      },
      playBackroomWakeup: () => {
        this.activeScene = 'backroom';
        this.ui.currentScene = 'backroom';
        this.backroomScene.onEnter('rescue');
        this.ui.renderHud();
        this.syncTouch();
      },
      previewProcedural: (id) => {
        const previousScene = this.activeScene;
        const previousTitle = this.ui.titleVisible;
        const returnToLabScene = (): void => {
          this.activeScene = previousScene;
          this.ui.currentScene = previousScene;
          if (previousTitle) this.ui.showTitle();
          else this.ui.hideTitle();
          this.ui.renderHud();
          this.syncTouch();
        };
        if (id === 'procedural-title-parallax') {
          this.ui.showTitle();
          return returnToLabScene;
        }
        if (
          id === 'procedural-station-traffic' ||
          id === 'procedural-hub-evolution' ||
          id === 'procedural-ui'
        ) {
          this.ui.hideTitle();
          this.activeScene = 'hub';
          this.ui.currentScene = 'hub';
          this.hubScene.onEnter('shop');
          this.ui.renderHud();
          this.syncTouch();
          return returnToLabScene;
        }
        if (id === 'procedural-shop-effects') {
          this.ui.hideTitle();
          this.activeScene = 'shop';
          this.ui.currentScene = 'shop';
          this.shopScene.onEnter('default');
          this.ui.renderHud();
          this.syncTouch();
          return returnToLabScene;
        }
        return undefined;
      },
      isCutsceneActive: () => this.hasActiveCutscene(),
    }));
  }

  // ==================== BEHELF: BOSS-LABOR (?bosslab) ====================
  private startBossLab(): void {
    this.ui.hideTitle();
    this.ui.currentScene = 'dungeon';
    this.ui.shopIsOpen = false;
    void Promise.all([this.dungeonReady, import('./dev/bossLab')]).then(([d, { BossLab }]) => {
      this.activeScene = 'dungeon';
      this.bossLab = new BossLab(d, this.state, {
        onSceneChange: () => {
          this.ui.dungeonSector = d.currentSector;
          this.ui.dungeonFloor = d.currentFloor;
          this.ui.dungeonEndlessRift = false;
          this.ui.dungeonWeeklyTrial = false;
          this.ui.renderHud();
          this.syncTouch();
          this.syncMusic();
        },
      });
      this.bossLab.enter();
    });
  }

  /** Cutscene-Labor: springt direkt in eine Sonderraum-Szene (Käfig-Kammer / Befreiung / Heilquelle). Speichern ist gesperrt. */
  private previewDungeonScene(dng: DungeonScene, kind: string): void {
    const [what, arg] = kind.split('_');
    const crew = (what === 'rescue' || what === 'cell' ? arg : null) as 'mina' | 'pip' | 'ping' | 'midnight' | null;
    const sector = (crew ? CREW_DEFS[crew].sector : Number(arg) || 1) as SectorId;
    if (crew) this.state.rescuedCrew = this.state.rescuedCrew.filter((c) => c !== crew);
    const wanted = crew ? 'cell' : 'spring';
    dng.startRun(sector);
    dng.startFloor(crew ? 2 : 1, false, sector);
    const room = [...dng.floor.rooms.values()].find((r) => r.special === wanted);
    if (!room) return;
    dng.enterRoom(room.key, null);
    this.activeScene = 'dungeon';
    this.ui.currentScene = 'dungeon';
    this.ui.dungeonSector = sector;
    this.ui.dungeonFloor = crew ? 2 : 1;
    if (crew && room.captive) {
      dng.playerX = room.captive.x;
      dng.playerY = room.captive.y + 28;
      if (what === 'rescue') dng.rescueCine = { crew, t: 0, beat: 0, beatT: 0 };
    } else if (room.spring) {
      this.state.hp = Math.max(1, Math.round(this.state.getStats().maxHp * 0.3));
      dng.playerX = room.spring.x;
      dng.playerY = room.spring.y;
    }
    this.ui.renderHud();
    this.syncTouch();
    this.syncMusic();
  }

  // ==================== BEHELF: CUTSCENE-STUDIO (?cutscenelab) ====================
  private startCutsceneLab(): void {
    this.ui.hideTitle();
    this.state.saveLocked = true;
    this.activeScene = 'hub';
    this.ui.currentScene = 'hub';
    this.ui.shopIsOpen = false;
    this.state.sector1Cleared = true;
    this.state.markSceneSeen('kael_c1');
    this.state.refreshStoryChapter(false);
    this.hubScene.onEnter('shop');
    this.syncMusic();
    this.ui.renderHud();
    this.syncTouch();

    void import('./dev/cutsceneLab').then(({ CutsceneLab }) => {
      new CutsceneLab({
        state: this.state,
        replayCutscene: (id) => this.replayCutscene(id),
        playUpgradeCutscene: (cfg) => this.playUpgradeCutscene(cfg),
        playApproach: (sector) => this.launchSectorWithCutscene(sector, false),
        playReturn: (mode, sector) => {
          this.lastReturnedSector = sector;
          const summary: RunSummary = {
            victory: mode === 'extract',
            reason: mode === 'rescue' ? 'defeat' : 'warp',
            sector,
            floorReached: 3,
            roomsCleared: 8,
            enemiesDefeated: 12,
            itemsSaved: 4,
            itemsLost: mode === 'rescue' ? 2 : 0,
            warpedToChest: [],
            shatteredItems: [],
          };
          this.pendingReturnSummary = summary;
          this.startSpaceReturnCutscene(summary);
        },
        playShift: (mode) => {
          const go = (): void =>
            this.playShiftCutscene(
              mode === 'open'
                ? { mode }
                : { mode, itemsSold: 7, credits: 1240, nextLabel: 'MORGEN BRICHT AN · TAG 4' },
            );
          if (this.activeScene === 'shop') go();
          else {
            this.transitionDir = 0;
            this.transitionAlpha = 0;
            this.transitionTo('shop', this.activeScene, go);
          }
        },
        playDungeonPreview: (kind) => {
          void this.dungeonReady.then((dng) => this.previewDungeonScene(dng, kind));
        },
        leaveDungeonPreview: () => {
          if (this.activeScene === 'dungeon') this.transitionTo('hub', 'dungeon');
        },
        playBackroomWakeup: () => {
          this.activeScene = 'backroom';
          this.ui.currentScene = 'backroom';
          this.backroomScene.onEnter('rescue');
          this.ui.renderHud();
          this.syncTouch();
        },
        showPromenade: (chapter, minaVisible) => {
          this.state.sector1Cleared = chapter >= 1;
          this.state.sector2Cleared = chapter >= 2;
          this.state.sector3Cleared = chapter >= 3;
          this.state.sector4Cleared = chapter >= 4;
          this.state.omegaCleared = chapter >= 5;
          this.state.ngPlusLevel = chapter >= 6 ? 1 : 0;
          this.state.story.chapter = chapter;
          this.state.story.seenScenes = minaVisible ? ['kael_c1'] : [];
          this.state.seenCutscenes = minaVisible
            ? ['intro_arrival', 'celebration_s1', 'story_mina_arrives']
            : ['intro_arrival', 'celebration_s1'];
          if (!minaVisible && chapter >= 2) {
            // Für reine Vorschau: Mina-Toggle explizit respektieren wenn chapter < 2
            this.state.story.chapter = 1;
          }
          this.activeScene = 'hub';
          this.ui.currentScene = 'hub';
          this.hubScene.onEnter('shop');
          this.ui.renderHud();
          this.syncTouch();
        },
        isCutsceneActive: () => this.hasActiveCutscene(),
      });
    });
  }

  // ==================== MEILENSTEIN 10-A: STORY ====================
  /** Offenes Angebot statt Zwang: „Später“ öffnet sofort die gewohnte Station. */
  private withNpcScene(npc: StoryNpcId, open: () => void): void {
    const scene = this.state.getPendingScene(npc);
    if (!scene) {
      this.withCrewHint(npc, open);
      return;
    }
    this.ui.openStoryScene(scene, {
      laterLabel: `Später ▸ ${NPC_META[npc].station}`,
      onLater: () => {
        this.state.markSceneSkipped(scene.id);
        this.withCrewHint(npc, open);
      },
      onFinish: (res) => {
        this.announceStoryResult(res);
        this.withCrewHint(npc, open);
      },
      // ESC / ✕ / Hintergrund: wie „Später“, aber ohne die Station zu öffnen
      onClose: () => this.state.markSceneSkipped(scene.id),
    });
  }

  /** P7: Der Shop-Besitzer verrät, wo sein vermisster Begleiter gefangen ist (einmal je Tag & Besuch, bis befreit). Lyra erklärt zuvor einmalig die Heilquellen (Tutorial). */
  private withCrewHint(npc: StoryNpcId, open: () => void): void {
    if (npc === 'lyra' && !this.state.hasSeenCutscene('tut_spring_hint')) {
      this.state.markCutsceneSeen('tut_spring_hint');
      this.ui.openStoryScene(
        {
          id: 'tutorial_spring',
          npc: 'lyra',
          chapter: 0,
          title: SPRING_TUTORIAL.lyraTitle,
          start: 'n1',
          nodes: { n1: { speaker: 'lyra', text: SPRING_TUTORIAL.lyra, next: 'end' } },
        },
        {
          replay: true,
          banner: '💧 Tutorial: Heilquellen vor Bossen',
          closeLabel: 'Verstanden ▸ Weiter',
          onClose: () => this.showCrewHint(npc, open),
          onFinish: () => this.showCrewHint(npc, open),
        },
      );
      return;
    }
    this.showCrewHint(npc, open);
  }

  private showCrewHint(npc: StoryNpcId, open: () => void): void {
    const crew = this.state.getMissingCrewFor(npc);
    if (!crew || this.crewHintShownDay[crew] === this.state.day) {
      open();
      return;
    }
    this.crewHintShownDay[crew] = this.state.day;
    const def = CREW_DEFS[crew];
    this.ui.openStoryScene(crewHintScene(crew, this.state.isCrewSectorReachable(crew)), {
      replay: true,
      banner: `📡 Vermisst: ${def.name} · ${def.sectorName}, Ebene II`,
      closeLabel: `Verstanden ▸ ${NPC_META[npc].station}`,
      onClose: open,
      onFinish: open,
    });
  }

  private announceStoryResult(res: StoryResult): void {
    for (const npc of res.newPerks) {
      const perk = TRUST_PERKS[npc];
      this.ui.toast(`🤝 ${NPC_META[npc].name} vertraut dir: ${perk.name} freigeschaltet — ${perk.description}`, 'good');
    }
    this.ui.renderHud();
  }

  /** Omega-Fest: einmalig, auf der ersten Box überspringbar, in der Chronik wiederholbar. */
  private startFestival(): void {
    if (this.ui.modalOpen || this.ui.titleVisible || this.activeScene !== 'hub') return;
    if (this.state.story.flags.includes('festival_seen')) return;
    const scene = STORY_SCENES.find((x) => x.id === 'event_festival');
    if (!scene) return;
    const done = (): void => {
      this.state.setStoryFlag('festival_seen');
      this.state.markSceneSeen(scene.id);
    };
    this.ui.openStoryScene(scene, {
      laterLabel: 'Überspringen',
      onLater: done,
      onFinish: (res) => {
        done();
        this.announceStoryResult(res);
      },
      onClose: done,
    });
  }

  /** Letzter Stand der Boss-Phase-2 (für den einmaligen Sting pro Wechsel). */
  private lastBossPhase2 = false;

  private syncMusic(): void {
    let desired: MusicTrack;
    if (this.activeScene === 'dungeon') {
      desired = this.dng.isInBossFight()
        ? 'boss'
        : this.dng.currentSector >= 4
          ? 'dungeon_s4'
          : this.dng.currentSector === 3
            ? 'dungeon_s3'
            : this.dng.currentSector === 2
              ? 'dungeon_s2'
              : 'dungeon';
    } else if (
      this.activeScene === 'hub' ||
      this.activeScene === 'hangar' ||
      this.activeScene === 'market_terrace'
    ) {
      desired = 'hub';
    } else if (this.activeScene === 'backroom') {
      desired = 'shop_night';
    } else {
      desired = this.state.timeOfDay === 'night' ? 'shop_night' : 'shop_day';
    }
    sound.setMusicTrack(desired);

    // Milestone 10-A: Boss-Phase-2 → Musik-Intensität + einmaliger Sting pro Wechsel
    const phase2 = this.activeScene === 'dungeon' && this.dng.isBossPhase2Active();
    if (phase2 && !this.lastBossPhase2) sound.playPhaseShiftSting();
    this.lastBossPhase2 = phase2;
    sound.setMusicIntensity(phase2 ? 1 : 0);
  }

  /** Koje: nur nachts nutzbar → „Schicht überspringen“ (Nacht → nächster Tag). */
  private handleAdvanceTime(): void {
    if (this.transitionDir !== 0) return;
    if (this.state.timeOfDay !== 'night') return;
    sound.playDayTransition();
    this.transitionDir = 1;
    this.pendingTransition = () => {
      const res = this.state.startDay();
      this.syncMusic();
      this.ui.renderHud();
      this.syncTouch();
      this.announceTimeChange(res, 'skip');
    };
  }

  /** Toasts nach einem Zeitwechsel (Schicht übersprungen / Nacht-Run beendet / Tag-Run beendet). */
  private announceTimeChange(
    res: ReturnType<GameState['startDay']>,
    reason: 'skip' | 'night_run' | 'day_run',
  ): void {
    if (res.newDay) {
      const ev = MARKET_EVENT_META[res.marketEvent];
      const evNote = res.marketEvent !== 'normal' ? ` · ★ Event: ${ev.name}!` : '';
      this.ui.toast(
        reason === 'night_run'
          ? `☀ Der Morgen graut — die Ladenschicht ist ausgefallen. Tag ${res.day} beginnt mit frischen Aufträgen & Nyx-Ware!${evNote}`
          : `☀ Guten Morgen! Tag ${res.day} beginnt — frische Aufträge & Nyx-Ware!${evNote}`,
        'good',
      );
    } else {
      this.ui.toast(
        `🌙 Die Nacht bricht an (Tag ${res.day}) — Zeit, den Laden zu öffnen! Ein Nacht-Run gäbe +35 % seltene Beute, kostet aber die Ladenschicht.`,
        'info',
      );
    }
    if (res.maturedBankCount > 0) {
      this.ui.toast(
        `🏦 ${res.maturedBankCount} Handelsroute(n) abgeschlossen! Auszahlung auf der Marktplatz-Terrasse abholen!`,
        'good',
      );
    }
  }

  private handleSwapWeapon(): void {
    if (this.activeScene === 'dungeon') {
      this.dng.swapWeapon();
      this.syncTouch();
      return;
    }
    if (this.state.swapEquippedWeapons()) {
      sound.playWeaponSwap();
      this.ui.renderHud();
      this.syncTouch();
    } else {
      this.ui.toast('Schmiede eine 2. Waffe bei Kael auf Port Solaris zum Wechseln!', 'info');
    }
  }

  /** Cloud-Abgleich für den aktiven Slot; danach werden lokal leere Slots still aus der Cloud aufgefüllt. */
  private reconcileCloud(user: { displayName: string }): void {
    void firebaseService.downloadAllCloudSlots().then((all) => {
      let filled = false;
      for (const n of SAVE_SLOTS) {
        const j = all[n];
        if (j && n !== this.state.activeSlot && !GameState.slotHasSave(n)) {
          GameState.writeSlotRaw(n, j);
          filled = true;
        }
      }
      if (filled) this.ui.refreshTitle();
    });
    const slot = this.state.activeSlot;
    void firebaseService.downloadCloudSave(slot).then((res) => {
      if (slot !== this.state.activeSlot) return; // Slot wurde inzwischen gewechselt
      if (res.ok && res.saveJson && (!this.state.hasSave() || firebaseService.isCloudSaveAhead(this.state, res.saveJson))) {
        const imp = this.state.importSaveJson(res.saveJson);
        if (imp.ok) {
          this.ui.renderHud();
          this.ui.refreshTitle();
          this.ui.toast(`☁ Cloud-Spielstand von ${user.displayName} geladen (Tag ${this.state.day})!`, 'good');
          this.ui.refreshGuildBoardIfOpen();
        }
      } else if (this.state.hasSave()) {
        void firebaseService.syncAllToCloud(this.state).then((syncRes) => {
          if (syncRes.ok) {
            this.ui.toast('☁ Spielstand automatisch mit der Cloud synchronisiert!', 'good');
          }
          this.ui.refreshTitle();
          this.ui.refreshGuildBoardIfOpen();
        });
      } else {
        this.ui.refreshTitle();
      }
    });
  }

  private setHudVisible(visible: boolean): void {
    const v = visible ? '' : 'hidden';
    const hud = document.getElementById('hud-layer');
    if (hud) hud.style.visibility = v;
    const toast = document.getElementById('toast-layer');
    if (toast) toast.style.visibility = v;
  }

  private launchSectorWithCutscene(sector: SectorId, endlessRift: boolean): void {
    if (this.transitionDir !== 0 || this.approachCutscene) return;
    this.pendingDungeonSector = sector;
    this.pendingEndlessRift = endlessRift;
    this.pendingWeeklyTrial = null;
    this.approachCutscene = new SectorApproachCutscene({
      sector,
      endlessRift,
      isNightRun: this.state.timeOfDay === 'night',
    });
    this.setHudVisible(false);
    this.syncTouch();
  }

  private finishApproachCutscene(skipped: boolean): void {
    this.approachCutscene = null;
    if (skipped) {
      this.setHudVisible(true);
      this.transitionDir = 0;
      this.transitionAlpha = 0;
      this.transitionTo('dungeon', 'hangar', () => {
        if (this.dungeonScene?.currentRoom) {
          this.dungeonScene.hidePlayerForCutscene = false;
          this.dungeonScene.landedPod = {
            x: this.dungeonScene.playerX,
            y: this.dungeonScene.playerY - 16,
            roomKey: this.dungeonScene.currentRoom.key,
          };
        }
      });
      return;
    }
    // Cutscene hat bereits auf Dunkel ausgeblendet → nahtlos in den Dungeon-Startraum + Drop-Pod-Landung!
    const enterDungeon = () => {
      this.activeScene = 'dungeon';
      this.ui.currentScene = 'dungeon';
      this.ui.shopIsOpen = false;
      if (this.pendingEndlessRift) {
        this.dng.startEndlessRift();
      } else {
        this.dng.startRun(this.pendingDungeonSector);
      }
      this.dng.roomFade = 0; // Raum sofort sichtbar unter der Drop-Pod-Landung!
      this.dng.landedPod = null;
      this.dng.hidePlayerForCutscene = true;
      this.ui.dungeonSector = this.dng.currentSector;
      this.ui.dungeonFloor = this.dng.currentFloor;
      this.ui.dungeonEndlessRift = this.dng.isEndlessRift;
      this.ui.dungeonWeeklyTrial = this.dng.isWeeklyTrial;
      this.ui.dungeonRiftDepth = this.dng.riftDepth;
      this.mapCutscene = new DungeonMapCutscene({
        mode: 'land',
        worldX: this.dng.playerX,
        worldY: this.dng.playerY,
        camX: this.dng.camera.x,
        camY: this.dng.camera.y,
        onImpactShake: (amt) => this.dng.triggerShake(amt, 0.22),
      });
      this.syncMusic();
      this.ui.renderHud();
      this.syncTouch();
      this.transitionAlpha = 1;
      this.transitionDir = -1;
    };
    if (!this.dungeonScene) {
      void this.dungeonReady.then(enterDungeon);
    } else {
      enterDungeon();
    }
  }

  private hasActiveCutscene(): boolean {
    return (
      this.approachCutscene !== null ||
      this.mapCutscene !== null ||
      this.returnCutscene !== null ||
      this.storyPanelCutscene !== null ||
      this.hubCutscene !== null ||
      this.upgradeCutscene !== null ||
      this.shiftCutscene !== null ||
      this.rescueCutscene !== null ||
      this.continueCutscene !== null
    );
  }

  public playPanelCutscene(id: PanelCutsceneId, onDone?: () => void): void {
    this.storyPanelCutscene?.dispose();
    this.storyPanelCutscene = new StoryPanelCutscene(id, this.state.captainName);
    this.storyPanelOnDone = () => {
      this.state.markCutsceneSeen(id);
      this.state.save();
      onDone?.();
    };
    this.setHudVisible(false);
    this.syncTouch();
  }

  public playHubCutscene(id: HubCutsceneId, onDone?: () => void): void {
    this.hubCutscene?.dispose();
    this.hubCutscene = new HubCutsceneOverlay(id, this.state.captainName, {
      mina: this.state.isMinaPresent() && id !== 'story_mina_arrives',
      pip: this.state.isPipPresent() && id !== 'story_pip_arrives',
      ping: this.state.isPingPresent() && id !== 'story_ping_arrives',
      midnight: this.state.isMidnightPresent() && id !== 'story_midnight_arrives',
    });
    this.hubCutsceneOnDone = () => {
      this.state.markCutsceneSeen(id);
      this.state.save();
      onDone?.();
    };
    this.setHudVisible(false);
    this.syncTouch();
  }

  /** Begleiter-Rettung (Dialog → Rettungsdrohne/Schiff holt ab → Flug nach Port Solaris), danach `onDone` (meist die Einzugs-Szene). */
  public playRescueCutscene(companion: RescueCompanionId, onDone?: () => void, opts?: RescueOptions): void {
    this.rescueCutscene?.dispose();
    this.rescueCutscene = new CompanionRescueCutscene(companion, this.state.captainName, opts);
    this.rescueOnDone = () => {
      this.state.markCutsceneSeen(rescueIdFor(companion));
      this.state.save();
      onDone?.();
    };
    this.setHudVisible(false);
    this.syncTouch();
  }

  /** Einzug eines Begleiters im Hub. Die Befreiung & Abholung passiert im Dungeon (Käfig-Raum → `onCrewRescued`);
   *  die eigenständige Sektor-Szene (`rescue_<id>`) bleibt nur als Replay in Chronik/Labor. */
  private playArrivalWithRescue(arrivalId: HubCutsceneId, _companion: RescueCompanionId): void {
    this.playHubCutscene(arrivalId);
  }

  /** Rolltor-Cutscene beim Öffnen/Schließen von Astro-Barter (Zustand ist beim Aufruf bereits umgestellt). */
  public playShiftCutscene(cfg: ShopShiftConfig, onDone?: () => void): void {
    // Läuft schon eine größere Cutscene (z. B. Weiterspielen-Anflug)? Dann kein Rolltor, nur direkt weiter.
    if (this.hasActiveCutscene() && !this.shiftCutscene) {
      onDone?.();
      return;
    }
    const prevDone = this.shiftCutsceneOnDone;
    this.shiftCutscene?.dispose();
    this.shiftCutscene = new ShopShiftCutscene(cfg);
    this.shiftCutsceneOnDone = onDone ?? null;
    // Wurde eine laufende Cutscene ersetzt (z. B. Öffnen → sofort Schließen), muss ihr Abschluss trotzdem laufen
    prevDone?.();
    this.syncTouch();
  }

  public playUpgradeCutscene(config: UpgradeCutsceneConfig, onDone?: () => void): void {
    this.upgradeCutscene?.dispose();
    if (config.building && this.activeScene === 'hub') {
      // Umbau live im Hub: alte Stufe zeigen, im Enthüllungs-Moment auf die neue wechseln
      const b = config.building;
      this.hubScene.activePrompt = null;
      this.hubScene.tierOverride = { [b]: config.fromTier ?? 0 };
      const prevReveal = config.onReveal;
      const prevEnd = config.onEnd;
      config.onReveal = () => {
        this.hubScene.tierOverride = {};
        prevReveal?.();
      };
      config.onEnd = () => {
        this.hubScene.tierOverride = {};
        prevEnd?.();
      };
    } else if (config.building) {
      config = { ...config, building: undefined };
    }
    this.upgradeCutscene = new UpgradeCutsceneOverlay(config);
    this.upgradeCutsceneOnDone = onDone ?? null;
    if (config.major) this.setHudVisible(false);
    this.syncTouch();
  }

  public replayCutscene(id: ReplayableCutsceneId): void {
    if (id === 'intro_arrival' || id === 'story_gate5' || id === 'story_omega_finale') {
      this.playPanelCutscene(id);
      return;
    }
    if (id === 'rescue_mina' || id === 'rescue_pip' || id === 'rescue_ping' || id === 'rescue_midnight') {
      const c: RescueCompanionId = id === 'rescue_mina' ? 'mina' : id === 'rescue_pip' ? 'pip' : id === 'rescue_ping' ? 'ping' : 'midnight';
      const startRescue = (): void => this.playRescueCutscene(c);
      if (this.activeScene === 'hub') startRescue();
      else {
        this.transitionDir = 0;
        this.transitionAlpha = 0;
        this.transitionTo('hub', this.activeScene, startRescue);
      }
      return;
    }
    const startHub = (): void => {
      this.playHubCutscene(id);
    };
    if (this.activeScene === 'hub') {
      startHub();
    } else {
      this.transitionDir = 0;
      this.transitionAlpha = 0;
      this.transitionTo('hub', this.activeScene, startHub);
    }
  }

  private checkPendingHubCutscenes(): void {
    if (this.ui.titleVisible || this.ui.modalOpen || this.hasActiveCutscene() || this.activeScene !== 'hub') {
      return;
    }
    if (this.state.sector1Cleared && !this.state.hasSeenCutscene('celebration_s1')) {
      this.playHubCutscene('celebration_s1');
      return;
    }
    if (this.state.sector2Cleared && !this.state.hasSeenCutscene('celebration_s2')) {
      this.playHubCutscene('celebration_s2');
      return;
    }
    if (this.state.sector3Cleared && !this.state.hasSeenCutscene('celebration_s3')) {
      this.playHubCutscene('celebration_s3');
      return;
    }
    if (this.state.sector4Cleared && !this.state.hasSeenCutscene('celebration_s4')) {
      this.playHubCutscene('celebration_s4', () => {
        if (!this.state.hasSeenCutscene('story_gate5')) {
          this.playPanelCutscene('story_gate5');
        }
      });
      return;
    }
    if (this.state.omegaCleared && !this.state.hasSeenCutscene('celebration_omega')) {
      this.playHubCutscene('celebration_omega', () => {
        if (!this.state.hasSeenCutscene('story_omega_finale')) {
          this.playPanelCutscene('story_omega_finale');
        }
      });
      return;
    }
    if (this.state.isMinaPresent() && !this.state.hasSeenCutscene('story_mina_arrives')) {
      this.playArrivalWithRescue('story_mina_arrives', 'mina');
      return;
    }
    // Alt: Pip wurde früher nur per Toast vorgestellt → nicht erneut als Cutscene zeigen
    if (this.state.hasSeenCutscene('pip_arrives')) this.state.markCutsceneSeen('story_pip_arrives');
    const arrivals: Array<[boolean, 'story_pip_arrives' | 'story_ping_arrives' | 'story_midnight_arrives', RescueCompanionId]> = [
      [this.state.isPipPresent(), 'story_pip_arrives', 'pip'],
      [this.state.isPingPresent(), 'story_ping_arrives', 'ping'],
      [this.state.isMidnightPresent(), 'story_midnight_arrives', 'midnight'],
    ];
    for (const [present, id, who] of arrivals) {
      if (present && !this.state.hasSeenCutscene(id)) {
        this.playArrivalWithRescue(id, who);
        return;
      }
    }
  }

  private syncTouch(): void {
    if (!this.touch || !this.ui) return;
    this.touch.setState(
      this.activeScene,
      this.activeScene === 'shop' && this.shopScene?.shopOpen,
      this.ui.modalOpen || this.ui.titleVisible || this.hasActiveCutscene(),
      this.state.equippedWeapon,
      this.state.secondaryWeapon !== null,
    );
  }

  private transitionTo(
    scene: SceneId,
    from: SceneId,
    afterSwitch?: () => void,
  ): void {
    if (this.transitionDir !== 0) return;
    // Perf Teil 3: Dungeon-Code evtl. noch nicht geladen (Normalfall: längst da) → erst abwarten, dann Übergang starten
    if (scene === 'dungeon' && !this.dungeonScene) {
      void this.dungeonReady.then(() => this.transitionTo(scene, from, afterSwitch));
      return;
    }
    this.transitionDir = 1;
    this.pendingTransition = () => {
      this.activeScene = scene;
      this.ui.currentScene = scene;
      if (scene === 'dungeon') {
        this.ui.shopIsOpen = false;
        if (this.pendingWeeklyTrial) {
          this.dng.startWeeklyTrial(this.pendingWeeklyTrial);
          this.pendingWeeklyTrial = null;
        } else if (this.pendingEndlessRift) {
          this.dng.startEndlessRift();
        } else {
          this.dng.startRun(this.pendingDungeonSector);
        }
        this.ui.dungeonSector = this.dng.currentSector;
        this.ui.dungeonFloor = this.dng.currentFloor;
        this.ui.dungeonEndlessRift = this.dng.isEndlessRift;
        this.ui.dungeonWeeklyTrial = this.dng.isWeeklyTrial;
        this.ui.dungeonRiftDepth = this.dng.riftDepth;
      } else if (scene === 'hangar') {
        this.ui.shopIsOpen = false;
        this.hangarScene.onEnter(from === 'dungeon' ? 'dungeon' : 'hub', this.lastReturnedSector);
      } else if (scene === 'market_terrace') {
        this.ui.shopIsOpen = false;
        this.marketTerraceScene.onEnter();
      } else if (scene === 'hub') {
        this.ui.shopIsOpen = false;
        this.hubScene.onEnter(
          from === 'hangar' || from === 'dungeon'
            ? 'dungeon'
            : from === 'market_terrace'
              ? 'market_terrace'
              : 'shop',
        );
        if (!afterSwitch) {
          this.checkPendingHubCutscenes();
        }
      } else if (scene === 'backroom') {
        this.ui.shopIsOpen = false;
        this.backroomScene.onEnter();
      } else {
        this.shopScene.onEnter(from === 'hub' ? 'hub' : from === 'backroom' ? 'backroom' : 'default');
        this.ui.shopIsOpen = false;
      }
      this.syncMusic();
      this.ui.renderHud();
      this.syncTouch();
      if (afterSwitch) afterSwitch();
    };
  }

  private handleReturnFromDungeon(summary: RunSummary): void {
    if (this.bossLab) {
      this.bossLab.onReturnAttempt(); // Boss-Labor: nie wirklich zurückkehren
      return;
    }
    const newChapter = this.state.refreshStoryChapter();
    if (newChapter !== null) {
      this.ui.toast(`📜 ${this.state.getStoryChapterTitle()} — auf Port Solaris gibt es Neuigkeiten!`, 'info');
    }
    if (summary.isWeeklyTrial) {
      // Prüfung startet am 5. Tor → Rückkehr ebenfalls dort; Ergebnis sofort, Upload im Hintergrund
      this.lastReturnedSector = 5;
      this.ui.dungeonWeeklyTrial = false;
      this.transitionTo('hangar', 'dungeon', () => {
        const setStatus = this.ui.openWeeklyTrialResultModal(summary);
        void galacticNetwork.submitWeeklyTrial(this.state).then((res) => {
          if (res.ok) {
            this.state.save();
            setStatus('☁ Ergebnis an die Kapitäns-Tafel gemeldet!', 'good');
          } else if (res.reason === 'not_logged_in' || res.reason === 'offline') {
            setStatus('Lokal gespeichert — melde dich an der Kapitäns-Tafel an, um an der Wochen-Rangliste teilzunehmen.', 'warn');
          } else {
            setStatus('Wochen-Rangliste gerade nicht erreichbar — Ergebnis lokal gespeichert, Upload folgt automatisch.', 'warn');
          }
        });
      });
      return;
    }
    // M10-C Tag/Nacht-Schleife: Tag-Run → danach Nacht · Nacht-Run → danach Tag (Ladenschicht fällt aus)
    const wasNightRun = this.state.timeOfDay === 'night';
    const timeRes = wasNightRun ? this.state.startDay() : this.state.startNight();
    this.announceTimeChange(timeRes, wasNightRun ? 'night_run' : 'day_run');
    this.lastReturnedSector = summary.sector ?? 1;
    this.pendingReturnSummary = summary;
    this.setHudVisible(false);
    // Wenn der Spieler gerade auf der echten Dungeon-Map steht → erst In-Map-Abholung / Drohnen-Rettung zeigen!
    if (this.activeScene === 'dungeon' && this.dungeonScene) {
      this.dungeonScene.roomFade = 0;
      this.dungeonScene.hidePlayerForCutscene = true;
      this.mapCutscene = new DungeonMapCutscene({
        mode: summary.reason === 'defeat' ? 'rescue' : 'extract',
        worldX: this.dungeonScene.playerX,
        worldY: this.dungeonScene.playerY,
        camX: this.dungeonScene.camera.x,
        camY: this.dungeonScene.camera.y,
      });
      this.syncTouch();
      return;
    }
    this.startSpaceReturnCutscene(summary);
  }

  private startSpaceReturnCutscene(summary: RunSummary): void {
    this.returnCutscene = new SectorReturnCutscene({
      mode: summary.reason === 'defeat' ? 'rescue' : 'extract',
      sector: this.lastReturnedSector,
      itemsSaved: summary.itemsSaved,
      itemsLost: summary.itemsLost,
      storyChapter: this.state.story.chapter,
    });
    this.setHudVisible(false);
    this.syncTouch();
  }

  private finishMapCutscene(): void {
    const mc = this.mapCutscene;
    if (!mc) return;
    this.mapCutscene = null;
    if (this.dungeonScene) {
      this.dungeonScene.hidePlayerForCutscene = false;
    }
    if (mc.config.mode === 'land') {
      if (this.dungeonScene?.currentRoom) {
        this.dungeonScene.landedPod = {
          x: this.dungeonScene.playerX,
          y: this.dungeonScene.playerY - 16,
          roomKey: this.dungeonScene.currentRoom.key,
        };
      }
      this.setHudVisible(true);
      this.syncTouch();
      return;
    }
    // In-Map-Extraktion oder Drohnen-Bergung fertig → weiter mit Weltraum-Rückflug nach Port Solaris!
    const summary = this.pendingReturnSummary;
    if (summary && !mc.skipped) {
      this.startSpaceReturnCutscene(summary);
    } else {
      this.finishReturnCutscene(true);
    }
  }

  private finishReturnCutscene(skipped: boolean): void {
    const summary = this.pendingReturnSummary;
    this.returnCutscene = null;
    this.pendingReturnSummary = null;
    if (this.dungeonScene) this.dungeonScene.hidePlayerForCutscene = false;
    this.setHudVisible(true);

    const isDefeat = summary?.reason === 'defeat';
    if (skipped) {
      this.transitionDir = 0;
      this.transitionAlpha = 0;
      this.transitionTo(isDefeat ? 'backroom' : 'hangar', 'dungeon', () => {
        if (summary) this.ui.openRunSummaryModal(summary);
      });
      return;
    }

    if (isDefeat) {
      // K.O. / 0 HP → Aufwachen in der Koje im Kapitäns-Quartier!
      this.activeScene = 'backroom';
      this.ui.currentScene = 'backroom';
      this.ui.shopIsOpen = false;
      this.backroomScene.onEnter('rescue', () => {
        if (summary) this.ui.openRunSummaryModal(summary);
      });
      this.syncMusic();
      this.ui.renderHud();
      this.syncTouch();
      this.transitionAlpha = 1;
      this.transitionDir = -1;
      return;
    }

    // Erfolgreiche Extraktion → Landung & Aussteigen über die Rampe am Abflugport!
    this.activeScene = 'hangar';
    this.ui.currentScene = 'hangar';
    this.ui.shopIsOpen = false;
    this.hangarScene.onEnter('dungeon', this.lastReturnedSector);
    const sec = this.lastReturnedSector;
    if (sec === 1 || sec === 2 || sec === 3 || sec === 4) {
      this.hangarScene.startDisembark(sec, () => {
        if (summary) this.ui.openRunSummaryModal(summary);
      });
    } else if (summary) {
      this.ui.openRunSummaryModal(summary);
    }
    this.syncMusic();
    this.ui.renderHud();
    this.syncTouch();
    this.transitionAlpha = 1;
    this.transitionDir = -1;
  }

  private handleGlobalShortcuts(): void {
    if (this.ui.titleVisible || this.hasActiveCutscene()) return;

    if (this.input.wasPressed('Escape', true)) {
      if (this.ui.modalOpen) {
        sound.playUiClick();
        this.ui.closeModal();
      }
      return;
    }

    if (this.input.wasPressed('KeyI', true) || this.input.wasPressed('Tab', true)) {
      sound.playUiClick();
      if (this.ui.modalOpen) {
        this.ui.closeModal();
      } else {
        this.ui.openInventoryModal(
          this.activeScene === 'shop' || this.activeScene === 'backroom',
          'bag',
        );
      }
      return;
    }

    if (this.input.wasPressed('KeyC', false) && this.activeScene !== 'dungeon') {
      this.handleSwapWeapon();
      return;
    }

    if (this.input.wasPressed('KeyM', false)) {
      const musicMuted = sound.toggleMusicMute();
      this.state.musicMuted = musicMuted;
      this.state.save();
      this.ui.renderHud();
    }
  }

  private loop(now: number): void {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    this.input.pollGamepad();
    this.handleGlobalShortcuts();

    if (this.transitionDir === 1) {
      this.transitionAlpha += dt * 3.8;
      if (this.transitionAlpha >= 1) {
        this.transitionAlpha = 1;
        this.transitionDir = -1;
        if (this.pendingTransition) {
          const fn = this.pendingTransition;
          this.pendingTransition = null;
          fn();
        }
      }
    } else if (this.transitionDir === -1) {
      this.transitionAlpha -= dt * 3.2;
      if (this.transitionAlpha <= 0) {
        this.transitionAlpha = 0;
        this.transitionDir = 0;
      }
    }

    if (this.ui.titleVisible) {
      this.titleBackdrop.update(dt, this.state);
    } else if (this.continueCutscene) {
      const done = this.continueCutscene.update(dt, this.input);
      if (done) {
        this.continueCutscene = null;
        this.setHudVisible(true);
        this.syncTouch();
      }
    } else if (this.approachCutscene) {
      const done = this.approachCutscene.update(dt, this.input);
      if (done) {
        const wasSkipped = this.approachCutscene.skipped;
        this.finishApproachCutscene(wasSkipped);
      }
    } else if (this.mapCutscene) {
      const done = this.mapCutscene.update(dt, this.input);
      if (this.dungeonScene && this.dungeonScene.shakeTimer > 0) {
        this.dungeonScene.shakeTimer = Math.max(0, this.dungeonScene.shakeTimer - dt);
      }
      if (done) {
        this.finishMapCutscene();
      }
    } else if (this.returnCutscene) {
      const done = this.returnCutscene.update(dt, this.input);
      if (done) {
        const wasSkipped = this.returnCutscene.skipped;
        this.finishReturnCutscene(wasSkipped);
      }
    } else if (this.storyPanelCutscene) {
      const done = this.storyPanelCutscene.update(dt, this.input);
      if (done) {
        const cb = this.storyPanelOnDone;
        this.storyPanelCutscene = null;
        this.storyPanelOnDone = null;
        this.setHudVisible(true);
        this.syncTouch();
        cb?.();
      }
    } else if (this.rescueCutscene) {
      const done = this.rescueCutscene.update(dt, this.input);
      if (done) {
        const cb = this.rescueOnDone;
        this.rescueCutscene = null;
        this.rescueOnDone = null;
        this.setHudVisible(true);
        this.syncTouch();
        cb?.();
      }
    } else if (this.hubCutscene) {
      const done = this.hubCutscene.update(dt, this.input);
      if (done) {
        const cb = this.hubCutsceneOnDone;
        this.hubCutscene = null;
        this.hubCutsceneOnDone = null;
        this.setHudVisible(true);
        this.syncTouch();
        cb?.();
      }
    } else if (this.shiftCutscene) {
      const done = this.shiftCutscene.update(dt, this.input);
      if (done) {
        const cb = this.shiftCutsceneOnDone;
        this.shiftCutscene = null;
        this.shiftCutsceneOnDone = null;
        this.syncTouch();
        cb?.();
      }
    } else if (this.upgradeCutscene) {
      if (this.activeScene === 'hub') this.hubScene.tickAmbient(dt);
      const done = this.upgradeCutscene.update(dt, this.input);
      if (done) {
        const cb = this.upgradeCutsceneOnDone;
        this.upgradeCutscene = null;
        this.upgradeCutsceneOnDone = null;
        this.setHudVisible(true);
        this.syncTouch();
        cb?.();
      }
    } else if (this.activeScene === 'shop') {
      if (!this.ui.modalOpen && !this.ui.titleVisible) this.shopScene.update(dt, this.input);
    } else if (this.activeScene === 'backroom') {
      if (!this.ui.modalOpen && !this.ui.titleVisible) this.backroomScene.update(dt, this.input);
    } else if (this.activeScene === 'hub') {
      if (!this.ui.modalOpen && !this.ui.titleVisible) this.hubScene.update(dt, this.input);
    } else if (this.activeScene === 'market_terrace') {
      if (!this.ui.modalOpen && !this.ui.titleVisible) this.marketTerraceScene.update(dt, this.input);
    } else if (this.activeScene === 'hangar') {
      if (!this.ui.modalOpen && !this.ui.titleVisible) this.hangarScene.update(dt, this.input);
    } else if (!this.ui.modalOpen && !this.ui.titleVisible) {
      this.dng.update(this.bossLab ? this.bossLab.scaleDt(dt) : dt, this.input);
      this.bossLab?.afterUpdate(dt);
    }

    // Keep retro-synth zone & boss music dynamically synced!
    this.syncMusic();

    // Do not change simulation coordinates or raise rendering costs in other scenes.
    const nextScale = this.activeScene === 'shop' && !this.ui.titleVisible
      ? this.shopScale : RENDER_SCALE;
    if (nextScale !== this.renderScale) {
      this.renderScale = nextScale;
      this.canvas.width = Math.round(VIRTUAL_WIDTH * nextScale);
      this.canvas.height = Math.round(VIRTUAL_HEIGHT * nextScale);
    }
    this.ctx.setTransform(this.renderScale, 0, 0, this.renderScale, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
    if (this.ui.titleVisible) {
      this.titleBackdrop.render(this.ctx, this.state);
    } else if (this.continueCutscene) {
      if (this.continueCutscene.isBlendingIntoShop()) {
        this.shopScene.render(this.ctx);
      }
      this.continueCutscene.render(this.ctx);
    } else if (this.approachCutscene) {
      this.approachCutscene.render(this.ctx);
    } else if (this.returnCutscene) {
      this.returnCutscene.render(this.ctx);
    } else if (this.storyPanelCutscene) {
      this.storyPanelCutscene.render(this.ctx);
    } else if (this.rescueCutscene && !this.rescueCutscene.overDungeon) {
      this.rescueCutscene.render(this.ctx);
    } else if (this.activeScene === 'shop') {
      this.shopScene.render(this.ctx);
    } else if (this.activeScene === 'backroom') {
      this.backroomScene.render(this.ctx);
    } else if (this.activeScene === 'hub') {
      this.hubScene.hideActorsForCutscene = this.hubCutscene !== null;
      this.hubScene.render(this.ctx);
    } else if (this.activeScene === 'market_terrace') {
      this.marketTerraceScene.render(this.ctx);
    } else if (this.activeScene === 'hangar') {
      this.hangarScene.render(this.ctx);
    } else {
      this.dng.render(this.ctx, this.input);
      if (this.mapCutscene) {
        this.mapCutscene.render(this.ctx);
      }
    }

    if (this.hubCutscene && !this.storyPanelCutscene) {
      this.hubCutscene.render(this.ctx);
    }
    if (this.upgradeCutscene && !this.storyPanelCutscene) {
      this.upgradeCutscene.render(this.ctx);
    }
    if (this.rescueCutscene?.overDungeon && this.activeScene === 'dungeon') {
      this.rescueCutscene.render(this.ctx);
    }
    if (this.shiftCutscene) {
      this.shiftCutscene.render(this.ctx);
    }

    if (this.transitionAlpha > 0) {
      this.ctx.fillStyle = `rgba(10, 18, 30, ${this.transitionAlpha})`;
      this.ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    }

    this.input.endFrame();
    requestAnimationFrame((t) => this.loop(t));
  }
}

const initialUrl = new URL(window.location.href);
if (initialUrl.searchParams.has('shoppreview')) {
  const scene = initialUrl.searchParams.get('background') === '4k' ? 'shop-4k' : 'shop-player';
  initialUrl.search = `?hdlab&scene=${scene}&move=1`;
  window.history.replaceState(null, '', initialUrl);
}
if ([...initialUrl.searchParams.keys()].some((key) => key.toLowerCase() === 'hdlab')) {
  // The new lab owns its loop/input and must not instantiate GameState, preload legacy
  // graphics or launch the production scene behind it.
  for (const id of ['game-shell', 'loading-screen']) {
    const element = document.getElementById(id);
    if (element) {
      element.hidden = true;
      element.inert = true;
      element.style.display = 'none';
    }
  }
  void import('./dev/restartPlayLab').then(({ startRestartPlayLab }) => startRestartPlayLab()).catch((error) => {
    console.error('[STARLIGHTER] Spielumgebung konnte nicht gestartet werden.', error);
    const message = document.createElement('p');
    message.setAttribute('role', 'alert');
    message.textContent = 'Die neue Spielumgebung konnte nicht starten. Bitte lade die Seite erneut.';
    document.body.appendChild(message);
  });
} else {
  new StarlighterGame();
}
