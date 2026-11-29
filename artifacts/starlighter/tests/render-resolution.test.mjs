import test from 'node:test';
import assert from 'node:assert/strict';
import { shopRenderScale } from '../src/engine/renderResolution.ts';

test('Full HD uses real 1920×1080 backing pixels', () => {
  assert.equal(shopRenderScale(1920, 1080), 4);
});
test('4K is supported without changing world coordinates', () => {
  assert.equal(shopRenderScale(3840, 2160), 8);
  assert.equal(shopRenderScale(1920, 1080, 2), 8);
});
test('mobile keeps its original minimum and extreme DPR stays bounded', () => {
  assert.equal(shopRenderScale(390, 219.375, 2), 2);
  assert.equal(shopRenderScale(3840, 2160, 3), 8);
});
test('non-integer viewports use stable half-step scales', () => {
  assert.equal(shopRenderScale(1900, 1068.75), 4);
  assert.equal(shopRenderScale(2560, 1440), 5.5);
});
