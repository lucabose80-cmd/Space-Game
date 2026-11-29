# Altmaterial-Archiv: Originalgrafiken und Remaster-Studien

Ausgangsstand: `cb20a3e`
**Das Labor ist nicht mehr über `?hdlab` erreichbar.**

## Zweck

Diese Seite hält bisherige Originalgrafiken, Remaster, Studien und
Bewertungsdaten auffindbar. Der abgelehnte Neustart-Prototyp wird nicht mehr
gestartet. Nutzerbewertungen und die vorhandenen Bilddateien bleiben erhalten;
es wird nichts automatisch gelöscht oder überschrieben.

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

## Aktueller Laufzeitstand

1. `?hdlab` und der alte `?shoppreview`-Alias starten kein Labor mehr. Beide
   Parameter werden beim App-Start entfernt; das normale Spiel startet.
2. Die Spielfigur lädt wieder `public/art/sprites/hero_down.png`,
   `hero_up.png` und `hero_right.png`. Links wird aus dem ursprünglichen
   rechten Sprite gespiegelt. Die HD-Studien und Remaster-Laufbilder werden
   nicht mehr als Spielerquelle geladen.
3. Die alte Vergleichsoberfläche und die Abnahmefunktionen bleiben als
   Quellarchiv im Projekt, sind aber nicht in den aktiven Spielstart
   eingebunden. Der verworfene neue Prototyp samt eigens dafür erzeugten
   Bildern und Rig-Dateien wurde entfernt. Der lokale Bewertungsschlüssel wird
   nicht verändert.
4. Alle übrigen Produktionsgrafiken, Spielstände und das Vercel-Hosting bleiben
   von dieser Änderung unberührt.

## Wiederherstellung der Spielerfigur

Die vorhandenen Original-Sprites in `public/art/sprites/` bleiben bestehen und
werden wieder für alle Szenen verwendet. Studienbilder in `public/art/studies/`
bleiben zur späteren Referenz erhalten, sind aber keine aktiven
Spieleranimationen.
