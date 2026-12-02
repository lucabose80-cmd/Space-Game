# STARLIGHTER — aktuelle Übergabe (Einstieg für neue Chats)

## Status

**Stufe 0 (Fundament)**, **Stufe 1 (Golden Room V7.5 · Retro-Keramik-Roboter Variante C)** sowie **Stufe 2 — Paket 2.1, 2.1.1, 2.1.2 und 2.1.3 (`743a99f`, Raum-Integration)** sind auf `main`. **Playtest 2.1.3 ist erfolgt → nächster Schritt: Paket 2.1.4** (Plan: `artifacts/starlighter/docs/PAKET_2_1_4_PLAYTEST_FIXES.md`, Teilpakete A–J in 6 Sessions) **→ danach Paket 2.2.**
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

## Neu in Paket 2.1.3 — Raum-Integration statt „Sticker“ (Stand `743a99f`)

**Anlass (Playtest 2.1.2):** Türen, Kisten, Trümmer, Kryo/Boss/Lager-Decks wirkten „aufgeklebt“, Boden an der Wand wie ein Sticker, Sparkle der Geheimschlucht zu auffällig. Vollständige Ursachen/Lösungen: `artifacts/starlighter/docs/PAKET_2_1_3_RAUM_INTEGRATION.md` (verbindlich für Sektoren 2–4).

### Umgesetzt (Was · Wie · Warum)
1. **Gemeinsame Raum-Tönung** (`PixelWorldLayer.ts`: `envTintFor()`/`multiplyTint()`, `envTint` pro Frame): Alle Umgebungs-Sprites (Türblätter, Boss-Türen, Kryo-Overlays, Luke, Seil, Trümmer, Truhen, Relikte) bekommen dieselbe Tönung wie der Hintergrund. *Warum:* vorher nur der BG getönt (~70 % Helligkeit) → Props wirkten heller/fremd. Kapitän/Gegner/VFX bleiben ungetönt.
2. **Wand-AO** (`stampWallOcclusion()` in `ensureRoomBackgroundComposed`): gestufte Plum-Bänder (`rgba(40,30,34)`, oben 3×4 px `0.38/0.24/0.11`, Seiten 3×3 px, unten 3 px `0.2`), Türdurchgänge ausgespart. *Warum:* Boden lief hart an die Wand → Sticker-Look.
3. **Geheimschlucht ohne Sparkle:** Kein Stern/Kaskade/Chime mehr (`secretShimmerTicks=0`). Nur seltene 1-px-Staubpartikel (`#a8754f`, Alpha ≤ 0.3), die in die Grube gesaugt werden, **nur** wenn Kapitän nah (`<= 56 px + halbe Gruben-Kante`). Deterministisch aus `snapshot.tick` + Raum-Hash.
4. **Kryo-Kammer:** Heilphase `CRYO_HEAL_TICKS=180` (3 s), Schritte alle `CRYO_HEAL_STEP_TICKS=36`, ruhiger Scanstrahl (150-Tick-Periode, Sinus + Nachlauf), Kapitän **schwebt** (`hoverY` bis −4/−5 px, nur Render, Schatten bleibt unten, ganzzahlig).
5. **Gadget-Slots im `[I]`-Inventar:** `beacon_{return,portal}.png` auf 32×32, CSS ganzzahlig (`5cqw` = 1 Kunstpixel), Hover = Auswahlrahmen (`slot_select.png`) + 2-Stufen-Wippen, `:focus-visible`, `prefers-reduced-motion`; `sfx:ui_hover` (HUD-Delegation auf `.art-beacon, .inv-slot.has-item` → `actions.onUiHover`).
6. **Relikte** zentriert (`relic_bio_spore_vial.png` neu aus Inventar-Icon, `8×16`, Zentrum 14.0; `relic_brass_gyro` zentriert).
7. **Trümmer + Truhe neu** per Art-Gen (`gemini-3-pro-image-preview`, `--ref assets/refs/crate_sector1_ortho_master.png`), Pipeline `scripts/p213_common.py` (Palette-Mapping auf `data/palettes/sector1_corvette.json` + Extras, Despeckle, Inseln, lineless Oberkante, Plum-Unterkante, Kontaktschatten, `finalize()` snappt exakt auf Palette) + `extract_p213_debris.py` / `extract_p213_crate.py`. Truhe: 4 Frames `32×40` (zu, gestaucht, Überschwinger-offen, offen), `animations.json` `cargo_crate`: `closed | opening (18 FPS, loop:false) | open`; Renderer wählt den `opening`-Frame aus `crate.openingTicks` (16→0). Trümmer-Platzierung in `data/room_templates.json`: **Gruppen à 2–3 in Ecken** (Abstände zu Pits/Truhen/Gegnern geprüft; `island_abyss` Mitte).
8. **Spezialdecks Heil/Boss/Lager = Original-Basisdeck + nur Objekt** (`scripts/compose_setpiece_deck.py`): Differenz-Maske gegen `sector1_open_deck_bg.png` (Schwelle 70, Closing 3, `binary_fill_holes`, Komponenten ≥ 120/60 px), Palette-Mapping der Objektpixel, Kontaktschatten, kleine am Rand angeschnittene Boden-Objekte entfernt, **schmale Rohre (≤ 12 px an der Bodenkante) laufen mit Flansch-Kappe in die Wand** (oben 14+2 px, Seiten 6+2, unten 3+1). *Warum:* Alt-Decks hatten komplett neu generierten Boden (Mixel-Look, Schnittkanten). Wände/Boden sind jetzt pixelgleich zu Normalräumen. Eingabe: Alt-Decks aus `assets/staging/backup_2_1_2/` (**gitignored**, siehe Gotchas).
9. **Boss-Luke:** Rahmen bleibt im BG; `boss_hatch_leaf_{l,r}.png` (Crops aus `sector1_boss_bg.png`) gleiten per **Sub-Rect-Texturen** (kein Mask) über `boss_hatch_shaft.png` (Art-Gen, einfach, Palette). Sequenz `HATCH_OPEN_TICKS=128`: 0–24 LEDs rot→grün (+Sound), 24 Dampf, 36–120 Gleiten (Sinus-Ease) + Mini-Shake, 128 Einrasten; `prop.openTicks` (`types.ts` `RoomPropState.openTicks?`); `[E]` erst am Ende (`updateHatchSequence()`). Alte `boss_hatch_open.png` bleibt als Datei, wird nicht mehr geladen.
10. **Türen:** `door_leaf_{n,s,w,e}.png` (`extract_p213_doors.py`: Silhouette = alte Kavität, Textur = Wandplatten-Crop, Mittelnaht, Nieten, Warnkante) fahren per Sub-Rect in den Sturz. `DOOR_CLOSE_TICKS=12` (+Schlag-Shake), `DOOR_OPEN_TICKS=22` (4 Entriegeln + 18 Gleiten). Boss-Tür ohne Alpha-Flackern. `checkDoorTransition` blockt bis `doorAnimTicks <= 5` (≥ 70 % offen). Alte `door_arch_*`-Dateien bleiben liegen.
11. **F9-Szenensprünge:** `BOSS-LUKE` (startet Luken-Sequenz), `WRACK-LAGER`, `HEILQUELLE` (`debugWarpToRoomKind`).
12. **`scripts/check_prop_integration.py`** (Palette, 1-px-Inseln, dunkle Ober-/Linkskante, Relikt-Zentrierung, Deck-Farbzahl ≤ 7500) → muss `ALLES OK` melden.

### Ursache → Fix je Playtest-Befund (2.1.2 → 2.1.3)

| Befund des Nutzers | Ursache (gemessen) | Fix |
|---|---|---|
| Geheimschlucht-Sparkle zu prominent | Weißer 16-px-Stern (`pit_sparkle.png`), Alpha 0.8, 3-Sterne-Kaskade beim Betreten + Chime + alle 5 s Erinnerung; ungetönt | Stern/Kaskade/Chime entfernt; seltene 1-px-Staubmotes, nur nah, Alpha ≤ 0.3 |
| Kisten/Trümmer/Türen wie Fremdobjekte, „Mixels“ | (a) Props **ungetönt**, der Raum aber auf ~70 % abgedunkelt; (b) Trümmer = große KI-Bilder auf 22–34 px heruntergerechnet → Salz-und-Pfeffer-Rauschen, kalte Blau/Türkis-Farben; (c) Truhe mit schwarzer Rundumkontur; (d) Türen im Gitterkäfig-Stil statt Wandmaterial, nur 2 Zustände | Gemeinsame Tönung `envTint`; Props neu per Art-Gen → Palette-Mapping/Despeckle/lineless/Kontaktschatten (`p213_common.finalize`); Truhe 4-Frame-Animation; Türblätter aus Wandplatten-Textur mit Slide |
| Türen schlecht animiert, Boss-Tür flackert | `door_arch_*` nur closed/half (12–14 Ticks); Boss-Tür Alpha-Sinus 0.74–0.98 → Hintergrund schimmert durch | Sub-Rect-Slide (12/22 Ticks), Alpha fix 1, Kollision erst ≥ 70 % offen |
| Boden an der Wand wie Sticker | Boden lief in voller Helligkeit bis zur harten Linie, kein Wandschatten | Wand-AO-Bänder (`stampWallOcclusion`) |
| Kryo/Boss/Lager „Sticker“, Kante unten im Lager, Rohre enden im Nichts | Alt-Decks hatten **komplett neu generierten Boden** (2–3× mehr Farben, anderer Fliesenlook), als Rechteck `64,76→576,304` eingeklebt; Objekte am Rand abgeschnitten; Rohre endeten an Fußleiste/mitten im Boden | Basisdeck + nur Objekt (Differenz-Maske), angeschnittene Boden-Objekte entfernt, Rohre mit Flansch in die Wand |
| Kryo: Heil-Animation zu schnell, Kapitän soll schweben | Heilphase 72 Ticks, Scanstrahl-Periode 40 Ticks, Schritte alle 12 Ticks; Kapitän starr | 180 Ticks, 36er-Schritte, 150-Tick-Scan, Schweben −4/−5 px |
| Boss-Luke: Sticker, öffnet hektisch, Schacht zu detailliert | 1-Frame-Umschalten auf anderes Overlay (anderer Rahmen, ungetönt); Rohre ohne Wandanschluss; Schacht voll beleuchtete Treppenhaus-Illustration | Rahmen bleibt BG, Torflügel-Slide ~2 s mit LED-Blink/Dampf/Einrasten, einfacher Schacht (Art-Gen), Tönung |
| Bio-Sporen-Ampulle versetzt/hässlich | Sichtbarer Inhalt nur 6×12 px, Bbox-Zentrum x = 10 statt 14 (4 px links); Gyro 1,5 px versetzt | Neu aus Inventar-Icon (8×16, Zentrum 14.0), Gyro zentriert; Prüfskript |
| Teleport-Optionen im Inventar komisch, kein Hover | Icons 28×28 (andere 32×32) und per `width: 74 %` **nicht ganzzahlig** skaliert; keine `:hover`-Regel | 32×32, `5cqw` = 1 Kunstpixel, Hover-Rahmen + Wippen + `sfx:ui_hover`, Fokus-Zustand |
| Allgemein: „Golden Room war gut, jetzt alles Sticker“ | Golden Room kam aus **einem Bild**; seit 2.1.2 wurde jedes Teil einzeln generiert und ohne gemeinsame Tönung/Palette/AO/Wandanschluss aufgelegt | Querschnittsregeln A–D der Spec: gemeinsame Tönung, Wand-AO, Objekt-Splice auf Basisdeck, Prop-Pipeline mit Palette |

### Fehlversuche / Erkenntnisse (nicht wiederholen)
- **Differenz-Maske nur per Schwelle (`> 90`, Opening)** zerfiel in Fragmente (die Oktagon-Plattform ähnelt dem Boden). Erst Closing + `binary_fill_holes` + Komponentenfilter funktionierte; Komponenten, die den Rand berühren und ≥ 1500 px sind, dürfen **nicht** entfernt werden (sonst verschwindet die Plattform).
- **Rohre an die Wand:** Komponenten-Filter (<1500 px) greift nicht, wenn Rohre mit der Plattform verbunden sind → Verlängerung läuft jetzt über **Läufe ≤ 12 px an der Bodenkante** (`runs()`), nicht über Komponentengröße (sonst klettert die Kapselkuppe in die Wand).
- **Erste Truhen-Generierung** (5 Frames in einem Bild) lieferte blau-grüne Truhen mit Schloss und losgelöstem Deckel → verworfen. Funktioniert: nur **2 Frames (zu/offen)**, Farben explizit nennen („NO teal, NO padlock“), Zwischenframes (Stauchen/Überschwinger) per Bildverarbeitung ableiten.
- **Kontur-Reste:** `lineless_top` allein reicht nicht (dunkle Nachbarn) → `finalize()` ersetzt dunkle Ober-/Linkskantenpixel durch die mittlere helle Objektfarbe und snappt alles auf die Palette.
- **`gh release download`** und `gh pr`/`gh issue` laufen in Cloud-Sessions nicht (GraphQL gesperrt) → nur `gh api` (REST).
- **Wand-Teil im Bild nicht mehr neu generieren:** Wände der Spezialdecks waren bereits identisch zum Basisdeck (Diff-Bbox `64,76→576,304`); nur der Boden war neu.

### Gotchas / Arbeitsweise (wichtig für neue Chats)
- **Bildgenerierung in Cloud-Sessions:** `gen_asset.py` sendet ohne `GEMINI_API_KEY` **kein** `?key=`; der Proxy injiziert den Key (`generativelanguage.googleapis.com`). Modell `gemini-3-pro-image-preview`. Rohbilder nach `assets/staging/p213/` (**gitignored**, `assets/staging/*`); für Neuextraktion neu generieren.
- **Referenz-Download:** `gh release download` scheitert (GraphQL) → REST: `gh api repos/lucabose80-cmd/Space-Game/releases/tags/art-references` + `gh api -H 'Accept: application/octet-stream' repos/.../releases/assets/<id>` (Beispiel im Spec-Dokument).
- **Python:** `scripts/*` brauchen `numpy`, `Pillow`, `scipy` (`pip install scipy`). Preview-Screenshots: Playwright (`NODE_PATH=$(npm root -g)`), Dev-Server `npx vite --port 5199`, F9-Panel (`#debug-warp-*`).
- **Backups:** Alt-Assets liegen unversioniert in `assets/staging/backup_2_1_2/`; Alt-Zustand ist über Git-Historie (`e2ed49d`/`7807355`) wiederherstellbar.
- **Tint-Regel:** Neue Umgebungs-Sprites immer `sp.tint = envTint` setzen (sonst wieder Sticker-Look).
- **Neue Spezialräume (Sektor 2–4):** Basisdeck + Objekt-Splice (Punkt 8) statt Komplett-Deck; Rohre an Wände anschließen; Props über `p213_common` auf die Sektorpalette mappen und mit `check_prop_integration.py` prüfen.
- **Push-Hinweis:** Der Auto-Mode-Filter blockiert Pushes/Berechtigungsänderungen ohne ausdrückliche Nutzer-Anweisung; „push auf main“ muss der Nutzer sagen.

### Bekannte Grenzen / Prüfpunkte für den Vercel-Playtest
- Tür-Gleit-Animation wurde im Spiel **noch nicht live angesehen** (nur Standbild/Build); Warnkante an den Türblättern kaum erkennbar; kein Staubwölkchen beim Schließen (nur Shake + Ton).
- Trümmer „pipes/scrap“ sind kontrastarm (Palette-Mapping) – ggf. `max_colors` im Extraktor erhöhen.
- Luke-Schacht bewusst simpel; falls zu dunkel, Aufhellung in `extract_p213_hatch.py`.
- `sfx:ui_hover` ist leise (Synth); Lautstärke in `AudioEngine.ts` anpassbar.

## Neu in Paket 2.1.4 (Playtest-Fixes 2.1.3) — Fortschritt

- **A ✅** `descendToNextFloor()` persistiert den Boss-Raum **vor** dem Ebenentausch, `enterRoom(..., skipPersist=true)` verhindert das Vererben von Luke/Truhen/Trümmern in den neuen Startraum. Test: `scripts/tests/descend.test.ts`.
- **B ✅** Neues Ampullen-Icon (Art-Gen `vial_4`, bauchige Flasche 18×26, mittig; `scripts/extract_p214_vial.py`, Welt-Relikt daraus neu), `brass_gyro`-Icon zentriert. Mengen-Badge = Pixel-Ziffern-Sprite `ui/digits_4x6.png` (1 Kunstpixel = `5cqw/32`), nur ab Menge ≥ 2. Ursache der „komischen Zahlen“: 0.78cqw-Schrift im Fallback-Font, nicht pixelgenau. `check_prop_integration.py` prüft jetzt auch UI-Icons.
- **D ✅** `data/setpiece_blockers.json` (`common` = 4 Eck-Lampen, `camp` = Generator + Arbeitslampe, `heal` = Kryo-Kapsel, `boss` = leer) → `room.blockers`, wirkt in `collidesWithObstacles()` (Kapitän + Gegner-Nav) und im F9-Hitbox-Overlay (rot). Test: `scripts/tests/blockers.test.ts`. Hinweis für E: einzelne Trümmer-Spawns (`540,284`/`540,112`/`100,284`) stehen direkt an Eck-Lampen.
- **C ✅** Karten-Truhe neu per Art-Gen (`assets/staging/p214/chest_2.png`, Ref: `ui_chest_panel.png` + `crate_sector1_ortho_master.png`): olivgraues Titanblech, Messingecken, Rost, Cyan-Schloss; offen = helle Deckel-Innenseite + Innenraum mit Rand (kein Schwarzblock). Eigene Rost-Titan-Palette (`CRATE_PAL` in `scripts/extract_p214_crate.py`, im Checker als EXTRA). `ui_chest_panel.png` gealtert mit `scripts/age_p214_chest_ui.py` (Rost/Kratzer nur auf Rahmenpixeln, Slot-Feld + Schloss pixelgleich; Original in `assets/staging/p214/ui_chest_panel_orig.png`, gitignored).
- **E ✅** Moonlighter-Prinzip („Boden nie leer, Props an Wand/Grube, Mitte frei“) als Abschnitt in `VISUAL_REFERENCE_ANALYSIS.md`. Neue Art-Gen-Decals (`assets/prod/props/decals_{stains,crumbs,heaps}.png` + `data/decals.json`, `scripts/extract_p214_decals.py`): Öl-/Kühlmittel-/Rost-/Brandflecken, 6 Krümel (4–7 px), 5 Schutthaufen. `PixelWorldLayer.stampFloorDecals()` stempelt sie deterministisch (Raum-Hash) **vor** der Wand-AO ins BG-Canvas: ~46 Krümel (60 % in Wand-/Grubennähe), Flecken unter jedem 2. Trümmerteil + 3–5 an Rändern (Alpha 0.78), 2–4 Haufen mit Krümel-Begleitern an Wand/Ecke/Grubenkante; Türzonen, Gruben, Blocker und die Geheimgrube (+26 px) bleiben frei; Camp/Heil/Boss nur ~40 % Krümel + 1 Haufen. Trümmer-Templates von den Eck-Lampen weg verschoben. Test: `scripts/tests/reach.test.ts` (Spawns frei von Blockern/festen Trümmern, 4-Tür-BFS, 150 Ebenen).
- **F ✅** Türen = Wand-Variante als fertig gebackene Frame-Sheets `props/door_wall_{n,s,w,e}.png` (7 Frames; `scripts/extract_p214_doors.py`, Silhouette = alte Kavität aus `door_leaf_*.png`): zwei Schotthälften mit Farbart der Nordwand-Platte + Helligkeit der Umgebung, Bevel, Rillen, Nieten, 3-px-Warnstreifen an der Naht fahren **seitlich (N/S) bzw. hoch/runter (W/E)** in den Rahmen. Renderer: `doorFrameTex()` wählt Frame per `openP` (Sheet ist bereits ge-eased → linear mappen). Boss-Türen (`door_boss_*`) unverändert. `door_leaf_*`/`door_arch_*` werden nicht mehr geladen (Dateien bleiben). **Offen:** `wall_plug_*` (verschlossene Nicht-Türen) nicht angepasst.
- **I ✅** `scripts/fix_p214_setpiece_walls.py` (idempotent): alles außerhalb des Bodenrechtecks `64,76→576,304` der Spezialdecks (heal/boss/camp) kommt pixelgleich aus `sector1_open_deck_bg.png`; die alte Rohr-Verlängerung in die Wand ist weg (Ursache für Überlappen/Überstehen an Oberkante). Schmale Rohrenden (≤ 14 px) bekommen einen 3–4 px hohen Flansch **auf** der Sockelleiste. Vorher-Stände: `assets/staging/p214/{heal,boss,camp}_before.png` (gitignored). Hinweis: `compose_setpiece_deck.py` würde die Verlängerung wieder erzeugen → danach immer `fix_p214_setpiece_walls.py` laufen lassen.
- **H ✅** `boss_hatch_shaft.png` neu (`scripts/extract_p214_hatch.py`, Art-Gen `shaft_2`): Schacht von oben mit Führungsschienen und **begehbarer Liftplattform** (Gitterboden, Warnecken) statt Treppe; der Kapitän steht im Spiel auf ihr. Sinkende Plattform für die Ausgangs-Sequenz folgt in G.
- **2.1.4-G Ausgangs-Sequenz:** `floor.exitSequence` (`ExitSequenceState`, Phasen walk/sink/close) in `GoldenRoomSim.updateExitSequence`. Tür: Kapitän läuft in den Türrahmen (`DOOR_DOORWAY_POINTS`), Tür schließt (`doorAnimMode='closing'`), erst dann `enterRoom`. Luke: Laufen zur Plattform, 28 Ticks Absinken (Textur unten beschnitten), Luke schließt (`openTicks` −2/Tick), dann `descendToNextFloor`. Ankunft ('arrive'): Kapitän startet im Türrahmen und läuft ein; Kampfraum-Tür versiegelt erst danach (`lockAfter`), geräumte Räume bleiben offen. Warum: Raumwechsel wirkte abrupt, Tür/Luke schloss nie sichtbar. Test: `scripts/tests/exit.test.ts`.
- **2.1.4-J Geheimschlucht erkennbar:** In `PixelWorldLayer` (Block „Secret chasm hint“) nur für die undiscovered Geheim-Grube: sanfter warm/bio-mint Puls (~4 s, Alpha 0.10–0.20, gestufte Rechtecke, kein Blur), zerrissene Warnband-Reste (Rost/Ocker/Plum-Pixel) am Rand, Staub-Motes immer 2, bei ≤ 80 px 4. Kein Stern, kein Chime. Offen/bewusst weggelassen: leiser Luftzug-Sound (`AudioEngine`).
- **2.1.5-A Decals raus:** `stampFloorDecals`, `decals_*.png`, `data/decals.json`, `extract_p214_decals.py` und die Laufzeit-Rechtecke (Puls/Warnband) der Geheimschlucht entfernt; nur die Staub-Motes bleiben (2, nah 4). Warum: kontrastreiche Decals wirkten als Sticker (Nutzer: lieber weglassen). Regel: Boden-Variation nur Ton-in-Ton.
- **2.1.5-F Rohr-Enden:** `scripts/fix_p215_pipe_ends.py` (Koordinatenliste `ENDS`, idempotent nach `fix_p214_setpiece_walls.py`): Wand-Flansche weg, jedes Rohr taucht in ein Bodengitter (oben/unten/links, Stummel-Enden Boss links/rechts); Heal oben rechts: Kragen verbindet das lose Stahlrohr mit der Kammerplatte. Warum: flache Schnittkanten an der Wand + loses Rohr.
- **2.1.5-C Kiste:** `scripts/extract_p215_crate.py` baut `v7_crate_sector1.png` (10 Frames 32×40) aus der 2.1.3-Silhouette (Git `6c51ef1^`) in Rost-Titan-Palette (nur Umfärben, Rost-Pixel deterministisch). Deckel klappt um die Hinterkante: Oberseite staucht per Zeilenauswahl, dann wächst die Innenseite (Querstrebe, Nieten); Innenraum Plum + Mint-Glimmen. `CHEST_OPEN_TICKS=30` (3 Ticks/Frame), Renderer wählt den Frame aus `openingTicks`; Weißblitz nur 2 Ticks. Warum: 2.1.4-Neugenerierung verlor die gute Form, offen fehlte der Innenraum.
- **2.1.5-D Türen als Wandsegmente:** `scripts/extract_p215_doors.py` erzeugt je Richtung `door_wall_{n,s,w,e}.png` (12 Frames) exakt in der Türöffnung des Basisdecks (Maske = dunkle Kavität per Erosion/Rekonstruktion + konvexe Hülle + 1 px Kontur; Geometrie in `data/door_wall.json`, Renderer positioniert daraus). Alles außerhalb der Maske transparent → Wand 1:1 aus dem Deck, nichts ragt über. Zwei Schotthälften fahren um ganze Pixel (N/S seitlich, W/E entlang der Türlänge im 2:1-Wandwinkel, also ohne Verzerrung); Offen-Frame komplett transparent. `DOOR_CLOSE_TICKS=24` (2 Ticks/Frame). Test: `python3 scripts/tests/door_seam.test.py`. Alte `door_leaf_*`-Overlays entfernt; `door_boss_*` unverändert.
- **2.1.5-E Boss-Lift:** `scripts/extract_p215_lift.py` trennt `boss_hatch_shaft.png` (jetzt leerer Schacht) und `boss_lift_platform.png` (115×70, 1:1). Sim: `prop.liftTicks` (0→`LIFT_UP_TICKS=72`) läuft erst nach vollständig geöffneten Flügeln; `[E]` erst bei Plattform oben. Renderer `liftDrop()`: Plattform fährt aus der Unterkante des Schachts (y=240) hoch; beim Abstieg (`exitSequence` phase `sink`, 72 Ticks, `LIFT_TRAVEL_PX=90`) wandern Plattform + Kapitän gemeinsam nach unten und werden vom vorderen Schachtrand abgeschnitten (Sub-Rect-Crop, keine Skalierung, Anker in Pixeln). Warum: Plattform stand fest unten (wirkte wie Abgrund), Roboter „flitschte“ weg. Test erweitert (`exit.test.ts`).
- **2.1.5-B Trümmer aus Deckmaterial:** Rohbild per `gen_asset.py` (Refs: Deck-Crop + Kisten-Perspektive, `assets/staging/p215/rubble_3.png`, gitignored) → `scripts/extract_p215_rubble.py` → `props/rubble_{s,m,l}{1,2,3}.png` (18/28/40 px breit, Palette auf 9 Deckfarben, Kontaktschatten gebacken). `DebrisKind = rubble_s | rubble_m | rubble_l | barrel`; `DEBRIS_SIZES` in `GoldenRoomSim` (s zerbrechlich, m/l feste Deckung); Renderer wählt Variante per `id % 3`, kein Laufzeit-Schatten für Trümmer. Templates: Cluster (l + s an Ecken) und Reihen (m an Wand/Tür-Flanke); `reach.test.ts` kennt die neuen Footprints. `scrap/pipes/thruster` und `extract_p213_debris.py` entfernt. Warum: alte Einzelobjekte mit eigener Palette wirkten als Sticker.
- **2.1.5-G Geheimschlucht mit eigenen Sprites:** Rohbild per `gen_asset.py` (`assets/staging/p215/pitbits_1.png`) → `scripts/extract_p215_pitbits.py` → `props/pit_broken_{shard,cable,crack}{1-4}.png` (+ gemalter, gedithert gestufter Schein `pit_broken_glow.png`). `drawRoomChasmsOnCanvas(pits, brokenIdx)` schneidet für die Geheimgrube deterministische Bisse (≤3 px) in die Maske → Bezel folgt einer zerrissenen Kante (bleibt dauerhaft); `stampBrokenPitDetails` backt Splitter/Kabel/Risse ins Raum-Canvas. Schein-Sprite (auf Grube zugeschnitten, Alpha 0.10–0.20, ~4 s) + Staub-Motes nur solange `!secretDiscovered`. Keine Laufzeit-Rechtecke mehr. Warum: Rand wirkte „drübergepixelt“.
- **Paket 2.1.5 komplett (A–G).** Nächster Schritt: Vercel-Playtest, dann Paket 2.2.
- **2.1.6-A Truhe (Moonlighter-Bauweise):** Rohbild `gen_asset.py` (gemini-3-pro-image-preview, Refs: Moonlighter-Truhe zu/Spalt/offen als Bauweise + Deck/Fass als Material; `assets/staging/p216/chest_b.png`) → `scripts/extract_p216_crate.py`: ein gemeinsamer Downsample-Faktor (30 px breit), k-Means in Lab → auf Projektpalette + `check_prop_integration_palette.PALETTE_EXTRA` eingerastet (Messing bleibt), offener Deckel durch Entfernen gleichförmiger Feldzeilen auf einen Streifen gekürzt, Innenraum Plum-Tiefe + 2 Zeilen Rückwand. 10 Frames à 32×44. Warum: 2.1.5-Skriptfassung wirkte komisch, offen nur Mint-Oval.
- **2.1.6-B Rohre + Schaden:** `scripts/fix_p216_pipe_ends.py` (Eingang = Git-Stand `b4b40f4`, idempotent): `end_in_vent` restauriert Basisdeck zwischen Wand und Rost, stempelt einen 9-Slice des Original-Lüftungsrosts (Kryo x450..492/y94..136) und legt das Rohr (Spaltenbereich oder Objektmaske gegen das Basisdeck) bis in den Rost, Ende 2 Zeilen abgedunkelt; `broken_top` = abgerissenes Messingrohr; `extend_diag` verlängert 45°-Rohre über s=x+y/t=y−x mit dem eigenen Querschnitt bis unter die Plattformkante + Flansch. Kryo: 4 Enden; Boss: 10 Enden (oben, Stummel, unten, untere Diagonalen) + 2 Ventilkästen als Abschluss. Schaden: `gen_p216_damage_fx.py` → `fx_steam` (8×14×20), `fx_sparks` (6×15×15), `lamp_off_*` (nur Glühpixel gedimmt, aus dem Raumbild); `data/room_damage_fx.json` (steam/sparks/cable/flicker mit period/len/phase) → `PixelWorldLayer.drawDamageFx` (deterministisch aus `tick`, Funken ungetönt). Warum: dünne Gitter wirkten aufgemalt, Kryo-Rohr frei, Schrott-Schiff ohne Schadensanzeigen.
- **2.1.6-C Boss-Lift aus der Tiefe:** Art-Gen-Plattform (`lift_platform_raw.png`) → `scripts/extract_p216_lift.py`: `boss_lift_depth.png` 16 Frames 142×112 (Frame 0 füllt die Öffnung exakt, tief = Maßstab 0.42 um die Schachtmitte, +8 px nach unten), `armors/<set>/lift_ride.png` 16 Frames (Roboter im selben Maßstab, Median-Downsample). Renderer: `liftDepth()` (0 bündig … 1 tief), `liftFrame()` (Frame, Maßstab, Abdunkeln bis 20 %); Plattform ab Entriegelung sichtbar (zIndex 12.5 unter den Flügeln), Kapitän während `sink` = `lift_ride`-Frame. Sim: `HATCH_SINK_TICKS=100`, `LIFT_TRAVEL_PX` + `boss_lift_platform.png` entfernt. Warum: 2D-Schub wirkte wie „von unten ins Bild“, Plattform zu klein → Abgrund blieb.
- **2.1.6-D Türen auf Wand-Pixelniveau:** `scripts/extract_p216_doors.py`: Art-Gen bemalt den echten 64×64-Deck-Ausschnitt (×16) nur in der Öffnung (`door_gen_<c>.png`, W mit gespiegelter Ost-Tür als Design-Ref), Median /16, Versatzsuche ±3 px gegen das Deck, Kavitätsmaske aus `extract_p215_doors.cavity_mask` (Naht = 0), Palette = 18 häufigste Wandfarben + Hazard. 12 Frames: Hälften um ganze Pixel, W/E rein senkrecht (Fuge = Maskenmitte je Spalte). Warum: prozedurale Platten zu glatt, Scherung = verzerrt. `extract_p215_doors.py` nur noch als Masken-Bibliothek nutzen (nicht ausführen, sonst alte Platten).
- **Paket 2.1.6 komplett.** Abgelöst + entfernt: `extract_p215_crate.py`, `fix_p215_pipe_ends.py` (2.1.6-Skripte nehmen ihren Eingang aus Git). Nächster Schritt: Vercel-Playtest, dann Paket 2.2.
- **2.1.7-A Lift bis zum Schluss + Ankunft:** Renderer zeigt den Kapitän in `hatch`/`close` weiter als tiefsten `lift_ride`-Frame (Flügel z 13 decken ihn), kein `hatchGone` mehr. Neu `FloorRoomNode.landing` (Start ab Ebene 2): Boss-Deck als Lift-Ankunftsdeck, eigene Luke `used=true` (offen, Plattform unten). `descendToNextFloor` → `beginLiftArrival()`: `exitSequence {kind:'lift_arrive', phase:'rise'}` 110 Ticks (Tiefe 1→0 über dieselben Frames), dann `walk` zu (320,266), danach schließt `updateHatchSequence` die Luke (`HATCH_CLOSE_SPEED`) und setzt `unlocked=false`. Kiste (150,300), keine Trümmer. Warum: Figur verschwand vor Lukenschluss, Ankunft fehlte.
- **2.1.7-B Türen:** `extract_p216_doors.add_seam_plate` setzt die gedrehte N-Hazard-Platte (Frame 0, Zeilen 12–26/Spalten 18–25) spaltenweise auf die W/E-Fuge. `scripts/gen_p217_door_clip.py` schreibt `door_wall.json[code].clip` (Kavitätszeilen); `PixelWorldLayer.doorClipMask` (persistente Graphics je Richtung: Kavität + Raumseite) maskiert den Kapitän bei `door`/`arrive`; in `close` läuft er mit `DOOR_OUT_SPEED` 1.4 px/Tick weiter hinaus und sortiert hinter die Flügel. Warum: Kopf/Füße ragten durch, W/E ohne Mittelmarke.
- **2.1.7-C Rohrnetz als ein Art-Gen-Bild:** `scripts/compose_p218_setpiece_pipes.py <raum> <n>`: Maschinenmaske (`staging/p218/<raum>_machine.npy`: Kryo = Achteck-Plattform + Kapsel, Boss = Lukenrahmen 212..428×96..270) → Eingang Basisdeck+Maschine ×2 → Gemini (Prompt: jedes Rohr von einem Stummel in einen eigenen eingelassenen Bodenschacht, nichts an Wand/Rand) → `crisp_median_downsample` 640×360, Versatz ±4 gegen Wände, Objektmaske gegen Basisdeck (Schwelle heal 75 / boss 48, Closing, Füllen, Komponenten ≥ 90, nur Boden außerhalb der Maschine), Palette = Projekt + 40 Raumfarben, Kontaktschatten, Maschine pixelgleich obenauf (Overlays/Lift/Kollision unverändert). Rohbilder `staging/p218/{heal,boss}_gen_3.png` (gitignored). `fix_p216_pipe_ends.py` nicht mehr ausführen (überschreibt die Räume). Kabel/Funken raus, Dampf aus den Schächten. Warum: alle nachträglich angesetzten Enden (Wand, Flansch, Gitter, Rost-Stempel) wirkten aufgeklebt; nur im Ganzen gemalte Art-Gen passt.
- **Regel (neu):** Rohre/Leitungen in Spezialräumen nie per Skript enden lassen – immer das ganze Rohrnetz in einem Art-Gen-Bild erzeugen und nur Maschine pixelgleich darübersetzen.
- **2.1.9 Ankunft, Schnittkanten, neue Layouts:** (A) `compose_p218_setpiece_pipes.py` pastet nur noch den Kern (`CORE`) pixelgleich; Rest aus Art-Gen. (B) Plattform im Renderer ×0.78. (C) `landing_pad`-Raum (Template, 8 Abgrund-Rechtecke, Insel 112×88 + 4 Stege à 48 px) für Start ab Ebene 2 (`landing`, kein Boss-Deck/Hatch/Kiste); `props/landing_pad.png` (`extract_p219_pad.py`, Rohbild `staging/p219/pad_gen.png`); `beginBeamArrival()` → `exitSequence {kind:'beam_arrive', phase:'rise'}` 96 Ticks, Spieler-Sprite per `cropTex` (Fußzeilen zuerst) + Scanline/Strahl/Blende in `vfxPixelGraphics`. (D) Templates `void_cross`, `sky_island`, `slot_lanes` in `PIT_TEMPLATE_IDS`/`COMBAT_TEMPLATE_IDS`. Warum: Lift rückwärts war unlogisch; Playtest verlangt einzigartige Räume.
- **Paket 2.1.9 komplett.** Nächster Schritt: Playtest, dann Paket 2.2 (+ evtl. Schott-Layouts).
- **2.1.8 Rohre enden im Boden (Nutzerentscheid nach 2.1.7-C):** Eingang = bisheriger Raum ×2, Art-Gen-Änderungsprompt „Rest identisch, Gitter an Rohrenden weg: Rohr sinkt mit rundem Metallkragen in den Boden; 3–4 frei stehende Bodengitter ohne Rohranschluss“ (`staging/p218/{heal,boss}_gen_{6,5}.png`), danach wieder `compose_p218_setpiece_pipes.py` (Schwelle heal 50 / boss 48, Maschine pixelgleich obenauf). Dampf (`room_damage_fx.json`) steigt aus den freien Gittern (4 je Raum). Regel: Änderungen an Spezialräumen immer per Art-Gen auf Basis des aktuellen Raums mit „alles andere identisch“ + Maschine pixelgleich darüber.
- **Paket 2.1.7 komplett.** Nächster Schritt: Playtest, dann Paket 2.2.
- **Dev-Hook:** `window.__sim` (nur `import.meta.env.DEV`) für Playwright-Screenshots; Tests laufen mit `node $(ls -d node_modules/.pnpm/tsx@*/node_modules/tsx/dist/cli.mjs) scripts/tests/<name>.test.ts`.

## Offene Punkte / Nächste Schritte

0. **Paket 2.1.4 (Playtest-Fixes 2.1.3)** — vollständiger Plan inkl. gemessener Ursachen in `artifacts/starlighter/docs/PAKET_2_1_4_PLAYTEST_FIXES.md`; Teilpaket A (Ebenenwechsel-Bug in `descendToNextFloor()`) zuerst.

1. **Vercel-Playtest-Abnahme für Paket 2.1.3 (`743a99f`)** — siehe „Bekannte Grenzen / Prüfpunkte“ oben; Rückmeldungen des Nutzers einarbeiten.
2. **Paket 2.2 (Sektor-1-Gegnerroster, Fracht-Anomalien & Rückkehr-Gadgets):** Neue Sektor-1-Gegnerarchetypen (`ENEMY_DESIGN_AI_GUIDELINE.md`, echte Art-Gen-Sprites), räumliche Relikt-Anomalien im `[I]`-Frachtraum, Notfall-Teleporter & 2-Wege-Sprung-Bake.
3. **Paket 2.3 (Mina-Rettung, Miniboss + Corrupted-Ebene 2 & Sektor-1-Hauptboss).**
4. **Optionale Rüstungs-Komplettierung:** Volle Walk-/Attack-Sheets für `captain_mk2_titan` sowie physische Designs für `captain_mk3_crystal` und `captain_mk4_elder`.
