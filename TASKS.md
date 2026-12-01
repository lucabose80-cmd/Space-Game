# STARLIGHTER — Aufgabenliste (Clean Reset)

> **Status:** **Stufe 0 (Fundament)**, **Stufe 1 Engine** (`aaadb19`) sowie komplette **Konzept- & 80-Referenzen-Analyse** (`STARLIGHTER_SYSTEMS_BLUEPRINT.md`, `ENEMY_DESIGN_AI_GUIDELINE.md`, `VISUAL_REFERENCE_ANALYSIS.md`) sind abgeschlossen und in `AGENTS.md`/`STARLIGHTER_MASTER_SPEC.md` verankert.
> **Aktueller Schritt:** Golden-Room-V7-Sichtprototyp (`30–34 px` Kapitän + `16–22 px` Sektor-1-Mob + `1×1`-Pixelgrid + 4-Ecken-HUD) zur visuellen Abnahme vor voller Sheet-Produktion.

---

## Vor Start geklärt

- [x] **V.1 Animations-FPS:** `data/animations.json` nutzt strikt 10–15 FPS für Idle/Walk/Telegraph/Shield und 18–22 FPS für Dash/Flat-Pixel-Smears (`1–2` Frames).
- [x] **V.2 Viewport-/Letterbox-Regel:** `640×360` (`nearest`) → internes `4×`-Prescaling (`2560×1440`, `nearest`) → **Sharp Bilinear** (`linear`) rand-zu-rand auf `min(100vw, 100vh * 16 / 9)` auf `#game-root` (kein grauer Kasten bei 125 %/150 % OS-Zoom).

---

## Stufe 0 — Reset-Setup & Engine-Fundament

- [x] **0.1 PixiJS-8-Boot & 3-Schichten-Renderer** (`src/main.ts`, `src/render/PixiApp.ts`, `src/render/PixelWorldLayer.ts`, `src/render/LightLayer.ts`)
- [x] **0.2 `SpriteAnimator` & Datenlader** (`src/render/SpriteAnimator.ts`, `data/animations.json`, `data/armors.json`, `data/enemies.json`, `data/items.json`, `data/weapons.json`)
- [x] **0.3 Fullscreen, HUD-Styling & F9-Debug-Panel** (`src/ui/styles.css`, `src/ui/HudController.ts`, `src/ui/InputController.ts`)
- [x] **0.4 Stufe-0-Abnahme:** `tsc --noEmit && vite build` fehlerfrei.

---

## Stufe 1 — Golden Room (Sektor 1: Frachtdeck)

- [x] **1.1 Raum-Geometrie, Kollisionen & 3/4-Top-Down-Bühne** (`640x360`, 2 kompakte Bodengruben, 4 Türrahmen, Y-Sortierung, Bodenschatten, Raum-Hintergrund `sector1_cargo_deck_bg.png` als akzeptierte Basis)
- [x] **1.2 Kapitän-Steuerung & Kampf-Core** (`src/core/GoldenRoomSim.ts`, `src/core/combat.ts`: 8-Wege-Walk, Thruster-Dash 0,20 s i-Frames, `[Q]`-Waffenwechsel Plasma-Klinge + Energieschild vs. Gravitations-Großklinge, 15–20 % kleinere Hurtbox)
- [x] **1.3 Standard-Gegner, Kisten & Magnet-Loot** (`corvette_crawler` mit Gruben-Umsteuerung, 2 zerstörbare Frachtkisten, Relikt-Drops im Bogen + magnetisches Einsammeln, keine direkten Credits)
- [x] **1.4 Game Feel, Licht-Layer & Audio-Hooks** (3–6 Frames Hit-Stop, 2-stufiger Impact-Punch + Rauchwolken-Tod nach Referenz-Analyse, Screenshake bis 0 %, gezähmte additive Pylon-Lichter, WebAudio-SFX)
- [ ] **1.5 Golden-Room V7 Art- & 4-Ecken-HUD-Abnahme** (1:1-Sichtprototyp mit `32 px` Kapitän, `20 px` Mob, `1×1`-Kiste & 4-Ecken-HUD abnehmen → danach volle 8-Frame-Sheets, Flat-Pixel-Smears & Rüstungs-Tiers produzieren)

---

## Spätere Stufen (Detailplanung erst nach Abnahme von Stufe 1)

- [ ] **Stufe 2:** Prozeduraler Sektor 1 komplett (`7×7`-Grid, 3 Ebenen × 10–14 Räume mit BFS-Erreichbarkeits-Validator, 6 Topologie-Invarianten inkl. Heilquelle `1–2` Räume vor Boss & Geheimabgründen, Crew-Rettung Mina, Miniboss + Corrupted-Ebene-2, Sektor-1-Hauptboss, 24-Slot-Frachtraum mit räumlichen Relikt-Anomalien, Notfall-Teleporter & 2-Wege-Sprung-Bake).
- [ ] **Stufe 3:** Astro-Barter Shop (3/4-Top-Down, 4–16 Tische + 4 Sicherheits-Vitrinen, deterministische Festkomma-5-Stufen-Preis-Engine, Split-Screen-Codex mit Dual-Input Maus+Gamepad, Marktereignisse, 9 Deko-Multiplikatoren, Kasse inkl. Timeout-Regel, Dieb-Abfangen, reaktiver Wishlist-Container-Sync).
- [ ] **Stufe 4:** Port Solaris Promenade (Kael mit Normal-/Elementarpfad, Lyra, Vex, Nyx, Kapitäns-Tafel), Kapitänsquartier (Kojen-Overheal & Schild-Ladungen), diskreter `TAG ↔ NACHT`-Automat, Raumhafen (Docks I–IV + Top-Down-Schiff + 5. Tor) & deterministisches Auto-Save.
- [ ] **Stufe 5:** Sektoren 2–4 (inkl. Gefahrenpfützen & Multi-Segment-/Node-Bossen), Omega-Anomalie (2-Phasen-Endboss), Dimensionsspirale, Cutscenes & finales Balancing.
