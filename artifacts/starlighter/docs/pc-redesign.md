# PC-Redesign und HD-Labor — technische und gestalterische Übergabe

> **Historisches Dokument.** `?hdlab` wurde auf Wunsch des Nutzers deaktiviert;
> der aktuelle PC-Redesign-Schritt wurde aus dem Hauptspiel zurückgenommen.
> Astronaut, Shopauflösung, Shopbeleuchtung und Startablauf entsprechen wieder
> dem Stand vor diesem Redesign. Bilder, Studien und frühere Rückmeldungen
> bleiben im Archiv erhalten. Ältere Produktionsgrafiken wie Kapitänstafel,
> Quartier und Port wurden ausdrücklich nicht zurückgesetzt. Siehe
> [legacy-art-archive.md](legacy-art-archive.md).
>
> Sämtliche folgenden Labor-URLs, Menübeschreibungen und früheren
> Produktionshinweise sind historisch und nicht aktiv.

Stand: 2026-11-29. Historische Beschreibung der früheren PC-Redesign-Arbeit.

## 1. Auftrag und Prioritäten

**An Stelle 1 steht das PC-Redesign.** Erst Full HD überzeugend abstimmen,
danach 4K. Der Laden ist der erste Qualitätsmaßstab; Dungeon und Figuren
dienen inzwischen zusätzlich dazu, einen gemeinsamen Stil zu beurteilen.
Mobile ist nachrangig. Kein neues Gameplay, neue Bosse oder Mobile-Umbau
als ungefragte Nebenaufgabe. Space-RPG mit Moonlighter als Qualitätsreferenz,
aber eigenen Bildern. Das Hosting bleibt Vercel.

**Neue Astronauten müssen vollständig verhüllt sein:** kein Gesicht, keine
Augen, Haare oder sichtbare Hautfarbe; blickdichtes blau-türkises Visier,
geschlossener Anzug und Handschuhe. Das gilt auch bei späteren Richtungen,
Laufzyklen, Angriffen, Porträts und neu generierten Varianten.
Historische Originale im Vorher-Vergleich werden nicht nachträglich verändert.

## 2. Was geändert wurde und was nicht

### Laden und Renderauflösung

Der vorhandene Canvas-/TypeScript-Renderer blieb bestehen. Ladenlicht und
Vignette wurden ergänzt; der Laden verwendet eine Viewport/DPR-abhängige,
auf 3840×2160 begrenzte Renderauflösung. Welt-/Eingabekoordinaten blieben
unverändert. Andere reguläre Spielszenen behalten ihre bisherige Auflösung.
Mehr dazu in [shop-fullhd.md](shop-fullhd.md).

Der ursprüngliche 960×540-Hintergrund begrenzt weiterhin die Detaildichte
des Produktionsladens. Ein größerer Renderpuffer erfindet keine Bilddetails.
Die separate 1920×1080-Ladenstudie und eine echte 3840×2160-Studie wurden
deshalb als eigene Assets erstellt. Die frühere separate `?shoppreview`-Ansicht
wird nicht mehr als eigene Testseite geöffnet. Alte Links werden in dieselbe
HD-Labor-Ansicht umgeschrieben: `?shoppreview` öffnet Laden + Bewegungstest;
`?shoppreview&background=4k` öffnet dort die 4K-Ladenstudie. Die dortige
Bewegung ist eine visuelle Vorschau ohne Kollisionen; Produktionsgrafiken,
Spielstand und normales Gameplay bleiben unberührt. Bei Kompositionen mit
eingebrannten Spielfiguren wechselt der Test auf einen sauberen Hintergrund,
damit nur der steuerbare Astronaut sichtbar ist.

### Gemeinsame Art-Studien

Mit Google AI Studio wurden anschließend drei neue Studien erzeugt:

- Dungeon: referenzgestützte Neuzeichnung des überwucherten Raumschiffraums.
- Spieler: orangefarbener Astronaut mit türkisem Helm.
- Gegner: violette Schilddrohne mit türkisem Energiebogen.

Modell bei diesen drei Generierungen: `gemini-3-pro-image`,
Bildgröße `2K`, Dungeon `16:9`, Figuren `1:1`. Die Details stammen aus
einer Neuzeichnung, nicht lediglich aus einem Upscale der alten Bilder.
Die drei vollständigen Fortsetzungsprompts liegen in `docs/art-prompts/`.
Der Figurenprompt enthält inzwischen ausdrücklich die Verhüllungsregel.

Die erste neue Figur zeigte noch ein Gesicht. Auf ausdrücklichen Nutzerwunsch
wurde **nur diese bestehende Studie** anschließend deterministisch mit Pillow
angepasst, statt ein neues Kostüm mit möglichen Abweichungen generieren zu lassen:

1. Eine auf das 512×512-Sprite kalibrierte Polygonmaske ersetzt das gesamte
   Visierinnere durch **vollständig deckende** blau-türkise Pixelbänder.
2. Kantige Lichtreflexe machen die Helmoberfläche lesbar. Das Visier ist keine
   halbtransparente Farbüberlagerung; darunter bleibt kein Gesicht sichtbar.
3. Warme Brauntöne innerhalb der beiden Handschuhbereiche werden auf eine
   geschlossene Anthrazit-/Blaugrau-Palette umgelegt.
4. Der ursprüngliche Alphakanal wird exakt wiederhergestellt und geprüft.
   Außenkontur, Pose, Größenmaßstab, Anzug, Gürtel und Stiefel bleiben erhalten.
5. Beide Raumkompositionen werden anschließend aus dem neuen Sprite neu erzeugt.

Die endgültige Visierkorrektur benötigt keinen API-Aufruf und keinen Schlüssel.
Das Skript ist absichtlich **nicht** als allgemeiner Gesichtsentferner für
beliebige neue Figuren ausgelegt. Bei anderer Pose/Geometrie erst die Maske
neu kalibrieren und alle Hautbereiche visuell prüfen.

### HD-Labor

Aktiver Einstieg: `/?hdlab`, Code: `src/dev/hdLab.ts`.

| Taste | Vergleich |
| --- | --- |
| 1 | Original-Laden + Originalfigur / Full-HD-Laden + verhüllte neue Figur |
| 2 | Original-Dungeonkarte / neue Full-HD-Karte |
| 3 | Originalfigur / neue verhüllte Figur, transparente Detailansicht |
| 4 | Original-Schilddrohne / neue Drohne |
| 5 | Original-Dungeon + Originalfiguren / neue Karte + neue Figur + neue Drohne |
| 6 | Vierer-Posenvergleich: vorn · Rücken · links · rechts |
| 7 | Full-HD-Ladenstudie / echte 3840×2160-4K-Ladenstudie |
| 8 | Full-HD-Dungeonstudie / echte 3840×2160-4K-Dungeonstudie |
| 9 | 4K-Dungeon mit verhülltem Astronaut und Schilddrohne |
| Q/W/E | Original / Full-HD-Studie für Dungeonsektor 2–4 |
| R | Original / Full-HD-Spiralstudie |

Startansicht: **Dungeon + Kampf**, Modus **Studie**.
Die Menüs starten geschlossen, damit Vergleichsbilder möglichst groß
dargestellt werden. `Ansichten`, `Asset-Inventar`, `Animationen und
Cutscene-Wiedergabe`, `Räume und Sonderzustände`, `Vergleich und Zoom` sowie
`Bewegungstest` lassen sich einzeln aufklappen; beim Öffnen oder Schließen wird
die Bildfläche neu eingepasst.
`Einpassen` zeigt das vollständige Bild so groß wie möglich im freien
Laborbereich. `Pixel 1:1` zeigt die aktuell sichtbare Quelle in ihrer echten
Pixelauflösung und stellt bei Bedarf Scrollleisten bereit. In Original- oder
Studienmodus füllt genau diese Quelle die Bühne; in Schieber-/Blinkmodus bleiben
unterschiedlich große Quellen auf ihrer echten Größe zentriert. `2×` und `4×`
vergrößern die eingepasste Ansicht zusätzlich. `A` Original, `N` Studie,
`S` Schieber und `B` Blinken wechseln den Vergleichsmodus.
Für einen direkten 1:1-Test öffnet
`/?hdlab&scene=shop-4k&zoom=native` dieselbe Laboransicht in echter 4K-
Quellauflösung; der Bildbereich lässt sich dann scrollen.
Für die direkte Ansicht: `/?hdlab&scene=hero-directions`.
Bei transparenten Einzelmotiven werden beide Vergleichsebenen auf Bühnenebene
gegenseitig beschnitten, damit keine Originalfigur durch die neue hindurchscheint.

Die 4K-Ansichten `/?hdlab&scene=shop-4k`,
`/?hdlab&scene=dungeon-4k` und `/?hdlab&scene=dungeon-encounter-4k`
vergleichen die Auflösungen und die 4K-Komposition. Die Ansichten, Raumwahl,
Vergleichsmodi und Bewegung bleiben in derselben `?hdlab`-Ansicht; es gibt
keinen Wechsel zu einer separaten Testseite.
Für die zusätzlichen Sektoren sind `/?hdlab&scene=dungeon-s2`,
`/?hdlab&scene=dungeon-s3`, `/?hdlab&scene=dungeon-s4` und
`/?hdlab&scene=dungeon-spiral` verfügbar.
Heilquelle, geschlossener/geöffneter Crew-Käfig, Geheimabgrund und Rift-Kammer
werden über die Sonderraum-Auswahl nach Typ und Sektor gewählt. Beispielrouten:
`/?hdlab&scene=special-spring-s1`, `special-cell-s1`,
`special-cell-open-s1`, `special-secret-s1`, `special-rift-s1`.
Zusätzlich gibt es `/?hdlab&scene=special-boss-arena-s1` für die leere
Reaktorhalle und `/?hdlab&scene=special-boss-vault-s1` für die geöffnete,
ebenfalls leere Schatzkammer. Beide werden aus dem vorhandenen Arena-Renderer
als 960×540- und 1920×1080-Vorschau gerendert. Bossfigur und Bodenwracks werden
ausgeblendet; Raumhintergrund, Wand, Boden und geöffnete Kammer bleiben sichtbar.

Die älteren `art/hdtest/`-Experimente wurden aus der Auswahl entfernt, nicht
aus dem Archiv gelöscht. Das Labor zeigt jetzt nur Originale und die aktuellen
Studien. Die Menüs „Ansichten“, „Räume und Sonderzustände“, „Vergleich und
Zoom“ und „Bewegungstest“ lassen sich einklappen und starten geschlossen, damit
die aktuelle Ansicht möglichst viel Platz bekommt. Ein- und Ausklappen berechnet
die passende Bildgröße neu. „Pixel 1:1“ zeigt die sichtbare Bildquelle in
echter Pixelauflösung; bei größeren Motiven kann darin gescrollt werden.
„Astronaut bewegen“ aktiviert
eine isolierte Bewegungsvorschau mit Pfeiltasten oder WASD und den vier
`hero-direction-*`-/`hero-walk-*-{0..3}.png`-Richtungen. Die Figur bleibt
vollständig im Raumanzug. Die Bewegung verändert weder den Spielstand noch die
Spielsteuerung und hat keine Kollisionen; alle Hintergründe bleiben statische
Stilvorschauen. Zum direkten Prüfen lässt sich dieselbe Ansicht mit
`/?hdlab&scene=dungeon-map&move=1` öffnen.

### Vollständiges Full-HD-Inventar und Cutscene-Abnahme

Task 12 ergänzt eine vollständige Assetliste aus `public/art/` und den
Runtime-Verweisen. Das Inventar hat 214 Einträge: 199 statische
Produktionsquellen mit zugeordneter Remaster-Studie sowie 15 prozedurale
Szenen- und Animationsgruppen. Die Suche und die einklappbaren Kategorien in
`?hdlab` zeigen je Quelle Originalgröße, Laufzeit-Verwendung, Remaster-Status
und Vorschau. Story, Intros, Befreiungen, Upgrades, Sektoranflüge/-rückflüge
und Ladenereignisse lassen sich über die echten Szenenrenderer testen; der
Laborstart sperrt Spielstände.

Die 518 Gegner- und Bossdateien sind als zurückgestellt ausgewiesen und werden
nicht remastered. Leere Bossarena-Hintergründe gelten als Umgebungen und sind
weiterhin enthalten. Vollbildhintergründe benötigen eine echte 1920×1080-Quelle;
Sprites, UI und Animationsbilder erhalten passende scharfe Quelldimensionen.
Eine größere Canvas-Ausgabe allein zählt nicht als Remaster.

Die generierten Remaster befinden sich unter
`public/art/studies/generated/` und sind Abnahmestudien im Labor, noch keine
allgemeine Ersetzung der Produktionshintergründe. Bereits vorhandene
versiegelte Astronaut-Richtungsposen und 16 Laufbilder sind dagegen in Shop,
Quartier, Hub, Markt, Hangar und Dungeon als Runtime-Art eingebunden; bei
fehlenden optionalen Dateien bleiben die alten Richtungs-Sprites verfügbar.

Der reproduzierbare Inventarstand und die Abnahmeregeln stehen in
[hd-remaster-inventory.md](hd-remaster-inventory.md). Aktualisieren und prüfen:

```sh
node artifacts/starlighter/scripts/build-hd-inventory.mjs
python3 artifacts/starlighter/scripts/test-hdlab-inventory.py
```

## 3. Dateien und Reproduktion

Alle folgenden Pfade sind relativ zu `artifacts/starlighter/`:

| Datei | Zweck |
| --- | --- |
| `public/art/studies/shop-fullhd.webp` | neue Ladenstudie, 1920×1080 |
| `public/art/studies/shop-4k.webp` | neue Ladenstudie, 3840×2160 |
| `public/art/studies/dungeon-fullhd.webp` | neue Dungeonstudie, 1920×1080 |
| `public/art/studies/dungeon-s2-fullhd.webp` | Full-HD-Studie Kristallsektor |
| `public/art/studies/dungeon-s3-fullhd.webp` | Full-HD-Studie Vulkansektor |
| `public/art/studies/dungeon-s4-fullhd.webp` | Full-HD-Studie Astralsektor |
| `public/art/studies/dungeon-spiral-fullhd.webp` | optionale Full-HD-Spiralstudie |
| `public/art/studies/special-room-{spring,cell,cell_open}-s{1..4}-fullhd.webp` | zwölf Full-HD-Studien für Heilquelle und Käfigzustände |
| `public/art/studies/dungeon-state-{secret,rift}-s{1..4}-{original,study}.webp` | Geheimabgrund- und Rift-Kompositionen fürs HD-Labor |
| `public/art/studies/dungeon-4k.webp` | neue Dungeonstudie, 3840×2160 |
| `public/art/studies/dungeon-encounter-4k.webp` | 4K-Dungeon mit Astronaut und Schilddrohne |
| `public/art/studies/hero-detail.png` | verhüllter Astronaut, transparenter 512×512-Canvas |
| `public/art/studies/enemy-detail.png` | Drohnenstudie, transparenter 512×512-Canvas |
| `public/art/studies/hero-direction-{down,up,left,right}.png` | vier Einzelposen, je transparenter 512×512-Canvas |
| `public/art/studies/hero-walk-{down,up,left,right}-{0..3}.png` | vier Laufbilder je Richtung, gemeinsamer Fußpunkt |
| `public/art/studies/shop-player-{original,study}.webp` | Ladenvergleich mit Figur, 1920×1080 |
| `public/art/studies/dungeon-encounter-{original,study}.webp` | Dungeonvergleich mit Figur und Gegner, 1920×1080 |
| `public/art/studies/hero-directions-{original,study}.webp` | Vierer-Posenvergleich, 1920×1080 |
| `scripts/seal-astronaut-study.py` | deterministische Visier-/Handschuhkorrektur |
| `scripts/create-hd-lab-compositions.py` | erzeugt die vier statischen Raumkompositionen |
| `scripts/prepare-hd-lab-studies.py` | reproduzierbare Aufbereitung neuer Generator-Rohbilder |
| `scripts/prepare-hero-directions.py` | teilt den 2×2-Generierungsbogen in vier freigestellte Posen |
| `scripts/generate-hero-walk-strips.py` | erstellt Referenzstreifen mit `GEMINI_API_KEY` aus Replit Secrets |
| `scripts/prepare-hero-walk-strips.py` | entfernt Weiß, richtet den Fußpunkt aus und spiegelt das Seitenprofil |
| `scripts/generate-shop-4k.py` | erzeugt mit Gemini eine referenzgestützte 4K-Version des Ladens |
| `scripts/generate-dungeon-4k.py` | erzeugt mit Gemini eine referenzgestützte 4K-Dungeonkarte |
| `scripts/generate_reference_4k.py` | gemeinsamer Gemini-Aufruf für referenzgestützte 4K-Studien |
| `scripts/prepare-shop-4k.py` | normalisiert die Bildgröße auf 3840×2160 und WebP |
| `scripts/prepare-dungeon-4k.py` | normalisiert die Dungeonkarte auf 3840×2160 |
| `scripts/prepare_reference_4k.py` | gemeinsamer Größen- und WebP-Schritt ohne Zuschnitt |
| `scripts/create-dungeon-4k-composition.py` | platziert Astronaut und Gegner in 4K |
| `scripts/test-sealed-astronaut.py` | Regressionstests der Visierkorrektur |
| `scripts/test-hero-directions.py` | Abmessungen, Alphakanal und Hauttöne in den Helmbereichen prüfen |
| `scripts/test-hero-walk-cycles.py` | prüft 16 Frames, Transparenz, Fußlinie, Profilspiegelung und Hauttöne |
| `scripts/test-shop-4k.py` | prüft native Abmessungen und komprimierte 4K-Dateigröße |
| `scripts/test-dungeon-4k.py` | prüft Karte und Figurenkomposition in 3840×2160 |
| `scripts/generate-dungeon-fhd-variants.py` | erstellt referenzgestützte 2K-Rohbilder für Sektoren und Spirale |
| `scripts/prepare-dungeon-fhd-variants.py` | richtet alle vier Studien ohne Zuschnitt auf 1920×1080 aus |
| `scripts/test-dungeon-fhd-variants.py` | prüft alle fünf Full-HD-Dungeonstudien |
| `scripts/generate-special-room-fhd.py` | erzeugt die zwölf sektorspezifischen Heil-/Käfigraumstudien |
| `scripts/prepare-special-room-fhd.py` | normalisiert Sonderraumstudien auf 1920×1080 |
| `scripts/test-special-room-fhd.py` | prüft Format, Maße und Dateigröße aller zwölf Bilder |
| `scripts/create-dungeon-state-studies.py` | komponiert Geheimabgrund und Rift-Zustände aus Spielgrafik und Runtime-Effekten |
| `scripts/test-dungeon-state-studies.py` | prüft Original- und Full-HD-Kompositionen |

Ursprüngliche Bilder bleiben unter `public/art/shop_bg.png`,
`public/art/dungeon_bg.png` und `public/art/sprites/` unangetastet.
Die neuen Bilder sind noch **nicht** die Produktionsassets.

### Referenzgestützte Generierung

Werkzeug: `.migration-backup/scripts/gen-sheet.py` ab Repository-Wurzel.
Python/Pillow ist vorhanden. `GEMINI_API_KEY` wird vom Offline-Werkzeug aus
der Umgebung gelesen; Schlüssel nie ausgeben, kopieren, einchecken oder
als `VITE_*`-Variable in Browsercode übernehmen.

Beispiel für den Dungeon, ab Repository-Wurzel:

```sh
python3 .migration-backup/scripts/gen-sheet.py \
  --model gemini-3-pro-image \
  --ref artifacts/starlighter/public/art/dungeon_bg.png \
  --ref artifacts/starlighter/public/art/studies/shop-fullhd.webp \
  --prompt-file artifacts/starlighter/docs/art-prompts/dungeon.txt \
  --aspect 16:9 --size 2K \
  --out generated-artifacts/hdlab-dungeon-raw.png
```

Für die Figur wurden die Originalfigur und neue Ladenstudie referenziert;
für den Gegner Original-Schilddrohne, neue Ladenstudie und Original-Dungeon.
Entsprechenden Prompt und Ausgabepfad wählen, `--aspect 1:1 --size 2K`.
Für künftige Figuren zusätzlich das aktuelle verhüllte Design referenzieren.
Generative Ergebnisse sind nicht bitgenau reproduzierbar; Identität, Perspektive,
Raumgeometrie und Verhüllung nach jedem neuen Ergebnis erneut prüfen.

Rohbilder und temporäre Prompts lagen in `generated-artifacts/` und werden
bewusst nicht eingecheckt oder mit ausgeliefert. Fertige, kleine Studienbilder
und die Fortsetzungsprompts sind dagegen im Repository verfügbar.

Für die vier Blickrichtungen kommt derselbe Astronaut als 2×2-Rohbogen
in einem API-Aufruf:

```sh
python3 .migration-backup/scripts/gen-sheet.py \
  --model gemini-3-pro-image \
  --ref artifacts/starlighter/public/art/studies/hero-detail.png \
  --ref artifacts/starlighter/public/art/sprites/hero_down.png \
  --ref artifacts/starlighter/public/art/studies/shop-fullhd.webp \
  --prompt-file artifacts/starlighter/docs/art-prompts/hero-four-directions.txt \
  --aspect 1:1 --size 2K \
  --out generated-artifacts/hero-four-directions-raw.png
python3 artifacts/starlighter/scripts/prepare-hero-directions.py \
  --sheet generated-artifacts/hero-four-directions-raw.png
python3 artifacts/starlighter/scripts/create-hd-lab-compositions.py
python3 artifacts/starlighter/scripts/test-hero-directions.py
```

Rasterreihenfolge im Rohbogen: oben links **vorn**, oben rechts **Rücken**.
Das Bildmodell hat die unteren Profilzellen vertauscht zurückgegeben; das
Aufbereitungsskript benennt sie deshalb nach der sichtbaren Blickrichtung um.
Alle vier Posen vor der Verwendung visuell auf Verhüllung, Handschuhe, Füße
und Richtung prüfen.

Der Laufzyklus wurde mit vier Referenzposen in vier horizontalen 4:1-Streifen
erzeugt. Bei den Profilen lieferte das Modell trotz gegensätzlicher Prompts
zweimal dieselbe Blickrichtung; deshalb wird **ein** geprüftes Seitenprofil
horizontal gespiegelt. `test-hero-walk-cycles.py` hält die Zuordnung und den
gemeinsamen Fußpunkt fest. Wiederherstellen lässt sich die Studie ab
Repository-Wurzel:

```sh
python3 artifacts/starlighter/scripts/generate-hero-walk-strips.py \
  --directions down up right
python3 artifacts/starlighter/scripts/prepare-hero-walk-strips.py
python3 artifacts/starlighter/scripts/test-hero-walk-cycles.py
```

Rohstreifen bleiben unter `generated-artifacts/hero-walk/` und werden nicht
eingecheckt. Die 16 vorbereiteten Laufbilder und vier Richtungsposen werden
jetzt über `artLoader.ts` von Shop, Quartier, Hub, Markt, Hangar und Dungeon
verwendet; die bisherigen Sprites bleiben als Fallback verfügbar. Der isolierte
Bewegungstest bleibt save-locked und ist über `/?hdlab` erreichbar.

### 4K-Ladenstudie

Die echte 4K-Version wurde mit `gemini-nano-banana-2.1` aus zwei
Referenzen erzeugt: zuerst die genehmigte Full-HD-Studie als verbindliche
Komposition, danach das Original als Identitäts- und Architekturhinweis.
Das Modell lieferte 5504×3072 Pixel; `prepare-shop-4k.py` passt das gesamte
Bild auf 3840×2160 an, ohne den Rand abzuschneiden, damit vorhandene
Laufwege und Interaktionspunkte nicht seitlich verschoben werden. Ergebnis:
`public/art/studies/shop-4k.webp`, WebP-Qualität 96.

Aufbereitung und Prüfung ab Repository-Wurzel:

```sh
python3 artifacts/starlighter/scripts/generate-shop-4k.py
python3 artifacts/starlighter/scripts/prepare-shop-4k.py
python3 artifacts/starlighter/scripts/test-shop-4k.py
```

Der Generator liest `GEMINI_API_KEY` ausschließlich aus der Umgebung; der
Schlüsselwert bleibt aus Skript-Ausgabe, App-Bundle und Git heraus. Das Rohbild
liegt in ignoriertem `generated-artifacts/shop/`. Die fertige 4K-Studie ist
weiterhin **Vorschaukunst**, kein Ersatz für das Vercel-Produktionsasset.
Mit `/?shoppreview&background=4k&resolution=4k&geometry=1` Laufwege und
Hindernisse direkt prüfen, bevor irgendeine Grafik ins Spiel übernommen wird.

Auch der Dungeon hat eine native 4K-Studie. Die Full-HD-Karte ist die
Kompositionsreferenz; das Original bestätigt Raumidentität und Ausgänge.
`/?hdlab&scene=dungeon-4k` vergleicht Full HD direkt mit 4K.
`/?hdlab&scene=dungeon-encounter-4k` zeigt Astronaut und Schilddrohne auf
derselben 2×-Bühnenposition wie die Full-HD-Komposition. Diese Bilder sind
Vergleichskunst; Dungeon-Gameplay und Produktionsgrafiken bleiben unverändert.

```sh
python3 artifacts/starlighter/scripts/generate-dungeon-4k.py
python3 artifacts/starlighter/scripts/prepare-dungeon-4k.py
python3 artifacts/starlighter/scripts/create-dungeon-4k-composition.py
python3 artifacts/starlighter/scripts/test-dungeon-4k.py
```

### Full-HD-Dungeonvarianten

Die Hauptkarte ist bereits als Full-HD-Studie vorhanden. Für die Kristall-,
Vulkan- und Astralsektoren entstehen zusätzliche 1920×1080-Studien auf Basis
der unveränderten Originalkarten; die Hauptkarte gibt Detailmaßstab, Konturen
und Lesbarkeit vor. Die vorhandene Spiralgrafik wird ebenfalls als optionale
Studie aufbereitet, ist aber derzeit **nicht** an den Live-Dungeonrenderer
gebunden. Die Hdlab-Labels halten diesen Unterschied sichtbar.

Die 2K-Rohbilder bleiben in ignoriertem
`generated-artifacts/dungeon-fhd/`. Das Aufbereitungsskript skaliert den ganzen
16:9-Rahmen ohne Zuschnitt, damit kein Ausgang verschoben oder abgeschnitten
wird. Ab Repository-Wurzel:

```sh
python3 artifacts/starlighter/scripts/generate-dungeon-fhd-variants.py
python3 artifacts/starlighter/scripts/prepare-dungeon-fhd-variants.py
python3 artifacts/starlighter/scripts/test-dungeon-fhd-variants.py
```

Die vier neuen Bilder sind HD-Laborstudien, keine Gameplay-Hintergründe. Es
bleiben alle Originalkarten und die vorhandene Lauf- und Kollisionslogik aktiv.

### Sonderräume, Ausgänge und dynamische Zustände

Die Raumdaten unterscheiden Start-, Kampf-, Schatz-, Boss- und Geheimräume.
Zusätzlich gibt es pro Sektor eine Heilquelle, einen Crew-Käfig und dessen
geöffneten Zustand. Für Heilquelle und beide Käfigzustände sind alle zwölf
vorhandenen `public/art/rooms/*_sN.png`-Hintergründe als referenzgestützte
1920×1080-Studien ergänzt. Der HD-Labor-Selector zeigt sie einzeln gegen das
Original.

Die Grundkarten zeigen die vier Richtungsöffnungen. Welche davon im konkreten
Raum verbunden sind, entscheidet weiterhin das Raumgraph-System. Auch die
sieben Kampf-Layouts (Pfeiler, Leitungen, Gräben, Brücken und Trittsteine)
bleiben dynamische Mechaniken/Vordergrundobjekte und werden nicht in die
Hintergrundbilder eingebrannt. Das HD-Labor ist eine statische Grafikprüfung,
kein Kollisions- oder Seed-Test.

Geheime Abgründe entstehen aus einer zur Laufzeit gewählten Grube. Der geheime
Schatzraum verwendet aktuell die Sektorgrundkarte plus dunkle Rune, Schatztruhe
und Grav-Seil; die passende Hdlab-Komposition ist für S1–S4 getrennt anwählbar.
Rift-Kammern verwenden ebenfalls die Sektorgrundkarte und den bestehenden
violetten Effekt. Ihre HD-Laboransichten zeigen diesen Effekt sowie Spielfigur
und Gegner; es wurden keine eigenen Produktionskarten dafür eingeführt.

Bossarenen und die nach dem Sieg geöffnete Boss-Schatzkammer benutzen einen
separaten Arena-Renderer mit dynamischen Grenzen. Sie sind keine gewöhnlichen
Sektorhintergründe und bleiben von dieser Hintergrundstudie unberührt. Ebenso
bleiben Türen, Gruben, Gegnerwellen und Rückwege spielseitig dynamisch. Alle
neuen Bilder sind Vorschauen; Originalgrafiken, Gameplay und Vercel-Produktion
bleiben unverändert.

Wiederherstellen der zwölf Heil-/Käfigstudien und der dynamischen
Geheimabgrund-/Rift-Kompositionen ab Repository-Wurzel:

```sh
python3 artifacts/starlighter/scripts/generate-special-room-fhd.py
python3 artifacts/starlighter/scripts/prepare-special-room-fhd.py
python3 artifacts/starlighter/scripts/test-special-room-fhd.py
python3 artifacts/starlighter/scripts/create-dungeon-state-studies.py
python3 artifacts/starlighter/scripts/test-dungeon-state-studies.py
```

Die 2K-Rohbilder bleiben in ignoriertem
`generated-artifacts/special-room-fhd/`. Die Geheimabgrund- und Rift-Vergleiche
werden deterministisch aus den Sektorhintergründen, Runtime-Farbfiltern und
Spielgrafiken komponiert; sie sind keine zusätzlichen Produktionsassets.

### Bildaufbereitung und Raumkomposition

```sh
python3 artifacts/starlighter/scripts/prepare-hd-lab-studies.py \
  --dungeon generated-artifacts/hdlab-dungeon-raw.png \
  --hero generated-artifacts/hdlab-hero-raw.png \
  --enemy generated-artifacts/hdlab-enemy-raw.png
python3 artifacts/starlighter/scripts/seal-astronaut-study.py
python3 artifacts/starlighter/scripts/create-hd-lab-compositions.py
```

Das Aufbereitungsskript überschreibt nur explizit ausgewählte Studien.
Bei einer frisch generierten anderen Figur ist der zweite Befehl **erst nach
Maskenabgleich** erlaubt. Die vorhandenen versionierten Bilder brauchen nicht
erneut generiert/aufbereitet zu werden, um weiterzuarbeiten.

Dungeon: zentriert auf 16:9 zugeschnitten und mit Lanczos auf 1920×1080
gebracht; WebP Qualität 94, Methode 6.
Figuren: Weiß-Flood-Fill vom Rand (`RGB ≥ 246`), Zuschnitt auf Alphagrenzen,
Nearest-Neighbor auf maximal 464×464 skaliert, mittig auf transparenten
512×512-Canvas gesetzt. Große reinweiße Innenlücken in der unteren Bildhälfte
werden bereinigt; nicht pauschal alle hellen Reflexe entfernen.

Komposition: 1920×1080, Originalhintergründe mit Nearest-Neighbor skaliert.
Figuren vor dem Skalieren auf sichtbare Alphagrenzen zugeschnitten.
Astronaut 112 Pixel hoch (= 28 logische Pixel bei Full HD), Gegner 108 Pixel:

- Laden: Spieler-Fußpunkt `(960, 776)`.
- Dungeon: Spieler-Fußpunkt `(896, 744)`, Gegner-Fußpunkt `(1144, 656)`.

Keine Schatten/Animationen werden als angeblich fertiges Gameplay hinzugefügt.
Die Kompositionen prüfen vor allem Detaildichte, Größenverhältnisse und Palette.

### Port Solaris und Raumhafen · Full-HD-Studien

Die bestehenden Hub-, Marktterrassen- und Hangarhintergründe sind jeweils
960×540. Die neue Arbeit erzeugt referenzgebundene 2K-Quellen und bereitet sie
zentriert auf 1920×1080-WebP vor. Sie bleibt eine HD-Laborstudie und ersetzt
keine Produktionsgrafik.

Reproduktion:

```sh
cd artifacts/starlighter
python3 scripts/generate-port-solaris-studies.py
python3 scripts/prepare-port-solaris-studies.py
```

Der Generator nutzt `GEMINI_API_KEY` aus Replit Secrets, speichert Rohbilder
ignoriert in `generated-artifacts/port-solaris-fullhd/` und kann mit `--only`
oder `--skip` einzelne Studien ausführen. Die 2K-Option im gemeinsam genutzten
Referenzgenerator lässt bestehende echte 4K-Aufrufe unverändert.

Erzeugte Vergleiche unter `?hdlab`:

- Port Solaris, Marktterrasse und Raumhafen: jeweils Original gegen
  1920×1080-Detailstudie.
- Geschlossene Ladenfronten: gleicher Hub-Grundriss, nur der Geschäftsstatus
  ändert sich.
- Port-Shop-Tierstudie: Schmiede, Medizin, Technik und Astro-Barter jeweils
  als Tier 2 und Tier 3. Die Vorher-Tafel zeigt die vorhandenen Tier-1/2-
  Quell-Sprites vergrößert; die neuen Stufen sind Studien, keine Gameplay-
  Freischaltungen.
- Schiffsvergleich: vier angedockte Schiffstypen jeweils mit geschlossener und
  offener Rampe sowie alle sechs Verkehrs-Schiffe. Die Vorher-Tafel verwendet
  nur vergrößerte Original-Sprites.

Die Spielerfigur kann auf den drei Hintergrundstudien im Labor als Maßstab
bewegt werden (`?hdlab&scene=<id>&move=1`); das ist eine visuelle Vorschau ohne
Kollisionen oder Änderungen am Spielstand. Die Shop- und Schiffs-Tafeln sind
nicht bewegbar. Erst nach Sichtprüfung dürfen einzelne Studien als Grundlage
für spätere Produktionsassets dienen. Türen, Laufwege, Text und Sprite-Maßstab
müssen vor einer Integration weiterhin im echten Renderer geprüft werden.

### Truhen, Kisten und Verkaufsobjekte · Full-HD-Studien

Das erste Objektpaket vergleicht geschlossene/geöffnete Truhen, die
prozedurale Frachtkiste und die Verkaufskiste. Originalsprites bleiben
unverändert; die vier neuen 512×512-PNGs liegen getrennt unter
`public/art/studies/props/`. Die Vorher-/Studientafeln unter
`/?hdlab&scene=object-studies` zeigen sowohl Detailvergrößerungen als auch den
ungefähren Full-HD-Spielmaßstab. Die Freisteller sind nicht in `artLoader`
registriert und ändern weder Beute noch Kollisionen.

Reproduzierbare Vorbereitung, nachdem die Rohbilder aus
`generated-artifacts/object-studies/` vorliegen:

```sh
cd artifacts/starlighter
python3 scripts/prepare-object-studies.py
python3 scripts/test-object-studies.py
```

Die Motive und Bildvorgaben sind in `docs/art-prompts/object-studies.md`
dokumentiert. Der Procedural-Crate-Referenzsprite wird vom Skript direkt aus
`src/assets/sprites.ts` und `BASE_PAL` rekonstruiert. Die Editorausgaben können
ein Schachbrett als echte Bildpixel enthalten; deshalb entfernt die
Vorbereitung randverbundene neutrale Pixel und kontrolliert anschließend
512×512-RGBA, sichtbare Transparenz, Bildgrenzen und Full-HD-Tafeln.

Die Truhenstudien haben ähnliche Materialien, aber noch keine exakt
übereinstimmenden Fußpunkte und Perspektivmaße. Sie sind visuelle
Designrichtungen, kein freizugebender Produktions-Patch. Vor einer
Renderer-Integration müssten geschlossen/geöffnet als sauberes
Animations-/Zustandspaar ausgerichtet und die Frachtkiste mit realen
Dungeon-Hindernismaßen verglichen werden.

### Hauptladen und Kapitänsquartier · Tier 2/3 Full-HD

Die Spielzuordnung wurde vor der Gestaltung direkt aus den Szenen geprüft:

- Hauptladen: `shopTier === 1` zeigt `shop_bg_t2.png` (sichtbare Stufe 2);
  `shopTier >= 2` zeigt `shop_bg_t3.png` (sichtbare Stufe 3).
- Kapitänsquartier: `quartersTier === 1` zeigt `backroom_bg.png`;
  `quartersTier >= 2` zeigt `backroom_bg_t3.png`. Tier 1 verwendet weiter
  `backroom_bg_t1.png`.

Die vier Studien entsprechen diesen Bildern, nicht der Variablen-Zählung.
Sie sind in `/?hdlab&scene=main-shop-tier2`,
`/?hdlab&scene=main-shop-tier3`,
`/?hdlab&scene=captains-quarters-tier2` und
`/?hdlab&scene=captains-quarters-tier3` gegen ihre jeweiligen 960×540-Originale
vergleichbar. Der optionale Spieler im Labor ist ein Maßstabstest ohne
Interaktionen, Spielstand oder Kollisionen.

Geometrieanker im 480×270-Spielraum: Im Laden liegen Werkbank (92,164),
Quartier-Tür (100,116), Verkaufskiste (186,188), Checkout (240,192),
Hauptausgang (240,218), Counter-Durchgang (296,134), Aushang (386,118) und
Warp-Gate (426,152). Die begehbare Hauptfläche reicht ungefähr von
x=48..434/y=116..232. Im Quartier liegen Bett (86,140), Drohnen-Dock (164,142),
Trophäenaltar (240,142), Jukebox (324,142), Waffen (122,178), Truhen (356,178)
und der Ausgang (240,224). Der obere Laufweg liegt bei x=54..422/y=134..154;
die mittlere Fläche bei x=122..358/y=134..226; der Ausgangskorridor bei
x=214..266/y=194..236. Die Hintergründe müssen diese Orte, Türen, stationären
Möbel und offenen Laufwege lesbar halten.

Generierung und lokale Aufbereitung:

```sh
cd artifacts/starlighter
python3 scripts/generate-interior-fullhd.py
python3 scripts/prepare-interior-fullhd.py
python3 scripts/test-interior-fullhd.py
```

`GEMINI_API_KEY` wird nur aus Replit Secrets gelesen. Vier Textvorgaben mit
Referenz- und Tierzuordnung liegen unter `docs/art-prompts/`; 2K-Rohbilder
landen in `generated-artifacts/interior-tier-fullhd/` und gehören nicht ins
Git. Die Qualitätstafel `shop-fullhd.webp` ist nur Stilreferenz. Das
Aufbereitungsskript zentriert und skaliert nach 1920×1080; bei den erzeugten
2752×1536-Bildern werden dafür nur etwa elf Randpixel je Seite abgeschnitten,
nicht die Raumgeometrie umgebaut. Tests prüfen FHD-Abmessungen, korrekte
Originalverknüpfungen und Tier-Zuordnung. Produktionsbilder, Freischaltungen,
Raum- oder Interaktionslogik bleiben unverändert.

### Full-HD-Ladebildschirm · echter Start-Preload

Vor der Änderung gab es kein separates Ladebild: Der Startscreen mit Titelmenü
lief bereits, während `preloadHDArt()` im Hintergrund die echten
Spielgrafiken lud. Der neue 1920×1080-Hintergrund ist unter
`/?hdlab&scene=loading-screen` gegen die bisherige Titel-Hintergrundgrafik
vergleichbar. Der Studienhintergrund zeigt einen vollständig geschlossenen
Astronauten von hinten vor Port Solaris. Das Labor zeigt auch die tatsächliche
Text- und Fortschrittsbalken-Komposition darüber; beides ist HTML und nicht ins
Bild gerendert.

Beim App-Start läuft derselbe `preloadHDArt()`-Vorgang wie zuvor. Der
Ladebildschirm wird nur dann sichtbar, wenn dieser reale Vorgang länger als
120 ms dauert; bei schneller Fertigstellung wird der Sichtbarkeitstimer
abgebrochen. Es gibt keine künstliche Wartezeit und das vorhandene Titelmenü
erscheint nach erfolgreichem Preload unverändert. Falls der gesamte Preload
unerwartet abbricht, bleibt eine lesbare Fehleransicht stehen; „Mit
Ersatzdarstellungen fortfahren“ blendet sie aus. Einzelne fehlende optionale
Dateien werden weiterhin wie bisher als `null` aufgelöst und von den
vorhandenen Spielfallbacks behandelt. Wenn allein das neue Ladebild nicht
geladen werden kann, bleiben Status und Balken auf dunklem CSS-Hintergrund
lesbar.

Generierung und Prüfung:

```sh
cd artifacts/starlighter
python3 scripts/generate-loading-screen-fullhd.py
python3 scripts/prepare-loading-screen-fullhd.py
python3 scripts/test-loading-screen-fullhd.py
pnpm --filter @workspace/starlighter test
```

Das Bildprompt liegt in `docs/art-prompts/loading-screen-fullhd.txt`.
`GEMINI_API_KEY` wird ausschließlich aus Replit Secrets gelesen; die 2K-Quelle
liegt ignoriert unter `generated-artifacts/loading-screen-fullhd/`. Der
Preload-Controller hat Tests für schnellen Abschluss ohne Flackern, längeres
reales Warten und einen abgebrochenen Preload mit Fallback-Weiterknopf.

## 4. Prüfung und ehrliche Grenzen

```sh
python3 artifacts/starlighter/scripts/test-sealed-astronaut.py
python3 artifacts/starlighter/scripts/test-hero-directions.py
python3 artifacts/starlighter/scripts/test-hero-walk-cycles.py
python3 artifacts/starlighter/scripts/test-shop-4k.py
python3 artifacts/starlighter/scripts/test-dungeon-4k.py
python3 artifacts/starlighter/scripts/test-dungeon-fhd-variants.py
python3 artifacts/starlighter/scripts/test-object-studies.py
python3 artifacts/starlighter/scripts/test-interior-fullhd.py
python3 artifacts/starlighter/scripts/test-loading-screen-fullhd.py
python3 artifacts/starlighter/scripts/test-hdlab-inventory.py
pnpm --filter @workspace/starlighter test
pnpm --filter @workspace/starlighter run build
pnpm --filter @workspace/starlighter typecheck
```

Zusätzlich visuell: Einzelmotive und Raumkompositionen ansehen, im HD-Labor
Original/Studie vergleichen, die Full-HD-Desktopdarstellung prüfen und jede
aktuell referenzierte Vergleichsgrafik auf erfolgreiche Bildantwort prüfen.

Ergebnis der Visierkorrektur vor der Vier-Pose-Erweiterung: **2 Python-Tests
und 4 Renderauflösungstests bestanden**, Produktionsbuild erfolgreich. Das
Frontsprite wurde gegen den vorherigen `main`-Stand auf unveränderten
Alphakanal, Torso und Stiefel geprüft. Der 1920×1080-Labor-Screenshot zeigte
die verhüllte Figur im Dungeon. Nach der letzten Erweiterung laufen zusätzlich
zwei Tests für vier transparente Posen und fehlende Hauttöne im Visier. Die
neue 4-Blickrichtungen-Ansicht ist noch einmal in der App abzunehmen.

Der Typecheck war bereits vor dieser Anpassung durch 101 Fehler in der
unveränderten Leviathan-Arena blockiert. Build-Erfolg bedeutet nicht, dass
diese Typfehler behoben wurden.

Vor einer echten Spielintegration fehlen noch:

- Abnahme am echten Full-HD-/4K-Bildschirm und Messung der 4K-Leistung.
- Präziser Abgleich neuer Raumgrenzen mit Türen, Kollisionen und Interaktionen.
  Referenzbilder und strenge Prompts garantieren keine identische Geometrie.
- Konsistente effektive Pixelgröße: große PNG-Abmessungen allein beweisen
  keine feinere Pixel-Art. Im tatsächlichen Figurenmaßstab beurteilen.
- Sämtliche Blickrichtungen, Animationen und Gegner-/Schadenszustände.
- Integration in den echten Renderer inklusive Y-Sortierung, Schatten und
  bestehenden Rig-Systemen; die bisherigen Standbilder sind kein Ersatz.

Keine Änderungen an Saves, Firebase oder Hosting wurden dafür benötigt.
GitHub `main` wird auf ausdrücklichen Auftrag gepusht; der Vercel-Status
wird nicht aus dem Push-Erfolg abgeleitet.
