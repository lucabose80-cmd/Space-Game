# STARLIGHTER — Aufgabenliste (Clean Reset)

> **Status:** **Stufe 0 (Fundament)** und **Stufe 1 (Golden Room V7.5 · Retro-Keramik-Roboter Variante C)** sind komplett implementiert, grün gebaut (`tsc --noEmit && vite build`, 0 Fehler), per 60-Hz-Sim-Test & Live-Chromium-Screenshot geprüft und auf `main` für den Vercel-Live-Test gepusht.
> **Aktueller Schritt:** Finaler Stufe-1-Abnahme-Test auf Vercel → danach Start **Stufe 2 (Prozeduraler Sektor 1)**.

---

## Vor Start geklärt

- [x] **V.1 Animations-FPS:** `data/animations.json` nutzt strikt 7–15 FPS für Idle/Walk/Run/Telegraph/Shield und 18–22 FPS für Dash/Flat-Pixel-Smears (`1–2` Frames).
- [x] **V.2 Viewport-/Letterbox-Regel:** `640×360` (`nearest`) → internes `4×`-Prescaling (`2560×1440`, `nearest`) → **Sharp Bilinear** (`linear`) rand-zu-rand auf `min(100vw, 100vh * 16 / 9)` auf `#game-root` (kein grauer Kasten bei 125 %/150 % OS-Zoom).

---

## Stufe 0 — Reset-Setup & Engine-Fundament

- [x] **0.1 PixiJS-8-Boot & 3-Schichten-Renderer** (`src/main.ts`, `src/render/PixiApp.ts`, `src/render/PixelWorldLayer.ts`, `src/render/LightLayer.ts`)
- [x] **0.2 `SpriteAnimator` & Datenlader** (`src/render/SpriteAnimator.ts`, `data/animations.json`, `data/armors.json`, `data/enemies.json`, `data/items.json`, `data/weapons.json`)
- [x] **0.3 Fullscreen, HUD-Styling & F9-Debug-Panel** (`src/ui/styles.css`, `src/ui/HudController.ts`, `src/ui/InputController.ts`)
- [x] **0.4 Stufe-0-Abnahme:** `tsc --noEmit && vite build` fehlerfrei.

---

## Stufe 1 — Golden Room (Sektor 1: Frachtdeck)

- [x] **1.1 Raum-Geometrie, Kollisionen & 3/4-Top-Down-Bühne** (`640x360`, 2 kompakte Bodengruben, 4 Türrahmen, Y-Sortierung, Bodenschatten, beruhigter Raum-Hintergrund `0xa6b0be`)
- [x] **1.2 Kapitän-Steuerung & Kampf-Core** (`src/core/GoldenRoomSim.ts`, `src/core/combat.ts`: 2-stufiges Schritt→Sprint-Laufen, Purzelbaum-Rolle 0,20 s i-Frames, `[Q]`-Waffenwechsel Plasma-Klinge + Energieschild vs. Sci-Fi-Laser-Großklinge, ~18 % kleinere Hurtbox)
- [x] **1.3 Standard-Gegner, Kisten & Magnet-Loot** (2× `20 px` reine Nahkampf-Bio-Kern Krabbeldrohnen mit 40×22 BFS-Flow-Field um Gruben, 2 öffenbare Frachttruhen mit Split-Screen-Menü, Relikt-Drops & keine direkten Credits)
- [x] **1.4 Game Feel, Licht-Layer & Audio-Hooks** (3–6 Frames Hit-Stop, 2-stufiger Signalrot/Weiß-Impact-Punch + `1 px`-Schockwellenring + Pixel-Schadenszahlen + 5-Wölkchen-Rauch-Tod, Screenshake bis 0 %, gezähmte additive Pylon-Lichter, WebAudio-SFX)
- [x] **1.5 Golden-Room V7 Art- & 4-Ecken-HUD-Umsetzung** (komplettes `1×1`-Retro-Bot-Set MK-I + MK-II Titan, Bio-Kern-Drohne, orthogonale Truhe, matte Flat-Pixel-VFX, wiederverwendbare Pipeline `scripts/extract_v7_prod.py` + `assets/refs/` & 4-Ecken-Moonlighter-HUD auf `main` gepusht)
- [x] **1.6 Golden-Room V7.1 Playtest-Feinschliff (11 Fixes):** öffenbare `[E]`-Truhen, 4-Wege-Schilde ohne Clipping, `idle_down`/`idle_up`, echter Schildbruch-Cooldown, sichtbarer Plasmasäbel, phasen-gelockte Kombo (`attackId`) + versetzte VFX, Purzelbaum-Rolle, Gruben-Absturzphysik, Stim-Animation & `[I]`/`[M]`-Overlays. (Auf `main` gepusht.)
- [x] **1.7 Golden-Room V7.2 Playtest-Feinschliff (7 Fixes):** reine Sci-Fi-Hartlicht-Laser-Großklinge, beruhigte Idles, Pergament-Logbuch, Floating-Map, verlängerte `~84 px`-Rolle, nicht-roter Schildbruch am Kapitän & schlanke Gegner-HP-Leisten. (Auf `main` gepusht.)
- [x] **1.8 Golden-Room V7.3 Art-Gen UI-, KI- & Animations-Feinschliff (9 Fixes):** wuchtiger 5f-Überkopf-Slam + dedizierte `attack_heavy_{down,up}`-Sheets, interaktives Moonlighter-Truhenmenü (`[E]`, Drag & Drop + „Alles nehmen"), 100 % Art-Gen Pixel-Art-Sprites für Inventar, Truhe, 13 Icons, Minimap & Map, `40×22` BFS-Flow-Field, reine Nahkampf-Drohnen, zarte Rollstaubwölkchen & lebendige `16f @ 7 FPS` 4-Wege-Idles. (Auf `main` gepusht.)
- [x] **1.9 Golden-Room V7.4 Space-Game-UI-, Sprint- & Rüstungs-Feinschliff (5 Fixes):** dynamische 4-Wege-Sprint-Sheets (`walk_{right,down,up}.png`), 100 % Retro-Sci-Fi-Inventar-Konsolen (`ui_console_left/right.png`), 4 standardmäßig leere Rüstungs-Slots, Sci-Fi-Radar-Map-&-Minimap-Kit & sauberer `SpriteAnimator`-Fallback beim Rüstungswechsel. (Auf `main` gepusht.)
- [x] **1.10 Golden-Room V7.5 Schritt→Sprint-Pacing, Plasma-Zersetzer-VFX & ruhige Schild-Haltung:** 2-stufiges Laufen (`step_{right,down,up}.png` für kurze Schritte/Tappen `112→136 px/s` → nahtloser Übergang in schnellen `166 px/s`-Sprint mit `walk_*.png @ 15 FPS` + Kickoff-Staubwolke), 5-Frame-Art-Gen-Plasma-Zersetzer-Explosion (`vfx_disintegrator.png`, rotierender Item-Einzug, `sfx:disintegrate` & Nameplate-Feedback) sowie `block_{right,left}` auf `loop: false` (hebt Schild einmalig an und hält feste Schutzpose ohne Dauer-Schlagen/Stampfen).

---

## Spätere Stufen (Detailplanung erst nach Abnahme von Stufe 1)

- [ ] **Stufe 2:** Prozeduraler Sektor 1 komplett (`7×7`-Grid, 3 Ebenen × 10–14 Räume mit BFS-Erreichbarkeits-Validator, 6 Topologie-Invarianten inkl. Heilquelle `1–2` Räume vor Boss & Geheimabgründen, Crew-Rettung Mina, Miniboss + Corrupted-Ebene-2, Sektor-1-Hauptboss, 24-Slot-Frachtraum mit räumlichen Relikt-Anomalien, Notfall-Teleporter & 2-Wege-Sprung-Bake).
- [ ] **Stufe 3:** Astro-Barter Shop (3/4-Top-Down, 4–16 Tische + 4 Sicherheits-Vitrinen, deterministische Festkomma-5-Stufen-Preis-Engine, Split-Screen-Codex mit Dual-Input Maus+Gamepad, Marktereignisse, 9 Deko-Multiplikatoren, Kasse inkl. Timeout-Regel, Dieb-Abfangen, reaktiver Wishlist-Container-Sync).
- [ ] **Stufe 4:** Port Solaris Promenade (Kael mit Normal-/Elementarpfad, Lyra, Vex, Nyx, Kapitäns-Tafel), Kapitänsquartier (Kojen-Overheal & Schild-Ladungen), diskreter `TAG ↔ NACHT`-Automat, Raumhafen (Docks I–IV + Top-Down-Schiff + 5. Tor) & deterministisches Auto-Save.
- [ ] **Stufe 5:** Sektoren 2–4 (inkl. Gefahrenpfützen & Multi-Segment-/Node-Bossen), Omega-Anomalie (2-Phasen-Endboss), Dimensionsspirale, Cutscenes & finales Balancing.
