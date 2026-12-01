# STARLIGHTER — verbindliche Regeln für den Clean Reset

## Startfreigabe

- Lies vor jeder Aufgabe `HANDOFF.md`, `TASKS.md` und die **relevanten Abschnitte**
  der [Master-Spezifikation](artifacts/starlighter/docs/STARLIGHTER_MASTER_SPEC.md)
  (statt sie bei jeder Kleinigkeit komplett neu einzulesen). Alle Vorgaben der
  Master-Spezifikation bleiben uneingeschränkt verbindlich.
- Die bestehende App und ihre bisherigen Änderungen liegen in `V1/`.
- Bis der Nutzer ein neues Startskript beziehungsweise eine ausdrückliche
  Startanweisung sendet, **keine Gameplay-Implementierung, Szenen, Bildgenerierung
  oder Übernahme alter Grafiken in die neue Version beginnen**.
- Vercel und die bestehende Replit-Vorschau bleiben bis zur späteren Abnahme auf
  dem archivierten V1-Spiel. Nichts auf GitHub pushen oder veröffentlichen, wenn
  der Nutzer es nicht ausdrücklich verlangt.
- `V1/` ist Referenz- und Rollback-Material. Änderungen an V1 nur auf ausdrücklichen
  Auftrag.

## Technik und Plattform

- TypeScript, PixiJS 8 (WebGL2/WebGPU), Vite und HTML/CSS-UI-Overlay.
- Browser, PC zuerst; Mobilgeräte sind nachrangig.
- Natives Vollbild auf `#game-root`, striktes 16:9-Letterboxing und Umschaltung
  über `F11` sowie HUD-Button.
- `src/core/`: deterministische 60-Hz-Simulation, Kampf, Kollisionen, Wirtschaft,
  KI, Story-Flags und Save/Load. Keine Rendering-Abhängigkeiten.
- `src/render/`: PixiJS-Schichten, Y-Sortierung, Licht-Sprites, Kamera, Hit-Stop,
  Screenshake und `SpriteAnimator`.
- `src/ui/`: HTML/CSS für HUD, Fracht/Codex, Dialoge, Preis-Stepper und F9-Debugmenü.
- `data/`: Items, Waffen, Gegner, Animationen, Räume, Marktereignisse, Paletten
  und Story-Beats als JSON.

## Drei Render-Schichten — niemals vermischen

1. **Pixelwelt:** `640x360` RenderTexture (`scaleMode: 'nearest'`), intern
   ganzzahlig auf `4x` (`2560x1440`, `nearest`) vorskalieren und per
   **Sharp Bilinear** (`linear`) rand-zu-rand auf die maximal mögliche
   16:9-Fläche (`min(100vw, 100vh * 16 / 9)`) anzeigen — gestochen scharfe
   Pixel, null Flimmern, echtes Vollbild auch bei 125 %/150 % OS-Skalierung.
   Kacheln (`32x32`, `20x11` Raster, begehbarer Raum ca. `14x7` Kacheln mit
   dicken 3/4-Wänden). **Verbindliche Größen-Hierarchie:** Kapitän = `100 %`
   (`44–48 px` in `64x64`-Zelle, Slashes `96x96`), Standard-Gegner = `55–75 %`
   (`26–34 px`), Elite/Minibosse = `125–160 %` (`60–76 px`), Sektor-Hauptbosse =
   `280–400 %` (`130–192 px`). Keine Sprite-Rotation, keine schräge Skalierung
   innerhalb der `640x360`-Welt und keine gemischten Pixelgrößen.
2. **Licht und Atmosphäre:** PixiJS in nativer Display-Auflösung, dezente warme
   additive Licht-Sprites (Pylone/Türen ohne Überstrahlen), kein heller
   Lichtkreis über dem Kapitän (maximal subtiler Glow `alpha <= 0.12` hinter
   der Figur), weiche Vignette (15–20 %) und Ambient-Partikel.
3. **UI:** kompaktes Moonlighter-inspiriertes Retro-Sci-Fi-Pixel-HUD mit
   `container-type: size` + `cqw`-Skalierung synchron mit dem 16:9-Viewport
   (mind. 85–90 % der Spielfläche frei, oben Mitte im Kampf frei — Raumname
   nur 1,5 s als reiner Text ohne Rahmen). Warme helle Beige/Creme-Messing-
   Medaillons mit dunklen Icons und sauber skalierender Retro-Pixel-Font
   (`Silkscreen`) mit 2px-Schlagschatten ohne Text-Overkill.

## Verbindliche Spiel- und Qualitätsregeln

1. Moonlighter ist nur eine Referenz für Lesbarkeit und Qualität. Keine Figuren,
   Namen, Raumpläne, Logos oder Assets kopieren.
2. Der Kapitän trägt einen geschlossenen Bergungsanzug mit Messingdetails,
   kleinem Rucksack/Jetpack und blickdichtem Visier (~40–45 % der Körperhöhe,
   sehr kurze klobige Chibi-Beine). Niemals Gesicht, Augen, Haut oder Haare
   zeigen; Proportionen-Lock in allen Sheets (`64x64`-Zellen). Rüstungs-Tiers
   (`data/armors.json`) nutzen **eigenständige Sprite-Sets (`spriteSetId`)**
   unter `assets/prod/armors/<spriteSetId>/` mit echten physischen
   Silhouetten-Änderungen (sauberer Fallback auf `captain_mk1`, solange neue
   PNGs noch in Arbeit sind).
3. Durchgängige, streng orthogonale 3/4-Top-Down-Perspektive (~60 Grad) in allen
   Räumen und bei allen Props (Kisten, Vitrinen, Tische, Schiffe mit flacher
   horizontaler Vorder- und Oberkante); keine isometrische 45°-Rautenperspektive
   und keine 90-Grad-Seitenprofil-Schiffe auf Top-Down-Pads.
4. Dungeons geben niemals direkte Credits. Wert entsteht durch Reliktverkäufe,
   Aufträge/Kopfgelder und Marktereignisse.
5. **Striktes Verbot von Programmer Art:** Der Coding-Agent darf niemals
   Charaktere, Gegner oder Waffen als Vektor-/Canvas-Formen im Code erfinden.
   Neue Entitäten werden erst eingebaut, wenn echte PNG-Sprites in
   `assets/prod/` liegen. Keine dauerhaft angeklebten Code-Waffen im Idle oder
   Laufen; Kampf-VFX (`assets/prod/vfx/vfx_plasma_slash.png`,
   `vfx_gravity_cleave.png`, `vfx_energy_shield.png`) erscheinen ausschließlich
   beim Angreifen bzw. Blocken als reine PNG-Overlays (keine `PIXI.Graphics`-
   Striche oder Code-Bögen, sobald PNGs vorhanden sind).
   Simulation läuft mit 60 FPS; Pixel-Sprites mit 10–15 FPS, Angriffs-Smears
   kurz mit 18–22 FPS, gesteuert über `data/animations.json` und
   `data/weapons.json` (`[Q]`-Wechsel).
6. **Strictly Lineless Sprite-Stil & Paletten (`data/palettes/*.json`):**
   Figuren, Gegner und Props erhalten **keine** schwarzen, dunkelblauen oder
   sonstigen dunklen Außen- oder Trennlinien (keine Comic-/Sticker-Outlines).
   Formen entstehen rein über ruhige, schlichte Farbblöcke (2–3 Töne pro Material,
   wenig Mikro-Details, kein Pixel-Rauschen, kein `#000000`; dunkle Pixel nur
   gezielt als kleine Innenschatten). Böden bleiben entsättigt und leicht
   abgedunkelt für natürlichen Helligkeits-/Temperaturkontrast.
7. **Gegner-Design & KI (`artifacts/starlighter/docs/ENEMY_DESIGN_AI_GUIDELINE.md`):**
   Gegner folgen verbindlich der 4-Phasen-Kampflogik (`POSITION → TELEGRAPH`
   mit `aimLock` + Flash/Zielring/Sound-Cue → `EXECUTE` → `VULNERABLE/RECOVER`),
   den 6 Archetypen und dem modularen `data/enemies.json`-Schema inkl.
   `sfx:hit_blocked`-Feedback bei Schild/Panzerung. Treffer erzeugen
   waffenspezifischen Hit-Stop (`3–6` Frames), 100 % White-Flash und
   Screenshake. Die Spieler-Hurtbox ist 15–20 % kleiner als das Sprite.
   Boden-Gegner respektieren Bodengruben zwingend als feste Hindernisse
   (`canFlyOverPits: false`).
8. Keine überlappenden Dauer-Labels; maximal ein `[E]`-Prompt über dem nächsten
   Interaktionspunkt.
9. Ungeprüfte Rohbilder gehören nach `assets/staging/`, freigegebene Pixel-Assets
   nach `assets/prod/`. API-Schlüssel nie in Code, Prompts, Markdown oder Logs.
10. Das F9-Debugmenü bietet Szenensprung, Texel-Grid, Hitbox-/Hurtbox-Toggle,
    Licht-Layer-Toggle, Rüstungs-Umschalter (`MK-I..IV`), Gegner-Respawn,
    `+10.000 CR`, Siegel-/Kapitel-Schalter und FPS-Counter.

## Zusammenarbeit und Sicherheit

- `HANDOFF.md` ist der aktuelle Einstieg. Der vollständige frühere Stand liegt
  in `V1/project-guides/` und `V1/starlighter/`.
- Hosting bleibt Vercel. Bestehende Spielstände und das V1-Spiel werden bei der
  Vorbereitung nicht verändert.
- Google-AI-Studio-Zugangsdaten ausschließlich als sicher hinterlegte
  `GEMINI_API_KEY`-Umgebungsvariable in Offline-/Serverwerkzeugen nutzen. Nie
  Schlüsselwerte ausgeben, kopieren oder ins Browser-Bundle bringen.
- Ergebnisse, Prüfungen, offene Grenzen und Änderungen an der V1-Auslieferung
  in `HANDOFF.md` dokumentieren. Ein Push ist keine Deploy-Bestätigung.
- **Art-Referenzen (nur Stil-/Qualitäts-Referenz, nie kopieren oder bundlen):**
  Bilder/GIFs/WebPs/kleine MP4s liegen unter `references/moonlighter-art/{avif,gif,webp,mp4}/`;
  große `.mp4`-Videos (> 25 MB) liegen im GitHub-Pre-Release **`art-references`**
  (`gh release download art-references --repo lucabose80-cmd/Space-Game --dir /tmp/moonlighter-mp4`).

## Kontext- & Token-Disziplin (ohne Qualitätsverlust)

- **Gezielt lesen:** Nur benötigte Abschnitte von `STARLIGHTER_MASTER_SPEC.md`
  und betroffene Quelldateien lesen. `V1/` nur auf ausdrückliche Anfrage lesen.
- **Sinnvolles Offloading (`flash`-Subagents):** Große Test-/Typecheck-/Build-Logs
  sowie umfangreiche Codebase- oder `V1/`-Recherchen dürfen ausdrücklich an einen
  Subagenten mit Modell `flash` ausgelagert werden, damit lange Ausgaben den
  Hauptkontext nicht aufblähen. Kurze Einzelbefehle (z. B. `git status`, kurzer
  Build) direkt im Hauptagenten ausführen.
- **Qualitätsgrenze:** Architektur, Spielcode, Renderer, Refactorings und finale
  Prüfung bleiben beim Hauptmodell (kein Downgrade auf schwächere Modelle für
  Produktionscode).
- **Saubere Übergaben:** Nach jedem abgeschlossenen Paket `TASKS.md` (und bei
  Meilensteinen `HANDOFF.md`) knapp aktualisieren, damit jederzeit verlustfrei
  ein neuer Chat gestartet werden kann. Antworten knapp halten (geänderte Dateien,
  Prüfergebnis, offene Punkte).

