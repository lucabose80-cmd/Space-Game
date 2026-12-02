
### 2.1.13 Kryo/Boss-Unterkante (Nachbesserung)
- Was: Restliche Kante unten in Kryo/Boss entfernt. Wie: `compose_p218_setpiece_pipes.py` gleicht die untersten 28 Zeilen der Art-Gen-Bodenfläche per maskiertem, geglättetem Offset (Deck − Gen, nur bodenähnliche Pixel) an das Deck an (Smoothstep-Rampe). Warum: Art Gen malt einen dunklen AO-Band-Schatten (Zeilen ~290–303), der als Linie sichtbar war.

### 2.1.13b Kryo-Schweben
- Was: Roboter schwebt in der Kapsel höher (8 px statt 4.5) und bleibt länger (288 statt 180 Ticks, 6 Heilschritte à 48). Wie: `CRYO_HEAL_TICKS/STEP` in `GoldenRoomSim.ts`, `hoverY` in `PixelWorldLayer.ts`. Warum: Nutzerwunsch. Tür-Glitch unten/seitlich: in der Reproduktion (Süd/West) kein eindeutiger Fehler gefunden, auf Nutzer-Video nur Türen unten/seitlich auffällig – offen.

### 2.1.13c Seitentüren (W/E) ohne Schnittkanten
- Was: Roboter wurde an der schrägen Rahmenöffnung der Seitentüren zerschnitten (Fetzen/Kante). Wie: `PixelWorldLayer.ts` – bei W/E keine Clip-Maske mehr, stattdessen weiches Ausblenden (Alpha nach x) ab 6 px vor der Wandlinie bis Türmitte (arrive: gleiche Formel rückwärts). Norden/Süden unverändert (Clip-Maske).
