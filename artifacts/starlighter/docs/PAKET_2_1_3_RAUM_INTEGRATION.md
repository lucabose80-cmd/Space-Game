# Paket 2.1.3 — Raum-Integration statt „Sticker“ (Playtest-Analyse 2.1.2)

> **STATUS: UMGESETZT (`743a99f`).** Umsetzungsdetails und Abweichungen: `HANDOFF.md` → „Neu in Paket 2.1.3“. Wichtigste Abweichung: Spezialdecks = *Objekt per Differenz-Maske auf das Basisdeck* (`compose_setpiece_deck.py`); Türen/Luke nutzen Sub-Rect-Texturen statt Masken; Schacht, Trümmer, Truhe wurden neu per Art-Gen erzeugt.

> Analyse: Hauptmodell, 2026-12-02. Umsetzung: Sonnet. Alle Befunde unten wurden an den echten
> `assets/prod/`-PNGs und am Render-Code gemessen (nicht geschätzt). Reihenfolge = Priorität.
> Vor Start lesen: `AGENTS.md` (Render-Schichten, Programmer-Art-Verbot, Lineless-Stil), diese Datei.

## 0. Kernproblem in einem Satz

Der Golden Room wirkte rund, weil **alles aus einem einzigen Bild kam**. Seit 2.1.2 werden Türen,
Luke, Kryo-Overlays, Truhen, Trümmer und Spezialdecks **einzeln generiert und drübergelegt**, ohne
gemeinsame Tönung, Palette, Kontaktschatten und Wandanschluss. Jedes Teil hat dadurch eine eigene
„Art-Differenz“. Das Paket führt **vier Querschnitts-Regeln** ein (A–D) und wendet sie auf jeden
Einzelpunkt (1–9) an.

---

## A. Gemeinsame Raum-Tönung (größte Einzelursache, reiner Code-Fix)

**Befund:** `src/render/PixelWorldLayer.ts:26` `V7_ROOM_FLOOR_TINT = 0xa6b0be` wird **nur** auf
`bgSprite` gesetzt (`:264`, `:612-617`). Alles andere wird ungetönt gezeichnet: Tür-Schotts (`:688`),
Boss-Türen (`:701`), `heal_chamber_canopy/spent` (`:767/:777`), `boss_hatch_open` (`:835`), Debris
(`:860`), Truhen (`:881`), Relikte, `pit_sparkle`. Der Raum wird also auf ~65–75 % Helligkeit mit
Kaltverschiebung (R×0,65 G×0,69 B×0,75) abgedunkelt, die Props **nicht**. Selbst pixelgenau
ausgerichtete Overlays (Luke offen, Kryo erschöpft) zeichnen sich dadurch als hellere Kante ab.

**Lösung:**
1. Konstante umbenennen zu `ENV_GRADE_TINT` und **auf jedes Umgebungs-Sprite** anwenden: Türen,
   Boss-Türen, Kryo-Overlays, Luke, Debris, Truhen, Seil, Relikte am Boden, Sparkle/Partikel.
   Raum-Thema beachten (`sector2_teaser` → `0x9aa2cc`, `subdeck` → `0xa4aab8`): dafür eine Funktion
   `envTintFor(node)` bauen und sowohl für `bgSprite` als auch für Props nutzen.
2. **Nicht** getönt bleiben: Kapitän, Gegner, Kampf-VFX, Schadenszahlen (Lesbarkeit, `>= 30 %`
   Helligkeitsabstand laut AGENTS.md Regel 6).
3. Bestehende Sonderfälle multiplizieren statt überschreiben: Truhe „gesperrt“ (`0xb4bcc8`) wird zu
   `multiplyTint(ENV, 0xb4bcc8)`; Hilfsfunktion in `PixelWorldLayer.ts` ergänzen.

**Abnahme:** Screenshot Boss-Raum nach Clear und Kryo-Raum nach Nutzung: Kein Helligkeitssprung an
der Overlay-Kante (Prüfskript: mittlere Luma 2 px innen vs. 2 px außen an der Overlay-Bbox,
Differenz `<= 4`).

---

## B. Wand-Boden-Übergang (Ambient Occlusion), betrifft jeden Raum

**Befund:** In `sector1_open_deck_bg.png` läuft der Boden in voller Helligkeit bis an eine harte
1–2 px dunkle Linie zur Wand. Es gibt keinen Schattenwurf der Wand auf den Boden. Dadurch wirkt die
Bodenfläche wie ein eingesetztes Rechteck („Sticker“). In den Moonlighter-Referenzen
(`9347507c…gif`, `203669f2…gif` im Pre-Release) dunkelt der Boden zu allen Wänden hin in **gestuften**
Bändern ab, oben am stärksten.

**Lösung (Code, im Raum-Compositor, kein neues Asset):**
In `ensureRoomBackgroundComposed()` (`PixelWorldLayer.ts:568`) **nach** Deck + Wall-Plugs und
**vor** `drawRoomChasmsOnCanvas()` eine Funktion `stampWallOcclusion(ctx)` aufrufen:
- Bodeninnenkante: `x = 64..576`, `y = 76..304` (dieselben Grenzen wie die Deck-Splices).
- Farbe `#281e22` (Kanon-Innenschatten), **gestufte** Rechtecke, kein Gradient, kein Blur:
  - Oben (Wand wirft Schatten nach unten): 3 Bänder à 4 px, Alpha `0.38 / 0.24 / 0.11`.
  - Links/Rechts: 3 Bänder à 3 px, Alpha `0.30 / 0.18 / 0.08`.
  - Unten (Wandlippe zeigt zum Betrachter): 1 Band 3 px, Alpha `0.20`.
  - Ecken: Bänder überlappen sich bewusst (dunklere Ecke = gewollt).
- An Türöffnungen (Nord `x 290..350`, Süd `x 290..350`, West/Ost `y 142..226`) das jeweilige Band
  **weglassen**, damit der Durchgang hell bleibt.
- Für `secret_subdeck` eigene Grenzen aus dessen Bild ableiten (begehbar `244×156`); sonst
  überspringen.

**Abnahme:** Screenshot-Vergleich alt/neu für Standardraum, Kryo, Boss, Camp; der Boden „sitzt“ in
der Wand. `tsc && vite build` grün.

---

## C. Spezialdecks neu zusammensetzen (Kryo, Boss, Camp): Objekt-Splice statt Rechteck-Splice

**Befund (Differenzmaske gegen `sector1_open_deck_bg.png`):**
| Deck | geänderter Bereich | Farben im Bild (Basis: 6 560) |
|---|---|---|
| `sector1_heal_bg.png` | ganzes Rechteck `64,76 → 576,304` | 19 070 |
| `sector1_boss_bg.png` | ganzes Rechteck | 11 852 |
| `sector1_camp_bg.png` | ganzes Rechteck | 14 088 |

Es wurde also nicht nur das Objekt, sondern **der komplette Boden neu generiert** und als Rechteck in
die Wände geklebt. Folgen:
- Anderer Boden (andere Fliesen, weicher, 2–3× mehr Farben → Mixel-/Weichzeichner-Look, besonders im
  Camp sichtbar).
- **Harte Schnittkante am Rechteckrand:** Im Camp sind Plane und Blech an `y = 304` abgeschnitten
  (das ist die „Kante unten, wo man den alten Raum sieht“), im Kryo-Raum Lüftungsgitter und
  Rohrbündel unten.
- **Rohre enden im Nichts:** Im Boss-Raum enden die horizontalen Rohre mitten im Boden (`x ≈ 540`,
  `x ≈ 100`), die vertikalen stoppen an der Wandkante. Im Kryo-Raum enden die gelben/grauen Rohre an
  der linken Fußleiste. An den Wänden selbst gibt es keine Rohre, das Set-Piece hat also keine
  Verbindung zur Architektur.

**Lösung (Asset-Pipeline + neues Skript `scripts/compose_setpiece_deck.py`):**
1. **Basis bleibt immer `sector1_open_deck_bg.png`.** Aus dem bisherigen Spezialdeck wird nur noch
   das **Objekt** übernommen: Objektmaske = Differenzmaske (`> 18` Luma-Diff), morphologisch
   geschlossen, Inseln `< 40 px` verworfen. Dazu kommt ein flacher, gestufter Kontaktschatten
   (`#281e22`, Alpha `0.35`, 2–3 px um die Objekt-Unterkante, nur unten/rechts).
   Freie Bodenfläche = **Original-Basispixel**.
2. **Palette angleichen:** Objektpixel auf `data/palettes/sector1_corvette.json` + maximal 12
   Set-Piece-Akzentfarben (Kryo-Cyan, Warn-Gelb, Status-Rot, CRT-Bernstein) mappen
   (nächster Nachbar in Lab), danach **Despeckle**: Pixel, deren Farbe keinem der 4 Nachbarn
   entspricht und deren Nachbarn sich einig sind (`>= 3` gleich), bekommen die Nachbarfarbe.
   Zielwert: Gesamtbild `<= 7 500` Farben (Basis 6 560).
3. **Nichts schneidet den Rand:** Objektpixel in einem 6-px-Streifen innerhalb der Bodenkante sind
   verboten, **außer** es sind Rohre/Kabel, die in die Wand weiterlaufen (Punkt 4). Camp: Plane und
   Blech unten nach oben versetzen oder entfernen. Kryo: Lüftungsgitter unten entfernen oder
   vollständig in den Boden setzen.
4. **Rohre an die Wand anschließen:** Jedes Rohr, das die Bodenkante erreicht, läuft auf der
   Wandfläche weiter: oben vertikal hoch bis unter die Deckenkante (`y ≈ 40`) und endet dort in einem
   Flansch; an Seitenwänden kurz in die Wand mit Flansch. Rohre, die mitten im Boden enden
   (Boss: links/rechts), entweder bis zur Wand verlängern oder mit einer Bodendurchführung
   (dunkler Ring + Flansch) abschließen.
   Umsetzung: Wand-Rohrstücke mit `gen_asset.py` und `--ref` = Wand-Crop aus dem Basisdeck
   generieren, auf `1×1` extrahieren, auf die Palette mappen und in die Wand-Bänder setzen. **Kein
   Code-Zeichnen** (Programmer-Art-Verbot).
5. Ergebnis wieder als `sector1_{heal,boss,camp}_bg.png` ablegen (alte Version vorher nach
   `assets/staging/backup_2_1_2/`). Overlays (`heal_chamber_*`, `boss_hatch_open`) gegen die neue
   Datei neu ausrichten.

**Abnahme:** Differenzmaske neu → nur Objektbereich + Kontaktschatten + Wandrohre weiß, freier Boden
schwarz. Kein Objektpixel im 6-px-Randstreifen außer Rohranschlüssen. Farbzahl `<= 7 500`.

---

## D. Prop-Sprite-Regeln (Truhen, Trümmer, Relikte), gilt für alle künftigen Props

**Befund (8×-Zoom, `assets/prod/`):**
- `props/debris_{pipes,thruster,scrap,barrel}.png` (`34×22`, `34×24`, `28×15`, `22×14`): große
  KI-Bilder, auf Mini-Größe heruntergerechnet → **Salz-und-Pfeffer-Rauschen**, keine lesbaren
  Formen, schwarze Einzelpixel, kalte Blau-/Türkispalette, die nicht zum warmen Raum passt. Genau
  das wirkt wie „Mixels“ und „Fremdobjekt“.
- `v7_crate_sector1.png`: rundum laufende **schwarze Kontur** (verstößt gegen Lineless-Regel 6),
  gestrichelte Artefaktpixel an der Unterkante. Öffnen = harter Wechsel zwischen 1 Frame zu und
  1 Frame offen, ohne Anticipation/Overshoot (Referenzanalyse §5 fordert 1+2–3+1 Frames).
- Bodenschatten sind Code-Ovale, die auf jedem Untergrund gleich aussehen, ohne Kontakt-AO.

**Lösung:**
1. **Neu generieren statt herunterrechnen:** Props mit `gen_asset.py` in **2–3-facher Zielgröße**
   anfordern (nicht 10×), mit `--ref` = 96×96-Crop des echten Raumbodens **plus**
   `assets/refs/crate_sector1_ortho_master.png`. Prompt: „matte flat pixel art, 2–3 tone blocks,
   light from top-left, no outline, same palette as reference floor“.
2. **Extraktion:** wie bisher `crisp_median_downsample`, danach **Palette-Mapping auf
   `sector1_corvette.json`** (statt freier 16–20-Farben-Quantisierung) + Despeckle (Regel aus C.2).
   Außenkontur: Pixel, die an Transparenz grenzen und Luma `< 40` haben, auf der **Oberseite/links**
   durch die nächsthellere Objektfarbe ersetzen; unten/rechts als `#281e22` stehen lassen.
3. **Größen (gemessen an Moonlighter-Dungeon-Props, umgerechnet auf 640×360):**
   Trümmer klein `16–20 px`, Trümmer groß / Fass `22–30 px`, Truhe `28–32 px` breit. Formen
   bestehen aus wenigen großen Farbflächen; ein Prop darf höchstens ~12 Farben haben.
4. **Kontaktschatten ins Sprite backen:** 1–2 px `#281e22` (Alpha via Pixel, ca. `0.4`) direkt unter
   der Standfläche; das Code-Oval bleibt, aber mit Alpha `0.28`.
5. **Truhen-Animation:** Sheet `v7_crate_sector1.png` auf 5 Frames erweitern
   (zu → gestaucht −1 px → auf 70 % → auf 110 % Overshoot → offen), `data/animations.json`:
   `open_anim` 5 Frames @ `18 FPS`, `loop: false`; Sim-Timing an `openingTicks` koppeln.
6. **Platzierung (`data/room_templates.json` `debrisSpawns`):** Trümmer stehen in **Gruppen à 2–4**
   an Wänden, in Ecken oder an Schluchtkanten (`<= 40 px` von Wand/Kante), nie einzeln mitten im
   Raum. Mindestabstand zu Türen `48 px`. Koordinaten auf gerade Pixel. BFS-Validator in
   `SectorGenerator.ts` muss danach weiter `150/150` grün melden.

**Abnahme:** 8×-Kontaktbogen aller neuen Props neben einem Crop des Raumbodens; keine Einzelpixel-
Inseln, keine schwarze Rundumkontur, Farben nur aus der Palette (Skript prüft).

---

## Einzelpunkte aus dem Playtest

### 1. Geheimschlucht-Sparkle zu prominent
**Befund:** `PixelWorldLayer.ts:711-754` + `GoldenRoomSim.ts:565-569`: 16-px-Vierzackstern in Weiß
(`pit_sparkle.png`), Alpha bis `0.80`, 3 Sterne in 2 s beim Betreten, danach alle 5 s ein Stern mit
`0.56`, sobald man auf `86 px` herankommt, dazu ein Chime. Ein weißer Stern ist das stärkste
„Hier ist was“-Signal überhaupt, und ungetönt (A) sticht er noch mehr heraus.

**Lösung:**
- Stern ersetzen durch **Luftzug-Staub**: 3–4 einzelne 1×1-Pixel bzw. 2×1-Pixel in Raumstaubfarbe
  (`#a8754f` / `#897461` aus der Palette), die langsam von der Grubenkante **in die Grube gesaugt**
  werden (`vy +6..10 px/s`, `vx` leicht zur Mitte), Lebensdauer 70–90 Ticks, Alpha max. `0.30`.
  Das ist Pixel-Partikel-VFX, kein Code-Charakter, also regelkonform. Optional als PNG-Sheet
  `vfx_draft_motes.png` (4 Frames).
- **Beim Betreten kein Cascade-Effekt und kein Chime.** Nur das Dauersignal: ein Mote alle
  `~150` Ticks, **nur** wenn der Kapitän `<= 56 px` entfernt ist.
- `pit_sparkle.png` nicht mehr verwenden (Datei behalten).
- `secretShimmerTicks` kann bleiben, triggert dann nur den Ton nicht mehr (`sfx:secret_shimmer`
  entfernen oder auf `-18 dB`).

**Abnahme:** In einem Raum mit Geheimgrube ist ohne Annäherung kein Unterschied zu normalen Gruben
erkennbar; aus der Nähe fällt das Signal erst nach einigen Sekunden auf.

### 2. Türen wirken aufgeklebt und schlecht animiert
**Befund:** `door_arch_*_{closed,half}.png` haben eigenen Stil (Rost-Gitterkäfig mit Ketten,
andere Detaildichte als die glatten Wandplatten), sind ungetönt (A) und haben nur 2 Zustände: zu →
„halb“ (Mitte einfach ausgeschnitten) → weg, über 12–14 Ticks (`GoldenRoomSim.ts:556`, `:1020`).
Boss-Türen pulsieren per `alpha 0.74–0.98`-Sinus (`PixelWorldLayer.ts:704`), dadurch sieht man den
Hintergrund durch die Tür flackern, was sie zusätzlich wie einen Sticker wirken lässt.

**Lösung:**
- **Neues Tür-Asset im Wandmaterial:** 1 Schott-Blatt pro Ausrichtung (`door_leaf_{n,s,w,e}.png`),
  generiert mit `--ref` = Crop der Türlaibung aus `sector1_open_deck_bg.png`: gleiche Platten,
  Nieten und Farbtöne wie die Wand, eine Warnkante, **kein Gitterkäfig**. Palette-Mapping wie D.2.
- **Animation im Code als Bewegung eines PNGs (kein Zeichnen):** Das Blatt fährt in den Sturz (N/S)
  bzw. in die Laibung (W/E). Sichtbarkeit über die bestehende Kavitätsmaske (`Sprite.mask` = Kavität
  als Textur aus dem Deck, Flood-Fill-Regel aus HANDOFF Muster 2).
  - Schließen: 10 Ticks, ease-in, am Ende 1 px Überschwinger + 2 Staubwölkchen
    (`vfx_foot_dust.png`) + `sfx:door_close` + Screenshake 1 px / 4 Ticks.
  - Öffnen: 4 Ticks Entriegeln (Status-LED rot → grün), dann 18 Ticks ease-out hoch/zur Seite.
  - Positionen in ganzen Pixeln runden.
- **Boss-Türen:** Alpha-Puls entfernen (Alpha immer `1`). Die Warnwirkung kommt über ein rotes
  additives Licht-Sprite im `LightLayer` (Alpha `0.10–0.18`, langsamer Puls über 120 Ticks).
- Sim: `doorAnimTicks`-Längen auf die neuen Werte anheben; Kollision erst freigeben, wenn das Blatt
  ≥ 70 % offen ist.

### 3. Boss-Bodenluke: Sticker an den Wänden, öffnet hektisch, Innenleben zu detailliert
**Befund:** (a) Rohre siehe C.4, sie enden ohne Wandanschluss. (b) `prop.unlocked` schaltet in
**einem Frame** von geschlossenem Hintergrund auf `boss_hatch_open.png` um
(`PixelWorldLayer.ts:829-842`), es gibt keine Animation. (c) Das Overlay hat einen **anderen
Rahmen** als die geschlossene Luke im Hintergrund (breiter, andere Schienen, andere Kolben) und ist
ungetönt, dadurch „springt“ die ganze Luke. (d) Der Innenraum ist eine voll ausgeleuchtete
Treppenhaus-Illustration (viele Lampen, Geländer, Perspektivlinien) und damit detaillierter als der
ganze restliche Raum.

**Lösung:**
- **Rahmen bleibt aus dem Hintergrund.** Ersetzt werden nur die beiden Torflügel: linken und rechten
  Flügel als Crop aus dem (neu komponierten) `sector1_boss_bg.png` ausschneiden →
  `boss_hatch_leaf_l.png`, `boss_hatch_leaf_r.png`. Darunter liegt `boss_hatch_shaft.png` mit exakt
  der Öffnungsgröße.
- **Schacht vereinfachen:** dunkler Schacht, 3–4 Stufen-Silhouetten, **eine** warme Lichtquelle
  unten, starker Abfall ins Dunkle (wie Moonlighter-Gruben), max. 10–12 Farben, Palette
  `sector1_corvette`. Generieren mit `--ref` = Crop aus `abyss_depth_tile.png` + Luke.
- **Öffnungssequenz (Sim-Zustand `hatchAnim`, ~2 s gesamt):**
  1. 24 Ticks Entriegeln: rote LEDs blinken 2× und werden grün, `sfx:hatch_unlock`, 1 px Shake.
  2. 12 Ticks Druckausgleich: 2–3 Dampfwölkchen an den Kolben (`vfx_foot_dust.png`).
  3. 84 Ticks Gleiten: Flügel fahren mit `easeInOutSine` nach außen in den Rahmen (gemaskt auf die
     Rahmenöffnung), ganzzahlige Pixel.
  4. 8 Ticks Einrasten: 1 px Rückfedern + `sfx:door_unlock`.
  Interaktion `[E]` erst nach Schritt 4 freigeben.
- Alles mit `ENV_GRADE_TINT` (A).

### 4. Kryo-Heilkammer: Schweben + ruhigere Heil-Animation
**Befund:** Heilphase dauert nur 72 Ticks (`GoldenRoomSim.ts:2048`), Scanstrahl-Periode 40 Ticks
(`PixelWorldLayer.ts:784`), d. h. der Strahl rast in 0,67 s hoch und runter. Heilschritte kommen
alle 12 Ticks. Der Kapitän steht starr am Boden.

**Lösung:**
- Heilphase auf **180 Ticks (3 s)**, Heilschritte alle **36 Ticks** (5 Schritte, Heilmenge je Schritt
  so wählen, dass am Ende voll ist).
- Scanstrahl: Periode **150 Ticks**, `easeInOutSine`, dazu ein zweiter, schwächerer Nachlauf-Strahl
  1 px versetzt mit Alpha `0.25`. Partikel-Spawn halbieren, `vy` auf `-10..-16`.
- **Schweben** (nur Render, Sim-Position bleibt): `hoverY` in ganzen Pixeln
  - Ticks 0–30: 0 → −4 px (ease-out),
  - danach langsames Atmen −4 ↔ −5 px, Periode 120 Ticks,
  - letzte 24 Ticks: zurück auf 0 (ease-in), bevor die `exit`-Phase startet.
  - Bodenschatten bleibt am Boden und wird beim Schweben kleiner/heller
    (Alpha `0.42 → 0.26`).
  Umsetzung: in `PixelWorldLayer.ts` beim Kapitän-Sprite (ab `:913`) `y + hoverY`, wenn
  `snapshot.floor.cryoSequence?.phase === 'heal'`; Fortschritt aus `ticks/totalTicks`.
- Optional Idle-Animation „Augen geschlossen“ (`^ ^`, wie `stim_right.png`) während der Heilung,
  falls ein passender Frame existiert; sonst normales `idle_down`.

### 5. Terminal-/Camp-Raum: Kante unten, wirkt aufgeklebt
**Befund:** Siehe C. Plane und Blechplatten unten links sind an der Splice-Kante `y = 304`
abgeschnitten, und der gesamte Boden ist eine weichere Neu-Generierung (14 088 Farben).
**Lösung:** C.1–C.5 anwenden; zusätzlich Kabel des Generators bis zur Wand führen (Wandsteckdose
statt im Boden endend). Der CRT-Cursor (`:824`) bekommt ebenfalls `ENV_GRADE_TINT`.

### 6. Boden wirkt am Übergang zur Wand wie ein Sticker
→ Querschnitts-Regel **B** (Wand-AO) + **C** (Original-Basisboden in Spezialdecks).

### 7. Bio-Sporen-Ampulle sieht schlecht aus und sitzt versetzt
**Befund:** `relic_bio_spore_vial.png`: sichtbarer Inhalt nur **6×12 px** in einer 28er-Zelle, Bbox
`x 7..13` → Mittelpunkt bei 10 statt 14, also **4 px nach links versetzt**. Die anderen Relikte sind
16×16 (`corvette_cell`, zentriert) bzw. 13×13 (`brass_gyro`, 1,5 px versetzt). Die Ampulle ist damit
halb so groß und sitzt neben ihrem Schatten.

**Lösung:** Neu extrahieren aus dem Inventar-Icon `ui/icons/bio_spore_vial.png` (dort gut lesbar)
bzw. neu generieren: Zielgröße **10×16 px**, horizontal exakt zentriert in der 28er-Zelle,
Unterkante auf gleicher Zeile wie die anderen Relikte (`y = 20` in Frame 0), 4-Frame-Bob
`0/−1/−2/−1`. `brass_gyro` ebenfalls zentrieren. Prüfskript: `|bbox_center_x − 14| <= 0.5` für alle
Relikte und Frames.

### 8. Teleport-Gadgets im Inventar sehen komisch aus, kein Hover
**Befund:** `ui/icons/beacon_{return,portal}.png` sind **28×28** (alle anderen Icons 32×32) und werden
per `.beacon-sprite { width: 74% }` (`styles.css:855`) **nicht ganzzahlig** skaliert → ungleich
breite Pixel. Für `.art-beacon` gibt es keine `:hover`-Regel, nur `title`-Tooltip.

**Lösung:**
- Icons auf 32×32-Leinwand zentrieren (Pixel 1:1 übernehmen, nicht skalieren).
- Darstellung in ganzzahligen Vielfachen: Pixelgröße der UI als CSS-Variable
  `--px: calc(100cqw / 640)`, Icon `width: calc(32 * var(--px) * 2)` (bzw. dasselbe Vielfache wie
  `.inv-slot`-Icons).
- Hover wie bei Moonlighter: Slot-Auswahlrahmen (gleiches Reticle wie `.inv-slot.is-selected::after`),
  Icon hebt sich um `1 --px`-Schritt und wippt `steps(2)` mit 0,5 s, `cursor: pointer`, kurzer
  `sfx:ui_hover` (leise) und das vorhandene Tooltip-Panel des Inventars statt `title`.
- Auch Tastatur/Gamepad-Fokus (`:focus-visible`) bekommt denselben Zustand.

### 9. Trümmer und neue Truhen passen nicht in den Raum
→ Querschnitts-Regeln **A** + **D** (neu generieren, Palette, Despeckle, Größe, Kontaktschatten,
Gruppen-Platzierung, Truhen-Öffnungsanimation).

---

## Reihenfolge für Sonnet (je Schritt Build + Screenshot)

1. **A** Tönung (30 min, sofort sichtbarer Gewinn) + **Punkt 1** Sparkle + **Punkt 4** Kryo-Timing
   und Schweben + **Punkt 8** Gadget-Icons/Hover. Alles reiner Code/CSS.
2. **B** Wand-AO im Compositor.
3. **Punkt 7** Relikte zentrieren/neu extrahieren.
4. **C** Spezialdecks neu zusammensetzen (Skript) inklusive Wandrohre → danach **Punkt 3**
   Luke (Flügel, Schacht, Sequenz) und **Punkt 5** Camp.
5. **D** Props neu (Trümmer, Truhe mit 5 Frames) + Platzierungsregeln + BFS-Check.
6. **Punkt 2** Türblätter + Gleit-Animation + Boss-Licht.

## Prüfungen (Pflicht pro Schritt)

- `pnpm --filter @workspace/starlighter run build` → 0 Fehler.
- Playwright-Screenshots (`deviceScaleFactor: 1`) per F9-Szenensprung: Standardraum, Raum mit
  Geheimgrube, Kryo vor/während/nach, Boss vor/während/nach dem Öffnen, Camp, Inventar mit Hover.
  Vorher/Nachher nebeneinander in `assets/staging/review_2_1_3/` ablegen (gitignored).
- Asset-Prüfskript `scripts/check_prop_integration.py` (neu): Farben ⊆ Palette (+ erlaubte Akzente),
  keine 1-px-Inseln, keine schwarze Rundumkontur (Anteil Konturpixel mit Luma < 40 an der Oberseite
  = 0), Relikt-Zentrierung, Deck-Farbzahl `<= 7 500`.
- `SectorGenerator`-BFS `150/150` grün.
- `V1/` unberührt. API-Schlüssel nie ausgeben.

## Hinweis Referenz-Download

`gh release download` funktioniert in Claude-Code-Cloud-Sessions **nicht** (nutzt GraphQL). Stattdessen:

```bash
gh api repos/lucabose80-cmd/Space-Game/releases/tags/art-references \
  --jq '.assets[]|"\(.id) \(.name)"' > list.txt
while read id name; do
  gh api -H 'Accept: application/octet-stream' \
    repos/lucabose80-cmd/Space-Game/releases/assets/$id > "$name"
done < list.txt
```
Für diese Analyse genutzte Referenzen: `9347507c…gif` (Props/Truhe/Wand-AO im Dungeon),
`203669f2…gif` (Gruben + Wandkanten), `787c8e5a…webp` (Truhen-Juice), `ee1507…` (Truhe auf/zu).
