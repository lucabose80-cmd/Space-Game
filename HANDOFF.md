# STARLIGHTER — aktuelle Übergabe

## Status

**Stufe 0 (Fundament)** und **Stufe 1 (Golden Room — Sektor 1 Frachtdeck)** sind
im neuen Clean-Reset-Projekt unter `artifacts/starlighter/` vollständig
implementiert und kompiliert (`tsc --noEmit && vite build` grün, 0 Fehler).
`V1/` sowie die bestehende Vercel-/Replit-Auslieferung blieben unberührt.

## Pfade

- Neues Projekt: `artifacts/starlighter/`
- Master-Spezifikation: `artifacts/starlighter/docs/STARLIGHTER_MASTER_SPEC.md`
- Technik- & System-Blaupause (Deep-Research-Integration): `artifacts/starlighter/docs/STARLIGHTER_SYSTEMS_BLUEPRINT.md`
- Gegner-Design & KI-Guideline: `artifacts/starlighter/docs/ENEMY_DESIGN_AI_GUIDELINE.md`
- Visuelle Referenz-Analyse (80 Referenzen): `artifacts/starlighter/docs/VISUAL_REFERENCE_ANALYSIS.md`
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

## Aktueller Stand (Stufe 0 + Stufe 1 · Golden Room V6 · Stand vor Referenz-Neuanlauf)

- **Commit auf `main`:** `aaadb19` (`pnpm --filter @workspace/starlighter run build` grün, 0 Fehler).
- **Was gut funktioniert & als Basis bleibt:**
  - **Raum-Hintergrund (`assets/prod/sector1_cargo_deck_bg.png`):** Gefällt dem Nutzer weiterhin ganz okay (abgedunkelter Schiefer-Bronze-Tint `0xc2c9d4`, 3/4-Top-Down-Wände, 2 kompakte Bodengruben, gezähmtes warmes Pylon-Licht `0.16–0.18`, kein heller Glow über dem Kapitän).
  - **Engine & Architektur:** `640×360` → `4×` Nearest → **Sharp Bilinear** Rand-zu-Rand-Vollbild (`min(100vw, 100vh * 16 / 9)`), renderfreie 60-Hz-Simulation (`src/core/GoldenRoomSim.ts`, `src/core/combat.ts`), `[Q]`-Waffenwechsel (Plasma-Klinge 3f Hit-Stop + Schild `[K]` vs. Gravitations-Großklinge 6f Hit-Stop), `[F9]`-Debugmenü, eigenständige Rüstungs-Sprite-Set-Architektur (`assets/prod/armors/<spriteSetId>/`) mit Fallback auf `captain_mk1` sowie reine PNG-VFX-Pfade (`assets/prod/vfx/`).
- **Erkenntnisse & protokollierte Versuche (V1–V6 — was visuell noch NICHT überzeugt):**
  1. **Programmer-Art-Irrweg (zurückgebaut):** Dauerhaft im Code angeklebte Waffen-Linien beim Idle/Laufen (blauer Stock) und der lila Phasen-Stalker zerstörten den Pixel-Look komplett. Beide wurden komplett entfernt und das strikte Programmer-Art-Verbot verbindlich in `AGENTS.md` verankert.
  2. **Kapitän-, Rüstungs- & Gegner-Sprites (noch nicht überzeugend):** Getestet wurden mehrere Stil-Generationen über `scripts/gen_asset.py` (`gemini-3-pro-image-preview`) + `scripts/pixelize_sheet.py` (`nearest` und `box`, `64×64`):
     - Erste Entwürfe mit dunklen Outlines → zu stickerhaft/hart.
     - Chibi-Proportionen-Lock (~45 % Helm, kurze Beine) & Lineless-Versuche (`captain_chibi_*`, `crawler_chibi_*` auf 60 % / `28 px`, `prop_crate_sector1.png` orthogonal 3/4) → technisch sauber, aber künstlerisch noch nicht stimmig genug.
     - 5 neue Kampf-/VFX-/Rüstungs-Sheets (`captain_mk1/attack_light_right.png`, `captain_mk1/attack_heavy_right.png`, `captain_mk2_titan/idle_right.png`, `vfx_plasma_slash.png`, `vfx_energy_shield.png`) → technisch per 2D-Connected-Components + Flood-Fill sauber freigestellt, überzeugen im Spiel-Gesamtbild aber noch nicht.
     - **Pipeline-Beobachtung:** Ohne echtes Stil-Referenzmaterial erzeugt `gemini-3-pro-image-preview` teils Bodenlinien, vertikale Trennstriche oder doch wieder dunkle Außenkanten (z. B. bei Titan MK-II) und trifft den gewünschten Look ohne direkte Bildreferenzen nicht zuverlässig.
  3. **HUD-Iterationen (noch nachzuschärfen):** Von dunklen Rechteck-Kästen → dunklen Neon-Kreisen → warmen Creme-/Messing-Medaillons mit `Silkscreen`-Font (oben Mitte frei nach 1,5 s rahmenlosem Titel, ohne `BERGUNG MK-I`/`EN 100`-Text-Overkill). Muss beim nächsten Anlauf direkt am hochgeladenen Referenzmaterial ausgerichtet werden.
  4. **Preview-Format:** Große 2,7-MB-GIFs luden beim Nutzer nicht zuverlässig; leichtgewichtige HTML-Embeds (`<agent-embed>`) oder kompakte Standbilder/Lite-GIFs funktionieren deutlich besser.

## Nächster Schritt

- **Konzept- & Referenzfundament komplett:** Alle 80 unkomprimierten Original-Referenzen aus Release `art-references` (inkl. **54 voll animierter Clips**: 51 animierte GIFs/WebPs + 3 native `640×360` MP4s) sind Bild für Bild ausgewertet und in `VISUAL_REFERENCE_ANALYSIS.md` festgehalten: echte Größe `22×33 px` (statt `46 px`), `1×1`-Pixelgrid, Soft-Lineless + heller Helm-Fokus, 8-Frame-Lauf (`0/-1/-2/0 px` Bob + Rucksack-Follow-Through), 1–2f Flat-Pixel-Smears, 2-stufiger Rot/Weiß-Impact + Pixel-Schockwellenring + Rauchwolken-Tod, Gegner-Telegraphen und leichtes 4-Ecken-HUD (Rucksack `[I]` unten rechts).
- **Warten auf Nutzer-Freigabe** für die korrigierte Zielgröße (`30–34 px` Kapitän / `16–22 px` Standard-Mobs) & das 4-Ecken-HUD — danach gezielter **Golden-Room-V7-Sichtprototyp** (erst 1:1-Standbild mit neuem Kapitän, neuem Mob & neuem HUD auf dem bestehenden Raum-Hintergrund, bevor volle Sheets generiert werden).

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
