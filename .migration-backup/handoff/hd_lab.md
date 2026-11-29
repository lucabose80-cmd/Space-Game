# HD-Vergleichslabor (`?hdlab`) — Status-Blatt

**Zweck:** Der Inhaber prüft am eigenen PC (auch 4K), ob per `art:gen` neu erzeugte 4K-Bilder sichtbar besser aussehen als die heutigen Spielbilder. Reines Test-Werkzeug wie `?bosslab`, wird vor einem Release entfernt.

**Aufruf:** `/?hdlab` · Szenen: Laden, Dungeon, Astronaut, Drohne · Modi: ALT / NEU 4K / Schieber / Blinken · Zoom 1×/2×/4× · „NEU pixel-scharf“ · Tasten 1–4, A, N, S, B. Fasst Spielstand nicht an (`saveLocked`).

**STARLIGHTER Full-HD-Ladenstudie:** Die Replit-Arbeitsversion enthält unter `public/art/studies/shop-fullhd.webp` einen separaten 1920×1080-Entwurf. Im HD-Labor ist „Laden Full HD“ die Startansicht; die Tastenfolge ist weiterhin `1` Laden 4K, `2` Dungeon, `3` Astronaut, `4` Drohne und neu `5` Laden Full HD. „Laden 4K“ bleibt als eigener Vergleich erhalten. Der Entwurf ersetzt keine Produktionsgrafik. Für einen Vergleich mit Figuren, Vitrinen und echten Raumdetails `/?shoppreview` öffnen; das Werkzeug lädt keine Spielstände.

**Dateien:** `src/dev/hdLab.ts` (+ `startHdLab` in `main.ts`), `public/art/hdtest/` (shop/dungeon WebP 3840×2160, hero/enemy PNG freigestellt, ~2,3 MB), `scripts/hdlab-prep.py` (Aufbereitung), `tests/t11_hdlab.cjs`.

## Checkliste
- ✅ Bilder per `art:gen --size 4K` erzeugt (Laden, Dungeon, Astronaut, Drohne), aufbereitet, Labor + Test grün (PC 1920×1080, 915×412, 844×390, 390×844)
- ⬜ Abnahme durch den Inhaber am echten 4K-/Full-HD-Monitor (Frage: sieht man wirklich einen Unterschied?)
- ⬜ Falls ja: Entscheidung über HD-Weg (siehe Learnings 1–4), dann `SPRITE_QUEUE.md`-Zeilen anlegen

## Praxis-Learnings
1. Der Spiel-Puffer ist fest 960×540 (`RENDER_SCALE = 2`, `main.ts`); Faktor 4 bzw. 8 (+ Kamera-Rasterung in `camera.ts`) lief im Hub fehlerfrei, schärft aber nur Text/Linien/Effekte — nicht die fertigen Sprites/Hintergründe. Dungeon/Bosse/`rig.ts` mit hohem Faktor **nicht** getestet.
2. 4K-Puffer auf Full-HD-Fenster: kein merklicher Qualitätsverlust, aber 4× Pixelkosten → Puffer sollte der Fenstergröße folgen (`devicePixelRatio`).
3. `art:gen` zeichnet auch bei 4K Pixelblöcke von ~8–16 px; Hintergründe werden bei Neuzeichnung verändert (Laden: Bullauge unten ohne Sternblick, Kiste anders, Zusatz-Röhrchen). Figuren bleiben treu.
4. Prompt-Falle Drohne: ohne Vorgabe zeichnet die KI eine dicke Schwarzkontur mit Treppenstufen → im Prompt „1-pixel dark-navy outline, flat #FFFFFF background“ verlangen.
5. Freistellen: Flood-Fill vom Rand reicht nicht — helle Innenflächen (Leuchtbogen der Drohne) dürfen nicht als Loch entfernt werden (`holes=False`); 1 px Saum entfernen.
6. Nicht erledigt/bewusst nicht: keine Spielbilder ersetzt, Puffer im Spiel unverändert, `npm run verify` nicht vollständig gelaufen (nur Build, `t11_hdlab`, Invarianten, Sprite-Check).
