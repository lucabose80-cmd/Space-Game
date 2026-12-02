import roomTemplatesData from '../../data/room_templates.json';
import type { DebrisKind, DoorDir, FloorMapState, FloorRoomNode, Rect, RoomKind } from './types.ts';

export interface RoomTemplateDef {
  id: string;
  label: string;
  pits: Rect[];
  /** 2.2.0: Schott-Wandsegmente (Kollision); Sprite aus data/schott.json[schott] */
  walls?: Rect[];
  schott?: string;
  enemySpawns: Array<{ x: number; y: number }>;
  crateSpawns: Array<{ x: number; y: number }>;
  debrisSpawns: Array<{ x: number; y: number; kind: DebrisKind }>;
}

const GRID_SIZE = 7;
const NAV_CELL = 16;
const NAV_COLS = 40;
const NAV_ROWS = 22;

const WALK_BOUNDS: Rect = roomTemplatesData.walkableBounds;
const TEMPLATES = roomTemplatesData.templates as Record<string, RoomTemplateDef>;

const DIRS: Array<{ dir: DoorDir; opp: DoorDir; dx: number; dy: number }> = [
  { dir: 'north', opp: 'south', dx: 0, dy: -1 },
  { dir: 'south', opp: 'north', dx: 0, dy: 1 },
  { dir: 'west', opp: 'east', dx: -1, dy: 0 },
  { dir: 'east', opp: 'west', dx: 1, dy: 0 },
];

export const DOOR_ENTRY_POINTS: Record<DoorDir, { x: number; y: number }> = {
  north: { x: 320, y: 108 },
  south: { x: 320, y: 292 },
  west: { x: 104, y: 196 },
  east: { x: 536, y: 196 },
};

const COMBAT_TEMPLATE_IDS = [
  'island_abyss',
  'grand_canyon',
  'l_chasm_wing',
  'twin_catwalks',
  'staggered_gorges',
  'scrapyard_bay',
  'void_cross',
  'sky_island',
  'slot_lanes',
  'schott_halls',
  'schott_lanes',
];

const PIT_TEMPLATE_IDS = [
  'island_abyss',
  'grand_canyon',
  'l_chasm_wing',
  'twin_catwalks',
  'staggered_gorges',
  'scrapyard_bay',
  'void_cross',
  'sky_island',
  'slot_lanes',
  'schott_halls',
  'schott_lanes',
];

export const SECTOR1_ECHO_LOGS: Array<{ title: string; body: string }> = [
  {
    title: 'ECHO-LOG #014 · MINA KOVACS (INGENIEURIN)',
    body: '„Sektor-1-Korvette treibt seit zwölf Zyklen ohne Antrieb. Die Wartungsdrohnen halten uns für Schrotträuber. Ich habe ein paar intakte Energiezellen im Wrack-Lager zurückgelassen — falls jemand die Schleuse aufbricht, folge dem Kryo-Signal Richtung Kernkammer."',
  },
  {
    title: 'ECHO-LOG #029 · BERGUNGSTEAM PORT SOLARIS',
    body: '„Warnung an alle Kapseln: Einige Wartungsschächte schimmern beim Betreten kurz golden auf. Darunter liegen versiegelte Unterdecks voller unberührter Frachtkisten — das Rückholseil funktioniert noch tadellos."',
  },
  {
    title: 'ECHO-LOG #041 · KORVETTEN-SCHWARZBOX',
    body: '„Bio-Sporen aus Sektor 2 sickern bereits durch Deck 3. Die Kryo-Med-Quellen sind das Letzte, was vor der Wächter-Kammer noch stabil läuft. Haltet Energie für die Schilde bereit."',
  },
];

function createMulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function keyOf(gx: number, gy: number): string {
  return `${gx}_${gy}`;
}

export function getRoomTemplate(templateId: string): RoomTemplateDef {
  return TEMPLATES[templateId] ?? TEMPLATES['open_bay']!;
}

/**
 * Mandatory Invariant 6: Tile-Grid BFS Reachability Validator.
 * Verifies that ALL active doors and ALL crate spawns in a room template are mutually reachable
 * via normal ground movement OR straight 2-tile (<= 80 px) dodge-roll leaps across pits.
 */
export function validateRoomReachability(
  template: RoomTemplateDef,
  activeDoors: DoorDir[],
): boolean {
  const blocked = new Uint8Array(NAV_COLS * NAV_ROWS);
  const pad = 4;

  for (let row = 0; row < NAV_ROWS; row++) {
    for (let col = 0; col < NAV_COLS; col++) {
      const cx = col * NAV_CELL + NAV_CELL * 0.5;
      const cy = row * NAV_CELL + NAV_CELL * 0.5;
      if (
        cx < WALK_BOUNDS.x + 6 ||
        cx > WALK_BOUNDS.x + WALK_BOUNDS.w - 6 ||
        cy < WALK_BOUNDS.y + 6 ||
        cy > WALK_BOUNDS.y + WALK_BOUNDS.h - 6
      ) {
        blocked[row * NAV_COLS + col] = 1;
        continue;
      }
      for (const pit of [...template.pits, ...(template.walls ?? [])]) {
        if (
          cx > pit.x - pad &&
          cx < pit.x + pit.w + pad &&
          cy > pit.y - pad &&
          cy < pit.y + pit.h + pad
        ) {
          blocked[row * NAV_COLS + col] = 1;
          break;
        }
      }
    }
  }

  const toCell = (x: number, y: number): number => {
    const col = Math.max(0, Math.min(NAV_COLS - 1, Math.floor(x / NAV_CELL)));
    const row = Math.max(0, Math.min(NAV_ROWS - 1, Math.floor(y / NAV_CELL)));
    return row * NAV_COLS + col;
  };

  const goals: number[] = [];
  for (const d of activeDoors) {
    const pt = DOOR_ENTRY_POINTS[d];
    goals.push(toCell(pt.x, pt.y));
  }
  for (const cr of template.crateSpawns) {
    goals.push(toCell(cr.x, cr.y));
  }
  if (goals.length === 0) return true;

  const startCell = goals[0]!;
  if (blocked[startCell] === 1) return false;

  const visited = new Uint8Array(NAV_COLS * NAV_ROWS);
  const queue: number[] = [startCell];
  visited[startCell] = 1;

  // 4-way ground steps + straight roll leaps (up to 6 cells = 96px across 80px chasms)
  const stepDirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ] as const;

  let head = 0;
  while (head < queue.length) {
    const curr = queue[head++]!;
    const cx = curr % NAV_COLS;
    const cy = Math.floor(curr / NAV_COLS);

    for (const [dx, dy] of stepDirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || nx >= NAV_COLS || ny < 0 || ny >= NAV_ROWS) continue;
      const nIdx = ny * NAV_COLS + nx;
      if (blocked[nIdx] === 0) {
        if (!visited[nIdx]) {
          visited[nIdx] = 1;
          queue.push(nIdx);
        }
      } else {
        // Attempt straight dodge-roll leap over a pit (up to 5 cells = 80 px chasm width)
        for (let jump = 2; jump <= 6; jump++) {
          const jx = cx + dx * jump;
          const jy = cy + dy * jump;
          if (jx < 0 || jx >= NAV_COLS || jy < 0 || jy >= NAV_ROWS) break;
          const jIdx = jy * NAV_COLS + jx;
          if (blocked[jIdx] === 0) {
            if (!visited[jIdx]) {
              visited[jIdx] = 1;
              queue.push(jIdx);
            }
            break;
          }
        }
      }
    }
  }

  return goals.every((g) => visited[g] === 1);
}

function buildTopology(
  rand: () => number,
  targetRooms: number,
  reservedKey: string | null = null,
): Map<string, { gx: number; gy: number; neighbors: Record<DoorDir, string | null> }> {
  const startX = 3;
  const startY = 3;
  const cells = new Map<string, { gx: number; gy: number; neighbors: Record<DoorDir, string | null> }>();

  const addCell = (gx: number, gy: number): string => {
    const id = keyOf(gx, gy);
    if (!cells.has(id)) {
      cells.set(id, {
        gx,
        gy,
        neighbors: { north: null, south: null, west: null, east: null },
      });
    }
    return id;
  };

  addCell(startX, startY);

  // Build an organic branching tree (favors 2–3 distinct branches so Boss + Camp leaves always exist cleanly!)
  let guard = 0;
  while (cells.size < targetRooms && guard < 400) {
    guard += 1;
    const keys = Array.from(cells.keys());
    // Bias slightly toward expanding newer/outer cells to reach depth >= 3 for Boss + Healing Spring
    const pickIdx = rand() < 0.65 ? Math.max(0, keys.length - 1 - Math.floor(rand() * Math.min(4, keys.length))) : Math.floor(rand() * keys.length);
    const parent = cells.get(keys[pickIdx]!)!;
    const shuffled = [...DIRS].sort(() => rand() - 0.5);

    for (const d of shuffled) {
      const nx = parent.gx + d.dx;
      const ny = parent.gy + d.dy;
      if (nx < 0 || nx >= GRID_SIZE || ny < 0 || ny >= GRID_SIZE) continue;
      const nid = keyOf(nx, ny);
      if (cells.has(nid) || nid === reservedKey) continue;

      // Avoid dense 2x2 blobs (keep crisp Moonlighter corridors + clear leaves!)
      let adjacentCount = 0;
      for (const check of DIRS) {
        if (cells.has(keyOf(nx + check.dx, ny + check.dy))) adjacentCount += 1;
      }
      if (adjacentCount > 1 && rand() < 0.88) continue;

      addCell(nx, ny);
      const child = cells.get(nid)!;
      parent.neighbors[d.dir] = nid;
      child.neighbors[d.opp] = keyOf(parent.gx, parent.gy);
      break;
    }
  }

  return cells;
}

function bfsDistancesAndParents(
  cells: Map<string, { gx: number; gy: number; neighbors: Record<DoorDir, string | null> }>,
  startId: string,
): { dist: Map<string, number>; parent: Map<string, string | null> } {
  const dist = new Map<string, number>();
  const parent = new Map<string, string | null>();
  const queue: string[] = [startId];
  dist.set(startId, 0);
  parent.set(startId, null);

  let head = 0;
  while (head < queue.length) {
    const id = queue[head++]!;
    const d = dist.get(id)!;
    const node = cells.get(id)!;
    for (const dir of DIRS) {
      const nb = node.neighbors[dir.dir];
      if (nb && !dist.has(nb)) {
        dist.set(nb, d + 1);
        parent.set(nb, id);
        queue.push(nb);
      }
    }
  }
  return { dist, parent };
}

function countDoors(neighbors: Record<DoorDir, string | null>): number {
  return (neighbors.north ? 1 : 0) + (neighbors.south ? 1 : 0) + (neighbors.west ? 1 : 0) + (neighbors.east ? 1 : 0);
}

/**
 * Generates a complete Sector-1 floor (10–14 rooms on 7x7 grid + 1–2 secret sub-decks)
 * strictly satisfying all 6 STARLIGHTER Topology Invariants.
 */
export function generateSectorFloor(sector: number, floor: number, seed: number): FloorMapState {
  const baseSeed = (seed + floor * 7919 + sector * 31337) >>> 0;

  for (let attempt = 0; attempt < 24; attempt++) {
    const attemptSeed = (baseSeed + attempt * 104729) >>> 0;
    const rand = createMulberry32(attemptSeed);
    const targetRooms = 10 + Math.floor(rand() * 5); // 10..14 rooms per floor
    const startId = keyOf(3, 3);
    // 2.1.10: ab Ebene 2 liegt westlich des Startdecks der Ankunftsgang (Lift-Schleuse) -> Zelle für den Baum reservieren
    const corridorKey = floor > 1 ? keyOf(2, 3) : null;
    const cells = buildTopology(rand, targetRooms, corridorKey);

    if (cells.size < 10) continue;

    const { dist, parent } = bfsDistancesAndParents(cells, startId);
    const allIds = Array.from(cells.keys()).filter((id) => id !== startId);

    // 1) Boss room: farthest leaf (prefer degree == 1 & dist >= 3)
    const leaves = allIds.filter((id) => countDoors(cells.get(id)!.neighbors) === 1);
    leaves.sort((a, b) => (dist.get(b) ?? 0) - (dist.get(a) ?? 0));
    const bossId = leaves[0] ?? allIds.sort((a, b) => (dist.get(b) ?? 0) - (dist.get(a) ?? 0))[0]!;
    const bossDist = dist.get(bossId) ?? 0;
    if (bossDist < 3) continue;

    // 2) Shortest path Start -> Boss for Invariant 2 (Healing Spring 1–2 rooms before Boss!)
    const pathToBoss: string[] = [];
    let cursor: string | null = bossId;
    while (cursor) {
      pathToBoss.push(cursor);
      cursor = parent.get(cursor) ?? null;
    }
    pathToBoss.reverse(); // [startId, ..., beforeBoss2, beforeBoss1, bossId]

    const healCandidates: string[] = [];
    if (pathToBoss.length >= 3) {
      const oneBefore = pathToBoss[pathToBoss.length - 2]!;
      if (oneBefore !== startId) healCandidates.push(oneBefore);
    }
    if (pathToBoss.length >= 4) {
      const twoBefore = pathToBoss[pathToBoss.length - 3]!;
      if (twoBefore !== startId) healCandidates.push(twoBefore);
    }
    if (healCandidates.length === 0) continue;
    const healId = healCandidates[Math.floor(rand() * healCandidates.length)]!;

    // 3) Invariant 1: Abandoned Wreck Camp on an enemy-free dead-end leaf (not start, not boss, not heal)
    const campLeafCandidates = leaves.filter((id) => id !== bossId && id !== healId);
    if (campLeafCandidates.length === 0) continue;
    const campId = campLeafCandidates[Math.floor(rand() * campLeafCandidates.length)]!;

    // 4) Invariant 3: ~25% Cross-Sector Teaser room on a regular combat room
    const combatIds = allIds.filter((id) => id !== bossId && id !== healId && id !== campId);
    let teaserId: string | null = null;
    if (combatIds.length > 0 && rand() < 0.25) {
      teaserId = combatIds[Math.floor(rand() * combatIds.length)]!;
    }

    // Build FloorRoomNode records & validate every room via Invariant 6 (BFS Reachability!)
    const rooms: Record<string, FloorRoomNode> = {};
    const pitCombatIds: string[] = [];

    for (const [id, cell] of cells.entries()) {
      let kind: RoomKind = 'combat';
      if (id === startId) kind = 'start';
      else if (id === bossId) kind = 'boss';
      else if (id === healId) kind = 'heal';
      else if (id === campId) kind = 'camp';
      else if (id === teaserId) kind = 'teaser';

      const activeDoors = DIRS.filter((d) => cell.neighbors[d.dir] !== null).map((d) => d.dir);

      // Special rooms use open_bay; combat/teaser rooms cycle varied pit templates with BFS validation!
      let templateId = 'open_bay';
      if (kind === 'combat' || kind === 'teaser') {
        const pool = rand() < 0.82 ? PIT_TEMPLATE_IDS : COMBAT_TEMPLATE_IDS;
        const candidateId = pool[Math.floor(rand() * pool.length)]!;
        const candTpl = getRoomTemplate(candidateId);
        templateId = validateRoomReachability(candTpl, activeDoors) ? candidateId : 'open_bay';
        if (getRoomTemplate(templateId).pits.length > 0) {
          pitCombatIds.push(id);
        }
      }

      const isBossRoomDoor: Record<DoorDir, boolean> = {
        north: cell.neighbors.north === bossId,
        south: cell.neighbors.south === bossId,
        west: cell.neighbors.west === bossId,
        east: cell.neighbors.east === bossId,
      };

      const floorPrefix = `SEKTOR ${sector} · EBENE ${floor}`;
      const label =
        kind === 'start'
          ? `${floorPrefix} · EINSTIEGSDECK`
          : kind === 'heal'
            ? `${floorPrefix} · KRYO-HEILQUELLE`
            : kind === 'camp'
              ? `${floorPrefix} · WRACK-LAGER`
              : kind === 'boss'
                ? floor === 3
                  ? `${floorPrefix} · WÄCHTER-KAMMER`
                  : `${floorPrefix} · KOMMANDODECK`
                : kind === 'teaser'
                  ? `${floorPrefix} · BIO-SPOREN-RISS`
                  : `${floorPrefix} · ${getRoomTemplate(templateId).label.toUpperCase()}`;

      rooms[id] = {
        id,
        gx: cell.gx,
        gy: cell.gy,
        kind,
        templateId,
        label,
        doors: { ...cell.neighbors },
        visited: id === startId && floor === 1,
        revealed: id === startId,
        cleared: kind === 'start' || kind === 'heal' || kind === 'camp',
        isBossRoomDoor,
        secretPitIndex: null,
        secretSubDeckId: null,
        secretDiscovered: false,
        secretShimmerTicks: 0,
        parentRoomId: null,
        returnX: 320,
        returnY: 196,
        floorTheme: kind === 'teaser' ? 'sector2_teaser' : 'sector1',
        persistedCrates: null,
        persistedProps: null,
        persistedDebris: null,
        hasLiveEnemies: kind === 'combat' || kind === 'teaser' || kind === 'boss',
        hasLootCrates: kind === 'combat' || kind === 'teaser' || kind === 'camp',
      };
    }

    // 2.1.10: Ankunftsgang (Lift am Westende, Tür nach Osten ins Startdeck) – eigener Raum außerhalb des Baums
    let corridorId: string | null = null;
    if (corridorKey) {
      corridorId = corridorKey;
      rooms[corridorId] = {
        id: corridorId, gx: 2, gy: 3, kind: 'start', landing: true, templateId: 'arrival_corridor',
        label: `SEKTOR ${sector} · EBENE ${floor} · LIFT-SCHLEUSE`,
        doors: { north: null, south: null, west: null, east: startId },
        visited: true, revealed: true, cleared: true,
        isBossRoomDoor: { north: false, south: false, west: false, east: false },
        secretPitIndex: null, secretSubDeckId: null, secretDiscovered: false, secretShimmerTicks: 0, parentRoomId: null,
        returnX: 320, returnY: 196, floorTheme: 'sector1',
        persistedCrates: null, persistedProps: null, persistedDebris: null, hasLiveEnemies: false, hasLootCrates: false,
      };
      rooms[startId]!.doors.west = corridorId;
    }

    // Reveal immediate neighbors of Start room on the tactical radar map!
    const startNode = rooms[startId]!;
    for (const d of DIRS) {
      const nb = startNode.doors[d.dir];
      if (nb && rooms[nb]) {
        rooms[nb]!.revealed = true;
      }
    }

    // 5) Invariant 5: 1–2 Secret Chasms per floor linked to playable Sub-Deck Secret Rooms!
    const secretTargetCount = Math.min(pitCombatIds.length, 1 + (rand() < 0.5 ? 1 : 0));
    const shuffledPits = [...pitCombatIds].sort(() => rand() - 0.5);
    for (let s = 0; s < secretTargetCount; s++) {
      const hostId = shuffledPits[s]!;
      const hostRoom = rooms[hostId]!;
      const tpl = getRoomTemplate(hostRoom.templateId);
      if (tpl.pits.length === 0) continue;

      const pitIdx = Math.floor(rand() * tpl.pits.length);
      const pit = tpl.pits[pitIdx]!;
      const subId = `sub_${hostId}`;

      hostRoom.secretPitIndex = pitIdx;
      hostRoom.secretSubDeckId = subId;

      // Safe return position just beside the secret pit!
      const retX = Math.max(WALK_BOUNDS.x + 20, Math.min(WALK_BOUNDS.x + WALK_BOUNDS.w - 20, pit.x > 260 ? pit.x - 24 : pit.x + pit.w + 24));
      const retY = Math.max(WALK_BOUNDS.y + 20, Math.min(WALK_BOUNDS.y + WALK_BOUNDS.h - 20, pit.y + pit.h * 0.5));

      rooms[subId] = {
        id: subId,
        gx: hostRoom.gx,
        gy: hostRoom.gy,
        kind: 'secret_subdeck',
        templateId: 'open_bay',
        label: `SEKTOR ${sector} · UNTERDECK-VERSTECK`,
        doors: { north: null, south: null, west: null, east: null },
        visited: false,
        revealed: false,
        cleared: true,
        isBossRoomDoor: { north: false, south: false, west: false, east: false },
        secretPitIndex: null,
        secretSubDeckId: null,
        secretDiscovered: true,
        secretShimmerTicks: 0,
        parentRoomId: hostId,
        returnX: retX,
        returnY: retY,
        floorTheme: 'subdeck',
        persistedCrates: null,
        persistedProps: null,
        persistedDebris: null,
        hasLiveEnemies: false,
        hasLootCrates: true,
      };
    }

    return {
      sector,
      floor,
      seed: attemptSeed,
      gridSize: GRID_SIZE,
      currentRoomId: corridorId ?? startId,
      rooms,
      transitionTicks: 0,
      transitionTotalTicks: 14,
      transitionDir: null,
      doorsLocked: false,
      doorAnimTicks: 0,
      doorAnimMode: 'none',
      enemiesClearedNotified: false,
      cryoSequence: null,
      grappleSequence: null,
      exitSequence: null,
      roomTitle: rooms[corridorId ?? startId]!.label,
      echoLog: null,
    };
  }

  // Fallback guaranteed topology (unreachable in practice, keeps TypeScript total)
  return generateSectorFloor(sector, floor, (seed + 1337) >>> 0);
}
