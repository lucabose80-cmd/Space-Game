# STARLIGHTER — aktuelle Übergabe

Stand: 2026-11-29. Werkzeugneutraler Einstieg für die nächste KI/Sitzung.

## Neue Priorität: eigenständiger Grafik-Neustart

**Die folgenden älteren Abschnitte beschreiben das Altmaterial, nicht mehr die
aktive Grafiklinie.** Der Nutzer hat den vollständigen grafischen Neubeginn
bestätigt, während Idee, Story, Spielmechanik und Vercel erhalten bleiben.
`?hdlab` öffnet jetzt eine eigene spielbare Ladenprobe statt eines
Original-/Studienvergleichs. Der normale Spieleinstieg bleibt unverändert.

Einstieg für die Weiterarbeit:
- `artifacts/starlighter/docs/restart-game-lab.md` — neuer Prototyp, Grenzen und Steuerung.
- `artifacts/starlighter/docs/legacy-art-archive.md` — alter Bestand und Erhaltungsregeln.
- `artifacts/starlighter/src/dev/spaceStationArt/README.md` — neue Rig- und Bildquellen.

Das Altmaterial-Verzeichnis erfasst **973 unveränderte Bilddateien** inklusive
SHA-256-Prüfsummen: 281 Originale, 252 Studien und 440 alte Rigbilder.
Im neuen Labor können diese gesucht und einzeln betrachtet werden. Frühere
Browserbewertungen werden nur gelesen/gesichert, nicht überschrieben.

Die neue Szene ist **ein erster spielbarer Entwurf, keine grafische
Endfreigabe**. Neue Figuren benutzen keine alten Laufbilder; Gelenke und
Fußkontakte werden aus einem neuen 2D-Rig berechnet. PC, Full-HD-Ausgabe,
Flüssigkeit und Spielgefühl zuerst. Kein Ladebildschirm und keine neuen
Gegner-/Dungeon-Arbeiten nebenher. Nicht automatisch nach `main` pushen.

## Verbindliche Richtung

**Das PC-Redesign steht jetzt an Stelle 1.** Zuerst eine überzeugende und
stimmige Full-HD-Darstellung, mit dem Laden als Qualitätsmaßstab; danach
4K-Darstellung. Mobile ist nachrangig. Bereits angelegte andere Roadmap-
und historische Meilensteinthemen werden dadurch nicht automatisch beauftragt.
Moonlighter ist die Qualitätsreferenz, kein Asset zum Kopieren.

**Astronaut:** kein sichtbares Gesicht und keine sichtbare Hautfarbe.
Blickdichtes blau-türkises Visier, geschlossener Anzug und Handschuhe.
Das gilt für alle künftig neu entworfenen Posen und Animationen.

Vercel bleibt das Hosting. Lokale Saves und Firebase bleiben unverändert.
`main` ist in `vercel.json` als Vercel-Produktionsbranch aktiviert; ein Push
auf `main` löst daher automatisch ein Produktionsdeployment aus. Vor jedem
solchen Push erst den lokalen Build und die HD-Laboransicht prüfen.

## Was vorliegt

- Aktive Canvas-App: `artifacts/starlighter/`; nicht React-neu geschrieben.
- Alle HD-Grafikvergleiche und beweglichen Maßstabsproben liegen unter `/?hdlab`;
  dafür keine zusätzliche Vorschauseite anlegen. Der alte Link `/?shoppreview`
  bleibt nur als Alias bestehen und leitet intern auf
  `/?hdlab&scene=shop-player&move=1` weiter.
- Die vier Menüs des HD-Labors sind anfangs geschlossen; dadurch bekommt das
  ausgewählte Vergleichsbild zuerst möglichst viel Fläche. Beim Ein- und
  Ausklappen wird die Ansicht neu angepasst. `Einpassen` nutzt den freien
  Laborbereich, `Pixel 1:1` zeigt die sichtbare Quelle in echter
  Pixelauflösung (kombinierte Modi zentrieren alte/neue Quellen jeweils in
  ihrer echten Größe), `2×`/`4×` vergrößert zusätzlich und kann Scrollen
  erfordern. F11 schaltet den Browser in den Vollbildmodus.
  Direkter 1:1-4K-Test: `/?hdlab&scene=shop-4k&zoom=native`.
- `/?hdlab`: Originale gegen aktuelle Studien:
  Laden + Spieler, Dungeonkarte, Spielfigur, Gegner, Dungeon + Kampf,
  vier Blickrichtungen unter `/?hdlab&scene=hero-directions` und Full-HD/4K
  unter `/?hdlab&scene=shop-4k`, `/?hdlab&scene=dungeon-4k` sowie
  4K-Dungeon mit Astronaut und Gegner unter
  `/?hdlab&scene=dungeon-encounter-4k`. Weitere Full-HD-Dungeonvarianten:
  `/?hdlab&scene=dungeon-s2`, `dungeon-s3`, `dungeon-s4` und `dungeon-spiral`.
  Die Sonderraum-Auswahl enthält Heilquelle, Käfig geschlossen/geöffnet,
  Geheimabgrund und Rift-Kammer für S1–S4; direkte Beispiele:
  `/?hdlab&scene=special-spring-s1`, `special-cell-open-s1`,
  `special-secret-s1` und `special-rift-s1`.
- Full-HD-Raumgrafiken 1920×1080; Dungeonsektoren 2–4 sind unter
  `/?hdlab&scene=dungeon-s2`, `dungeon-s3` und `dungeon-s4` vergleichbar.
  Die Spiralgrafik ist als optionale Studie unter
  `/?hdlab&scene=dungeon-spiral` sichtbar, derzeit aber nicht an den Live-
  Dungeonrenderer gebunden. Transparente Figurenstudien sind auf 512×512.
  Für Heilquelle und beide Crew-Käfigzustände gibt es zwölf Full-HD-Studien.
  Geheimabgrund und Rift werden im Labor als dynamische Kompositionen gezeigt;
  Ausgangsverbindungen, sieben Kampf-Layouts und Bossarenen bleiben
  spielseitige Renderer-Logik und sind nicht als flache Karten ersetzt.
  Zusätzlich liegt eine echte 4K-Ladenstudie als 3840×2160-WebP vor; sie ist
  unter `/?hdlab&scene=shop-4k` mit der Full-HD-Version vergleichbar.
- Port-Solaris-/Raumhafenstudien sind ebenfalls ausschließlich im HD-Labor:
  `port-solaris`, `market-terrace`, `spaceport`, `port-closed-buildings`,
  `port-shop-tiers` sowie `spaceport-ships`. Drei Hintergrundstudien zeigen
  Full HD; weitere Tafeln vergleichen geschlossene Ladenfronten, alle vier
  Port-Shop-Typen (Schmiede, Medizin, Technik, Astro-Barter) auf Tier 2/3 und
  die vier Schiffstypen mit Rampen zu/offen sowie alle sechs Hafenverkehrs-
  Sprites. Bewegung auf den drei Hintergrundstudien ist nur ein visueller
  Maßstabstest ohne Kollisionen.
- `/?hdlab&scene=object-studies` vergleicht Originale und Full-HD-Studien für
  geschlossene/geöffnete Truhe, Frachtkiste und Verkaufskiste. Die neuen
  512×512-RGBA-PNGs liegen unter `artifacts/starlighter/public/art/studies/props/`;
  sie sind nicht in den Produktionsrenderer eingebunden. Vorbereitung, Tests,
  Bildfreistellung und Designvorgaben stehen in
  `artifacts/starlighter/docs/art-prompts/object-studies.md` und
  `artifacts/starlighter/docs/pc-redesign.md`.
- Vier FHD-Studien für Hauptladen und Kapitänsquartier sind über
  `/?hdlab&scene=main-shop-tier2`, `main-shop-tier3`,
  `captains-quarters-tier2` und `captains-quarters-tier3` mit den jeweiligen
  Originalen vergleichbar. Der Astronaut kann in jeder Ansicht als Maßstab
  bewegt werden; Kollisionen/Interaktionen werden nicht simuliert. Die
  Hintergrund- und Tier-Zuordnung, Raumkoordinaten sowie Generierungs- und
  Prüfschritte stehen in `artifacts/starlighter/docs/pc-redesign.md`.
- `/?hdlab&scene=loading-screen` vergleicht die bisherige Titel-Hintergrundgrafik
  mit einer 1920×1080-Ladebildstudie samt echter Text- und Balkenkomposition.
  Der echte `preloadHDArt()`-Ladevorgang zeigt sie erst nach 120 ms und blendet
  sie bei Abschluss sofort aus; es gibt keine künstliche Startverzögerung. Ein
  Fehler zeigt eine lesbare Fallback-Ansicht mit Weiterknopf. Prompt, Generator
  und Tests stehen in
  `artifacts/starlighter/docs/art-prompts/loading-screen-fullhd.txt`,
  `artifacts/starlighter/scripts/` und `artifacts/starlighter/docs/pc-redesign.md`.
- `?hdlab` besitzt jetzt ein vollständiges, durchsuchbares Asset-Inventar mit
  einklappbaren Kategorien, Original-/Studienvergleich, Quellabmessungen,
  Laufzeit-Verweisen und Runtime-Vorschauen. Es umfasst 214 Einträge:
  199 statische Produktionsquellen mit zugeordneter Remaster-Studie und
  15 prozedurale Szenen-/Animationsgruppen. 518 Gegner- und Bossdateien werden
  gezählt, aber ausdrücklich zurückgestellt; leere Arenahintergründe bleiben
  als Umgebungen enthalten.
- `?hdlab` enthält außerdem die Story-, Intro-, Befreiungs-, Upgrade-, Anflug-,
  Rückflug-, Ladenöffnungs- und Ladenschluss-Wiedergaben. Die Vorschausteuerung
  nutzt die echten Szenenrenderer, sperrt Saves und bietet Such- und
  Kategorienavigation; alle Testansichten bleiben auf `?hdlab`.
- Die neuen Remaster-Quellen liegen unter
  `artifacts/starlighter/public/art/studies/generated/` und bleiben
  Abnahmestudien im Labor. Sie ersetzen nicht automatisch alle
  Produktionshintergründe. Ausnahme: die bereits vorhandenen, blickdichten
  Astronaut-Richtungsposen und 16 Laufbilder werden von Shop, Quartier, Hub,
  Markt, Hangar und Dungeon verwendet; bei fehlenden Bildern greifen die
  bisherigen Richtungs-Sprites als Fallback.
- `python3 artifacts/starlighter/scripts/test-hdlab-inventory.py` prüft die
  199 statischen Remaster-Zuordnungen, alle 518 Zurückstellungen, 15
  Runtime-Vorschauen, Bilddateien/-auflösungen, Save-Schutz und den einzelnen
  `?hdlab`-Einstieg. Der vollständige Stand ist in
  `artifacts/starlighter/docs/hd-remaster-inventory.md` dokumentiert.

## Vollständiger Arbeitsablauf und Fortsetzung

Siehe [PC-Redesign / HD-Labor](artifacts/starlighter/docs/pc-redesign.md):
Dateiverzeichnis, Generierung, Prompt-Vorgaben, Freistellung, deterministische
Visierkorrektur, Kompositionsmaße, Prüfungen und offene Grenzen.
Zusätzliche Ladenrenderer-Details: [shop-fullhd.md](artifacts/starlighter/docs/shop-fullhd.md).

Wichtige Befehle ab Repository-Wurzel:

```sh
python3 artifacts/starlighter/scripts/seal-astronaut-study.py
python3 artifacts/starlighter/scripts/prepare-hero-directions.py --sheet generated-artifacts/hero-four-directions-raw.png
python3 artifacts/starlighter/scripts/create-hd-lab-compositions.py
node artifacts/starlighter/scripts/build-hd-inventory.mjs
python3 artifacts/starlighter/scripts/test-hdlab-inventory.py
python3 artifacts/starlighter/scripts/test-loading-screen-fullhd.py
pnpm --filter @workspace/starlighter run build
pnpm --filter @workspace/starlighter test
```

Visierkorrektur und Komposition benötigen Pillow, aber keinen API-Key.
Die Visierkorrektur ist auf das bestehende 512×512-Sprite kalibriert,
nicht auf beliebig neu generierte Figuren.

## Grenzen / nächster sinnvoller Schritt

Für die schrittweise PC-Abnahme gibt es direkt im normalen `?hdlab` ein
einklappbares Abnahmemenü mit Status, Notizen, Fortschrittszähler, Suche,
Navigation, explizitem Speicherknopf und JSON-Feedback-/Sicherungsexport.
Die JSON-Datei kann einem anderen KI-Chat übergeben werden und enthält
Motivnamen, IDs, Bildpfade, Bewertungen, Notizen und Agentenhinweise.
Die Abnahmeliste enthält 236 eindeutige Prüfpunkte statt 260 Zeilen:
24 identische Bildpaare sind über Alias-IDs zusammengeführt. Alte JSON-Dateien
und Browserbewertungen bleiben lesbar; Notizen und Herkunft bleiben bei
Konflikten erhalten, Nacharbeit hat Vorrang. Navigation und Formular zeigen
dasselbe Motiv; Suche/Filter bleiben beim Motivwechsel erhalten.
Kontextansichten zeigen Gebäude-Patches im Port, Truhen/Sockel im Raum sowie
die echten gesperrten/offenen Dungeon-Tür-Overlays. Eine echte
Türöffnungsanimation fehlt im bestehenden Renderer weiterhin; neue
Cutscene-Einzelstudien sind nicht automatisch in die Szenen integriert.
Bewertungen sind browserlokal,
nicht im Spielstand und nicht synchronisiert. Bedienung und Wiederherstellung
stehen in `artifacts/starlighter/docs/hd-remaster-inventory.md`.

Aktueller Task-12-Abnahmestand: `build-hd-inventory.mjs` erzeugt 214
Inventareinträge (199 statische Remaster-Zuordnungen und 15 prozedurale
Vorschauen); 518 Gegner-/Bossdateien sind separat zurückgestellt.
`test-hdlab-inventory.py` prüft die vollständige Zuordnung, Dateien,
Auflösungen, Szenensteuerungen, Save-Schutz und den einzelnen `?hdlab`-
Einstieg. Die Inventar- und Cutscene-Menüs, der Suchfilter und die
Runtime-Wiedergaben sind in [hd-remaster-inventory.md](artifacts/starlighter/docs/hd-remaster-inventory.md)
beschrieben.

Die PC-Redesign-Pakete für Dungeonräume, Port Solaris/Raumhafen,
Ladebildschirm, Objekte/Truhen und Laden-/Kapitänsquartier-Tierstufen sind im
aktuellen Code enthalten und auf `main`. Neue Remaster-Bilder bleiben
Abnahmestudien im Labor, bis Geometrie, Türen, Kollisionen, Interaktionspunkte,
einheitliche Pixelgröße und Figurenmaßstab geprüft und ihre Integration
beauftragt wurde. Die Astronaut-Richtungsposen/Laufbilder sind
bereits in den Produktionsrenderern eingebunden; fehlende Dateien verwenden
die alten Posen als Fallback.
Für weitere Arbeit die aktuelle Projektaufgabenliste verwenden, statt diese
historische Übergabe als neue Aufgabenreihenfolge zu behandeln.

Der aktuelle Projekt-Typecheck meldet weiterhin 6 Fehler in
`src/dungeon/bosses/leviathanArena.ts` (`never` bei Leviathan-Armen) und keine
Fehler außerhalb dieser Datei. Der Gesamt-Typecheck ist daher nicht bestanden.

Historische Dokumentation und Originalquellen bleiben unter
`.migration-backup/` erhalten. Dortige Aussagen über frühere Labor-Tabs,
feste Renderauflösung oder „noch nicht gepusht“ sind historisch, nicht
der aktuelle Arbeitsstand. Die automatische Vercel-Veröffentlichung nach
`main`-Push bitte von einem erfolgreichen externen Deployment unterscheiden;
lokaler Build und Labortest bestätigen nicht allein den Live-Status.
