import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canonicalReviewId, deduplicateReviewEntries, mergeImportedReviews, migrateReviewMap,
  parseReviews, reviewReport, reviewJson,
} from '../src/dev/hdReview.ts';

test('HD review round-trips notes and rejects corrupt status data', () => {
  const saved = { 'inventory-room': { status: 'rework', note: 'Tür links zu dunkel\nBitte aufhellen.' } };
  assert.deepEqual(JSON.parse(JSON.stringify(parseReviews(JSON.stringify(saved)))), saved);
  assert.deepEqual(parseReviews(null), {});
  assert.throws(() => parseReviews('{"room":{"status":"invalid","note":""}}'));
  assert.throws(() => parseReviews('[]'));
});

test('HD report includes all entries, stable IDs, notes and unreviewed defaults', () => {
  const text = reviewReport([
    { id: 'room', label: 'Raum', category: 'Räume' },
    { id: 'ship', label: 'Schiff', category: 'Schiffe' },
  ], { room: { status: 'rework', note: 'Rampe passt nicht' } });
  assert.match(text, /Raum · Nacharbeit/);
  assert.match(text, /ID: room/);
  assert.match(text, /Rampe passt nicht/);
  assert.match(text, /Schiff · Ungeprüft/);
});

test('AI JSON includes context and asset paths and restores existing feedback losslessly', () => {
  const entries = [
    { id: 'room', label: 'Raum', category: 'Räume', original: '/art/old.png', study: '/art/studies/new.webp' },
    { id: 'ship', label: 'Schiff', category: 'Schiffe' },
  ];
  const reviews = { room: { status: 'rework', note: 'Tür aufhellen' } };
  const json = reviewJson(entries, reviews);
  const exported = JSON.parse(json);
  assert.equal(exported.entryPoint, '?hdlab');
  assert.deepEqual(exported.summary, { unreviewed: 1, good: 0, rework: 1 });
  assert.equal(exported.entries[0].study, '/art/studies/new.webp');
  assert.equal(exported.entries[0].label, 'Raum');
  assert.equal(exported.entries[0].note, 'Tür aufhellen');
  assert.equal(exported.entries[1].status, 'unreviewed');
  assert.ok(exported.agentGuide.length > 0);
  assert.deepEqual(JSON.parse(JSON.stringify(parseReviews(json))), reviews);
  assert.throws(() => parseReviews('{"format":"starlighter-hdlab-feedback","version":2,"reviews":{}}'));
  assert.throws(() => parseReviews('{"format":"starlighter-hdlab-feedback","version":1}'));
});

test('duplicate image pairs become one review while status, note and source IDs survive migration', () => {
  const sources = [
    { id: 'scene-map', label: 'Dungeonkarte', category: 'Szenen', original: '/old/map.png', study: '/hd/map.webp' },
    { id: 'asset-map', label: 'Dungeon BG', category: 'Inventar', original: '/old/map.png', study: '/hd/map.webp' },
    { id: 'crate', label: 'Truhe', category: 'Objekte', original: '/old/chest.png', study: '/hd/chest.webp' },
    { id: 'runtime', label: 'Dungeonrenderer', category: 'Runtime', original: '', study: 'src/dungeon.ts' },
  ];
  const unique = deduplicateReviewEntries(sources);
  assert.equal(unique.length, 3);
  assert.deepEqual(unique[0].aliases, ['asset-map']);
  assert.equal(canonicalReviewId(unique, 'asset-map'), 'scene-map');
  const migrated = migrateReviewMap(sources, {
    'scene-map': { status: 'rework', note: 'Türzustand prüfen' },
    'asset-map': { status: 'good', note: 'Auflösung passt' },
    crate: { status: 'unreviewed', note: 'Perspektive wirkt falsch' },
  });
  assert.equal(Object.hasOwn(migrated, 'asset-map'), false);
  assert.equal(migrated['scene-map'].status, 'rework');
  assert.match(migrated['scene-map'].note, /Türzustand prüfen/);
  assert.match(migrated['scene-map'].note, /Auflösung passt/);
  assert.equal(migrated['scene-map'].mergedFrom?.['asset-map'].status, 'good');
  assert.equal(migrated.crate.status, 'unreviewed');
  assert.equal(migrated.crate.note, 'Perspektive wirkt falsch');
});

test('identical sources and runtime-only entries are not collapsed', () => {
  const entries = deduplicateReviewEntries([
    { id: 'runtime-a', label: 'Runtime A', category: 'Runtime', original: '', study: 'src/a.ts' },
    { id: 'runtime-b', label: 'Runtime B', category: 'Runtime', original: '', study: 'src/b.ts' },
    { id: 'no-change', label: 'No change', category: 'Art', original: '/same.png', study: '/same.png' },
  ]);
  assert.equal(entries.length, 3);
});

test('re-import keeps conflicting notes once and does not undo a later manual decision', () => {
  const entries = [
    { id: 'map', label: 'Karte', category: 'Räume', original: '/old/map.png', study: '/hd/map.webp' },
  ];
  const local = { map: { status: 'good', note: 'Licht passt' } };
  const incoming = { map: { status: 'rework', note: 'Tür fehlt' } };
  const first = mergeImportedReviews(entries, local, incoming);
  assert.equal(first.map.status, 'rework');
  assert.match(first.map.note, /Licht passt/);
  assert.match(first.map.note, /Tür fehlt/);
  const again = mergeImportedReviews(entries, first, incoming);
  assert.deepEqual(JSON.parse(JSON.stringify(again)), JSON.parse(JSON.stringify(first)));
  first.map.status = 'good';
  assert.equal(mergeImportedReviews(entries, first, incoming).map.status, 'good');
});
