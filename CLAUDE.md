# STARLIGHTER — Verbindlicher Einstieg für Claude Code & alle Agenten

Lies vor jeder Aufgabe **zwingend** zuerst die folgenden Dateien (in dieser Reihenfolge):

1. **[AGENTS.md](AGENTS.md)** — Alle verbindlichen Projekt-, Render-, Stil-, Sicherheits- und Zusammenarbeitsregeln (uneingeschränkt bindend).
2. **[HANDOFF.md](HANDOFF.md)** — Aktueller Projektstand, umgesetzte Pakete (Was, Wie & Warum), V7-Asset-Rezept und verbindliche Architektur-Muster (inkl. Spezialraum-Splicing, Kavität-geclippte Türen, 1:1-Kammer-Interaktionen, Union-Masken-Schluchten & Debris).
3. **[TASKS.md](TASKS.md)** — Abgeschlossene Stufen (`0`, `1`, `2.1–2.1.14`), laufendes Paket `2.2` (A1–A2f, T1 erledigt; A3–A5, B, C offen), dann `2.3`, Stufen `3–5`.

## Verbindliche Spezifikationen & Referenz-Analysen (gezielt benötigte Abschnitte lesen)

- **[Master-Spezifikation](artifacts/starlighter/docs/STARLIGHTER_MASTER_SPEC.md)** — Komplettes Game-Design, Helden-Kanon (Variante C · Retro-Keramik-Bergungsroboter), 3 Render-Schichten, 4-Ecken-HUD, Wirtschaft, Sektoren & Story.
- **[Paket 2.2 Gegner, Anomalien, Gadgets (laufend)](artifacts/starlighter/docs/PAKET_2_2_GEGNER_ANOMALIEN_GADGETS.md)** — Archetypen-Roster, Spinne (A2–A2f), Türen-Nachbesserung (T1), Plan für Anomalien & Gadgets.
- **[Paket 2.1.9 Playtest-Fixes](artifacts/starlighter/docs/PAKET_2_1_9_PLAYTEST_FIXES.md)** — Ankunft auf Landeplattform-Insel mit Beam-Animation, Schnittkanten-Fix, neue Abgrund-Layouts.
- **[Paket 2.1.7 Playtest-Fixes (abgeschlossen)](artifacts/starlighter/docs/PAKET_2_1_7_PLAYTEST_FIXES.md)** — Roboter-Clip in Türen + W/E-Mittelplatte, Rohrnetz als ein Art-Gen-Bild (Enden in mitgemalten Bodenschächten), Lift bis Lukenschluss + Ankunftsdeck auf neuer Ebene.
- **[Paket 2.1.6 Playtest-Fixes (abgeschlossen)](artifacts/starlighter/docs/PAKET_2_1_6_PLAYTEST_FIXES.md)** — Truhe (Moonlighter-Bauweise), Rohrenden in echten Rosten + Schadensanzeigen, Lift aus der Tiefe, Türen per Art-Gen auf dem Deck.
- **[Paket 2.1.5 Integrations-Fixes (abgeschlossen)](artifacts/starlighter/docs/PAKET_2_1_5_INTEGRATION_FIXES.md)** — Teilpakete A–G (Decals raus, Rohr-Enden, Kiste, Türen als Wandsegmente, Boss-Lift, Trümmer, Geheimschlucht).
- **[Paket 2.1.4 Playtest-Fixes (abgeschlossen)](artifacts/starlighter/docs/PAKET_2_1_4_PLAYTEST_FIXES.md)** — Teilpakete A–J mit Ursachen, Dateien & Abnahmekriterien.
- **[Paket 2.1.3 Raum-Integration](artifacts/starlighter/docs/PAKET_2_1_3_RAUM_INTEGRATION.md)** — Ursachen/Lösungen gegen den „Sticker“-Look (Tönung, Wand-AO, Spezialdecks, Props); verbindliche Regeln für alle neuen Räume/Props.
- **[Visuelle Referenz- & Bewegungsanalyse](artifacts/starlighter/docs/VISUAL_REFERENCE_ANALYSIS.md)** — Exakte `640×360`-Pixelmessungen, Größen-Hierarchie, Animations-FPS, Schritt/Sprint/Roll-Gesetze und Stil-Regeln aus 80 analysierten Art-Referenzen (54 animierte Clips + 3 native `640×360` MP4s).
- **[System-Architektur-Blueprint](artifacts/starlighter/docs/STARLIGHTER_SYSTEMS_BLUEPRINT.md)** — 9-Layer-Architektur, Weapon-Swap (`[Q]`), 4 Kollisions-Fixes, BFS-Dungeon-Invarianten, Festkomma-5-Stufen-Preis-Engine, Fracht-Anomalien & Dual-Input.
- **[Gegner-Design & KI-Leitlinie](artifacts/starlighter/docs/ENEMY_DESIGN_AI_GUIDELINE.md)** — 9 Gegner-Archetypen, 4-Phasen-Kampflogik (`POSITION → TELEGRAPH → EXECUTE → RECOVER`), Hit-Stop, 2-stufiger Impact-Punch & `sfx:hit_blocked`.

## Kurzer Sicherheits- & Qualitäts-Check

- **`V1/` niemals verändern** (nur Archiv & Rollback).
- **Niemals auf GitHub pushen**, wenn der Nutzer es nicht ausdrücklich verlangt.
- **Kein Programmer Art:** Figuren, Gegner, Waffen, Props und Raum-Decks sind echte `1×1`-Pixel-Art-PNGs unter `artifacts/starlighter/assets/prod/` (generiert über `artifacts/starlighter/scripts/gen_asset.py` mit Stil-Ankern aus `artifacts/starlighter/assets/refs/` + `scripts/extract_v7_prod.py`).
- **Art-Referenzen (nur Stil-Referenz, nie kopieren oder bundlen):** `references/moonlighter-art/` sowie GitHub-Pre-Release `art-references`. Bei Unschlüssigkeit/neuem Infobedarf Referenzen erneut analysieren und dafür bevorzugt den Pre-Release nutzen (dort vollständige Animationen; im Repo teils nur Einzelbild/fehlerhaft). Sonst die vorhandene Analyse nutzen.
- **Build & Prüfung:** `pnpm --filter @workspace/starlighter run build` (`tsc --noEmit && vite build`).
- **Nach jedem Paket:** `TASKS.md` und `HANDOFF.md` knapp aktualisieren (Was, Wie, Warum).
