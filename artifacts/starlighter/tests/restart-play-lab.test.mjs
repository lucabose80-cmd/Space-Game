import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SPACE_STATION_ART } from '../src/dev/spaceStationArt/renderer-contract.ts';
import { makePlayer, stepPlayer, nearConsole, interact, FLOOR, MAX_SPEED } from '../src/dev/restartMotion.ts';
import { astronautPose } from '../src/dev/restartRig.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
const artifact = path.resolve(here, '..');
const read = (relative) => fs.readFileSync(path.join(artifact, relative), 'utf8');

test('new ?hdlab route opens the playable environment, not the archived comparison', () => {
  const source = read('src/main.ts');
  const route = source.slice(source.indexOf('private startHdLab()'), source.indexOf('private startArchivedHdCompare()'));
  assert.match(route, /import\('\.\/dev\/restartPlayLab'\)/);
  assert.match(route, /saveLocked = true/);
  assert.match(route, /input\.setEnabled\(false\)/);
  const entry = source.slice(source.indexOf('const initialUrl'));
  assert.match(entry, /key\.toLowerCase\(\) === 'hdlab'/);
  assert.match(entry, /\}\s*else\s*\{\s*new StarlighterGame\(\)/,
    'production game is created only outside the independent lab entry');
});

test('legacy archive matches all original bytes and the viewer never writes browser storage', () => {
  const archive = JSON.parse(read('src/dev/legacyArtManifest.json'));
  assert.equal(archive.assets.length, 973);
  for (const image of archive.assets) {
    const bytes = fs.readFileSync(path.join(artifact, 'public/art', image.path));
    assert.equal(bytes.length, image.bytes, image.path);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), image.sha256, image.path);
  }
  const viewer = read('src/dev/restartArchive.ts');
  assert.doesNotMatch(viewer, /localStorage\.(setItem|removeItem|clear)/);
  const scene = read('src/dev/restartPlayLab.ts');
  assert.doesNotMatch(scene, /new GameState|(?:state|gameState)\.save\(|localStorage\.(setItem|removeItem|clear)/);
});

test('new environment is full-HD, 16:9, and does not open the old comparison UI', () => {
  const scene = read('src/dev/restartPlayLab.ts');
  const background = fs.readFileSync(path.join(artifact, 'src/dev/spaceStationArt/station-shop-background-v3.png'));
  assert.equal(background.readUInt32BE(16), 1920);
  assert.equal(background.readUInt32BE(20), 1080);
  assert.equal(SPACE_STATION_ART.width, 1920);
  assert.equal(SPACE_STATION_ART.height, 1080);
  assert.match(scene, /WASD/);
  assert.match(scene, /requestAnimationFrame/);
  assert.match(scene, /COLLIDERS/);
  assert.match(scene, /data-fullscreen/);
  assert.doesNotMatch(scene, /mountHdReview|data-review-entry|hl-handle|hl-old-layer/);
});

test('movement normalizes diagonals, brakes, and stays inside the room', () => {
  const straight = makePlayer(), diagonal = makePlayer();
  straight.x = diagonal.x = 950;
  straight.y = diagonal.y = 650;
  for (let i = 0; i < 30; i++) { stepPlayer(straight, 1, 0, 1 / 60); stepPlayer(diagonal, 1, 1, 1 / 60); }
  assert.ok(Math.abs(Math.hypot(diagonal.vx, diagonal.vy) - Math.hypot(straight.vx, straight.vy)) < 0.01);
  assert.ok(Math.hypot(diagonal.vx, diagonal.vy) <= MAX_SPEED + 0.01);
  const before = straight.x;
  for (let i = 0; i < 60; i++) stepPlayer(straight, 0, 0, 1 / 60);
  assert.ok(straight.x - before < 15);
  assert.equal(straight.vx, 0);
  for (let i = 0; i < 1000; i++) stepPlayer(straight, 1, 1, 1 / 60);
  assert.ok(straight.x < FLOOR.right);
  assert.ok(straight.y < FLOOR.bottom);
});

test('counter collision stops movement and nearby interaction changes only lab state', () => {
  const player = makePlayer();
  player.x = 495; player.y = 540;
  for (let i = 0; i < 90; i++) stepPlayer(player, 0, -1, 1 / 60);
  assert.ok(player.y >= 473, 'player foot does not enter the counter');
  assert.ok(nearConsole(player));
  assert.equal(interact(player), true);
  assert.equal(player.facing, 'up');
  assert.equal(player.repaired, false);
  for (let i = 0; i < 45; i++) stepPlayer(player, 0, 0, 1 / 60);
  assert.equal(player.repaired, true);
  const fresh = makePlayer();
  assert.equal(fresh.repaired, false, 'reset is isolated and requires no save rewrite');
  assert.equal(interact(fresh), false, 'console cannot be used remotely');
});

test('idle breathes and animated child joints remain connected in every direction', () => {
  for (const facing of ['down', 'up', 'left', 'right']) {
    const player = makePlayer();
    player.facing = facing;
    player.moving = 1;
    player.interaction = 0.3;
    for (let frame = 0; frame < 12; frame++) {
      player.gait = frame * Math.PI / 6;
      const pose = astronautPose(player);
      for (let i = 0; i < 2; i++) {
        const upper = pose.upperArm[i], lower = pose.forearm[i];
        const len = 144 * upper.scale;
        assert.ok(Math.abs(lower.x - (upper.x - Math.sin(upper.rotation) * len)) < 0.0001);
        assert.ok(Math.abs(lower.y - (upper.y + Math.cos(upper.rotation) * len)) < 0.0001);
        const thigh = pose.thigh[i], boot = pose.boot[i];
        const legLen = 140 * thigh.scale;
        assert.ok(Math.abs(boot.x - (thigh.x - Math.sin(thigh.rotation) * legLen)) < 0.0001);
        assert.ok(Math.abs(boot.y - (thigh.y + Math.cos(thigh.rotation) * legLen)) < 0.0001);
      }
    }
  }
  const player = makePlayer();
  const start = astronautPose(player).helmet.y;
  stepPlayer(player, 0, 0, 0.05);
  assert.notEqual(astronautPose(player).helmet.y, start);
});

test('new astronaut rig has sealed directional views and no legacy sprite fallback', () => {
  const contract = read('src/dev/spaceStationArt/renderer-contract.ts');
  assert.match(contract, /down: \{ view: 'front'/);
  assert.match(contract, /up: \{ view: 'back'/);
  assert.match(contract, /right: \{ view: 'side'/);
  assert.match(contract, /left: \{ view: 'side', mirrorX: true/);
  for (const file of [
    'astronaut-helmet.svg', 'astronaut-helmet-back.svg', 'astronaut-helmet-side.svg',
    'astronaut-torso.svg', 'astronaut-torso-back.svg', 'astronaut-torso-side.svg',
    'astronaut-backpack.svg', 'astronaut-upper-arm.svg', 'astronaut-forearm.svg',
    'astronaut-thigh.svg', 'astronaut-boot.svg',
  ]) {
    const svg = read(`src/dev/spaceStationArt/${file}`);
    assert.match(svg, /viewBox="0 0 256 256"/, `${file} has a common rig canvas`);
    // Text descriptions aren't a visual skin detector; only assert the source is self-contained.
    assert.match(svg, /<metadata>/, `${file} documents its rig role`);
    assert.doesNotMatch(svg, /<image\b|<script\b|\bhref=/, `${file} uses original source paths, no external artwork`);
  }
  assert.doesNotMatch(contract, /hero_(down|up|left|right)\.png/);
});
