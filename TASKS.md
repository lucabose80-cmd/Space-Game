# STARLIGHTER — Aufgabenliste (Clean Reset)

> **Status:** **Stufe 0 (Fundament)** und **Stufe 1 (Golden Room — spielbare Platzhalter-Version)** implementiert und erfolgreich gebaut (`tsc --noEmit && vite build`).
> Nächster Schritt: Sichtprüfung auf Vollbild + Einbindung der ersten Google-AI-Studio-Sheets über `assets/prod/` & `data/animations.json`.

---

## Vor Start geklärt

- [x] **V.1 Animations-FPS:** `data/animations.json` nutzt strikt 10–15 FPS für Idle/Walk/Telegraph/Shield und 20–22 FPS für Dash/Plasma-Slash-Smears.
- [x] **V.2 Viewport-/Letterbox-Regel:** Striktes Integer-Scaling `Math.max(1, Math.floor(Math.min(vw / 640, vh / 360)))` (`3x` = 1080p, `4x` = 1440p, `6x` = 4K) mit zentriertem 16:9-Letterboxing auf `#game-root`.

---

## Stufe 0 — Reset-Setup & Engine-Fundament

- [x] **0.1 PixiJS-8-Boot & 3-Schichten-Renderer** (`src/main.ts`, `src/render/PixiApp.ts`, `src/render/PixelWorldLayer.ts`, `src/render/LightLayer.ts`)
- [x] **0.2 `SpriteAnimator` & Datenlader** (`src/render/SpriteAnimator.ts`, `src/render/PlaceholderAtlas.ts`, `data/animations.json`, `data/enemies.json`, `data/items.json`, `data/weapons.json`)
- [x] **0.3 Fullscreen, HUD-Styling & F9-Debug-Panel** (`src/ui/styles.css`, `src/ui/HudController.ts`, `src/ui/InputController.ts`)
- [x] **0.4 Stufe-0-Abnahme:** `tsc --noEmit && vite build` fehlerfrei.

---

## Stufe 1 — Golden Room (Sektor 1: Frachtdeck)

- [x] **1.1 Raum-Geometrie, Kollisionen & 3/4-Top-Down-Bühne** (`640x360`, 2 Bodengruben, 4 dynamische Türrahmen, Y-Sortierung, Bodenschatten)
- [x] **1.2 Kapitän-Steuerung & Kampf-Core** (`src/core/GoldenRoomSim.ts`: 8-Wege-Walk, Thruster-Dash 0,20 s i-Frames über Gruben, 3-Hit-Plasma-Klinge mit 140 ms Buffer, Energieschild & Perfekt-Parade, 15–20 % kleinere Hurtbox)
- [x] **1.3 Standard-Gegner, Kisten & Magnet-Loot** (Korvetten-Pirscher mit 3-Frame-Telegraph + Flash + Audio-Cue, 2 zerstörbare Frachtkisten, Relikt-Drops im Bogen + magnetisches Einsammeln, keine direkten Credits)
- [x] **1.4 Game Feel, Licht-Layer & Audio-Hooks** (3 Frames Hit-Stop, 100 % White-Flash, exponentieller Screenshake, additive Licht-Sprites, Sporen-Partikel, WebAudio-SFX über `EventBus`)
- [ ] **1.5 Golden-Room-Assets & Vollbild-Abnahme** (erste Google-AI-Studio-Sheets über `assets/staging/` → `pixelize_sheet.py` → `assets/prod/` übernehmen und im Vollbild abnehmen)

---

## Spätere Stufen (Detailplanung erst nach Abnahme von Stufe 1)

- [ ] **Stufe 2:** Prozeduraler Sektor 1 komplett (3 Ebenen × 10–14 Räume, Minimap, Heilquelle, Crew-Rettung Mina, Miniboss, Sektor-1-Hauptboss, 24-Slot-Frachtraum, Teleporter-Extraktion).
- [ ] **Stufe 3:** Astro-Barter Shop (3/4-Top-Down, 4–12 Vitrinen, 4-Stufen-Preisreaktion, Split-Screen-Codex, Marktereignisse, Kasse, Dieb-Abfangen).
- [ ] **Stufe 4:** Port Solaris Promenade (Kael, Lyra, Vex, Nyx, Kapitäns-Tafel), Kapitänsquartier, Raumhafen (Docks I–IV + Top-Down-Schiff + 5. Tor) & Save/Load.
- [ ] **Stufe 5:** Sektoren 2–4, Omega-Anomalie, Dimensionsspirale, Cutscenes & finales Balancing.
