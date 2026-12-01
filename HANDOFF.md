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
- Daten-Manifeste: `artifacts/starlighter/data/{animations.json,armors.json,enemies.json,items.json,weapons.json}`
- Core (60 Hz, renderfrei): `artifacts/starlighter/src/core/{EventBus.ts,FixedStepLoop.ts,types.ts,combat.ts,GoldenRoomSim.ts}`
- 3-Schichten-Renderer & Audio: `artifacts/starlighter/src/render/{PixiApp.ts,PixelWorldLayer.ts,LightLayer.ts,SpriteAnimator.ts,PlaceholderAtlas.ts,AudioEngine.ts}`
- HTML-UI & Steuerung: `artifacts/starlighter/src/ui/{styles.css,HudController.ts,InputController.ts}`
- Szene & Einstieg: `artifacts/starlighter/src/scenes/GoldenRoomScene.ts`, `artifacts/starlighter/src/main.ts`
- Sprite-/Hintergrund-Pipeline: `artifacts/starlighter/scripts/pixelize_sheet.py`
- Art-Referenzen (nur Stil-/Lesbarkeits-Referenz, nie ins Bundle): `references/moonlighter-art/{avif,gif,webp,mp4}/` sowie für große `.mp4`-Videos (> 25 MB) das GitHub-Pre-Release **`art-references`** (`gh release download art-references --repo lucabose80-cmd/Space-Game --dir /tmp/moonlighter-mp4`)
- Archivübersicht: `V1/README.md`

## Schutz der bisherigen Version & Vercel-Auslieferung

Auf ausdrücklichen Nutzerauftrag wurde `vercel.json` am 2026-12-01 auf den neuen
Clean-Reset-Build (`@workspace/starlighter` → `artifacts/starlighter/dist/public`)
umgestellt, damit der Golden Room direkt über Vercel getestet werden kann.
`V1/` selbst (Code, Saves, Firebase, alte Bilder und Dokumentation) bleibt als
unverändertes Archiv und Rollback-Material erhalten.

## Aktueller Stand (Stufe 0 + Stufe 1 · Golden Room V6 · Clean Pixel-Art & Sprite-Set-Architektur)

- **Striktes Programmer-Art-Verbot (`AGENTS.md`, `PixelWorldLayer.ts`, `GoldenRoomSim.ts`):** Der lila Phasen-Stalker und der dauerhaft angeklebte Code-Waffenstock im Idle/Laufen sind komplett entfernt. Im Golden Room spawnt aktuell ausschließlich der echte Pixel-Art-Käfer (`corvette_crawler`, kompakt auf `28 px` ≈ 60 % des Kapitäns).
- **Echtes Rüstungs-Sprite-System (`data/armors.json`, `SpriteAnimator.ts`):** Umstellung von reinem Color-Swap auf eigenständige `64×64`-Sprite-Sets pro Rüstung (`assets/prod/armors/{captain_mk1,captain_mk2_titan,captain_mk3_crystal,captain_mk4_elder}/`) mit automatischem Fallback auf `captain_mk1`, solange neue PNGs noch in Arbeit sind (`[F9]` Rüstungs-Umschalter aktiv). `captain_mk2_titan/idle_right.png` (echtes Titan-Redesign) ist bereits live eingebunden.
- **Datengetriebene Kampf-Animationen & PNG-VFX (`data/animations.json`, `data/weapons.json`):** `[Q]`-Wechsel zwischen Plasma-Klinge (`captain_mk1/attack_light_right.png`, 3f Hit-Stop, Energieschild `[K]`/`RMB`) und Gravitations-Großklinge (`captain_mk1/attack_heavy_right.png`, 6f Hit-Stop). Echte PNG-Overlays live unter `assets/prod/vfx/{vfx_plasma_slash.png,vfx_energy_shield.png}` (`96×96` / `64×64`).
- **Warmes Moonlighter-HUD (`index.html`, `styles.css`, `HudController.ts`):** Oben Mitte komplett frei (Raumname nur 1,5 s als reiner Text ohne Rahmen), warme helle Creme-/Beige-Messing-Medaillons mit dunklen Icons, `Silkscreen`-Pixel-Font mit 2px-Schlagschatten, kein `BERGUNG MK-I`- oder `EN 100`-Text-Overkill.
- **Build-Status:** `pnpm --filter @workspace/starlighter run build` (`tsc --noEmit && vite build`) grün mit 0 Fehlern; auf ausdrücklichen Nutzerauftrag auf `main` gepusht.

## Nächster Schritt

- Live-Test im Browser (Waffenwechsel `[Q]`, neue Kampf-Animationen & PNG-VFX, `[F9]` Rüstung `MK-II Titan`, warmes Moonlighter-HUD), danach weitere Rüstungs-Sheets (`MK-II` Walk/Attack, `MK-III`, `MK-IV`) und `vfx_gravity_cleave.png` ergänzen.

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
