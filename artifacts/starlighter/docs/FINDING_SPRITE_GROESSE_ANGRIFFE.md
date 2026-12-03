# Finding: Captain wirkt in Angriffs-Animationen kleiner — ✅ umgesetzt (2.1.14a, Commit „2.2.0“)

**Befund:** Der Renderer skaliert nie (nur Spiegeln, Maßstab 1). Die Unterschiede stecken in den Sprite-Sheets (`assets/prod/armors/captain_mk1/*.png`).
Maß: Fläche der größten cremefarbenen Komponente (Helm-Kuppel, Schwert ausgeschlossen), Breite×Höhe:

| Sheet | Kuppel px | B×H |
|---|---|---|
| walk_right | ~162 | 19×16 |
| idle_right | 126 | 17×15 |
| idle_down | 108 | 17×12 |
| block_right | 130 | 17×15 |
| run_right / dash_right | ~85–115 | 16×13 |
| attack_light_* | ~100–104 | 15×13 (~20 % kleiner als idle_right, ~35 % als walk_right) |
| attack_heavy_* | ~70–92 (Frames 2–4) | 14×12 (~30–45 % kleiner; Frames 0/1 = Wind-up/Effekt) |

Zusätzlich: `walk_right` ist größer als `idle_right` (162 vs 126) – eigene Unstimmigkeit.

**Ursache:** Sheets einzeln per Art Gen erzeugt und auf eigene Höhe heruntergerechnet, ohne gemeinsamen Maßstab zur Standhöhe.

**Nutzer-Entscheidung (Playtest):** Alle Animationen gefallen so, wie sie sind (Posen, Bewegungsablauf, Timing, Schwertbögen/Effekte). **Einziges Problem ist die Größe.** Der Fix darf deshalb nur den Maßstab ändern – keine neuen Posen, keine neue Choreografie, kein neuer Stil.

**Was bleibt unverändert (verbindlich):**
- Pose und Silhouette jedes einzelnen Frames, Frame-Anzahl und Reihenfolge.
- FPS/Timings, Hitbox-Fenster und Treffer-Frames in der Kampflogik.
- Schwertbogen-/Effekt-Overlays (Form, Farbe, Lage relativ zur Hand), Zellgrößen (attack_heavy: Zellbreite 80).
- Palette (Farben des idle-Sheets).

**Was sich ändert:** Nur der Körper-Maßstab. Zielwert in allen Zuständen: Kuppel ≈ 17×15 / ~126 px (= `idle_right`), Füße auf der idle-Basislinie.

**Lösungsweg (nicht per Nearest-Neighbor hochskalieren – ungleich große Pixel, Treppen):**
1. Pro betroffenem Sheet (`attack_light_*`, `attack_heavy_*`, `run_right`, `dash_right`) jeden vorhandenen Frame groß auf Weiß als **Pose-Vorlage** an Art Gen geben, zusammen mit dem hochskalierten `idle_right` als **Größen-/Stil-Anker**. Prompt-Kern: „Diesen Frame 1:1 nachzeichnen – identische Pose, identischer Schwertbogen/Effekt –, nur Figur im Maßstab des idle-Ankers.“
2. Extraktion wie `scripts/extract_p223_heal.py` / `extract_p222_getup.py`: freistellen, **ein** gemeinsamer Maßstab pro Sheet (Stehhöhe → idle-Stehhöhe), Median-Downsample (nie hochskaliert), Palette des idle-Sheets, Füße auf idle-Basislinie, Zellgröße und Frame-Raster des alten Sheets beibehalten.
3. `walk_right` (162 px, zu groß) nicht neu zeichnen, sondern auf demselben Weg **verkleinern** (Downsample von der Art-Gen-Vorlage bzw. Median-Downsample des hochskalierten Sheets auf den idle-Maßstab).
4. Alte Sheets vor dem Überschreiben nach `assets/staging/p220_size_backup/` sichern (Rollback).

**Abnahme:**
- Pro Sheet Frame-für-Frame-Vergleich alt/neu nebeneinander (Kontaktbogen): Pose, Bogen, Timing sichtbar identisch.
- Kuppel-Messung (gleiches Skript wie oben) in allen Sheets 17×15 ±1 px bzw. 126 ±10 px.
- Im Spiel: Wechsel idle → walk → angriff leicht/schwer → block → dash ohne sichtbares „Pumpen“ der Figur; Füße springen nicht.
- `pnpm --filter @workspace/starlighter run build` grün.

## Umsetzung (2.1.14a) ✅

**Nachmessung mit korrekten Zellbreiten** (`attack_heavy_down/up` haben 80er-Zellen) und Kuppelbreite statt Fläche:
zu klein waren `attack_heavy_right/down/up` (14,5–15,5 statt 17–18 px), `attack_light_right` und `stim_right` (16 statt 18 px).
walk/step/dash/block/getup lagen innerhalb ±1 px und bleiben unverändert.

**Skript:** `scripts/rescale_p224_captain.py` (`prep` / `extract <sheet> <rohbild>` / `measure`), Rohbilder in `assets/staging/p224/` (gitignored), Originale in `assets/staging/p224/backup/`.
1. `prep`: Original-Frames ×8 als Raster auf Weiß, dann **weichgezeichnet** (Gauß 5) → `<sheet>_soft.png`.
   *Warum weich:* Mit der scharfen Pixelvorlage hat Art Gen nur das grobe Raster abgemalt (Herunterrechnen wäre verstecktes Hochskalieren); mit dem ersten Prompt inkl. Idle-Anker hat es zusätzlich Schlag-Effekte erfunden.
2. Art Gen (`gemini-3-pro-image-preview`, nur die weiche Vorlage als Referenz): „Bildbearbeitung, als scharfe hochaufgelöste Sprite-Illustration (keine Pixel-Art) neu zeichnen, alles identisch: Raster, Pose, Füße, Schwertwinkel, Bögen nur wo vorhanden, Mimik“. Je Sheet 2 Varianten, die posentreueste gewählt (light 5, stim s2, heavy_right s2, heavy_down s2, heavy_up s1).
3. `extract`: freistellen, Komponenten der Rasterzelle zuordnen, **ein** Maßstab pro Sheet = Idle-Kuppelbreite / Median-Rohbild-Kuppelbreite (nur Frames mit freier Kuppel, Seitenverhältnis ≤ 1,35), Median-Downsample, Palette = Idle + altes Sheet, Despeckle. Lage je Frame = Original-Kuppelmitte, vertikal um die Idle-Fußlinie mit dem Vergrößerungsfaktor gestreckt (Hüpfer/Ducken bleiben erhalten).

**Ergebnis:** Kuppel jetzt 18×16 (rechts) bzw. 17×15 (unten/oben) wie Idle; Vergrößerung light/stim ×1,125, heavy_right ×1,24, heavy_down ×1,13, heavy_up ×1,10. Frame-Anzahl, Zellgrößen, FPS, Timings und Code unverändert. Build grün.
**Nachbesserung Schwertspitze:** Nach der Vergrößerung ragte die Klinge bei `attack_heavy_right` (Frames 2–4) und `attack_heavy_down` (Frames 2/3) 1–3 px unter die 64er-Zelle. Fix: diese beiden Sheets haben jetzt Zellen **80×72** (8 px Freiraum unter der Fußlinie, `PAD_BOTTOM` im Skript) und in `animations.json` einen State-Anker `[0.5, 64/72]`; `SpriteAnimator.compileClip` nutzt `stateDef.anchor ?? entityDef.anchor`. Fußlinie auf dem Bildschirm unverändert (im Browser geprüft, alle Frames rechts/links/unten/oben), nichts mehr angeschnitten.

**Prompt-Kern (Art Gen):** „Image editing task. The image is a <Raster> grid of blurry low-resolution animation frames of a small cute robot on white. Redraw it as a sharp, clean, high-resolution 2D game sprite illustration (flat cel-shaded 2–3 tones, NOT pixel art). Keep EVERYTHING exactly as in the input: same layout, identical pose, limb and foot positions, facial expression, proportions and size. <Waffe/Effekt: bleibt im selben Winkel, Bögen nur wo vorhanden>. Character: cream ivory dome helmet with brass antenna, dark display face with mint eyes, terracotta poncho, leather backpack, short dark legs. No black outline, pure white background, no shadow, no text.“
