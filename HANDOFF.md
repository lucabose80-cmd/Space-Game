# STARLIGHTER — aktuelle Übergabe

## Status

**Stufe 0 (Fundament)** und **Stufe 1 (Golden Room — Sektor 1 Frachtdeck)** sind
im neuen Clean-Reset-Projekt unter `artifacts/starlighter/` vollständig
implementiert und kompiliert (`tsc --noEmit && vite build` grün, 0 Fehler).
`V1/` sowie die bestehende Vercel-/Replit-Auslieferung blieben unberührt.

## Pfade

- Neues Projekt: `artifacts/starlighter/`
- Master-Spezifikation: `artifacts/starlighter/docs/STARLIGHTER_MASTER_SPEC.md`
- Paletten & Vorschau: `artifacts/starlighter/data/palettes/{captain.json,sector1_corvette.json,preview.html}`
- Daten-Manifeste: `artifacts/starlighter/data/{animations.json,enemies.json,items.json,weapons.json}`
- Core (60 Hz, renderfrei): `artifacts/starlighter/src/core/{EventBus.ts,FixedStepLoop.ts,types.ts,GoldenRoomSim.ts}`
- 3-Schichten-Renderer & Audio: `artifacts/starlighter/src/render/{PixiApp.ts,PixelWorldLayer.ts,LightLayer.ts,SpriteAnimator.ts,PlaceholderAtlas.ts,AudioEngine.ts}`
- HTML-UI & Steuerung: `artifacts/starlighter/src/ui/{styles.css,HudController.ts,InputController.ts}`
- Szene & Einstieg: `artifacts/starlighter/src/scenes/GoldenRoomScene.ts`, `artifacts/starlighter/src/main.ts`
- Sprite-/Hintergrund-Pipeline: `artifacts/starlighter/scripts/pixelize_sheet.py`
- Archivübersicht: `V1/README.md`

## Schutz der bisherigen Version & Vercel-Auslieferung

Auf ausdrücklichen Nutzerauftrag wurde `vercel.json` am 2026-12-01 auf den neuen
Clean-Reset-Build (`@workspace/starlighter` → `artifacts/starlighter/dist/public`)
umgestellt, damit der Golden Room direkt über Vercel getestet werden kann.
`V1/` selbst (Code, Saves, Firebase, alte Bilder und Dokumentation) bleibt als
unverändertes Archiv und Rollback-Material erhalten.

## Aktueller Stand (Stufe 0 + Stufe 1)

- 3-Schichten-Renderer aktiv: `640x360` `RenderTexture` (`nearest`, Integer-Scaling `3x/4x/6x`, 16:9-Letterboxing, Runtime-Pixel-Audit `Rotation 0` / `Mixels 0`), native Display-Licht-Schicht (additive Licht-Sprites + Sporen-Partikel) und scharfes HTML/CSS-HUD inkl. `F11`/Button-Vollbild und `F9`-Debug-Panel.
- Spielbarer Golden Room (Sektor 1 Frachtdeck): 2 Bodengruben, 4 dynamische Türrahmen, anonymer Kapitän (4 Richtungen, Thruster-Dash mit 0,20 s i-Frames, 3-Hit-Plasma-Klinge mit 140 ms Buffer & 64×64 Smear-Overlay, Energieschild & Perfekt-Parade), Korvetten-Pirscher (Telegraph + Flash + Audio-Cue + Projektil/Nahkampf), 2 zerstörbare Frachtkisten mit Relikt-Bogen & Magnet-Pickup, 3-Frame Hit-Stop, 100 % White-Flash, exponentieller Screenshake und WebAudio-SFX.
- `pnpm --filter @workspace/starlighter build` (`tsc -p tsconfig.json --noEmit && vite build`) erfolgreich geprüft.

## Nächster Schritt

- Vollbild-Sichtprüfung des Golden Rooms und schrittweiser Austausch der Platzhalter-Sheets durch echte Google-AI-Studio-Sheets in `assets/prod/` über `data/animations.json`.
- Erst nach Abnahme von Stufe 1 weiter mit Stufe 2 (Prozeduraler Sektor 1).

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
