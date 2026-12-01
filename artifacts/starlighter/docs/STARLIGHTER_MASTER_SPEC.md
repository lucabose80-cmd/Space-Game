# STARLIGHTER: Master-Spezifikation (Clean Reset Edition)


## 1. Kurzpitch & Zielgefühl
STARLIGHTER ist ein gemütliches Retro-Sci-Fi-Action-RPG mit Shop-Management im Browser (PC-First mit Vollbildmodus). Inspiriert von der Lesbarkeit, Kampfwucht und Fortschritts-Spirale von Moonlighter, aber mit eigener Sci-Fi-Welt, eigener Story und eigenen Figuren.


Der Spieler kommt als namenloser, vollständig verhüllter Bergungskapitän nach **Port Solaris**, übernimmt den heruntergekommenen Reliktladen **Astro-Barter**, erkundet prozedurale Sektoren voller Relikte und baut Laden, Ausrüstung und Raumstation wieder auf.


## 2. Welt, Story & Figuren


### Setting & Handlung
Port Solaris liegt am Rand von vier gefährlichen Sektoren, einem zentralen **5. Tiefenraum-Tor** und einer endlosen **Dimensionsspirale**. Ein mysteriöses Signal (**das Echo**) führt zu den **vier Siegeln der Ältesten**, welche die **Omega-Anomalie** hinter dem 5. Tor einschließen. Die Sektor-Wächter wurden von der Anomalie verdorben. Mit jedem Sieg wird das Echo verständlicher; nach dem Omega-Finale verstummt es. Im Hintergrund versucht das **Helion-Konsortium**, die Anomalie als Energiequelle auszubeuten.


### Kapitel & Sichtbarer Fortschritt
Prolog -> 4 Sektorkapitel -> Omega-Finale (Galaktische Prüfung) -> Epilog / New Game+ (Endlose Spirale).
Port Solaris verändert sich nach Meilensteinen sichtbar: Lichter gehen wieder an, Laternen und Banner erscheinen, gesperrte Bereiche (Schwarzmarkt, Terrasse, Docks II-IV, Quartier-Module) öffnen sich, Passanten kehren zurück und das Omega-Fest bringt Feuerwerk.


### Figuren-Kanon
- **Der Kapitän (Spieler — Retro-Keramik-Bergungsroboter):** Kompakter, herzerwärmender Bergungsroboter mit heller Elfenbein-Keramik-Kopfkuppel + kleiner Messing-Antenne, dunklem Display-Gesicht mit 2 ausdrucksstarken leuchtenden Bio-Mint-Pixel-Augen (volle Mimik im Kampf, Shop & Dialog), gedämpftem Terrakotta-/Rost-Ocker-Poncho, Messingschließe und erdigem Bergungs-Rucksack.
- **Kael (Exo-Schmiede, Promenade):** Direkt, handwerklich; baut Waffen und Upgrades (bis Mk-VIII); trauert um seine Schülerin Juno, die den Korvettenreaktor von innen versiegelte.
- **Dr. Lyra (Med-Bay, Promenade):** Warm, fürsorglich; behandelt das Echo-Fieber, verkauft/verbessert Stims; trägt Schuld aus einer früheren Monolith-Expedition.
- **Nyx (Schwarzmarkt, Promenade, anfangs gesperrt):** Vorsichtig; ehemalige Schmugglerin für Helion zwischen Verrat und Wiedergutmachung.
- **Vex (Tech-Labor, Promenade):** Neugierig; entschlüsselt das Echo, baut Tech-Module und erforscht die Dimensionsspirale.
- **Mina, Pip, Ping, Mitternacht (Vermisste Crew):** Je ein Crew-Mitglied ist in einem der vier Sektoren gefangen. Jede Rettung ist ein eigener Story-Beat und verändert Station und Dialoge.


### Bereiche & Farbidentitäten
| Bereich | Inhalt | Farb- & Lichtgefühl |
| :--- | :--- | :--- |
| **Astro-Barter & Quartier** | Laden (3 Ausbaustufen), Koje, Drohnen, Trophäen, Jukebox, Lager | Warmes Holz, Messing, bernsteinfarbene Lampen, dezentes Holo-Cyan |
| **Port Solaris Promenade** | Schmiede, Med-Bay, Tech-Labor, Schwarzmarkt, Kapitäns-Tafel, Terrasse | Schiefermetall, Amber-Laternen, pastellvioletter Nebel, Cyan |
| **Raumhafen** | Docks I-IV (Top-Down-Schiff) + zentrales 5. Tiefenraum-Tor | Dunkler Stahl, klare Dock-Lichter, dramatisches Torlicht |
| **Sektor 1: Verlassene Korvette** | Überwuchertes Wrack, Frachtdecks, Reaktorbereiche | Entsättigter Dunkelstahl, kontrolliertes Bio-Türkis, Reaktor-Orange |
| **Sektor 2: Kristall-Nebel** | Kristallkavernen, Prisma-Effekte | Tiefviolett, Amethyst, Prisma-Cyan |
| **Sektor 3: Solar-Gießerei** | Lava-Schluchten, Schmelzöfen, industrielle Ruinen | Schmiedeeisen, Magma-Orange, Goldglut |
| **Sektor 4: Ältesten-Monolith** | Antike, fremde Astral-Kammern | Obsidian, Astral-Cyan, Antik-Gold |
| **Omega-Anomalie & Spirale** | Instabile Risse, Endgame, endlose Ebenen | Dimensionsviolett, Magenta, Portal-Türkis |


## 3. Technische Grafik- & 1080p/4K-Architektur


### Raster & Maßstab (Hi-Bit-Standard · Moonlighter-Zoom & Sharp Bilinear)
- **Logische Pixel-Welt:** `640x360` px (`RenderTexture`, `scaleMode: 'nearest'`).
  - **Sharp-Bilinear-Vollbild:** Die `640x360`-Pixel-Welt wird intern ganzzahlig auf `4x` (`2560x1440`, `nearest`) vorskaliert und anschließend mit `linear`-Filterung rand-zu-rand auf die maximal mögliche 16:9-Fläche (`min(100vw, 100vh * 16 / 9)`) ausgegeben — gestochen scharfe Pixel, null Flimmern und echtes Vollbild auch bei 125 %/150 % OS-Skalierung.
- **Basis-Tile:** `32x32` px (`20` Tiles breit, `11` Tiles hoch plus `4 px` oberer/unterer Wandabschluss = exakt `640x360`).
- **Raumproportionen:** Begehbare Bodenfläche ca. `14x7` Kacheln (`448x224` px), eingerahmt von massiven 3/4-Top-Down-Wänden (ca. `2` Tiles dick oben mit klarer Frontfläche und weicher Wand-Boden-Schattenkante).
- **Verbindliche Größen-Hierarchie (gemessen an 80 nativen `640×360`-Referenzen, strenges `1×1`-Pixelgrid):**
  - **Kapitän (Referenz `100 %`):** **`22–26 px` breit × `30–34 px` hoch** (`~8,5–9,5 %` der Raumhöhe) in **`48×48`/`64×64`-Zelle** (Extra-Padding ausschließlich für Waffenschwünge/Umhang; Slashes `64×64`–`96×96`).
  - **Kleiner Standard-Mob (`55–68 %` der Spielergröße):** **`16–22 px`** (`~4,5–6 %` Raumhöhe, kompakte ikonische Silhouette statt überdetaillierter Realismus-Tiere).
  - **Mittlerer Taktik-Mob (`85–100 %`):** **`26–34 px`**.
  - **Elite-Gegner / Minibosse (`135–165 %`):** **`44–56 px`**.
  - **Sektor-Hauptbosse (`350–480 %`):** **`115–165 px`**, dominieren die Arena.
  - Item- & Relikt-Icons: `16×16`–`24×24` px im Raster (`32×32` in UI-Ansichten); Kisten/Props: `22–28 px`.
  - Sektor-1-Farbidentität: Ruhige, abgedunkelte Schiefer-/Bronze-Metallplatten (`Luma ~52–58`), dunkle perspektivische Schacht-Abgründe, gedämpfte Bio-Ranken und 4 dezente bernsteinfarbene Energie-Pylone.


### Visuelle DNA & Lesbarkeit (Referenz-Analyse: [VISUAL_REFERENCE_ANALYSIS.md](VISUAL_REFERENCE_ANALYSIS.md))
- **Echte `1×1`-Pixel-Dichte & Soft-Lineless:** Jeder sichtbare Sprite-Pixel entspricht exakt **1 Pixel** im `640×360`-Raster (keine groben `2×2`-Fake-Blöcke, kein `BOX`-Blur). Beleuchtete Oberkanten (Helm-Krone, Schultern, Kisten-Deckel) sind **100 % lineless**; dunkle Pixel sitzen nur als gezielte `1 px`-Innenschatten in Vertiefungen in warmem Dunkelbraun/Pflaume (`#281e22`, niemals `#000000`).
- **Malerisch entsättigte Palette + 1 heller Fokus-Anker:** Keine plastikhaften Neonfarben. Der Kapitän trägt gedecktes Terrakotta/Rost-Ocker + erdigen Rucksack + **helle Creme-/Elfenbein-Helmkuppel & klares Eis-Mint-Visier** ganz oben als sofortigen Blickfang über dunklen Böden (`>= 30 %` Graustufen-Kontrast).
- **Strikte orthogonale 3/4-Top-Down-Perspektive:** Durchgängige ~60-Grad-Draufsicht in allen Räumen und bei **allen Props** (Kisten, Vitrinen, Tische, Schiffe) mit flacher horizontaler Vorder- und Oberkante. Keine 45-Grad-isometrischen Rauten-Kisten.
- **Bodenschatten:** Flache, gestufte dunkle Pixel-Oval-Schatten (`~35 %` Bodentönung) exakt auf der Boden-Hitbox (`anchor: [0.5, 1.0]`), beim Laufen auf `0 px` Y-Abweichung festgenagelt.
- **Dynamik getrennt von Statik:** Türen, Gitter, Käfige, Beute, NPCs und HUD dürfen niemals in statische Raum-Hintergründe eingebrannt werden.
- **Moderne 1080p/4K-Schicht:** Über der scharfen `640×360`-Pixel-Welt liegen dezente native WebGL-Licht-Sprites (Sprite-Superposition statt PBR, kein heller Glow über dem Kapitän — maximal `alpha <= 0.12` hinter der Figur), weiche Vignette (15–20 %), Ambient-Partikel und das leichte 4-Ecken-HUD (`container-type: size`, `cqw`-skaliert).


### Paletten-Generierungsregeln (für KI-Agenten)
Wenn eine neue Palette unter `data/palettes/<name>.json` erstellt wird (für Sektoren, Gegner, NPCs oder Props), gelten verbindlich diese Regeln:
1. **Kein `#000000` & kein Sticker-Outline-Zwang:** Reines `#000000` ist verboten. Warmes Dunkelbraun/Pflaume (`#281e22`) oder Tief-Indigo (`#141828`) dient ausschließlich als tiefster Innen-/Schacht-Schatten — niemals als rundum laufende Comic-Außenlinie.
2. **Größenlimit:** 12 bis 16 abgestufte Farben pro Figur/Gegner, 20 bis 32 Farben pro Sektor-Tileset.
3. **Farbrampen mit Hue-Shifting:** Jedes Material besteht aus 2 bis 3 ruhigen Stufen (plus maximal 1 kleinem Highlight). Schatten wandern Richtung Kalt/Pflaume, Highlights Richtung Warm-Creme oder Hell-Mint.
4. **Kontrast-Budget (Figur vs. Umgebung):**
   - **Böden & Wände:** Ruhig entsättigt, `Luma ~48–58` für klaren Wertabstand (`>= 30 %` im Graustufen-Check).
   - **Figuren, Gegner, Loot & VFX:** Malerisch gedämpfte Körperfarben + **1 heller Fokus-Anker** (Helm-Krone / Gegner-Leuchtkern) für sofortige Lesbarkeit im Kampf.
5. **Schnellprüfung:** Beim Erstellen einer neuen Palette erzeugt der Agent eine kompakte Vorschau (Swatch-Streifen direkt neben der Palette), damit Kontrast und Zusammengehörigkeit vor der Sprite-Generierung prüfbar sind.


## 4. Animations-Budget & Manifest (`data/animations.json`)


Engine-Simulation und Bewegung laufen auf **60 FPS**. Sprite-Animationen laufen auf **10–15 FPS** (explosive Flat-Pixel-Smears `1–2` Frames bei **18–22 FPS**). Pixel-Sprites werden in der Engine niemals rotiert oder krumm skaliert.


| Entität | Blickrichtungen | Frame-Budget pro State | Technische Umsetzung |
| :--- | :--- | :--- | :--- |
| **Kapitän** | 3 gezeichnet (Oben, Unten, Rechts) + Links gespiegelt | Idle `6–8` (10 FPS), Walk `8` (`0/-1/-2/0 px` Bob), Dash `6–8`, Angriff `5–8` | Rucksack mit 1-Frame-Follow-Through; matte Flat-Pixel-Smears (`1–2` Frames), Schild & Staubringe als eigene Overlays. |
| **Standard-Gegner** | 1 gezeichnet (Rechts) + Links gespiegelt | Move/Idle `6–8`, Telegraph `2–4`, Attacke `3–6`, Rauchwolken-Tod `4–6` | Klarer Silhouette-Test; 2-stufiger Rot-Impact-Flash + weiße Pixel-Impact-Wolke + Schockwellen-Ring. |
| **Minibosse** | 2 Richtungen (gespiegelt) | Idle/Move `6–10`, Spezialangriffe `8–15` | Bewegliche Details & Corrupted-Zusatzmechanik ab Ebene 2. |
| **Hauptbosse** | Frontale 3/4-Ansicht | Intro `20–35`, Idle `8–12`, Angriffe/Phasen `10–25` | Weiß-Rosa → Rot Hit-Flash, Bodenschatten-Telegraphen, Kamera-Zoom & Screenshake. |
| **NPCs & Kunden** | 1–2 Richtungen | Idle `6–8` (10 FPS), Walk `6–8` | Gemeinsamer Fußpunkt, runde Creme-Emote-Blasen. |


### Verbindliche Qualitäts- & Abnahme-Regeln für Sprite-Sheets
- **Proportionen- & `1×1`-Dichte-Lock (Kapitän):** Alle Sheets halten strikt `30–34 px` Figurenhöhe im exakten `1×1`-Pixelgrid (keine `2×2`-Blöcke, keine gestreckten Beine, konstanter heller Helm-Fokus).
- **Bewegungs-Qualität (Abnahme-Regel):** Walk-Sheets folgen dem gemessenen 8-Frame-Rhythmus (`0 → -1 → -2 → 0 px` Bob je Schritt, Bodenschatten `0 px` fest, 1-Frame-Rucksack-Nachlauf). Sheets mit steifen/identischen Folgeframes werden abgelehnt.


### Verbindliches Schema für `data/animations.json`
Der `SpriteAnimator` lädt alle Zyklen ausschließlich aus diesem Manifest, sodass PNG-Sheets und Frame-Anzahlen später jederzeit ohne Code-Änderungen ausgetauscht werden können:


```json
{
  "captain": {
    "cellWidth": 64,
    "cellHeight": 64,
    "anchor": [0.5, 1.0],
    "states": {
      "idle_down": { "sheet": "assets/prod/captain_idle_down.png", "frames": 4, "fps": 10, "loop": true },
      "walk_right": { "sheet": "assets/prod/captain_walk_right.png", "frames": 6, "fps": 12, "loop": true },
      "walk_left": { "sheet": "assets/prod/captain_walk_right.png", "frames": 6, "fps": 12, "loop": true, "flipX": true },
      "dash_right": { "sheet": "assets/prod/captain_dash_right.png", "frames": 6, "fps": 20, "loop": false },
      "attack_slash_overlay": { "sheet": "assets/prod/vfx_plasma_slash.png", "frames": 5, "fps": 22, "loop": false, "cellWidth": 96, "cellHeight": 96 }
    }
  }
}
```


## 5. Kern-Gameplay-Loop & Mechaniken

> Verbindliche mathematische Formeln, Zustandsautomaten (`PlayerCombatFSM`, `ShopActorFSM`, `GameLoopFSM`), 4-Layer-Kollisions-Bugfixes und Generator-Algorithmen sind vollständig in [STARLIGHTER_SYSTEMS_BLUEPRINT.md](STARLIGHTER_SYSTEMS_BLUEPRINT.md) und [ENEMY_DESIGN_AI_GUIDELINE.md](ENEMY_DESIGN_AI_GUIDELINE.md) spezifiziert.

### Tag-/Schicht-Rhythmus (Diskreter `TAG ↔ NACHT`-Automat)
- **Keine laufende Echtzeit-Uhr auf Port Solaris:** Untätiges Stehen lässt keine Zeit verstreichen. `TAG ↔ NACHT` schaltet ausschließlich durch Fortschritts-Aktionen weiter (Verkaufsschicht beenden, Expedition starten/beenden, Kollaps, Schlafen in der Koje → frischt morgens Kojen-Overheal & Schild-Ladungen auf).
1. **Vorbereitung (Port Solaris / Astro-Barter):** Marktereignisse & Aufträge prüfen, bei Kael/Lyra/Vex aufrüsten (kein XP-/Levelsystem — reine Ausrüstungs-, Mod-, Kojen- & Drohnen-Progression), Vitrinen bestücken oder direkt auf Expedition starten.
2. **Expedition (Sektoren 1–4 & Rifts):** Über Raumhafen-Docks I–IV in prozedurale Ebenen (`7×7`-Grid, 3 Ebenen × 10–14 Räume + Boss-Kammer). **6 Pflicht-Invarianten:** gegnerfreier Start + 1 Sackgassen-Wracklager, 1 Heilquelle zwingend `1–2` Räume vor dem Boss, Cross-Sector-Teaser-Raum, Post-Boss-Challenge-Raum bei Folgebesuchen, `1–2` Geheimabgründe (`1,5 s` Glitzer-Cue beim Erstbetritt) und ein **BFS-Erreichbarkeits-Validator** (verhindert unerreichbare Kisten/Geheimabgründe). Raumwechsel über `0,35 s` weichen Kamera-Scroll (`640×360`-Sprung).
3. **Risiko vs. Extraktion:** Notfall-Teleporter (1-Weg, `E` halten) oder **Sprung-Bake** (2-Wege-Rückkehrportal ab Sektor 1 Ebene 3, deckt Minimap auf & setzt Ebenen-Timer zurück). Bei Kollaps gehen die ungesicherten Fracht-Slots verloren; nur die oberste Sicherheitsreihe (4 Slots), Ausrüstung & Lager-Drohne bleiben erhalten.
4. **Verkaufsschicht (Astro-Barter):** Relikte verkaufen, Preise austesten, Diebe per Dash abfangen, Aufträge erfüllen, Station und Laden ausbauen.


### Kampfsystem & Steuerung (Tastatur/Maus + Gamepad)
- **Ressourcen:** `HP` (vorgelagert: Kojen-Schildladungen + oranger Overheal-Balken), `EN` (Energie für Schild/Spezialfähigkeiten), `STIM` (Heil-Ladungen, z. B. `2/2`).
- **Steuerung:**
  - `WASD` / Left Stick: 8-Wege-Bewegung (Angriffe auf 4 Kardinalachsen eingerastet).
  - `LMB / J`: 3-Hit-Kombo (`140 ms` Input-Buffer, 3. Treffer = **`2,0×` Basisschaden** + Finisher-Knockback).
  - `RMB / K`: **Energieschild & Perfekt-Parade** (bei Plasma-Klinge: Block-Cancel ab Recovery → sofort Roll-Cancel; blockt gerade Projektile, Guard-Break nach 3 schweren Treffern, blockt keine Pfützen/AoE/Schock; perfekte Parade reflektiert Projektile, betäubt Gegner & stellt `EN` her) bzw. **Geladene Spezialattacke** bei Großklinge (360°-Wirbel mit I-Frames), Speer (Abgrund-Sprung-Stoß), Handschuhen (Rush) & Blaster (durchschlagender Kurven-Schuss).
  - `Q`: Sofortwechsel Primär-/Sekundärwaffe inkl. **Weapon-Swap-Kombo-Transfer** (`comboStep` liegt im Combat-Controller → schnelle Hit 1–2 + `[Q]` lösen sofort den `2,0×`-Finisher der Zweitwaffe aus).
  - `SPACE`: **Thruster-Dash** (`0,18–0,26 s` i-Frames, `100 ms` Buffer, überquert Abgründe, fängt Diebe im Shop ab — **wird durch schwere Rüstung niemals verlangsamt**).
  - `E`: Interagieren / Teleporter-Extraktion (halten).
  - `I`: Split-Screen Frachtraum (`24` Slots: 4 Sicherheits-Slots oben + 4×5 Fracht-Grid inkl. räumlicher **Relikt-Anomalien**) & Händler-Codex (`pauseFloorTimerInInventory = true`).
  - `O`: Laden öffnen/schließen (im Astro-Barter).
  - `F11`: Vollbildmodus umschalten.
- **Waffenspezifisches Kampfsystem (`data/weapons.json` & `data/animations.json`):** Jede Waffenklasse definiert eigene Werte für `comboSteps`, `windupMs`, `activeMs`, `recoveryMs`, `hitStopFrames`, `shakeIntensity`, `lungePx`, `reachPx`, `arcDeg`, `enCost`, `animSet` und `sfx`. **Striktes Verbot von Programmer Art:** Im Idle/Laufen trägt der Kapitän keine im Code gezeichneten Waffen-Striche; Kampf-Posen (`attack_light_right` 4–5 Frames @ 20 FPS, `attack_heavy_right` 6 Frames @ 16 FPS, `block_right` 2 Frames @ 10 FPS — links per `flipX`) und separate VFX-Overlays (`assets/prod/vfx/vfx_plasma_slash.png` `96×96` 4 Frames @ 22 FPS, `assets/prod/vfx/vfx_gravity_cleave.png` `96×96` 5 Frames @ 18 FPS, `assets/prod/vfx/vfx_energy_shield.png` `64×64` 4 Frames @ 14 FPS) erscheinen ausschließlich beim Angreifen bzw. Blocken als reine PNG-Sprites (keine `PIXI.Graphics`-Striche oder Code-Bögen, sobald PNGs vorhanden sind):
  - **Plasma-Klinge + Energieschild:** Schnelle 3-Hit-Kombo (kurzer Wind-up, enger schneller Slash-Arc, `3` Frames Hit-Stop, leichter Vorwärtsschritt) + Energieschild auf `RMB`/`K` (Perfekt-Parade: `5` Frames Hit-Stop, Projektil-Reflexion, Betäubung, `+EN`).
  - **Gravitations-Großklinge:** Langsames Ausholen über die Schulter, weiter `180°`-Smear-Schwung, starker Vorwärtsschritt, langer Follow-Through, `6` Frames Hit-Stop und kräftiger Screenshake.
- **Echtes Rüstungs-Sprite-System (`data/armors.json`, `64×64`-Zellen):** Eigenständige Sprite-Sets pro Rüstung (`spriteSetId` unter `assets/prod/armors/<spriteSetId>/`) statt bloßem Color-Swap — jede Stufe verändert die Silhouette physisch (bei weiterhin blickdichtem Visier und kompakten Chibi-Proportionen):
  - `salvage_mk1` (`captain_mk1`): Orange-anthrazitfarbener Bergungsanzug, Messinggürtel, kompakter Rucksack, runder glatter Helm.
  - `titan_mk2` (`captain_mk2_titan`): Breite genietete Stahlblau-Schulterplatten, Brustpanzer, verstärkter Helm-Kamm, schweres eckiges Schub-Pack (`+40 HP`).
  - `crystal_mk3` (`captain_mk3_crystal`): Dunkelviolettes Kristall-Geflecht mit leuchtenden Cyan-Schulterfinnen und kurzem Sci-Fi-Scout-Umhang (`+20 HP`, `+35 EN`, schneller Dash).
  - `elder_mk4` (`captain_mk4_elder`): Weiß-Keramik und Antik-Gold Exo-Anzug, hoher Kragen, schwebender Energie-Ring am Rückenpack (`+60 HP`, `+50 EN`, schneller Dash).
  - **Sauberer Produktions-Fallback:** Fehlt ein Rüstungs-PNG noch im jeweiligen Ordner, fällt der Renderer automatisch auf `captain_mk1` zurück (ohne Code-Platzhalter); sobald PNGs abgelegt werden, lädt das Spiel sie automatisch. Testbar über `[F9]` Rüstungs-Umschalter.
- **Game Feel & Kollisions-Härtung:** Waffenspezifischer Hit-Stop (`3–6` Frames), `100 %` White-Flash auf Treffer, exponentiell abklingender Screenshake (skalierbar bis auf **echte `0 %`** ohne Kamera-Nachfedern), Fußstaub beim Anlaufen/Dash/Angriff, magnetischer Loot-Bogen, Spieler-Hurtbox 15–20 % kleiner als Sprite. Pflicht-Bug-Absicherungen: `maxDeltaTime = 0,05 s`, `lastSafePosition` nur auf 4 sicheren Fuß-Ecken, swept `MoveAndSlide`-Knockback und Status-Reset bei Raumwechsel.


### Shop-Simulation & Ökonomie
- **Wirtschaftsregel:** Keine direkten Credit-Drops in Dungeons.
- **Vitrinen & Ausbau:** Start mit 4 breiten Top-Down-Verkaufstischen, ausbaubar auf bis zu 14–16 Tische + 4 diebstahlsichere **Sicherheits-Vitrinen** (~200 % Preis bei wohlhabenden Käufern, Chance auf `+1` Nachfrage), Schnellverkauf-Box, Deko-Module (9 Multiplikatoren) und optionale Kassendrohne (ohne Trinkgeld-/Quest-Boni im Autopilot).
- **Deterministische 5-Stufen-Preis-Engine (Festkomma-Arithmetik gegen Float-Ceil-Bugs, Details in `STARLIGHTER_SYSTEMS_BLUEPRINT.md`):**
  - `Cheap` (`<= ceil(B_eff * 0,90) - 1`): sofortiger Kauf, Marge verschenkt.
  - `Perfect` (`<= ceil(B_eff * M_perf)`, `M_perf = 1,10 + 0,25[HIGH] + 0,15[RICH]`): optimaler Gewinn ohne Nachfrageverlust.
  - `Expensive` (`+0,05`): kauft noch, senkt Item-Nachfrage auf `LOW` (`0,75×`-Basis).
  - `Overpriced` (`<= 2,00× B_eff`): kauft nicht (`2×` hintereinander → verlässt Laden).
  - `VeryOverpriced` (`> 2,00× B_eff`): bricht ab und schädigt Laden-Reputation.
- **Codex & Nachfrage:** Preisreaktionen werden nur bei `NEUTRAL && !RICH && !TIMEOUT` verlässlich im Codex gespeichert.
- **Marktereignisse:** Täglich rotierend (z. B. Gießerei-Hochkonjunktur +25 % auf Sektor-3-Relikte, Messe +10 %).
- **Aktives Shop-Gameplay:** Kassen-Warteschlange mit Geduldsbalken (Timeout → Kunde zahlt nur `floor(Stückpreis / 2)` für 1 Stück), unentschlossene Kunden (`?`), Nachbestücken, Diebstahl-Event (rotes Ausrufezeichen + Dash-Abfangen), Aufträge (3-Tage-Frist), Feld-Konverter (25–35 % Soforterlös mit Mehrfachauswahl) und reaktiver **Wishlist-Container-Sync** (Fracht + Quartier + Laden-Lager).


## 6. HUD, UX & Audio-Events


### HUD-Layout (Echtes 4-Ecken-Moonlighter-HUD, `container-type: size` + `cqw`)
- **Stil & Lesbarkeit:** Weiche, rahmenlos wirkende **Creme-Medaillons** (`#e0cdaa` mit sanftem unterem Schattenbogen `#9f9075`, **keine** dicken schwarzen Kastenrahmen oder dunklen Neon-Kreise) mit dunklen Pixel-Icons und scharfer Pixel-Typografie (`Silkscreen`) mit 2px-Schlagschatten. Mindestens **88–92 %** des Raums bleiben frei sichtbar.
- **Oben Mitte:** Im Kampf komplett frei; Raumname blendet nur beim Betreten für `1,5 s` als reiner Text **ohne Rahmen** ein und verschwindet dann (`display: none`).
- **Oben links (Vitalität & Credits):** Weicher Creme-Herz-Kreis direkt am flachen **korallenroten `HP`-Balken** (`~74×10 px` in `640×360`, `#f44f3a`, gelber Verzögerungs-Trail + optionaler Kojen-Overheal & Schild-Icons) mit hauchdünner cyanfarbener `EN`-Linie (`3 px`) direkt darunter; schwebend daneben/darunter nur `100/100` und kleines Gold-Credit-Icon mit Zahl (null Rahmen-Kästen!).
- **Oben rechts (Waffen- & Aktions-Kreise):** 2–3 weiche Creme-Kreise (`~29–30 px` in `640×360`) mit winzigen dunklen Keycaps unten links: kleines `[Q]`-Wechsel-Symbol + **Hauptwaffe (`[J]`)**, **Schild/Dash (`[K]`/`[SPC]`)** und **Stim (`[R]`)**, plus unauffällige Ton-/Vollbild-Icons in der Ecke.
- **Unten links (Minimal-Minimap):** Halbdurchsichtige dunkle Minimap (`~44×36 px`), hauchdünne `1 px` Mint-Teal-Raumlinien, winziger Kapitäns-Helm im aktuellen Raum und `[M]`.
- **Unten rechts (Fracht-Rucksack):** Einzelner warmer Creme-Kreis (`~30–32 px`) mit Fracht-Rucksack-Icon, `[I]`-Keycap und Zähler (`0/24`, pulsiert bei vollem Inventar) — entlastet oben rechts komplett!
- **Unten Mitte:** Frei im Kampf (Steuerungs-Hilfe nur optional über `F9`; schlanke rote Boss-HP-Leiste nur im Bosskampf).
- **Menüs, Codex & In-World-Prompts:** Warme Pergament-Karten (`#e8dec2` / `#d6c9a6`) + Mint-Teal-Akzente (`#3aa382`) + dunkle Schrift (`#2d2522`); Interaktions-Prompts (`[E]`) als kleine warme Creme-Sprechblase mit dunklem Keycap.
- **Duales Eingabe- & Menü-System:** Strikt getrennte `InputActionMap.Gameplay` und `InputActionMap.UI` (geänderte Kampftasten brechen nie Menüs); im Fracht-/Codex-/Shop-UI volle **Maus-Bedienung (Drag-and-Drop + Quick-Click)** parallel zu Tastatur-/Gamepad-Grid-Steuerung.


### Audio-Hook-Architektur (WebAudio)
Jede Aktion feuert ein benanntes Event (`sfx:slash`, `sfx:hit`, `sfx:hit_blocked`, `sfx:parry_perfect`, `sfx:dash`, `sfx:telegraph`, `sfx:relic_pickup`, `sfx:cash_register`, `sfx:customer_happy`, `sfx:customer_angry`, `sfx:thief_alert`, `sfx:door_unlock`, `sfx:warp`). Musik-Stems blenden weich zwischen Port Solaris, Astro-Barter, Sektor und Boss um.


## 7. Verzeichnisstruktur


```text
src/
  core/       # Loop (60Hz), Combat, Economy, AI, DungeonGen, SaveSystem, EventBus
  render/     # PixiApp, PixelWorldLayer (640x360), LightLayer, Camera, SpriteAnimator
  ui/         # HUD, InventoryCodexModal, PriceStepper, DialogBox, DebugPanel (F9)
  scenes/     # GoldenRoom, Dungeon, BossArena, AstroBarter, Quarters, Promenade, Spaceport
data/
  animations.json
  items.json
  weapons.json
  enemies.json
  rooms.json
  events.json
  story.json
  palettes/   # JSON Hex-Paletten pro Sektor & Figur (z. B. captain.json)
assets/
  staging/    # Rohbilder aus Google AI Studio (nie direkt laden)
  prod/       # Bereinigte, palette-gesnappte Produktions-Sprites
scripts/
  pixelize_sheet.py
```


## 8. Google AI Studio Prompt-Vorlagen & Asset-Pipeline


### Pipeline-Ablauf
1. Master-Referenzbild + feste Sektor-/Charakter-Palette (`data/palettes/*.json`) definieren.
2. Rohbild in Google AI Studio erzeugen und in `assets/staging/` speichern.
3. Mit `python scripts/pixelize_sheet.py` verarbeiten (Außenrand-Flood-Fill, `--resample box` für glatte Lineless-Kanten, binärer Alphakanal, Palette-Snapping, `--align-foot --anchor-mode sheet` für konstante Bodenlinie ohne Hüpfen, GIF-Vorschau).
   - Beispiel (Lineless Sprite): `python scripts/pixelize_sheet.py assets/staging/captain_walk_right.png assets/prod/captain_chibi_walk_right.png --mode sprite --resample box --cols 6 --cell-w 64 --cell-h 64 --palette data/palettes/captain.json --align-foot --anchor-mode sheet --fps 12`
4. Vorschau-GIF prüfen (Proportionen-Lock, konstante Kopfhöhe ohne Hüpfen, klare Extremposen, keine dunklen Outlines), erst dann nach `assets/prod/` übernehmen und in `data/animations.json` eintragen.


### Prompt: Raum-Hintergrund (3/4 Top-Down, `640x360`-Ziel)
```text
Create a 16:9 hand-pixeled cozy retro sci-fi RPG top-down room background for STARLIGHTER, inspired by the 3/4 oblique top-down readability of Moonlighter (60-degree overhead camera, showing top surfaces of floors and front faces of walls, strict orthogonal room bounds).
[Describe sector/room layout, door openings and materials.]
Use desaturated, lower-contrast floor tiles so characters and combat effects stand out clearly. Use soft tonal shading and crisp pixel clusters (no pure black #000000).
Do NOT include characters, enemies, movable doors, cages, loot, HUD, text, labels, UI, watermarks, airbrush gradients or isometric diamond perspective. Output only the clean room background.
```


### Prompt A: Kapitän Kampf-Laufzyklus (6 Frames, Lineless, vorwärts gelehnt, KEIN Hüpfen)
```text
Create a horizontal sprite sheet strip of 6 frames in a clean 6x1 grid showing a right-facing combat jog / determined dungeon run cycle of a cozy chibi sci-fi astronaut in strictly LINELESS 16-bit Hi-Bit pixel art matching Moonlighter.
CRITICAL STYLE RULE: ZERO black outlines, ZERO dark outlines, ZERO ink borders. Clean simple flat color blocks (2-3 shades per material, smooth minimalist shading like Will in Moonlighter).
CRITICAL POSTURE & DYNAMICS (NO happy bouncing!): The astronaut leans slightly forward in a tense, focused dungeon combat stance. Keep the head height almost completely level across all 6 frames (maximum 1px subtle shift, NO cheerful hopping). Compact chibi proportions: oversized round orange helmet (~45% height) with smooth opaque teal-blue visor, short sturdy legs taking fast, low-to-the-ground strides, compact orange jumpsuit, gold belt, dark grey boots/gloves, brown-charcoal backpack, arms bent tightly in ready posture (one hand near hilt/side, NOT swinging playfully high).
6-FRAME BREAKDOWN: Smooth fast alternating low strides (Frames 1-3 left boot driving forward, Frames 4-6 right boot driving forward) on a strict constant floor line.
Isolate each frame centered on pure flat white (#FFFFFF) with generous margin. No text, grid lines, floor shadows or blur.
```


### Prompt B: Sektor-1-Käfer Krabbeln (4 Frames, Lineless, flach und bedrohlich, kühler Kontrast)
```text
Create a horizontal sprite sheet strip of 4 frames in a clean 4x1 grid showing a right-facing low, menacing skittering walk cycle of a sci-fi alien scarab beetle in strictly LINELESS 16-bit Hi-Bit pixel art matching Moonlighter enemies.
COLOR CONTRAST: Cool dark slate-purple and steel-blue armored shell (to contrast cleanly against warm bronze floors) with glowing bright teal bioluminescent nodes and metallic grey mandibles.
CRITICAL STYLE RULE: ZERO black outlines, ZERO dark outlines. Clean smooth color clusters (2-3 shades per material, no noisy pixel speckling).
CRITICAL MOTION RULE (NO jumping or bouncing!): Keep the beetle's armored shell strictly flat, heavy, and at the EXACT same vertical height across all 4 frames. Only the 6 legs scurry rapidly along a flat floor line in alternating tripod gait (3 legs planted, 3 legs shifting forward) while the mandibles snap subtly.
Isolate each frame centered on pure flat white (#FFFFFF) with generous margin. No text, grid lines, floor shadows or blur.
```


### Prompt C: Sektor-1-Frachtkiste (2 Frames, Lineless, streng orthogonal 3/4 Top-Down)
```text
Create a horizontal sprite sheet strip of 2 frames in a clean 2x1 grid showing a destructible sci-fi salvage crate in strictly LINELESS 16-bit Hi-Bit pixel art matching Moonlighter.
CAMERA: Straight orthogonal 3/4 top-down view with a completely flat horizontal front edge and flat horizontal top edge. Strictly NOT isometric, NOT angled at 45 degrees.
STYLE: ZERO black or dark outlines. Simple, chunky readable color blocks (2-3 shades per material).
- Frame 1: Intact weathered slate-and-bronze metal chest with brass trim and small glowing teal center latch.
- Frame 2: Same crate smashed open into broken panels on the exact same footprint.
Isolated centered on pure flat white (#FFFFFF) with generous margin. No text, grid lines, floor shadows or blur.
```


### Prompt: Waffen-Overlay / Smear-Frame
```text
Create a horizontal sprite sheet strip of [N] frames in a clean [N]x1 grid showing only a glowing sci-fi [weapon slash / energy shield / dust puff] VFX in crisp Hi-Bit pixel art, including dynamic smear frames for fast motion.
No character body. Isolate on a pure flat white (#FFFFFF) background with generous padding. Crisp pixel clusters, no airbrush blur, no text or grid lines.
```


## 9. Umsetzungs-Roadmap (Streng sequenziell)
- **Stufe 0:** Reset-Setup (Vite + TS + PixiJS 8 + HTML-UI + Fullscreen + 3-Schichten-Renderer + `SpriteAnimator` über `data/animations.json` + `F9`-Debug-Panel).
- **Stufe 1 (Golden Room):** 1 komplett spielbarer Frachtdeck-Raum (Sektor 1) mit Kapitän (volles Frame-Set + Smear-Overlays + Schild/Parade + Dash), 1 Standard-Gegner (Telegraph + Hit-Stop + White-Flash + Tod), zerstörbaren Kisten, magnetischem Loot und 1080p/4K-Licht-Layer. Erst weiter, wenn dieser Raum auf Vollbild perfekt wirkt.
- **Stufe 2:** Prozeduraler Sektor 1 komplett (10-14 Räume x 3 Ebenen, Minimap, Heilquelle, Crew-Rettung Mina, Miniboss, Sektor-1-Hauptboss mit 20-35-Frame-Intro, 24-Slot-Frachtraum, Teleporter-Extraktion).
- **Stufe 3:** Astro-Barter Shop im neuen 3/4-Top-Down-Layout (4-12 breite Vitrinen, 4-Stufen-Preisreaktion, Split-Screen-Codex, Marktereignisse, Kasse, Dieb-Abfangen).
- **Stufe 4:** Port Solaris Promenade (Kael, Lyra, Vex, Nyx, Kapitäns-Tafel), Kapitänsquartier, Raumhafen (Docks I-IV + Top-Down-Schiff + 5. Tor) und Save/Load-System.
- **Stufe 5:** Datengetriebener Ausbau auf Sektoren 2-4, Omega-Anomalie, Dimensionsspirale, Cutscenes und finales Audio-/Wirtschafts-Balancing.
-
