# STARLIGHTER — aktuelle Übergabe (Einstieg für neue Chats)

## Status

**Stufe 0 (Fundament)** und **Stufe 1 (Golden Room V7.2 · Retro-Keramik-Roboter Variante C)** sind
vollständig implementiert, nach dem zweiten Vercel-Live-Playtest um alle **7 Feinschliff-Fixes**
erweitert, grün gebaut (`pnpm --filter @workspace/starlighter run build` → `tsc --noEmit && vite build`,
0 Fehler) und auf ausdrücklichen Nutzerauftrag auf `main` für den Vercel-Live-Test gepusht.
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
- **4-Ecken-HUD, Modals & Input:** `artifacts/starlighter/index.html`, `src/ui/{styles.css,HudController.ts,InputController.ts}`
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

## Was in Golden Room V7.2 umgesetzt ist (11 V7.1- + 7 V7.2-Playtest-Fixes)

### 1. Helden-Kanon (Variante C — Retro-Keramik-Bergungsroboter)
- Kompakte **`34 px`** Figur in `64×64`-Zellen (Großklinge `80×64`), `anchor: [0.5, 1.0]`, Fußlinie `y = 62`, striktes `1×1`-Pixelgrid.
- **Ruhige 4-Richtungen-Idles (V7.2):** `idle_right`, `idle_left`, `idle_down` und `idle_up` laufen alle im identischen ruhigen **`12f @ 6 FPS` (2,0 s)** Rhythmus — **ohne Torso-/Rucksack-Quetschen** (komplett intakte Figur + dezenter 1px-Antennen-Glint + natürliches Augen-Blinzeln).

### 2. Produzierte & visuell geprüfte V7.2-Sprites (`assets/prod/`)
- **`armors/captain_mk1/`:**
  - `idle_right.png` (12f), `idle_down.png` (12f), `idle_up.png` (12f)
  - `walk_right.png` (8f), `walk_down.png` (6f), `walk_up.png` (6f)
  - `dash_right.png` (6f echte Überkopf-Purzelbaum-Rolle)
  - `attack_light_right.png` (4f sichtbar in der Hand gehaltener leuchtender Bio-Mint-Plasmasäbel)
  - **`attack_heavy_right.png` (4f, `80×64`, V7.2 reine Sci-Fi-Hartlicht-Laser-Großklinge mit Zwillings-Emitter-Griff & bernsteingoldener/weißer Plasmastrahl-Klinge — null Mittelalter-Optik, lückenloser 4-Frame-Schwung ohne Hochklappen)**
  - `block_right.png` (2f)
  - `stim_right.png` (4f Bio-Stim-Injektor mit grünem Heilblitz & fröhlichen `^ ^`-Display-Augen)
- **`armors/captain_mk2_titan/` (`64×64`):** `idle_right.png` (12f Titan-Rüstung; fehlende States fallen sauber auf `captain_mk1` zurück).
- **Sektor-1-Gegner & Moonlighter-Truhe (`32×32`):**
  - `v7_mob_corvette_{idle,move}_right.png` (`20 px`, 4f/6f): Bio-Kern Krabbeldrohne.
  - `v7_crate_sector1.png` (2f: Frame 0 geschlossen, Frame 1 sauber mit aufgeklapptem Deckel geöffnet).
- **Matte Flat-Pixel-Kampf-VFX (`assets/prod/vfx/`):**
  - `vfx_plasma_slash{,_down,_up}.png` (`64×64`, 4f)
  - `vfx_gravity_cleave{,_down,_up}.png` (`96×96`, 5f)
  - `vfx_energy_shield{,_down,_up}.png` (`48×48`, 4f — echte 4-Wege-Schilde ohne Körper-Clipping + eigener 1-Frame-Splitter-Clip `vfx_shield_break_*` ab Frame 3).

### 3. Live-Engine, Kampf-Juice, Physik & Moonlighter-UI (V7.2)
- **Öffenbare Moonlighter-Truhen (`[E]`):** Unzerstörbar, genau ein `[E]`-Pixel-Badge, Deckel klappt auf (`sfx:chest_open` + Relikt-Bogen).
- **Nahtloser 4-Frame-Großklingen-Schwung:** Phasen strikt gebunden (`windup → 0`, `active → 1`, `recovery → 2 → 3`), versetzte Schwert-VFX (`+32 px` Großklinge / `+21 px` Plasmasäbel).
- **Verlängerte Purzelbaum-Rolle (`~84 px`):** `CAPTAIN_ROLL_PEAK_SPEED = 335`, `CAPTAIN_ROLL_END_SPEED = 225` (18 Ticks) — überwindet die `80 px`-Schlucht wieder souverän bei voller Purzelbaum-Animation.
- **Sauberer, nicht-roter Schildbruch am Kapitän:** Kein roter Charakter-Flash & kein roter EN-Balken mehr (stattdessen gedämpftes Cyan-Schiefer `#5f8794`); Splitter-VFX (`vfx_shield_break_*`) bleiben per `followCaptainOffset` sauber an der Figur verankert und blenden weich aus.
- **Schlanke Moonlighter-Gegner-HP-Leisten:** Schmale `18×2 px` Leiste (warmer Sand-Hintergrund `#b7a685`, goldgelber Schadenstrail `#f4c752`, Korallen-HP `#f44f3a`, feine `1 px` Bio-Mint-Endkappen `#52c9a6` — kein klobiger schwarzer Kasten mehr).
- **Authentisches `[I]`-Pergament-Logbuch-Inventar:** Zwei warme Pergamentseiten (`#efe3c8` mit Rückseite & Chevron-Kopf), Smaragd-Teal-Trenner (`#269f82`) & L-Ecken-Auswahlrahmen, 4 Gürtel- + 20 Rucksack-Slots (`24`), Recycler-Ring & Sprungbaken-Medaillons, klickbare Waffen-Sets `I`/`II`, 4 Rüstungs-Slots, **Live-Pixel-Canvas unseres Retro-Bots** + spiralgebundener Smaragd-Teal-Wertetab.
- **Authentische `[M]`-Floating-Wireframe-Karte:** Keine Modal-Box — frei schwebende Pixel-Linien-Raumumrisse (`#f4ebd4` aktueller Raum mit Retro-Bot & Live-Drohnen-/Truhen-Icons, `#34c59e` Nachbarräume mit offenen Tür-Korridoren) über dezent abgedunkeltem Bild + 4 Creme-Randpfeilen (`▲ ▼ ◄ ►`).
- **Echte Abgrund-Fallphysik & Stim-Animation (`[R]`):** Hineinlaufen oder in Grube endende Rolle löst sichtbaren 40-Tick-Absturz + Respawn aus; Stim zeigt `^ ^`-Augen + aufsteigende Bio-Mint-`+`-Partikel.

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
