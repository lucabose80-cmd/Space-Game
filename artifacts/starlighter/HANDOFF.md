
### 2.1.13 Kryo/Boss-Unterkante (Nachbesserung)
- Was: Restliche Kante unten in Kryo/Boss entfernt. Wie: `compose_p218_setpiece_pipes.py` gleicht die untersten 28 Zeilen der Art-Gen-Bodenfläche per maskiertem, geglättetem Offset (Deck − Gen, nur bodenähnliche Pixel) an das Deck an (Smoothstep-Rampe). Warum: Art Gen malt einen dunklen AO-Band-Schatten (Zeilen ~290–303), der als Linie sichtbar war.
