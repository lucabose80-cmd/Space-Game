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
   dicken 3/4-Wänden), Chibi-Figuren (`44–48 px` in `64x64`-Zelle, Slashes
   `96x96`), Gegner (`40–56 px`), Props und Bodenschatten. Keine Sprite-Rotation,
   keine schräge Skalierung innerhalb der `640x360`-Welt und keine gemischten Pixelgrößen.
2. **Licht und Atmosphäre:** PixiJS in nativer Display-Auflösung, dezente warme
   additive Licht-Sprites (Pylone/Türen ohne Überstrahlen), kein heller
   Lichtkreis über dem Kapitän (maximal subtiler Glow `alpha <= 0.12` hinter
   der Figur), weiche Vignette (15–20 %) und Ambient-Partikel.
3. **UI:** kompaktes Retro-Sci-Fi-Pixel-HUD mit harten `#141828`-Pixelrahmen
   (ohne Glas-/Web-Karten), `container-type: size` + `cqw`-Skalierung synchron
   mit dem 16:9-Viewport (mind. 85–90 % der Spielfläche frei).

## Verbindliche Spiel- und Qualitätsregeln

1. Moonlighter ist nur eine Referenz für Lesbarkeit und Qualität. Keine Figuren,
   Namen, Raumpläne, Logos oder Assets kopieren.
2. Der Kapitän trägt einen geschlossenen orange-anthrazitfarbenen Bergungsanzug
   mit Messingdetails, kleinem Rucksack/Jetpack und blickdichtem blau-türkisem
   Visier. Niemals Gesicht, Augen, Haut oder Haare zeigen.
3. Durchgängige 3/4-Top-Down-Perspektive (~60 Grad) in allen Räumen; keine
   isometrische Rautenperspektive und keine 90-Grad-Seitenprofil-Schiffe auf
   Top-Down-Pads.
4. Dungeons geben niemals direkte Credits. Wert entsteht durch Reliktverkäufe,
   Aufträge/Kopfgelder und Marktereignisse.
5. Simulation läuft mit 60 FPS; Pixel-Sprites mit 10–15 FPS, Angriffs-Smears
   kurz mit 20–24 FPS, gesteuert über `data/animations.json`. Waffen-Slashes,
   Schilde und Effekte bleiben eigene Overlay-Sprites. Keine prozeduralen
   Code-Platzhalter-Figuren im aktiven Spiel: fehlende States nutzen sauber das
   vorhandene Produktions-Sprite plus klares visuelles Feedback.
6. Paletten unter `data/palettes/*.json` folgen der Master-Spezifikation:
   weiche, materialfarbene Kanten (zartes Sel-Out / fast lineless wie in
   Moonlighter, keine dicken Cartoon-Outlines), kein `#000000`, entsättigte
   und leicht abgedunkelte Böden für natürlichen Helligkeits-/Temperaturkontrast.
7. Gegner-Angriffe erhalten Telegraphing (2–4 Frames, Flash und Sound-Cue).
   Treffer erzeugen 3 Frames/~50 ms Hit-Stop, 100 % White-Flash und Screenshake.
   Die Spieler-Hurtbox ist 15–20 % kleiner als das Sprite.
8. Keine überlappenden Dauer-Labels; maximal ein `[E]`-Prompt über dem nächsten
   Interaktionspunkt.
9. Ungeprüfte Rohbilder gehören nach `assets/staging/`, freigegebene Pixel-Assets
   nach `assets/prod/`. API-Schlüssel nie in Code, Prompts, Markdown oder Logs.
10. Das F9-Debugmenü bietet Szenensprung, Texel-Grid, Hitbox-/Hurtbox-Toggle,
    Licht-Layer-Toggle, Gegner-Respawn, `+10.000 CR`, Siegel-/Kapitel-Schalter
    und FPS-Counter.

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

