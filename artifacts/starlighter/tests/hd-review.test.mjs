import test from 'node:test';
import assert from 'node:assert/strict';
import { parseReviews, reviewReport } from '../src/dev/hdReview.ts';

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
