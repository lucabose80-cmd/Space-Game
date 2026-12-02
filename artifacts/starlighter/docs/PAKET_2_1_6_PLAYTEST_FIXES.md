# Paket 2.1.6 – Playtest-Fixes nach 2.1.5 (Truhe, Rohre + Schaden, Lift, Türen)

> **STATUS: UMGESETZT.** Details (Was/Wie/Warum) in `HANDOFF.md` → „2.1.6“.

Grundregel bleibt: **Pixel aus dem Raum selbst oder Art-Gen auf den echten Ausschnitt.** Keine prozeduralen Platten,
keine Laufzeit-Skalierung, kein Drübermalen.

| # | Befund (Playtest 2.1.5) | Ursache | Lösung | Dateien |
|---|---|---|---|---|
| A | Truhe zu und offen „maximal komisch“, offen nur „blaues Oval“ | 2.1.5 hat die 2.1.3-Silhouette per Skript gestaucht, Innenraum = Mint-Ellipse | Art-Gen nach Moonlighter-Bauweise (steile Draufsicht, Deckel dominiert, Messing-Endbänder, Schloss vorne; offen = Deckel nach hinten geklappt, dunkler Innenraum mit angedeuteter Rückwand, kein Leuchten). Ein Downsample-Faktor für alle Zustände, k-Means → Projektpalette. 10 Frames (zu, 2× Anticipation, 2× Spalt, 2× Überschwinger, 3× offen), Zelle 32×44 | `scripts/extract_p216_crate.py`, `v7_crate_sector1.png`, `animations.json` |
| B | Rohre Kryo/Boss enden in „drübergemalten dünnen Dingern“; Kryo oben rechts weiter nicht verbunden; keine Schadensanzeigen | 4-px-Gitter direkt unter der Wand; Rohr endete 18 px vor der Plattform | Rohrenden tauchen in **echte Bodenroste** (9-Slice aus dem Original-Lüftungsgitter des Kryo-Raums), Fläche zur Wand = Basisdeck; ein Rohr abgerissen (Bruchkante, dunkle Öffnung); Kryo-Diagonalpaar pixelgenau bis unter die Plattformkante verlängert + Flansch. Schaden: Dampf am Bruch, hängende Kabel mit Funken, flackernde Wandlampe (Kryo + Boss) | `scripts/fix_p216_pipe_ends.py`, `scripts/gen_p216_damage_fx.py`, `data/room_damage_fx.json`, `PixelWorldLayer.drawDamageFx` |
| C | Lift „slidet von unten ins Bild“, fährt nicht ganz hoch (Abgrund bleibt), Abfahrt nicht in die Tiefe | 2D-Verschiebung + Crop an der Vorderkante; Plattform 115×70 < Öffnung 142×112 | **Tiefen-Frames**: Plattform füllt bündig die ganze Öffnung; in der Tiefe kleiner (Fluchtpunkt Schachtmitte) und dunkler. Roboter fährt im selben Maßstab mit (vorgerenderte `lift_ride`-Frames je Rüstung, nur verkleinert). Aufstieg 72 Ticks, Abfahrt 100 Ticks | `scripts/extract_p216_lift.py`, `boss_lift_depth.png`, `armors/*/lift_ride.png`, `GoldenRoomSim`, `PixelWorldLayer.liftDepth/liftFrame` |
| D | Seitentüren verzerrt, Türen nicht auf Pixelniveau der Wände | prozedurale glatte Platten; W/E-Platten per 2:1-Scherung | Art-Gen bemalt den **echten 64×64-Deck-Ausschnitt** je Richtung (nur die Öffnung), Downsample /16 + Versatzsuche (Fehler 4–9), nur Pixel in der Kavitätsmaske, Palette = Wandfarben. Öffnen: zwei Hälften um ganze Pixel (N/S seitlich, W/E rein senkrecht; Fuge folgt pro Spalte der Öffnungsmitte), keine Scherung | `scripts/extract_p216_doors.py`, `door_wall_*.png` |

## Abnahme
- Tests: `descend`, `blockers`, `reach`, `exit` (Lukenausstieg jetzt 192 Ticks), `door_seam.test.py`, `check_prop_integration.py` → alle OK; Build OK.
- Playwright-Strips: Truhe 0/4/6/10, Kryo/Boss vor/nach, Dampf-/Funken-Zyklen, Lift auf/ab, Türen N/S/W/E schließen.
