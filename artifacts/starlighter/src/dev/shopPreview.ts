import { getHDArt } from '../assets/artLoader';
import { flipCanvasHorizontal } from '../assets/pixelArt';
import { getAtlas } from '../assets/sprites';
import { InputManager } from '../engine/input';
import { shopRenderScale } from '../engine/renderResolution';
import { ShopScene } from '../scenes/ShopScene';
import { GameState } from '../systems/gameState';
import './shopPreview.css';

type HeroStudy = {
  down: HTMLCanvasElement;
  up: HTMLCanvasElement;
  left: HTMLCanvasElement;
  right: HTMLCanvasElement;
};

/** Load only what this fresh tier-one shop can display, not every boss/rig in the game. */
async function loadReviewArt(): Promise<ReturnType<typeof getHDArt>> {
  const load = async (path: string): Promise<HTMLImageElement> => {
    const image = new Image();
    image.src = `${import.meta.env.BASE_URL}art/${path}`;
    await image.decode();
    return image;
  };
  const toCanvas = (image: HTMLImageElement): HTMLCanvasElement => {
    const result = document.createElement('canvas');
    result.width = image.naturalWidth;
    result.height = image.naturalHeight;
    const context = result.getContext('2d')!;
    context.imageSmoothingEnabled = false;
    context.drawImage(image, 0, 0);
    return result;
  };
  const [background, down, up, right, vitrine] = await Promise.all([
    load('shop_bg.png'), load('sprites/hero_down.png'), load('sprites/hero_up.png'),
    load('sprites/hero_right.png'), load('sprites/vitrine_t1.png'),
  ]);
  const art = getHDArt();
  art.shopBg = background;
  art.heroDown = toCanvas(down);
  art.heroUp = toCanvas(up);
  art.heroRight = toCanvas(right);
  art.heroLeft = flipCanvasHorizontal(art.heroRight);
  art.vitrineT1 = toCanvas(vitrine);
  return art;
}

/** The new figure is optional review art; it never replaces the production sprite files. */
async function loadHeroStudy(): Promise<HeroStudy> {
  const loadCanvas = async (path: string): Promise<HTMLCanvasElement> => {
    const image = new Image();
    image.src = `${import.meta.env.BASE_URL}art/studies/hero-direction-${path}.png`;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Die Figurenstudie benötigt Canvas 2D.');
    context.imageSmoothingEnabled = false;
    context.drawImage(image, 0, 0);
    return canvas;
  };
  const [down, up, left, right] = await Promise.all([
    loadCanvas('down'), loadCanvas('up'), loadCanvas('left'), loadCanvas('right'),
  ]);
  return { down, up, left, right };
}

/** Isolated visual review: no save loading, no auth, no game-loop or cloud sync. */
export async function startShopPreview(): Promise<void> {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Die Grafikvorschau benötigt Canvas 2D.');
  document.body.classList.add('shop-review');
  const panel = document.createElement('aside');
  panel.className = 'shop-review-bar';
  panel.innerHTML = `
    <div><strong>ASTRO-BARTER · FULL-HD-STUDIE</strong>
      <p>Originalraum im echten Renderer · keine Spielstände werden geladen oder gespeichert</p></div>
    <nav aria-label="Grafikvergleich">
       <button data-art="original">Original-Hintergrund</button>
       <button data-art="study" aria-pressed="true">Neue Detailstudie</button>
       <button data-time>Abendlicht</button>
       <button data-hero aria-pressed="true">Figur: Neue Vier-Pose-Studie</button>
       <button data-geometry aria-pressed="false">Geometrie: Aus</button>
       <button data-resolution aria-pressed="false">Renderpuffer: 4K testen</button>
       <a href="${import.meta.env.BASE_URL}">Zum Spiel</a>
    </nav>
    <small data-status role="status">Grafiken werden geladen …</small>
    <small>WASD / Pfeiltasten: bewegen · Die Figurenstudie hat vier Standposen, noch keine Laufanimation. Ihre Interaktionshinweise sind ausgeblendet, damit die Figur sichtbar bleibt.</small>
    <small>Geometrie: Türkis = Laufbereich · Rot = Hindernisse · Gelb 1–9 = Interaktionsorte.</small>`;
  document.body.appendChild(panel);
  // No GameState instance exists until art loading succeeded.
  getAtlas();
  const [art, studyHero] = await Promise.all([loadReviewArt(), loadHeroStudy()]);
  const originalHero: HeroStudy = {
    down: art.heroDown!, up: art.heroUp!, left: art.heroLeft!, right: art.heroRight!,
  };
  const study = new Image();
  study.src = `${import.meta.env.BASE_URL}art/studies/shop-fullhd.webp`;
  const status = panel.querySelector('[data-status]')!;
  let available = true;
  try {
    await study.decode();
  } catch {
    available = false;
    const studyButton = panel.querySelector<HTMLButtonElement>('[data-art="study"]')!;
    studyButton.disabled = true;
    studyButton.textContent = 'Detailstudie nicht verfügbar';
  }
  const original = art.shopBg;
  const state = new GameState();
  state.saveLocked = true;
  const noop = (): void => {};
  const scene = new ShopScene(state, {
    onOpenPedestal: noop, onOpenWorkbench: noop, onEnterBackroom: noop,
    onOpenBounties: noop, onOpenSaleBox: noop, onOpenHaggle: noop,
    onOpenShiftSummary: noop, onEnterDungeon: noop, onToast: noop, onHudDirty: noop,
  });
  const input = new InputManager(canvas);
  canvas.tabIndex = 0;
  canvas.addEventListener('pointerdown', () => canvas.focus());
  // Start on the open center floor used by the static HD-lab composition.
  scene.playerX = 240;
  scene.playerY = 194;
  let useStudy = available;
  let useStudyHero = true;
  let showGeometry = new URLSearchParams(window.location.search).get('geometry') === '1';
  let force4k = window.innerWidth > 800 && new URLSearchParams(window.location.search).get('resolution') === '4k';
  let night = false;
  let scale = 4;
  let lastStatus = '';
  const resize = (): void => {
    const rect = canvas.getBoundingClientRect();
    scale = force4k && window.innerWidth > 800
      ? 8
      : useStudy ? shopRenderScale(rect.width, rect.height, window.devicePixelRatio) : 2;
    canvas.width = Math.round(480 * scale);
    canvas.height = Math.round(270 * scale);
  };
  const selectArt = (): void => {
    for (const button of panel.querySelectorAll<HTMLButtonElement>('[data-art]')) {
      button.setAttribute('aria-pressed', String((button.dataset.art === 'study') === useStudy));
    }
    resize();
  };
  panel.querySelectorAll<HTMLButtonElement>('[data-art]').forEach((button) => {
    button.addEventListener('click', () => { useStudy = available && button.dataset.art === 'study'; selectArt(); });
  });
  panel.querySelector('[data-time]')!.addEventListener('click', (event) => {
    night = !night;
    (event.currentTarget as HTMLButtonElement).textContent = night ? 'Tageslicht' : 'Abendlicht';
  });
  panel.querySelector<HTMLButtonElement>('[data-hero]')!.addEventListener('click', (event) => {
    useStudyHero = !useStudyHero;
    const button = event.currentTarget as HTMLButtonElement;
    button.textContent = useStudyHero ? 'Figur: Neue Vier-Pose-Studie' : 'Figur: Original';
    button.setAttribute('aria-pressed', String(useStudyHero));
  });
  const geometryButton = panel.querySelector<HTMLButtonElement>('[data-geometry]')!;
  const updateGeometryButton = (): void => {
    geometryButton.textContent = `Geometrie: ${showGeometry ? 'Ein' : 'Aus'}`;
    geometryButton.setAttribute('aria-pressed', String(showGeometry));
  };
  geometryButton.addEventListener('click', () => {
    showGeometry = !showGeometry;
    updateGeometryButton();
  });
  updateGeometryButton();
  const resolutionButton = panel.querySelector<HTMLButtonElement>('[data-resolution]')!;
  const updateResolutionButton = (): void => {
    const active = force4k && window.innerWidth > 800;
    resolutionButton.textContent = active ? 'Renderpuffer: Automatisch' : 'Renderpuffer: 4K testen';
    resolutionButton.setAttribute('aria-pressed', String(active));
  };
  resolutionButton.addEventListener('click', () => {
    force4k = !force4k;
    updateResolutionButton();
    resize();
  });
  updateResolutionButton();
  new ResizeObserver(resize).observe(canvas);
  new ResizeObserver(() => {
    const barHeight = Math.ceil(panel.getBoundingClientRect().height);
    document.documentElement.style.setProperty('--shop-review-bar-height', `${barHeight}px`);
    resize();
  }).observe(panel);
  window.addEventListener('resize', resize);
  selectArt();
  let last = performance.now();
  const frame = (now: number): void => {
    const dt = Math.min((now - last) / 1000, 0.04);
    last = now;
    state.timeOfDay = night ? 'night' : 'day';
    scene.update(dt, input);
    input.endFrame();
    if (useStudyHero) scene.activePrompt = null;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.imageSmoothingEnabled = false;
    // Override only for this draw; no production asset or save is replaced.
    const reviewArt = getHDArt();
    reviewArt.shopBg = useStudy ? study : original;
    const hero = useStudyHero ? studyHero : originalHero;
    reviewArt.heroDown = hero.down;
    reviewArt.heroUp = hero.up;
    reviewArt.heroLeft = hero.left;
    reviewArt.heroRight = hero.right;
    scene.render(ctx);
    if (showGeometry) scene.renderReviewGeometry(ctx);
    getHDArt().shopBg = original;
    getHDArt().heroDown = originalHero.down;
    getHDArt().heroUp = originalHero.up;
    getHDArt().heroLeft = originalHero.left;
    getHDArt().heroRight = originalHero.right;
    const message = `${useStudy ? 'Detailstudie · Full-HD-Quelle' : 'Original · 960 × 540'} · Figur: ${useStudyHero ? 'Vier-Pose-Studie' : 'Original'} · Renderpuffer ${force4k && window.innerWidth > 800 ? '4K-Test' : 'automatisch'} · Zeichenfläche ${canvas.width} × ${canvas.height} · Spielkoordinaten unverändert`;
    if (message !== lastStatus) { status.textContent = message; lastStatus = message; }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
