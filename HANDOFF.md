# STARLIGHTER — aktuelle Übergabe

Stand: 2026-11-29. Werkzeugneutraler Einstieg für die nächste KI/Sitzung.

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

## Was vorliegt

- Aktive Canvas-App: `artifacts/starlighter/`; nicht React-neu geschrieben.
- Full-HD-Ladenstudie mit eigener Vorschau im echten Ladenrenderer:
  `/?shoppreview`. Save-locked, ohne Laden vorhandener Spielstände.
- `/?hdlab`: ausschließlich Originale gegen aktuelle Studien:
  Laden + Spieler, Dungeonkarte, Spielfigur, Gegner, Dungeon + Kampf.
- Full-HD-Raumgrafiken 1920×1080; transparente Figurenstudien auf 512×512.
- Der neue Astronaut hat jetzt ein tatsächlich deckendes Visier statt Gesicht.
  Laden- und Dungeon-Kompositionen wurden aus diesem Sprite neu erstellt.
- Produktionsfiguren und Produktionsraumgrafiken wurden nicht ersetzt.
  Die Studie ist noch kein animierter, spielbarer Grafikumbau.

## Vollständiger Arbeitsablauf und Fortsetzung

Siehe [PC-Redesign / HD-Labor](artifacts/starlighter/docs/pc-redesign.md):
Dateiverzeichnis, Generierung, Prompt-Vorgaben, Freistellung, deterministische
Visierkorrektur, Kompositionsmaße, Prüfungen und offene Grenzen.
Zusätzliche Ladenrenderer-Details: [shop-fullhd.md](artifacts/starlighter/docs/shop-fullhd.md).

Wichtige Befehle ab Repository-Wurzel:

```sh
python3 artifacts/starlighter/scripts/seal-astronaut-study.py
python3 artifacts/starlighter/scripts/create-hd-lab-compositions.py
pnpm --filter @workspace/starlighter run build
pnpm --filter @workspace/starlighter test
```

Visierkorrektur und Komposition benötigen Pillow, aber keinen API-Key.
Die Visierkorrektur ist auf das bestehende 512×512-Sprite kalibriert,
nicht auf beliebig neu generierte Figuren.

## Grenzen / nächster sinnvoller Schritt

Prüfstand dieser Anpassung: 2 Python-Regressionstests der Verhüllung und
4 Renderauflösungstests bestanden; Vite-Produktionsbuild erfolgreich.
Full-HD-Screenshot des HD-Labors zeigt das deckende Visier auch im Raum.
Alphakanal, Torso und Stiefel wurden gegen die vorherige Version verglichen;
Dokumentationslinks sind auflösbar. Browser-/Serverlogs ohne App-Fehler.

Die nächste KI soll zuerst die visuelle Rückmeldung zum PC-Redesign aufnehmen,
nicht ungefragt neue Features anfangen. Vor einer Integration ins Spiel:
Raumgeometrie, Türen, Kollisionen, Interaktionspunkte, einheitliche Pixelgröße,
Figurenmaßstab und Animationen prüfen. 4K-Leistung ist noch nicht abgenommen.

Der Projekt-Typecheck hatte bereits vor der aktuellen Anpassung 101 Fehler
in `src/dungeon/bosses/leviathanArena.ts` (`never` bei Leviathan-Armen).
Das ist kein bestandener Gesamt-Typecheck und gehört nicht stillschweigend
als erledigt markiert.

Historische Dokumentation und Originalquellen bleiben unter
`.migration-backup/` erhalten. Dortige Aussagen über frühere Labor-Tabs,
feste Renderauflösung oder „noch nicht gepusht“ sind historisch, nicht
der aktuelle Arbeitsstand. Ein Push auf `main` ist beauftragt; der tatsächlich
beobachtete Vercel-Deploymentstatus muss separat geprüft werden.
