import test from 'node:test';
import assert from 'node:assert/strict';
import { shopRenderScale } from '../src/engine/renderResolution.ts';

test('the archived shop preview can render native Full HD and 4K buffers', () => {
  assert.equal(shopRenderScale(1920, 1080), 4);
  assert.equal(shopRenderScale(3840, 2160), 8);
  assert.equal(shopRenderScale(1920, 1080, 2), 8);
});

test('the archived preview keeps a bounded scale for mobile and extreme DPR', () => {
  assert.equal(shopRenderScale(390, 219.375, 2), 2);
  assert.equal(shopRenderScale(3840, 2160, 3), 8);
});

test('the archived preview uses stable half-step scales', () => {
  assert.equal(shopRenderScale(1900, 1068.75), 4);
  assert.equal(shopRenderScale(2560, 1440), 5.5);
});
