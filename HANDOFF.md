# STARLIGHTER — aktuelle Übergabe (Einstieg für neue Chats)

## Status

**Stufe 0 (Fundament)** und **Stufe 1 (Golden Room V7.3 · Retro-Keramik-Roboter Variante C)** sind
vollständig implementiert, nach dem dritten Vercel-Live-Playtest um alle **9 Art-Gen-UI-, Animations- & KI-Fixes**
erweitert, grün gebaut (`pnpm --filter @workspace/starlighter run build` → `tsc --noEmit && vite build`,
0 Fehler), per Headless-Sim & Live-Browser-Screenshots geprüft und auf ausdrücklichen Nutzerauftrag auf `main`
für den Vercel-Live-Test gepusht.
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
- **Daten-Manifeste:** `artifacts/starlighter/data/{animations.json,armors.json,enemies.json,items.json,weapons.json}` & `data/palettes/{captain.json,sector1_corvette.json}`
- **Core (60 Hz, renderfrei):** `artifacts/starlighter/src/core/{EventBus.ts,FixedStepLoop.ts,types.ts,combat.ts,GoldenRoomSim.ts}`
- **Renderer & Audio:** `artifacts/starlighter/src/render/{PixiApp.ts,PixelWorldLayer.ts,LightLayer.ts,SpriteAnimator.ts,PlaceholderAtlas.ts,AudioEngine.ts}`
- **4-Ecken-HUD, Art-Gen Modals & Input:** `artifacts/starlighter/index.html`, `src/ui/{styles.css,HudController.ts,InputController.ts}`
- **Szene & Einstieg:** `artifacts/starlighter/src/scenes/GoldenRoomScene.ts`, `src/main.ts`
- **V7-Asset-Pipeline & Style-Anker (nie ins Web-Bundle):**
  - Kuratierte Stil-Referenzanker für zukünftige Generierungen (`--ref`):
    `artifacts/starlighter/assets/refs/{hero_mk1_robot_master.png,hero_mk2_titan_master.png,mob_sector1_crab_master.png,crate_sector1_ortho_master.png}`
  - Offline-Generator (`gemini-3-pro-image-preview`): `artifacts/starlighter/scripts/gen_asset.py`
  - Wiederverwendbarer `1×1`-Extraktor: `artifacts/starlighter/scripts/extract_v7_prod.py`
  - Rohbilder-Staging (gitignored außer `.gitkeep`): `artifacts/starlighter/assets/staging/`
  - Freigegebene Produktions-Sprites (werden beim Build nach `dist/public/assets/prod/` kopiert):
    `artifacts/starlighter/assets/prod/{armors/,vfx/,ui/,ui/icons/,ui/map/}`
- **Art-Referenzen (nur Stil-/Qualitätsreferenz, nie kopieren oder bundlen):**
  - Repo: `references/moonlighter-art/{avif,gif,webp,mp4}/`
  - Alle 80 unkomprimierten Originale (inkl. 51 animierter GIF/WebP + 3 nativer `640×360` MP4s):
    `gh release download art-references --repo lucabose80-cmd/Space-Game --dir /tmp/moonlighter-art-full`
- **Archiv (V1):** `V1/` (unverändert; Änderungen nur auf ausdrücklichen Auftrag).

---

## Was in Golden Room V7.3 umgesetzt ist (alle Playtest-Runden V7.1 + V7.2 + V7.3)

### 1. Helden-Kanon (Variante C — Retro-Keramik-Bergungsroboter)
- Kompakte **`34 px`** Figur in `64×64`-Zellen (Großklinge `80×64`), `anchor: [0.5, 1.0]`, Fußlinie `y = 62`, striktes `1×1`-Pixelgrid.
- **Lebendige Moonlighter-4-Richtungen-Idles (V7.3):** `idle_right`, `idle_left`, `idle_down` und `idle_up` laufen im identischen **`16f @ 7 FPS`** Atemrhythmus mit sauber geerdeten Füßen — der gesamte intakte Oberkörper + Rucksack atmet unterhalb `y = 56` (unterhalb des Rucksacks!) sanft `1 px` mit, inkl. Antennen-Glint und Bio-Mint-Augenblinzeln.

### 2. Produzierte & visuell geprüfte V7.3-Sprites (`assets/prod/`)
- **`armors/captain_mk1/`:**
  - `idle_{right,down,up}.png` (`16f`, lebendige Moonlighter-Atmung + Blinzeln, null Rucksack-Quetschen)
  - `walk_{right,down,up}.png` (`8f`/`6f`/`6f`)
  - `dash_right.png` (`6f` echte Überkopf-Purzelbaum-Rolle)
  - `attack_light_right.png` (`4f` Bio-Mint-Plasmasäbel)
  - **`attack_heavy_right.png` (`5f`, `80×64`, wuchtiger 2-Hand-Überkopf-Slam mit Sci-Fi-Hartlicht-Laser-Großklinge & angestrengten `> <`-Augen)**
  - **`attack_heavy_down.png` (`4f`, `80×64`, echte nach-unten gerichtete Laser-Großklingen-Bewegung)** & **`attack_heavy_up.png` (`4f`, `80×64`, nach-oben gerichteter Überkopf-Schwung)**
  - `block_right.png` (`2f`), `stim_right.png` (`4f` mit `^ ^`-Augen)
- **`armors/captain_mk2_titan/` (`64×64`):** `idle_right.png` (`16f` Titan-Rüstung).
- **Sektor-1-Gegner, Truhe & Relikte:**
  - `v7_mob_corvette_{idle,move}_right.png` (`20 px`, `4f`/`6f`): reine Nahkampf-Bio-Kern-Krabbeldrohne.
  - `v7_crate_sector1.png` (`2f`: geschlossen / aufgeklappt).
  - **`relic_{corvette_cell,bio_spore_vial,brass_gyro}.png` (`28×28`, `4f` echte Art-Gen-Relikt-Sprites)**.
- **Matte Flat-Pixel-Kampf- & Bewegungs-VFX (`assets/prod/vfx/`):**
  - `vfx_plasma_slash{,_down,_up}.png` (`64×64`, `4f`), `vfx_gravity_cleave{,_down,_up}.png` (`96×96`, `5f`)
  - `vfx_energy_shield{,_down,_up}.png` (`48×48`, `4f` + `vfx_shield_break_*` Splitter am Kapitän)
  - **`vfx_dash_dust.png` (`32×24`, `5f`) & `vfx_foot_dust.png` (`24×24`, `4f`)**: zarte, gezeichnete Moonlighter-Staubwölkchen statt grober Platzhalter-Blöcke.
- **100 % Art-Gen Pixel-Art-UI-Sprites (`assets/prod/ui/`):**
  - Panels: `ui_parchment_left.png`, `ui_parchment_right.png` (mit spiralgebundenem Smaragd-Teal-Tab), `ui_chest_panel.png` (offene Sci-Fi-Frachttruhe mit `7×3` Slots)
  - 13 Item-/Ausrüstungs-Icons (`assets/prod/ui/icons/*.png`): 3 Relikte, Plasmasäbel, Energieschild, Laser-Großklinge, Helm, Poncho, Schub-Stiefel, Bio-Stim, 2 Sprungbaken & Rucksack
  - 11 Map-/Minimap-Sprites (`assets/prod/ui/map/*.png`): `minimap_frame`, `room_current`, `room_adj`, `door_h/v`, `slot_select`, `marker_{bot,skull,chest,stairs}`, `arrow_up`.

### 3. Live-Engine, KI & Moonlighter-Truhenmenü (V7.3)
- **Interaktives Moonlighter-Truhenmenü (`[E]`):** Truhen öffnen ein Split-Screen-Menü (links gezeichnetes Pergament-Logbuch mit `24` festen Slots, rechts gezeichnete offene Sci-Fi-Truhe mit `21` Slots) — **Drag & Drop**, Klick-Aufnehmen/Ablegen, Rechtsklick-/Shift-Schnelltransfer & **`[E]` / „ALLES NEHMEN"** für alle Relikte gleichzeitig (inkl. Recycler-Ring zum Entsorgen).
- **BFS-Flow-Field-Navigation (`40×22`) & reine Nahkampf-Drohnen:** `corvette_crawler` greift ausschließlich im Nahkampf an (keine Code-Projektile), steuert per deterministischem BFS-Flow-Field sauber um alle Abgründe herum (null Hängenbleiben) und startet Angriffe nur bei freier Bodenlinie (`hasClearGroundPath`).
- **Vollständig gezeichnetes HUD, Inventar, Minimap & Sektorkarte:** Alle HUD-Medaillons, die Minimap unten links, das `[I]`-Inventar, das `[E]`-Truhenmenü und die `[M]`-Sektorkarte bestehen aus handgezeichneten Art-Gen-Pixel-Sprites.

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

## Vercel-Live-Test-Checkliste (Golden Room V7)

- **Bewegung & Skalierung:** `WASD`/Pfeile (8-Wege, 8f-Lauf, `walk_down`/`walk_up`), `SPACE` Thruster-Dash über Gruben (`0,20 s` i-Frames), `F11` oder HUD-Button Vollbild (16:9 Sharp Bilinear ohne Flimmern).
- **Kampf & Impact-Juice:** `J`/`LMB` 3-Hit-Plasma-Klinge (matte Flat-Pixel-Sichel, Signalrot-Flash, weiße Impact-Wolke, `1 px`-Schockwellenring, orange Schadenszahlen), `Q` Waffenwechsel auf 180°-Großklinge (`I | II`-Pill + schwerer 6f-Hit-Stop + 5-Wölkchen-Rauch-Tod), `K`/`RMB` Energieschild + Perfekt-Parade (goldener Stern + Projektil-Reflexion / Gegner-Stun), `R` Stim-Injektor.
- **Props & Loot:** Kisten zerschlagen (`4` Rauchwölkchen), Relikte im Bogen droppen & magnetisch in `[I]` Fracht (`0/24` unten rechts) einsammeln.
- **Debug (`F9`):** `RÜSTUNG MK-I ↔ MK-II` (echte Titan-Silhouette im Idle!), `HITBOXEN`, `32PX-GRID`, `LICHT-LAYER`, `RESPAWN`, `Rot 0 · Mixels 0`.

---

## Offene Punkte / Nächste Schritte für den nächsten Chat

1. **Nutzer-Feedback aus dem Vercel-Live-Test** einarbeiten (falls Feinschliff an Retro-Bot-Tempo, Hitboxen, VFX oder HUD gewünscht).
2. **Optionale Rüstungs-Komplettierung (Stufe 1+):** Volle Walk-/Attack-Sheets für `captain_mk2_titan` sowie physische Designs für `captain_mk3_crystal` und `captain_mk4_elder` (bisher greifen fehlende States sauber auf `captain_mk1` zurück).
3. **Start Stufe 2 (Prozeduraler Sektor 1):** `7×7`-Raumgrid, 3 Ebenen × 10–14 Räume mit BFS-Validator & 6 Topologie-Invarianten (`STARLIGHTER_SYSTEMS_BLUEPRINT.md`), weitere Sektor-1-Gegner (`ENEMY_DESIGN_AI_GUIDELINE.md`), 24-Slot-Frachtraum-UI (`[I]`) mit räumlichen Relikt-Anomalien, Miniboss & Sektor-1-Hauptboss.
