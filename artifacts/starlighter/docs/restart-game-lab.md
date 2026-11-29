# Neue Spielumgebung unter `?hdlab`

## Ziel

`?hdlab` startet die eigenständige PC-Spielprobe für den Grafik-Neustart, keine
Vorher/Nachher-Abnahme. Die bestehende Spielgrafik, Spielstände, Story,
Spielmechanik und Vercel-Bereitstellung bleiben unberührt.

## Aktueller Prototyp

Das ist ein **technischer und gestalterischer erster Entwurf**, keine fertige
Moonlighter-Qualitätsfreigabe. Der Raum ist als bewusst grobe, neu gezeichnete
Pixel-Art-Basis angelegt. Die Ausgabe beträgt 1920×1080; die Raumgrafik basiert
auf einem mit 4× Nearest-Neighbor ausgegebenen 480×270-Artgrid, nicht auf einer
detailreichen nativen 1920×1080-Malerei. Ein großer Renderpuffer darf auch im
Neustart nicht mit finaler Detailqualität verwechselt werden.

- Eine neue 1920×1080-Pixel-Art-Szene zeigt den übernommenen,
  heruntergekommenen Laden auf Raumstation K-7. Die mittlere Laufbahn bleibt
  frei; der linke Reparatur-/Verkaufstresen, rechte Regale und Randlager bilden
  vorläufige Kollisionen.
- Der vollständig versiegelte Astronaut hat eigene Front-, Rücken- und
  Seitenansichten. Links verwendet die Seitenansicht eine horizontale Spiegelung,
  nicht eine gedrehte Frontfigur.
- Helm, Rumpf, Rucksack, Oberarm, Unterarm/Handschuh, Oberschenkel und Stiefel
  sind getrennte SVG-Rigteile mit dokumentierten Gelenk-/Fußpunkten. Gehen,
  Idle, Richtungswechsel und Interaktions-Reach werden im Canvas aus diesen
  Teilen zusammengesetzt.
- Bewegung nutzt WASD/Pfeile, beschleunigt weich und stoppt nicht abrupt.
  Diagonalbewegung ist normalisiert; die Bildrate wird im Testkopf angezeigt.
- Knie werden über einen einfachen Zweigelenk-Solver aus Fußkontakten
  berechnet; Ellbogen folgen der tatsächlichen Transformation der Oberarme.
  Idle läuft unabhängig vom Gehzyklus weiter. Live-Sterne, kleine
  Lichtschwankungen und Staub sind neue Effekte dieser Szene.
- **E** aktiviert die Werkstattkonsole in der Nähe. Diese lokale Probe schreibt
  nichts in den Spielstand.
- **Position zurücksetzen** setzt die Probe zurück; **Wege prüfen** zeichnet
  die derzeitigen Kollisionsflächen ein; **Vollbild** nutzt die Browser-
  Vollbildfunktion.
- Das eingeklappte **Altmaterial** erfasst 973 Bilder inklusive Prüfsummen:
  281 Originale, 252 Studien, 440 alte Rigbilder. Suche und Bereichsfilter
  öffnen Einzelbilder in einem Dialog unter derselben Adresse. Quellenindex
  und frühere browserlokale Bewertungen lassen sich unverändert herunterladen.
  Bewertungen werden nicht migriert oder überschrieben.

## Quellen und Trennung

- Neue aktive Spielprobe: `src/dev/restartPlayLab.ts`
- Zeitbasierte Bewegung und Kollision: `src/dev/restartMotion.ts`
- Gelenkberechnung: `src/dev/restartRig.ts`
- Neue Umgebungsanimationen: `src/dev/restartAmbience.ts`
- Archivansicht und Prüfsummen: `src/dev/restartArchive.ts`,
  `src/dev/legacyArtManifest.json`
- Neue Art- und Rig-Quellen: `src/dev/spaceStationArt/`
- Alte Vergleichsoberfläche: `src/dev/hdLab.ts` (bleibt als Quellmaterial im
  Repository, ist nicht mehr die Standardroute).
- Altmaterial-Index: `docs/legacy-art-archive.md`

Die neue Szene bleibt im Entwicklungs-/Testmodul. Sie wird nicht in die
Produktionsgrafik übernommen, bevor der Nutzer die gesamte Szene samt
Animation und Spielgefühl abgenommen hat. Noch nicht Bestandteil dieser
Spielprobe sind vollständige Spiellogik, Shop-Inventar, Kundschaft, Tagesablauf
oder neue Story-Events.

Der direkte `?hdlab`-Einstieg erstellt **keine** Instanz des alten Spiels,
lädt keine alten Spielgrafiken vor und startet keinen zweiten Spiel-Loop
hinter der neuen Szene. Es werden keine Spielstände geladen, gespeichert
oder auf die neue Szene umgestellt. Das Browserarchiv liest ausschließlich
auf Anforderung den bisherigen Bewertungsschlüssel.

## Offene Abnahmefragen

Dies ist ein erster rigging- und bewegungsfähiger Startpunkt, keine vollständige
Endabnahme. Perspektive, Figurengröße, Gelenkbewegung, Laufgeschwindigkeit,
Anhalten, Reibung, tatsächliche Kollisionen, Reichtum/Lesbarkeit der Ladendetails
und die glaubwürdige Übernahme durch den Spieler müssen am PC geprüft und
iterativ abgestimmt werden. Erst nach dieser Abnahme folgen weitere Figuren,
Objekte oder Räume.

## Prüfungen und nächste Arbeit

Die Node-Tests decken normierte Diagonalbewegung, Bremsen, Raumgrenzen,
Tresenkollision, die lokale Interaktion, Idle und Gelenkverbindungen in allen
vier Richtungen ab. Zusätzlich werden alle 973 archivierten Bilddateien gegen
ihre Prüfsummen geprüft. Ein Screenshot kann keine flüssige Animation oder
Endgeräte-Performance freigeben; eine angezeigte FPS-Zahl ist kein Benchmark.

Noch offen sind insbesondere ein weniger grober, atmosphärischerer
Ladenausbau, mehr individuelle Figurensilhouette, differenzierte
Richtungsübergänge/Korrekturposen und Feintuning der Laufzyklen am PC.
Der Entwurf darf deshalb nicht als vollständiger Abschluss des
Grafik-Neustarts oder als fertige Produktionsgrafik ausgegeben werden.
