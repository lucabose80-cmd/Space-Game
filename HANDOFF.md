# STARLIGHTER — aktuelle Übergabe (Einstieg für neue Chats)

## Status

**Stufe 0 (Fundament)**, **Stufe 1 (Golden Room V7.5 · Retro-Keramik-Roboter Variante C)** sowie **Stufe 2 — Paket 2.1, 2.1.1 & 2.1.2 (`e2ed49d`)** sind auf `main`.
**Paket 2.1.2 (2. Playtest-Architektur-Feinschliff: 10 Punkte)** ist grün gebaut (`pnpm --filter @workspace/starlighter run build` → `tsc --noEmit && vite build`, 0 Fehler), über `150/150` generierte Ebenen + 4-Tür-BFS auf allen 6 neuen Schlucht-Templates, 5 Headless-60-Hz-Simulationstests & Live-Chromium-Screenshots (`Rot 0 · Mixels 0`, 0 Page-Errors) verifiziert.
`V1/` blieb komplett unberührt (Referenz & Rollback).

---

## Wichtige Pfade (Clean Reset)

- **Projekt:** `artifacts/starlighter/`
- **Regeln & Aufgaben:** `AGENTS.md`, `TASKS.md`, `HANDOFF.md`
- **Verbindliche Spezifikationen:**
  - `artifacts/starlighter/docs/STARLIGHTER_MASTER_SPEC.md` (Master-Spec inkl. Variante-C-Heldenkanon)
  - `artifacts/starlighter/docs/STARLIGHTER_SYSTEMS_BLUEPRINT.md` (Deep-Research-Architektur: 9-Layer, Weapon-Swap, 4 Kollisions-Fixes, BFS-Dungeon-Invarianten, Festkomma-5-Stufen-Preis-Engine, Fracht-Anomalien, Dual-Input)
  - `artifacts/starlighter/docs/ENEMY_DESIGN_AI_GUIDELINE.md` (9 Archetypen, 4-Phasen-KI `POSITION → TELEGRAPH → EXECUTE → RECOVER`, `sfx:hit_blocked`)
  - `artifacts/starlighter/docs/VISUAL_REFERENCE_ANALYSIS.md` (exakte `640×360`-Pixelmessungen & Bewegungsgesetze aus 80 Referenzen / 54 animierten Clips)
- **Daten-Manifeste:** `artifacts/starlighter/data/{animations.json,armors.json,enemies.json,items.json,weapons.json,room_templates.json}` & `data/palettes/{captain.json,sector1_corvette.json}`
- **Core (60 Hz, renderfrei):** `artifacts/starlighter/src/core/{EventBus.ts,FixedStepLoop.ts,types.ts,combat.ts,SectorGenerator.ts,GoldenRoomSim.ts}`
- **Renderer & Audio:** `artifacts/starlighter/src/render/{PixiApp.ts,PixelWorldLayer.ts,LightLayer.ts,SpriteAnimator.ts,PlaceholderAtlas.ts,AudioEngine.ts}`
- **4-Ecken-HUD, Art-Gen Modals & Input:** `artifacts/starlighter/index.html`, `src/ui/{styles.css,HudController.ts,InputController.ts}`
- **Szene & Einstieg:** `artifacts/starlighter/src/scenes/GoldenRoomScene.ts`, `src/main.ts`
- **V7-Asset-Pipeline & Style-Anker (nie ins Web-Bundle):**
  - Kuratierte Stil-Referenzanker für zukünftige Generierungen (`--ref`):
    `artifacts/starlighter/assets/refs/{hero_mk1_robot_master.png,hero_mk2_titan_master.png,mob_sector1_crab_master.png,crate_sector1_ortho_master.png}`
    sowie `artifacts/starlighter/assets/prod/ui/ui_chest_panel.png` als verbindlicher Retro-Sci-Fi-UI-Stilanker (oliv-graues Titan + Messingnieten + leuchtendes Holo-Cyan).
  - Offline-Generator (`gemini-3-pro-image-preview`): `artifacts/starlighter/scripts/gen_asset.py`
  - Wiederverwendbarer `1×1`-Extraktor: `artifacts/starlighter/scripts/extract_v7_prod.py`
  - Rohbilder-Staging (gitignored außer `.gitkeep`): `artifacts/starlighter/assets/staging/`
  - Freigegebene Produktions-Sprites (werden beim Build nach `dist/public/assets/prod/` kopiert):
    `artifacts/starlighter/assets/prod/{armors/,props/,vfx/,ui/,ui/icons/,ui/map/}`
- **Art-Referenzen (nur Stil-/Qualitätsreferenz, nie kopieren oder bundlen):**
  - Repo: `references/moonlighter-art/{avif,gif,webp,mp4}/`
  - Alle 80 unkomprimierten Originale (inkl. 51 animierter GIF/WebP + 3 nativer `640×360` MP4s):
    `gh release download art-references --repo lucabose80-cmd/Space-Game --dir /tmp/moonlighter-art-full`
- **Archiv (V1):** `V1/` (unverändert; Änderungen nur auf ausdrücklichen Auftrag).

---

## Was in Golden Room V7.5 umgesetzt ist (alle Playtest-Runden V7.1–V7.5)

### 1. Helden-Kanon (Variante C — Retro-Keramik-Bergungsroboter)
- Kompakte **`34 px`** Figur in `64×64`-Zellen (Großklinge `80×64`), `anchor: [0.5, 1.0]`, Fußlinie `y = 62`, striktes `1×1`-Pixelgrid.
- **Lebendige 4-Richtungen-Idles:** `idle_{right,left,down,up}` im synchronen `16f @ 7 FPS` Atemrhythmus ohne Rucksack-Quetschen.
- **2-stufiges Schritt→Sprint-Laufen (V7.5):**
  - Kurzes Antippen / kleine Schritte (`<= 9` Ticks / `~0,15 s`): nutzt die kompakten aufrechten Schritt-Sheets (`step_{right,down,up}.png`, `12 FPS`, `112 → 136 px/s`) für präzises Positionieren.
  - Gedrückt halten (`> 9` Ticks): nahtloser Übergang mit Kickoff-Staubwolke in die dynamische Vorwärts-Sprint-Animation (`run_*` → `walk_{right,down,up}.png`, `6f @ 15 FPS`) bei **`CAPTAIN_RUN_SPEED = 166 px/s`** (exakt passend zur Schrittweite, null Gleiten).

### 2. Produzierte & visuell geprüfte V7.5-Sprites (`assets/prod/`)
- **`armors/captain_mk1/`:**
  - `idle_{right,down,up}.png` (`16f @ 7 FPS`), **`step_{right,down,up}.png` (`8f`/`6f` @ `12 FPS` kleine Schritte)**, **`walk_{right,down,up}.png` (`6f @ 15 FPS` schneller Sprint)**, `dash_right.png` (`6f` Überkopf-Purzelbaum)
  - `attack_light_right.png` (`4f` Bio-Mint-Plasmasäbel), `attack_heavy_{right,down,up}.png` (`5f`/`4f`/`4f`, `80×64`, wuchtige Sci-Fi-Laser-Großklinge)
  - `block_right.png` (`2f`, `loop: false` — hebt Schild auf Frame 0 an und hält feste Schutzpose auf Frame 1 ohne Zappeln), `stim_right.png` (`4f` mit `^ ^`-Augen)
- **`armors/captain_mk2_titan/` (`64×64`):** `idle_right.png` (`16f` Titan-Rüstung; fehlende States fallen in `SpriteAnimator.ts` sauber auf `captain_mk1` zurück).
- **Sektor-1-Gegner, Truhe & Relikte:**
  - `v7_mob_corvette_{idle,move}_right.png` (`20 px`, `4f`/`6f`), `v7_crate_sector1.png` (`2f`), `relic_{corvette_cell,bio_spore_vial,brass_gyro}.png` (`28×28`, `4f`).
- **Matte Flat-Pixel-Kampf- & Bewegungs-VFX (`assets/prod/vfx/`):**
  - `vfx_plasma_slash{,_down,_up}.png`, `vfx_gravity_cleave{,_down,_up}.png`, `vfx_energy_shield{,_down,_up}.png`, `vfx_dash_dust.png` & `vfx_foot_dust.png`.
- **100 % Retro-Sci-Fi Art-Gen Pixel-Art-UI (`assets/prod/ui/`, einheitlich im Stil von `ui_chest_panel.png`):**
  - **Konsolen & Zersetzer-VFX (V7.5):** `ui_console_left.png` (`260×356` Fracht-Datapad mit rundem **Plasma-Zersetzer** + `vfx_disintegrator.png` `320×64` 5-Frame-Plasma-Wirbel-Explosion inkl. rotierendem Item-Einzug & `sfx:disintegrate`), `ui_console_right.png` (`320×233` Ausrüstungs-Konsole mit 4 standardmäßig leeren Rüstungs-Slots, Holo-Podest & 5 LCD-Stat-Bars) sowie `ui_chest_panel.png` (`336×252` offene Sci-Fi-Frachttruhe).
  - **Taktisches Sci-Fi-Radar-Map-Kit (`assets/prod/ui/map/*.png`):** Titan-/Messing-Minimap-Rahmen, Eis-Cyan-Aktivraum, Radar-blaue Nachbarräume, Doppelrail-Brücken, korallroter Drohnen-Blip, Sci-Fi-Truhe, Holo-Cyan-Treppe & Chevrons.

### 3. Live-Engine, KI & UI-Verhalten (V7.5)
- **Plasma-Zersetzer-Animation:** Beim Ablegen per Drag & Drop oder Klick auf das Zersetzer-Rad schrumpft und dreht sich das exakte Relikt-Icon in den Kern, während die 5-Frame-Art-Gen-Plasma-Vortex-Explosion (`vfx_disintegrator.png`) über dem Rad gezündet wird + `sfx:disintegrate` + Nameplate-Bestätigung.
- **Standard-Outfit ohne Fake-Rüstungsitems:** Alle 4 Rüstungs-Slots starten bei `BERGUNG MK-I` leer; Upgrade-Rüstungen (`MK-II` etc.) zeigen den Holo-Chip und wechseln sauber ohne Einfrieren.
- **Interaktives Truhenmenü (`[E]`) & BFS-Flow-Field-Drohnen (`40×22`):** Vollständig integriert.

---

## Verbindliches V7-Asset-Rezept (wichtig für zukünftige Chats!)

Damit Folge-Sprites (MK-II..IV-Rüstungen, neue Gegner, Bosse, Shop-NPCs) exakt zum V7-Look passen:
1. **Immer stilverankern:** Mit `artifacts/starlighter/scripts/gen_asset.py --model gemini-3-pro-image-preview` und `--ref assets/refs/hero_mk1_robot_master.png` (bzw. passendem Anker aus `assets/refs/`) generieren.
   - `GEMINI_API_KEY` liegt außerhalb des Repos unter `/home/antigravity/.config/starlighter/.env` (`set -a && source /home/antigravity/.config/starlighter/.env && set +a` — **niemals ausgeben, loggen oder committen**).
2. **Hintergrundwahl:**
   - Figuren/Gegner/Props auf reinem `#FFFFFF`-Hintergrund → `flood_remove_white_bg()` in `scripts/extract_v7_prod.py` (löscht nur Außen-Weiß + Zwischenräume in den unteren 32 % zwischen Beinen, damit helle Elfenbein-Helme unversehrt bleiben!).
   - Helle/weiße VFX-Smears auf dunklem `#181a24`-Hintergrund → `remove_dark_bg()` (damit weiße Slash-Kerne nie weggefressen werden!).
3. **Striktes `1×1`-Pixelgrid (kein `BOX`-Blur, keine `2×2`-Blöcke):**
   - Frames per 2D-Connected-Components trennen (`find_components` + `sort_boxes_reading_order`), mit einem **einheitlichen Sheet-Skalierfaktor** auf Zielhöhe bringen (`34 px` Held, `18–21 px` Standard-Mob, `26–34 px` Taktik-Mob, `44–56 px` Elite, `115–165 px` Hauptboss) und mit `crisp_median_downsample()` + `quantize_strip_rgba(colors=16..20)` extrahieren.
   - Bei breiten Waffen-Sheets (`attack_heavy`): am horizontalen **Keramik-Kopf-Zentrum** statt an der Klingenspitze zentrieren, sonst springt die Figur im Angriff!
   - Immer 3×-Kontaktbogen visuell per `view_file` prüfen, bevor ein Sprite in `assets/prod/` freigegeben wird.
4. **Build-Befehl:** `pnpm --filter @workspace/starlighter run build` (im Repo-Root; prüft `tsc --noEmit`, baut Vite und kopiert `assets/prod/` + `data/palettes/` nach `dist/public/`).

---

## Neu in Stufe 2 — Paket 2.1 bis 2.1.2 (Prozeduraler Sektor 1 · Stand `e2ed49d`)

- **Seeded `7×7`-Generator (`src/core/SectorGenerator.ts`, `data/room_templates.json`):**
  - Mulberry32-deterministischer Generator für `3 Ebenen × 10–14 Räume`, 6 Blueprint-Invarianten & `40×22`-BFS-Validator (`150/150` Ebenen + 4-Tür-BFS auf allen Templates fehlerfrei).
  - **Kampf-/Truhen-Regel:** Truhen bleiben im Kampf verriegelt; Schleusen öffnen sich erst, wenn **alle Gegner besiegt UND alle Raum-Truhen geöffnet** sind.
- **Architektonisch hinter den Türbögen sitzende Schotts & Boss-Durchgänge:**
  - `door_arch_{n,s,w,e}_{closed,half}.png` & `door_boss_{n,s,w,e}.png` (mit rotem Korridor-Schein & Warn-Chevrons) sitzen exakt in der dunklen Durchgangs-Kavität von `sector1_open_deck_bg.png` — null aufgesetzte Rahmen/Plaketten.
- **Vollständig in den Raum integrierte Spezialdecks (`640×360`):**
  - **Monumentale Kryo-Med-Kammer (`sector1_heal_bg.png`):** Fest verschweißte Plattform mit Kühlleitungen; der echte Kapitän steht beim Heilen in voller **`1:1`-Größe (`34 px`, null Schrumpfen!)** hinter der halbtransparenten Bio-Mint-Glaskuppel (`heal_chamber_canopy.png`) + Scan-Strahl, danach dauerhaft erloschen (`heal_chamber_spent.png`).
  - **Belebtes Wrack-Lager (`sector1_camp_bg.png`):** Bodenverschraubtes Schwarzbox-Terminal (öffnet großes `72cqw` Widescreen-Echo-Log), Stromkabel, Generator, warme Arbeitslampe, Planen & Schrott direkt im Deck.
  - **Epische Boss-Transferluke (`sector1_boss_bg.png` + `boss_hatch_open.png`, `186×165`):** Massive zentrale Bodenluke, die nach Raum-Clear pixelgenau in ein beleuchtetes Unterdeck-Treppenhaus aufgleitet.
  - **Kompakter Geheimraum (`sector1_subdeck_bg.png`, `244×156` begehbar):** Mit von der Decke (`y = 0`) herabhängendem Bergungsseil (`return_grapple.png`) inkl. Winden-Aufstieg.
- **Dynamische verbundene Schluchten & tiefe Unterdeck-Stahlträger (`drawRoomChasmsOnCanvas`):**
  - 6 Moonlighter-Layouts (`island_abyss`, `grand_canyon`, `l_chasm_wing`, `twin_catwalks`, `staggered_gorges`, `scrapyard_bay`), nahtlos per Union-Maske verschmolzen und mit `abyss_depth_tile.png` (neblige Unterdeck-Träger statt schwarzem Loch) + 3/4-Rippen-Schachtwänden gefüllt.
- **Sektor-1-Schrotttruhe, Umgebungs-Debris, Geheimabgrund & UI-Lesbarkeit:**
  - Verwitterte Korvetten-Rosttruhe (`v7_crate_sector1.png`); 4 Debris-Props (`debris_{pipes,thruster,scrap,barrel}.png` als feste Deckung bzw. mit Schwert zerschlagbar inkl. Rauchwolken & `navTargetCell = -1`); Goldilocks-Geheimabgrund (`2,0 s` gestaffelte 3-Funken-Kaskade `pit_sparkle.png`, Peak `alpha 0.80` + Nahbereichs-Glint + leiser Chime); größere Schrift/Tasten/Preise/LCD-Werte (`src/ui/styles.css`) + Retro-Sci-Fi-Gadget-Icons (`beacon_return.png`, `beacon_portal.png`).

### Verbindliche Architektur-Muster (Wie & Warum — für künftige Chats & Sektoren 2–4)

1. **Keine „aufgesetzten“ Set-Piece-Sprites:** Große Raum-Anker (Heilkammer, Wrack-Lager, Boss-Luke) werden als ganze `640×360`-Decks generiert und strikt innerhalb der exakten Außenwand-Grenzen (`x=64..576, y=76..304`) des Basis-Decks gesplicet — dadurch stimmen Perspektive, Bodenbeleuchtung, Wand-Plugs und Tür-Koordinaten auf 1 px exakt. Zustandwechsel (`heal_chamber_canopy/spent`, `boss_hatch_open`) liegen als pixelgenaue Overlays (`anchor: 0, 0`) darüber.
2. **Kavität-geclippte Türen:** Tür-Schotts & Boss-Warndurchgänge per Flood-Fill strikt in die dunkle Durchgangs-Öffnung (`r<=38, g<=40, b<=54, b-r>=6`) des Basis-Decks maskieren, damit die Original-Türbögen immer davor stehen.
3. **1:1-Vollgrößen-Interaktionen:** Der Kapitän wird in Stationen niemals verkleinert oder durch Mini-Sprites ersetzt — er bleibt in voller `34 px`-Größe sichtbar hinter einer halbtransparenten Overlay-Scheibe (`zIndex = cap.y + 8`).
4. **Verbundene Schluchten mit echter Tiefe:** Pit-Rechtecke per Union-Maske zusammenführen, mit einer gekachelten Unterdeck-Textur (`abyss_depth_tile.png`) füllen und jede neue Template-Geometrie zwingend über 4-Tür-BFS in `SectorGenerator.ts` prüfen.
5. **Sektorthema für Truhen & Debris:** Jeder Sektor nutzt eigene thematische Truhen + feste/zerschlagbare Umgebungs-Trümmer; beim Zerschlagen immer `navTargetCell = -1` setzen, damit Gegner-Pathfinding den freien Weg sofort erkennt.

---

## Offene Punkte / Nächste Schritte

1. **Paket 2.1.3 Raum-Integration** (Playtest 2.1.2 ergab „Sticker“-Look): Spezifikation `artifacts/starlighter/docs/PAKET_2_1_3_RAUM_INTEGRATION.md`.
2. **Paket 2.2 (Sektor-1-Gegnerroster, Fracht-Anomalien & Rückkehr-Gadgets):** Neue Sektor-1-Gegnerarchetypen (`ENEMY_DESIGN_AI_GUIDELINE.md`, echte Art-Gen-Sprites), räumliche Relikt-Anomalien im `[I]`-Frachtraum, Notfall-Teleporter & 2-Wege-Sprung-Bake.
3. **Paket 2.3 (Mina-Rettung, Miniboss + Corrupted-Ebene 2 & Sektor-1-Hauptboss).**
4. **Optionale Rüstungs-Komplettierung:** Volle Walk-/Attack-Sheets für `captain_mk2_titan` sowie physische Designs für `captain_mk3_crystal` und `captain_mk4_elder`.
