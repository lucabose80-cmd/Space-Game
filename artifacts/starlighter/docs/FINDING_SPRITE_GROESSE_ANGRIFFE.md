# Finding: Captain wirkt in Angriffs-Animationen kleiner (Analyse, noch nicht behoben)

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
