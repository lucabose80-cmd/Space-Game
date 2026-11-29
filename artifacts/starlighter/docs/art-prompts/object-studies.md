# Objektstudien: Referenzen und Vorgaben

Die vier Studien sind ein priorisiertes erstes Set: Truhe geschlossen/geöffnet,
Frachtkiste und Verkaufskiste. Sie sind keine vollständige Umstellung aller Props.
Die transparenten PNGs liegen unter `public/art/studies/props/`; Vorher und
Studien sind in `/?hdlab&scene=object-studies` gebündelt.

## Gemeinsame Vorgaben der Bildbearbeitung

Die jeweilige Originalgrafik als Referenz verwenden. Das Objekt allein, zentriert
und mit Rand auf quadratischer Fläche darstellen. STARLIGHTER-Pixel-Art mit
gruppierten Pixeln, klaren dunklen Konturen, warmem Holz/Messing, dunkelblauem
Metall und sparsamen türkisfarbenen Akzenten. Silhouette, Kamerawinkel,
Zustand und Funktion beibehalten. Keine Schrift, Personen, zusätzlichen Objekte,
Rahmen, Boden oder großen externen Schlagschatten.

## Motive

- **Truhe geschlossen:** `chest_closed.png`; geschlossener gerundeter Deckel,
  dunkelblauer Metallkörper, Messingbänder, türkisfarbenes Schloss.
- **Truhe geöffnet:** `chest_open.png`; derselbe Designcharakter, sichtbar
  angehobener Deckel und erkennbarer Innenraum mit Gold. Kein großer Lichtstrahl.
- **Frachtkiste:** tatsächlicher prozeduraler 16×12-Spielatlas aus
  `src/assets/sprites.ts`; geschlossene Holzkiste mit Verstärkungen und Nieten.
  Das Aufbereitungsskript exportiert die Originalpixel direkt aus dem Quelltext.
- **Verkaufskiste:** `prop_salebox.png`; kompakter dreidimensionaler Holzwürfel
  mit Messingrand und Verkaufssymbolen oben.

## Aufbereitung statt vermeintlicher Transparenz

Bildgenerierung kann ein Schachbrett als RGB-Bild malen, anstatt einen
Alphakanal zu liefern. Daher niemals allein der Vorschau vertrauen.
Die geschlossene Truhe wurde separat freigestellt; bei den übrigen Bildern
entfernt das Skript ausschließlich randverbundene neutrale Hintergrundpixel
(heller Hintergrund ≥210 beziehungsweise schwarzer Hintergrund ≤12,
Kanalabstand ≤18). Eingeschlossene Highlights bleiben erhalten.

Auf sichtbare Alphagrenzen zuschneiden, mit Nearest Neighbor in maximal
464×464 einpassen, auf transparentem 512×512-Canvas unten bei y=488 verankern.
PNG ist das austauschbare Studienformat; WebP nur für die Vergleichstafeln.
Die Objektbilder werden nicht in `artLoader` eingebunden und ersetzen keine
Produktionssprites.
Die generierten Ausgangsbilder bleiben unter dem ignorierten Ordner
`generated-artifacts/object-studies/`.

## Maßstab und Grenzen

Die 1920×1080-Tafeln zeigen oben Details und unten ungefähren Spielmaßstab:
Truhen 34×34 Weltpixel, Verkaufskiste 22×23, Frachtkiste als 24×18-Beispiel.
Kistenmaße sind im echten Dungeon vom Hindernis abhängig.
Die geöffneten/geschlossenen Truhen sind noch kein registriertes Animationspaar;
Deckel, Perspektive und Fußpunkt müssen vor Renderer-Integration exakt
angeglichen werden. Das Labor ändert weder Loot noch Kollisionen.
