# STARLIGHTER — verbindliche Regeln für den Clean Reset

## Startfreigabe

- Lies vor jeder Aufgabe `HANDOFF.md`, `TASKS.md` und die **relevanten Abschnitte**
  der verbindlichen Dokumente (statt sie bei jeder Kleinigkeit komplett neu einzulesen):
  - [Master-Spezifikation](artifacts/starlighter/docs/STARLIGHTER_MASTER_SPEC.md)
  - [Visuelle Referenz- & Bewegungsanalyse](artifacts/starlighter/docs/VISUAL_REFERENCE_ANALYSIS.md) (exakte `640×360`-Messungen aus 80 Art-Referenzen)
  - [System-Architektur-Blueprint](artifacts/starlighter/docs/STARLIGHTER_SYSTEMS_BLUEPRINT.md)
  - [Gegner-Design & KI-Leitlinie](artifacts/starlighter/docs/ENEMY_DESIGN_AI_GUIDELINE.md)
  Alle Vorgaben dieser Dokumente bleiben uneingeschränkt verbindlich.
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
   dicken 3/4-Wänden). **Verbindliche Größen-Hierarchie (gemessen an nativen `640x360`-Referenzen):**
   Kapitän = `100 %` (**`22–26 px` breit × `30–34 px` hoch**, `~8,5–9,5 %` der Raumhöhe,
   in `48x48`/`64x64`-Zelle mit Padding für Hiebe/Umhang, Slashes `64x64`–`96x96`),
   Kleiner Standard-Mob = `55–68 %` (**`16–22 px`**), Mittlerer Taktik-Mob = `85–100 %` (**`26–34 px`**),
   Elite/Minibosse = `135–165 %` (**`44–56 px`**), Sektor-Hauptbosse = `350–480 %` (**`115–165 px`**).
   **Striktes `1x1`-Pixelgrid:** Jeder sichtbare Sprite-Pixel entspricht exakt `1x1` Pixel
   im `640x360`-Raster (identisch zum Hintergrund — keine groben `2x2`-Fake-Blöcke, kein
   `BOX`-Weichzeichnen, keine Sprite-Rotation, keine schräge Skalierung, keine Mixels).
2. **Licht und Atmosphäre:** PixiJS in nativer Display-Auflösung, dezente warme
   additive Licht-Sprites (Pylone/Türen ohne Überstrahlen), kein heller
   Lichtkreis über dem Kapitän (maximal subtiler Glow `alpha <= 0.12` hinter
   der Figur), weiche Vignette (15–20 %) und Ambient-Partikel.
3. **UI (Echtes 4-Ecken-Moonlighter-HUD):** kompaktes Retro-Sci-Fi-Pixel-HUD mit
   `container-type: size` + `cqw`-Skalierung synchron mit dem 16:9-Viewport
   (mind. 85–90 % der Spielfläche frei; oben Mitte und unten Mitte im Standardkampf
   komplett leer — Raumname nur 1,5 s als reiner Text ohne Rahmen).
   - **Oben links:** Weicher Creme-Herz-Kreis (`#e0cdaa`, ohne dicken schwarzen Rahmen) +
     flacher Korallen-HP-Balken (`#f44f3a`) + hauchdünne Cyan-EN-Linie + schwebende Zahlen
     (`100/100`, Gold-Coin + Credits).
   - **Oben rechts:** 2–3 weiche Creme-Kreise ohne dicke Konturen (Waffe `[J]` + `[Q]`-Wechsel-Pip,
     Schild/Dash `[K]`/`[SPC]`, Stim `[R]`).
   - **Unten links:** Minimal-Minimap (`1 px` Mint-Teal + Kapitäns-Helm + `[M]`).
   - **Unten rechts:** **Fracht-Rucksack (`[I]`, `0/24`)** — entlastet oben rechts komplett.

## Verbindliche Spiel- und Qualitätsregeln

1. Moonlighter ist nur eine Referenz für Lesbarkeit und Qualität. Keine Figuren,
   Namen, Raumpläne, Logos oder Assets kopieren.
2. **Helden-Kanon (Retro-Keramik-Bergungsroboter · Variante C):** Der Kapitän
   ist ein kompakter, gemütlicher Retro-Sci-Fi-Bergungsroboter (`22 × 33–34 px`
   im `1×1`-Pixelgrid) mit **heller Creme-/Elfenbein-Keramik-Kopfkuppel** +
   kleiner Messing-Antenne als hellem Fokus-Anker oben, dunklem Display-Gesicht
   mit **2 ausdrucksstarken leuchtenden Bio-Mint-Pixel-Augen** (volle Mimik im
   Kampf & Shop), gedämpftem Terrakotta-/Rost-Ocker-Poncho, erdigem Leder-/
   Messing-Rucksack und kurzen dunklen Bot-Beinen (niemals Warnwesten-Neon-Orange).
   **Größen-Lock (2.1.14a):** Jedes Captain-Sheet hat dieselbe Kuppelbreite wie `idle_<richtung>`
   (rechts 18 px, unten/oben 17 px, ±1); Prüfung `scripts/rescale_p224_captain.py measure`,
   Vorgehen bei Korrekturen siehe `HANDOFF.md` → „Worauf man achten soll“.
   Proportionen-Lock in allen Sheets (`48x48`/`64x64`-Zellen; 8-Frame-Laufzyklus
   mit `0/-1/-2/0 px` Bob, festgenageltem Bodenschatten und 1-Frame-Rucksack-
   Follow-Through). Rüstungs-Tiers (`data/armors.json`) nutzen **eigenständige
   Sprite-Sets (`spriteSetId`)** unter `assets/prod/armors/<spriteSetId>/` mit
   echten physischen Silhouetten-Änderungen (sauberer Fallback auf `captain_mk1`,
   solange neue PNGs noch in Arbeit sind).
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
   beim Angreifen bzw. Blocken als reine **matte Flat-Pixel-PNG-Overlays** (`1–2`
   explosive Smear-Frames in 2–3 Tönen, kein Neon-Airbrush).
   Simulation läuft mit 60 FPS; Pixel-Sprites mit 10–15 FPS, Angriffs-Smears
   kurz mit 18–22 FPS, gesteuert über `data/animations.json` und
   `data/weapons.json` (`[Q]`-Wechsel).
6. **Moonlighter Soft-Lineless Sprite-Stil & Paletten (`data/palettes/*.json`):**
   Beleuchtete Oberkanten von Figuren, Gegnern und Props sind **100 % lineless**
   (keine schwarzen oder dunklen Comic-/Sticker-Außenlinien um die gesamte Silhouette).
   Dunkle Pixel sitzen nur gezielt als feine `1 px`-Innenschatten in Vertiefungen
   (unter Helm, Armen, Rucksack, Schuhen) in warmem Dunkelbraun/Pflaume (`#281e22`,
   niemals `#000000`). Formen entstehen über ruhige 2–3-Ton-Farbblöcke mit Hue-Shifting
   und `>= 30 %` Helligkeitsabstand zum ruhigen Boden (`Luma ~52–58`).
7. **Gegner-Design & KI (`artifacts/starlighter/docs/ENEMY_DESIGN_AI_GUIDELINE.md`):**
   Gegner folgen verbindlich der 4-Phasen-Kampflogik (`POSITION → TELEGRAPH`
   mit `aimLock` + Flash/Zielring/Ziellinie/Sound-Cue → `EXECUTE` → `VULNERABLE/RECOVER`),
   den Archetypen und dem modularen `data/enemies.json`-Schema inkl.
   `sfx:hit_blocked`-Feedback bei Schild/Panzerung. Treffer erzeugen
   waffenspezifischen Hit-Stop (`3–6` Frames), **2-stufigen Impact-Punch**
   (Signalrot-Flash / Bosse Weiß-Rosa → Rot + flache weiße Pixel-Impact-Wolke +
   expandierender weißer Pixel-Schockwellen-Ring) und Screenshake (skalierbar bis `0 %`).
   Besiegte Gegner zerplatzen in `3–5` helle Pixel-Rauchwölkchen statt Alpha-Fade.
   Die Spieler-Hurtbox ist 15–20 % kleiner als das Sprite. Boden-Gegner respektieren
   Bodengruben zwingend als feste Hindernisse (`canFlyOverPits: false`).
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
  (`gh release download art-references --repo lucabose80-cmd/Space-Game --dir /tmp/moonlighter-mp4`;
  in Claude-Code-Cloud-Sessions geht das nicht (GraphQL) → REST-Variante siehe
  `artifacts/starlighter/docs/PAKET_2_1_3_RAUM_INTEGRATION.md`, Abschnitt „Hinweis Referenz-Download“).
- **Bestandsschutz für abgenommene Grafik:** Vom Nutzer abgenommene Deck-, Wand- und Tür-Grafik
  nicht eigenmächtig neu erzeugen oder ersetzen. Kritik wird gezielt an den genannten Pixeln
  nachgebessert. Ein Neuerzeugen ist nur erlaubt, wenn der Nutzer es ausdrücklich anordnet; dann
  gelten die Integrationsregeln aus `PAKET_2_1_3_RAUM_INTEGRATION.md` (kein Sticker-Look).
  Anlass: 2.2-T1, Schott B wirkte wie ein Sticker und wurde zurückgenommen.
- **Re-Analyse-Regel:** Die vorhandene Analyse (`VISUAL_REFERENCE_ANALYSIS.md`) ist die
  Standardgrundlage; keine unnötige Neuanalyse. Bei Unschlüssigkeit oder wenn neue Infos
  nötig sind, das Referenzmaterial **erneut analysieren**. Dafür **bevorzugt auf die
  Pre-Release-Daten `art-references` zugreifen**: Dort liegen alle Referenzen vollständig
  als Animationen vor, im Repo (`references/`) teils nur als Einzelbild bzw. fehlerhaft.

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

