
### 2.1.13 Kryo/Boss-Unterkante (Nachbesserung)
- Was: Restliche Kante unten in Kryo/Boss entfernt. Wie: `compose_p218_setpiece_pipes.py` gleicht die untersten 28 Zeilen der Art-Gen-Bodenfläche per maskiertem, geglättetem Offset (Deck − Gen, nur bodenähnliche Pixel) an das Deck an (Smoothstep-Rampe). Warum: Art Gen malt einen dunklen AO-Band-Schatten (Zeilen ~290–303), der als Linie sichtbar war.

### 2.1.13b Kryo-Schweben
- Was: Roboter schwebt in der Kapsel höher (8 px statt 4.5) und bleibt länger (288 statt 180 Ticks, 6 Heilschritte à 48). Wie: `CRYO_HEAL_TICKS/STEP` in `GoldenRoomSim.ts`, `hoverY` in `PixelWorldLayer.ts`. Warum: Nutzerwunsch. Tür-Glitch unten/seitlich: in der Reproduktion (Süd/West) kein eindeutiger Fehler gefunden, auf Nutzer-Video nur Türen unten/seitlich auffällig – offen.

### 2.1.13c Seitentüren (W/E) ohne Schnittkanten
- Was: Roboter wurde an der schrägen Rahmenöffnung der Seitentüren zerschnitten (Fetzen/Kante). Wie: `PixelWorldLayer.ts` – bei W/E keine Clip-Maske mehr, stattdessen weiches Ausblenden (Alpha nach x) ab 6 px vor der Wandlinie bis Türmitte (arrive: gleiche Formel rückwärts). Norden/Süden unverändert (Clip-Maske).

### 2.1.13d Südtür + Kryo-Pose
- Südtür: wie W/E weiches Ausblenden (Alpha nach y, ab 4 px vor Wandkante bis Türmitte) statt Clip-Maske (`PixelWorldLayer.ts`); Norden bleibt Maske.
- Kryo-Pose (Art Gen): `armors/captain_mk1/heal.png` (3 Frames: Ruhe / Arme hoch / Arme breit + Augen zu) via `scripts/extract_p223_heal.py captain_mk1 4` (Rohbild `assets/staging/p223/`, Referenz = hochskalierter Original-idle, damit Proportionen passen). State `heal` in `animations.json` (Fallback idle_down für andere Rüstungen, z. B. Titan noch ohne eigene Pose). Render: Frame 0 → 1 → 2 → zurück 1 → 0 über die Heilphase.

### 2.2.0 Captain-Größe in Angriffs-/Stim-Sheets ✅
- Was: `attack_light_right`, `attack_heavy_{right,down,up}`, `stim_right` auf Idle-Maßstab (Kuppel 18×16 / 17×15), Animationen 1:1 erhalten. Wie: `scripts/rescale_p224_captain.py` – weichgezeichnete ×8-Vorlage → Art Gen zeichnet jede Pose hochaufgelöst identisch nach → ein Maßstab pro Sheet über die Kuppelbreite, Median-Downsample, Idle-Palette, Lage um die Fußlinie gestreckt. Warum: Sheets waren einzeln auf eigene Höhe gerechnet (10–24 % zu klein). Schwere Angriffe rechts/unten: Zelle 80×72 + State-Anker `[0.5, 64/72]` (neues optionales Feld `anchor` je State), damit die Schwertspitze nicht abgeschnitten wird. Details: `docs/FINDING_SPRITE_GROESSE_ANGRIFFE.md`.

### 2.2.1 Playtest-Kleinigkeiten (Lift, Kippen, Geheimsturz, Schild unten)
- **Lift-Führung:** Schacht war eine flache Gitterfläche, Plattform schwebte ohne Halt. Neu `props/boss_hatch_shaft.png` per Art Gen (`scripts/extract_p226_shaft.py`): perspektivische Wände + 4 Eck-Führungsschienen genau auf den Diagonalen Öffnungsecke → tiefster Lift-Frame (die Tiefen-Frames skalieren um die Schachtmitte → Plattformecken liegen in jeder Tiefe auf den Schienen). Plattform-Rohbild neu mit 4 diagonalen Führungsschuhen (`staging/p226/platform_2.png` → `staging/p216/lift_platform_raw.png`, auf 142:112 gestreckt; `extract_p216_lift.py` bricht jetzt bei zu schmalem Rohbild ab statt mit negativem Index zu schneiden).
- **Kippen vor Lukenschluss:** neue Phase `tilt` (64 Ticks, `HATCH_TILT_TICKS`) zwischen `sink` und `close`. Plattform hält auf `LIFT_TILT_Z = 0.6` (ganz unten wäre sie zur Laufzeit zu dunkel), Ruck → Schuh reißt (t 10, Shake + Sound) → rechte Seite sackt ab (t 30..48). Vorgerenderte Kipp-Frames `props/boss_lift_tilt.png` (`scripts/extract_p227_lift_tilt.py`, Perspektiv-Transformation des hochaufgelösten Rohbilds, Median-Downsample, keine Laufzeit-Rotation). Captain (`lift_ride`) rutscht zur abgesackten Seite, wird dunkler und ist ab dem letzten Kipp-Frame weg → passt zum Absturz auf der nächsten Ebene. Warum: Nutzerwunsch, Sturz soll motiviert sein.
- **Geheimschlucht:** vorher sofortiger Raumwechsel ohne Sturz. Jetzt normaler sichtbarer Abgrund-Sturz (`pendingSecretDrop`), danach `landInSecretSubDeck()`: Unterdeck betreten, `lift_arrive`-Phasen `sink` (26 Ticks, von oben) → `getup`, kein Schaden. Test `scripts/tests/secret_fall.test.ts`.
- **Schild nach unten:** `block_down` nutzte das Idle-Sheet. Neu `armors/captain_mk1/block_down.png` (2 Frames, Arme heben → Fäuste vor dem Gesicht) per Art Gen, `scripts/extract_p225_block_down.py` (Verfahren wie Heil-Pose).
- **[E]-Prompt** verschwindet während Tür-/Luken-/Ankunftssequenzen (blieb vorher über der Luke stehen).
- Tests: `*.test.ts` ohne tsx mit dem esbuild aus `node_modules/.pnpm` bündeln und mit node starten.
- Vorschau-GIFs der neuen Animationen (Lift mit Kippen, Geheimsturz, Schild unten): `docs/preview/{lift,secret,shield}.gif` + `index.html`. Allgemeine Fallstricke: Root-`HANDOFF.md` → „Worauf man achten soll“.
