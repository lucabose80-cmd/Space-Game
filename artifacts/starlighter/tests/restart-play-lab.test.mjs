import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SPACE_STATION_ART } from '../src/dev/spaceStationArt/renderer-contract.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
const artifact = path.resolve(here, '..');
const read = (relative) => fs.readFileSync(path.join(artifact, relative), 'utf8');

test('new ?hdlab route opens the playable environment, not the archived comparison', () => {
  const source = read('src/main.ts');
  const route = source.slice(source.indexOf('private startHdLab()'), source.indexOf('private startArchivedHdCompare()'));
  assert.match(route, /import\('\.\/dev\/restartPlayLab'\)/);
  assert.match(route, /saveLocked = true/);
  assert.match(route, /input\.setEnabled\(false\)/);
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
  assert.match(scene, /OBSTACLES/);
  assert.match(scene, /data-fullscreen/);
  assert.doesNotMatch(scene, /ORIGINAL\s*\/\s*STUDIEN|Vorher\/Nachher/);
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
    assert.doesNotMatch(svg, /skin|hair|eyes|face/i, `${file} does not expose anatomy`);
  }
  assert.doesNotMatch(contract, /hero_(down|up|left|right)\.png/);
});
