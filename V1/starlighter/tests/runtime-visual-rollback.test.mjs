import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relative) => fs.readFileSync(path.join(root, relative), 'utf8');

test('the normal game keeps the original fixed render scale and title flow', () => {
  const main = read('src/main.ts');
  assert.match(main, /this\.ctx\.setTransform\(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0\)/);
  assert.doesNotMatch(main, /shopRenderScale|StartupLoadingScreen|loading-screen/);
  assert.match(main, /key\.toLowerCase\(\) === 'hdlab' \|\| key\.toLowerCase\(\) === 'shoppreview'/);
});

test('the normal shop no longer adds the PC-redesign light and vignette overlays', () => {
  const shop = read('src/scenes/ShopScene.ts');
  assert.doesNotMatch(shop, /this\.renderAmbientDepth\(ctx/);
  assert.doesNotMatch(shop, /this\.renderEdgeVignette\(ctx/);
  assert.doesNotMatch(shop, /private renderAmbientDepth|private renderEdgeVignette/);
});

test('the startup loading artwork is not mounted or styled in the main game', () => {
  assert.doesNotMatch(read('index.html'), /id="loading-screen"/);
  assert.doesNotMatch(read('src/style.css'), /#loading-screen|loading-screen-fullhd\.webp/);
  assert.ok(fs.existsSync(path.join(root, 'public/art/studies/loading-screen-fullhd.webp')));
});
