# STARLIGHTER — Aufgabenliste (Clean Reset)

> **Status:** **Stufe 0 (Fundament)** und **Stufe 1 (Golden Room V7.2 · Retro-Keramik-Roboter Variante C)** sind komplett implementiert, grün gebaut (`tsc --noEmit && vite build`, 0 Fehler) und für den Vercel-Live-Test auf `main` gepusht.
> **Aktueller Schritt:** 3. Vercel-Live-Test & eventueller Feinschliff → danach Start **Stufe 2 (Prozeduraler Sektor 1)**.

---

## Vor Start geklärt

- [x] **V.1 Animations-FPS:** `data/animations.json` nutzt strikt 6–15 FPS für Idle/Walk/Telegraph/Shield und 18–22 FPS für Dash/Flat-Pixel-Smears (`1–2` Frames).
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
- [x] **1.2 Kapitän-Steuerung & Kampf-Core** (`src/core/GoldenRoomSim.ts`, `src/core/combat.ts`: 8-Wege-Walk, Purzelbaum-Rolle 0,20 s i-Frames, `[Q]`-Waffenwechsel Plasma-Klinge + Energieschild vs. Sci-Fi-Laser-Großklinge, ~18 % kleinere Hurtbox)
- [x] **1.3 Standard-Gegner, Kisten & Magnet-Loot** (2× `20 px` Bio-Kern Krabbeldrohnen mit Gruben-Umsteuerung, 2 orthogonale `22 px` Frachttruhen, Relikt-Drops im Bogen + magnetisches Einsammeln, keine direkten Credits)
- [x] **1.4 Game Feel, Licht-Layer & Audio-Hooks** (3–6 Frames Hit-Stop, 2-stufiger Signalrot/Weiß-Impact-Punch + `1 px`-Schockwellenring + Pixel-Schadenszahlen + 5-Wölkchen-Rauch-Tod, Screenshake bis 0 %, gezähmte additive Pylon-Lichter, WebAudio-SFX)
- [x] **1.5 Golden-Room V7 Art- & 4-Ecken-HUD-Umsetzung** (komplettes `1×1`-Retro-Bot-Set MK-I + MK-II Titan, Bio-Kern-Drohne, orthogonale Truhe, matte Flat-Pixel-VFX, wiederverwendbare Pipeline `scripts/extract_v7_prod.py` + `assets/refs/` & 4-Ecken-Moonlighter-HUD auf `main` gepusht)
- [x] **1.6 Golden-Room V7.1 Playtest-Feinschliff (11 Fixes):** öffenbare `[E]`-Truhen, 4-Wege-Schilde ohne Clipping, `idle_down`/`idle_up`, echter Schildbruch-Cooldown, sichtbarer Plasmasäbel, phasen-gelockte Kombo (`attackId`) + versetzte VFX, Purzelbaum-Rolle, Gruben-Absturzphysik, Stim-Animation & `[I]`/`[M]`-Overlays. (Auf `main` gepusht.)
- [x] **1.7 Golden-Room V7.2 Playtest-Feinschliff (7 Fixes):** reine Sci-Fi-Hartlicht-Laser-Großklinge (`4f`, `80×64`, lückenlose Kontinuität), glitchfreie 4-Wege-Idles (`12f @ 6 FPS` ohne Rucksack-Quetschen), authentisches Moonlighter-Pergament-Logbuch (`[I]` mit Live-Bot-Canvas & Smaragd-Teal-Tab), schwebende Wireframe-Karte (`[M]` ohne Modal-Kasten), verlängerte `~84 px`-Purzelbaum-Rolle, nicht-roter Schildbruch mit am Kapitän verankerten Splittern & schlanke Moonlighter-Gegner-HP-Leisten. (Auf `main` gepusht.)

---

## Spätere Stufen (Detailplanung erst nach Abnahme von Stufe 1)

- [ ] **Stufe 2:** Prozeduraler Sektor 1 komplett (`7×7`-Grid, 3 Ebenen × 10–14 Räume mit BFS-Erreichbarkeits-Validator, 6 Topologie-Invarianten inkl. Heilquelle `1–2` Räume vor Boss & Geheimabgründen, Crew-Rettung Mina, Miniboss + Corrupted-Ebene-2, Sektor-1-Hauptboss, 24-Slot-Frachtraum mit räumlichen Relikt-Anomalien, Notfall-Teleporter & 2-Wege-Sprung-Bake).
- [ ] **Stufe 3:** Astro-Barter Shop (3/4-Top-Down, 4–16 Tische + 4 Sicherheits-Vitrinen, deterministische Festkomma-5-Stufen-Preis-Engine, Split-Screen-Codex mit Dual-Input Maus+Gamepad, Marktereignisse, 9 Deko-Multiplikatoren, Kasse inkl. Timeout-Regel, Dieb-Abfangen, reaktiver Wishlist-Container-Sync).
- [ ] **Stufe 4:** Port Solaris Promenade (Kael mit Normal-/Elementarpfad, Lyra, Vex, Nyx, Kapitäns-Tafel), Kapitänsquartier (Kojen-Overheal & Schild-Ladungen), diskreter `TAG ↔ NACHT`-Automat, Raumhafen (Docks I–IV + Top-Down-Schiff + 5. Tor) & deterministisches Auto-Save.
- [ ] **Stufe 5:** Sektoren 2–4 (inkl. Gefahrenpfützen & Multi-Segment-/Node-Bossen), Omega-Anomalie (2-Phasen-Endboss), Dimensionsspirale, Cutscenes & finales Balancing.
