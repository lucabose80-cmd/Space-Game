# STARLIGHTER — Projektübergabe

STARLIGHTER wird als PC-first Retro-Sci-Fi-Action-RPG mit Reliktladen neu
aufgebaut. Vor Beginn der eigentlichen Spielumsetzung muss der Nutzer ein neues
Startskript beziehungsweise eine ausdrückliche Startanweisung senden.

## Aktueller Reset-Stand

- `V1/starlighter/` enthält das bisherige, lauffähige Spiel samt Grafiken,
  Dokumentation, Tests und Tools. `V1/migration-backup/` bewahrt den importierten
  Ausgangsstand. Beide sind Referenz/Archiv; nicht in die neue Version übernehmen,
  außer der Nutzer fordert es ausdrücklich.
- `V1/generated-artifacts/` bewahrt frühere KI- und Grafikstudien lokal auf. Der
  Ordner ist wegen der großen Rohbilder von Git und Deployment ausgeschlossen.
- `artifacts/starlighter/` ist für die neue saubere Projektstruktur vorbereitet.
  Derzeit enthält er Spezifikation, Kapitänspalette, Asset-Pipeline und leere
  Architekturordner, aber noch kein Gameplay und keine neuen Bilder.
- Bis zum neuen Startskript keine Szenen oder Spielmechanik implementieren und
  keine neuen Assets generieren.
- Vercel und die Replit-Vorschau zeigen vorerst weiterhin auf V1, damit der alte
  Stand bis zur Abnahme des Ersatzes verfügbar bleibt. Nicht pushen/veröffentlichen
  ohne ausdrücklichen Auftrag.

## Verbindliche Quellen

- Einstieg: `HANDOFF.md`
- Regeln: `AGENTS.md`
- Neue Quelle der Wahrheit: `artifacts/starlighter/docs/STARLIGHTER_MASTER_SPEC.md`
- Neue Kapitänspalette: `artifacts/starlighter/data/palettes/captain.json`
- Neue Asset-Pipeline: `artifacts/starlighter/scripts/pixelize_sheet.py`
- V1-Archivübersicht: `V1/README.md`

## Neue Zielarchitektur

- TypeScript + PixiJS 8 + Vite; HTML/CSS-Overlay.
- `src/core/` bleibt render-unabhängig; `src/render/` hält PixiJS und die drei
  strikt getrennten Ebenen; `src/ui/` enthält das scharfe Browser-UI.
- Inhalte und Animationen liegen datengetrieben in `data/*.json`.
- Pixelwelt ist `640x360`, nearest-neighbor, ganzzahlig auf 16:9 skalierbar.
- Neue Grafiken folgen `assets/staging/` → Prüfung → `assets/prod/`.
- Keine Moonlighter-Kopien; anonymer, vollständig versiegelter Kapitän.

## V1-Betrieb bis zum Neustart

- V1-Paket: `V1/starlighter/`, Name `@workspace/starlighter-v1`
- V1-Entwicklung/Build: `pnpm --filter @workspace/starlighter-v1 run dev|build`
- V1-Tests: `pnpm --filter @workspace/starlighter-v1 test`
- Managed preview workflow: `artifacts/starlighter: web`
- Vercel build/output bleiben auf V1, bis die neue Version ausdrücklich
  freigegeben und als Ersatz konfiguriert wird.

## Allgemeine Workspace-Befehle

- `pnpm run typecheck` — TypeScript-Prüfungen im Workspace
- `pnpm run build` — Workspace-Builds
- `pnpm --filter @workspace/api-server run dev` — separater API-Server

Keine Schlüssel in Quellcode, Prompts, Markdown oder Browser-Bundles speichern.
Google-AI-Studio-Aufrufe dürfen nur aus sicherer Offline-/Serverumgebung auf
`GEMINI_API_KEY` zugreifen.
