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
- `/?hdlab` ist der einzige Testeinstieg. Alle Vergleiche und beweglichen
  Maßstabsproben liegen in diesem Labor; es wird keine zusätzliche Vorschauseite
  geöffnet. Der alte Link `/?shoppreview` bleibt nur als Alias bestehen und
  leitet intern auf `/?hdlab&scene=shop-player&move=1` weiter.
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

Aktuelle Reihenfolge der beauftragten HD-Pakete: Task #8 Port Solaris und
Raumhafen, Task #10 Objekte und Truhen, Task #11 Laden-/Kapitänsquartier-
Tierbilder. Jedes Paket einzeln prüfen und auf `replit-agent` pushen. Keine
neuen Produktionsgrafiken integrieren und nicht nach `main` pushen, solange der
Nutzer es nicht beauftragt.
Vor einer späteren Integration: Raumgeometrie, Türen, Kollisionen,
Interaktionspunkte, einheitliche Pixelgröße und Figurenmaßstab prüfen.

Der Projekt-Typecheck hatte bereits vor der aktuellen Anpassung 101 Fehler
in `src/dungeon/bosses/leviathanArena.ts` (`never` bei Leviathan-Armen).
Das ist kein bestandener Gesamt-Typecheck und gehört nicht stillschweigend
als erledigt markiert.

Historische Dokumentation und Originalquellen bleiben unter
`.migration-backup/` erhalten. Dortige Aussagen über frühere Labor-Tabs,
feste Renderauflösung oder „noch nicht gepusht“ sind historisch, nicht
der aktuelle Arbeitsstand. Vercel bleibt Hosting; ein Branch-Push ist kein
Nachweis für einen neuen Vercel-Deploy.
