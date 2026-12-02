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

**Lösungsvorschlag (nicht hochskalieren!):** Angriffs-Sheets (leicht/schwer, ggf. run/dash, ggf. walk_right angleichen) mit Art Gen neu erzeugen, Referenz = hochskalierter Original-idle auf Weiß (siehe `scripts/extract_p223_heal.py` / `extract_p222_getup.py`: ein gemeinsamer Maßstab, Median-Downsample, Palette des idle-Sheets, Füße auf idle-Basislinie). Zielwert: Kuppel ≈ 17×15 / ~126 px in allen Zuständen. Schwertbogen/Effekt-Overlays beachten (attack_heavy: Zellbreite 80).
