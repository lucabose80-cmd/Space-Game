# STARLIGHTER — Aufgabenliste (Clean Reset)

> **Status:** **Stufe 0**, **Stufe 1 (Golden Room V7.5)** und **Stufe 2 — Paket 2.1, 2.1.1 & 2.1.2 (`e2ed49d`)** sind auf `main` gepusht und grün gebaut (`tsc --noEmit && vite build`, 0 Fehler).
> **Zuletzt:** 2.2.1 Lift-Führungsschienen + Kippen vor Lukenschluss, Sturz in Geheimschlucht, Schild-Pose nach unten; davor 2.2.0 Captain-Größe in Angriffs-/Stim-Sheets (`artifacts/starlighter/HANDOFF.md`).
> **Aktueller Schritt:** **Playtest Paket 2.1.12** (Fall-/Aufsteh-Animation, ganzer Art-Gen-Boden Kryo/Boss, Boss-Siegel unter Captain; vorher 2.1.11: (Ankunftsgang, Unterkante Kryo/Boss, Lift-Plattform; 2.1.10: Schott-Layouts; 2.1.9: Ankunft auf Landeplattform, Schnittkanten, neue Abgrund-Layouts; Plan: `artifacts/starlighter/docs/PAKET_2_1_9_PLAYTEST_FIXES.md`) → danach **Paket 2.2** (neue Sektor-1-Gegnerarchetypen, räumliche Relikt-Anomalien im `[I]`-Frachtraum & Notfall-Teleporter/Sprung-Bake).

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

- [x] **2.1 Prozeduraler Sektor-1-Generator, Raum-Übergänge & dynamische `7×7`-Radar-Map:** Mulberry32-Generator (`3 Ebenen × 10–14 Räume`), 6 Topologie-Invarianten + `40×22`-BFS-Validator, Multi-Room-Persistenz, Live-`3×3`-Minimap & `7×7`-`[M]`-Radar-Map. (Auf `main` gepusht.)
- [x] **2.1.1 Sektor-1 Playtest-Feinschliff (9 Fixes):** Kampf-Truhenregel (Truhen erst nach Gegner-Clear, Türen erst nach Truhen-Öffnung), Widescreen-Echo-Log (`72cqw`), kompakter Geheimraum (`sector1_subdeck_bg.png`) + Decken-Bergungsseil (`return_grapple.png`), Retro-Sci-Fi-Gadget-Icons (`beacon_return.png`, `beacon_portal.png`). (Auf `main` gepusht.)
- [x] **2.1.2 Sektor-1 Architektur-Feinschliff (10 Playtest-Fixes):**
  - Kavität-geclippte Schotts (`door_arch_{n,s,w,e}_{closed,half}.png`) & Boss-Warndurchgänge (`door_boss_{n,s,w,e}.png`) direkt **hinter** den Raum-Türbögen (0 aufgesetzte Sprites/Plaketten).
  - Verwitterte Sektor-1-Schrott-/Rost-Bergungstruhe (`v7_crate_sector1.png`).
  - Größere, klar lesbare Schrift/Tasten/Preise/LCD-Werte im `[I]`-Inventar & `[E]`-Truhenmenü (`src/ui/styles.css`).
  - Monumentale fest im Raum verbaute **Kryo-Med-Kammer** (`sector1_heal_bg.png` + `heal_chamber_{canopy,spent}.png`) mit echtem **1:1-Vollgrößen-Kapitän** (`34 px`, kein Schrumpfen!) + Scan-Strahl, danach dauerhaft erloschen.
  - Umwelt-Schrott & defekte Technik (`debris_{pipes,thruster,scrap,barrel}.png` als Deckung + zerschlagbare Trümmer).
  - Belebtes integriertes **Wrack-Lager** (`sector1_camp_bg.png` mit bodenverschraubtem Terminal, Generator, Arbeitslampe, Kabeln & Schrott).
  - Epische integrierte **Boss-Bodenluke** (`sector1_boss_bg.png` + `boss_hatch_open.png`, `186×165` mit beleuchtetem Unterdeck-Treppenhaus).
  - Tiefe Unterdeck-Stahlträger (`abyss_depth_tile.png`) + nahtloser Union-Masken-Compositor für **6 dynamische Moonlighter-Schlucht-Templates** (`island_abyss`, `grand_canyon`, `l_chasm_wing`, `twin_catwalks`, `staggered_gorges`, `scrapyard_bay`).
  - Ausgewogener Geheimabgrund-Indikator (`2,0 s` gestaffelte 3-Funken-Kaskade `pit_sparkle.png`, Peak `alpha 0.80` + Nahbereichs-Glint + leiser Ton).
- [ ] **2.1.3 Raum-Integration statt „Sticker“ (Playtest 2.1.2, VOR 2.2):** Vollständige Ursachen-/Lösungs-Spezifikation in [`artifacts/starlighter/docs/PAKET_2_1_3_RAUM_INTEGRATION.md`](artifacts/starlighter/docs/PAKET_2_1_3_RAUM_INTEGRATION.md). Kurz: (A) gemeinsame Raum-Tönung für alle Umgebungs-Sprites, (B) gestufte Wand-AO im Compositor, (C) Spezialdecks als Objekt-Splice auf Original-Basisboden + Rohre an Wände anschließen, (D) Props neu nach Palette/Despeckle/Größe/Kontaktschatten/Gruppen-Platzierung + Truhen-Öffnungsanimation; Einzelpunkte: Geheimgruben-Sparkle → Luftzug-Staub, Türblätter im Wandmaterial + Gleit-Animation, Boss-Luke (Rahmen aus BG, Flügel-Sequenz ~2 s, einfacher Schacht), Kryo (3 s Heilung, ruhiger Scan, Schweben −4 px), Camp-Kante, Bio-Ampulle zentrieren/vergrößern, Gadget-Icons 32 px + Hover.
  - **2.1.3 Fortschritt (Stand `3d50ddb`, Build grün, im Browser geprüft):** ✅ A Raum-Tönung (`envTintFor`/`multiplyTint`), ✅ B Wand-AO (`stampWallOcclusion`), ✅ Sparkle → Luftzug-Staub, ✅ Kryo 3 s + ruhiger Scan + Schweben, ✅ Gadget-Icons 32 px + Hover, ✅ Relikte zentriert, ✅ D Trümmer (`debris_*.png`) + Truhe (`v7_crate_sector1.png` 4 Frames `32×40`, Squash→Überschwinger→offen, `animations.json` `opening`) neu per Art-Gen → Palette/Despeckle/lineless/Kontaktschatten (`scripts/p213_common.py`, `extract_p213_{debris,crate}.py`; Rohbilder in `assets/staging/p213/`, gitignored), ✅ Gruppen-Platzierung in `room_templates.json`, ✅ `gen_asset.py` läuft in Cloud-Sessions ohne lokalen Key (Proxy injiziert, kein `?key=`).
  - **2.1.3 Teil 3 (Stand siehe `git log`):** ✅ Spezialdecks Heil/Boss/Lager sind jetzt **Original-Basisdeck + nur das Objekt** (`scripts/compose_setpiece_deck.py`: Differenz-Maske mit Closing/Fill-Holes, Palette-Mapping, Kontaktschatten, kleine angeschnittene Boden-Objekte entfernt, schmale Rohre laufen mit Flansch-Kappe in die Wand) → identischer Boden & Wände wie in Normalräumen, ✅ Boss-Luke: Rahmen aus BG, Torflügel (`boss_hatch_leaf_{l,r}.png`) gleiten ~2 s (`HATCH_OPEN_TICKS=128`, `prop.openTicks`, LEDs rot→grün, Dampf, Shake, `[E]` erst nach Ende) über einfachem Schacht (`boss_hatch_shaft.png`, Art-Gen → Palette), ✅ Türen: Wandmaterial-Türblätter (`door_leaf_{n,s,w,e}.png`, `extract_p213_doors.py`) fahren per Sub-Rect-Textur in den Sturz (Schließen 12 Ticks + Schlag/Shake, Öffnen 4 Entriegeln + 18 Gleiten), Boss-Tür ohne Alpha-Flackern, ✅ F9: `BOSS-LUKE` / `WRACK-LAGER`-Sprung.
  - **2.1.3 abgeschlossen (Teil 5):** ✅ `sfx:ui_hover` (HUD-Delegation auf `.art-beacon`/`.inv-slot.has-item`), ✅ Schleusen-Kollision erst bei ≥70 % offen (`doorAnimTicks > 5` blockiert), ✅ `scripts/check_prop_integration.py` (Palette/Inseln/dunkle Ober-Linkskante/Relikt-Zentrierung/Deck-Farbzahl → `ALLES OK`), `p213_common.finalize()` snappt Props exakt auf Palette. Rohbilder in `assets/staging/p213/` (gitignored) – bei Neuextraktion neu generieren (`gen_asset.py` läuft in Cloud-Sessions ohne Key). **Nächster Schritt: Vercel-Playtest 2.1.3 → dann Paket 2.2.**
- [x] **2.1.4 Playtest-Fixes 2.1.3 (VOR 2.2):** Plan mit Ursachen, Dateien und Abnahmekriterien in [`artifacts/starlighter/docs/PAKET_2_1_4_PLAYTEST_FIXES.md`](artifacts/starlighter/docs/PAKET_2_1_4_PLAYTEST_FIXES.md), Session-Schnitt 1–6.
  - [x] A Ebenenwechsel-Überlappung (Boss-Raum-Zustand wird in Startraum der neuen Ebene persistiert)
  - [x] B Bio-Ampullen-Icon neu (8×15 oben links + Streupixel) & Mengen-Zahlen pixelgenau
  - [x] C Truhe als verrostete Metalltruhe (Designsprache der UI) + gealtertes Truhen-UI
  - [x] D Kollision für gebackene Set-Piece-Objekte (`data/setpiece_blockers.json`)
  - [x] E Trümmer-Integration nach Moonlighter-Prinzip (Boden-Dekor, Pfützen, Krümel, Wand-/Grubennähe)
  - [x] F Türen als Wand-Variante mit Frame-Sheet (seitlich öffnend)
  - [x] G Ausgangs-Sequenz: Tür/Luke schließt hinter Kapitän, dann Raumwechsel
  - [x] H Boss-Schacht als begehbare Liftplattform
  - [x] I Wandvarianten Kryo/Boss (Rohre ohne Überlappung, keine offenen Enden)
  - [x] J Geheimschlucht erkennbar (Kanten-Detail + Licht aus der Tiefe + Staub)
- [x] **2.1.5 Integrations-Fixes nach Playtest 2.1.4 (VOR 2.2):** Plan mit Befund, Ursachen, Dateien und Abnahme in [`artifacts/starlighter/docs/PAKET_2_1_5_INTEGRATION_FIXES.md`](artifacts/starlighter/docs/PAKET_2_1_5_INTEGRATION_FIXES.md), Session-Schnitt 1–6. Grundregel: lieber weglassen als Sticker.
  - [x] A Boden-Decals + Laufzeit-Rand der Geheimschlucht entfernen
  - [x] F Rohr-Enden in Kryo/Boss/Camp: Bodengitter, Flansch oder defekt; Kryo-Rohr anschließen
  - [x] C Kiste: 2.1.3-Silhouette + Rost-Titan-Farbe + 10 Öffnungs-Frames mit Innenraum
  - [x] D Türen als Wandsegment-Sprites je Richtung, 12 Frames, Naht-Test = 0
  - [x] E Boss-Lift: Plattform fährt hoch, dann mit Roboter runter (Maske statt Crop)
  - [x] B Trümmer aus Deck-Material in Reihen/Clustern (Tonne bleibt, scrap/pipes/thruster raus)
  - [x] G Geheimschlucht mit eigenen Bruchkanten-Sprites + gemaltem Schein
- [x] **2.1.6 Playtest-Fixes nach 2.1.5:** Plan/Befund in [`artifacts/starlighter/docs/PAKET_2_1_6_PLAYTEST_FIXES.md`](artifacts/starlighter/docs/PAKET_2_1_6_PLAYTEST_FIXES.md).
  - [x] A Truhe neu nach Moonlighter-Bauweise (Art-Gen, offen = Deckel hinten + dunkler Innenraum)
  - [x] B Rohrenden in echten Bodenrosten, Kryo-Rohr an Plattform angeschlossen, Schadensanzeigen (Dampf, Funken, Kabel, Lampenflackern)
  - [x] C Boss-Lift als Tiefen-Frames (füllt Öffnung bündig, Roboter fährt im Maßstab mit)
  - [x] D Türen per Art-Gen auf dem echten Deck-Ausschnitt, Seiten ohne Scherung
- [x] **2.1.7 Playtest-Fixes nach 2.1.6:** [`artifacts/starlighter/docs/PAKET_2_1_7_PLAYTEST_FIXES.md`](artifacts/starlighter/docs/PAKET_2_1_7_PLAYTEST_FIXES.md).
  - [x] A Lift: Roboter bis Lukenschluss sichtbar; Ankunft Ebene ≥2 auf Lift-Ankunftsdeck (Plattform fährt mit Roboter hoch, Luke schließt)
  - [x] B Türen: Roboter geclippt (kein Durchschauen), W/E mit Hazard-Mittelplatte
  - [x] C Rohrnetz Kryo + Boss als ein Art-Gen-Bild (Rohre enden mit Kragen im Boden, freie Bodengitter dampfen), Hängekabel/Funken entfernt
- [x] **2.1.12 Playtest-Fixes nach 2.1.11:** Fall-/Aufsteh-Animation (Art Gen), Kryo/Boss ohne Objektmaske, Boss-Siegel z=6; Details `HANDOFF.md` → „2.1.12“.
- [x] **2.1.11 Playtest-Fixes nach 2.1.10:** Ankunft nur angedeutet (Schwarzbild/Rumpeln, dann Absturz ins Startdeck; ersetzt Landeplattform), Doppellinie am Unterrand Kryo/Boss, Lift-Plattform mit Rand + Raumpalette; Details `HANDOFF.md` → „2.1.11“.
- [x] **2.1.10 Schott-Layouts:** Wandsegmente im Raum (Templates `schott_halls`, `schott_lanes`), per Art-Gen auf dem echten Deck, Kollision + BFS; Details `HANDOFF.md` → „2.1.10“.
- [x] **2.1.9 Playtest-Fixes nach 2.1.8:** [`artifacts/starlighter/docs/PAKET_2_1_9_PLAYTEST_FIXES.md`](artifacts/starlighter/docs/PAKET_2_1_9_PLAYTEST_FIXES.md).
  - [x] A Schnittkanten Boss/Kryo, B Plattform dunkler, C Ankunftsraum Landeplattform + Beam-Animation, D drei neue Abgrund-Layouts
- [ ] **2.2 Sektor-1-Gegnerroster, räumliche Fracht-Anomalien & Rückkehr-Gadgets:** Neue Sektor-1-Archetypen (`ENEMY_DESIGN_AI_GUIDELINE.md`, echte Art-Gen-Sprites), 24-Slot-Frachtraum-Anomalien (Zerbrechlich, Richtungsgebunden, Korrosiv, Magnetisch, Verflucht), Notfall-Teleporter & 2-Wege-Sprung-Bake.
- [ ] **2.3 Crew-Rettung (Mina), Miniboss + Corrupted-Ebene 2 & Sektor-1-Hauptboss:** Story-Raum, mehrphasige Boss-KI mit Telegraphs, Boss-Bar & echter Sektor-1-Run-Abschluss.

---

## Spätere Stufen

- [ ] **Stufe 3:** Astro-Barter Shop (3/4-Top-Down, 4–16 Tische + 4 Sicherheits-Vitrinen, deterministische Festkomma-5-Stufen-Preis-Engine, Split-Screen-Codex mit Dual-Input Maus+Gamepad, Marktereignisse, 9 Deko-Multiplikatoren, Kasse inkl. Timeout-Regel, Dieb-Abfangen, reaktiver Wishlist-Container-Sync).
- [ ] **Stufe 4:** Port Solaris Promenade (Kael mit Normal-/Elementarpfad, Lyra, Vex, Nyx, Kapitäns-Tafel), Kapitänsquartier (Kojen-Overheal & Schild-Ladungen), diskreter `TAG ↔ NACHT`-Automat, Raumhafen (Docks I–IV + Top-Down-Schiff + 5. Tor) & deterministisches Auto-Save.
- [ ] **Stufe 5:** Sektoren 2–4 (inkl. Gefahrenpfützen & Multi-Segment-/Node-Bossen), Omega-Anomalie (2-Phasen-Endboss), Dimensionsspirale, Cutscenes & finales Balancing.
- [ ] Offen (klein): `block_up` Schild-Pose (analog `block_down`), Titan-Rüstung Posen, `walk_up`/`step_right` Kuppelgröße ±2 px – Details `HANDOFF.md` → „Worauf man achten soll“.
- [x] 2.2.2 Rutsch-/Absturz-Frames auf dem kippenden Lift (`artifacts/starlighter/HANDOFF.md` → „2.2.2“).
