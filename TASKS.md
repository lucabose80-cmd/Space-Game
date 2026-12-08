# STARLIGHTER — Aufgabenliste (Clean Reset)

> **Status:** Stufe 0, Stufe 1 (Golden Room V7.5) und Stufe 2 bis einschließlich **2.1.14** sind umgesetzt, Build grün (`tsc --noEmit && vite build`).
> **Aktueller Schritt:** **Paket 2.2** – Plan: [`artifacts/starlighter/docs/PAKET_2_2_GEGNER_ANOMALIEN_GADGETS.md`](artifacts/starlighter/docs/PAKET_2_2_GEGNER_ANOMALIEN_GADGETS.md). A0 + A1 erledigt, Spinne (A2) im Spiel → **Abnahme Spinne**, dann A3 Schienenläufer / A4 Lade-Mech (KI steht schon, es fehlen nur Sprites).
> Details zu allen erledigten Paketen (Was/Wie/Warum): Root-`HANDOFF.md` bis 2.1.12, `artifacts/starlighter/HANDOFF.md` ab 2.1.13.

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

### Erledigt
- [x] **2.1** Prozeduraler Sektor-1-Generator (Mulberry32, `3 Ebenen × 10–14 Räume`, BFS-Validator), Raum-Übergänge, `3×3`-Minimap & `7×7`-`[M]`-Radar-Map.
- [x] **2.1.1** Playtest-Feinschliff (Kampf-Truhenregel, Echo-Log, Geheimraum + Bergungsseil, Gadget-Icons).
- [x] **2.1.2** Architektur-Feinschliff (Schotts, Kryo-Kammer 1:1, Wrack-Lager, Boss-Luke, 6 Schlucht-Templates, Debris).
- [x] **2.1.3** Raum-Integration statt „Sticker“ – [`PAKET_2_1_3_RAUM_INTEGRATION.md`](artifacts/starlighter/docs/PAKET_2_1_3_RAUM_INTEGRATION.md) (Raum-Tönung, Wand-AO, Spezialdecks als Objekt-Splice, Props/Truhe neu, Türblätter, `check_prop_integration.py`).
- [x] **2.1.4** Playtest-Fixes A–J – [`PAKET_2_1_4_PLAYTEST_FIXES.md`](artifacts/starlighter/docs/PAKET_2_1_4_PLAYTEST_FIXES.md).
- [x] **2.1.5** Integrations-Fixes A–G – [`PAKET_2_1_5_INTEGRATION_FIXES.md`](artifacts/starlighter/docs/PAKET_2_1_5_INTEGRATION_FIXES.md).
- [x] **2.1.6** Truhe (Moonlighter-Bauweise), Rohrenden in Rosten, Boss-Lift-Tiefenframes, Art-Gen-Türen – [`PAKET_2_1_6_PLAYTEST_FIXES.md`](artifacts/starlighter/docs/PAKET_2_1_6_PLAYTEST_FIXES.md).
- [x] **2.1.7** Roboter-Clip in Türen, Rohrnetz als ein Art-Gen-Bild, Lift bis Lukenschluss – [`PAKET_2_1_7_PLAYTEST_FIXES.md`](artifacts/starlighter/docs/PAKET_2_1_7_PLAYTEST_FIXES.md).
- [x] **2.1.8** Rohre enden im Boden (Kragen), Dampf aus freien Gittern (`HANDOFF.md` → „2.1.8“).
- [x] **2.1.9** Schnittkanten, Plattform dunkler, Landeplattform + Beam, 3 neue Abgrund-Layouts – [`PAKET_2_1_9_PLAYTEST_FIXES.md`](artifacts/starlighter/docs/PAKET_2_1_9_PLAYTEST_FIXES.md).
- [x] **2.1.10** Schott-Layouts (`schott_halls`, `schott_lanes`).
- [x] **2.1.11** Ankunft per Absturz ins Startdeck, Unterkante Kryo/Boss, Lift-Plattform bündig.
- [x] **2.1.12** Fall-/Aufsteh-Animation, ganzer Art-Gen-Boden Kryo/Boss, Boss-Siegel z=6.
- [x] **2.1.13 / b–d** Kryo/Boss-Unterkante, Kryo-Schweben + Heil-Pose, Seiten-/Südtüren weich ausgeblendet.
- [x] **2.1.14a** Captain-Größe in Angriffs-/Stim-Sheets (Commits „2.2.0“) – [`FINDING_SPRITE_GROESSE_ANGRIFFE.md`](artifacts/starlighter/docs/FINDING_SPRITE_GROESSE_ANGRIFFE.md).
- [x] **2.1.14b** Lift-Führungsschienen, Kippen vor Lukenschluss, Sturz in Geheimschlucht, `block_down` (Commit „2.2.1“).
- [x] **2.1.14c** Rutsch-/Absturz-Posen auf dem kippenden Lift (Commit „2.2.2“).

### Offen
- [ ] **2.2 Gegner-Roster, Fracht-Anomalien & Rückkehr-Gadgets** – Plan: [`PAKET_2_2_GEGNER_ANOMALIEN_GADGETS.md`](artifacts/starlighter/docs/PAKET_2_2_GEGNER_ANOMALIEN_GADGETS.md)
  - [x] **A0** Konzeptbilder: 4 unterschiedliche Entwürfe je Gegner (Achsen-Schütze, Schildträger, Huscher) → **Nutzer wählt** ✅ gewählt: Sensor-Schienenläufer (~32 px), Lade-Mech (~40 px), Schrott-Spinne (~24 px)
  - [x] **A1** Gegner-KI je Archetyp (`src/core/enemyAi.ts`): Spinne Stop-and-Go-Vorstoß, Schienenläufer Achsen-Salve, Lade-Mech Front-Schild + Schildstoß, `sfx:hit_blocked`, Spawn-Pool nur mit fertigen Sprites; Test `enemy_ai`
  - [ ] **A2** Schrott-Spinne: Sprites nachgebessert + im Spiel (Raum-Pool, F9 `+ SPINNE`), Clip `docs/preview/p22a_spider_ingame.gif` → **Nutzer-Abnahme**
  - [x] **A2b** Spinne „Bohrer steckt fest“: eigene Art-Gen-Animation rechts/links/oben/unten (`stuck_*`), Funken/Bröckel-VFX `vfx_drill_sparks`, Ruckel-Zittern, Festhängen **nur an Wand/Hindernis** (Abgrundkante = normales Abbremsen), gepanzerter Rücken (Schaden nur im Recover), Clip `docs/preview/p22a_spider_stuck.gif`
  - [x] **A2c** Playtest-Fixes Spinne: Sprites entrauscht (`clean_sprite`: Einzelpixel/Kerben → ruhige Farbflächen), Bohrer endet sichtbar **an** der Hindernis-/Wandkante statt darüber (bündig schieben + Wand/Hindernis-Versatz, `stuck_up` Spitze abgeschnitten, Seite = `stuck_side_b`), Mahl-Bröckel statt Dauerfunken, Vorstoß doppelt so weit (~52 → ~103 px)
  - [x] **A2d** Spinne KI/Kollision + Look: greift auch an, wenn Kiste/Schrott/Tonne dazwischen liegen oder der Spieler direkt davor steht (nur Abgrund verhindert den Stoß), nie mehr tatenlos auf der Stelle (blockierte Etappe weicht 90° aus, Flow-Field-Null → direkt), diagonaler Aufprall rammt fest (Fortschritt entlang Stoßrichtung), Schrott/Tonne/Kiste für Gegner 6 px höher (kein Durchfliegen); Sprites per Mittelwert statt Modus heruntergerechnet (weiche Verläufe wie Krabbler)
  - [x] **A2e** Spinne Farben kräftiger: Palette nach dem Mitteln in Kontrast (×1,45 um Helligkeit 0,22) und Sättigung (×1,3) gestreckt (`punch_palette`) – Mitteln hatte Schatten/Glanz weggespült
  - [x] **A2f** Spinne Farbwelt wie Krabbler: `match_house_palette` (Körper Blaugrau s≈0,24–0,34 statt Grau, Auge gedecktes Mint statt Neon, Gold s≤0,5, Schatten Richtung Pflaume)
  - [x] **T1** Türen: Konzept B verworfen (Sticker-Look, zurückgenommen); alte Türen gezielt nachgebessert (N Blatt-/Wandfuß, S Stufe bündig, E = gespiegelte W) – `scripts/fix_p22_door_pixels.py`
  - [~] **S** Sound-Rework: 47 Töne selbst synthetisiert als Klang-Familien (Klinge/Großschwert/Schild/Kapitän, je Gegner ein Material), Set A eingebaut, Abprallen spielt keinen Treffer-Ton mehr; 4. Runde nach Referenz-Messung: leiser/dunkler/Resonatoren statt Pings, gemeinsamer Raumhall, neu Schritte + Rolle + Raum-Atmo → **Nutzer hört im Spiel ab**, dann Lautstärken/Einzeltöne nachbessern; 5. Runde: Glocken/Dur raus, düstere Drones/Metallschalen, Abgrund-Atmo; 6. Runde: alles knapp eine Oktave tiefer/dunkler, Kampf als tiefer Schlag + Knack statt Klingeln (Zentroide 50–650 Hz)
  - [~] **A3** Sensor-Schienenläufer: Sprites + Front-/Rückansicht (dreht in Fahrtrichtung), rollende Räder, Pixel-Art-Projektil + Einschlag, eigene Töne, Raum-Pool + Debug-Knopf → **Nutzer-Abnahme** (Oben-Ansicht nachgenerieren, sobald Bild-Kontingent frei)
  - [~] **A4** Lade-Mech: Sprites, Animationen, Debug-Button; A4b scharf, A4c 52 px / träge / Vorstoß ~53 px → **Nutzer-Abnahme**, Schildrichtung hoch/runter offen
  - [ ] **A5** Raum-Komposition (2–3 Archetypen je Raum, Ebenen-Skalierung)
  - [ ] **B** Fracht-Anomalien im `[I]`-Frachtraum (Rand-Bindung, Stabilisator, Fragil, Instabil, Unbekanntes Signal)
  - [ ] **C** Notfall-Teleporter (1-Weg, `[E]` halten) & 2-Wege-Sprung-Bake
- [ ] **2.3 Crew-Rettung (Mina), Miniboss + Corrupted-Ebene 2 & Sektor-1-Hauptboss:** Story-Raum, mehrphasige Boss-KI mit Telegraphs, Boss-Bar & echter Sektor-1-Run-Abschluss.

---

## Spätere Stufen

- [ ] **Stufe 3:** Astro-Barter Shop (3/4-Top-Down, 4–16 Tische + 4 Sicherheits-Vitrinen, deterministische Festkomma-5-Stufen-Preis-Engine, Split-Screen-Codex mit Dual-Input Maus+Gamepad, Marktereignisse, 9 Deko-Multiplikatoren, Kasse inkl. Timeout-Regel, Dieb-Abfangen, reaktiver Wishlist-Container-Sync).
- [ ] **Stufe 4:** Port Solaris Promenade (Kael mit Normal-/Elementarpfad, Lyra, Vex, Nyx, Kapitäns-Tafel), Kapitänsquartier (Kojen-Overheal & Schild-Ladungen), diskreter `TAG ↔ NACHT`-Automat, Raumhafen (Docks I–IV + Top-Down-Schiff + 5. Tor) & deterministisches Auto-Save.
- [ ] **Stufe 5:** Sektoren 2–4 (inkl. Gefahrenpfützen & Multi-Segment-/Node-Bossen), Omega-Anomalie (2-Phasen-Endboss), Dimensionsspirale, Cutscenes & finales Balancing.
- [ ] Offen (klein): `block_up` Schild-Pose (analog `block_down`), Titan-Rüstung Posen, `walk_up`/`step_right` Kuppelgröße ±2 px – Details `HANDOFF.md` → „Worauf man achten soll“.
