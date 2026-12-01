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
- **Der Kapitän (Spieler):** Anonym, vollständig versiegelter orange-anthrazitfarbener Bergungsanzug, Messingdetails, kleiner Rucksack/Jetpack, blickdichtes blau-türkises Visier (niemals Gesicht, Augen, Haut oder Haar).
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
- **Standard-Maße (streng einheitliche Texel-Dichte, Chibi-Proportionen):**
  - Kapitän & Humanoide NPCs: ca. **`44–48 px` hoch × `32 px` breit** (~13–15 % der Raumhöhe) in **`64x64`-Zelle** (großer runder blau-türkiser Helm ~40–45 % der Gesamthöhe, kompakter orange-anthrazitfarbener Anzug, markanter Rucksack, dicke Stiefel; Waffen-Overlays/Slashes **`96x96`**).
  - Item- & Relikt-Icons: `28x28` px (oder `32x32` px für große UI-Ansichten).
  - Standard-Gegner: **`40–56 px`** im selben kompakten Chibi-Maßstab (`64x64`-Zelle).
  - Minibosse: `80x80` bis `112x112` px.
  - Sektor-Hauptbosse: `144x144` bis `192x192` px.
  - Shop-Vitrinen: `40x40` px (breit, klar lesbare Top-Down-Fläche mit freiem vertikalem Raum darüber).
  - Sektor-1-Farbidentität: Warme, leicht abgedunkelte Schiefer-/Bronze-Metallplatten statt sterilem Einheitsgrau, dunkle perspektivische Schacht-Abgründe (ohne riesige Warnstreifen-Kästen), gedämpfte Bio-Ranken in den Ecken und 2–4 dezente bernsteinfarbene Energie-Pylone als Lichtanker.


### Visuelle DNA & Lesbarkeit
- **Stil:** Weiche, moderne 16-/32-Bit Hi-Bit-Pixel-Art mit klaren, ruhigen Farbclustern und kompakten Chibi-Proportionen (wie Moonlighter).
- **Perspektive:** Durchgängige 3/4-Top-Down-Draufsicht (~60 Grad) in allen Räumen (inkl. Astro-Barter, Quartier, Promenade, Raumhafen und Sektoren). Keine isometrische Rautenperspektive.
- **Kanten (Weiches Sel-Out / fast lineless):** Weiche, materialfarbene Kanten und tonale Abstufungen (zartes Sel-Out / fast lineless wie in Moonlighter) statt dicker dunkler Cartoon-Outlines, damit Figuren organisch im Raum stehen und nicht wie Aufkleber wirken. Kein reines `#000000`, kein Airbrush, keine Rauschpixel.
- **Bodenschatten:** Jede Figur, jeder Gegner, jedes schwebende Objekt und jede Kiste hat einen weichen, halbtransparenten ovalen Schatten exakt auf der Boden-Hitbox (`anchor: [0.5, 1.0]`).
- **Dynamik getrennt von Statik:** Türen, Gitter, Käfige, Beute, NPCs und HUD dürfen niemals in statische Raum-Hintergründe eingebrannt werden.
- **Moderne 1080p/4K-Schicht:** Über der scharfen `640x360`-Pixel-Welt liegen dezente native WebGL-Licht-Sprites (sanftes Pylon-/Tür-Flackern ohne weißes Überstrahlen, kein heller Lichtkreis über dem Kapitän — maximal `alpha <= 0.12` hinter der Figur), weiche Vignette (15–20 %), langsam schwebende Staub-/Sporen-Partikel und ein kompaktes Retro-Sci-Fi-Pixel-HUD (`container-type: size`, `cqw`-skaliert).


### Paletten-Generierungsregeln (für KI-Agenten)
Wenn eine neue Palette unter `data/palettes/<name>.json` erstellt wird (für Sektoren, Gegner, NPCs oder Props), gelten verbindlich diese Regeln:
1. **Gemeinsamer Outline- & Schatten-Anker:** Jede Palette enthält zwingend `#141828` (tiefstes Marineblau-Anthrazit) als dunkelste Konturfarbe. Reines `#000000` ist verboten.
2. **Größenlimit:** 12 bis 20 Farben pro Figur/Gegner, 20 bis 32 Farben pro Sektor-Tileset.
3. **Farbrampen mit Hue-Shifting:** Jedes Material besteht aus 3 bis 4 Stufen. Schatten verschieben den Farbton leicht Richtung Blau/Violett, Highlights leicht Richtung Warmgelb oder Hellcyan (kein bloßes Mischen mit Schwarz/Weiß).
4. **Kontrast-Budget (Figur vs. Umgebung):**
   - **Böden & Wände:** Sättigung maximal 20-40 %, Helligkeit 15-55 % (Ausnahme: klar begrenzte kleine Licht-Akzente wie Reaktor-Kerne oder Sporen).
   - **Figuren, Gegner, Loot & VFX:** Sättigung 55-90 %, Highlights bis 85-95 % Helligkeit für sofortige Lesbarkeit im Kampf.
5. **Schnellprüfung:** Beim Erstellen einer neuen Palette erzeugt der Agent eine kompakte HTML- oder PNG-Farbvorschau (Swatch-Streifen direkt neben `captain.json`), damit Kontrast und Zusammengehörigkeit vor der Sprite-Generierung prüfbar sind.


## 4. Animations-Budget & Manifest (`data/animations.json`)


Engine-Simulation und Bewegung laufen auf **60 FPS**. Sprite-Animationen laufen auf **10-15 FPS** (schnelle Hiebe/Smears kurzzeitig **20-24 FPS**). Pixel-Sprites werden in der Engine niemals rotiert oder krumm skaliert.


| Entität | Blickrichtungen | Frame-Budget pro State | Technische Umsetzung |
| :--- | :--- | :--- | :--- |
| **Kapitän** | 3 gezeichnet (Oben, Unten, Rechts) + Links gespiegelt | Idle `4-6`, Walk `6-8`, Dash `6`, Angriff `6-10` | Waffen, Plasma-Slashes (Smear-Frames), Schild und Staubwolken als separate Overlay-Sprites. |
| **Standard-Gegner** | 1 gezeichnet (Rechts) + Links gespiegelt | Move/Idle `4-6`, Telegraph `2-4`, Attacke+Smear `3-6`, Tod `4-8` | Telegraph immer mit kurzem weißem/rotem Aufblitzen + Sound-Cue. |
| **Minibosse** | 2 Richtungen (gespiegelt) | Idle/Move `6-10`, Spezialangriffe `8-15` | Bewegliche Details (Umhänge, schwebende Zellen, schwere Waffen) Bild für Bild animieren. |
| **Hauptbosse** | Frontale 3/4-Ansicht | Intro `20-35`, Idle `8-12`, Angriffe/Phasen `10-25` | Kombiniert mit 1080p-Licht-Shadern, Kamera-Zoom und Screenshake. |
| **NPCs & Kunden** | 1-2 Richtungen | Idle `4-6`, Walk `6` (Kunden) | Gemeinsamer Fußpunkt, klare Silhouetten. |


### Verbindliche Qualitäts- & Abnahme-Regeln für Sprite-Sheets
- **Proportionen-Lock (Kapitän):** Der Kapitän behält in **allen** Animations-Sheets exakt die kurzen, klobigen Chibi-Beine und den großen runden Helm (~40–45 % der Gesamthöhe) der Master-Referenz. Gestreckte oder dünne Beine in Laufzyklen sind unzulässig.
- **Bewegungs-Qualität (Abnahme-Regel):** Jedes Walk-/Move-Sheet muss klar unterscheidbare Extremposen zeigen (deutlich abwechselnde Beine/Arme plus `1–2 px` vertikales Körper-Wippen). Sheets mit nahezu identischen oder eingefrorenen Folgeframes werden abgelehnt.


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


### Tag-/Schicht-Rhythmus
1. **Vorbereitung (Port Solaris / Astro-Barter):** Marktereignisse prüfen, bei Kael/Lyra/Vex aufrüsten, Vitrinen bestücken oder direkt auf Expedition starten.
2. **Expedition (Sektoren 1-4 & Rifts):** Über Raumhafen-Docks I-IV in prozedurale Ebenen (3 Ebenen x 10-14 Räume + Boss-Kammer). Sonderraum-Typen: Start-Deck, Kampf, Heilquelle, gefangene Crew (Käfig-Zustand), Geheimabgrund, instabiler Rift, Miniboss, Bossraum. Raumwechsel über 0,35 s weichen Kamera-Scroll (`640x360`-Sprung).
3. **Risiko vs. Extraktion:** Notfall-Teleporter (`E` gedrückt halten mit Ladekreis) gegen Gebühr. Bei Tod geht die ungesicherte Fracht verloren; nur die oberste Sicherheitsreihe (4 Slots) bleibt erhalten.
4. **Verkaufsschicht (Astro-Barter):** Relikte verkaufen, Preise austesten, Diebe abfangen, Aufträge erfüllen, Station und Laden ausbauen.


### Kampfsystem & Steuerung (Tastatur/Maus + Gamepad)
- **Ressourcen:** `HP`, `EN` (Energie für Schild/Spezialfähigkeiten), `STIM` (Heil-Ladungen, z. B. `2/2`).
- **Steuerung:**
  - `WASD` / Left Stick: 8-Wege-Bewegung.
  - `LMB / J`: 3-Hit-Kombo (`140 ms` Input-Buffer, 3. Treffer mit Finisher-Knockback).
  - `RMB / K`: **Energieschild & Perfekt-Parade** (verbraucht `EN`; perfektes Blocken kurz vor Treffer reflektiert Projektile, betäubt Gegner und stellt `EN` wieder her).
  - `Q`: Sofortwechsel Primär-/Sekundärwaffe (Plasma-Klinge, Energie-Speer, Gravitations-Hammer, Impuls-Blaster).
  - `SPACE`: **Thruster-Dash** (`0,18-0,20 s` i-Frames), überquert Abgründe, fängt im Shop Diebe ab.
  - `E`: Interagieren / Teleporter-Extraktion (halten).
  - `I`: Split-Screen Frachtraum (`24` Slots: 4x5 + 4 Sicherheits-Slots) & Händler-Codex.
  - `O`: Laden öffnen/schließen (im Astro-Barter).
  - `F11`: Vollbildmodus umschalten.
- **Game Feel:** `3` Frames (`~50 ms`) Hit-Stop, `100 %` White-Flash auf Treffer, exponentiell abklingender Screenshake, magnetischer Loot-Bogen, Spieler-Hurtbox 15-20 % kleiner als Sprite.


### Shop-Simulation & Ökonomie
- **Wirtschaftsregel:** Keine direkten Credit-Drops in Dungeons.
- **Vitrinen:** Start mit 4 breiten Top-Down-Vitrinen, ausbaubar auf 8-12 (inkl. Sicherheits-Glaskästen für Boss-Relikte und automatische Kassendrohne).
- **4-Stufen-Preisreaktion** basierend auf `Preis / (Basiswert * Nachfrage * Marktereignis)`:
  - `< 0.75x`: Ekstase (sofortiger Kauf, Marge verschenkt).
  - `0.75x - 1.05x`: Zufrieden (optimaler Preis, sofortiger Kauf).
  - `1.06x - 1.25x`: Zögerlich (kauft nur bei hoher Nachfrage/Event).
  - `> 1.25x`: Verärgert (bricht ab).
- **Codex & Nachfrage:** Jede Preisreaktion wird automatisch im Codex gespeichert. Hoher Verkauf senkt Nachfrage (roter Pfeil), Knappheit steigert sie (grüner Pfeil).
- **Marktereignisse:** Täglich rotierend (z. B. Gießerei-Hochkonjunktur +25 % auf Sektor-3-Relikte, Messe +10 %).
- **Aktives Shop-Gameplay:** Kassen-Warteschlange mit Geduldsbalken, Nachbestücken, Diebstahl-Event (rotes Ausrufezeichen + Dash-Abfangen), Wishlist-Pins auf benötigten Crafting-Drops im Dungeon.


## 6. HUD, UX & Audio-Events


### HUD-Layout (Kompaktes Retro-Sci-Fi-Pixel-HUD, `container-type: size` + `cqw`-Skalierung)
- **Stil & Platzbudget:** Harte 90-Grad-/abgestufte Pixel-Rahmen (`#141828`-Kontur, dezente Messing-/Schiefer-Akzente, keine Glas-Karten/`backdrop-filter`, keine runden Web-Karten). Mindestens **85–90 %** des Raums bleiben frei sichtbar; alle Größen skalieren in `cqw` relativ zum 16:9-Container (`640x360` bis 4K).
- **Oben links:** Kompakte `HP`- und `EN`-Balken mit kleinem Icon & Zahlenwert + `STIM`-Anzeige direkt darunter (ohne großen Kasten).
- **Oben Mitte:** Sehr schmaler, einzeiliger Orts-/Sektor-Titel.
- **Oben rechts:** Kompaktes Waffen-Icon, Fracht-Zähler (`0/24`) sowie kleine Sound- & Vollbild-Icons.
- **Unten:** Maximal eine sehr schmale, einzeilige Steuerungs-Hilfe (im F9-Debug-Menü ausblendbar); Boss-HP-Leiste im Bosskampf. Keine Status-Box unten rechts.
- **Kontext-Prompts:** Maximal ein dynamischer `[E]`-Prompt gleichzeitig. Statische Raum-Labels entfallen, wo diegetische Architektur (Schilder, Symbole) reicht.


### Audio-Hook-Architektur (WebAudio)
Jede Aktion feuert ein benanntes Event (`sfx:slash`, `sfx:hit`, `sfx:parry_perfect`, `sfx:dash`, `sfx:telegraph`, `sfx:relic_pickup`, `sfx:cash_register`, `sfx:customer_happy`, `sfx:customer_angry`, `sfx:thief_alert`, `sfx:door_unlock`, `sfx:warp`). Musik-Stems blenden weich zwischen Port Solaris, Astro-Barter, Sektor und Boss um.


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
3. Mit `python scripts/pixelize_sheet.py` verarbeiten (Außenrand-Flood-Fill, Downscale auf Ziel-Pixelzelle, Palette-Snapping, Fußpunkt-Ausrichtung, GIF-Vorschau).
   - Beispiel: `python scripts/pixelize_sheet.py assets/staging/captain_walk_right.png assets/prod/captain_walk_right.png --cols 6 --cell-w 48 --cell-h 48 --palette data/palettes/captain.json --align-foot --fps 12`
4. Vorschau-GIF prüfen (bei Bedarf kurzes Cleanup in Aseprite/LibreSprite), erst dann nach `assets/prod/` übernehmen und in `data/animations.json` eintragen.


### Prompt: Raum-Hintergrund (3/4 Top-Down, `640x360`-Ziel)
```text
Create a 16:9 hand-pixeled cozy retro sci-fi RPG top-down room background for STARLIGHTER, inspired by the 3/4 oblique top-down readability of Moonlighter (60-degree overhead camera, showing top surfaces of floors and front faces of walls, strict orthogonal room bounds).
[Describe sector/room layout, door openings and materials.]
Use desaturated, lower-contrast floor tiles so characters and combat effects stand out clearly. Use clean dark colored outlines (#141828 navy/charcoal/purple, no pure black) and crisp pixel clusters.
Do NOT include characters, enemies, movable doors, cages, loot, HUD, text, labels, UI, watermarks, airbrush gradients or isometric diamond perspective. Output only the clean room background.
```


### Prompt: Animations-Strip (Charakter / Gegner)
```text
Create a horizontal sprite sheet strip of [N] frames in a clean [N]x1 grid showing [exact animation, e.g., 6-frame right-facing walk cycle with clearly alternating front/back legs and subtle vertical bounce] in soft modern 16-bit Hi-Bit pixel art matching the visual integration of Moonlighter.
CRITICAL STYLE RULE: Use soft colored shading and subtle tonal edges (near-lineless / delicate colored Sel-Out, like Moonlighter). Do NOT draw thick black or dark-navy cartoon outlines around the character.
Keep clean, simple, smooth color clusters with zero noisy pixel speckling.
Match reference 1 for exact compact chibi proportions (large round teal-blue visor, short legs, orange-and-charcoal salvage suit, brass belt, small backpack, anonymous fully sealed astronaut with no face/skin/hair).
Isolate each frame centered on a pure flat white (#FFFFFF) background with generous padding. No text, grid lines, floor shadows or airbrush blur.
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
