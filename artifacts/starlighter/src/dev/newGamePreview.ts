import './newGamePreview.css';

const ART_WIDTH = 1920;
const ART_HEIGHT = 1080;
const PILOT = {
  x: 880,
  y: 600,
  width: 160,
  height: 160,
  groundX: 960,
  groundY: 752,
};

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
  canvas.setAttribute('aria-label', 'STARLIGHTER-Startladen mit dem Kapitän im Raum');
  canvas.dataset.testid = 'canvas-newgame-startshop';

  const previousPanel = shell.querySelector('.newgame-preview-bar');
  previousPanel?.remove();
  const panel = document.createElement('section');
  panel.className = 'newgame-preview-bar';
  panel.setAttribute('aria-label', 'Prototype controls');
  panel.innerHTML = `
    <div class="newgame-preview-brand">
      <strong class="newgame-preview-kicker">STARLIGHTER · NEUES SPIEL</strong>
      <span class="newgame-preview-caption">Astro-Barter · der erste Tag</span>
    </div>
    <div class="newgame-preview-controls">
      <label class="newgame-pilot-toggle">
        <input type="checkbox" data-pilot data-testid="toggle-captain-visibility" checked aria-label="Kapitän im Laden zeigen">
        <span>Kapitän</span>
      </label>
      <button class="newgame-fullscreen" type="button" data-fullscreen data-testid="button-newgame-fullscreen" aria-label="Szene im Vollbild anzeigen">
        Vollbild
      </button>
      <span class="newgame-preview-status" data-status data-testid="status-newgame-preview" role="status" aria-live="polite">Grafik lädt …</span>
    </div>`;
  shell.insertBefore(panel, document.getElementById('viewport-frame'));

  const background = new Image();
  const pilot = new Image();
  background.src = `${import.meta.env.BASE_URL}art/newgame/start-shop-fullhd.webp`;
  pilot.src = `${import.meta.env.BASE_URL}art/newgame/player-idle.png`;

  const status = panel.querySelector<HTMLElement>('[data-status]')!;
  const pilotToggle = panel.querySelector<HTMLInputElement>('[data-pilot]')!;
  const fullscreenButton = panel.querySelector<HTMLButtonElement>('[data-fullscreen]')!;
  const frame = document.getElementById('viewport-frame');
  let ready = false;
  let pilotVisible = true;

  const render = (): void => {
    if (!ready) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, ART_WIDTH, ART_HEIGHT);
    ctx.drawImage(background, 0, 0, ART_WIDTH, ART_HEIGHT);
    if (pilotVisible) {
      // A soft, narrow contact shadow anchors the sealed idle sprite to the shop floor.
      ctx.save();
      ctx.fillStyle = 'rgba(29, 18, 24, 0.48)';
      ctx.beginPath();
      ctx.ellipse(PILOT.groundX, PILOT.groundY, 12, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.drawImage(pilot, PILOT.x, PILOT.y, PILOT.width, PILOT.height);
    }
  };

  pilotToggle.addEventListener('change', () => {
    pilotVisible = pilotToggle.checked;
    render();
  });
  fullscreenButton.addEventListener('click', () => {
    if (!frame) return;
    if (document.fullscreenElement === frame) {
      void document.exitFullscreen().catch(() => {
        status.textContent = 'Vollbild konnte nicht beendet werden';
      });
    } else {
      void frame.requestFullscreen().catch(() => {
        status.textContent = 'Vollbild ist hier nicht verfügbar';
      });
    }
  });

  void Promise.all([background.decode(), pilot.decode()])
    .then(() => {
      ready = true;
      status.textContent = 'Vorschau bereit · ohne Spielstand';
      status.dataset.state = 'ready';
      render();
    })
    .catch(() => {
      status.textContent = 'Grafik nicht verfügbar';
      status.dataset.state = 'error';
      ctx.fillStyle = '#1b1720';
      ctx.fillRect(0, 0, ART_WIDTH, ART_HEIGHT);
      ctx.fillStyle = '#f7e8cb';
      ctx.font = '16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Die Startszene konnte nicht geladen werden.', ART_WIDTH / 2, ART_HEIGHT / 2);
    });
}
