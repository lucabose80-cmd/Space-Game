import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relative) => fs.readFileSync(path.join(root, relative), 'utf8');

test('?hdlab and its shoppreview alias no longer start a test interface', () => {
  const main = read('src/main.ts');
  assert.doesNotMatch(main, /startHdLab|startArchivedHdCompare|restartPlayLab|import\('\.\/dev\/hdLab'\)/);
  assert.match(main, /key\.toLowerCase\(\) === 'hdlab' \|\| key\.toLowerCase\(\) === 'shoppreview'/);
  assert.match(main, /new StarlighterGame\(\);/);
  assert.doesNotMatch(main, /initialUrl\.search\s*=\s*`?\?hdlab/);
});

test('gameplay only loads the original astronaut sprites, with no remaster walk cycles', () => {
  const loader = read('src/assets/artLoader.ts');
  assert.match(loader, /loadImage\('\/art\/sprites\/hero_down\.png'\)/);
  assert.match(loader, /loadImage\('\/art\/sprites\/hero_up\.png'\)/);
  assert.match(loader, /loadImage\('\/art\/sprites\/hero_right\.png'\)/);
  assert.match(loader, /art\.heroDown = imgToCanvas\(heroDownImg\)/);
  assert.match(loader, /art\.heroUp = imgToCanvas\(heroUpImg\)/);
  assert.match(loader, /art\.heroRight = imgToCanvas\(heroRightImg\)/);
  assert.match(loader, /art\.heroLeft = art\.heroRight \? flipCanvasHorizontal\(art\.heroRight\) : null/);
  assert.match(loader, /art\.heroWalkFrames = null/);
  assert.doesNotMatch(loader, /hero-direction-|hero-walk-/);
  for (const file of ['hero_down.png', 'hero_up.png', 'hero_right.png']) {
    assert.ok(fs.existsSync(path.join(root, 'public/art/sprites', file)), `original ${file} remains`);
  }
});

test('old lab archive and local feedback remain intact, but no new player scene is imported', () => {
  const manifest = JSON.parse(read('src/dev/legacyArtManifest.json'));
  assert.equal(manifest.assets.length, 973);
  const review = read('src/dev/hdReview.ts');
  assert.match(review, /starlighter-hdlab-review-v1/);
  assert.match(read('docs/legacy-art-archive.md'), /Archiv behalten|aufbewahrt|erhalten/i);
  assert.doesNotMatch(read('src/main.ts'), /restartPlayLab|restartArchive/);
});
