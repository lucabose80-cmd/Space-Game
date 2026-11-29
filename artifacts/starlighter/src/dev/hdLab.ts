// BEHELFSMÄSSIGES HD-Vergleichslabor (Entwicklungs-/Test-Werkzeug): Aufruf NUR über die Adresse mit `?hdlab`.
// Zeigt nur Originale und aktuelle PC-Redesign-Studien — Laden, Dungeon, Figur, Gegner.
// Modi: ALT · NEU · Schieber · Blinken. Fasst das Spiel/den Spielstand nicht an
// (reine DOM-Ansicht über dem Canvas). Wird vor einem Release wieder entfernt (siehe handoff/hd_lab.md).

type SpecialRoomKind = 'spring' | 'cell' | 'cell_open' | 'secret' | 'rift';

interface LabScene {
  id: string;
  label: string;
  kind: 'bg' | 'sprite';
  oldUrl: string;
  newUrl: string;
  oldInfo: string;
  newInfo: string;
  newTag: string;
  key: string;
  specialKind?: SpecialRoomKind;
  specialSector?: number;
}

const SCENES: LabScene[] = [
  { id: 'shop-player', label: 'Laden + Spieler', kind: 'bg', key: '1', newTag: 'FULL-HD-STUDIE', oldUrl: '/art/studies/shop-player-original.webp', newUrl: '/art/studies/shop-player-study.webp', oldInfo: 'Original-Laden + Originalfigur', newInfo: 'Full-HD-Laden + neue Spielfigur' },
  { id: 'dungeon-map', label: 'Dungeonkarte', kind: 'bg', key: '2', newTag: 'DUNGEON-STUDIE', oldUrl: '/art/dungeon_bg.png', newUrl: '/art/studies/dungeon-fullhd.webp', oldInfo: '960×540 px · Originalkarte', newInfo: '1920×1080 px · neue Detailstudie' },
  { id: 'hero', label: 'Spielfigur', kind: 'sprite', key: '3', newTag: 'FIGUR-STUDIE', oldUrl: '/art/sprites/hero_down.png', newUrl: '/art/studies/hero-detail.png', oldInfo: '48×56 px · Original', newInfo: '512×512 px · freigestellte Detailstudie' },
  { id: 'drone', label: 'Gegner', kind: 'sprite', key: '4', newTag: 'GEGNER-STUDIE', oldUrl: '/art/sprites/enemy_shield_drone.png', newUrl: '/art/studies/enemy-detail.png', oldInfo: '52×54 px · Original', newInfo: '512×512 px · freigestellte Detailstudie' },
  { id: 'dungeon-encounter', label: 'Dungeon + Kampf', kind: 'bg', key: '5', newTag: 'DUNGEON-STUDIE', oldUrl: '/art/studies/dungeon-encounter-original.webp', newUrl: '/art/studies/dungeon-encounter-study.webp', oldInfo: 'Originalkarte + Originalfigur + Originalgegner', newInfo: 'Neue Karte + neue Figur + neuer Gegner' },
  { id: 'hero-directions', label: '4 Blickrichtungen', kind: 'bg', key: '6', newTag: 'POSEN-STUDIE', oldUrl: '/art/studies/hero-directions-original.webp', newUrl: '/art/studies/hero-directions-study.webp', oldInfo: 'Original: vorn · Rücken · links · rechts', newInfo: 'Neue verhüllte Posen · gleiche Reihenfolge' },
  { id: 'shop-4k', label: 'Laden 4K', kind: 'bg', key: '7', newTag: 'ECHTE 4K-KUNST', oldUrl: '/art/studies/shop-fullhd.webp', newUrl: '/art/studies/shop-4k.webp', oldInfo: '1920×1080 px · Full-HD-Studie', newInfo: '3840×2160 px · 4K-Studie' },
  { id: 'dungeon-4k', label: 'Dungeon 4K', kind: 'bg', key: '8', newTag: 'ECHTE 4K-KUNST', oldUrl: '/art/studies/dungeon-fullhd.webp', newUrl: '/art/studies/dungeon-4k.webp', oldInfo: '1920×1080 px · Full-HD-Studie', newInfo: '3840×2160 px · 4K-Studie' },
  { id: 'dungeon-encounter-4k', label: 'Kampf 4K', kind: 'bg', key: '9', newTag: '4K MIT SPIELFIGUREN', oldUrl: '/art/studies/dungeon-encounter-study.webp', newUrl: '/art/studies/dungeon-encounter-4k.webp', oldInfo: 'Full-HD-Dungeon + Astronaut + Schilddrohne', newInfo: '4K-Dungeon + verhüllter Astronaut + Schilddrohne' },
  { id: 'dungeon-s2', label: 'Dungeon S2', kind: 'bg', key: 'q', newTag: 'SEKTOR 2 · FULL HD', oldUrl: '/art/dungeon_bg_s2.png', newUrl: '/art/studies/dungeon-s2-fullhd.webp', oldInfo: '960×540 px · Original Sektor 2', newInfo: '1920×1080 px · Full-HD-Studie Sektor 2' },
  { id: 'dungeon-s3', label: 'Dungeon S3', kind: 'bg', key: 'w', newTag: 'SEKTOR 3 · FULL HD', oldUrl: '/art/dungeon_bg_s3.png', newUrl: '/art/studies/dungeon-s3-fullhd.webp', oldInfo: '960×540 px · Original Sektor 3', newInfo: '1920×1080 px · Full-HD-Studie Sektor 3' },
  { id: 'dungeon-s4', label: 'Dungeon S4', kind: 'bg', key: 'e', newTag: 'SEKTOR 4 · FULL HD', oldUrl: '/art/dungeon_bg_s4.png', newUrl: '/art/studies/dungeon-s4-fullhd.webp', oldInfo: '960×540 px · Original Sektor 4', newInfo: '1920×1080 px · Full-HD-Studie Sektor 4' },
  { id: 'dungeon-spiral', label: 'Spiralraum', kind: 'bg', key: 'r', newTag: 'SPIRAL-STUDIE', oldUrl: '/art/dungeon_bg_spiral.png', newUrl: '/art/studies/dungeon-spiral-fullhd.webp', oldInfo: 'Archivierte Karte · derzeit nicht im Spiel geladen', newInfo: '1920×1080 px · optionale Full-HD-Studie' },
];
const SPECIAL_ROOM_TYPES: { id: SpecialRoomKind; label: string }[] = [
  { id: 'spring', label: 'Heilquelle' },
  { id: 'cell', label: 'Käfig geschlossen' },
  { id: 'cell_open', label: 'Käfig geöffnet' },
  { id: 'secret', label: 'Geheimabgrund' },
  { id: 'rift', label: 'Rift-Kammer' },
];
const SPECIAL_SCENES: LabScene[] = Array.from({ length: 4 }, (_, index) => index + 1)
  .flatMap((sector) => SPECIAL_ROOM_TYPES.map(({ id, label }) => {
    const hasDedicatedRoomBackground = id === 'spring' || id === 'cell' || id === 'cell_open';
    return {
      id: `special-${id.replace('_', '-')}-s${sector}`,
      label: `${label} S${sector}`,
      kind: 'bg' as const,
      key: '',
      specialKind: id,
      specialSector: sector,
      newTag: `${label.toUpperCase()} S${sector} · FULL HD`,
      oldUrl: hasDedicatedRoomBackground
        ? `/art/rooms/${id}_s${sector}.png`
        : `/art/studies/dungeon-state-${id}-s${sector}-original.webp`,
      newUrl: hasDedicatedRoomBackground
        ? `/art/studies/special-room-${id}-s${sector}-fullhd.webp`
        : `/art/studies/dungeon-state-${id}-s${sector}-study.webp`,
      oldInfo: hasDedicatedRoomBackground
        ? `960×540 px · Original ${label.toLowerCase()}`
        : `Originalkarte · ${id === 'secret' ? 'Schatzraum mit Grav-Seil' : 'Rift-Effekt mit Figuren'}`,
      newInfo: hasDedicatedRoomBackground
        ? '1920×1080 px · Full-HD-Studie'
        : '1920×1080 px · Full-HD-Komposition',
    };
  }));
const ALL_SCENES = [...SCENES, ...SPECIAL_SCENES];
type Mode = 'old' | 'new' | 'split' | 'blink';

const CSS = `
#hdlab{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;background:#0b0f18;color:#e6edf7;font:600 14px 'Chakra Petch',system-ui,sans-serif}
#hdlab *{box-sizing:border-box}
#hdlab .hl-bar{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;padding:8px 12px;background:#121a2b;border-bottom:1px solid #2b3a57}
#hdlab .hl-grp{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
#hdlab h1{margin:0 6px 0 0;font:700 15px 'Silkscreen',monospace;color:#fbbf24;letter-spacing:.5px}
#hdlab button{min-height:36px;min-width:36px;padding:4px 12px;border:1px solid #3a4c70;background:#1b2740;color:#e6edf7;border-radius:6px;font:inherit;cursor:pointer}
#hdlab button:hover{background:#25355a}
#hdlab a.hl-preview{min-height:36px;display:inline-flex;align-items:center;padding:4px 12px;border:1px solid #3a4c70;background:#123a43;color:#c7f7ff;border-radius:6px;text-decoration:none;font:inherit}
#hdlab a.hl-preview:hover{background:#18525d}
#hdlab button.on{background:#fbbf24;border-color:#fbbf24;color:#1a1200}
#hdlab label{display:flex;gap:6px;align-items:center}
 #hdlab select{min-height:36px;padding:4px 8px;border:1px solid #3a4c70;background:#1b2740;color:#e6edf7;border-radius:6px;font:inherit}
#hdlab .hl-info{padding:6px 12px;background:#0f1626;border-bottom:1px solid #2b3a57;font-weight:500;color:#9fb0cc;display:flex;flex-wrap:wrap;gap:4px 18px}
#hdlab .hl-info b{color:#e6edf7}
#hdlab .hl-scroll{flex:1;overflow:auto;display:flex;padding:10px;min-height:0}
#hdlab .hl-stage{position:relative;margin:auto;flex:none;user-select:none;touch-action:pan-x pan-y}
#hdlab .hl-layer{position:absolute;inset:0}
#hdlab .hl-stage img{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none}
#hdlab .hl-stage.sprite{background:#1e2230 repeating-conic-gradient(#232838 0 25%,#1b1f2d 0 50%) 0 0/24px 24px;border:1px solid #2b3a57}
#hdlab .hl-stage.sprite img{object-fit:contain}
#hdlab img.hl-old{image-rendering:pixelated}
#hdlab .hl-stage.crisp img.hl-new{image-rendering:pixelated}
#hdlab .hl-tag{position:absolute;top:6px;padding:2px 8px;border-radius:4px;background:rgba(0,0,0,.65);font-size:12px;pointer-events:none;z-index:3}
#hdlab .hl-handle{position:absolute;top:0;bottom:0;width:0;z-index:4;cursor:ew-resize;touch-action:none}
#hdlab .hl-handle::before{content:'';position:absolute;left:-1px;top:0;bottom:0;width:2px;background:#fbbf24}
#hdlab .hl-handle::after{content:'↔';position:absolute;left:-17px;top:50%;margin-top:-17px;width:34px;height:34px;border-radius:50%;background:#fbbf24;color:#1a1200;text-align:center;line-height:34px;font-size:18px}
#hdlab .hl-hint{padding:4px 12px 8px;color:#7d8fae;font-weight:500;font-size:12px}
@media (max-width:700px){#hdlab .hl-bar{gap:4px 8px;padding:6px 8px}#hdlab button{padding:4px 9px}#hdlab h1{width:100%}}
`;

export function startHdLab(): void {
  document.getElementById('hdlab')?.remove();
  const style = document.createElement('style');
  style.textContent = CSS;
  const root = document.createElement('div');
  root.id = 'hdlab';
  document.head.appendChild(style);
  document.body.appendChild(root);

  const requestedScene = new URLSearchParams(window.location.search).get('scene');
  let scene = ALL_SCENES.find((candidate) => candidate.id === requestedScene)
    ?? SCENES.find((candidate) => candidate.id === 'dungeon-encounter')
    ?? SCENES[0];
  let mode: Mode = 'new';
  let zoom = 1;
  let spriteH = 0; // 0 = automatische Detailansicht; Spielgröße in den Raumszenen
  let crisp = false;
  let split = 0.5;
  let blinkNew = false;
  let blinkTimer = 0;

  const fitWidth = (): number => {
    const sc = root.querySelector('.hl-scroll') as HTMLElement | null;
    const w = (sc?.clientWidth ?? window.innerWidth) - 20;
    const h = (sc?.clientHeight ?? window.innerHeight - 120) - 20;
    return Math.max(160, Math.min(w, (h * 16) / 9));
  };
  /** Einzelmotive vergrößert zeigen; die Raumkompositionen verwenden 28 logische Pixel Figurenhöhe. */
  const autoSpriteHeight = (): number => Math.max(200, Math.round((fitWidth() / 480) * 28));

  const render = (): void => {
    window.clearInterval(blinkTimer);
    const dpr = window.devicePixelRatio || 1;
    const bar = `
      <div class="hl-bar">
        <h1>HD-VERGLEICHSLABOR · ORIGINAL / STUDIEN</h1>
        <div class="hl-grp" data-g="scene" aria-label="Vergleichsmotiv">${SCENES.map((s) => `<button data-scene="${s.id}" class="${s.id === scene.id ? 'on' : ''}" title="Taste ${s.key}" aria-pressed="${s.id === scene.id}">${s.label}</button>`).join('')}</div>
        <div class="hl-grp" aria-label="Sonderraum auswählen">
          <label>SONDERRAUM <select data-special-kind aria-label="Sonderraum">${SPECIAL_ROOM_TYPES.map(({ id, label }) => `<option value="${id}" ${id === (scene.specialKind ?? 'spring') ? 'selected' : ''}>${label}</option>`).join('')}</select></label>
          <label>SEKTOR <select data-special-sector aria-label="Sektor">${[1, 2, 3, 4].map((n) => `<option value="${n}" ${n === (scene.specialSector ?? 1) ? 'selected' : ''}>S${n}</option>`).join('')}</select></label>
          <button data-special-open>Vergleichen</button>
        </div>
        <div class="hl-grp" data-g="mode">
           <button data-mode="old" class="${mode === 'old' ? 'on' : ''}" title="Taste A">ORIGINAL</button>
           <button data-mode="new" class="${mode === 'new' ? 'on' : ''}" title="Taste N">STUDIE</button>
          <button data-mode="split" class="${mode === 'split' ? 'on' : ''}" title="Taste S">Schieber</button>
          <button data-mode="blink" class="${mode === 'blink' ? 'on' : ''}" title="Taste B">Blinken</button>
        </div>
        <div class="hl-grp" data-g="zoom">
          ${(scene.kind === 'bg' ? [1, 2, 4] : [1, 2, 4]).map((z) => `<button data-zoom="${z}" class="${z === zoom ? 'on' : ''}">${z}×</button>`).join('')}
          <label><input type="checkbox" data-crisp ${crisp ? 'checked' : ''}> NEU pixel-scharf</label>
        </div>
        <a class="hl-preview" href="${import.meta.env.BASE_URL}?shoppreview&background=4k&resolution=4k&geometry=1">Interaktive Ladenprobe</a>
      </div>
      <div class="hl-info">
        <span><b>ORIGINAL:</b> ${scene.oldInfo}</span>
        <span><b>STUDIE:</b> ${scene.newInfo}</span>
        <span><b>Dein Bildschirm:</b> ${window.innerWidth}×${window.innerHeight} CSS-px × ${dpr} = ${Math.round(window.innerWidth * dpr)}×${Math.round(window.innerHeight * dpr)} Geräte-px</span>
      </div>`;
    root.innerHTML = `${bar}<div class="hl-scroll"><div class="hl-stage ${scene.kind}${crisp ? ' crisp' : ''}" id="hl-stage">
        <div class="hl-layer hl-old-layer"><img class="hl-old" alt="Original: ${scene.label}" src="${scene.oldUrl}"></div><div class="hl-layer hl-new-layer"><img class="hl-new" alt="Neue Studie: ${scene.label}" src="${scene.newUrl}"></div>
        <span class="hl-tag" id="hl-tag-old" style="left:6px">ORIGINAL</span><span class="hl-tag" id="hl-tag-new" style="right:6px">${scene.newTag}</span>
        <div class="hl-handle" id="hl-handle"></div></div></div>
      <div class="hl-hint">Statische Stilvorschauen – keine Kollisionsprüfung. Kartengrundbilder zeigen alle vier Richtungsöffnungen; tatsächliche Verbindungen und sieben Kampf-Layouts bleiben dynamisch. Tasten: 1 Laden + Spieler · 2 Dungeonkarte S1 · 3 Spielfigur · 4 Gegner · 5 Dungeon + Kampf · 6 vier Blickrichtungen · 7 Full-HD / 4K-Laden · 8 Full-HD / 4K-Dungeon · 9 4K-Kampf · Q/W/E Sektoren 2–4 · R Spiralstudie · A Original · N Studie · S Schieber · B blinken. Heilquelle, Käfigzustände, Geheimabgrund und Rift-Kammer wählst du über die Sonderraum-Auswahl. Interaktiver Renderer mit Laufwegen: „Interaktive Ladenprobe“ · F11 = Vollbild.</div>`;
    layout();
    bind();
    if (mode === 'blink') blinkTimer = window.setInterval(() => { blinkNew = !blinkNew; applyMode(); }, 900);
  };

  const layout = (): void => {
    const st = root.querySelector('#hl-stage') as HTMLElement;
    if (scene.kind === 'bg') {
      const w = fitWidth() * zoom;
      st.style.width = `${w}px`;
      st.style.height = `${(w * 9) / 16}px`;
    } else {
      const h = (spriteH || autoSpriteHeight()) * zoom;
      const a = (scene.id === 'hero' ? 48 / 56 : 52 / 54);
      st.style.height = `${Math.max(h * 1.4, 140)}px`;
      st.style.width = `${Math.max(h * 1.4 * a * 1.6, 240)}px`;
      // Figur in Spielgröße: Bildhöhe = h, mittig
      st.querySelectorAll('img').forEach((im) => {
        const e = im as HTMLElement;
        e.style.inset = 'auto';
        e.style.left = '50%';
        e.style.top = '50%';
        e.style.height = `${h}px`;
        e.style.width = 'auto';
        e.style.transform = 'translate(-50%,-50%)';
      });
    }
    applyMode();
  };

  const applyMode = (): void => {
    const st = root.querySelector('#hl-stage') as HTMLElement | null;
    if (!st) return;
    const oldI = st.querySelector('.hl-old-layer') as HTMLElement;
    const newI = st.querySelector('.hl-new-layer') as HTMLElement;
    const handle = st.querySelector('#hl-handle') as HTMLElement;
    const tOld = st.querySelector('#hl-tag-old') as HTMLElement;
    const tNew = st.querySelector('#hl-tag-new') as HTMLElement;
    oldI.style.visibility = 'visible';
    newI.style.visibility = 'visible';
    oldI.style.clipPath = '';
    newI.style.clipPath = '';
    handle.style.display = 'none';
    tOld.style.display = 'block';
    tNew.style.display = 'block';
    if (mode === 'old') { newI.style.visibility = 'hidden'; tNew.style.display = 'none'; }
    else if (mode === 'new') { oldI.style.visibility = 'hidden'; tOld.style.display = 'none'; }
    else if (mode === 'blink') {
      if (blinkNew) { oldI.style.visibility = 'hidden'; tOld.style.display = 'none'; } else { newI.style.visibility = 'hidden'; tNew.style.display = 'none'; }
    } else {
      oldI.style.clipPath = `inset(0 ${(1 - split) * 100}% 0 0)`;
      newI.style.clipPath = `inset(0 0 0 ${split * 100}%)`;
      handle.style.display = 'block';
      handle.style.left = `${split * 100}%`;
    }
  };

  const bind = (): void => {
    root.querySelectorAll<HTMLElement>('[data-scene]').forEach((b) => b.addEventListener('click', () => { scene = SCENES.find((s) => s.id === b.dataset.scene) ?? scene; render(); }));
    root.querySelector<HTMLElement>('[data-special-open]')?.addEventListener('click', () => {
      const kind = root.querySelector<HTMLSelectElement>('[data-special-kind]')?.value;
      const sector = Number(root.querySelector<HTMLSelectElement>('[data-special-sector]')?.value);
      scene = SPECIAL_SCENES.find((candidate) => candidate.specialKind === kind && candidate.specialSector === sector) ?? scene;
      render();
    });
    root.querySelectorAll<HTMLElement>('[data-mode]').forEach((b) => b.addEventListener('click', () => { mode = b.dataset.mode as Mode; render(); }));
    root.querySelectorAll<HTMLElement>('[data-zoom]').forEach((b) => b.addEventListener('click', () => { zoom = Number(b.dataset.zoom); render(); }));
    root.querySelector<HTMLInputElement>('[data-crisp]')?.addEventListener('change', (e) => { crisp = (e.target as HTMLInputElement).checked; render(); });
    const st = root.querySelector('#hl-stage') as HTMLElement;
    const handle = root.querySelector('#hl-handle') as HTMLElement;
    let drag = false;
    const move = (ev: PointerEvent): void => {
      const r = st.getBoundingClientRect();
      split = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width));
      applyMode();
    };
    handle.addEventListener('pointerdown', (ev) => { drag = true; handle.setPointerCapture(ev.pointerId); ev.preventDefault(); });
    handle.addEventListener('pointermove', (ev) => { if (drag) move(ev); });
    handle.addEventListener('pointerup', () => { drag = false; });
    st.addEventListener('pointerdown', (ev) => { if (mode === 'split' && ev.target !== handle) move(ev); });
  };

  window.addEventListener('keydown', (e) => {
    if (!document.getElementById('hdlab')) return;
    const k = e.key.toLowerCase();
    const nextScene = SCENES.find((candidate) => candidate.key === k);
    if (nextScene) { scene = nextScene; render(); }
    else if (k === 'a') { mode = 'old'; render(); }
    else if (k === 'n') { mode = 'new'; render(); }
    else if (k === 's') { mode = 'split'; render(); }
    else if (k === 'b') { mode = 'blink'; render(); }
  });
  window.addEventListener('resize', () => { if (document.getElementById('hdlab')) render(); });
  render();
}
