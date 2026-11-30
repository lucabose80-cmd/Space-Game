import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  inputVector, facingFor, advanceFrame, stepFrame, cappedDt, resolveMove, snapToGrid,
} from '../src/dev/newgame/animationCore.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'public/art/newgame/animation/manifest.json')));

test('all four directions have 6 idle, 8 walk and 8 roll frames (88 playback frames)', () => {
  let total = 0;
  assert.equal(manifest.cellWidth, 48);
  assert.equal(manifest.cellHeight, 64);
  assert.equal(manifest.scale, 3);
  assert.equal(Object.keys(manifest.clips).length, 12);
  for (const action of ['idle', 'walk', 'roll']) {
    for (const direction of ['down', 'up', 'left', 'right']) {
      const clip = manifest.clips[`${action}-${direction}`];
      const count = action === 'idle' ? 6 : 8;
      assert.equal(clip.frames, count);
      assert.equal(clip.loop, action !== 'roll');
      assert.equal(clip.frameHashes.length, count);
      assert.equal(new Set(clip.frameHashes).size, count, 'no duplicated raster poses');
      assert.match(clip.sourceSha256, /^[a-f0-9]{64}$/);
      assert.equal(clip.mirrored, direction === 'left');
      assert.equal(clip.sourceDirection, direction === 'left' ? 'right' : direction);
      assert.ok(clip.url.startsWith('art/newgame/animation/'));
      const png = fs.readFileSync(path.join(root, 'public', clip.url));
      assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a');
      assert.equal(png.readUInt32BE(16), 48 * count);
      assert.equal(png.readUInt32BE(20), 64);
      assert.equal(png[25], 6, 'strips retain RGBA transparency');
      for (const [left, top, right, bottom] of clip.bounds) {
        assert.ok(left >= 0 && top >= 0 && right <= 48 && bottom === 60, 'common fixed foot baseline');
        assert.ok(right > left && bottom > top, 'visible sprite in every frame');
      }
      total += count;
    }
  }
  assert.equal(total, 88);
  assert.match(manifest.provenance.provider, /Google AI Studio/);
  assert.equal(manifest.provenance.directAiPoses, 66);
  assert.equal(manifest.provenance.mirroredLeftPoses, 22);
});

test('frame clock presents every actual pose and loops independently from render fps', () => {
  const clip = { frames: 8, fps: 12, loop: true };
  let state = { frame: 0, clock: 0 };
  const seen = new Set([0]);
  for (let i = 0; i < 60; i++) {
    state = advanceFrame(state, clip, 1 / 60);
    seen.add(state.frame);
    assert.ok(Number.isInteger(state.frame));
  }
  assert.equal(seen.size, 8);
  const fast = advanceFrame({ frame: 0, clock: 0 }, clip, 0.2, { speed: 1.5 });
  assert.equal(fast.frame, 3);
});

test('roll finishes on last frame; explicit clip repeat can loop it', () => {
  const clip = { frames: 8, fps: 20, loop: false };
  assert.deepEqual(
    advanceFrame({ frame: 7, clock: 0 }, clip, 0.06),
    { frame: 7, clock: 0, finished: true },
  );
  assert.equal(advanceFrame({ frame: 7, clock: 0 }, clip, 0.06, { repeat: true }).frame, 0);
  assert.deepEqual(stepFrame(0, -1, 8), { frame: 7, clock: 0 });
  assert.deepEqual(stepFrame(7, 1, 8), { frame: 0, clock: 0 });
});

test('movement normalizes diagonals, cancels opposites, and preserves meaningful facing', () => {
  const diagonal = inputVector(new Set(['up', 'right']));
  assert.equal(diagonal.moving, true);
  assert.ok(Math.abs(Math.hypot(diagonal.dx, diagonal.dy) - 1) < 1e-9);
  assert.equal(inputVector(['left', 'right']).moving, false);
  assert.equal(facingFor(0, -1, 'left'), 'up');
  assert.equal(facingFor(1, -1, 'up'), 'up');
  assert.equal(facingFor(0, 0, 'left'), 'left');
});

test('background-tab delay is capped and the study foot point respects obstacles', () => {
  assert.equal(cappedDt(100000, 0), 1 / 20);
  assert.equal(cappedDt(0, 100), 0);
  assert.equal(snapToGrid(10), 9);
  const floor = { x: 0, y: 0, w: 100, h: 100 };
  const obstacles = [{ x: 50, y: 0, w: 20, h: 70 }];
  assert.deepEqual(resolveMove(45, 40, 10, 5, floor, obstacles), { x: 45, y: 45 });
  assert.deepEqual(resolveMove(95, 90, 10, 5, floor, []), { x: 95, y: 95 });
});

test('animation path cannot start saves, cloud services or production player loading', () => {
  const dir = path.join(root, 'src/dev/newgame');
  const sources = [fs.readFileSync(path.join(root, 'src/dev/newGamePreview.ts'), 'utf8'),
    ...fs.readdirSync(dir).map((file) => fs.readFileSync(path.join(dir, file), 'utf8'))].join('\n');
  assert.doesNotMatch(sources, /localStorage|firebaseService|galacticNetwork|new GameState|GEMINI_API_KEY/);
  assert.doesNotMatch(sources, /ctx\.rotate|ctx\.scale/);
  assert.match(sources, /requestAnimationFrame/);
  assert.match(sources, /prefers-reduced-motion/);
  const loader = fs.readFileSync(path.join(root, 'src/assets/artLoader.ts'), 'utf8');
  assert.doesNotMatch(loader, /art\/newgame/);
});
