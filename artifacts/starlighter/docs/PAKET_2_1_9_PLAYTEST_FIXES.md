# Paket 2.1.9 – Playtest-Fixes nach 2.1.8 (Ankunft, Schnittkanten, Plattform, neue Raum-Layouts)

> **STATUS: UMGESETZT.** Details (Was/Wie/Warum) in `HANDOFF.md` → „2.1.9“.

| # | Befund | Ursache | Lösung | Dateien |
|---|---|---|---|---|
| A | Boss/Kryo: abgeschnittene Kanten (Eckstummel, Rohre) und Boden-Farbsprung im Rechteck | Original-Maschine wurde als hartes Rechteck über das Art-Gen-Bild gelegt | Pixelgleich nur noch der Kern (Kryo-Kapsel 270..372×76..240, Luken-Öffnung 246..396×124..246), Rahmen/Plattform/Stummel aus dem Art-Gen-Bild | `scripts/compose_p218_setpiece_pipes.py` (`CORE`) |
| B | Lift-Plattform zu hell gegenüber dem Raum | Sheet ohne Raumtönung | Laufzeit-Tint ×0.78 nur für die Plattform | `PixelWorldLayer` |
| C | Ankunft = Abstieg rückwärts (erst runter, dann hoch) wirkt unlogisch | Wiederverwendung der Lift-Frames | **Neuer, einzigartiger Ankunftsraum** (Ebene ≥2): Landeplattform (Art-Gen, 72×51) auf einer Insel im Abgrund, Stege zu den Türen (`landing_pad`, 8 Abgrund-Rechtecke). **Neue Animation:** Blende aus Schwarz (4 Stufen), Strahl von oben, Scanline enthüllt den Roboter von den Füßen aufwärts (ganzzahliger Textur-Crop, keine Skalierung), 96 Ticks, `exitSequence.kind='beam_arrive'`. Lift-Rückwärtsfahrt + Landedeck-Luke entfernt | `scripts/extract_p219_pad.py`, `props/landing_pad.png`, `data/room_templates.json`, `GoldenRoomSim.beginBeamArrival`, `PixelWorldLayer` |
| D | Keine einzigartigen Räume (Moonlighter: Insel im Abgrund, Plattform, Schott-Layouts) | Nur 6 Abgrund-Templates | 3 neue Templates in den Kampfraum-Pool: `void_cross` (Kreuz-Steg über 4 Abgründen), `sky_island` (Insel mit Truhe, Abgrundring, Rollsprung nötig), `slot_lanes` (acht Schlitz-Schächte, Spuren). BFS-Reachability für alle Türkombinationen geprüft | `data/room_templates.json`, `SectorGenerator` |

## Offen / Ideen
- „Schott“-Layouts (Wandsegmente als Hindernisse) brauchen echte Art-Gen-Schott-Sprites + Blocker – eigenes Paket.
- Weitere Ankunftsräume für Sektor 2+ (Landeplattform-Variante je Sektor) über dieselbe Pipeline.

## Abnahme
Tests `descend` (Landeraum, Beam-Ankunft 101 Ticks, Roboter auf der Insel), `blockers`, `reach` (150/150), `exit`, `door_seam`, `check_prop_integration`; Build OK; Playwright: Ankunftssequenz, drei neue Layouts, Boss/Kryo-Ecken.
