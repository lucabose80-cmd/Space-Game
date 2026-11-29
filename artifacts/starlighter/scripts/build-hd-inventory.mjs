import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const artRoot = path.join(root, 'public/art');
const sourceRoot = path.join(root, 'src');
const output = path.join(sourceRoot, 'dev/hdAssetInventory.json');

const studyBySource = {
  'shop_bg.png': 'studies/shop-fullhd.webp',
  'shop_bg_t2.png': 'studies/main-shop-tier2-fullhd.webp',
  'shop_bg_t3.png': 'studies/main-shop-tier3-fullhd.webp',
  'backroom_bg.png': 'studies/captains-quarters-tier2-fullhd.webp',
  'backroom_bg_t3.png': 'studies/captains-quarters-tier3-fullhd.webp',
  'hub_bg.png': 'studies/port-solaris-fullhd.webp',
  'hangar_bg.png': 'studies/spaceport-fullhd.webp',
  'market_terrace_bg.png': 'studies/market-terrace-fullhd.webp',
  'dungeon_bg.png': 'studies/dungeon-fullhd.webp',
  'dungeon_bg_s2.png': 'studies/dungeon-s2-fullhd.webp',
  'dungeon_bg_s3.png': 'studies/dungeon-s3-fullhd.webp',
  'dungeon_bg_s4.png': 'studies/dungeon-s4-fullhd.webp',
  'dungeon_bg_spiral.png': 'studies/dungeon-spiral-fullhd.webp',
  'hero_down.png': 'studies/hero-direction-down.png',
  'hero_up.png': 'studies/hero-direction-up.png',
  'hero_right.png': 'studies/hero-direction-right.png',
  'prop_salebox.png': 'studies/props/sale-box-detail.png',
  'chest_closed.png': 'studies/props/chest-closed-detail.png',
  'chest_open.png': 'studies/props/chest-open-detail.png',
  'cell_open_s1.png': 'studies/special-room-cell_open-s1-fullhd.webp',
  'cell_open_s2.png': 'studies/special-room-cell_open-s2-fullhd.webp',
  'cell_open_s3.png': 'studies/special-room-cell_open-s3-fullhd.webp',
  'cell_open_s4.png': 'studies/special-room-cell_open-s4-fullhd.webp',
  'cell_s1.png': 'studies/special-room-cell-s1-fullhd.webp',
  'cell_s2.png': 'studies/special-room-cell-s2-fullhd.webp',
  'cell_s3.png': 'studies/special-room-cell-s3-fullhd.webp',
  'cell_s4.png': 'studies/special-room-cell-s4-fullhd.webp',
  'spring_s1.png': 'studies/special-room-spring-s1-fullhd.webp',
  'spring_s2.png': 'studies/special-room-spring-s2-fullhd.webp',
  'spring_s3.png': 'studies/special-room-spring-s3-fullhd.webp',
  'spring_s4.png': 'studies/special-room-spring-s4-fullhd.webp',
  'cutscene_bg_s1.png': 'studies/generated/cutscene-sector-1-1920x1080.webp',
  'cutscene_bg_s2.png': 'studies/generated/cutscene-sector-2-1920x1080.webp',
  'cutscene_bg_s3.png': 'studies/generated/cutscene-sector-3-1920x1080.webp',
  'cutscene_bg_s4.png': 'studies/generated/cutscene-sector-4-1920x1080.webp',
  'cutscene_bg_s5.png': 'studies/generated/cutscene-sector-5-1920x1080.webp',
  'cutscene_bg_solaris.png': 'studies/generated/cutscene-solaris-1920x1080.webp',
  'cutscene_bg_solaris_g1.png': 'studies/generated/cutscene-solaris-g1-1920x1080.webp',
  'cutscene_bg_solaris_g2.png': 'studies/generated/cutscene-solaris-g2-1920x1080.webp',
  'cutscene_intro_1.png': 'studies/generated/cutscene-intro-1-1920x1080.webp',
  'cutscene_intro_2.png': 'studies/generated/cutscene-intro-2-1920x1080.webp',
  'cutscene_intro_3.png': 'studies/generated/cutscene-intro-3-1920x1080.webp',
  'cutscene_intro_4.png': 'studies/generated/cutscene-intro-4-1920x1080.webp',
  'cutscene_story_gate5.png': 'studies/generated/cutscene-story-gate5-1920x1080.webp',
  'cutscene_story_omega.png': 'studies/generated/cutscene-story-omega-1920x1080.webp',
  'title_bg.png': 'studies/generated/title-background-1920x1080.webp',
  'backroom_bg_t1.png': 'studies/generated/backroom-tier1-1920x1080.webp',
  'pedestal.png': 'studies/generated/ui/pedestal-320.webp',
  'arena_leviathan_bg.png': 'studies/generated/arena-leviathan-bg-1920x1080.webp',
  'arena_leviathan_vault.png': 'studies/generated/arena-leviathan-vault-1920x1080.webp',
  'arena_leviathan_wall.png': 'studies/generated/arena-leviathan-wall-1920x270.webp',
};

const proceduralVisuals = [
  ['procedural-dungeon-tiles', 'Dungeonböden, Wände und Licht', 'src/dungeon/dungeonRenderer.ts; src/world/dungeonGen.ts'],
  ['procedural-room-effects', 'Raummechaniken und Sonderzustände', 'src/dungeon/roomMechanicsRenderer.ts; src/dungeon/specialRooms.ts'],
  ['procedural-player-effects', 'Spieler-Schatten, Treffer- und Bewegungslichter', 'src/assets/pixelArt.ts; src/dungeon/dungeonRenderer.ts'],
  ['procedural-player-walk', 'Originale Spieler-Laufzyklen und HD-Animationsframes', 'src/assets/sprites.ts; src/assets/artLoader.ts; public/art/studies/hero-walk-*.png'],
  ['procedural-shop-effects', 'Ladenlicht, Partikel und Kunden-Emotes', 'src/scenes/ShopScene.ts'],
  ['procedural-hub-evolution', 'Port-Solaris-Gebäude und Ausbau-Patches', 'src/scenes/hubEvolution.ts; src/data/hubBuildings.ts'],
  ['procedural-station-traffic', 'Animierter Hafenverkehr', 'src/scenes/stationTraffic.ts'],
  ['procedural-title-parallax', 'Startbildschirm-Parallaxe und Sternenfelder', 'src/scenes/TitleBackdrop.ts'],
  ['procedural-ui', 'HUD, Menüs, Dialoge und UI-Symbole', 'src/ui/UIManager.ts; src/ui/TitleScreen.ts'],
  ['procedural-story-panels', 'Story- und Intro-Panelanimationen', 'src/scenes/StoryPanelCutscene.ts; src/data/story/storyScenes.ts'],
  ['procedural-upgrade-scenes', 'Upgrade- und Gebäude-Enthüllungen', 'src/scenes/UpgradeCutsceneOverlay.ts; src/scenes/HubCutsceneOverlay.ts'],
  ['procedural-rescue-scenes', 'Crew-Rettungs-, Drop-Pod- und Med-Evac-Animationen', 'src/scenes/CompanionRescueCutscene.ts; src/dungeon/dungeonCutscene.ts'],
  ['procedural-travel-scenes', 'Sektoranflug, Rückkehr und Schiffsanimationen', 'src/scenes/SectorApproachCutscene.ts; src/scenes/SectorReturnCutscene.ts; src/scenes/HangarScene.ts'],
  ['procedural-shop-shift', 'Ladenöffnung und Ladenschluss', 'src/scenes/ShopShiftCutscene.ts'],
  ['procedural-loading-ui', 'Ladebalken und Ladezustände', 'src/ui/StartupLoadingScreen.ts'],
];

function walk(directory, prefix = '') {
  return readdir(directory, { withFileTypes: true }).then(async (entries) => {
    const files = [];
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      const relative = path.posix.join(prefix, entry.name);
      if (entry.isDirectory()) files.push(...await walk(path.join(directory, entry.name), relative));
      else files.push(relative);
    }
    return files;
  });
}

function getDimensions(buffer) {
  if (buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
    return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  }
  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') {
    const kind = buffer.toString('ascii', 12, 16);
    if (kind === 'VP8X') {
      return {
        width: 1 + buffer.readUIntLE(24, 3),
        height: 1 + buffer.readUIntLE(27, 3),
      };
    }
    if (kind === 'VP8L') {
      const a = buffer[21], b = buffer[22], c = buffer[23], d = buffer[24];
      return {
        width: 1 + a + ((b & 0x3f) << 8),
        height: 1 + (b >> 6) + (c << 2) + ((d & 0x0f) << 10),
      };
    }
    if (kind === 'VP8 ') {
      return {
        width: buffer.readUInt16LE(26) & 0x3fff,
        height: buffer.readUInt16LE(28) & 0x3fff,
      };
    }
  }
  return { width: null, height: null };
}

function labelFor(file) {
  return path.basename(file, path.extname(file))
    .replaceAll('_', ' ')
    .replaceAll('-', ' ')
    .replace(/\b(bg|npc|prop|s)(\d)\b/gi, '$1 $2')
    .replace(/\s+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function categoryFor(file) {
  const name = path.basename(file).toLowerCase();
  if (file.startsWith('rooms/')) return 'Dungeon-Sonderräume';
  if (!file.includes('/')) return 'Orte und Hintergründe';
  if (name.startsWith('cutscene_') || name.startsWith('title_')) return 'Intro und Story';
  if (name.startsWith('ship_') || name.startsWith('traffic_ship_')) return 'Schiffe und Hafenverkehr';
  if (name.startsWith('hero_') || name.startsWith('npc_') || name.startsWith('cust_') || name.startsWith('bot_')) return 'Spieler, Crew und NPCs';
  if (name.startsWith('item_') || name.startsWith('weapon_')) return 'Items und Ausrüstung';
  if (name.startsWith('prop_') || name.startsWith('chest_') || name.startsWith('pod_') || name.startsWith('vitrine_') || name.startsWith('market_')) return 'Gebäude und Objekte';
  if (name.startsWith('arena_leviathan_bg') || name.startsWith('arena_leviathan_wall') || name.startsWith('arena_leviathan_vault')) return 'Dungeon-Arenen';
  return 'Effekte und UI';
}

function isDeferred(file) {
  const normalized = file.toLowerCase();
  const name = path.basename(normalized);
  return normalized.startsWith('rigs/') ||
    /(^|\/)(enemy|boss)[-_]/.test(normalized) ||
    /^enemy[-_]/.test(name) ||
    /^boss(?:[-_].*)?\./.test(name) ||
    ['slime.png', 'drone.png', 'turret_0.png', 'turret_1.png'].includes(name) ||
    normalized.startsWith('sprites/arena_leviathan_') &&
      !/(?:_bg|_wall|_vault)\.png$/.test(normalized);
}

async function deferredCategoryFor(file) {
  if (file.startsWith('rigs/')) {
    const rigId = file.split('/')[1];
    const definitionPath = path.join(root, 'src/data/rigs', `${rigId}.json`);
    try {
      const rig = JSON.parse(await readFile(definitionPath, 'utf8'));
      return String(rig.kind).includes('boss')
        ? 'Boss-Sprites, Rigs und Effekte'
        : 'Gegner-Sprites, Rigs und Effekte';
    } catch {
      return rigId.includes('boss')
        ? 'Boss-Sprites, Rigs und Effekte'
        : 'Gegner-Sprites, Rigs und Effekte';
    }
  }
  return /(^|\/)boss(?:[-_].*)?\.|boss[-_]|arena_leviathan_/i.test(file)
    ? 'Boss-Sprites, Rigs und Effekte'
    : 'Gegner-Sprites, Rigs und Effekte';
}

const sources = await walk(artRoot);
const sourceDocuments = await Promise.all((await walk(sourceRoot))
  .filter((file) => /\.(ts|tsx|css)$/.test(file))
  .map(async (file) => ({ file, content: await readFile(path.join(sourceRoot, file), 'utf8') })));

function runtimeUsageFor(file) {
  const basename = path.basename(file);
  const stem = path.basename(file, path.extname(file));
  if (basename === 'dungeon_bg_spiral.png') {
    return 'Archiviert: optionale Karte, derzeit nur im ?hdlab erreichbar.';
  }
  const references = sourceDocuments
    .filter(({ file: sourceFile, content }) => !sourceFile.startsWith('dev/') &&
      (content.includes(basename) || content.toLowerCase().includes(stem.toLowerCase())))
    .map(({ file: sourceFile }) => `src/${sourceFile}`)
    .slice(0, 5);
  if (references.length) return `Runtime: ${references.join(', ')}`;
  if (file.startsWith('rooms/')) {
    return 'Runtime: src/assets/artLoader.ts (Sonderraum-Assetregister), src/dungeon/specialRooms.ts (Raum-Renderer)';
  }
  if (/^sprites\/item_/.test(file)) {
    return 'Runtime: src/assets/artLoader.ts (ITEMS-Assetmap), src/ui/UIManager.ts (Inventar-Icons)';
  }
  return 'Runtime-Zuordnung offen';
}

const productionImages = sources.filter((file) =>
  /\.(png|webp|jpe?g)$/i.test(file) && !file.startsWith('studies/') && !file.startsWith('hdtest/'),
);
const assets = [];
const deferred = [];

for (const file of productionImages) {
  const fullPath = path.join(artRoot, file);
  const { width, height } = getDimensions(await readFile(fullPath));
  const sourceUrl = `/art/${file}`;
  const basename = path.basename(file);
  const generatedSprite = /^(item|weapon|npc|bot|cust|hero|ship|traffic|prop|market|pod|vitrine|hub|cutscene|title)_(.+)\.png$/i.exec(basename);
  const generatedFolder = generatedSprite && ['item', 'weapon'].includes(generatedSprite[1])
    ? 'items'
    : generatedSprite && ['ship', 'traffic'].includes(generatedSprite[1])
      ? 'ships'
      : generatedSprite && ['prop', 'market', 'pod', 'vitrine'].includes(generatedSprite[1])
        ? 'objects'
        : generatedSprite && generatedSprite[1] === 'hub'
          ? 'ui'
        : generatedSprite && ['cutscene', 'title'].includes(generatedSprite[1])
          ? 'story'
      : 'characters';
  const studyFile = studyBySource[basename] ??
    (generatedSprite
      ? `studies/generated/${generatedFolder}/${generatedSprite[1]}-${['item', 'weapon'].includes(generatedSprite[1])
        ? generatedSprite[2].replaceAll('_', '-')
        : generatedSprite[2]}-320.webp`
      : null);
  const studyPath = studyFile ? path.join(artRoot, studyFile) : null;
  let remasterData = null;
  if (studyPath) {
    try {
      remasterData = await readFile(studyPath);
    } catch {}
  }
  const remasterUrl = remasterData ? `/art/${studyFile}` : null;
  const remasterDimensions = remasterData
    ? getDimensions(remasterData)
    : { width: null, height: null };
  const entry = {
    id: `asset-${file.replace(/[^a-z0-9]+/gi, '-').replace(/-$/, '').toLowerCase()}`,
    label: labelFor(file),
    category: categoryFor(file),
    source: sourceUrl,
    sourceSize: width && height ? `${width}×${height}` : 'Größe unbekannt',
    width,
    height,
    remaster: remasterUrl,
    remasterSize: remasterDimensions.width && remasterDimensions.height
      ? `${remasterDimensions.width}×${remasterDimensions.height}`
      : null,
    status: remasterUrl ? 'study' : 'missing',
    runtimeUsage: runtimeUsageFor(file),
    labEntry: `?hdlab · ${file}`,
  };
  if (isDeferred(file)) {
    deferred.push({
      ...entry,
      category: await deferredCategoryFor(file),
      status: 'deferred',
    });
  } else assets.push(entry);
}

for (const [id, label, runtimeUsage] of proceduralVisuals) {
  assets.push({
    id,
    label,
    category: 'Prozedurale Szenen und Animationen',
    source: runtimeUsage,
    sourceSize: 'Prozedural / Canvas / DOM',
    width: null,
    height: null,
    remaster: null,
    status: 'procedural',
    runtimeUsage,
    labEntry: `?hdlab · ${id}`,
  });
}

assets.sort((a, b) => a.category.localeCompare(b.category) || a.label.localeCompare(b.label));
deferred.sort((a, b) => a.label.localeCompare(b.label));
await writeFile(output, `${JSON.stringify({
  generatedFrom: 'public/art production files and src renderer references',
  sourceStandards: {
    backgrounds: '1920×1080 detail source; native aspect ratio; no CSS/canvas enlargement as remaster',
    pixelArt: 'transparent PNG with crisp source pixels, retaining intended in-game scale',
    statusValues: ['study', 'procedural', 'missing', 'deferred'],
  },
  assets,
  deferredCategories: [
    ...[...new Set(deferred.map((item) => item.category))]
      .sort()
      .map((category) => ({
        category: `${category} · zurückgestellt`,
        count: deferred.filter((item) => item.category === category).length,
      })),
  ],
  deferred,
}, null, 2)}\n`);
console.log(`Generated ${assets.length} in-scope entries (${assets.filter((item) => item.status === 'study').length} with existing studies) and ${deferred.length} deferred enemy/boss files.`);
