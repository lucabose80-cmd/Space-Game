# STARLIGHTER — Aufgabenliste (Clean Reset)

> **Status:** **Stufe 0**, **Stufe 1 (Golden Room V7.5)** und **Stufe 2 — Paket 2.1** sind auf `main`. **Paket 2.1.1 (9 Playtest-Fixes)** ist lokal vollständig umgesetzt, grün gebaut (`tsc --noEmit && vite build`, 0 Fehler), per 60-Hz-Sim-Tests & Live-Chromium-Screenshots geprüft und wartet auf Push-Freigabe.
> **Aktueller Schritt:** Push-Freigabe & Vercel-Playtest für **Paket 2.1.1** → danach **Paket 2.2** (neue Sektor-1-Gegnerarchetypen, räumliche Relikt-Anomalien im `[I]`-Frachtraum & Notfall-Teleporter/Sprung-Bake).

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

## Stufe 1 — Golden Room (Sektor 1: Frachtdeck) · ABGENOMMEN

- [x] **1.1–1.5 Golden Room V7 Basis:** 3/4-Top-Down-Bühne, Retro-Keramik-Roboter Variante C (`MK-I` + `MK-II Titan`), 2-Waffen-System (`[Q]`), 4-Ecken-HUD, 40×22 BFS-Nahkampf-Drohnen, Art-Gen-Pipeline (`scripts/extract_v7_prod.py` + `assets/refs/`).
- [x] **1.6–1.10 Playtest-Runden V7.1–V7.5:** 2-stufiges Schritt→Sprint-Laufen (`step_*.png` → `walk_*.png @ 166 px/s`), 100 % Retro-Sci-Fi-Konsolen (`ui_console_left/right.png`), Plasma-Zersetzer-VFX (`vfx_disintegrator.png`), leere Standard-Rüstungs-Slots, Sci-Fi-Radar-Map-Kit & ruhige Schild-Haltung (`block_*` `loop: false`). (Auf `main` gepusht & abgenommen.)

---

## Stufe 2 — Prozeduraler Sektor 1 (Korvette)

- [x] **2.1 Prozeduraler Sektor-1-Generator, Raum-Übergänge & dynamische `7×7`-Radar-Map:** Mulberry32-Generator (`3 Ebenen × 10–14 Räume`), 6 Topologie-Invarianten + `40×22`-BFS-Validator, `6` Raum-Templates, Multi-Room-Persistenz, Live-`3×3`-Minimap & `7×7`-`[M]`-Radar-Map. (Auf `main` gepusht.)
- [x] **2.1.1 Sektor-1 Playtest-Feinschliff (9 Fixes):**
  - Subtiler Geheimabgrund-Mikro-Glanz (`12×12`, Peak-Alpha `0,42`, `1,33 s`, ohne lautes Signal — gezielt übersehbar).
  - Strikt orthogonales Sektor-1-Schwarzbox-Terminal (`wreck_terminal.png` in Roststahl/Messing) + großes Widescreen-Datenlog-Overlay (`72cqw`, `1,26cqw`-Schrift).
  - Kampf-Truhenregel: Truhen im Kampf verriegelt; Schleusen öffnen sich erst, wenn **alle Gegner besiegt UND alle Raum-Truhen geöffnet** sind.
  - Echte 3/4-Abgrundtiefe (`pit_9slice.png` `48×112` mit `64 px` vertikaler Schachtwand direkt aus dem V7-Korvettendeck statt schwarzem Loch).
  - Sektor-1-Roststahl-Ebenenluken (`floor_hatch_{closed,open}.png` mit absteigender Wartungsleiter).
  - Einmalige **Kryo-Med-Kapsel** (`cryo_pod_{ready,active,used}.png`, `40×62`) mit 3-Phasen-Sequenz (Einstieg → Scan-Heilung mit sichtbarem Bot in der Kapsel → Dampf-Ausstieg, danach dauerhaft erschöpft).
  - Bündig in die Türrahmen integrierte **Metall-Schleusentore** (`door_blast_{h,v}_{closed,half}.png`) mit Zu-/Auf-Animation & klemmendem Hydraulik-Zittern statt draufgesetzter Laser.
  - Kompakter, beengter **Unterdeck-Geheimraum** (`sector1_subdeck_bg.png`, `244×156` begehbar) + von der Decke herabhängendes geflochtenes **Bergungsseil** (`return_grapple.png`, `y = 0..174`) mit Winden-Aufstiegsanimation.
  - Reine **Retro-Sci-Fi-Gadget-Icons** im Inventar (`beacon_return.png` Notfall-Warp-Transponder & `beacon_portal.png` 2-Wege-Sprung-Bake statt Moonlighter-Amulett/Rune).
- [ ] **2.2 Sektor-1-Gegnerroster, räumliche Fracht-Anomalien & Rückkehr-Gadgets:** Neue Sektor-1-Archetypen (`ENEMY_DESIGN_AI_GUIDELINE.md`, echte Art-Gen-Sprites), 24-Slot-Frachtraum-Anomalien (Zerbrechlich, Richtungsgebunden, Korrosiv, Magnetisch, Verflucht), Notfall-Teleporter & 2-Wege-Sprung-Bake.
- [ ] **2.3 Crew-Rettung (Mina), Miniboss + Corrupted-Ebene 2 & Sektor-1-Hauptboss:** Story-Raum, mehrphasige Boss-KI mit Telegraphs, Boss-Bar & echter Sektor-1-Run-Abschluss.

---

## Spätere Stufen

- [ ] **Stufe 3:** Astro-Barter Shop (3/4-Top-Down, 4–16 Tische + 4 Sicherheits-Vitrinen, deterministische Festkomma-5-Stufen-Preis-Engine, Split-Screen-Codex mit Dual-Input Maus+Gamepad, Marktereignisse, 9 Deko-Multiplikatoren, Kasse inkl. Timeout-Regel, Dieb-Abfangen, reaktiver Wishlist-Container-Sync).
- [ ] **Stufe 4:** Port Solaris Promenade (Kael mit Normal-/Elementarpfad, Lyra, Vex, Nyx, Kapitäns-Tafel), Kapitänsquartier (Kojen-Overheal & Schild-Ladungen), diskreter `TAG ↔ NACHT`-Automat, Raumhafen (Docks I–IV + Top-Down-Schiff + 5. Tor) & deterministisches Auto-Save.
- [ ] **Stufe 5:** Sektoren 2–4 (inkl. Gefahrenpfützen & Multi-Segment-/Node-Bossen), Omega-Anomalie (2-Phasen-Endboss), Dimensionsspirale, Cutscenes & finales Balancing.
