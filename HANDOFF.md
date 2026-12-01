# STARLIGHTER — aktuelle Übergabe (Einstieg für neue Chats)

## Status

**Stufe 0 (Fundament)** und **Stufe 1 (Golden Room V7.4 · Retro-Keramik-Roboter Variante C)** sind
vollständig implementiert, nach dem vierten Vercel-Live-Playtest um alle **4 Space-Game-UI-, Sprint- & Rüstungs-Fixes**
(plus den Rüstungswechsel-Fallback-Fix) erweitert, grün gebaut (`pnpm --filter @workspace/starlighter run build` → `tsc --noEmit && vite build`,
0 Fehler), per Live-Chromium-Screenshots geprüft und auf ausdrücklichen Nutzerauftrag auf `main`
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
    sowie `artifacts/starlighter/assets/prod/ui/ui_chest_panel.png` als verbindlicher Retro-Sci-Fi-UI-Stilanker (oliv-graues Titan + Messingnieten + leuchtendes Holo-Cyan).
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

## Was in Golden Room V7.4 umgesetzt ist (alle Playtest-Runden V7.1–V7.4)

### 1. Helden-Kanon (Variante C — Retro-Keramik-Bergungsroboter)
- Kompakte **`34 px`** Figur in `64×64`-Zellen (Großklinge `80×64`), `anchor: [0.5, 1.0]`, Fußlinie `y = 62`, striktes `1×1`-Pixelgrid.
- **Lebendige 4-Richtungen-Idles:** `idle_{right,left,down,up}` im synchronen `16f @ 7 FPS` Atemrhythmus ohne Rucksack-Quetschen.
- **Dynamische 4-Wege-Sprint-Animationen (V7.4):** Alle drei Lauf-Sheets (`walk_{right,down,up}.png`, `6f @ 14 FPS`, `CAPTAIN_SPEED = 128`) neu gezeichnet mit klarer Vorwärtsneigung, weitem Schritt, echtem Abstoß-Bounce (`0..-3 px`) und wippendem Rucksack/Poncho statt Tippeln.

### 2. Produzierte & visuell geprüfte V7.4-Sprites (`assets/prod/`)
- **`armors/captain_mk1/`:**
  - `idle_{right,down,up}.png` (`16f @ 7 FPS`), **`walk_{right,down,up}.png` (`6f @ 14 FPS` dynamischer Sprint)**, `dash_right.png` (`6f` Überkopf-Purzelbaum)
  - `attack_light_right.png` (`4f` Bio-Mint-Plasmasäbel), `attack_heavy_{right,down,up}.png` (`5f`/`4f`/`4f`, `80×64`, wuchtige Sci-Fi-Laser-Großklinge)
  - `block_right.png` (`2f`), `stim_right.png` (`4f` mit `^ ^`-Augen)
- **`armors/captain_mk2_titan/` (`64×64`):** `idle_right.png` (`16f` Titan-Rüstung; fehlende States fallen in `SpriteAnimator.ts` jetzt sauber auf die animierten `captain_mk1`-Sheets zurück — kein Einfrieren mehr beim Rüstungswechsel!).
- **Sektor-1-Gegner, Truhe & Relikte:**
  - `v7_mob_corvette_{idle,move}_right.png` (`20 px`, `4f`/`6f`), `v7_crate_sector1.png` (`2f`), `relic_{corvette_cell,bio_spore_vial,brass_gyro}.png` (`28×28`, `4f`).
- **Matte Flat-Pixel-Kampf- & Bewegungs-VFX (`assets/prod/vfx/`):**
  - `vfx_plasma_slash{,_down,_up}.png`, `vfx_gravity_cleave{,_down,_up}.png`, `vfx_energy_shield{,_down,_up}.png`, `vfx_dash_dust.png` & `vfx_foot_dust.png`.
- **100 % Retro-Sci-Fi Art-Gen Pixel-Art-UI (`assets/prod/ui/`, einheitlich im Stil von `ui_chest_panel.png`):**
  - **Konsolen (V7.4):** `ui_console_left.png` (`260×356` Fracht-Datapad mit Messing-Nieten, 4 Gürtel- + 20 Fracht-Slots, rundem **Plasma-Zersetzer** statt Lupe & 2 Holo-Cyan-Baken-Docks), `ui_console_right.png` (`320×233` Ausrüstungs-Konsole mit 2 Waffen-Slots, **4 standardmäßig leeren Rüstungs-Sockeln**, Holo-Podest-Scanner & verschraubter 5-LCD-Telemetrie-Leiste) sowie `ui_chest_panel.png` (`336×252` offene Sci-Fi-Frachttruhe mit `7×3` Slots).
  - **Taktisches Sci-Fi-Radar-Map-Kit (V7.4, `assets/prod/ui/map/*.png`):** Titan-/Messing-Minimap-Rahmen, leuchtend eis-cyaner Aktiv-Raum, Radar-blaue Nachbarräume, Doppelrail-Schleusenbrücken, korallroter Drohnen-Radar-Blip, Sci-Fi-Messingtruhe, Holo-Cyan-Schleusentreppe & Eis-Cyan/Messing-Chevrons.
  - **Icons (`assets/prod/ui/icons/*.png`):** Obsoletes Astronauten-Helm-Icon (`armor_head.png`) und alte Pergament-Seiten entfernt.

### 3. Live-Engine, KI & UI-Verhalten (V7.4)
- **Standard-Outfit ohne Fake-Rüstungsitems:** Alle 4 Rüstungs-Slots starten bei `BERGUNG MK-I` komplett leer; erst beim Anlegen einer Upgrade-Rüstung (`MK-II` etc.) erscheint der Holo-Chip im Rüstungs-Slot und verändert das Aussehen des Bots.
- **Sauberer Rüstungswechsel (`SpriteAnimator.ts`):** Partiell vorhandene Rüstungssets blockieren nicht mehr Bewegung, Rolle, Schild oder Angriff.
- **Interaktives Truhenmenü (`[E]`) & BFS-Flow-Field-Drohnen (`40×22`):** Vollständig erhalten und visuell nun 100 % einheitlich im Space-Game-Design.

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
