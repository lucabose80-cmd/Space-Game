# Full-HD-Assetinventar und Abnahme

## PC-Abnahmeliste verwenden

Unter dem normalen `?hdlab` das einklappbare Menü **Abnahmeliste · Bewertungen
und Notizen** öffnen. Keine zusätzliche Seite oder Adresse erforderlich;
`&review=1` ist lediglich ein optionaler Aufklapp-Parameter. Die Liste umfasst die 214
Inventareinträge und die zusätzlichen Vergleichskompositionen/Sonderzustände.
Die alte einzelne Gegnerstudie ist kein Prüfpunkt; Gegner und Bosse bleiben
zurückgestellt. Historische Raumvergleiche mit der Drohne bleiben als
Kompositionsansichten verfügbar.

1. Mit Suche und Statusfilter einen Prüfpunkt auswählen, **Motiv ansehen**
   anklicken. Original/Studie, Pixel 1:1 und Bewegung wie bisher prüfen.
2. Im Abnahmemenü **Ungeprüft**, **Gut** oder **Nacharbeit** setzen und Notizen
   ergänzen. Bei Animationen Richtung/Frame/Ereignis benennen; ein Status
   bewertet jeweils das gesamte Motiv bzw. die Vorschaugruppe.
3. Mit **Vorheriger/Nächster** die Liste durchgehen. Ein Zähler zeigt den
   Fortschritt. Das Öffnen eines Motivs markiert es nicht automatisch als gut.
4. Änderungen werden automatisch browserlokal gespeichert; **Im HD-Labor
   speichern** bestätigt die Speicherung zusätzlich ausdrücklich.
5. **JSON für KI-Chat exportieren** erstellt eine Datei mit Motivnamen,
   Kategorien, stabilen Szenen-IDs, Original-/Studienpfaden, Bewertungen,
   Notizen, Fortschrittszahlen und Übergabehinweisen für andere KI-Agenten.
   Diese Datei direkt an einen KI-Chat anhängen. **Feedback als Text
   exportieren** bietet zusätzlich eine lesbare Markdown-Liste.
6. Die JSON-Datei ist zugleich eine Sicherung. Über **Sicherung
   zusammenführen** können fehlende Bewertungen in einem anderen Browser
   ergänzt werden; bei Konflikten bleibt die lokale Bewertung erhalten.

Bewertungen liegen ausschließlich im Browser-LocalStorage unter
`starlighter-hdlab-review-v1`, getrennt von Spielständen. Es gibt keine
Serversynchronisierung und keinen automatischen Versand. Replit-Vorschau und
Vercel sind verschiedene Adressen und teilen diese Daten nicht. Browserdaten
löschen/Privatmodus kann Bewertungen verlieren; bei Speicherfehlern zeigt die
Oberfläche eine Warnung und bietet weiterhin den Export an.

Implementierung: `src/dev/hdReview.ts`; Regressionstests:
`tests/hd-review.test.mjs` (Statusvalidierung, Speicherung als JSON,
vollständiger Textbericht).

### JSON-Übergabe an andere KI-Agenten

Formatkennung `starlighter-hdlab-feedback`, `version: 1`. `reviews` enthält die
gespeicherten Bewertungen nach stabiler Szenen-ID. `entries` enthält alle
Prüfpunkte samt Namen, Kategorie, Bildpfaden, optionalem Lab-Direktlink,
Status und Notiz; `summary` zählt die Statuswerte. `agentGuide` und `scope`
erklären den Kontext auch ohne vorherigen Chatverlauf.

Beim Einlesen in einen KI-Chat: zuerst Zusammenfassung und Einträge mit
`status: "rework"` auswerten, Notizen beachten und IDs mit `ALL_SCENES` in
`src/dev/hdLab.ts` abgleichen. Inventar-Szenen heißen `inventory-<Asset-ID>`;
die Asset-ID steht in `src/dev/hdAssetInventory.json`. `good` bedeutet positive
optische Rückmeldung, nicht automatische Gameplay-Integration oder Erlaubnis
zum Push/Deploy. `unreviewed` ist keine Ablehnung. Gruppenbewertungen sind
keine Einzelabnahme jedes Animationsframes. Gegner/Bosse bleiben zurückgestellt,
Vercel bleibt Hosting, PC-Redesign bleibt Priorität eins.

Der Laborimport akzeptiert sowohl dieses vollständige Exportformat als auch
die bisherigen JSON-Sicherungen (reine ID/Bewertungs-Map). Unbekannte
Formatversionen/ungültige Statuswerte werden abgewiesen; bestehende lokale
Bewertungen werden beim Zusammenführen nicht überschrieben. Hochladen im
Chat verändert die Laborbewertung nicht automatisch.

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
