import {
  SPACE_STATION_ART,
  drawAstronaut,
  drawStationBackground,
  type DirectionalRigImages,
} from './spaceStationArt/renderer-contract';
import { COLLIDERS, CONSOLE, FLOOR, makePlayer, nearConsole, interact, stepPlayer } from './restartMotion';
import { astronautPose } from './restartRig';
import { mountRestartArchive } from './restartArchive';
import { drawRestartAmbience } from './restartAmbience';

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
// Keep the literal so Vite includes and fingerprints the image in production builds.
const BACKGROUND_URL = new URL('./spaceStationArt/station-shop-background-v3.png', import.meta.url).href;


function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Neues Spielgrafik-Asset konnte nicht geladen werden: ${src}`));
    image.src = src;
  });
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
      #restart-play-lab .rp-help{display:block;margin-top:6px;color:#aebdb6;font-size:12px}
      #restart-play-lab .rp-archive{position:absolute;top:18px;right:20px;width:min(430px,calc(100% - 40px));padding:0;border:1px solid #708078;background:#101a1c;box-shadow:0 12px 32px #000b}
      #restart-play-lab .rp-archive[open]{z-index:4;max-height:calc(100% - 36px);overflow:auto}
      #restart-play-lab .rp-archive input,#restart-play-lab .rp-archive select{display:block;max-width:100%;width:100%;margin:5px 0;padding:6px;color:#eee5ce;background:#26363a;border:1px solid #687f7a;font:inherit}
      #restart-play-lab .rp-image-dialog::backdrop{background:#030a0ee8}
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
      <span class="rp-sub">Erster spielbarer Entwurf · Raumstationsladen</span>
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
        <div class="rp-archive-content" data-archive-host></div>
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
  const destroyArchive = mountRestartArchive(root.querySelector<HTMLElement>('[data-archive-host]')!);
  let showCollisions = false;
  collisionButton.addEventListener('click', () => {
    showCollisions = !showCollisions;
    collisionButton.classList.toggle('on', showCollisions);
    collisionButton.setAttribute('aria-pressed', String(showCollisions));
  });
  fullscreenButton.addEventListener('click', () => {
    const request = document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.();
    void request?.catch(() => {
      statusHelp.textContent = 'Vollbild wird hier nicht unterstützt. Nutze F11 oder die Vorschau in einem eigenen Tab.';
    });
  });
  archiveButton.addEventListener('click', () => { archive.open = !archive.open; });
  resetButton.addEventListener('click', () => {
    Object.assign(player, makePlayer());
    keys.clear();
    statusTitle.textContent = 'Erste Schicht';
    statusMessage.textContent = 'Du hast den Laden übernommen. Finde deinen Weg zur Stationenkonsole.';
  });

  const player = makePlayer();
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
    if (!canvas || archive.open || document.hidden) return;
    const target = event.target as HTMLElement;
    if (target.closest('button,input,textarea,select,summary')) return;
    const key = event.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowleft', 'arrowdown', 'arrowright', ' '].includes(key)) {
      event.preventDefault();
      keys.add(key);
    }
    if (key === 'e' && !event.repeat) {
      if (interact(player)) {
        statusTitle.textContent = 'Konsole einschalten …';
        statusMessage.textContent = 'Neue Interaktionspose · lokale Spielprobe, kein Story-Fortschritt.';
      } else {
        statusTitle.textContent = 'Noch zu weit entfernt';
        statusMessage.textContent = 'Geh zur Werkbank an der linken Stationswand und drücke E.';
      }
    }
  };
  const onKeyUp = (event: KeyboardEvent): void => { keys.delete(event.key.toLowerCase()); };
  const onBlur = (): void => { keys.clear(); player.vx = player.vy = 0; };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  document.addEventListener('visibilitychange', onBlur);
  archive.addEventListener('toggle', onBlur);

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
    if (!archive.open && !document.hidden) stepPlayer(player, inputX, inputY, dt);
    if (player.repaired && statusTitle.textContent !== 'Konsole eingeschaltet') {
      statusTitle.textContent = 'Konsole eingeschaltet';
      statusMessage.textContent = 'Das Werkstattlicht ist an. Mit Zurücksetzen beginnt die Probe erneut.';
    }
    if (nearConsole(player) && player.interaction <= 0) {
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
    drawRestartAmbience(ctx, player.elapsed, player.repaired);

    // Soft contact shadow keeps the rig anchored to the floor.
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(player.x, player.y - 1, 26, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const pose = astronautPose(player);
    drawAstronaut(ctx, rig, pose, player.facing);
    if (showCollisions) {
      ctx.save();
      ctx.strokeStyle = '#8ded8b';
      ctx.lineWidth = 3;
      for (const obstacle of COLLIDERS) {
        ctx.strokeRect(obstacle.x, obstacle.y, obstacle.w, obstacle.h);
      }
      ctx.strokeRect(FLOOR.left, FLOOR.top, FLOOR.right - FLOOR.left, FLOOR.bottom - FLOOR.top);
      ctx.beginPath();
      ctx.arc(player.x, player.y, 17, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.globalAlpha = nearConsole(player) ? 0.8 : 0.35;
    ctx.strokeStyle = player.repaired ? '#79e7bb' : '#e7b96b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(CONSOLE.x, CONSOLE.y, 26, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    if (player.repaired) {
      ctx.save();
      ctx.fillStyle = '#7adebd';
      ctx.shadowBlur = 22;
      ctx.shadowColor = '#5fecc5';
      ctx.fillRect(354, 260, 23, 8);
      ctx.restore();
    }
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
    document.removeEventListener('visibilitychange', onBlur);
    window.removeEventListener('pagehide', cleanup);
    observer.disconnect();
    destroyArchive();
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
