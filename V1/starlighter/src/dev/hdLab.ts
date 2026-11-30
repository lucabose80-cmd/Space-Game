// BEHELFSMÄSSIGES HD-Vergleichslabor (Entwicklungs-/Test-Werkzeug): Aufruf NUR über die Adresse mit `?hdlab`.
// Zeigt PC-Studien, Sonderräume, leere Bossräume und einen isolierten Bewegungstest.
// Modi: ALT · NEU · Schieber · Blinken. Fasst das Spiel/den Spielstand nicht an
// (DOM-/Canvas-Vorschau über dem Spiel; keine Kollisionen oder Speicheränderungen).

import { preloadHDArt } from '../assets/artLoader';
import { ARENAS } from '../data/arenas';
import { ARENA_WALL, renderArenaFloor } from '../dungeon/arenaFloor';
import { drawDungeonDoorState } from '../dungeon/doorStateRenderer';
import { HUB_BUILDINGS, HUB_TIER_PATCHES } from '../data/hubBuildings';
import inventoryData from './hdAssetInventory.json';
import { canonicalReviewId, deduplicateReviewEntries, mountHdReview, type ReviewUiState } from './hdReview';
import { CUTSCENE_CATALOG, type ReplayableCutsceneId } from '../scenes/StoryPanelCutscene';
import { DEFAULT_ROOM_BOUNDS, ROOM_LEFT, ROOM_TOP, type DungeonRoom } from '../world/dungeonGen';
import type { UpgradeCutsceneConfig } from '../scenes/UpgradeCutsceneOverlay';
import type { SectorId } from '../types';

type SpecialRoomKind = 'spring' | 'cell' | 'cell_open' | 'secret' | 'rift' | 'boss_arena' | 'boss_vault';
type PlayerDirection = 'up' | 'down' | 'left' | 'right';

interface InventoryEntry {
  id: string;
  label: string;
  category: string;
  source: string;
  sourceSize: string;
  remaster: string | null;
  remasterSize: string | null;
  status: 'study' | 'missing' | 'procedural';
  runtimeUsage: string;
  labEntry: string;
}

interface HdLabHost {
  replayCutscene?: (id: ReplayableCutsceneId) => void;
  playUpgradeCutscene?: (config: UpgradeCutsceneConfig) => void;
  playApproach?: (sector: SectorId) => void;
  playReturn?: (mode: 'extract' | 'rescue', sector: SectorId) => void;
  playShift?: (mode: 'open' | 'close') => void;
  playBackroomWakeup?: () => void;
  previewProcedural?: (id: string) => (() => void) | undefined;
  isCutsceneActive?: () => boolean;
}

const INVENTORY = inventoryData.assets as InventoryEntry[];

interface LabScene {
  id: string;
  label: string;
  kind: 'bg' | 'sprite';
  oldUrl: string;
  newUrl: string;
  oldInfo: string;
  newInfo: string;
  newTag: string;
  key: string;
  specialKind?: SpecialRoomKind;
  specialSector?: number;
  movementBackground?: string;
  movementCapable?: boolean;
  inventoryCategory?: string;
  status?: 'study' | 'missing' | 'procedural';
  runtimeUsage?: string;
  contextOnly?: boolean;
  contextOverlay?: {
    sourceUrl: string;
    studyUrl: string;
    rect: { x: number; y: number; w: number; h: number };
  };
}

const labImageCache = new Map<string, Promise<HTMLImageElement>>();
function loadLabImage(src: string): Promise<HTMLImageElement> {
  const cached = labImageCache.get(src);
  if (cached) return cached;
  const loading = new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Bild konnte nicht geladen werden: ${src}`));
    image.src = src;
  });
  labImageCache.set(src, loading);
  return loading;
}

const SCENES: LabScene[] = [
  { id: 'shop-player', label: 'Laden + Spieler', kind: 'bg', key: '1', newTag: 'FULL-HD-STUDIE', oldUrl: '/art/studies/shop-player-original.webp', newUrl: '/art/studies/shop-player-study.webp', movementBackground: '/art/studies/shop-fullhd.webp', oldInfo: 'Original-Laden + Originalfigur', newInfo: 'Full-HD-Laden + neue Spielfigur' },
  { id: 'dungeon-map', label: 'Dungeonkarte', kind: 'bg', key: '2', newTag: 'DUNGEON-STUDIE', oldUrl: '/art/dungeon_bg.png', newUrl: '/art/studies/dungeon-fullhd.webp', oldInfo: '960×540 px · Originalkarte', newInfo: '1920×1080 px · neue Detailstudie' },
  { id: 'hero', label: 'Spielfigur', kind: 'sprite', key: '3', newTag: 'FIGUR-STUDIE', oldUrl: '/art/sprites/hero_down.png', newUrl: '/art/studies/hero-detail.png', oldInfo: '48×56 px · Original', newInfo: '512×512 px · freigestellte Detailstudie' },
  { id: 'drone', label: 'Gegner', kind: 'sprite', key: '4', newTag: 'GEGNER-STUDIE', oldUrl: '/art/sprites/enemy_shield_drone.png', newUrl: '/art/studies/enemy-detail.png', oldInfo: '52×54 px · Original', newInfo: '512×512 px · freigestellte Detailstudie' },
  { id: 'dungeon-encounter', label: 'Dungeon + Kampf', kind: 'bg', key: '5', newTag: 'DUNGEON-STUDIE', oldUrl: '/art/studies/dungeon-encounter-original.webp', newUrl: '/art/studies/dungeon-encounter-study.webp', movementBackground: '/art/studies/dungeon-fullhd.webp', oldInfo: 'Originalkarte + Originalfigur + Originalgegner', newInfo: 'Neue Karte + neue Figur + neue Drohne' },
  { id: 'hero-directions', label: '4 Blickrichtungen', kind: 'bg', key: '6', newTag: 'POSEN-STUDIE', oldUrl: '/art/studies/hero-directions-original.webp', newUrl: '/art/studies/hero-directions-study.webp', movementCapable: false, oldInfo: 'Original: vorn · Rücken · links · rechts', newInfo: 'Neue verhüllte Posen · gleiche Reihenfolge' },
  { id: 'shop-4k', label: 'Laden 4K', kind: 'bg', key: '7', newTag: 'ECHTE 4K-KUNST', oldUrl: '/art/studies/shop-fullhd.webp', newUrl: '/art/studies/shop-4k.webp', oldInfo: '1920×1080 px · Full-HD-Studie', newInfo: '3840×2160 px · 4K-Studie' },
  { id: 'dungeon-4k', label: 'Dungeon 4K', kind: 'bg', key: '8', newTag: 'ECHTE 4K-KUNST', oldUrl: '/art/studies/dungeon-fullhd.webp', newUrl: '/art/studies/dungeon-4k.webp', oldInfo: '1920×1080 px · Full-HD-Studie', newInfo: '3840×2160 px · 4K-Studie' },
  { id: 'dungeon-encounter-4k', label: 'Kampf 4K', kind: 'bg', key: '9', newTag: '4K MIT SPIELFIGUREN', oldUrl: '/art/studies/dungeon-encounter-study.webp', newUrl: '/art/studies/dungeon-encounter-4k.webp', movementBackground: '/art/studies/dungeon-fullhd.webp', oldInfo: 'Full-HD-Dungeon + Astronaut + Schilddrohne', newInfo: '4K-Dungeon + verhüllter Astronaut + Schilddrohne' },
  { id: 'dungeon-s2', label: 'Dungeon S2', kind: 'bg', key: 'q', newTag: 'SEKTOR 2 · FULL HD', oldUrl: '/art/dungeon_bg_s2.png', newUrl: '/art/studies/dungeon-s2-fullhd.webp', oldInfo: '960×540 px · Original Sektor 2', newInfo: '1920×1080 px · Full-HD-Studie Sektor 2' },
  { id: 'dungeon-s3', label: 'Dungeon S3', kind: 'bg', key: 'w', newTag: 'SEKTOR 3 · FULL HD', oldUrl: '/art/dungeon_bg_s3.png', newUrl: '/art/studies/dungeon-s3-fullhd.webp', oldInfo: '960×540 px · Original Sektor 3', newInfo: '1920×1080 px · Full-HD-Studie Sektor 3' },
  { id: 'dungeon-s4', label: 'Dungeon S4', kind: 'bg', key: 'e', newTag: 'SEKTOR 4 · FULL HD', oldUrl: '/art/dungeon_bg_s4.png', newUrl: '/art/studies/dungeon-s4-fullhd.webp', oldInfo: '960×540 px · Original Sektor 4', newInfo: '1920×1080 px · Full-HD-Studie Sektor 4' },
  { id: 'dungeon-spiral', label: 'Spiralraum', kind: 'bg', key: 'r', newTag: 'SPIRAL-STUDIE', oldUrl: '/art/dungeon_bg_spiral.png', newUrl: '/art/studies/dungeon-spiral-fullhd.webp', oldInfo: 'Archivierte Karte · derzeit nicht im Spiel geladen', newInfo: '1920×1080 px · optionale Full-HD-Studie' },
  { id: 'port-solaris', label: 'Port Solaris', kind: 'bg', key: '', newTag: 'PORT SOLARIS · FULL HD', oldUrl: '/art/hub_bg.png', newUrl: '/art/studies/port-solaris-fullhd.webp', movementBackground: '/art/studies/port-solaris-fullhd.webp', oldInfo: '960×540 px · Original-Hub', newInfo: '1920×1080 px · Full-HD-Studie' },
  { id: 'market-terrace', label: 'Marktterrasse', kind: 'bg', key: '', newTag: 'MARKTTERRASSE · FULL HD', oldUrl: '/art/market_terrace_bg.png', newUrl: '/art/studies/market-terrace-fullhd.webp', movementBackground: '/art/studies/market-terrace-fullhd.webp', oldInfo: '960×540 px · Original', newInfo: '1920×1080 px · Full-HD-Studie' },
  { id: 'spaceport', label: 'Raumhafen', kind: 'bg', key: '', newTag: 'RAUMHAFEN · FULL HD', oldUrl: '/art/hangar_bg.png', newUrl: '/art/studies/spaceport-fullhd.webp', movementBackground: '/art/studies/spaceport-fullhd.webp', oldInfo: '960×540 px · Originalhangar', newInfo: '1920×1080 px · Full-HD-Studie' },
  { id: 'port-closed-buildings', label: 'Geschlossene Gebäude', kind: 'bg', key: '', newTag: 'GESCHLOSSENE GEBÄUDE', oldUrl: '/art/hub_bg.png', newUrl: '/art/studies/port-closed-buildings-fullhd.webp', movementCapable: false, oldInfo: '960×540 px · geöffneter Hub', newInfo: '1920×1080 px · geschlossene Ladenfronten' },
  { id: 'port-shop-tiers', label: 'Port-Shops Tier 2/3', kind: 'bg', key: '', newTag: '4 GESCHÄFTSTYPEN · TIER 2/3', oldUrl: '/art/studies/port-shop-tiers-original.webp', newUrl: '/art/studies/port-shop-tiers-fullhd.webp', movementCapable: false, oldInfo: 'Vier Shop-Typen · vorhandene Tier-1/2-Sprites', newInfo: '1920×1080 px · oben Tier 2, unten Tier 3 · Schmiede, Medizin, Technik, Astro-Barter' },
  { id: 'spaceport-ships', label: 'Schiffe und Hafenverkehr', kind: 'bg', key: '', newTag: 'SCHIFFE · HAFENVERKEHR', oldUrl: '/art/studies/spaceport-ships-original.webp', newUrl: '/art/studies/spaceport-ships-fullhd.webp', movementCapable: false, oldInfo: 'Dockschiffe und Verkehrssprites · vergrößert', newInfo: '1920×1080 px · Schiffs-Studientafel' },
  { id: 'object-studies', label: 'Objekte und Truhen', kind: 'bg', key: '', newTag: 'OBJEKTSTUDIEN · FULL HD', oldUrl: '/art/studies/objects-original.webp', newUrl: '/art/studies/objects-study.webp', movementCapable: false, oldInfo: 'Originale Truhen, Frachtkiste und Verkaufskiste', newInfo: '1920×1080 px · vier transparente Objektstudien' },
  { id: 'main-shop-tier2', label: 'Hauptladen Tier 2', kind: 'bg', key: '', newTag: 'HAUPTLADEN · TIER 2 · FULL HD', oldUrl: '/art/shop_bg_t2.png', newUrl: '/art/studies/main-shop-tier2-fullhd.webp', movementCapable: true, oldInfo: '960×540 px · shopTier=1 · sichtbare Stufe 2', newInfo: '1920×1080 px · Bewegungsprobe ohne Interaktionen' },
  { id: 'main-shop-tier3', label: 'Hauptladen Tier 3', kind: 'bg', key: '', newTag: 'HAUPTLADEN · TIER 3 · FULL HD', oldUrl: '/art/shop_bg_t3.png', newUrl: '/art/studies/main-shop-tier3-fullhd.webp', movementCapable: true, oldInfo: '960×540 px · shopTier≥2 · sichtbare Stufe 3', newInfo: '1920×1080 px · Bewegungsprobe ohne Interaktionen' },
  { id: 'captains-quarters-tier2', label: 'Kapitänsquartier Tier 2', kind: 'bg', key: '', newTag: 'KAPITÄNSQUARTIER · TIER 2 · FULL HD', oldUrl: '/art/backroom_bg.png', newUrl: '/art/studies/captains-quarters-tier2-fullhd.webp', movementCapable: true, oldInfo: '960×540 px · quartersTier=1 · sichtbare Stufe 2', newInfo: '1920×1080 px · Bewegungsprobe ohne Interaktionen' },
  { id: 'captains-quarters-tier3', label: 'Kapitänsquartier Tier 3', kind: 'bg', key: '', newTag: 'KAPITÄNSQUARTIER · TIER 3 · FULL HD', oldUrl: '/art/backroom_bg_t3.png', newUrl: '/art/studies/captains-quarters-tier3-fullhd.webp', movementCapable: true, oldInfo: '960×540 px · quartersTier≥2 · sichtbare Stufe 3', newInfo: '1920×1080 px · Bewegungsprobe ohne Interaktionen' },
  { id: 'loading-screen', label: 'Ladebildschirm', kind: 'bg', key: '', newTag: 'LADESCREEN · FULL HD', oldUrl: '/art/sprites/title_bg.png', newUrl: '/art/studies/loading-screen-fullhd.webp', movementCapable: false, oldInfo: '960×540 px · aktueller Startbildschirm-Hintergrund, kein separates Ladebild', newInfo: '1920×1080 px · Ladebildstudie mit dunkler Textfläche' },
];
const DUNGEON_DOOR_SCENES: LabScene[] = [
  { id: 'dungeon-doors-s1', label: 'Türzustände S1', kind: 'bg', key: '', newTag: 'ECHTER SPIELRENDERER · KEIN ÖFFNUNGSÜBERGANG', oldUrl: '/art/dungeon_bg.png', newUrl: '/art/studies/dungeon-fullhd.webp', oldInfo: 'Original + echte gesperrte Tür-Overlays', newInfo: 'Full-HD + echte offene Tür-Overlays; derzeit Pulslicht, kein Öffnungsfilm', contextOnly: true },
  ...[2, 3, 4].map((sector) => ({
    id: `dungeon-doors-s${sector}`,
    label: `Türzustände S${sector}`,
    kind: 'bg' as const,
    key: '',
    newTag: 'ECHTER SPIELRENDERER · KEIN ÖFFNUNGSÜBERGANG',
    oldUrl: `/art/dungeon_bg_s${sector}.png`,
    newUrl: `/art/studies/dungeon-s${sector}-fullhd.webp`,
    oldInfo: `Original S${sector} + echte gesperrte Tür-Overlays`,
    newInfo: `Full-HD S${sector} + echte offene Tür-Overlays; derzeit Pulslicht, kein Öffnungsfilm`,
    contextOnly: true,
  })),
  { id: 'dungeon-doors-spiral', label: 'Türzustände Spiralraum', kind: 'bg', key: '', newTag: 'ECHTER SPIELRENDERER · KEIN ÖFFNUNGSÜBERGANG', oldUrl: '/art/dungeon_bg_spiral.png', newUrl: '/art/studies/dungeon-spiral-fullhd.webp', oldInfo: 'Original Spiralraum + echte gesperrte Tür-Overlays', newInfo: 'Full-HD Spiralraum + echte offene Tür-Overlays; derzeit Pulslicht, kein Öffnungsfilm', contextOnly: true },
];
for (const scene of DUNGEON_DOOR_SCENES) {
  scene.oldInfo = 'Original-Hintergrund mit echtem Tür-Overlay im unten gewählten Zustand';
  scene.newInfo = 'Full-HD-Hintergrund mit demselben Türzustand; Statuswechsel und Pulslicht, kein Öffnungsübergang';
}
const SPECIAL_ROOM_TYPES: { id: SpecialRoomKind; label: string }[] = [
  { id: 'spring', label: 'Heilquelle' },
  { id: 'cell', label: 'Käfig geschlossen' },
  { id: 'cell_open', label: 'Käfig geöffnet' },
  { id: 'secret', label: 'Geheimabgrund' },
  { id: 'rift', label: 'Rift-Kammer' },
  { id: 'boss_arena', label: 'Reaktorhalle · ohne Boss' },
  { id: 'boss_vault', label: 'Schatzkammer offen · ohne Boss' },
];
const SECTOR_ROOM_TYPES = SPECIAL_ROOM_TYPES.filter(({ id }) => id !== 'boss_arena' && id !== 'boss_vault');
const ARENA_ROOM_TYPES = SPECIAL_ROOM_TYPES.filter(({ id }) => id === 'boss_arena' || id === 'boss_vault');
const SPECIAL_SCENES: LabScene[] = [
  ...Array.from({ length: 4 }, (_, index) => index + 1)
  .flatMap((sector) => SECTOR_ROOM_TYPES.map(({ id, label }) => {
    const hasDedicatedRoomBackground = id === 'spring' || id === 'cell' || id === 'cell_open';
    return {
      id: `special-${id.replace('_', '-')}-s${sector}`,
      label: `${label} S${sector}`,
      kind: 'bg' as const,
      key: '',
      specialKind: id,
      specialSector: sector,
      movementCapable: id !== 'secret' && id !== 'rift',
      newTag: `${label.toUpperCase()} S${sector} · FULL HD`,
      oldUrl: hasDedicatedRoomBackground
        ? `/art/rooms/${id}_s${sector}.png`
        : `/art/studies/dungeon-state-${id}-s${sector}-original.webp`,
      newUrl: hasDedicatedRoomBackground
        ? `/art/studies/special-room-${id}-s${sector}-fullhd.webp`
        : `/art/studies/dungeon-state-${id}-s${sector}-study.webp`,
      oldInfo: hasDedicatedRoomBackground
        ? `960×540 px · Original ${label.toLowerCase()}`
        : `Originalkarte · ${id === 'secret' ? 'Schatzraum mit Grav-Seil' : 'Rift-Effekt mit Figuren'}`,
      newInfo: hasDedicatedRoomBackground
        ? '1920×1080 px · Full-HD-Studie'
        : '1920×1080 px · Full-HD-Komposition',
    };
  })),
  ...ARENA_ROOM_TYPES.map(({ id, label }) => ({
    id: `special-${id.replace('_', '-')}-s1`,
    label,
    kind: 'bg' as const,
    key: '',
    specialKind: id,
    specialSector: 1,
    newTag: id === 'boss_arena' ? 'LEERE REAKTORHALLE' : 'LEERE SCHATZKAMMER',
    oldUrl: '/art/sprites/arena_leviathan_bg.png',
    newUrl: '/art/sprites/arena_leviathan_bg.png',
    oldInfo: 'Spielrenderer · 960×540 px · ohne Boss und Gegner',
    newInfo: 'Spielrenderer · 1920×1080 px · ohne Boss und Gegner',
  })),
];
const INVENTORY_SCENES: LabScene[] = INVENTORY.map((entry) => {
    const wide = entry.source.startsWith('/art/') && /\.(webp|png|jpe?g)$/i.test(entry.source) &&
      (entry.sourceSize.includes('×') &&
        Number(entry.sourceSize.split('×')[0]) / Number(entry.sourceSize.split('×')[1]) > 1.45);
    return {
      id: `inventory-${entry.id}`,
      label: entry.label,
      kind: wide ? 'bg' : 'sprite',
      key: '',
      oldUrl: entry.source.startsWith('/art/') ? entry.source : '',
      newUrl: entry.remaster ?? entry.source,
      oldInfo: `${entry.sourceSize} · ${entry.source}`,
      newInfo: entry.remaster
        ? `${entry.remasterSize ?? 'Größe wird geladen'} · ${entry.remaster}`
        : entry.status === 'procedural'
          ? 'Prozedurale Vorschau · Original bleibt unverändert'
          : 'Keine Full-HD-Remaster-Quelle vorhanden · Original bleibt unverändert',
      newTag: entry.remaster ? 'HD-STUDIE' : entry.status === 'procedural' ? 'RUNTIME-VORSCHAU' : 'NOCH OHNE HD-STUDIE',
      inventoryCategory: entry.category,
      status: entry.status,
      runtimeUsage: entry.runtimeUsage,
      movementCapable: false,
    } satisfies LabScene;
  });
const HUB_CONTEXT_SCENES: LabScene[] = [
  ...HUB_BUILDINGS.map((building) => ({
    id: `context-${building.sprite}`,
    label: `Port Solaris · ${building.name} im Gebäude`,
    kind: 'bg' as const,
    key: '',
    oldUrl: '/art/hub_bg.png',
    newUrl: '/art/studies/port-solaris-fullhd.webp',
    oldInfo: `Original-Port + echtes Platzierungsrechteck ${building.rect.w}×${building.rect.h}`,
    newInfo: `Full-HD-Port + Remaster im gleichen Gameplay-Rechteck`,
    newTag: 'IN-SPIEL-PLATZIERUNG · GEBÄUDE',
    contextOnly: true,
    contextOverlay: {
      sourceUrl: `/art/sprites/${building.sprite}.png`,
      studyUrl: INVENTORY.find((entry) => entry.source === `/art/sprites/${building.sprite}.png`)?.remaster
        ?? `/art/sprites/${building.sprite}.png`,
      rect: building.rect,
    },
  })),
  ...HUB_TIER_PATCHES.flatMap((building) => building.patches.map((patch, index) => ({
    id: `context-${patch.sprite}`,
    label: `Port Solaris · ${building.id} Tier ${index + 2} im Gebäude`,
    kind: 'bg' as const,
    key: '',
    oldUrl: '/art/hub_bg.png',
    newUrl: '/art/studies/port-solaris-fullhd.webp',
    oldInfo: `Original-Port + echtes Gameplay-Rechteck`,
    newInfo: `Full-HD-Port + Remaster im gleichen Gameplay-Rechteck`,
    newTag: 'IN-SPIEL-PLATZIERUNG · TIER',
    contextOnly: true,
    contextOverlay: {
      sourceUrl: `/art/sprites/${patch.sprite}.png`,
      studyUrl: INVENTORY.find((entry) => entry.source === `/art/sprites/${patch.sprite}.png`)?.remaster
        ?? `/art/sprites/${patch.sprite}.png`,
      rect: patch.rect,
    },
  }))),
];
const OBJECT_CONTEXT_SCENES: LabScene[] = [
  ...(['chest_closed', 'chest_open'] as const).map((sprite) => ({
    id: `context-${sprite}`,
    label: `Dungeon · ${sprite === 'chest_open' ? 'geöffnete' : 'geschlossene'} Truhe`,
    kind: 'bg' as const,
    key: '',
    oldUrl: '/art/dungeon_bg.png',
    newUrl: '/art/studies/dungeon-fullhd.webp',
    oldInfo: 'Originaltruhe · Gameplay-Größe 34×34 · Beispielposition (240,160)',
    newInfo: 'Studie · gleiche Größe und gleicher Fußpunkt; keine Öffnungsanimation in dieser Komposition',
    newTag: 'PERSPEKTIV-/MASSSTABSTEST · STATISCH',
    contextOnly: true,
    contextOverlay: {
      sourceUrl: `/art/sprites/${sprite}.png`,
      studyUrl: INVENTORY.find((entry) => entry.source === `/art/sprites/${sprite}.png`)?.remaster
        ?? `/art/sprites/${sprite}.png`,
      rect: { x: (240 - 17) * 2, y: (160 - 23) * 2, w: 34 * 2, h: 34 * 2 },
    },
  })),
  {
    id: 'context-pedestal',
    label: 'Laden · Sockel im Laufweg',
    kind: 'bg',
    key: '',
    oldUrl: '/art/shop_bg.png',
    newUrl: '/art/studies/shop-fullhd.webp',
    oldInfo: 'Originalsockel · Gameplay-Größe 28×28 · Beispiel-Standplatz (128,152)',
    newInfo: 'Studie · gleiche Gameplay-Größe; perspektivische Fehler bleiben bewusst sichtbar',
    newTag: 'PERSPEKTIV-/MASSSTABSTEST · STATISCH',
    contextOnly: true,
    contextOverlay: {
      sourceUrl: '/art/sprites/pedestal.png',
      studyUrl: INVENTORY.find((entry) => entry.source === '/art/sprites/pedestal.png')?.remaster
        ?? '/art/sprites/pedestal.png',
      rect: { x: (128 - 14) * 2, y: (152 - 14) * 2, w: 28 * 2, h: 28 * 2 },
    },
  },
];
const ALL_SCENES = [...SCENES, ...DUNGEON_DOOR_SCENES, ...SPECIAL_SCENES, ...INVENTORY_SCENES, ...HUB_CONTEXT_SCENES, ...OBJECT_CONTEXT_SCENES];
const VISIBLE_SCENES = ALL_SCENES.filter((scene) => !scene.contextOnly);

function reviewContext(scene: LabScene): { contextScene?: string; contextNote?: string } {
  const item = INVENTORY.find((entry) => scene.id === `inventory-${entry.id}`);
  const source = item?.source ?? scene.oldUrl;
  const category = item?.category ?? scene.inventoryCategory;
  if (/\/art\/dungeon_bg(?:_s([234])|_spiral)?\.png$/i.test(source)) {
    const match = source.match(/dungeon_bg_s([234])/i);
    const doorScene = source.includes('_spiral') ? 'dungeon-doors-spiral' : `dungeon-doors-s${match?.[1] ?? '1'}`;
    return {
      contextScene: doorScene,
      contextNote: 'Im Dungeon-Türkontext ansehen. Die Karte zeigt bauliche Öffnungen; der Spielrenderer zeichnet gesperrte/offene Zustände darüber. Aktuell gibt es ein Pulslicht, aber noch keinen Öffnungsübergang.',
    };
  }
  if (scene.id.startsWith('dungeon-') && /4k|encounter|spiral|map|s[234]/.test(scene.id)) {
    const sector = scene.id.includes('s4') ? 's4' : scene.id.includes('s3') ? 's3' : scene.id.includes('s2') ? 's2' : 's1';
    return {
      contextScene: scene.id.includes('spiral') ? 'dungeon-doors-spiral' : `dungeon-doors-${sector}`,
      contextNote: 'Hintergrundfreigabe und Tür-Gameplay sind getrennte Prüfungen. Das Kontextbild nutzt die echten Sperr-/Offen-Overlays des Spiels; eine Öffnungsanimation ist im Renderer noch nicht vorhanden.',
    };
  }
  if (item && /\/art\/sprites\/hub_(lock|tier)_/.test(source)) {
    const contextScene = `context-${source.split('/').pop()!.replace(/\.png$/i, '')}`;
    return {
      contextScene,
      contextNote: 'Kontextansicht zeichnet dieses konkrete Original/Remaster über dem Port-Hintergrund an genau demselben Rechteck wie im Hub-Gameplay. Das ist weiterhin eine Labor-Komposition, keine Gameplay-Freigabe.',
    };
  }
  if (category === 'Intro und Story') {
    return {
      contextNote: 'Einzelmotiv ist keine Cutscene-Abnahme. Über „Cutscene-Menü öffnen“ die passende Intro-, Rettungs-, Upgrade- oder Sektansicht im echten Szenenrenderer abspielen; bis dahin ungeprüft lassen.',
    };
  }
  if (category === 'Spieler, Crew und NPCs') {
    if (/hero[-_](down|up|right|left)|hero_down|hero_up|hero_right|hero_left/i.test(source)) {
      return {
        contextScene: 'shop-player',
        contextNote: 'Einzelpose nicht als Maßstab-Abnahme werten. Zusätzlich im Laden ansehen; Bewegung/Animation ist ein separater Prüfpunkt.',
      };
    }
    return {
      contextNote: 'Einzelmodell nicht als freigegeben werten. Passendes Story-/Befreiungsereignis im Cutscene-Menü abspielen; unbewertet lassen, bis Silhouette, Maßstab und Einbettung stimmen.',
    };
  }
  if (item && /pedestal|chest|crate/i.test(source)) {
    const sprite = source.split('/').pop()!.replace(/\.png$/i, '');
    return {
      contextScene: OBJECT_CONTEXT_SCENES.find((candidate) => candidate.id === `context-${sprite}`)?.id ?? 'object-studies',
      contextNote: 'Kontext zeichnet das konkrete Einzelmotiv im Raum in Gameplay-Größe. Beispielposition und statische Komposition sind gekennzeichnet; keine automatische Freigabe für Perspektive oder Animation.',
    };
  }
  if (item && /arena_leviathan_(wall|vault)/i.test(source)) {
    return {
      contextScene: 'special-boss-vault-s1',
      contextNote: 'Einzelteil nur zusammen mit Reaktorhalle/Schatzkammer ansehen; Bosskörper und Effekte sind weiterhin zurückgestellt.',
    };
  }
  return {};
}

const REVIEW_SOURCE_ENTRIES = VISIBLE_SCENES.filter((scene) => scene.id !== 'drone').map((scene) => ({
  id: scene.id,
  label: scene.label,
  category: scene.inventoryCategory ?? (scene.contextOnly ? 'Kontextansichten' : 'Zusätzliche Vergleichsansichten'),
  original: scene.oldUrl,
  study: scene.newUrl,
  ...reviewContext(scene),
}));
const REVIEW_ENTRIES = deduplicateReviewEntries(REVIEW_SOURCE_ENTRIES);
const REVIEW_ID_BY_ALIAS = new Map(
  REVIEW_ENTRIES.flatMap((entry) => [entry.id, ...(entry.aliases ?? [])].map((id) => [id, entry.id] as const)),
);
type Mode = 'old' | 'new' | 'split' | 'blink';
type Zoom = number | 'native';

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character] ?? character);
}

const CSS = `
#hdlab{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;background:#0b0f18;color:#e6edf7;font:600 14px 'Chakra Petch',system-ui,sans-serif}
#hdlab *{box-sizing:border-box}
#hdlab .hl-bar{display:flex;flex-direction:row;flex-wrap:wrap;align-items:flex-start;gap:6px;padding:8px 12px;background:#121a2b;border-bottom:1px solid #2b3a57;max-height:42vh;overflow:auto}
#hdlab .hl-brand{display:flex;align-items:center;gap:10px;flex:1 0 100%}
#hdlab .hl-grp{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
#hdlab h1{margin:0 6px 0 0;font:700 15px 'Silkscreen',monospace;color:#fbbf24;letter-spacing:.5px}
#hdlab button{min-height:36px;min-width:36px;padding:4px 12px;border:1px solid #3a4c70;background:#1b2740;color:#e6edf7;border-radius:6px;font:inherit;cursor:pointer}
#hdlab button:hover{background:#25355a}
#hdlab button:disabled{opacity:.45;cursor:not-allowed}
#hdlab button.on{background:#fbbf24;border-color:#fbbf24;color:#1a1200}
#hdlab label{display:flex;gap:6px;align-items:center}
#hdlab select{min-height:36px;padding:4px 8px;border:1px solid #3a4c70;background:#1b2740;color:#e6edf7;border-radius:6px;font:inherit}
#hdlab .hl-menu{flex:1 1 auto;min-width:170px;border:1px solid #2b3a57;border-radius:7px;background:#0e1626}
#hdlab .hl-menu[open]{flex:1 0 100%}
#hdlab .hl-menu summary{padding:7px 10px;color:#d5e2f7;cursor:pointer;user-select:none}
#hdlab .hl-menu summary::marker{color:#fbbf24}
#hdlab .hl-menu[open] summary{border-bottom:1px solid #2b3a57}
#hdlab .hl-panel-body{display:flex;flex-wrap:wrap;gap:8px;padding:8px 10px}
#hdlab .hl-move-note{margin:0;color:#aebdda;font-size:12px;line-height:1.5}
#hdlab .hl-dpad{display:grid;grid-template-columns:repeat(3,40px);grid-template-rows:repeat(2,36px);gap:4px}
#hdlab .hl-dpad button{min-width:0;min-height:32px;padding:0;font-size:16px;touch-action:none;user-select:none}
#hdlab .hl-dpad [data-move="up"]{grid-column:2;grid-row:1}
#hdlab .hl-dpad [data-move="left"]{grid-column:1;grid-row:2}
#hdlab .hl-dpad [data-move="down"]{grid-column:2;grid-row:2}
#hdlab .hl-dpad [data-move="right"]{grid-column:3;grid-row:2}
#hdlab .hl-info{padding:6px 12px;background:#0f1626;border-bottom:1px solid #2b3a57;font-weight:500;color:#9fb0cc;display:flex;flex-wrap:wrap;gap:4px 18px}
#hdlab .hl-info b{color:#e6edf7}
#hdlab .hl-scroll{flex:1;overflow:auto;display:flex;padding:10px;min-height:0}
#hdlab .hl-stage{position:relative;margin:auto;flex:none;user-select:none;touch-action:pan-x pan-y}
#hdlab .hl-loading-preview{position:absolute;z-index:2;left:5%;bottom:6%;width:min(560px,52%);max-width:90%;pointer-events:none}
#hdlab .hl-loading-preview .loading-screen-kicker{font-size:clamp(7px,1vw,11px)}
#hdlab .hl-loading-preview h1{font-size:clamp(12px,1.25vw,20px)}
#hdlab .hl-loading-preview .loading-screen-message{font-size:clamp(9px,1.25vw,16px)}
#hdlab .hl-loading-preview .loading-screen-progress{height:clamp(3px,.5vw,6px);margin:clamp(8px,1.5vw,18px) 0 clamp(6px,1vw,13px)}
#hdlab .hl-loading-preview .loading-screen-progress span{animation:none;transform:translateX(0)}
#hdlab .hl-loading-preview .loading-screen-fallback{font-size:clamp(7px,.9vw,12px)}
#hdlab .hl-stage:focus-visible{outline:2px solid #fbbf24;outline-offset:2px}
#hdlab .hl-layer{position:absolute;inset:0}
#hdlab .hl-stage img{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none}
#hdlab .hl-stage.sprite{background:#1e2230 repeating-conic-gradient(#232838 0 25%,#1b1f2d 0 50%) 0 0/24px 24px;border:1px solid #2b3a57}
#hdlab .hl-stage.sprite img{object-fit:contain}
#hdlab img.hl-old{image-rendering:pixelated}
#hdlab .hl-stage.crisp img.hl-new{image-rendering:pixelated}
#hdlab img.hl-player{inset:auto;width:auto;height:10.4%;transform:translate(-50%,-100%);z-index:5;image-rendering:pixelated;object-fit:contain;filter:drop-shadow(0 3px 2px rgba(0,0,0,.7))}
#hdlab .hl-stage.moving{cursor:crosshair;touch-action:none}
#hdlab .hl-tag{position:absolute;top:6px;padding:2px 8px;border-radius:4px;background:rgba(0,0,0,.65);font-size:12px;pointer-events:none;z-index:3}
#hdlab .hl-handle{position:absolute;top:0;bottom:0;width:0;z-index:4;cursor:ew-resize;touch-action:none}
#hdlab .hl-handle::before{content:'';position:absolute;left:-1px;top:0;bottom:0;width:2px;background:#fbbf24}
#hdlab .hl-handle::after{content:'↔';position:absolute;left:-17px;top:50%;margin-top:-17px;width:34px;height:34px;border-radius:50%;background:#fbbf24;color:#1a1200;text-align:center;line-height:34px;font-size:18px}
#hdlab .hl-hint{padding:4px 12px 8px;color:#7d8fae;font-weight:500;font-size:12px}
#hdlab .hl-catalog{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:6px;width:100%}
#hdlab .hl-catalog details{min-width:0;border:1px solid #2b3a57;border-radius:5px;background:#0c1321}
#hdlab .hl-catalog summary{padding:6px 8px;cursor:pointer;color:#d5e2f7}
#hdlab .hl-catalog-list{display:flex;flex-wrap:wrap;gap:4px;padding:5px;max-height:250px;overflow:auto}
#hdlab .hl-catalog button{min-height:30px;padding:4px 7px;font-size:11px;text-align:left}
#hdlab .hl-catalog button.missing{border-color:#805a38;color:#f4c58c}
#hdlab .hl-catalog button.on{background:#fbbf24;color:#1a1200}
#hdlab .hl-catalog-search{min-width:220px;min-height:36px;padding:5px 8px;border:1px solid #3a4c70;background:#1b2740;color:#e6edf7;border-radius:6px;font:inherit}
#hdlab .hl-missing{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:12px;padding:10%;background:linear-gradient(135deg,#141a29,#222b3b);color:#ffd38a;text-align:center;z-index:1}
#hdlab .hl-missing small{max-width:620px;color:#bac7dc;font-weight:500;line-height:1.5}
#hdlab .hl-source-card{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:12px;padding:10%;background:linear-gradient(135deg,#151d2e,#243247);color:#9ee8e0;text-align:center}
#hdlab .hl-source-card small{max-width:620px;color:#bac7dc;font-weight:500;line-height:1.5}
#hdlab .hl-event-list{display:flex;flex-wrap:wrap;gap:5px}
#hdlab .hl-event-list button{font-size:11px}
@media (max-width:700px){#hdlab .hl-bar{max-height:52vh;gap:4px;padding:6px 8px}#hdlab button{padding:4px 9px}#hdlab .hl-brand{align-items:flex-start;flex-direction:column;gap:4px}#hdlab .hl-menu,#hdlab .hl-menu[open]{flex:1 0 100%;min-width:0}}
`;

export function startHdLab(host: HdLabHost = {}): void {
  document.getElementById('hdlab')?.remove();
  const style = document.createElement('style');
  style.textContent = CSS;
  const root = document.createElement('div');
  root.id = 'hdlab';
  document.head.appendChild(style);
  document.body.appendChild(root);

  const query = new URLSearchParams(window.location.search);
  const requestedScene = query.get('scene');
  const requestedZoom = query.get('zoom');
  let scene = ALL_SCENES.find((candidate) => candidate.id === requestedScene)
    ?? SCENES.find((candidate) => candidate.id === 'dungeon-encounter')
    ?? SCENES[0];
  let reviewFocusId = canonicalReviewId(REVIEW_ENTRIES,
    query.get('reviewItem') ?? REVIEW_ENTRIES.find((entry) => entry.contextScene === scene.id)?.id ?? scene.id);
  let reviewContextSceneId: string | null = scene.contextOnly ? scene.id : null;
  const reviewUi: ReviewUiState = { search: '', filter: 'all' };
  let doorPreviewState: 'locked' | 'open' | 'cycle' = 'cycle';
  let contextAnimationRaf = 0;
  let mode: Mode = 'new';
  let zoom: Zoom = requestedZoom === 'native'
    ? 'native'
    : [2, 4].includes(Number(requestedZoom))
      ? Number(requestedZoom)
      : 1;
  let spriteH = 0; // 0 = automatische Detailansicht; Spielgröße in den Raumszenen
  let crisp = false;
  let split = 0.5;
  let blinkNew = false;
  let blinkTimer = 0;
  let movementEnabled = query.get('move') === '1'
    && scene.kind === 'bg'
    && scene.movementCapable !== false;
  let playerX = 240;
  let playerY = 220;
  let facing: PlayerDirection = 'down';
  let walkElapsed = 0;
  let movementFrame = 0;
  let lastMovementTime = 0;
  let movementRaf = 0;
  const movementHeld = new Set<PlayerDirection>();
  const openMenus = new Set<string>(movementEnabled ? ['movement'] : []);
  if (query.get('review') === '1') openMenus.add('review');
  let eventPollTimer = 0;

  const fitWidth = (): number => {
    const sc = root.querySelector('.hl-scroll') as HTMLElement | null;
    const w = (sc?.clientWidth ?? window.innerWidth) - 20;
    const h = (sc?.clientHeight ?? window.innerHeight - 120) - 20;
    return Math.max(160, Math.min(w, (h * 16) / 9));
  };
  /** Einzelmotive vergrößert zeigen; die Raumkompositionen verwenden 28 logische Pixel Figurenhöhe. */
  const autoSpriteHeight = (): number => Math.max(200, Math.round((fitWidth() / 480) * 28));

  const drawArenaPreview = (vaultOpen: boolean): HTMLCanvasElement => {
    const def = ARENAS.boss_leviathan;
    if (!def?.vault) throw new Error('Die Reaktorhalle oder ihre Schatzkammer fehlt.');
    const left = ROOM_LEFT - ARENA_WALL;
    const top = vaultOpen ? ROOM_TOP + def.vault.y - ARENA_WALL : ROOM_TOP - ARENA_WALL;
    const right = ROOM_LEFT + def.size.w + ARENA_WALL;
    const bottom = ROOM_TOP + def.size.h + ARENA_WALL;
    const viewWidth = right - left;
    const viewHeight = bottom - top;
    const canvas = document.createElement('canvas');
    canvas.width = 1920;
    canvas.height = 1080;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas-Kontext für die Raumvorschau fehlt.');

    const room = {
      key: vaultOpen ? 'hdlab-empty-vault' : 'hdlab-empty-boss-room',
      tileSeed: 191,
      bounds: {
        l: ROOM_LEFT,
        r: ROOM_LEFT + def.size.w,
        t: vaultOpen ? ROOM_TOP + def.vault.y : ROOM_TOP,
        b: ROOM_TOP + def.size.h,
        vt: top,
      },
      arenaKind: 'boss_leviathan',
      arenaOriginT: ROOM_TOP,
      arenaVault: vaultOpen ? { t: 3.2, open: 1, done: true, firstClear: false } : undefined,
      cleared: false,
      obstacles: [],
    } as unknown as DungeonRoom;

    const scale = Math.min(canvas.width / viewWidth, canvas.height / viewHeight);
    const offsetX = (canvas.width - viewWidth * scale) / 2;
    const offsetY = (canvas.height - viewHeight * scale) / 2;
    ctx.imageSmoothingEnabled = false;
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);
    ctx.translate(-left, -top);
    renderArenaFloor(ctx, room, 1, left, top, viewWidth, viewHeight, 0, { includeWrecks: false });
    return canvas;
  };

  const populateArenaPreviews = async (): Promise<void> => {
    try {
      await preloadHDArt();
      for (const scene of SPECIAL_SCENES) {
        if (scene.specialKind !== 'boss_arena' && scene.specialKind !== 'boss_vault') continue;
        const fullFrame = drawArenaPreview(scene.specialKind === 'boss_vault');
        const smallFrame = document.createElement('canvas');
        smallFrame.width = 960;
        smallFrame.height = 540;
        const smallContext = smallFrame.getContext('2d');
        if (!smallContext) throw new Error('Canvas-Kontext für den Originalvergleich fehlt.');
        smallContext.imageSmoothingEnabled = false;
        smallContext.drawImage(fullFrame, 0, 0, smallFrame.width, smallFrame.height);
        scene.oldUrl = smallFrame.toDataURL('image/webp', 0.9);
        scene.newUrl = fullFrame.toDataURL('image/webp', 0.92);
      }
      if (root.isConnected) render();
    } catch (error) {
      console.error('HD-Labor: Bossraum-Vorschau konnte nicht erstellt werden.', error);
      for (const scene of SPECIAL_SCENES) {
        if (scene.specialKind === 'boss_arena' || scene.specialKind === 'boss_vault') {
          scene.oldInfo = 'Raumvorschau konnte nicht geladen werden.';
          scene.newInfo = 'Bitte Ladefehler in der Browserkonsole prüfen.';
        }
      }
      if (root.isConnected) render();
    }
  };

  const composeHubContext = async (
    backgroundUrl: string, overlayUrl: string,
    rect: { x: number; y: number; w: number; h: number },
    width: number, height: number,
  ): Promise<string> => {
    const [background, overlay] = await Promise.all([
      loadLabImage(backgroundUrl), loadLabImage(overlayUrl),
    ]);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas-Kontext für Port-Kontextvorschau fehlt.');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(background, 0, 0, width, height);
    ctx.save();
    ctx.scale(width / 480, height / 270);
    // Match HubScene.renderLockPatches: draw every overlay at its actual gameplay rectangle.
    ctx.drawImage(overlay, rect.x / 2, rect.y / 2, rect.w / 2, rect.h / 2);
    ctx.restore();
    return canvas.toDataURL('image/webp', 0.92);
  };

  const populateContextPreviews = async (): Promise<void> => {
    try {
      const previews = await Promise.all([...HUB_CONTEXT_SCENES, ...OBJECT_CONTEXT_SCENES].map(async (scene) => {
        const overlay = scene.contextOverlay;
        if (!overlay) throw new Error(`Overlay-Daten fehlen für ${scene.id}`);
        const [oldUrl, newUrl] = await Promise.all([
          composeHubContext(scene.oldUrl, overlay.sourceUrl, overlay.rect, 960, 540),
          composeHubContext(scene.newUrl, overlay.studyUrl, overlay.rect, 1920, 1080),
        ]);
        return { scene, oldUrl, newUrl };
      }));
      for (const preview of previews) {
        preview.scene.oldUrl = preview.oldUrl;
        preview.scene.newUrl = preview.newUrl;
      }
      if (root.isConnected) render();
    } catch (error) {
      console.error('HD-Labor: Kontextvorschau konnte nicht erstellt werden.', error);
      for (const scene of [...HUB_CONTEXT_SCENES, ...OBJECT_CONTEXT_SCENES]) {
        scene.newInfo = 'Kontextvorschau konnte nicht geladen werden. Bitte Browserkonsole prüfen; diese Ansicht nicht abnehmen.';
      }
      if (root.isConnected) render();
    }
  };

  const directionFromKey: Record<string, PlayerDirection> = {
    arrowup: 'up', w: 'up',
    arrowdown: 'down', s: 'down',
    arrowleft: 'left', a: 'left',
    arrowright: 'right', d: 'right',
  };

  const updatePlayer = (): void => {
    const actor = root.querySelector<HTMLImageElement>('#hl-player');
    if (!actor) return;
    const moving = movementHeld.size > 0;
    const url = moving
      ? `/art/studies/hero-walk-${facing}-${movementFrame}.png`
      : `/art/studies/hero-direction-${facing}.png`;
    if (actor.dataset.sprite !== url) {
      actor.src = url;
      actor.dataset.sprite = url;
    }
    actor.style.left = `${(playerX / 480) * 100}%`;
    actor.style.top = `${(playerY / 270) * 100}%`;
  };

  const animateMovement = (time: number): void => {
    if (!movementEnabled || !root.isConnected) {
      movementRaf = 0;
      return;
    }
    const dt = lastMovementTime ? Math.min(0.05, (time - lastMovementTime) / 1000) : 0;
    lastMovementTime = time;
    const dx = Number(movementHeld.has('right')) - Number(movementHeld.has('left'));
    const dy = Number(movementHeld.has('down')) - Number(movementHeld.has('up'));
    if (dx || dy) {
      const length = Math.hypot(dx, dy);
      playerX = Math.max(24, Math.min(456, playerX + (dx / length) * 112 * dt));
      playerY = Math.max(34, Math.min(258, playerY + (dy / length) * 112 * dt));
      facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      walkElapsed += dt;
      movementFrame = Math.floor(walkElapsed * 9) % 4;
    } else {
      walkElapsed = 0;
      movementFrame = 0;
    }
    updatePlayer();
    movementRaf = window.requestAnimationFrame(animateMovement);
  };

  const startMovementLoop = (): void => {
    if (movementEnabled && !movementRaf) {
      lastMovementTime = 0;
      movementRaf = window.requestAnimationFrame(animateMovement);
    }
  };

  const setMovement = (enabled: boolean): void => {
    movementEnabled = enabled && scene.kind === 'bg' && scene.movementCapable !== false;
    movementHeld.clear();
    lastMovementTime = 0;
    if (movementEnabled) {
      mode = 'new';
      openMenus.add('movement');
      openMenus.delete('views');
      openMenus.delete('rooms');
    } else if (movementRaf) {
      window.cancelAnimationFrame(movementRaf);
      movementRaf = 0;
    }
    render();
    startMovementLoop();
  };

  const render = (): void => {
    window.clearInterval(blinkTimer);
    window.cancelAnimationFrame(contextAnimationRaf);
    contextAnimationRaf = 0;
    const dpr = window.devicePixelRatio || 1;
    const isDoorContext = scene.id.startsWith('dungeon-doors-');
    if (scene.id !== reviewContextSceneId) {
      reviewFocusId = canonicalReviewId(REVIEW_ENTRIES, scene.id);
      reviewContextSceneId = null;
    }
    const specialKind = scene.specialKind ?? 'spring';
    const isBossRoom = specialKind === 'boss_arena' || specialKind === 'boss_vault';
    const inventoryCategories = [...new Set(INVENTORY.map((entry) => entry.category))];
    const inventoryMenu = `
      <details class="hl-menu" data-menu="catalog" ${openMenus.has('catalog') ? 'open' : ''}>
        <summary>Asset-Inventar · ${INVENTORY.length} Produktionsquellen</summary>
        <div class="hl-panel-body" style="width:100%">
          <input class="hl-catalog-search" type="search" data-inventory-search placeholder="Assets suchen …" aria-label="Asset-Inventar durchsuchen">
          <span class="hl-move-note">${INVENTORY.filter((entry) => entry.status === 'study').length} statische Remaster · ${INVENTORY.filter((entry) => entry.status === 'procedural').length} prozedurale Vorschauen · gleiche Bildpaare nur einmal abnehmen</span>
          <div class="hl-catalog">${inventoryCategories.map((category) => {
            const entries = INVENTORY.filter((entry) => entry.category === category);
            return `<details><summary>${escapeHtml(category)} · ${entries.length}</summary><div class="hl-catalog-list">${entries.map((entry) =>
              (() => {
                const canonicalId = REVIEW_ID_BY_ALIAS.get(`inventory-${entry.id}`) ?? `inventory-${entry.id}`;
                const canonical = REVIEW_ENTRIES.find((candidate) => candidate.id === canonicalId);
                const canonicalScene = ALL_SCENES.find((candidate) => candidate.id === canonicalId);
                const duplicate = canonicalId !== `inventory-${entry.id}`;
                return `<button type="button" class="${entry.status === 'missing' ? 'missing' : ''}${scene.id === canonicalId ? ' on' : ''}" data-inventory-id="${escapeHtml(entry.id)}" title="${escapeHtml(entry.labEntry)} · ${escapeHtml(entry.sourceSize)}${duplicate ? ` · gleiche Abnahme wie ${canonical?.label ?? canonicalId}` : ''}">${escapeHtml(entry.label)}${entry.status === 'missing' ? ' · offen' : entry.status === 'procedural' ? ' · Vorschau' : duplicate ? ` · gleiche Ansicht: ${escapeHtml(canonicalScene?.label ?? canonical?.label ?? '')}` : ''}</button>`;
              })(),
            ).join('')}</div></details>`;
          }).join('')}
          <details><summary>Gegner und Bosse · ausdrücklich zurückgestellt · ${inventoryData.deferred.length}</summary>
            <div class="hl-catalog-list">${inventoryData.deferredCategories.map((item) =>
              `<span class="hl-move-note">${escapeHtml(item.category)} · ${item.count} Quellen</span>`,
            ).join('')}</div>
          </details>
          </div>
        </div>
      </details>`;
    const cutsceneEvents = `
      <details class="hl-menu" data-menu="events" ${openMenus.has('events') ? 'open' : ''}>
        <summary>Animationen und Cutscene-Wiedergabe</summary>
        <div class="hl-panel-body" style="width:100%">
          <p class="hl-move-note">Spielstand ist gesperrt. Laufzyklen werden im Bewegungstest abgespielt; Szenen laufen über denselben Spielrenderer.</p>
          <div class="hl-event-list">
            ${CUTSCENE_CATALOG.map((entry) => `<button type="button" data-event-story="${entry.id}">${entry.icon} ${escapeHtml(entry.title)}</button>`).join('')}
            <button type="button" data-event-upgrade="weapon_kael">Waffe · Kael</button>
            <button type="button" data-event-upgrade="weapon_mina">Waffe · Kael + Mina</button>
            <button type="button" data-event-upgrade="shop">Laden-Ausbau</button>
            <button type="button" data-event-upgrade="quarters">Quartier-Ausbau</button>
            <button type="button" data-event-upgrade="med_step">Med-Bay-Umbau</button>
            <button type="button" data-event-upgrade="ship">Schiff-Enthüllung</button>
            <button type="button" data-event-upgrade="forge_step">Schmiede-Stufe</button>
            <button type="button" data-event-upgrade="tech_step">Tech-Modul</button>
            ${[1, 2, 3, 4, 5].map((sector) => `<button type="button" data-event-approach="${sector}">Anflug S${sector}</button>`).join('')}
            <button type="button" data-event-return="extract">Rückflug · Extraktion</button>
            <button type="button" data-event-return="rescue">Rückflug · Med-Evac</button>
            <button type="button" data-event-wakeup>Aufwachen in der Koje</button>
            <button type="button" data-event-shift="open">Ladenöffnung</button>
            <button type="button" data-event-shift="close">Ladenschluss</button>
          </div>
        </div>
      </details>`;
    const bar = `
      <div class="hl-bar">
        <div class="hl-brand"><h1>HD-LABOR · ORIGINAL / STUDIEN</h1><span>Alle Ansichten bleiben auf ?hdlab</span></div>
        <details class="hl-menu" data-menu="views" ${openMenus.has('views') ? 'open' : ''}>
          <summary>Ansichten · ${scene.label}</summary>
          <div class="hl-panel-body"><div class="hl-grp" data-g="scene" aria-label="Ansichten">${SCENES.map((s) => `<button type="button" data-scene="${s.id}" class="${s.id === scene.id ? 'on' : ''}" title="${s.key ? `Taste ${s.key}` : 'Ansicht auswählen'}" aria-pressed="${s.id === scene.id}">${s.label}</button>`).join('')}</div></div>
        </details>
        ${inventoryMenu}
        <details class="hl-menu" data-menu="review" ${openMenus.has('review') ? 'open' : ''}>
          <summary>Abnahmeliste · Bewertungen und Notizen</summary>
          <div class="hl-panel-body" data-review-panel style="display:block;width:100%"></div>
        </details>
        ${cutsceneEvents}
        <details class="hl-menu" data-menu="rooms" ${openMenus.has('rooms') ? 'open' : ''}>
          <summary>Räume und Sonderzustände</summary>
          <div class="hl-panel-body">
            <label>RAUM <select data-special-kind aria-label="Raumzustand">${SPECIAL_ROOM_TYPES.map(({ id, label }) => `<option value="${id}" ${id === specialKind ? 'selected' : ''}>${label}</option>`).join('')}</select></label>
            <label>SEKTOR <select data-special-sector aria-label="Sektor" ${isBossRoom ? 'disabled' : ''}>${[1, 2, 3, 4].map((n) => `<option value="${n}" ${n === (scene.specialSector ?? 1) ? 'selected' : ''}>S${n}</option>`).join('')}</select></label>
            <button type="button" data-special-open>Raum anzeigen</button>
            <span class="hl-move-note">Heilquelle, Käfigzustände, Geheimabgrund, Rift und beide leeren Bossräume.</span>
          </div>
        </details>
        <details class="hl-menu" data-menu="tools" ${openMenus.has('tools') ? 'open' : ''}>
          <summary>Vergleich und Zoom</summary>
          <div class="hl-panel-body">
            <div class="hl-grp" data-g="mode">
              <button type="button" data-mode="old" class="${mode === 'old' ? 'on' : ''}" title="Taste A" ${movementEnabled ? 'disabled' : ''}>ORIGINAL</button>
              <button type="button" data-mode="new" class="${mode === 'new' ? 'on' : ''}" title="Taste N" ${movementEnabled ? 'disabled' : ''}>STUDIE</button>
              <button type="button" data-mode="split" class="${mode === 'split' ? 'on' : ''}" title="Taste S" ${movementEnabled ? 'disabled' : ''}>Schieber</button>
              <button type="button" data-mode="blink" class="${mode === 'blink' ? 'on' : ''}" title="Taste B" ${movementEnabled ? 'disabled' : ''}>Blinken</button>
            </div>
            <div class="hl-grp" data-g="zoom" aria-label="Bildgröße">
              ${[1, 2, 4].map((z) => `<button type="button" data-zoom="${z}" class="${z === zoom ? 'on' : ''}" aria-pressed="${z === zoom}" title="${z === 1 ? 'Gesamtes Bild größtmöglich einpassen' : `${z}× vergrößern; bei Bedarf scrollen`}">${z === 1 ? 'Einpassen' : `${z}×`}</button>`).join('')}
              <button type="button" data-zoom="native" class="${zoom === 'native' ? 'on' : ''}" aria-pressed="${zoom === 'native'}" title="Sichtbare Grafik in tatsächlicher Pixelauflösung anzeigen">Pixel 1:1</button>
              <label><input type="checkbox" data-crisp ${crisp ? 'checked' : ''}> Studie pixel-scharf</label>
            </div>
            <button type="button" data-movement-toggle class="${movementEnabled ? 'on' : ''}" ${scene.kind !== 'bg' || scene.movementCapable === false ? 'disabled' : ''}>${movementEnabled ? 'Bewegungstest beenden' : 'Astronaut bewegen'}</button>
          </div>
        </details>
        <details class="hl-menu" data-menu="movement" ${openMenus.has('movement') ? 'open' : ''}>
          <summary>Bewegungstest · ${movementEnabled ? 'aktiv' : 'aus'}</summary>
          <div class="hl-panel-body">
            <p class="hl-move-note">${movementEnabled ? 'Karte anklicken, dann WASD oder Pfeiltasten halten. Die Studie bleibt sichtbar; Spielkollisionen und Spielstand sind deaktiviert.' : 'Aktiviere den Bewegungstest in „Vergleich und Zoom“, um die Figur im Laden oder Dungeon zu bewegen.'}</p>
            <div class="hl-dpad" role="group" aria-label="Astronaut bewegen">
              <button type="button" data-move="up" aria-label="Nach oben" ${movementEnabled ? '' : 'disabled'}>↑</button>
              <button type="button" data-move="left" aria-label="Nach links" ${movementEnabled ? '' : 'disabled'}>←</button>
              <button type="button" data-move="down" aria-label="Nach unten" ${movementEnabled ? '' : 'disabled'}>↓</button>
              <button type="button" data-move="right" aria-label="Nach rechts" ${movementEnabled ? '' : 'disabled'}>→</button>
            </div>
          </div>
        </details>
      </div>
      <div class="hl-info">
        <span><b>ORIGINAL:</b> ${scene.oldInfo}</span>
        <span><b>STUDIE:</b> ${scene.newInfo}</span>
        ${scene.runtimeUsage ? `<span><b>LAUFZEIT:</b> ${escapeHtml(scene.runtimeUsage)}</span>` : ''}
        <span><b>Dein Bildschirm:</b> ${window.innerWidth}×${window.innerHeight} CSS-px × ${dpr} = ${Math.round(window.innerWidth * dpr)}×${Math.round(window.innerHeight * dpr)} Geräte-px</span>
        ${isDoorContext ? `<div class="hl-grp">
          <span>Echte Gameplay-Türen: <b data-door-label></b></span>
          <button type="button" data-door-state="locked">Gesperrt</button>
          <button type="button" data-door-state="open">Offen</button>
          <button type="button" data-door-state="cycle">Zustände wechseln</button>
          <span>Kein Öffnungsübergang vorhanden – nur Statuswechsel und Pulslicht.</span>
        </div>` : ''}
      </div>`;
    const actor = movementEnabled && scene.kind === 'bg'
      ? `<img id="hl-player" class="hl-player" alt="Verhüllter Astronaut, Blickrichtung ${facing}" src="/art/studies/hero-direction-${facing}.png">`
      : '';
    const backgroundUrl = movementEnabled ? scene.movementBackground ?? scene.newUrl : scene.newUrl;
    const loadingPreview = scene.id === 'loading-screen'
      ? `<div class="loading-screen-content hl-loading-preview" aria-hidden="true">
          <p class="loading-screen-kicker">STARLIGHTER · FLUGKONTROLLE</p>
          <h1>Sternenkarte</h1>
          <p class="loading-screen-message">Spielgrafiken werden vorbereitet …</p>
          <div class="loading-screen-progress"><span></span></div>
          <p class="loading-screen-fallback">Falls das Ladebild fehlt, bleibt diese Meldung lesbar. Danach erscheint der vorhandene Startbildschirm.</p>
        </div>`
      : '';
    const oldLayer = scene.inventoryCategory && !scene.oldUrl.startsWith('/art/')
      ? `<div class="hl-source-card"><strong>Prozedurale Runtime-Quelle</strong><small>${escapeHtml(scene.oldInfo)}<br>${escapeHtml(scene.runtimeUsage ?? '')}</small></div>`
      : `<img class="hl-old" alt="Original: ${escapeHtml(scene.label)}" src="${scene.oldUrl}">${isDoorContext ? '<canvas class="hl-door-overlay" data-door-overlay width="1920" height="1080" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none"></canvas>' : ''}`;
    const newLayer = scene.status === 'missing'
      ? `<div class="hl-missing"><strong>Für diese Quelle fehlt noch ein Full-HD-Remaster.</strong><small>${escapeHtml(scene.runtimeUsage ?? '')}</small></div>${loadingPreview}`
      : scene.status === 'procedural'
        ? `<div class="hl-source-card"><strong>Prozedurale Runtime-Vorschau</strong><small>${escapeHtml(scene.runtimeUsage ?? '')}</small><button type="button" data-proc-preview="${escapeHtml(scene.id.replace(/^inventory-/, ''))}">Vorschau öffnen</button></div>${loadingPreview}`
      : `<img class="hl-new" alt="Neue Studie: ${escapeHtml(scene.label)}" src="${backgroundUrl}">${isDoorContext ? '<canvas class="hl-door-overlay" data-door-overlay width="1920" height="1080" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none"></canvas>' : ''}${loadingPreview}`;
    root.innerHTML = `${bar}<div class="hl-scroll"><div class="hl-stage ${scene.kind}${crisp ? ' crisp' : ''}${movementEnabled ? ' moving' : ''}" id="hl-stage" tabindex="0" aria-label="${escapeHtml(scene.label)}">
        <div class="hl-layer hl-old-layer">${oldLayer}</div><div class="hl-layer hl-new-layer">${newLayer}</div>
        <span class="hl-tag" id="hl-tag-old" style="left:6px">ORIGINAL</span><span class="hl-tag" id="hl-tag-new" style="right:6px">${scene.newTag}</span>
        ${actor}
        <div class="hl-handle" id="hl-handle"></div></div></div>
      <div class="hl-hint">Einpassen nutzt den freien Laborbereich; Pixel 1:1 zeigt die Quellauflösung, 2×/4× vergrößert Details mit Scrollen. WASD/Pfeiltasten bewegen den Astronauten; Spielstand, Spielsteuerung und Kollisionen bleiben unberührt. Alles bleibt auf ?hdlab · F11 = Vollbild.</div>`;
    layout();
    bind();
    updatePlayer();
    startMovementLoop();
    if (isDoorContext) {
      const canvases = [...root.querySelectorAll<HTMLCanvasElement>('[data-door-overlay]')];
      const animate = (time: number) => {
        if (!root.isConnected || !scene.id.startsWith('dungeon-doors-')) return;
        const locked = doorPreviewState === 'locked' ||
          (doorPreviewState === 'cycle' && Math.floor(time / 3000) % 2 === 0);
        const label = root.querySelector<HTMLElement>('[data-door-label]');
        if (label) label.textContent = locked ? 'Gesperrt' : 'Offen';
        for (const canvas of canvases) {
          const ctx = canvas.getContext('2d');
          if (!ctx) continue;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.save();
          ctx.scale(canvas.width / 480, canvas.height / 270);
          drawDungeonDoorState(ctx, DEFAULT_ROOM_BOUNDS,
            { north: true, south: true, east: true, west: true }, locked, time / 1000);
          ctx.restore();
        }
        contextAnimationRaf = window.requestAnimationFrame(animate);
      };
      contextAnimationRaf = window.requestAnimationFrame(animate);
    }
    if (mode === 'blink') blinkTimer = window.setInterval(() => { blinkNew = !blinkNew; applyMode(); }, 900);
  };

  const layout = (): void => {
    const st = root.querySelector('#hl-stage') as HTMLElement;
    const oldImage = st.querySelector<HTMLImageElement>('.hl-old');
    const newImage = st.querySelector<HTMLImageElement>('.hl-new');
    const comparisonImages = mode === 'old'
      ? [oldImage]
      : mode === 'new'
        ? [newImage]
        : [oldImage, newImage];
    const visibleImages = comparisonImages.filter((image): image is HTMLImageElement => image !== null);
    const nativeWidth = Math.max(0, ...visibleImages.map((image) => image.naturalWidth));
    const nativeHeight = Math.max(0, ...visibleImages.map((image) => image.naturalHeight));
    const setNativeImageSize = (image: HTMLImageElement): void => {
      if (!image.naturalWidth || !image.naturalHeight) return;
      image.style.inset = 'auto';
      image.style.left = '50%';
      image.style.top = '50%';
      image.style.width = `${image.naturalWidth}px`;
      image.style.height = `${image.naturalHeight}px`;
      image.style.transform = 'translate(-50%,-50%)';
    };
    if (zoom === 'native') {
      visibleImages.forEach((image) => {
        if (image.complete || image.dataset.nativeSizeWatch) return;
        image.dataset.nativeSizeWatch = 'true';
        const recalculate = (): void => {
          image.removeEventListener('load', recalculate);
          image.removeEventListener('error', recalculate);
          delete image.dataset.nativeSizeWatch;
          if (zoom === 'native' && document.getElementById('hl-stage') === st) {
            window.requestAnimationFrame(layout);
          }
        };
        image.addEventListener('load', recalculate, { once: true });
        image.addEventListener('error', recalculate, { once: true });
      });
    }
    if (scene.kind === 'bg') {
      const w = zoom === 'native' ? nativeWidth || fitWidth() : fitWidth() * zoom;
      st.style.width = `${w}px`;
      st.style.height = `${(w * 9) / 16}px`;
      if (zoom === 'native') visibleImages.forEach(setNativeImageSize);
    } else {
      const h = zoom === 'native'
        ? nativeHeight || spriteH || autoSpriteHeight()
        : (spriteH || autoSpriteHeight()) * zoom;
      const a = (scene.id === 'hero' ? 48 / 56 : 52 / 54);
      st.style.height = `${Math.max(h * 1.4, 140)}px`;
      st.style.width = `${Math.max(h * 1.4 * a * 1.6, 240)}px`;
      // Figur in Spielgröße: Bildhöhe = h, mittig
      if (zoom === 'native') visibleImages.forEach(setNativeImageSize);
      else {
        st.querySelectorAll('img').forEach((im) => {
          const e = im as HTMLElement;
          e.style.inset = 'auto';
          e.style.left = '50%';
          e.style.top = '50%';
          e.style.height = `${h}px`;
          e.style.width = 'auto';
          e.style.transform = 'translate(-50%,-50%)';
        });
      }
    }
    applyMode();
  };

  const applyMode = (): void => {
    const st = root.querySelector('#hl-stage') as HTMLElement | null;
    if (!st) return;
    const oldI = st.querySelector('.hl-old-layer') as HTMLElement;
    const newI = st.querySelector('.hl-new-layer') as HTMLElement;
    const handle = st.querySelector('#hl-handle') as HTMLElement;
    const tOld = st.querySelector('#hl-tag-old') as HTMLElement;
    const tNew = st.querySelector('#hl-tag-new') as HTMLElement;
    oldI.style.visibility = 'visible';
    newI.style.visibility = 'visible';
    oldI.style.clipPath = '';
    newI.style.clipPath = '';
    handle.style.display = 'none';
    tOld.style.display = 'block';
    tNew.style.display = 'block';
    if (movementEnabled && scene.kind === 'bg') {
      oldI.style.visibility = 'hidden';
      tOld.style.display = 'none';
      return;
    }
    if (mode === 'old') { newI.style.visibility = 'hidden'; tNew.style.display = 'none'; }
    else if (mode === 'new') { oldI.style.visibility = 'hidden'; tOld.style.display = 'none'; }
    else if (mode === 'blink') {
      if (blinkNew) { oldI.style.visibility = 'hidden'; tOld.style.display = 'none'; } else { newI.style.visibility = 'hidden'; tNew.style.display = 'none'; }
    } else {
      oldI.style.clipPath = `inset(0 ${(1 - split) * 100}% 0 0)`;
      newI.style.clipPath = `inset(0 0 0 ${split * 100}%)`;
      handle.style.display = 'block';
      handle.style.left = `${split * 100}%`;
    }
  };

  const bind = (): void => {
    root.querySelectorAll<HTMLDetailsElement>('details[data-menu]').forEach((details) => {
      details.addEventListener('toggle', () => {
        const name = details.dataset.menu;
        if (!name) return;
        if (details.open) openMenus.add(name);
        else openMenus.delete(name);
        window.requestAnimationFrame(layout);
      });
    });
    root.querySelectorAll<HTMLElement>('[data-scene]').forEach((button) => button.addEventListener('click', () => {
      const selected = SCENES.find((candidate) => candidate.id === button.dataset.scene);
      if (!selected) return;
      scene = selected;
      if ((scene.kind === 'sprite' || scene.movementCapable === false) && movementEnabled) {
        movementEnabled = false;
        movementHeld.clear();
        if (movementRaf) window.cancelAnimationFrame(movementRaf);
        movementRaf = 0;
      }
      render();
    }));
    const reviewPanel = root.querySelector<HTMLElement>('[data-review-panel]')!;
    mountHdReview(reviewPanel, REVIEW_SOURCE_ENTRIES, reviewFocusId, (id, focusId) => {
      if (focusId) reviewFocusId = REVIEW_ID_BY_ALIAS.get(focusId) ?? focusId;
      const selected = ALL_SCENES.find((item) => item.id === id);
      if (!selected) return;
      if (!selected.contextOnly && !focusId) reviewFocusId = REVIEW_ID_BY_ALIAS.get(id) ?? id;
      reviewContextSceneId = focusId && id !== focusId ? id : null;
      scene = selected;
      if (movementEnabled) setMovement(false);
      else render();
    }, () => {
      const events = root.querySelector<HTMLDetailsElement>('details[data-menu="events"]');
      if (events) {
        events.open = true;
        events.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }, reviewUi);
    root.querySelectorAll<HTMLButtonElement>('[data-door-state]').forEach((button) =>
      button.addEventListener('click', () => {
        doorPreviewState = button.dataset.doorState as typeof doorPreviewState;
      }),
    );
    root.querySelectorAll<HTMLButtonElement>('[data-inventory-id]').forEach((button) =>
      button.addEventListener('click', () => {
        const selected = INVENTORY_SCENES.find((candidate) =>
          candidate.id === `inventory-${button.dataset.inventoryId}`,
        );
        if (!selected) return;
        const canonicalId = REVIEW_ID_BY_ALIAS.get(selected.id) ?? selected.id;
        reviewFocusId = canonicalId;
        scene = ALL_SCENES.find((candidate) => candidate.id === canonicalId) ?? selected;
        if (movementEnabled) setMovement(false);
        else render();
      }),
    );
    root.querySelector<HTMLInputElement>('[data-inventory-search]')?.addEventListener('input', (event) => {
      const query = (event.target as HTMLInputElement).value.trim().toLocaleLowerCase();
      root.querySelectorAll<HTMLElement>('.hl-catalog details').forEach((category) => {
        const buttons = [...category.querySelectorAll<HTMLButtonElement>('[data-inventory-id]')];
        let visible = 0;
        for (const button of buttons) {
          const entry = INVENTORY.find((item) => item.id === button.dataset.inventoryId);
          const matches = !query || `${entry?.label ?? ''} ${entry?.source ?? ''} ${entry?.runtimeUsage ?? ''}`
            .toLocaleLowerCase()
            .includes(query);
          button.hidden = !matches;
          if (matches) visible += 1;
        }
        category.hidden = visible === 0;
      });
    });
    const playAndRevealLab = (action: (() => void) | undefined): void => {
      if (!action) return;
      root.style.display = 'none';
      if (eventPollTimer) window.clearInterval(eventPollTimer);
      let sawPlayback = false;
      const startedAt = performance.now();
      action();
      eventPollTimer = window.setInterval(() => {
        const active = host.isCutsceneActive?.() ?? false;
        if (active) sawPlayback = true;
        if ((sawPlayback && !active) || (!sawPlayback && performance.now() - startedAt > 1800)) {
          window.clearInterval(eventPollTimer);
          eventPollTimer = 0;
          if (root.isConnected) root.style.display = 'flex';
        }
      }, 120);
    };
    const showLabPreview = (sceneId: string, withMovement = false): void => {
      const preview = ALL_SCENES.find((candidate) => candidate.id === sceneId);
      if (!preview) return;
      setMovement(false);
      scene = preview;
      mode = 'new';
      render();
      if (withMovement) setMovement(true);
    };
    root.querySelectorAll<HTMLButtonElement>('[data-proc-preview]').forEach((button) =>
      button.addEventListener('click', () => {
        const id = button.dataset.procPreview;
        if (!id) return;
        if (id === 'procedural-dungeon-tiles') {
          showLabPreview('dungeon-map');
        } else if (id === 'procedural-room-effects') {
          showLabPreview('special-rift-s1');
        } else if (id === 'procedural-loading-ui') {
          showLabPreview('loading-screen');
        } else if (id === 'procedural-player-walk' || id === 'procedural-player-effects') {
          showLabPreview('shop-player', true);
        } else if (id === 'procedural-story-panels') {
          playAndRevealLab(() => host.replayCutscene?.('intro_arrival'));
        } else if (id === 'procedural-rescue-scenes') {
          playAndRevealLab(() => host.replayCutscene?.('rescue_mina'));
        } else if (id === 'procedural-upgrade-scenes') {
          playAndRevealLab(() => host.playUpgradeCutscene?.({
            kind: 'shop',
            title: 'ASTRO-BARTER AUSBAU',
            subtitle: 'Stufe II · Vorschau',
            accent: '#fbbf24',
            major: true,
            room: 'shop',
            fromTier: 0,
            toTier: 1,
          }));
        } else if (id === 'procedural-travel-scenes') {
          playAndRevealLab(() => host.playApproach?.(1));
        } else if (id === 'procedural-shop-shift') {
          playAndRevealLab(() => host.playShift?.('open'));
        } else {
          const cleanup = host.previewProcedural?.(id);
          if (!cleanup) return;
          root.style.display = 'none';
          window.setTimeout(() => {
            cleanup();
            if (root.isConnected) {
              root.style.display = 'flex';
              render();
            }
          }, 5000);
        }
      }),
    );
    root.querySelectorAll<HTMLButtonElement>('[data-event-story]').forEach((button) =>
      button.addEventListener('click', () =>
        playAndRevealLab(() => host.replayCutscene?.(button.dataset.eventStory as ReplayableCutsceneId)),
      ),
    );
    root.querySelectorAll<HTMLButtonElement>('[data-event-upgrade]').forEach((button) =>
      button.addEventListener('click', () => {
        const type = button.dataset.eventUpgrade;
        const upgrades: Record<string, UpgradeCutsceneConfig> = {
          weapon_kael: {
            kind: 'weapon',
            title: 'PLASMA-KLINGE',
            subtitle: 'Neu geschmiedet · Vorschau',
            accent: '#38e8d4',
            major: true,
            minaPresent: false,
            building: 'forge',
            fromTier: 0,
            toTier: 1,
          },
          weapon_mina: {
            kind: 'weapon',
            title: 'SONNEN-HAMMER',
            subtitle: 'Gemeinsam geschmiedet · Vorschau',
            accent: '#fb923c',
            major: true,
            minaPresent: true,
            building: 'forge',
            fromTier: 1,
            toTier: 2,
          },
          shop: {
            kind: 'shop',
            title: 'ASTRO-BARTER AUSBAU',
            subtitle: 'Stufe II · Vorschau',
            accent: '#fbbf24',
            major: true,
            room: 'shop',
            fromTier: 0,
            toTier: 1,
          },
          quarters: {
            kind: 'quarters',
            title: 'QUARTIER-AUSBAU',
            subtitle: 'Stufe II · Vorschau',
            accent: '#fbbf24',
            major: true,
            room: 'backroom',
            fromTier: 0,
            toTier: 1,
          },
          med_step: {
            kind: 'tech_step',
            title: 'BIO-REGENERATION',
            subtitle: 'Med-Bay-Umbau · Vorschau',
            accent: '#34d399',
            major: true,
            building: 'med',
            fromTier: 0,
            toTier: 1,
          },
          ship: {
            kind: 'ship',
            title: 'KRISTALL-GLEITER',
            subtitle: 'Forschungsschiff · Vorschau',
            accent: '#c084fc',
            major: true,
            shipKey: 'shipCrystal',
          },
          forge_step: {
            kind: 'forge_step',
            title: 'EXO-PANZERUNG',
            subtitle: 'Schmiedestufe · Vorschau',
            accent: '#fb923c',
            major: false,
            building: 'forge',
            fromTier: 1,
            toTier: 1,
          },
          tech_step: {
            kind: 'tech_step',
            title: 'FRACHT-RUCKSACK',
            subtitle: 'Tech-Modul · Vorschau',
            accent: '#38bdf8',
            major: false,
          },
        };
        const config = type ? upgrades[type] : undefined;
        if (!config) return;
        playAndRevealLab(() => host.playUpgradeCutscene?.(config));
      }),
    );
    root.querySelectorAll<HTMLButtonElement>('[data-event-approach]').forEach((button) =>
      button.addEventListener('click', () =>
        playAndRevealLab(() => host.playApproach?.(Number(button.dataset.eventApproach) as SectorId)),
      ),
    );
    root.querySelectorAll<HTMLButtonElement>('[data-event-return]').forEach((button) =>
      button.addEventListener('click', () =>
        playAndRevealLab(() => host.playReturn?.(button.dataset.eventReturn === 'rescue' ? 'rescue' : 'extract', 1)),
      ),
    );
    root.querySelectorAll<HTMLButtonElement>('[data-event-shift]').forEach((button) =>
      button.addEventListener('click', () =>
        playAndRevealLab(() => host.playShift?.(button.dataset.eventShift === 'close' ? 'close' : 'open')),
      ),
    );
    root.querySelector<HTMLButtonElement>('[data-event-wakeup]')?.addEventListener('click', () =>
      playAndRevealLab(() => host.playBackroomWakeup?.()),
    );
    root.querySelector<HTMLSelectElement>('[data-special-kind]')?.addEventListener('change', (event) => {
      const kind = (event.target as HTMLSelectElement).value;
      const sector = root.querySelector<HTMLSelectElement>('[data-special-sector]');
      if (sector) {
        sector.disabled = kind === 'boss_arena' || kind === 'boss_vault';
        if (sector.disabled) sector.value = '1';
      }
    });
    root.querySelector<HTMLElement>('[data-special-open]')?.addEventListener('click', () => {
      const kind = root.querySelector<HTMLSelectElement>('[data-special-kind]')?.value;
      const sector = Number(root.querySelector<HTMLSelectElement>('[data-special-sector]')?.value);
      const selectedSector = kind === 'boss_arena' || kind === 'boss_vault' ? 1 : sector;
      scene = SPECIAL_SCENES.find((candidate) => candidate.specialKind === kind && candidate.specialSector === selectedSector) ?? scene;
      render();
    });
    root.querySelectorAll<HTMLElement>('[data-mode]').forEach((button) => button.addEventListener('click', () => {
      if (movementEnabled) return;
      mode = button.dataset.mode as Mode;
      render();
    }));
    root.querySelectorAll<HTMLElement>('[data-zoom]').forEach((button) => button.addEventListener('click', () => {
      zoom = button.dataset.zoom === 'native' ? 'native' : Number(button.dataset.zoom);
      render();
    }));
    root.querySelector<HTMLInputElement>('[data-crisp]')?.addEventListener('change', (e) => { crisp = (e.target as HTMLInputElement).checked; render(); });
    root.querySelector<HTMLElement>('[data-movement-toggle]')?.addEventListener('click', () => setMovement(!movementEnabled));
    root.querySelectorAll<HTMLButtonElement>('[data-move]').forEach((button) => {
      const direction = button.dataset.move as PlayerDirection;
      const release = (): void => { movementHeld.delete(direction); };
      button.addEventListener('pointerdown', (event) => {
        if (!movementEnabled) return;
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        movementHeld.add(direction);
        startMovementLoop();
      });
      button.addEventListener('pointerup', release);
      button.addEventListener('pointercancel', release);
      button.addEventListener('lostpointercapture', release);
    });
    const st = root.querySelector('#hl-stage') as HTMLElement;
    const handle = root.querySelector('#hl-handle') as HTMLElement;
    let drag = false;
    const move = (ev: PointerEvent): void => {
      const r = st.getBoundingClientRect();
      split = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width));
      applyMode();
    };
    handle.addEventListener('pointerdown', (ev) => { drag = true; handle.setPointerCapture(ev.pointerId); ev.preventDefault(); });
    handle.addEventListener('pointermove', (ev) => { if (drag) move(ev); });
    handle.addEventListener('pointerup', () => { drag = false; });
    st.addEventListener('pointerdown', (ev) => {
      if (movementEnabled) {
        st.focus({ preventScroll: true });
        return;
      }
      if (mode === 'split' && ev.target !== handle) move(ev);
    });
  };

  window.addEventListener('keydown', (e) => {
    if (!document.getElementById('hdlab')) return;
    const k = e.key.toLowerCase();
    const target = e.target instanceof HTMLElement ? e.target : null;
    if (target?.closest('input,select,textarea,button,summary,a')) return;
    const direction = directionFromKey[k];
    if (movementEnabled && direction) {
      e.preventDefault();
      movementHeld.add(direction);
      startMovementLoop();
      return;
    }
    const nextScene = SCENES.find((candidate) => candidate.key === k);
    if (nextScene) { scene = nextScene; render(); }
    else if (k === 'a') { mode = 'old'; render(); }
    else if (k === 'n') { mode = 'new'; render(); }
    else if (k === 's') { mode = 'split'; render(); }
    else if (k === 'b') { mode = 'blink'; render(); }
  });
  window.addEventListener('keyup', (e) => {
    const direction = directionFromKey[e.key.toLowerCase()];
    if (direction) movementHeld.delete(direction);
  });
  window.addEventListener('blur', () => movementHeld.clear());
  window.addEventListener('resize', () => { if (document.getElementById('hdlab')) render(); });
  render();
  void populateArenaPreviews();
  void populateContextPreviews();
}
