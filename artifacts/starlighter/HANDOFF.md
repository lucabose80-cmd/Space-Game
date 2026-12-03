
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
