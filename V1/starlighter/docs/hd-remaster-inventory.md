# Full-HD-Assetinventar und Abnahme

## PC-Abnahmeliste verwenden

Unter dem normalen `?hdlab` das einklappbare Menü **Abnahmeliste · Bewertungen
und Notizen** öffnen. Keine zusätzliche Seite oder Adresse erforderlich;
`&review=1` ist lediglich ein optionaler Aufklapp-Parameter. Die Liste deckt die 214
Inventareinträge und die zusätzlichen Vergleichskompositionen/Sonderzustände ab.
Identische Original-/Studienpaare sind zu **236 eindeutigen Prüfpunkten**
zusammengeführt (vorher 260 Einträge mit 24 Doppelungen). Das Quelleninventar
bleibt vollständig; eine zweite Navigation zur selben Quelle erzeugt keine
zweite Abnahme.
Die alte einzelne Gegnerstudie ist kein Prüfpunkt; Gegner und Bosse bleiben
zurückgestellt. Historische Raumvergleiche mit der Drohne bleiben als
Kompositionsansichten verfügbar.

1. Mit Suche und Statusfilter einen Prüfpunkt auswählen, **Motiv ansehen**
   anklicken. Bereits die Auswahl zeigt jetzt dasselbe Motiv wie das
   Bewertungsformular; die stabile ID steht zusätzlich über der Bewertung.
   Original/Studie, Pixel 1:1 und Bewegung wie bisher prüfen.
2. Im Abnahmemenü **Ungeprüft**, **Gut** oder **Nacharbeit** setzen und Notizen
   ergänzen. Bei Animationen Richtung/Frame/Ereignis benennen; ein Status
   bewertet jeweils das gesamte Motiv bzw. die Vorschaugruppe.
3. Mit **Vorheriger/Nächster** die gefilterte Liste durchgehen. Suche/Filter
   bleiben bei einem Motivwechsel erhalten. Ein Zähler zeigt den Fortschritt.
   Das Öffnen eines Motivs markiert es nicht automatisch als gut.
   Fällt die aktuelle Ansicht aus dem Filter, bleibt sie explizit als
   „Aktuell angezeigt (außerhalb Filter)“ stehen, statt eine fremde Bewertung
   unter dem sichtbaren Bild zu zeigen.
4. Änderungen werden automatisch browserlokal gespeichert; **Im HD-Labor
   speichern** bestätigt die Speicherung zusätzlich ausdrücklich.
5. **JSON für KI-Chat exportieren** erstellt eine Datei mit Motivnamen,
   Kategorien, stabilen Szenen-IDs, Original-/Studienpfaden, Bewertungen,
   Notizen, Fortschrittszahlen und Übergabehinweisen für andere KI-Agenten.
   Diese Datei direkt an einen KI-Chat anhängen. **Feedback als Text
   exportieren** bietet zusätzlich eine lesbare Markdown-Liste.
6. Die JSON-Datei ist zugleich eine Sicherung. Über **Sicherung
   zusammenführen** können fehlende Bewertungen in einem anderen Browser
   ergänzt werden. Abweichende Notizen werden zusammengeführt; bei
   erstmals auftretenden widersprüchlichen Statuswerten gilt vorsichtig
   **Nacharbeit vor Gut vor Ungeprüft**. Die ursprünglichen Einzelbewertungen
   bleiben in `mergedFrom` nachvollziehbar. Ein wiederholter Import desselben
   alten Feedbacks dupliziert keine Notizen und macht eine spätere manuelle
   Entscheidung nicht rückgängig.

### Kontext statt isolierter Freigabe

**Passende Ansicht öffnen** zeigt für zugeordnete Einzelteile einen
Raum-/Szenenkontext, ohne einen neuen Prüfpunkt zu erzeugen. Der Fokus bleibt
beim bewerteten Einzelmotiv; ein positives Raumübersichtsbild wird nicht
automatisch auf seine Einzelteile übertragen.

- Port-Verschlüsse und alle acht Tier-Patches werden mit den echten
  `HUB_BUILDINGS`-/`HUB_TIER_PATCHES`-Rechtecken über Original-Port und
  Full-HD-Port gezeichnet. Die 320×320-Studien werden absichtlich genauso wie
  die Originale in das Gameplay-Rechteck gezeichnet; Verzerrungen bleiben
  dadurch erkennbar, statt sie im Labor zu kaschieren.
- Offene/geschlossene Truhe und Sockel erhalten statische Raumkompositionen
  in Gameplay-Größe: Truhe 34×34 mit gleichem Fußpunkt, Sockel 28×28.
  Beispielposition und fehlende Animation sind gekennzeichnet.
- Dungeon-Kontext: Original und Remaster nutzen denselben ausgelagerten
  `drawDungeonDoorState`-Renderer wie das Spiel. Die Buttons **Gesperrt**,
  **Offen**, **Zustände wechseln** zeigen beide Zustände mit echtem Pulslicht.
  **Wichtig:** Der bestehende Spielrenderer besitzt noch keinen animierten
  Öffnungsübergang. Die Kontextansicht behauptet keinen solchen Übergang.
  Eingemalte Türöffnungen in der Hintergrundkunst sind nicht gleichbedeutend
  mit einem offenen Gameplay-Ausgang.
- Intro-/Story- und NPC-Einzelmotive verweisen auf das bestehende
  Cutscene-Menü. Der echte Szenenrenderer nutzt weiterhin seine bisherigen
  Produktionsquellen; die Wiedergabe ist keine voll integrierte Vorschau
  sämtlicher neuer Einzelstudien. Fehlt ein passender Renderer, zeigt das
  Labor einen ausdrücklichen Kontexthinweis und die Quelle bleibt offen.

### Vorhandenes Feedback und Migration

Alte JSON-Dateien mit 260 Einträgen und der bisherige LocalStorage-Schlüssel
bleiben lesbar. Die UI bildet frühere IDs über `aliases` auf einen kanonischen
Prüfpunkt ab. Bewertungen und Notizen werden vor der Anzeige normalisiert;
unbekannte IDs bleiben erhalten und werden nicht stillschweigend gelöscht.
Mehrere Notizen bleiben vollständig erhalten; bei Konflikten werden Herkunft
und Originalstatus in `mergedFrom` gesichert. Auch eine Notiz bei Status
`unreviewed` bleibt erhalten und wird nicht automatisch als „Gut“ gewertet.

Die eingereichte erste PC-Abnahme wurde probeweise migriert: **25 Gut, 25
Nacharbeit, 186 ungeprüft bei 236 Prüfpunkten**. Die 51 gespeicherten
Bewertungs-/Notizdatensätze bleiben erhalten. Der Upload im Chat schreibt
nicht heimlich in den Browser des Nutzers; lokal vorhandenes Feedback wird
automatisch übernommen, ansonsten kann dieselbe alte JSON importiert werden.

Der Browserdurchlauf bestätigte den tatsächlichen Dateiimport, die
Statuszählung, die ungeprüfte Truhennotiz, Speichern/Neuladen,
Suche/Filter/Navigation, den JSON-Download sowie Port- und Dungeon-Kontexte.
Die Speicherung wurde nur im Testbrowser verändert; die Testnotiz wurde
anschließend entfernt. Der reguläre Spielstand wurde nicht angefasst.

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
   Status und Notiz; `summary` zählt die Statuswerte. `aliases` nennt frühere
   doppelte IDs, `contextScene`/`contextNote` erklären die Kontextprüfung.
   `agentGuide` und `scope`
erklären den Kontext auch ohne vorherigen Chatverlauf.
`mergedFrom` ist die Historie zusammengeführter Rückmeldungen und kein
zusätzlicher aktueller Status. Nach einer manuellen Neubewertung ist der
Status im Haupteintrag maßgeblich.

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
Notizen bleiben beim Zusammenführen erhalten. Abweichende Bewertungen werden
konservativ zusammengeführt und ihre Herkunft bleibt nachvollziehbar. Hochladen im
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
