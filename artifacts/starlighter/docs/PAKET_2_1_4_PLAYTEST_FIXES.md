# Paket 2.1.4 — Playtest-Fixes 2.1.3 (Plan für die Umsetzung mit Sonnet)

> **Anlass:** Vercel-Playtest von Paket 2.1.3 (Fotos vom 02.12.2026).
> **Zweck:** Dieses Dokument ist der **verbindliche Arbeitsplan**. Jedes Teilpaket (A–J) ist so geschnitten,
> dass **eine Sonnet-Session es allein umsetzen kann**: Befund → gemessene Ursache → genaue Umsetzung
> (Dateien/Funktionen) → Abnahmekriterien. Reihenfolge einhalten (A → J): Erst die billigen,
> sicheren Fixes, dann die Assets, zum Schluss die Sequenzen, die auf neuen Assets aufbauen.
>
> **Pflicht für jede Session:** zuerst `CLAUDE.md` → `AGENTS.md` → `HANDOFF.md` (Abschnitt 2.1.3 inkl.
> „Fehlversuche“ und „Gotchas“) → dieses Dokument (nur das eigene Teilpaket + „Querschnittsregeln“).
> `V1/` nie anfassen. **Nicht pushen**, nur lokal committen (ein Commit je Teilpaket), außer der Nutzer
> verlangt es ausdrücklich.

---

## Querschnittsregeln (gelten für alle Teilpakete)

1. **Kein Programmer Art.** Neue Sichtbarkeit = echtes PNG unter `assets/prod/` (Art-Gen über
   `scripts/gen_asset.py`, Modell `gemini-3-pro-image-preview`, Stilanker aus `assets/refs/`,
   Rohbilder nach `assets/staging/p214/`). Code zeichnet höchstens 1-px-Partikel/LEDs/Fades.
2. **„Zweite Version, nicht aufgeklebtes Teil“:** Alles, was zur Architektur gehört (Türen, Wände an
   Spezialräumen, Luke), wird als **ganzer Ausschnitt der echten Wand/des echten Decks** neu
   erzeugt (Bild-Edit des Crops) und als **Frame-Sheet** abgespielt — genau wie der Roboter
   (Frames tauschen statt Teile zu verschieben). Keine Sub-Rect-Slides mehr für Architektur.
3. **Palette & Pipeline:** Props/Decks über `scripts/p213_common.py` (`finalize()`) auf
   `data/palettes/sector1_corvette.json` snappen; danach `python3 scripts/check_prop_integration.py`
   → muss `ALLES OK` melden. Neue Umgebungs-Sprites: `sp.tint = envTint`.
4. **Moonlighter-Referenzen** nur zur Analyse, nie kopieren. Download in Cloud-Sessions per REST
   (siehe `PAKET_2_1_3_RAUM_INTEGRATION.md`, „Hinweis Referenz-Download“), Ziel `/tmp/moonlighter-art-full`.
5. **Prüfung je Teilpaket:** `pnpm --filter @workspace/starlighter run build` (0 Fehler) +
   Playwright-Screenshots der betroffenen Räume über das F9-Panel (`#debug-warp-*`), Dev-Server
   `npx vite --port 5199` in `artifacts/starlighter`. Screenshots mit `deviceScaleFactor: 1` selbst ansehen.
6. **Abschluss je Teilpaket:** Häkchen in `TASKS.md` (2.1.4-Unterpunkt), 3–6 Zeilen Was/Wie/Warum in
   `HANDOFF.md` (Abschnitt „Neu in Paket 2.1.4“).

---

## A · Ebenenwechsel: Bild überlappt im Startraum der neuen Ebene  *(klein, zuerst)*

**Befund (Foto 3):** Nach dem Abstieg sieht man im Startraum ein dunkles Rechteck mit blauer Treppe mitten im Boden.

**Ursache (im Code nachgewiesen):** `GoldenRoomSim.descendToNextFloor()` (`src/core/GoldenRoomSim.ts` ~Z. 599)
ersetzt zuerst `this.state.floor` durch die neue Ebene und ruft dann `enterRoom(..., 'down')`.
`enterRoom()` ruft am Anfang `persistCurrentRoomState()` (~Z. 368/316) — das schreibt die **Props/Truhen/Trümmer
des Boss-Raums** in den Knoten mit `floor.currentRoomId`, der jetzt aber der **Startraum der neuen Ebene** ist.
Der Startraum erbt so die `floor_hatch`-Prop mit `openTicks = 128` → der Renderer zeichnet `boss_hatch_shaft.png`
bei `250,128` ohne Rahmen (das ist das Rechteck). Gleiches Problem beim Sektor-Neustart (Ebene > 3).

**Umsetzung:**
- `descendToNextFloor()`: **vor** dem Ersetzen der Ebene `this.persistCurrentRoomState()` aufrufen, danach
  `enterRoom(id, 'down', false, undefined, { skipPersist: true })` (neuer optionaler Parameter) — oder eine
  private Variante `enterRoomFresh()`. `isInitial` **nicht** missbrauchen (es unterdrückt Übergang/Schleusen).
- Beide Zweige (Ebene 2/3 und Sektor-Neustart) korrigieren.

**Abnahme:** Headless-Test (Node-Skript wie in 2.1.2): Boss-Raum clearen → Luke → `descendToNextFloor()` →
`state.props.length === 0`, Startraum-Trümmer = Standard (`barrel`, `scrap`), genau 1 Starter-Truhe.
Screenshot Startraum Ebene 2 ohne Rechteck.

---

## B · Bio-Sporen-Ampulle (Icon „abgeschnitten, oben links“) & Mengen-Zahlen im Menü

**Befund:** Ampulle wirkt abgeschnitten und klebt oben links im Slot; Mengen-Zahlen sehen komisch aus.

**Ursache (gemessen):** `assets/prod/ui/icons/bio_spore_vial.png` (32×32): die Ampulle belegt nur ca.
`8×15 px` **oben links** (x 4–12, y 2–17), dazu ein **verirrter Einzelpixel bei ~(18,20)** — deshalb meldet die
Bbox fälschlich `4,2–27,30`, und `object-fit: contain` zentriert nichts. Die anderen Icons (`corvette_cell`,
`brass_gyro`) füllen ~27×28 px. Die Welt-Relikt-Version wurde in 2.1.3 aus genau diesem Icon abgeleitet.
Zahlen: `.slot-count` (`src/ui/styles.css` ~Z. 749) nutzt `font-size: 0.78cqw` — **kein ganzzahliges
Vielfaches eines Kunstpixels** (1 Kunstpixel = `5cqw/32`, vgl. Gadget-Fix 2.1.3) → unscharfe/ungleich breite
Ziffern, je nach OS-Zoom; kein Hintergrund, „1“ wird immer angezeigt.

**Umsetzung:**
1. Icon **neu** per Art-Gen (Stilanker: `ui/icons/corvette_cell.png` + `brass_gyro.png`): schlanke
   Glasampulle mit Messingkappe und Bio-Mint-Inhalt, **~14×28 px**, mittig in 32×32, gleiche Lichtrichtung wie
   die anderen Icons. **Kein 2×-Hochskalieren** des alten 8×15-Bilds (verletzt 1×1-Grid).
   Danach `relic_bio_spore_vial.png` (Welt, 4 Frames 28×28) aus dem neuen Icon neu ableiten
   (`extract`-Weg wie 2.1.3, Zentrum x = 14.0).
2. `check_prop_integration.py` um Icon-Prüfung erweitern: Bbox-Zentrum ±1 px von 16, keine Komponenten < 3 px,
   Füllhöhe ≥ 22 px.
3. Mengen-Badge: **Pixel-Ziffern als PNG-Sprite** (`assets/prod/ui/digits_5x7.png`, Ziffern 0–9 + `×`,
   Art-Gen oder per Hand aus dem HUD-Font abgeleitet) **oder** Font-Size exakt `N × (5cqw/32)` mit
   `font-family` des HUD-Pixelfonts, `line-height: 1`, kleiner Plum-Hintergrund (`#281e22`, 1 Kunstpixel Rand).
   Anzeige erst ab Menge ≥ 2. Gleiches Badge im Truhenmenü, Inventar und Gürtel.
4. Vor dem Fix im Dev-Server einen Screenshot bei 100 % und 125 % machen und dokumentieren, was genau an den
   Zahlen falsch aussieht (Nutzer hat kein Foto davon geschickt) — erst dann fixen.

**Abnahme:** Screenshot `[I]`-Inventar + Truhenmenü mit allen 3 Relikten (Menge 1 und 3): Ampulle mittig,
gleiche optische Größe wie die anderen, Zahlen scharf und gleich hoch in allen Slots.

---

## C · Truhe neu: verrostete Metall-Truhe (Karte) + gealterte Truhen-UI

**Befund:** Geöffnete Truhe sieht „verbuggt“ aus, wirkt wie Holzkiste statt verrosteter Truhe; passt im
Terminal-Raum nicht zum Stil. Die Truhen-UI (`ui_chest_panel.png`) gefällt, ist aber zu sauber (keine
Gebrauchsspuren/Rost) und moderner als die Karten-Truhe.

**Ursache (gemessen):** `v7_crate_sector1.png` (4 Frames 32×40): Braun-/Holzton-Körper mit Messingbändern;
offener Zustand = großer **fast schwarzer Block** (Deckel-Innenseite + Innenraum ohne Tiefe/Kante) → liest sich
wie ein Darstellungsfehler. Karte und UI teilen keine Designsprache (UI: olivgraues Titan, Messingecken,
Cyan-Schloss; Karte: Holzbraun).

**Umsetzung:**
1. **Designsprache von der UI ableiten:** Karten-Truhe = kleine 3/4-Version der UI-Truhe (olivgraues
   Titanblech, Messing-Eckwinkel, Cyan-Schlosslicht) **plus** Rost: Rostflecken an Kanten/Nieten, Kratzer,
   eine Delle, abgeplatzter Lack. Art-Gen mit `--ref assets/prod/ui/ui_chest_panel.png` +
   `assets/refs/crate_sector1_ortho_master.png`; wie in 2.1.3 bewährt **nur 2 Frames (zu/offen)** generieren,
   Farben explizit („olive-grey titanium, brass corners, rust patches, NO wood, NO padlock“).
2. **Offen-Zustand lesbar:** Deckel steht nach hinten auf (Deckel-Innenseite sichtbar heller als Innenraum),
   Innenraum mit 1-px-Innenkante, kleinem Cyan-Schimmer vom Schlosslicht und angedeutetem Inhalt/Fächern —
   **kein** einfarbiger Schwarzblock (max. 25 % Flächenanteil < Luma 30).
3. Zwischenframes (Stauchen, Überschwinger) wieder per Bildverarbeitung aus „zu“/„offen“ ableiten
   (`extract_p213_crate.py` → `extract_p214_crate.py`). Kontaktschatten, lineless Oberkante, `finalize()`.
4. **UI-Panel altern** (`ui_chest_panel.png`, 336×252): Bild-Edit **mit exakt gleicher Geometrie** (Slot-Raster,
   Knöpfe, Ränder pixelgleich — Diff außerhalb der Deko ≤ 0), nur Oberflächen: Rostflecken an Ecken/Nieten,
   Kratzer, Delle im Deckel, Lack abgeplatzt. Prüfen: Slot-Hitboxen in `styles.css` unverändert passend.
   Gleiches Verfahren optional für `ui_console_left/right.png` (nur wenn Zeit, sonst Notiz).

**Abnahme:** Screenshots Kampfraum (zu/offen), Lager-Raum (Truhe neben Generator) und Truhenmenü
nebeneinander: gleiche Materialien, Truhe wirkt alt/verrostet, offen ohne „Bug-Look“.

---

## D · Wrack-Lager: Kollision für Generator, Lampe & Co.

**Befund:** Motor/Generator, Lampe usw. im Terminal-Raum haben keine Kollision.

**Ursache:** Generator, Lampe, Planen, Kabel sind in `sector1_camp_bg.png` gebacken; `collidesWithObstacles()`
(`GoldenRoomSim.ts` ~Z. 2684) kennt nur die `wreck_terminal`-Prop-Rect (`192,212`, 62×54). Gleiches Muster
gilt für Kryo (nur `heal_spring`) und Boss-Luken-Rahmen.

**Umsetzung:**
1. Neue Datei `data/setpiece_blockers.json`: je Raumart (`camp`, `heal`, `boss`) eine Liste fester Fuß-Rects
   `{x,y,w,h,label}` (nur die **Fußfläche** in 3/4-Perspektive, nicht die ganze Sprite-Höhe).
   Werte aus der Objekt-Maske von `scripts/compose_setpiece_deck.py` messen (Komponenten-Bboxen, unteres
   Drittel = Fußfläche). Kabel/Planen bleiben begehbar, Generator + Lampe + Schrottstapel + Terminal fest.
2. `enterRoom()` lädt die Blocker in `state.room.blockers`; `collidesWithObstacles()` und das
   Gegner-Navigationsraster (BFS-Grid, gleiche Stelle wie Trümmer) berücksichtigen sie.
3. F9-Hitbox-Overlay (`drawHitboxes`) zeichnet die Blocker mit.
4. 4-Tür-BFS bzw. Spawn-Erreichbarkeit für `camp`/`heal`/`boss` erneut prüfen (Kapitän muss Terminal,
   Kammer, Luke und Truhe erreichen).

**Abnahme:** F9 → WRACK-LAGER mit Hitbox-Overlay: Kapitän läuft nicht mehr durch Generator/Lampe, kann
Terminal und Truhe weiterhin benutzen.

---

## E · Trümmer wirklich in den Raum integrieren (Moonlighter-Prinzip „Steine & Schleim“)

**Befund:** Trümmer sind besser, aber noch nicht Teil des Raums. In den Referenzen werden Steine, Schleim usw.
benutzt, um den Raum zu formen.

**Ursache:** Trümmer sind Einzelobjekte auf blankem Boden (Gruppen à 2–3 in Ecken). Es fehlt: Boden-Dekor
(Flecken/Pfützen/Risse), Größenstaffelung (groß → klein → Krümel), Anbindung an Wände und Grubenkanten.

**Umsetzung:**
1. **Referenz-Re-Analyse (kurz, gezielt):** Pre-Release `art-references` laden, 6–8 Dungeon-Clips/Bilder mit
   Steinen/Schleim/Gras ansehen. Ergebnis als Abschnitt „Prop-Komposition“ in
   `VISUAL_REFERENCE_ANALYSIS.md` (Häufigkeit, Größen in px, Abstand zu Wand/Grube, Clustergrößen,
   Anteil Boden-Dekor). Erwartete Regeln (zu bestätigen): Props stehen fast nie frei mitten im Raum,
   sondern an Wänden, Ecken, Grubenkanten; jedes große Objekt hat kleine Begleiter; Boden-Flecken
   (Schleim/Moos) liegen *unter* Objekten und laufen in die Wand-AO hinein.
2. **Sektor-1-Entsprechungen** (Art-Gen, Palette, `finalize()`):
   - „Schleim“ → **Kühlmittel-/Ölpfützen** und Rostlachen (4 Varianten, 16–40 px, flach, leichter Glanzpunkt),
   - „Steine“ → **Schrottbrocken** in 3 Größen (6–10 px Krümel, 12–16 px, vorhandene 18–34 px),
   - Boden-Dekor: Brandspuren, Kratzer, lose Bolzen, Kabelreste (6–8 Varianten).
3. **Boden-Dekor wird ins BG-Canvas gestempelt** (`ensureRoomBackgroundComposed()` nach `stampWallOcclusion`,
   vor den Schluchten), deterministisch aus Raum-Hash, begehbar, mit `envTint` automatisch passend.
4. **Platzierung neu** (`data/room_templates.json` → `debrisSpawns` + neue `decalSpawns`): Cluster an Wänden/
   Ecken/Grubenkanten (Großteil ≤ 24 px von Wand oder Grube), jedes große Teil mit 2–4 Krümeln + 1 Fleck darunter;
   Raummitte bleibt Kampffläche. Kleine Krümel = rein dekorativ (ins Canvas), große = feste/zerschlagbare Props
   wie bisher. Nach jeder Template-Änderung **4-Tür-BFS** (`SectorGenerator.ts`) über alle Templates laufen lassen.

**Abnahme:** Screenshots von 3 Kampfraum-Templates neben 2 Referenzbildern: Props wirken „gewachsen“
(an Wand/Grube, mit Flecken und Krümeln), Mitte frei, BFS grün, `check_prop_integration.py` OK.

---

## F · Türen als zweite Version der Wand (Frame-Animation, nicht nach oben)

**Befund:** Türen gehen nach oben auf und wirken wie ein extra Teil, nicht wie eine Variante der Wand.

**Ursache:** `door_leaf_{n,s,w,e}.png` ist ein eigenes Blatt, das per Sub-Rect-Textur in den Sturz fährt
(`PixelWorldLayer.ts` ~Z. 735–800, `doorLeafTex`). Wandumgebung bleibt unverändert → „Teil auf Wand“.

**Umsetzung:**
1. **Ausschnitte der echten Wand** aus `sector1_open_deck_bg.png` je Türposition schneiden
   (Koordinaten aus `cavityDoors`: N ≈ `x 250–390, y 0–80`, S ≈ `x 250–390, y 296–360`,
   W ≈ `x 0–64, y 124–236`, E ≈ `x 576–640, y 124–236`; genaue Kanten über Wand-Trim messen).
2. Pro Richtung per Art-Gen-**Bild-Edit** dieses Crops zwei Schlüsselzustände erzeugen:
   **zu** (die Öffnung ist von einem bündigen Schott verschlossen, das dieselben Platten, Kanten, Nieten und
   Rostfarben wie die Wand hat, Warnstreifen nur als schmale Kante) und **offen** (= heutiger Durchgang).
   Außerhalb der Türzone muss der Crop **pixelgleich** zur Wand bleiben (Diff-Maske, sonst verwerfen).
3. **Zwischenframes** (6 Frames gesamt) per Bildverarbeitung: zwei Schotthälften fahren **seitlich in die
   Wand** (N/S: links/rechts; W/E: oben/unten im 3/4-Seitenbild), geclippt an der Kavität — als feste Frames
   im Sheet `door_wall_{n,s,w,e}.png`, kein Laufzeit-Clipping.
4. `data/animations.json`: `door_wall_n` usw. mit `closed | opening (15 FPS, loop:false) | open | closing`.
   Renderer: statt Blatt-Slide den Frame aus `doorAnimMode/doorAnimTicks` wählen (wie `cargo_crate`),
   Sprite an Crop-Position, `zIndex` wie bisher (`cfg.z`), `tint = envTint`.
   `DOOR_OPEN_TICKS`/`DOOR_CLOSE_TICKS` an Frame-Zahl angleichen; Kollisionsfreigabe ab Frame ≥ 4 von 6.
5. **Wand-Plugs** (`wall_plug_*.png`, inaktive Türen) durch den „zu“-Frame ersetzen oder aus demselben Edit
   ableiten, damit verschlossene und nicht vorhandene Türen dieselbe Wandsprache haben.
6. Boss-Türen (`door_boss_*`, rot, gefallen dem Nutzer offen!) **nicht** ändern, nur deren geschlossenen
   Zustand ebenfalls über das neue Sheet abbilden.
7. Alte `door_leaf_*` / `door_arch_*` nicht mehr laden (Dateien liegen lassen).

**Abnahme:** GIF/Frame-Folge (Playwright, 10 Screenshots während Öffnen/Schließen) aller 4 Richtungen:
geschlossene Tür wirkt wie Wand, öffnet seitlich, keine Kante/Überstand gegenüber der Wand.

---

## G · Übergangs-Sequenzen: erst Tür/Luke schließen, dann Raumwechsel

**Befund/Wunsch:** Beim Durchgehen einer Raumtür oder beim Betreten der Boss-Luke soll zuerst sichtbar die
Tür/Luke hinter dem Kapitän schließen (wie die Luken-Öffnung), dann der Raumwechsel; im neuen Raum schnappen
die Türen (bei Kampf) wieder zu.

**Abhängig von:** F (Tür-Frames) und H (Schacht/Plattform).

**Umsetzung (Sim, `GoldenRoomSim.ts`):**
1. Neuer Zustand `floor.exitSequence: { kind: 'door'|'hatch', dir, targetRoomId, ticks, totalTicks } | null`.
   `checkDoorTransition()` startet die Sequenz statt sofort `enterRoom()`.
2. **Tür:** Eingabe gesperrt, Kapitän läuft automatisch ~14 px in die Türöffnung (Lauf-Animation), wird von der
   Wand verdeckt (zIndex), dann `closing`-Frames (≈ 10 Ticks) + `sfx:door_lock` + kleiner Shake → Fade
   (bestehender `transitionTicks`) → `enterRoom()`.
   **Ankunft:** Kapitän startet im Durchgang, Tür steht offen, er läuft automatisch ~14 px herein;
   in Kampfräumen schnappen danach alle Türen zu (bestehender `closing`-Pfad, jetzt mit Frames).
   **Vom Nutzer bestätigt:** In bereits geräumten Räumen bleiben die Türen offen (kein Zuschnappen).
3. **Luke:** `[E]` → Kapitän läuft zur Plattformmitte, Plattform sinkt 3–4 Frames (Kapitän wird per
   Schachtmaske abgeschnitten), Lukenflügel fahren **rückwärts** zu (gleiche Sequenz wie Öffnen, ~1 s,
   LEDs grün → rot, Dampf, Einrasten) → Fade → `descendToNextFloor()` (mit Fix aus A).
4. Sequenzen deterministisch über Ticks, `[E]`/Bewegung während der Sequenz ignoriert, Gegner pausiert.

**Abnahme:** Frame-Folgen für Tür N/O und Luke; kein „Sprung“ des Kapitäns, keine Eingabe während der
Sequenz, Headless-Test: Raumwechsel erfolgt erst nach `exitSequence`-Ende.

---

## H · Boss-Schacht innen: begehbare Liftplattform statt dunklem Loch

**Befund:** Öffnung super, Innenleben „super schlecht“; Details waren nicht das Problem, es sah nur nicht so
aus, als könne der Charakter hineingehen.

**Umsetzung:**
1. `boss_hatch_shaft.png` (142×112 bei `250,128`) neu: **Liftplattform/Treppe**, deren oberste Stufe auf
   Bodenhöhe beginnt, warm beleuchtete Führungsschienen, Tiefe nach unten dunkler werdend — klar lesbar
   „hier geht es hinunter“. Art-Gen-Edit auf Basis des Crops `sector1_boss_bg.png` (gleiche Rahmenkanten),
   Palette, `envTint`.
2. Zusätzlich `boss_hatch_platform.png` (3–4 Frames sinkende Plattform) für Sequenz G.
3. Gehweg: Kollision des Lukenrahmens so anpassen, dass der Kapitän auf die Plattform treten kann
   (Blocker aus D, Plattform-Rect frei), `[E]` erscheint auf der Plattform.

**Abnahme:** Screenshot offene Luke + Kapitän darauf; wirkt wie ein Weg nach unten.

---

## I · Spezialraum-Wände: Kryo- und Boss-Raum bekommen eigene Wandvarianten

**Befund (Foto 1 & 2):** Kammer-Design/Animation gefällt sehr. Aber die Wände sind keine neuen Wände;
Rohre führen teils ins Nichts; an der Oberkante sieht man, wie die Rohrbilder über die Wand ragen/überlappen.

**Ursache:** `scripts/compose_setpiece_deck.py` setzt nur das Bodenobjekt auf das Basisdeck und **verlängert
schmale Rohre per Flansch-Kappe in die Wand** (oben 14+2 px). Diese Verlängerung wird über die bestehende
Wandoberkante/-trim gemalt → genau das sichtbare Überlappen. Die Wand selbst bleibt die Standardwand ohne
Anschlüsse.

**Umsetzung:**
1. Rohr-Verlängerung im Skript **abschalten**. Stattdessen pro Spezialraum eine **Wandvariante**
   (`sector1_{heal,boss}_wall.png`, nur das Wandband: oben `y 0–~80`, ggf. Seiten): Art-Gen-**Bild-Edit** des
   fertig gesplicten Decks: „Rohre laufen die Wandfläche hinauf in einen Wand-Verteiler / durch eine
   Wanddurchführung; Wand-Trim oben bleibt intakt und liegt **vor** den Rohren“.
   Übernommen wird nur das Wandband (Maske), Boden bleibt pixelgleich.
2. **Rohr-Enden-Regel:** Jedes Rohrende endet an (a) Wand-Durchführung, (b) Boden-Verteilerkasten oder
   (c) der Maschine. Prüfung im Skript: Endpunkte der Rohr-Komponenten (Skelett) klassifizieren, offene Enden
   → Fehler.
3. Keine Objektpixel oberhalb der Wand-Oberkante (Trimlinie) außer in definierten Durchführungs-Rects —
   als Check in `check_prop_integration.py`.
4. Renderer: `ensureRoomBackgroundComposed()` zeichnet nach dem Raumbild die Wandvariante (oder das Deck
   enthält sie direkt — bevorzugt direkt im Deck, dann keine Code-Änderung).
5. Boss-Raum (Foto 2): goldene Rohre links/rechts des Nordtors und der Verteilerkasten rechts gleich mitziehen.

**Abnahme:** Screenshots Kryo- und Boss-Raum, Oberkante 3× vergrößert: kein Rohr über dem Trim, alle Rohre
enden sichtbar sinnvoll.

---

## J · Geheimschlucht wieder erkennbar (Mittelweg)

**Befund:** In 2.1.3 zu subtil — Nutzer hat den Geheimraum gar nicht bemerkt (2.1.2 war zu laut).

**Ursache:** Hinweis nur aus 2 Staubpixeln (Alpha ≤ 0.3) und nur bei ≤ ~56 px Abstand (`PixelWorldLayer.ts` ~Z. 806).

**Umsetzung (alle drei, dezent kombiniert):**
1. **Sichtbares Raum-Detail** (immer sichtbar, Asset): an der Kante der Geheimgrube ins BG gestempelt —
   abgerissenes Geländer/Warnband, Kratzspuren und ein paar Schrottkrümel, die in die Grube führen
   (aus E-Assets ableitbar). Normale Gruben bekommen das nie.
2. **Licht aus der Tiefe** (Licht-Schicht `LightLayer.ts`): schwacher warmer bzw. bio-mint Schein aus dieser
   Grube, langsamer Puls (Periode ~4 s, Alpha 0.10–0.20), aus dem ganzen Raum sichtbar.
3. **Staub verstärkt:** Motes immer aktiv (2–3 gleichzeitig), nahe (≤ 80 px) doppelt so viele; leises
   Luftzug-Rauschen in Nähe (`AudioEngine.ts`, sehr leise). Kein Stern, kein Chime.

**Abnahme:** Screenshot eines Raums mit Geheimgrube aus Startposition: Grube ist auf den zweiten Blick
erkennbar „anders“ (Nutzer soll sie ohne Erklärung finden); daneben normale Grube zum Vergleich.

---

## Reihenfolge & Session-Schnitt (Empfehlung)

| Session | Teilpakete | Aufwand | Abhängigkeit |
|---|---|---|---|
| 1 | A, B, D | klein–mittel (Code + 1 Icon) | – |
| 2 | C | mittel (Art-Gen Truhe + UI-Edit) | – |
| 3 | E | mittel–groß (Re-Analyse + Assets + Templates/BFS) | – |
| 4 | F | groß (4 Tür-Sheets) | – |
| 5 | H, I | mittel–groß (Decks/Wand-Edits) | – |
| 6 | G, J | mittel (Sequenzen + Hinweis) | F, H, A |

Nach Session 6: Vercel-Playtest 2.1.4 durch den Nutzer → danach Paket 2.2.

## Rückfragen an den Nutzer (geklärt)
- Mengen-Zahlen: kein Foto vorhanden → **Nutzer-Entscheid: Sonnet reproduziert selbst** (Screenshots 100 %/125 %) und behebt, was falsch aussieht (B, Punkt 4).
- ~~Ankunft in geräumten Räumen~~ → **entschieden: Türen bleiben offen** (G).
