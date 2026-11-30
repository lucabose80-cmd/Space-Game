import './newGamePreview.css';
import {
  ACTIONS, CELL_HEIGHT, CELL_WIDTH, DIRECTIONS, FOOT_X, FOOT_Y, SCALE, clipId, loadAnimation,
  type Action, type Direction, type LoadedAnimation,
} from './newgame/animationManifest';
import { createKeyboard } from './newgame/keyboard';
import { ROLL_VECTORS, advanceFrame, cappedDt, facingFor, inputVector, stepFrame } from './newgame/animationCore.mjs';
import { ROLL_SPEED, SPAWN, WALK_SPEED, resolveMove, snap } from './newgame/shopStudy';

const ART_WIDTH = 1920;
const ART_HEIGHT = 1080;
const MAX_DT = 1 / 20;
const DRAW_W = CELL_WIDTH * SCALE;
const DRAW_H = CELL_HEIGHT * SCALE;

const ACTION_LABEL: Record<Action, string> = { idle: 'Stehen', walk: 'Gehen', roll: 'Rolle' };
const DIR_LABEL: Record<Direction, string> = { down: 'Unten', up: 'Oben', left: 'Links', right: 'Rechts' };

/** Isolated art-only opening scene. It deliberately never constructs game state. */
export function startNewGamePreview(): void {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
  const shell = document.getElementById('game-shell');
  if (!canvas || !shell) throw new Error('Die Startshop-Vorschau benötigt die Spielfläche.');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Die Startshop-Vorschau benötigt Canvas 2D.');

  document.body.classList.add('starlighter-newgame-preview');
  canvas.width = ART_WIDTH;
  canvas.height = ART_HEIGHT;
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'STARLIGHTER-Startladen mit animiertem Kapitän');
  canvas.dataset.testid = 'canvas-newgame-startshop';
  canvas.addEventListener('pointerdown', () => canvas.focus({ preventScroll: true }));

  shell.querySelector('.newgame-preview-bar')?.remove();
  const opt = (vals: readonly string[], labels: Record<string, string>): string =>
    vals.map((v) => `<option value="${v}">${labels[v]}</option>`).join('');
  const panel = document.createElement('section');
  panel.className = 'newgame-preview-bar';
  panel.setAttribute('aria-label', 'Steuerung der Animationsprobe');
  panel.innerHTML = `
    <div class="newgame-preview-head">
      <div class="newgame-preview-brand">
        <strong class="newgame-preview-kicker">STARLIGHTER · NEUES SPIEL</strong>
        <span class="newgame-preview-caption">Animationsprobe · WASD/Pfeile gehen, Leertaste rollt</span>
      </div>
      <div class="newgame-preview-controls">
        <label class="newgame-pilot-toggle">
          <input type="checkbox" data-pilot data-testid="toggle-captain-visibility" checked>
          <span>Kapitän</span>
        </label>
        <label class="newgame-pilot-toggle">
          <input type="checkbox" data-stage data-testid="toggle-neutral-stage">
          <span>Neutrale Bühne</span>
        </label>
        <button class="newgame-fullscreen" type="button" data-fullscreen data-testid="button-newgame-fullscreen" aria-label="Szene im Vollbild anzeigen">Vollbild</button>
        <span class="newgame-preview-status" data-status data-testid="status-newgame-preview" role="status" aria-live="polite">Grafik lädt …</span>
      </div>
    </div>
    <details class="newgame-anim" data-details>
      <summary data-testid="toggle-animation-panel">Animationstest</summary>
      <div class="newgame-anim-grid">
        <fieldset class="newgame-seg" aria-label="Modus">
          <label><input type="radio" name="ng-mode" value="play" data-testid="radio-mode-play" checked><span>Steuern</span></label>
          <label><input type="radio" name="ng-mode" value="test" data-testid="radio-mode-test"><span>Clip-Test</span></label>
        </fieldset>
        <label class="newgame-field">Clip
          <select data-clip data-testid="select-clip">${opt(ACTIONS, ACTION_LABEL)}</select></label>
        <label class="newgame-field">Richtung
          <select data-dir data-testid="select-direction">${opt(DIRECTIONS, DIR_LABEL)}</select></label>
        <label class="newgame-field">Tempo
          <select data-speed data-testid="select-speed">
            <option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="1.5">1,5×</option>
          </select></label>
        <label class="newgame-pilot-toggle"><input type="checkbox" data-repeat data-testid="toggle-auto-repeat" checked><span>Wiederholen</span></label>
        <div class="newgame-btns">
          <button type="button" class="newgame-fullscreen" data-prev data-testid="button-frame-prev" aria-label="Vorheriges Bild">‹ Bild</button>
          <button type="button" class="newgame-fullscreen" data-play data-testid="button-play-pause" aria-pressed="false">Pause</button>
          <button type="button" class="newgame-fullscreen" data-next data-testid="button-frame-next" aria-label="Nächstes Bild">Bild ›</button>
        </div>
        <output class="newgame-readout" data-readout data-testid="text-frame-readout" aria-live="off">–</output>
        <p class="newgame-preview-status">6 Idle · 8 Lauf · 8 Rollbilder je Richtung. 66 KI-Posen + 22 gespiegelte Linksansichten. Ungeprüfte Studie.</p>
      </div>
    </details>`;
  shell.insertBefore(panel, document.getElementById('viewport-frame'));

  const $ = <T extends Element>(s: string): T => panel.querySelector<T>(s)!;
  const status = $<HTMLElement>('[data-status]');
  const pilotToggle = $<HTMLInputElement>('[data-pilot]');
  const stageToggle = $<HTMLInputElement>('[data-stage]');
  const clipSel = $<HTMLSelectElement>('[data-clip]');
  const dirSel = $<HTMLSelectElement>('[data-dir]');
  const speedSel = $<HTMLSelectElement>('[data-speed]');
  const repeatToggle = $<HTMLInputElement>('[data-repeat]');
  const playBtn = $<HTMLButtonElement>('[data-play]');
  const readout = $<HTMLOutputElement>('[data-readout]');
  const fullscreenButton = $<HTMLButtonElement>('[data-fullscreen]');
  const frame = document.getElementById('viewport-frame');

  const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const background = new Image();
  background.src = `${import.meta.env.BASE_URL}art/newgame/start-shop-fullhd.webp`;

  let anim: LoadedAnimation | null = null;
  let failed = false;
  let mode: 'play' | 'test' = 'play';
  let pilotVisible = true;
  let neutral = false;
  let speed = 1;
  let paused = false;
  // Character state (foot point in art pixels; drawn on 3px grid).
  let px: number = SPAWN.x;
  let py: number = SPAWN.y;
  let facing: Direction = 'down';
  let action: Action = 'idle';
  let frameIdx = 0;
  let frameClock = 0;
  let lastReadout = '';

  const keys = createKeyboard(() => mode === 'play' && !!anim);

  const setClip = (a: Action, d: Direction): void => {
    if (a === action && d === facing) return;
    action = a; facing = d; frameIdx = 0; frameClock = 0;
  };
  const syncPlayBtn = (): void => {
    playBtn.textContent = paused ? 'Abspielen' : 'Pause';
    playBtn.setAttribute('aria-pressed', String(paused));
    playBtn.setAttribute('aria-label', paused ? 'Animation abspielen' : 'Animation anhalten');
  };
  const syncModeUi = (): void => {
    const test = mode === 'test';
    for (const el of [clipSel, dirSel, repeatToggle]) el.disabled = !test;
    panel.dataset.mode = mode;
  };
  syncPlayBtn();
  syncModeUi();

  const step = (delta: number): void => {
    if (!anim) return;
    const clip = anim.clips[clipId(action, facing)];
    const r = stepFrame(frameIdx, delta, clip.frames);
    frameIdx = r.frame; frameClock = r.clock;
  };

  panel.querySelectorAll<HTMLInputElement>('input[name="ng-mode"]').forEach((r) =>
    r.addEventListener('change', () => {
      mode = r.value === 'test' ? 'test' : 'play';
      keys.clear();
      if (mode === 'test') {
        paused = reducedMq.matches;
        setClip(clipSel.value as Action, dirSel.value as Direction);
      } else {
        setClip('idle', facing);
        paused = false;
      }
      syncPlayBtn();
      syncModeUi();
    }));
  clipSel.addEventListener('change', () => setClip(clipSel.value as Action, facing));
  dirSel.addEventListener('change', () => setClip(action, dirSel.value as Direction));
  speedSel.addEventListener('change', () => { speed = Number(speedSel.value) || 1; });
  playBtn.addEventListener('click', () => {
    if (paused && anim) {
      const clip = anim.clips[clipId(action, facing)];
      if (!clip.loop && frameIdx === clip.frames - 1) {
        frameIdx = 0;
        frameClock = 0;
      }
    }
    paused = !paused;
    syncPlayBtn();
  });
  $<HTMLButtonElement>('[data-prev]').addEventListener('click', () => { paused = true; syncPlayBtn(); step(-1); });
  $<HTMLButtonElement>('[data-next]').addEventListener('click', () => { paused = true; syncPlayBtn(); step(1); });
  pilotToggle.addEventListener('change', () => { pilotVisible = pilotToggle.checked; });
  stageToggle.addEventListener('change', () => { neutral = stageToggle.checked; });
  reducedMq.addEventListener('change', () => { if (reducedMq.matches && mode === 'test') { paused = true; syncPlayBtn(); } });
  fullscreenButton.addEventListener('click', () => {
    if (!frame) return;
    if (document.fullscreenElement === frame) {
      void document.exitFullscreen().catch(() => { status.textContent = 'Vollbild konnte nicht beendet werden'; });
    } else {
      void frame.requestFullscreen().catch(() => { status.textContent = 'Vollbild ist hier nicht verfügbar'; });
    }
  });

  const update = (dt: number): void => {
    if (!anim) return;
    // Paused (either mode): hold the exact selected pose; no movement or clip changes.
    if (paused) { keys.consumeRoll(); return; }
    if (mode === 'play') {
      if (action !== 'roll') {
        const iv = inputVector(keys.held);
        const dir = facingFor(iv.dx, iv.dy, facing);
        if (keys.consumeRoll()) {
          action = 'roll'; facing = dir; frameIdx = 0; frameClock = 0;
        } else {
          setClip(iv.moving ? 'walk' : 'idle', dir);
          if (iv.moving) {
            const m = resolveMove(px, py, iv.dx * WALK_SPEED * dt * speed, iv.dy * WALK_SPEED * dt * speed);
            px = m.x; py = m.y;
          }
        }
      }
      if (action === 'roll') {
        const v = ROLL_VECTORS[facing];
        const m = resolveMove(px, py, v[0] * ROLL_SPEED * dt * speed, v[1] * ROLL_SPEED * dt * speed);
        px = m.x; py = m.y;
      }
      // Reduced motion: idle holds still; player-driven walk/roll still animate.
      if (action === 'idle' && reducedMq.matches) return;
    }
    const clip = anim.clips[clipId(action, facing)];
    const r = advanceFrame({ frame: frameIdx, clock: frameClock }, clip, dt,
      { speed, repeat: mode === 'test' && repeatToggle.checked });
    frameIdx = r.frame; frameClock = r.clock;
    if (r.finished) {
      if (mode === 'play' && action === 'roll') { setClip('idle', facing); keys.consumeRoll(); }
      else if (mode === 'test') { paused = true; syncPlayBtn(); }
    }
  };

  const drawNeutral = (): void => {
    ctx.fillStyle = '#2b2632';
    ctx.fillRect(0, 0, ART_WIDTH, ART_HEIGHT);
    ctx.fillStyle = '#322c3a';
    for (let y = 0; y < ART_HEIGHT; y += 48) for (let x = (y / 48) % 2 ? 48 : 0; x < ART_WIDTH; x += 96) ctx.fillRect(x, y, 48, 48);
  };

  const render = (): void => {
    ctx.imageSmoothingEnabled = false;
    if (neutral) drawNeutral(); else ctx.drawImage(background, 0, 0, ART_WIDTH, ART_HEIGHT);
    if (!anim || !pilotVisible) return;
    const fx = snap(px); const fy = snap(py);
    // Ground shadow drawn separately, centred on the foot anchor, never part of the sprite.
    ctx.fillStyle = 'rgba(29, 18, 24, 0.46)';
    ctx.beginPath();
    ctx.ellipse(fx, fy, 30, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    const clip = anim.clips[clipId(action, facing)];
    ctx.drawImage(clip.image, frameIdx * CELL_WIDTH, 0, CELL_WIDTH, CELL_HEIGHT,
      fx - FOOT_X * SCALE, fy - FOOT_Y * SCALE, DRAW_W, DRAW_H);
    const text = `${ACTION_LABEL[action]} · ${DIR_LABEL[facing]} · Bild ${frameIdx + 1}/${clip.frames} · ${clip.fps} fps · ${speedSel.selectedOptions[0]?.text ?? ''}`;
    if (text !== lastReadout) { readout.textContent = text; lastReadout = text; }
  };

  let last = performance.now();
  const loop = (now: number): void => {
    if (failed) return;
    const dt = cappedDt(now, last, MAX_DT);
    last = now;
    update(dt);
    if (background.complete || neutral) render();
    requestAnimationFrame(loop);
  };

  const showError = (msg: string): void => {
    failed = true;
    keys.dispose();
    status.textContent = 'Animation ungültig';
    status.dataset.state = 'error';
    readout.textContent = msg;
    ctx.fillStyle = '#1b1720';
    ctx.fillRect(0, 0, ART_WIDTH, ART_HEIGHT);
    ctx.strokeStyle = '#d48d59';
    ctx.lineWidth = 3;
    ctx.strokeRect(480, 420, 960, 240);
    ctx.fillStyle = '#f2a38a';
    ctx.font = '600 30px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Animationsprobe konnte nicht starten', ART_WIDTH / 2, 500);
    ctx.fillStyle = '#f7e8cb';
    ctx.font = '22px "Chakra Petch", sans-serif';
    ctx.fillText(msg, ART_WIDTH / 2, 560, 900);
    ctx.fillStyle = '#c7b99f';
    ctx.font = '18px "Chakra Petch", sans-serif';
    ctx.fillText('Kein statischer Ersatz · Manifest und Streifen prüfen', ART_WIDTH / 2, 610);
  };

  void Promise.all([
    background.decode().catch(() => { throw new Error('Ladenhintergrund konnte nicht geladen werden.'); }),
    loadAnimation((d, t) => { status.textContent = `Sprites ${d}/${t} …`; }),
  ])
    .then(([, loaded]) => {
      anim = loaded;
      status.textContent = `Bereit · ${loaded.totalFrames} Bilder · ohne Spielstand`;
      status.dataset.state = 'ready';
      last = performance.now();
      requestAnimationFrame(loop);
    })
    .catch((err: unknown) => showError(err instanceof Error ? err.message : String(err)));
}
