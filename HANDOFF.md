# STARLIGHTER — aktuelle Übergabe

## Status

Der Nutzer hat den bisherigen Spielstand als `V1` archivieren lassen und die
neue technische/visuelle Spezifikation vollständig übermittelt. Das leere
Grundgerüst und die neuen Quelldokumente liegen bereit.
**Die eigentliche Spielentwicklung beginnt erst nach einem neuen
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

## Prüfungen der Vorbereitung

- V1-Produktionsbuild erfolgreich; alle 23 vorhandenen Tests erfolgreich.
- Replit-Workflow neu gestartet; der bisherige Titelbildschirm ist erreichbar,
  ohne Fehler in der erfassten Browser-Konsole.
- 1.319 App-Dateien und 1.136 Importdateien gegen den vorherigen Spielstand
  verglichen: Inhalte unverändert, abgesehen von bewusst angepasstem Paketnamen
  und ausgelagerter Artefakt-Konfiguration.
- Master-Spezifikation und Python-Datei unverändert aus den Uploads übernommen.
- Python-Abhängigkeiten Pillow und NumPy sind hinterlegt. Sprite- und
  Hintergrundmodus mit synthetischen Testbildern erfolgreich ausgeführt.
- Der V1-Typcheck scheitert an 101 Meldungen zur `never`-Typinferenz in
  `src/dungeon/bosses/leviathanArena.ts`. Diese Quelldatei ist gegenüber dem
  vorherigen Stand unverändert; keine Reparatur am archivierten Gameplay
  vorgenommen. Der V1-Vite-Build funktioniert unabhängig davon.

## Hinweise vor dem späteren Start

Die gelieferten Quelldokumente wurden nicht stillschweigend korrigiert:
Die Animationsbeispiele enthalten unter anderem Idle mit 8 FPS und Dash mit
20 FPS, während die allgemeinen Regeln 10–15 FPS beziehungsweise 20–24 FPS
für Angriffs-Smears nennen. Vor Implementierung diese Abweichungen ausdrücklich
auflösen. Ebenso ist bei kleineren oder nicht ganzzahlig passenden Viewports
die genaue Integer-Scaling-/Letterbox-Regel festzulegen.

Paletten-Snapping und mehr Frames garantieren keine guten Animationen:
Richtung, Silhouette, gleichbleibender Maßstab, Fußpunkt und zeitlicher Ablauf
müssen visuell geprüft werden. Das neue Skript wurde technisch getestet,
nicht als künstlerisch abgenommene Asset-Produktion ausgewiesen.
