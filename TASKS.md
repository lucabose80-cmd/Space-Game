# STARLIGHTER — Aufgabenliste (Clean Reset)

> **Status:** Vorbereitung abgeschlossen. **Wartet auf ausdrückliche Startfreigabe** (siehe `AGENTS.md` & `HANDOFF.md`).
> Nach jedem abgeschlossenen Paket: Haken setzen, kurz prüfen (`typecheck`/`build`) und bei Bedarf frischen Chat für das nächste Paket starten.

---

## Vor Start zu klären (aus `HANDOFF.md`)

- [ ] **V.1 Animations-FPS angleichen:** Entscheiden, ob `idle` (8 FPS) und `dash` (20 FPS) als Ausnahmen erlaubt bleiben oder strikt auf 10–15 FPS (Smears 20–24 FPS) vereinheitlicht werden.
- [ ] **V.2 Viewport-/Letterbox-Regel festlegen:** Verhalten bei nicht ganzzahligen oder kleineren Viewports (< `1920x1080`, z. B. Laptop `1366x768` / `1440x900`) verbindlich festlegen (z. B. größtmöglicher Integer-Scale mit Letterbox vs. Fallback auf `1x`/`2x`).

---

## Stufe 0 — Reset-Setup & Engine-Fundament

*Relevante Spec-Abschnitte: `3` (Grafik/Architektur), `4` (Animations-Manifest), `6` (HUD/UX), `7` (Struktur), `9` (Roadmap).*
*Bereits vorhanden: `package.json`, `vite.config.ts`, `index.html`, `src/core/EventBus.ts`, `src/core/FixedStepLoop.ts`, `data/animations.json`, `data/palettes/*`, `scripts/pixelize_sheet.py`.*

- [ ] **0.1 PixiJS-8-Boot & 3-Schichten-Renderer**
  - `src/main.ts`, `src/render/PixiApp.ts`, `src/render/PixelWorldLayer.ts` (`640x360` RenderTexture, `nearest`, ganzzahliges Scaling + 16:9-Letterboxing), `src/render/LightLayer.ts` (native Auflösung).
  - Abnahme: `pnpm --filter @workspace/starlighter build` fehlerfrei; 640×360-Fläche ohne Mixels/Blur im 16:9-Rahmen.
- [ ] **0.2 `SpriteAnimator` & Datenlader**
  - `src/render/SpriteAnimator.ts` liest ausschließlich `data/animations.json`, unterstützt `flipX`, `anchor: [0.5, 1.0]` und separate Overlay-Sprites (`64x64`).
  - Abnahme: Manifest-Parsing + Fallback-Platzhalter sauber typsicher (`typecheck` grün).
- [ ] **0.3 Fullscreen, HUD-Styling & F9-Debug-Panel**
  - `src/ui/HudController.ts`, `src/ui/DebugPanel.ts`, CSS für `#game-root`, Safe-Zone, `F11`/Button-Fullscreen.
  - F9-Toggles verdrahten: Szenensprung, Texel-Grid (`16x16`), Hitbox-/Hurtbox-Overlay, Licht-Layer-Toggle, Gegner-Respawn, `+10.000 CR`, Siegel-/Kapitel-Schalter, FPS- & Scale-Anzeige.
  - Abnahme: Alle F9-Controls reagieren ohne Konsolenfehler; 60-Hz-Loop läuft entkoppelt.
- [ ] **0.4 Stufe-0-Abnahme & Handoff**
  - Typecheck + Vite-Build grün; `HANDOFF.md` aktualisieren; **neuen Chat für Stufe 1 starten**.

---

## Stufe 1 — Golden Room (Sektor 1: Frachtdeck)

*Relevante Spec-Abschnitte: `2` (Kapitän & Sektor 1), `3`, `4`, `5` (Kampf/Steuerung), `6` (HUD & Audio-Hooks), `8` (Asset-Pipeline).*

- [ ] **1.1 Raum-Geometrie, Kollisionen & 3/4-Top-Down-Bühne**
  - Frachtdeck-Raum (`640x360`), orthogonale Raumgrenzen, Y-Sortierung, Bodenschatten, statischer Hintergrund getrennt von dynamischen Objekten.
- [ ] **1.2 Kapitän-Steuerung & Kampf-Core (`src/core/`)**
  - 8-Wege-Bewegung (`WASD`), 3-Hit-Kombo (`140 ms` Buffer, Finisher-Knockback), Thruster-Dash (`0,18–0,20 s` i-Frames), Energieschild + Perfekt-Parade (`EN`), Hurtbox 15–20 % kleiner als Sprite.
- [ ] **1.3 Standard-Gegner, Kisten & Magnet-Loot**
  - 1 Sektor-1-Gegner mit Telegraph (2–4 Frames + Flash + Audio-Event), Angriff, Tod; zerstörbare Kisten; Relikt-Drops (keine direkten Credits!) mit magnetischem Bogen.
- [ ] **1.4 Game Feel, Licht-Layer & Audio-Hooks**
  - 3 Frames (~50 ms) Hit-Stop, 100 % White-Flash, exponentieller Screenshake, additive Licht-Sprites, Vignette, Ambient-Partikel, WebAudio-Event-Hooks (`sfx:*`).
- [ ] **1.5 Golden-Room-Assets & Vollbild-Abnahme**
  - Kapitän-, Gegner-, Slash- & Raum-Assets über `assets/staging/` → `pixelize_sheet.py` → Sichtprüfung → `assets/prod/`.
  - Erst weiter zu Stufe 2, wenn der Golden Room auf Vollbild visuell und spielerisch abgenommen ist.

---

## Spätere Stufen (Detailplanung erst nach Abnahme der Vorstufe)

- [ ] **Stufe 2:** Prozeduraler Sektor 1 komplett (3 Ebenen × 10–14 Räume, Minimap, Heilquelle, Crew-Rettung Mina, Miniboss, Sektor-1-Hauptboss, 24-Slot-Frachtraum, Teleporter-Extraktion).
- [ ] **Stufe 3:** Astro-Barter Shop (3/4-Top-Down, 4–12 Vitrinen, 4-Stufen-Preisreaktion, Split-Screen-Codex, Marktereignisse, Kasse, Dieb-Abfangen).
- [ ] **Stufe 4:** Port Solaris Promenade (Kael, Lyra, Vex, Nyx, Kapitäns-Tafel), Kapitänsquartier, Raumhafen (Docks I–IV + Top-Down-Schiff + 5. Tor) & Save/Load.
- [ ] **Stufe 5:** Sektoren 2–4, Omega-Anomalie, Dimensionsspirale, Cutscenes & finales Balancing.
