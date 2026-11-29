# Full-HD-Assetinventar und Abnahme

Das Inventar wird aus `public/art/` aufgebaut und im selben `?hdlab` wie die
vorhandenen Vergleichsansichten angezeigt. Produktionsgrafiken unter
`studies/` sind Vergleichsquellen; `hdtest/` sind archivierte Experimente und
werden nicht als Produktionsgrafik gezählt. Jede nicht zurückgestellte
Produktionsdatei erhält eine Inventarzeile mit Quellgröße, Laufzeit-Hinweis,
Labor-Eintrag und – falls schon vorhanden – einer passenden Studienquelle.

## Quelle und Auflösung

`node artifacts/starlighter/scripts/build-hd-inventory.mjs` aktualisiert die
generierte Liste `src/dev/hdAssetInventory.json`. Die Datei- und Bildabmessungen
werden aus den Produktionsdateien gelesen. Prozedurale Szenen, Effekte,
Animationen und DOM-/Canvas-UI stehen als eigene Einträge in der Generatorliste.
Der Generator darf eine Quelle nur dann als Studie markieren, wenn die
zugeordnete Datei tatsächlich existiert.
Die möglichen Zustände sind `study` (Bildstudie vorhanden), `procedural`
(Runtime-Vorschau), `missing` (noch keine passende Studie) und `deferred`
(Gegner-/Bossdatei außerhalb des Abnahmeumfangs).

## Umfang nach Kategorie

Der aktuelle Stand enthält 214 Einträge. Die Tabelle wird aus
`src/dev/hdAssetInventory.json` gezählt:

| Kategorie | Einträge |
| --- | ---: |
| Dungeon-Arenen | 3 |
| Dungeon-Sonderräume | 12 |
| Effekte und UI | 12 |
| Gebäude und Objekte | 30 |
| Intro und Story | 28 |
| Items und Ausrüstung | 53 |
| Orte und Hintergründe | 14 |
| Prozedurale Szenen und Animationen | 15 |
| Schiffe und Hafenverkehr | 22 |
| Spieler, Crew und NPCs | 25 |
| **Gesamt im Abnahmeumfang** | **214** |

Zusätzlich sind 518 Gegner- und Bossdateien in der separaten
Zurückstellungsliste erfasst. Der Test scheitert, wenn Produktionsdateien weder
im Abnahmeinventar noch in dieser Liste auftauchen.

- Vollbild-Hintergründe benötigen echte 1920×1080-Quellkunst; bloßes
Vergrößern einer 960×540-Datei zählt nicht als Remaster.
- Pixel-Art-Sprites sollen transparent (PNG oder WebP) und in einer für ihren
  Zielmaßstab geeigneten, scharfen Quelldimension vorliegen. Die neu
  generierten Sprite-Quellen werden in 320×320 Pixeln ausgeliefert.
- Eine Designstudie zählt nicht automatisch als spielgeometrisch freigegeben.
Laufwege, Türen, Kollisionsbereiche und Interaktionspunkte bleiben vor einer
Hintergrundintegration zu prüfen.
- Unfertige Quellen werden im Labor als **offen** angezeigt. Gleiche
Original-/Studienbilder werden nicht als erfolgreiche Remaster ausgegeben.

## Laufzeitintegration

Die vorhandenen versiegelten Astronauten-Posen und 16 Laufbilder werden von
`artLoader.ts` geladen und in den Shop-, Quartier-, Hub-, Markt-, Hangar- und
Dungeon-Renderern verwendet. Fehlt eine dieser optionalen Dateien, bleiben die
bisherigen Richtungsbilder als Fallback verfügbar. Die neu generierten Quellen
liegen unter `public/art/studies/generated/` und sind derzeit nur im HD-Labor
eingebunden. Sie werden erst nach ausdrücklicher Abnahme mit den
Gameplay-Renderern verbunden. Die bestehenden Vercel-Asset-Pfade bleiben
unverändert.

`?hdlab` enthält die einklappbaren Inventar-Kategorien, Suchfilter, Vorher-/
Studienvergleich, Größenangaben und animierte Laufzyklen. Die Story-,
Rettungs-, Upgrade-, Anflug-, Rückflug- und Ladenschluss-Szenen lassen sich
dort über den echten Spielrenderer abspielen. Der Lab-Einstieg setzt
`saveLocked`; Wiedergaben werden nicht in gespeicherte Spielstände geschrieben.

## Explizite Zurückstellungen und offene Arbeiten

Gegner- und Boss-Sprites, Rigs, Bosskörper und Boss-Effekte werden im
Inventar separat als **zurückgestellt** gezählt und nicht in die neue
Full-HD-Abnahme aufgenommen. Die leeren Bossraum-Kompositionen bleiben
Szenenhintergründe, nicht Bossgrafiken.

Im aktuellen Stand besitzen alle 199 statischen Produktionsbilder eine
Remaster-Quelle im selben Labor. Die 15 codebasierten Effekte, Szenen und
Animationen sind als prozedurale Runtime-Vorschauen markiert; ihre
Vorschau-Steuerungen starten dieselben Renderer oder Szenen wie das Spiel.
Gegner- und Bossdateien bleiben die einzigen ausgelassenen Bildkategorien.
`python3 artifacts/starlighter/scripts/test-hdlab-inventory.py` prüft die
vollständige Abdeckung, die tatsächlichen Bilddateien und Auflösungen,
die Steuerungen aller Runtime-Vorschauen, die Zurückstellungsliste und den
einzelnen `?hdlab`-Einstieg.
