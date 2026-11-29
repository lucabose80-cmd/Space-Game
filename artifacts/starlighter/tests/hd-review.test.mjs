import test from 'node:test';
import assert from 'node:assert/strict';
import { parseReviews, reviewReport, reviewJson } from '../src/dev/hdReview.ts';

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
