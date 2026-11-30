# STARLIGHTER — aktuelle Übergabe

## Status

Der Nutzer hat den bisherigen Spielstand als `V1` archivieren lassen und die
neue technische/visuelle Spezifikation vollständig übermittelt. Die Vorbereitung
ist abgeschlossen, sobald das leere Grundgerüst und die neuen Quelldokumente
liegen. **Die eigentliche Spielentwicklung beginnt erst nach einem neuen
Startskript beziehungsweise einer ausdrücklichen Startanweisung des Nutzers.**

## Pfade

- Neues Projekt: `artifacts/starlighter/`
- Master-Spezifikation: `artifacts/starlighter/docs/STARLIGHTER_MASTER_SPEC.md`
- Kapitäns-Palette: `artifacts/starlighter/data/palettes/captain.json`
- Sprite-/Hintergrund-Pipeline: `artifacts/starlighter/scripts/pixelize_sheet.py`
- Archivübersicht: `V1/README.md`
- Bisherige App und Dokumentation: `V1/starlighter/`
- Importierter ursprünglicher Stand: `V1/migration-backup/`
- Alte Projektübergaben: `V1/project-guides/`
- Frühere generierte Studien: `V1/generated-artifacts/` (groß, lokal bewahrt,
  von Git und Deployment ausgeschlossen)

## Schutz der bisherigen Version

Bis die neue Version ausdrücklich freigegeben und als Ersatz konfiguriert ist,
zeigen Replit-Vorschau und Vercel weiterhin auf V1. Vercel-Produktionsdeployments
werden durch Push auf `main` ausgelöst; ohne ausdrücklichen Push-Auftrag nichts
veröffentlichen. Saves, Firebase, Spielregeln, alte Bilder und Bewertungen
bleiben im V1-Archiv unverändert.

## Ziel für die neue Version

- TypeScript + PixiJS 8 + Vite + HTML/CSS-Overlay.
- PC-first, 16:9, Fullscreen; Pixelwelt `640x360` mit ganzzahliger Skalierung.
- Render-unabhängiger 60-Hz-Core; PixiJS-Renderer in drei getrennten Ebenen.
- Alle Szenen durchgehend in 3/4-Top-Down-Perspektive.
- Kapitän vollständig versiegelt, ohne Gesicht, Haut, Augen oder Haare.
- Moonlighter ist Qualitätsreferenz, kein Kopierziel.
- Die komplette verbindliche Definition steht in der Master-Spezifikation.

## Noch nicht begonnen

- Kein Gameplay, keine Spielszene und keine Animation implementiert.
- Keine neuen Bilder generiert.
- Kein PixiJS-Spielcode installiert oder in Produktion übernommen.
- Kein GitHub-Push und kein Vercel-Deploy ausgelöst.
