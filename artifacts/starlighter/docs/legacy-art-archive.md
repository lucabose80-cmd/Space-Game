# Altmaterial-Archiv: Grafik vor dem Neustart

Stand vor der neuen Spielumgebung: `cb20a3e`  
Aktive Testgrafik: `src/dev/spaceStationArt/`  
Einziger Testzugang: `?hdlab`

## Zweck

Diese Seite trennt die bisherige Grafikarbeit von der neuen, rigging-orientierten
Spielumgebung. Sie ist ein Wegweiser und ein Schutz vor versehentlichem
Austausch, keine Abnahme- oder Vergleichsoberfläche. Die bestehende Spielidee,
Story, Spielmechanik, Codebasis und Vercel-Bereitstellung bleiben erhalten.

## Was als Altmaterial gilt

- **Originale und Produktionsgrafik:** `public/art/`, einschließlich
  `public/art/sprites/`, `public/art/rooms/` und `public/art/rigs/`.
- **Bisherige Remaster, Studien und Vergleichstafeln:**
  `public/art/studies/`, einschließlich `generated/` und `props/`.
- **Bisherige Animationen und Rig-Experimente:** `public/art/rigs/` sowie
  die bisherigen Animationen in `src/assets/` und den Spiel-Szenen.
- **Raum- und Szenenlogik:** `src/scenes/`, `src/dungeon/` und `src/world/`.
- **Bewertungen, IDs und Übernahmeregeln:** `src/dev/hdAssetInventory.json`,
  `src/dev/hdReview.ts`, `docs/hd-remaster-inventory.md` sowie eine vom Nutzer
  exportierte HD-Abnahme-JSON, falls sie lokal vorliegt.
- **Bisherige gestalterische Entscheidungen und Prompt-Verlauf:**
  `docs/pc-redesign.md`, `docs/shop-fullhd.md`, `docs/art-prompts/` und
  `HANDOFF.md`.

Der Git-Verlauf hält frühere Projektstände fest. Die bestehende Materialstruktur
wird nicht in den neuen Asset-Ordner verschoben oder gelöscht; ihre aktuellen
Laufzeitpfade bleiben dadurch intakt. Dieses Inventar ist der zentrale Einstieg,
um frühere Dateien und Entscheidungen zu finden. Es ist **keine Aussage, dass
alte Einzelstudien zur neuen Gestaltung passen oder freigegeben sind**.

## Regeln für die neue Linie

1. Neue Testassets bleiben separat unter `src/dev/spaceStationArt/`;
   bestehende Produktions- und Studienpfade bleiben unverändert. Eine spätere
   Produktionsübernahme erhält erst nach Freigabe einen eigenen Assetpfad.
2. Neue Figuren und animierbare Elemente werden für eine wiederverwendbare
   2D-Rig-Pipeline gebaut. Größe, Pivot/Fußpunkt, Gelenke, Timing und
   pixelstabile Darstellung werden mit dokumentiert.
3. `?hdlab` zeigt als Standard eine eigenständige, spielbare Szene. Es wird
   nicht als Original/Remaster-Vergleich aufgebaut.
4. Das Altmaterial bleibt außerhalb der aktiven neuen Szene. Es darf erst nach
   ausdrücklicher Freigabe wieder in die Produktionsgrafik übernommen werden.
5. Vercel bleibt Hosting; in diesem Archivschritt wird nichts veröffentlicht
   oder umgestellt.

## Erster neuer Prüfpunkt

Ein heruntergekommener Laden auf einer Raumstation, vom vollständig
verhüllten Spieler übernommen. Die Bildsprache darf eine eigenständige
Space-Variante der klaren, stimmigen Moonlighter-Qualität entwickeln, ohne
Moonlighter-Assets oder konkrete Szenen zu kopieren. Keine Ladebildschirme,
Dungeons, Gegner oder Bosse in diesem ersten Schritt.
