import {
  SPACE_STATION_ART,
  drawAstronaut,
  drawStationBackground,
  type AstronautPose,
  type DirectionalRigImages,
  type FacingDirection,
} from './spaceStationArt/renderer-contract';

type Direction = FacingDirection;

const SHARED_URLS = {
  backpack: new URL('./spaceStationArt/astronaut-backpack.svg', import.meta.url).href,
  upperArm: new URL('./spaceStationArt/astronaut-upper-arm.svg', import.meta.url).href,
  forearm: new URL('./spaceStationArt/astronaut-forearm.svg', import.meta.url).href,
  thigh: new URL('./spaceStationArt/astronaut-thigh.svg', import.meta.url).href,
  boot: new URL('./spaceStationArt/astronaut-boot.svg', import.meta.url).href,
} as const;
const VIEW_URLS = {
  front: {
    helmet: new URL('./spaceStationArt/astronaut-helmet.svg', import.meta.url).href,
    torso: new URL('./spaceStationArt/astronaut-torso.svg', import.meta.url).href,
  },
  back: {
    helmet: new URL('./spaceStationArt/astronaut-helmet-back.svg', import.meta.url).href,
    torso: new URL('./spaceStationArt/astronaut-torso-back.svg', import.meta.url).href,
  },
  side: {
    helmet: new URL('./spaceStationArt/astronaut-helmet-side.svg', import.meta.url).href,
    torso: new URL('./spaceStationArt/astronaut-torso-side.svg', import.meta.url).href,
  },
} as const;
const BACKGROUND_URL = new URL(
  SPACE_STATION_ART.background,
  new URL('./spaceStationArt/', import.meta.url),
).href;

const OBSTACLES = [
  { x: 110, y: 205, w: 445, h: 255 },
  { x: 90, y: 465, w: 370, h: 305 },
  { x: 1420, y: 205, w: 355, h: 245 },
  { x: 1720, y: 465, w: 150, h: 310 },
  { x: 110, y: 850, w: 350, h: 140 },
  { x: 1340, y: 850, w: 270, h: 140 },
];

const SHOP_CONSOLE = { x: 510, y: 468 };
const ARCHIVE_COPY = [
  'Originale und Produktionsgrafik: public/art/',
  'Bisherige HD-Studien und Varianten: public/art/studies/',
  'Bewertungen und Quellenliste: src/dev/hdAssetInventory.json',
  'Gestalterische Entscheidungen und Übergabe: docs/ und HANDOFF.md',
];

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Neues Spielgrafik-Asset konnte nicht geladen werden: ${src}`));
    image.src = src;
  });
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function approach(current: number, target: number, amount: number): number {
  if (current < target) return Math.min(current + amount, target);
  return Math.max(current - amount, target);
}

function circleTouchesRect(x: number, y: number, radius: number, rect: (typeof OBSTACLES)[number]): boolean {
  const nearX = clamp(x, rect.x, rect.x + rect.w);
  const nearY = clamp(y, rect.y, rect.y + rect.h);
  return (x - nearX) ** 2 + (y - nearY) ** 2 < radius ** 2;
}

function drawPlayerRig(
  ctx: CanvasRenderingContext2D,
  images: DirectionalRigImages,
  x: number,
  y: number,
  direction: Direction,
  speed: number,
  time: number,
  interaction: number,
): void {
  const scale = 0.32;
  const phase = speed > 8 ? time * 0.042 : Math.sin(time * 0.0022) * 0.08;
  const stride = speed > 8 ? Math.sin(phase) : Math.sin(time * 0.0022) * 0.04;
  const bob = speed > 8 ? Math.abs(Math.cos(phase)) * -4 : Math.sin(time * 0.0024) * 1.6;
  const hipY = y - 100 + bob;
  const shoulderY = hipY - 42;
  const leftShoulder = { x: x - 27, y: shoulderY };
  const rightShoulder = { x: x + 27, y: shoulderY };
  const leftElbow = {
    x: leftShoulder.x + Math.sin(-0.24 + stride * 0.42) * 144 * scale,
    y: leftShoulder.y + Math.cos(-0.24 + stride * 0.42) * 144 * scale,
  };
  const rightElbow = {
    x: rightShoulder.x + Math.sin(0.24 - stride * 0.42) * 144 * scale,
    y: rightShoulder.y + Math.cos(0.24 - stride * 0.42) * 144 * scale,
  };
  const leftHip = { x: x - 12, y: hipY };
  const rightHip = { x: x + 12, y: hipY };
  const leftKnee = {
    x: leftHip.x + Math.sin(stride * 0.58) * 140 * scale,
    y: leftHip.y + Math.cos(stride * 0.58) * 140 * scale,
  };
  const rightKnee = {
    x: rightHip.x + Math.sin(-stride * 0.58) * 140 * scale,
    y: rightHip.y + Math.cos(-stride * 0.58) * 140 * scale,
  };
  const reach = interaction > 0 ? Math.sin((1 - interaction) * Math.PI) : 0;

  const pose: AstronautPose = {
    backpack: { x, y: hipY - 16, scale },
    thigh: [
      { x: leftHip.x, y: leftHip.y, rotation: stride * 0.58, scale },
      { x: rightHip.x, y: rightHip.y, rotation: -stride * 0.58, scale },
    ],
    boot: [
      { x: leftKnee.x, y: leftKnee.y, rotation: stride * 0.58, scale },
      { x: rightKnee.x, y: rightKnee.y, rotation: -stride * 0.58, scale },
    ],
    upperArm: [
      { x: leftShoulder.x, y: leftShoulder.y, rotation: -0.24 + stride * 0.42, scale },
      {
        x: rightShoulder.x + reach * 22, y: rightShoulder.y - reach * 8,
        rotation: 0.24 - stride * 0.42 - reach * 0.8, scale,
      },
    ],
    forearm: [
      { x: leftElbow.x, y: leftElbow.y, rotation: -0.1 + stride * 0.2, scale },
      {
        x: rightElbow.x + reach * 34, y: rightElbow.y - reach * 16,
        rotation: -0.2 + stride * 0.2 - reach * 0.8, scale,
      },
    ],
    torso: { x, y: hipY, rotation: Math.sin(phase) * 0.025, scale },
    helmet: { x, y: hipY - 61, rotation: Math.sin(phase) * 0.018, scale },
  };
  drawAstronaut(ctx, images, pose, direction);
}

export function startRestartPlayLab(): void {
  document.getElementById('hdlab')?.remove();
  document.getElementById('restart-play-lab')?.remove();

  const root = document.createElement('main');
  root.id = 'restart-play-lab';
  root.innerHTML = `
    <style>
      #restart-play-lab{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;background:#0a1116;color:#e6e0cc;font:500 15px system-ui,sans-serif}
      #restart-play-lab *{box-sizing:border-box}
      #restart-play-lab .rp-head{display:flex;align-items:center;gap:18px;min-height:64px;padding:8px 20px;border-bottom:1px solid #435151;background:#111d21}
      #restart-play-lab h1{margin:0;font:700 16px system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#e8b56a}
      #restart-play-lab .rp-sub{color:#a6b5ae;font-size:13px}
      #restart-play-lab .rp-tools{display:flex;align-items:center;gap:8px;margin-left:auto}
      #restart-play-lab .rp-fps{min-width:64px;color:#a9c39e;font:600 12px ui-monospace,monospace}
      #restart-play-lab button{min-height:38px;padding:6px 12px;border:1px solid #66756b;border-radius:4px;background:#263638;color:#f2ead8;font:inherit;cursor:pointer}
      #restart-play-lab button:hover{background:#344749}
      #restart-play-lab .rp-stage{position:relative;flex:1;min-height:0;display:grid;place-items:center;overflow:hidden;padding:14px}
      #restart-play-lab canvas{display:block;width:min(100%,calc((100vh - 118px)*1.7778));max-height:100%;aspect-ratio:16/9;object-fit:contain;image-rendering:pixelated;outline:none}
      #restart-play-lab .rp-status{position:absolute;left:24px;bottom:22px;max-width:min(620px,calc(100% - 48px));padding:12px 16px;border:1px solid #708078;border-radius:5px;background:rgba(8,17,20,.88);color:#eee2c7;box-shadow:0 8px 22px #0008}
      #restart-play-lab .rp-status b{display:block;margin-bottom:3px;color:#e8b56a}
      #restart-play-lab .rp-help{color:#aebdb6;font-size:12px}
      #restart-play-lab .rp-archive{position:absolute;top:18px;right:20px;width:min(430px,calc(100% - 40px));padding:0;border:1px solid #708078;background:#101a1c;box-shadow:0 12px 32px #000b}
      #restart-play-lab .rp-archive summary{padding:10px 13px;color:#e8b56a;cursor:pointer}
      #restart-play-lab .rp-archive-content{padding:5px 14px 14px;color:#c8d0c3;font-size:13px;line-height:1.6}
      #restart-play-lab .rp-archive-content p{margin:7px 0}
      #restart-play-lab .rp-loading{max-width:700px;padding:28px;border:1px solid #5a6a65;background:#111d21;color:#e9d9b6}
      #restart-play-lab .rp-error{color:#ffb5a8;border-color:#aa6256}
      #restart-play-lab .rp-footer{padding:7px 16px;border-top:1px solid #33444a;color:#9daaa6;font-size:12px}
      @media(max-width:760px){#restart-play-lab .rp-head{align-items:flex-start;flex-wrap:wrap;gap:6px;padding:10px}#restart-play-lab .rp-tools{margin-left:0}#restart-play-lab .rp-stage{padding:6px}#restart-play-lab canvas{width:100%}#restart-play-lab .rp-status{left:12px;bottom:12px}}
    </style>
    <header class="rp-head">
      <h1>STARLIGHTER · Neue Spielumgebung</h1>
      <span class="rp-sub">Raumstation K-7 · erste Schicht nach der Übernahme</span>
      <div class="rp-tools">
        <button type="button" data-reset>Position zurücksetzen</button>
        <button type="button" data-collision>Wege prüfen</button>
        <button type="button" data-fullscreen>Vollbild</button>
        <button type="button" data-archive-toggle>Altmaterial</button>
        <span class="rp-fps" data-fps>-- FPS</span>
      </div>
    </header>
    <section class="rp-stage" aria-label="Spielbare Raumstations-Ladenszene">
      <div class="rp-loading" role="status">Neue Szene und Astronauten-Rig werden geladen …</div>
      <details class="rp-archive">
        <summary>Altmaterial · getrennt von der neuen Grafik</summary>
        <div class="rp-archive-content">
          <p>Diese Spielumgebung zeigt keine Vorher/Nachher-Vergleiche. Frühere Originale, Studien und Rückmeldungen bleiben unverändert archiviert:</p>
          ${ARCHIVE_COPY.map((line) => `<p>• ${line}</p>`).join('')}
          <p>Die neue Szene ist eine separate Spielgrafik. Nichts hier ändert den Produktionsladen oder deinen Spielstand.</p>
        </div>
      </details>
    </section>
    <footer class="rp-footer">WASD / Pfeiltasten bewegen · E testet die Übernahme-Konsole · Klick auf die Szene setzt den Eingabefokus · Nur PC-Full-HD-Spielgefühl, kein Produktionsspielstand · alles bleibt unter ?hdlab</footer>`;
  document.body.appendChild(root);

  const stage = root.querySelector<HTMLElement>('.rp-stage')!;
  const resetButton = root.querySelector<HTMLButtonElement>('[data-reset]')!;
  const collisionButton = root.querySelector<HTMLButtonElement>('[data-collision]')!;
  const fullscreenButton = root.querySelector<HTMLButtonElement>('[data-fullscreen]')!;
  const archiveButton = root.querySelector<HTMLButtonElement>('[data-archive-toggle]')!;
  const archive = root.querySelector<HTMLDetailsElement>('.rp-archive')!;
  let showCollisions = false;
  collisionButton.addEventListener('click', () => {
    showCollisions = !showCollisions;
    collisionButton.classList.toggle('on', showCollisions);
    collisionButton.setAttribute('aria-pressed', String(showCollisions));
  });
  fullscreenButton.addEventListener('click', () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void root.requestFullscreen();
  });
  archiveButton.addEventListener('click', () => { archive.open = !archive.open; });
  resetButton.addEventListener('click', () => {
    player.x = 960;
    player.y = 780;
    player.vx = 0;
    player.vy = 0;
    statusTitle.textContent = 'Erste Schicht';
    statusMessage.textContent = 'Du hast den Laden übernommen. Finde deinen Weg zur Stationenkonsole.';
  });

  const player = { x: 960, y: 780, vx: 0, vy: 0, facing: 'down' as Direction, walkTime: 0, interaction: 0 };
  const keys = new Set<string>();
  const statusTitle = document.createElement('b');
  const statusMessage = document.createElement('span');
  const statusHelp = document.createElement('span');
  const status = document.createElement('div');
  status.className = 'rp-status';
  statusTitle.textContent = 'Erste Schicht';
  statusMessage.textContent = 'Du hast den Laden übernommen. Finde deinen Weg zur Stationenkonsole.';
  statusHelp.className = 'rp-help';
  statusHelp.textContent = 'Bewege dich mit WASD oder Pfeiltasten.';
  status.append(statusTitle, statusMessage, statusHelp);
  stage.appendChild(status);

  const onKeyDown = (event: KeyboardEvent): void => {
    const key = event.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowleft', 'arrowdown', 'arrowright', ' '].includes(key)) {
      event.preventDefault();
      keys.add(key);
    }
    if (key === 'e' && !event.repeat) {
      const distance = Math.hypot(player.x - SHOP_CONSOLE.x, player.y - SHOP_CONSOLE.y);
      if (distance < 190) {
        player.interaction = 1;
        statusTitle.textContent = 'Konsole repariert';
        statusMessage.textContent = 'Das Werkstattlicht springt an. Die erste Reparatur gehört dir.';
      } else {
        statusTitle.textContent = 'Noch zu weit entfernt';
        statusMessage.textContent = 'Geh zur Werkbank an der linken Stationswand und drücke E.';
      }
    }
    if (key === 'escape') {
      (document.activeElement as HTMLElement | null)?.blur?.();
      canvas.focus({ preventScroll: true });
    }
  };
  const onKeyUp = (event: KeyboardEvent): void => { keys.delete(event.key.toLowerCase()); };
  const onBlur = (): void => { keys.clear(); };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  const imageLoads = Promise.all([
    loadImage(BACKGROUND_URL),
    ...Object.values(SHARED_URLS).map(loadImage),
    loadImage(VIEW_URLS.front.helmet),
    loadImage(VIEW_URLS.front.torso),
    loadImage(VIEW_URLS.back.helmet),
    loadImage(VIEW_URLS.back.torso),
    loadImage(VIEW_URLS.side.helmet),
    loadImage(VIEW_URLS.side.torso),
  ]);
  let disposed = false;
  let raf = 0;
  let previousTime = performance.now();
  let fpsWindowStart = previousTime;
  let fpsFrames = 0;
  let canvas: HTMLCanvasElement;
  let ctx: CanvasRenderingContext2D;
  let background: HTMLImageElement;
  let rig: DirectionalRigImages;

  const renderFrame = (now: number): void => {
    if (disposed || !ctx) return;
    const dt = Math.min(0.04, Math.max(0, (now - previousTime) / 1000));
    previousTime = now;
    const inputX = Number(keys.has('d') || keys.has('arrowright')) - Number(keys.has('a') || keys.has('arrowleft'));
    const inputY = Number(keys.has('s') || keys.has('arrowdown')) - Number(keys.has('w') || keys.has('arrowup'));
    const magnitude = Math.hypot(inputX, inputY);
    const nx = magnitude > 0 ? inputX / magnitude : 0;
    const ny = magnitude > 0 ? inputY / magnitude : 0;
    const speed = 285;
    const targetVx = nx * speed;
    const targetVy = ny * speed;
    const acceleration = magnitude > 0 ? 1750 : 2100;
    player.vx = approach(player.vx, targetVx, acceleration * dt);
    player.vy = approach(player.vy, targetVy, acceleration * dt);
    const nextX = clamp(player.x + player.vx * dt, 90, 1830);
    const nextY = clamp(player.y + player.vy * dt, 180, 990);
    const radius = 32;
    if (!OBSTACLES.some((rect) => circleTouchesRect(nextX, player.y, radius, rect))) player.x = nextX;
    else player.vx = 0;
    if (!OBSTACLES.some((rect) => circleTouchesRect(player.x, nextY, radius, rect))) player.y = nextY;
    else player.vy = 0;
    const actualSpeed = Math.hypot(player.vx, player.vy);
    if (actualSpeed > 16) {
      player.walkTime += dt * actualSpeed;
      if (Math.abs(player.vx) > Math.abs(player.vy)) player.facing = player.vx < 0 ? 'left' : 'right';
      else player.facing = player.vy < 0 ? 'up' : 'down';
    }
    player.interaction = Math.max(0, player.interaction - dt * 2.2);
    const consoleDistance = Math.hypot(player.x - SHOP_CONSOLE.x, player.y - SHOP_CONSOLE.y);
    if (consoleDistance < 190 && player.interaction <= 0) {
      statusHelp.textContent = 'E drücken: Werkstattkonsole übernehmen.';
    } else if (statusTitle.textContent === 'Erste Schicht') {
      statusHelp.textContent = 'WASD oder Pfeiltasten bewegen; die Konsole steht an der linken Werkbank.';
    }

    const sx = canvas.width / SPACE_STATION_ART.width;
    const sy = canvas.height / SPACE_STATION_ART.height;
    ctx.setTransform(sx, 0, 0, sy, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, SPACE_STATION_ART.width, SPACE_STATION_ART.height);
    drawStationBackground(ctx, background);

    // Soft contact shadow keeps the rig anchored to the floor.
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(player.x, player.y - 1, 50, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    drawPlayerRig(ctx, rig, player.x, player.y, player.facing, actualSpeed, player.walkTime, player.interaction);
    if (showCollisions) {
      ctx.save();
      ctx.strokeStyle = '#8ded8b';
      ctx.lineWidth = 3;
      for (const obstacle of OBSTACLES) {
        ctx.strokeRect(obstacle.x, obstacle.y, obstacle.w, obstacle.h);
      }
      ctx.strokeRect(90, 120, 1740, 890);
      ctx.restore();
    }

    ctx.save();
    ctx.globalAlpha = 0.8 + Math.sin(now * 0.004) * 0.2;
    ctx.strokeStyle = '#e7b96b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(SHOP_CONSOLE.x, SHOP_CONSOLE.y - 10, 42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    fpsFrames += 1;
    if (now - fpsWindowStart >= 500) {
      const fps = Math.round((fpsFrames * 1000) / (now - fpsWindowStart));
      const fpsLabel = root.querySelector<HTMLElement>('[data-fps]');
      if (fpsLabel) fpsLabel.textContent = `${fps} FPS`;
      fpsFrames = 0;
      fpsWindowStart = now;
    }
    raf = requestAnimationFrame(renderFrame);
  };

  const showError = (error: unknown): void => {
    const stageRoot = root.querySelector<HTMLElement>('.rp-stage');
    if (!stageRoot) return;
    root.querySelector('canvas')?.remove();
    const panel = root.querySelector<HTMLElement>('.rp-loading') ?? document.createElement('div');
    panel.classList.add('rp-loading', 'rp-error');
    panel.setAttribute('role', 'alert');
    panel.innerHTML = `<strong>Neue Spielgrafik konnte nicht geladen werden.</strong><br>${String(error)}<br>Prüfe, dass Hintergrund und alle Rig-Teile unter dem neuen Neustart-Assetpfad liegen. Produktionsgrafik wurde nicht verändert.`;
    if (!panel.isConnected) stageRoot.prepend(panel);
  };

  void imageLoads.then((loadedImages) => {
    if (disposed || !root.isConnected) return;
    background = loadedImages[0];
    const [
      backpack, upperArm, forearm, thigh, boot,
      frontHelmet, frontTorso, backHelmet, backTorso, sideHelmet, sideTorso,
    ] = loadedImages.slice(1);
    rig = {
      shared: { backpack, upperArm, forearm, thigh, boot },
      front: { helmet: frontHelmet, torso: frontTorso },
      back: { helmet: backHelmet, torso: backTorso },
      side: { helmet: sideHelmet, torso: sideTorso },
    };
    canvas = document.createElement('canvas');
    canvas.width = SPACE_STATION_ART.width;
    canvas.height = SPACE_STATION_ART.height;
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', 'Spielersteuerung für die neue Raumstations-Ladenszene');
    const oldLoading = root.querySelector<HTMLElement>('.rp-loading');
    oldLoading?.replaceWith(canvas);
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) {
      showError(new Error('Canvas 2D ist in diesem Browser nicht verfügbar.'));
      return;
    }
    ctx = context;
    canvas.focus({ preventScroll: true });
    canvas.addEventListener('pointerdown', () => canvas.focus({ preventScroll: true }));
    previousTime = performance.now();
    raf = requestAnimationFrame(renderFrame);
  }).catch(showError);

  const cleanup = (): void => {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
  };
  window.addEventListener('pagehide', cleanup, { once: true });
  const observer = new MutationObserver(() => {
    if (!root.isConnected) {
      observer.disconnect();
      cleanup();
    }
  });
  observer.observe(document.body, { childList: true });
}
