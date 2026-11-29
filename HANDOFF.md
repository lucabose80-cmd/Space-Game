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
  `/?shoppreview`. Dort kann zwischen Originalfigur und neuer Vier-Pose-Studie
  sowie dem vier-Frame-Laufzyklus umgeschaltet werden. Mit
  `/?shoppreview&geometry=1` lassen sich Laufbereich, Hindernisse und
  Interaktionsorte einblenden. Save-locked, ohne Laden
  vorhandener Spielstände. Für einen festen 4K-Renderpuffer auf Desktop:
  `/?shoppreview&resolution=4k`; die Weltkoordinaten bleiben gleich.
  `/?shoppreview&walk=1` startet den Laufzyklus direkt.
- `/?hdlab`: ausschließlich Originale gegen aktuelle Studien:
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
  Zusätzlich liegt eine echte 4K-Ladenstudie als 3840×2160-WebP vor; sie kann
  mit `/?shoppreview&background=4k&resolution=4k&geometry=1` gegen die
  existierenden Laden-Laufwege geprüft werden.
- Vier Astronaut-Posen (vorn, Rücken, Profil links/rechts) mit blickdichtem
  Visier und geschlossenen Handschuhen sowie vier-frame Laufzyklen. Die Profile
  sind nach Blickrichtung benannt; links wird aus dem geprüften rechten Profil
  gespiegelt.
- Der Laufzyklus ist nur in der save-locked Laden-Vorschau aktivierbar.
  Produktionsfiguren und Produktionsraumgrafiken wurden nicht ersetzt.
  Das ist noch kein spielbarer Grafikumbau.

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
pnpm --filter @workspace/starlighter run build
pnpm --filter @workspace/starlighter test
```

Visierkorrektur und Komposition benötigen Pillow, aber keinen API-Key.
Die Visierkorrektur ist auf das bestehende 512×512-Sprite kalibriert,
nicht auf beliebig neu generierte Figuren.

## Grenzen / nächster sinnvoller Schritt

Prüfstand vor der Vier-Pose-Erweiterung: 2 Visier- und 4 Auflösungstests
bestanden, Vite-Produktionsbuild erfolgreich. Letzte Erweiterung ergänzte
zwei Tests für transparente Vierer-Posen und fehlende Hauttöne im Visier.
Die Verhüllung wurde auf allen vier Ansichten visuell geprüft.
Die erneute Vollprüfung steht am Ende der aktuellen Arbeit.

Als Nächstes die vier Posen am PC abnehmen und auf gleichbleibende Figur,
vollständig verdecktes Gesicht und saubere Profile prüfen. Danach gezielt
Rückmeldung zum PC-Redesign aufnehmen; keine ungefragten Features anfangen.
Vor einer Integration ins Spiel:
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
