# Neue Startladen-Studie (`?newgame`)

## Zweck und Schutz des Hauptspiels

`?newgame` öffnet eine eigenständige, statische Vorschau des neuen
Astro-Barter-Startladens mit dem neuen Kapitäns-Sprite. Sie dient zur visuellen
Abnahme der beiden Motive, bevor weitere Animationen oder Spielmechanik gebaut
werden.

- Der normale Spielstart unter `/` bleibt unverändert.
- Der Vorschauzweig erstellt keinen `GameState`, lädt und speichert keine
  Spielstände und startet keine Spiel- oder Cloud-Dienste.
- `?hdlab` und `?shoppreview` bleiben deaktiviert und werden weiterhin aus der
  URL entfernt.
- Die neuen Bilder werden nicht in den produktiven Art-Loader übernommen.
- Die Vorschau zeigt nur eine Idle-Pose. Bewegung, Richtungswechsel,
  Interaktionen und Animation sind nicht Bestandteil dieses ersten Schritts.

## Bildmaterial

Die Bilder wurden einmalig mit dem gespeicherten Google-AI-Studio-Zugang und
dem Modell Gemini Nano Banana 2.1 (`gemini-nano-banana-2.1`) generiert. Der
Schlüssel wird nur für die Generierung verwendet; er ist weder im Quellcode
noch in den ausgelieferten Browser-Dateien enthalten.

- `public/art/newgame/start-shop-fullhd.webp` — 1920×1080, 16:9. Das aktuelle
  Astro-Barter-Bild diente als Referenz für Raumidentität und feste Anker. Die
  Studie behält die gemütliche Frontal-Top-Down-Ansicht und die abgerundete
  Stationsarchitektur bei. Sie ergänzt breite niedrige Präsentationsflächen
  und einen klareren Laufbereich. Der Shop ist die bescheidene, reparierte
  Anfangsstufe, nicht das spätere Luxus-Upgrade.
- `public/art/newgame/player-idle-source.png` — transparent freigestellte
  Arbeitsquelle der einzelnen Idle-Pose. Der Außenbereich wurde mit
  randgestützter Flood-Fill-Maske entfernt; die hellen Reflexe im Visier
  bleiben erhalten.
- `public/art/newgame/player-idle.png` — 128×128 Laufzeit-Zelle mit
  transparentem Rand und der Figur auf einheitlicher Fußlinie. Der Kapitän ist
  vollständig verhüllt: blickdichtes blau-türkises Visier, kein Gesicht, keine
  Augen, keine Haut und keine Haare.

Der Shop-Hintergrund wurde aus dem 2K-Generatorgebnis auf das feste 16:9-
Full-HD-Format zugeschnitten und mit Nearest-Neighbor-Skalierung normalisiert.
Das ist eine visuelle Studie im isolierten Vorschaupfad, keine Freigabe für den
produktiven Spielhintergrund.

## Aufruf und Darstellung

Den Stamm des STARLIGHTER-Artefakts mit `?newgame` öffnen. Die Szene rendert auf
einem 1920×1080-Canvas und passt die Ansicht responsiv an. **Vollbild** zeigt
die Szene so groß wie der Bildschirm erlaubt. Die Checkbox **Kapitän** blendet
das Sprite zum Vergleich mit dem leeren Raum ein oder aus. Eine dezente
Kontaktellipse verankert die Figur am Boden.

## Abnahmegrenzen

Diese Vorschau prüft nur Bildsprache, Größe, Platzierung und Stimmung. Vor
einem späteren Einbau ins eigentliche Spiel müssen zusätzlich Laufwege,
Kollisionen, Tür- und Interaktionsanker, Y-Sortierung sowie die vier
Laufrichtungen und Animationen in der echten Shop-Szene geprüft werden.
Nicht bewertete Studien gelten weiterhin nicht als freigegebene
Produktionsgrafiken.
