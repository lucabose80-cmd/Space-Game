import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relative) => fs.readFileSync(path.join(root, relative), 'utf8');

test('?newgame loads the art-only preview before the main game', () => {
  const bootstrap = read('src/bootstrap.ts');
  assert.match(read('index.html'), /src="\/src\/bootstrap\.ts"/);
  assert.match(bootstrap, /url\.searchParams\.has\('newgame'\)/);
  assert.match(bootstrap, /import\('\.\/dev\/newGamePreview'\)/);
  assert.match(bootstrap, /else\s*\{\s*void import\('\.\/main'\);/);
  assert.doesNotMatch(read('src/main.ts'), /newGamePreview/);

  const preview = read('src/dev/newGamePreview.ts');
  assert.doesNotMatch(preview, /GameState|firebaseService|galacticNetwork|localStorage/);
  assert.match(preview, /const ART_WIDTH = 1920/);
  assert.match(preview, /const ART_HEIGHT = 1080/);
  assert.match(preview, /start-shop-fullhd\.webp/);
  assert.match(preview, /loadAnimation/);
  assert.doesNotMatch(preview, /player-idle\.png/);
  assert.match(preview, /data-testid="button-newgame-fullscreen"/);
});

test('new-game art is isolated from production assets and includes an alpha sprite', () => {
  const background = path.join(root, 'public/art/newgame/start-shop-fullhd.webp');
  const spritePath = path.join(root, 'public/art/newgame/player-idle.png');
  const sourcePath = path.join(root, 'public/art/newgame/player-idle-source.png');

  assert.ok(fs.existsSync(background));
  assert.ok(fs.existsSync(sourcePath));
  const sprite = fs.readFileSync(spritePath);
  assert.equal(sprite.toString('hex', 0, 8), '89504e470d0a1a0a');
  assert.equal(sprite.readUInt32BE(16), 128);
  assert.equal(sprite.readUInt32BE(20), 128);
  assert.equal(sprite[25], 6, 'runtime sprite must preserve RGBA transparency');
});
