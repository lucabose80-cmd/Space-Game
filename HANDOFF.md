# STARLIGHTER — aktuelle Übergabe (Einstieg für neue Chats)

## Status

**Stufe 0 (Fundament)** und **Stufe 1 (Golden Room V7 · Retro-Keramik-Roboter Variante C)** sind
vollständig implementiert, visuell geprüft und grün gebaut
(`pnpm --filter @workspace/starlighter run build` → `tsc --noEmit && vite build`, 0 Fehler).
Auf ausdrücklichen Nutzerauftrag wurde Golden Room V7 auf `main` gepusht, damit er direkt live
auf Vercel getestet werden kann. `V1/` blieb komplett unberührt (Referenz & Rollback).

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
- **4-Ecken-HUD & Input:** `artifacts/starlighter/index.html`, `src/ui/{styles.css,HudController.ts,InputController.ts}`
- **Szene & Einstieg:** `artifacts/starlighter/src/scenes/GoldenRoomScene.ts`, `src/main.ts`
- **V7-Asset-Pipeline & Style-Anker (nie ins Web-Bundle):**
  - Kuratierte Stil-Referenzanker für zukünftige Generierungen (`--ref`):
    `artifacts/starlighter/assets/refs/{hero_mk1_robot_master.png,hero_mk2_titan_master.png,mob_sector1_crab_master.png,crate_sector1_ortho_master.png}`
  - Offline-Generator (`gemini-3-pro-image-preview`): `artifacts/starlighter/scripts/gen_asset.py`
  - Wiederverwendbarer `1×1`-Extraktor: `artifacts/starlighter/scripts/extract_v7_prod.py`
  - Rohbilder-Staging (gitignored außer `.gitkeep`): `artifacts/starlighter/assets/staging/`
  - Freigegebene Produktions-Sprites (werden beim Build nach `dist/public/assets/prod/` kopiert): `artifacts/starlighter/assets/prod/`
- **Art-Referenzen (nur Stil-/Qualitätsreferenz, nie kopieren oder bundlen):**
  - Repo: `references/moonlighter-art/{avif,gif,webp,mp4}/`
  - Alle 80 unkomprimierten Originale (inkl. 51 animierter GIF/WebP + 3 nativer `640×360` MP4s):
    `gh release download art-references --repo lucabose80-cmd/Space-Game --dir /tmp/moonlighter-art-full`
- **Archiv (V1):** `V1/` (unverändert; Änderungen nur auf ausdrücklichen Auftrag).

---

## Was in Golden Room V7 umgesetzt ist

### 1. Helden-Kanon (Variante C — Retro-Keramik-Bergungsroboter)
- Kompakte **`34 px`** Figur in `64×64`-Zellen (`anchor: [0.5, 1.0]`, Fußlinie `y = 62`, striktes `1×1`-Pixelgrid).
- **Heller Fokus-Anker oben:** Warme Elfenbein-Keramikkuppel (`#f2ebd9`) + kleine Messing-Antenne.
- **Ausdrucksstarkes Display-Gesicht:** Dunkler Bildschirm mit 2 leuchtenden Bio-Mint-Pixelaugen (sanftes Blinzeln im Idle, entschlossene verengte Augen bei Angriff & Block).
- **Körper:** Gedeckter Terrakotta-Poncho (`#c26a40`), erdiger Leder-Rucksack (`#75523b`), dunkle Bot-Stiefel & warme dunkelbraune Innenschatten (`#281e22`, kein `#000000`, beleuchtete Oberkanten 100 % soft-lineless).

### 2. Produzierte & visuell geprüfte V7-Sprites (`assets/prod/`)
- **`armors/captain_mk1/` (`64×64`):** `idle_right.png` (6f inkl. 1-px-Atemzug & Augenblinzeln), `walk_right.png` (8f), `walk_down.png` (6f), `walk_up.png` (6f), `dash_right.png` (6f), `attack_light_right.png` (4f), `attack_heavy_right.png` (6f), `block_right.png` (2f).
- **`armors/captain_mk2_titan/` (`64×64`):** `idle_right.png` (6f — echte physische Titan-MK-II-Silhouette mit genieteten Stahlblau-Schultern, Visier-Brauenkamm & Twin-Thruster-Pack; fehlende Bewegungsstates fallen sauber über `SpriteAnimator` auf `captain_mk1` zurück).
- **Sektor-1-Gegner & Kiste (`32×32`):**
  - `v7_mob_corvette_idle_right.png` (4f) & `v7_mob_corvette_move_right.png` (6f): `20 px` Bio-Kern Krabbeldrohne (`~59 %` der Heldenhöhe).
  - `v7_crate_sector1.png` (2f): `22 px` gerade orthogonale 3/4-Top-Down-Frachtkiste (intakt + zertrümmert).
- **Matte Flat-Pixel-Kampf-VFX (`assets/prod/vfx/`):**
  - `vfx_plasma_slash{,_down,_up}.png` (`64×64`, 4f, 3-Ton-Mint/Elfenbein).
  - `vfx_gravity_cleave{,_down,_up}.png` (`96×96`, 5f, 180°-Elfenbein/Gold/Ocker-Bogen).
  - `vfx_energy_shield.png` (`48×48`, 4f inkl. goldenem Parade-Stern).
  - Keine dauerhaft angeklebten Code-Waffen im Idle/Walk; kein Neon-Airbrush.

### 3. Live-Engine, Kampf-Juice & 4-Ecken-HUD
- **Raum & Kontrast:** `sector1_cargo_deck_bg.png` mit beruhigtem Tint `0xa6b0be` (Boden-Luma ~59), proportionale gestufte `1×1`-Bodenschatten, 2 Bio-Kern-Drohnen außerhalb der Gruben (`(462,112)` & `(526,252)`), 2 Frachtkisten, `~18 %` kleinere Spieler-Hurtbox (`16×22`).
- **2-stufiger Impact-Punch (`GoldenRoomSim.ts` + `PixelWorldLayer.ts`):**
  - Signalrot-Flash (`#ff2424`) + flache weiße Pixel-Impact-Wolke + expandierender `1 px`-Pixel-Schockwellenring + handgepixelte orange/goldene Schadenszahlen (`18/22/34/46/64`) + Hit-Stop (`3f` leicht / `6f` schwer / `5f` Parade).
- **Rauchwolken-Tod:** Besiegte Gegner (`5` Wölkchen) & zerstörte Kisten (`4` Wölkchen) zerplatzen in expandierende/schrumpfende Creme-/Weiß-Pixel-Rauchwolken statt Alpha-Fade.
- **4-Ecken-Moonlighter-HUD (`index.html`, `styles.css`, `HudController.ts`):**
  - **Oben links:** Weicher Creme-Herz-Kreis (`#e0cdaa`/`#9f9075`, ohne dicken schwarzen Rahmen) + flacher Korallen-HP-Balken (`#f44f3a`) + hauchdünne Cyan-EN-Linie + schwebende HP-Zahlen (`120/120`) & Coin/Credits.
  - **Oben rechts:** Bio-Mint `I | II [Q]`-Wechsel-Pill + Audio/Fullscreen + 3 weiche Creme-Orbs (`[R]` Stim, `[K]` Schild, `[J]` Waffe).
  - **Unten links:** Transluzente Teal-Minimap mit kleinem Elfenbein-Retro-Bot-Marker + `[M] Map`.
  - **Unten rechts:** Dedizierter **Fracht-Rucksack (`[I]`, `0/24`)**.
  - **Mitte:** Komplett leer (Raumtitel nur 1,5 s rahmenlos beim Start, dann `display: none`).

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
