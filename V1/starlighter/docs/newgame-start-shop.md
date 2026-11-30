# Neue Startladen-Studie (`?newgame`)

## Zweck und Schutz des Hauptspiels

`?newgame` öffnet eine isolierte Full-HD-Animationsprobe im neuen
Astro-Barter-Startladen. Sie dient zur Abnahme von Figur, Pixelstil und Bewegung,
nicht als Ersatz des Hauptspiels.

- Der normale Spielstart unter `/` bleibt unverändert.
- Der Vorschauzweig erstellt keinen `GameState`, lädt und speichert keine
  Spielstände und startet keine Spiel- oder Cloud-Dienste.
- `?hdlab` und `?shoppreview` bleiben deaktiviert und werden weiterhin aus der
  URL entfernt.
- Die neuen Bilder werden nicht in den produktiven Art-Loader übernommen.
- Die Figur bewegt sich mit WASD/Pfeiltasten in acht Bewegungsrichtungen,
  verwendet vier gezeichnete Blickrichtungen und rollt mit Leertaste.
- Shop-Simulation, Kampf, Interaktionen und Speichern bleiben ausdrücklich außen vor.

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

Die beiden `player-idle*.png` sind **historische Einzelposen der ersten
Vorschau**. Die Animationsprobe lädt sie nicht mehr. Aktive Animationsquellen:
`public/art/newgame/animation/manifest.json` und zwölf RGBA-PNG-Streifen.

Der Shop-Hintergrund wurde aus dem 2K-Generatorgebnis auf das feste 16:9-
Full-HD-Format zugeschnitten und mit Nearest-Neighbor-Skalierung normalisiert.
Das ist eine visuelle Studie im isolierten Vorschaupfad, keine Freigabe für den
produktiven Spielhintergrund.

## Aufruf und Darstellung

Den Stamm des STARLIGHTER-Artefakts mit `?newgame` öffnen. Die Szene rendert auf
einem 1920×1080-Canvas und passt die Ansicht responsiv an. **Vollbild** zeigt
die Szene so groß wie der Bildschirm erlaubt. Die Checkbox **Kapitän** blendet
das Sprite zum Vergleich mit dem leeren Raum ein oder aus. Eine dezente
Kontaktellipse verankert die Figur am Boden. Nach einer Bedienung im Menü die
Spielfläche anklicken, um die Tastatursteuerung wieder auf die Szene zu richten.

### Animationstest

Das einklappbare Menü bietet **Steuern** und **Clip-Test**. Im Clip-Test sind
Idle/Walk/Roll und die vier Richtungen einzeln wählbar. Pause, vorige/nächste
Pose, Wiederholung sowie 0,5×/1×/1,5× Tempo erlauben eine Bild-für-Bild-Prüfung.
Eine nicht wiederholte Rolle stoppt auf ihrem letzten Bild; „Abspielen“ startet
sie erneut. Im Steuermodus wird nach der Rolle wieder zur Bewegung/Idle gewechselt.
Die neutrale Bühne ersetzt nur den Hintergrund, damit Konturen und Transparenz
leichter sichtbar sind. Tastaturzustände werden bei Fokus-/Tabverlust gelöscht.
Bei reduzierter Systembewegung bleibt Idle still und der Clip-Test startet
pausiert; bewusst ausgelöste Bewegung und Rollen bleiben möglich.

## Aktuelle Animationsvorgabe und Herkunft

Der Nutzer hat einen Screenshot mit ungefähren Moonlighter-Framezahlen als
Vorgabe geschickt. Diese Angaben sind **keine unabhängig verifizierte
Moonlighter-Spezifikation**. Für diese Probe gilt je Blickrichtung:

| Zustand | Frames | Abspielrate bei 1× |
| --- | ---: | ---: |
| Idle | 6 | 8 Bilder/s |
| Walk | 8 | 12 Bilder/s |
| Roll | 8 | 20 Bilder/s |

Vier Richtungen ergeben **88 abspielbare Bilder: 66 direkte KI-Posen und
22 gespiegelte Linksansichten**. Die Spielansicht
wird unabhängig davon über `requestAnimationFrame` aktualisiert. Mehr Render-FPS
bedeuten nicht mehr gezeichnete Frames. Es werden keine Posen durch Verdrehen,
Verzerren oder Zwischenbild-Interpolation im Renderer erzeugt. Die linken
PNG-Streifen sind bereits bei der Aufbereitung horizontal aus den Rechtsfolgen
gespiegelt; das Manifest kennzeichnet `mirrored` und `sourceDirection`.

Alle direkten Ausgangsposen stammen aus Google AI Studio/Gemini-Bildgenerierung mit
dem sicher hinterlegten `GEMINI_API_KEY`. Die Referenzbilder dienen nur als
Identitäts-/Pixelstilvorlage; keine Moonlighter-Sprites wurden ausgeschnitten.
Eine gespiegelte **Orientierungsreferenz** wurde für die erneute KI-Generierung
der linken Richtung verwendet. Auch diese KI-Anfragen lieferten überwiegend
falsche Blickrichtungen. Nach drei unterschiedlichen Ansätzen wurde nicht
weiter generiert: Die verworfenen Linksbögen bleiben archiviert, und die Probe
verwendet ausdrücklich gespiegelte Rechtsfolgen. Das ist keine Behauptung,
88 separat gezeichnete oder separat generierte Originalposen zu besitzen.
Die Google-REST-Antwort liefert Bilder in `steps[].content[]` unter
`type: model_output` / `type: image`; `output_image` ist eine SDK-Komfortfunktion.

### Reproduzierbare Offline-Pipeline

1. `python3 artifacts/starlighter/scripts/generate-newgame-animation.py --master`
   erzeugt den 6-Frame-Master. Vor weiterem Generieren auf Stil/Identität prüfen.
2. `python3 artifacts/starlighter/scripts/generate-newgame-animation.py`
   erzeugt weitere Clips mit maximal zwei gleichzeitigen Anfragen und
   begrenzten Wiederholungen bei temporären Providerfehlern. Vorhandene Quellen
   werden nicht automatisch überschrieben.
3. Richtungsfehler **visuell prüfen**: Ein textliches „links“ reicht bei einer
   rechtsorientierten Bildreferenz nicht zuverlässig. Eine eindeutige
   Referenz pro Orientierung verwenden. `--direction-guides --only ...`
   wählt vorbereitete `reference-<richtung>.png`; `--revision <archivname>`
   bewahrt ersetzte Bögen auf. Die spezielle `--prepare-direction-guides`-
   Option dokumentiert die Auswahl aus diesem Generierungslauf, ist aber kein
   universeller Profil-Extraktor. Nach einem neuen Master passende Guides neu prüfen.
4. `python3 artifacts/starlighter/scripts/prepare-newgame-animation.py`
   schneidet das 3×2-/4×2-Raster, entfernt nur außenverbundenes Weiß per
   Flood-Fill, verwendet einen einheitlichen Skalierungsfaktor je Clip und
   normalisiert auf eine gemeinsame 18-Farben-Palette ohne Dithering und
   erstellt die Linksstreifen aus den Rechtsstreifen.
5. Jede Zelle misst 48×64 logische Pixel, Fußanker `(24,60)`, Darstellung 3×
   ohne Glättung auf dem 1920×1080-Canvas. Der sichtbare Körper ist etwa
   44 Art-Pixel hoch. Die Zellen sind transparente **Animationssprites**,
   keine auf 1080 Pixel vergrößerten Einzelillustrationen.
6. Rohbögen, abgelehnte Versuche, Prompts, Referenzpfade, Provider-Belege und
   Kontaktbogen bleiben unter `generated-artifacts/newgame-animation/`.
   Dieser Ordner ist von Git und Deployment ausgeschlossen. Ausgelieferte kleine
   PNG-Streifen und das Manifest enthalten Quell-Prüfsummen und Frame-Hashes,
   aber keine Zugangsdaten. Die Rohdateien sind nicht automatisch in anderen
   Checkouts verfügbar; bei Bedarf getrennt übertragen.

Google erlaubt für diese Anfragen `3:2` bzw. `16:9`; `2:1` wurde abgelehnt.
Die Zellaufteilung richtet sich nach dem tatsächlichen Bildraster, nicht nach
einer angenommenen Generator-Pixelgröße.

### Grenzen der Probe

Die Shop-Fußpunktgrenzen und Möbel-Rechtecke in `src/dev/newgame/shopStudy.ts`
sind Näherungen für den Bewegungstest, keine übernommenen Produktionskollisionen.
Es gibt noch keine separaten Vordergrund-/Verdeckungsebenen des Ladenbildes.
Die neutral sichtbaren Clips sind daher die maßgebliche Ansicht für
Silhouetten-/Rollenprüfung; der Laden prüft zusätzlich Größe und Gesamtwirkung.
KI-generierte Sequenzen benötigen weiterhin eine künstlerische Abnahme:
gleiche Pixelgröße/Framezahl allein garantiert keine professionell gezeichnete
Bewegung. Kostüm- und Volumenkonstanz, Fußkontakt und Clip-Übergänge dürfen nicht
als automatisch freigegeben gelten.

## Technische Prüfung dieses Stands

- 23 Node-Tests bestanden: Clip-Anzahl, Raster/Transparenz, Quellenkennzeichnung,
  Animationsuhr, Roll-Ende/Wiederholung, Einzelbildschritte, diagonale Bewegung,
  Fokus-/Zeitsprung-Grundlagen und Trennung von Hauptspiel/Speicherung.
- `python3 artifacts/starlighter/scripts/verify-newgame-animation.py` prüft
  zusätzlich die tatsächlichen PNG-Pixel, Alpha, Palette, 88 unterschiedliche
  Rasterzellen, Fußlinie, Spiegelableitung und lokal vorhandene Quell-Prüfsummen.
- Der STARLIGHTER-Vite-Produktionsbuild ist erfolgreich. Die Full-HD-Ansicht
  wurde per Screenshot geprüft; dies ersetzt keine interaktive
  künstlerische Prüfung von Bewegungsfluss und Übergängen.
- Der vollständige STARLIGHTER-Typecheck ist weiterhin **nicht bestanden**:
  101 bestehende Diagnosen in `src/dungeon/bosses/leviathanArena.ts`; keine
  Diagnosen in den neuen Animationsdateien. Nicht als fehlerfreies
  Gesamtprojekt dokumentieren.

## Abnahmegrenzen

Diese Vorschau prüft Bildsprache, Größe, Platzierung, Idle, Lauf und Rolle. Vor
einem späteren Einbau ins eigentliche Spiel müssen zusätzlich Laufwege,
Kollisionen, Tür- und Interaktionsanker, Y-Sortierung sowie die vier
Laufrichtungen und Animationen in der echten Shop-Szene geprüft werden.
Nicht bewertete Studien gelten weiterhin nicht als freigegebene
Produktionsgrafiken.
