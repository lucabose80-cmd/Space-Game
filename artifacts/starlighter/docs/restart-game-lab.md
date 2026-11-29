# Neue Spielumgebung unter `?hdlab`

## Ziel

`?hdlab` startet die eigenständige PC-Spielprobe für den Grafik-Neustart, keine
Vorher/Nachher-Abnahme. Die bestehende Spielgrafik, Spielstände, Story,
Spielmechanik und Vercel-Bereitstellung bleiben unberührt.

## Aktueller Spielstand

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
- **E** aktiviert die Werkstattkonsole in der Nähe. Diese lokale Probe schreibt
  nichts in den Spielstand.
- **Position zurücksetzen** setzt die Probe zurück; **Wege prüfen** zeichnet
  die derzeitigen Kollisionsflächen ein; **Vollbild** nutzt die Browser-
  Vollbildfunktion.
- Das eingeklappte **Altmaterial** nennt die bestehenden Quell- und
  Dokumentationsbereiche. Es lädt keine Vorher-/Nachher-Bilder in die neue
  Szene.

## Quellen und Trennung

- Neue aktive Spielprobe: `src/dev/restartPlayLab.ts`
- Neue Art- und Rig-Quellen: `src/dev/spaceStationArt/`
- Alte Vergleichsoberfläche: `src/dev/hdLab.ts` (bleibt als Quellmaterial im
  Repository, ist nicht mehr die Standardroute).
- Altmaterial-Index: `docs/legacy-art-archive.md`

Die neue Szene bleibt im Entwicklungs-/Testmodul. Sie wird nicht in die
Produktionsgrafik übernommen, bevor der Nutzer die gesamte Szene samt
Animation und Spielgefühl abgenommen hat. Noch nicht Bestandteil dieser
Spielprobe sind vollständige Spiellogik, Shop-Inventar, Kundschaft, Tagesablauf
oder neue Story-Events.

## Offene Abnahmefragen

Dies ist ein erster rigging- und bewegungsfähiger Startpunkt, keine vollständige
Endabnahme. Perspektive, Figurengröße, Gelenkbewegung, Laufgeschwindigkeit,
Anhalten, Reibung, tatsächliche Kollisionen, Reichtum/Lesbarkeit der Ladendetails
und die glaubwürdige Übernahme durch den Spieler müssen am PC geprüft und
iterativ abgestimmt werden. Erst nach dieser Abnahme folgen weitere Figuren,
Objekte oder Räume.
