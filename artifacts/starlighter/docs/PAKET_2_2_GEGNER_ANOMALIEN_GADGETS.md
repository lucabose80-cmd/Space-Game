# Paket 2.2 – Gegner-Roster, Fracht-Anomalien & Rückkehr-Gadgets (Sektor 1)

> **STATUS: GEPLANT.** Reihenfolge A → B → C. **Bei A zuerst die Gestaltung festlegen:** keine Sprite-Sheets, bevor der Nutzer je Gegner einen Entwurf gewählt hat.
> Verbindliche Grundlagen: `ENEMY_DESIGN_AI_GUIDELINE.md` (Archetypen, 4-Phasen-KI, Größen, JSON-Schema), `STARLIGHTER_SYSTEMS_BLUEPRINT.md` §3–4 (Extraktion, Anomalien), `AGENTS.md` (kein Programmer Art, Soft-Lineless, 1×1-Raster), Root-`HANDOFF.md` → „Worauf man achten soll“.

## Ausgangslage (Stand nach 2.1.14c)

| Bereich | Ist | Problem für 2.2 |
|---|---|---|
| Gegner | 2 Typen (`corvette_crawler`, `phase_stalker`) in `data/enemies.json` | KI ist in `GoldenRoomSim.ts` je Typ fest verdrahtet (`spawnEnemy(typeId: 'corvette_crawler' \| 'phase_stalker')`, Sonderzweige je Archetyp, Feldnamen ≠ Schema der Leitlinie §7) → jeder neue Gegner bräuchte neue Sonderfälle |
| Projektile | `state.projectiles` vorhanden (Phasen-Stalker) | nur ein Projektiltyp, kein Parieren/Reflektieren |
| Verteidigung | — | kein `front_shield` / `armored_until_recover`, kein `sfx:hit_blocked`-Pfad |
| Fracht | 24 Slots (`cargoSlots`, 0..3 Sicherheitsreihe), Drag & Drop, Zersetzer | Items haben keine Anomalie-Felder |
| Gadgets | Icons `beacon_return.png` / `beacon_portal.png` mit Preis-Pill im `[I]`-Menü (`index.html`) | keine Funktion |
| Hub | Port Solaris / Astro-Barter-Lager existieren noch nicht (Stufe 3/4) | Ziel für Teleporter/Auto-Beam fehlt → Platzhalter nötig (siehe C) |

---

## Teil A – Gegner-Roster Sektor 1

### Vorgeschlagene neue Gegner

| Arbeitsname | Archetyp (Leitlinie §3) | Größe | Rolle im Raum | Lösung für den Spieler |
|---|---|---|---|---|
| **Achsen-Schütze** → Sensor-Schienenläufer | `axis_patrol_shooter` (A) | ~32 px (Nutzer-Entscheid) | Fernkampf-Druck an Rändern, zwingt zum Seitwärts-Bewegen | aus der Linie treten · Schuss perfekt parieren (reflektiert) · in der Schusspause seitlich angreifen |
| **Schildträger** → Lade-Mech | `directional_shield_bearer` (C) | ~40 px (Nutzer-Entscheid) | langsamer Frontblock, Raumanker | umrollen in den Rücken · Schlag provozieren, ausweichen, Fenster 0,8–1,0 s nutzen |
| **Huscher** → Schrott-Spinne | `skitter_charger` (D) | ~24 px (Nutzer-Entscheid) | schneller Nahkampf-Druck in kleiner Zahl | rechtwinklig zur gesperrten Vorstoßlinie ausweichen, seitlich kontern |

Bestehende Gegner bleiben (Krabbeldrohne = Basis-Nahkampf, Phasen-Stalker ≈ Archetyp E). Später (nicht 2.2): Kern-Gegner (B), Wand-Roller (G), Mimic (H).

### A0 – Konzeptbilder & Auswahl (VOR jeder Sprite-Arbeit) ⟵ erster Schritt

**Ziel:** Je Gegner **4 deutlich unterschiedliche Gestaltungsrichtungen** als hochaufgelöste Pixel-Art-Konzeptbilder, der Nutzer wählt eine Richtung (oder kombiniert sie). Erst danach entstehen Sheets.

- **Erzeugung:** `scripts/gen_asset.py --model gemini-3-pro-image-preview`, Stil-Anker `--ref assets/refs/mob_sector1_crab_master.png` (+ `hero_mk1_robot_master.png` für Proportion/Lineless-Stil), einzelne Figur, 3/4-Top-Down, Blick nach rechts unten, reiner `#FFFFFF`-Hintergrund, Soft-Lineless, Sektor-1-Palette (entsättigter Dunkelstahl, Bio-Türkis, Reaktor-Orange; klar vom Boden abgesetzt, **kein Neon-Orange wie beim Captain-Poncho**).
- **Je Richtung ein eigener Prompt** (nicht 4× derselbe), damit sich die Entwürfe wirklich unterscheiden: Maschine vs. Bio-Wesen vs. Mischform, unterschiedliche Silhouetten.
- **Ablage:** Rohbilder `assets/staging/p22a/concepts/<gegner>_<1..4>.png` (gitignored).
- **Vorschau für die Wahl:** `docs/preview/p22a_concepts.png` – je Gegner eine Zeile: 4 Konzepte groß **und** jeweils grob in Spielgröße (Median-Downsample auf Zielhöhe, ×4 nearest) neben dem Captain-Idle auf einem echten Deck-Ausschnitt → zeigt sofort Lesbarkeit und Größenverhältnis.
- **Ausgabe an den Nutzer:** Vorschau-Bild + kurze Beschreibung je Entwurf. **Nutzer-Entscheid** wird hier unter „Entscheidungen“ festgehalten; gewählte Bilder werden neue Stil-Anker `assets/refs/mob_sector1_<id>_master.png`.

**Entwurfsrichtungen (Vorschlag):**

| Gegner | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| Achsen-Schütze | Ketten-Wartungsgeschütz (kleines Raupenfahrwerk, ein Lauf) | Bio-Spucker (überwucherte Sporenkapsel auf Stummelbeinen, spuckt Türkis) | Nietpistolen-Bot (Bauroboter mit Nietpistolen-Arm) | Sensor-Schienenläufer (Kameralinse auf Magnet-Rollen) |
| Schildträger | Sicherheits-Bot mit herausgerissener Schott-Platte als Schild | Lade-Mech mit Containerdeckel-Schild | Wachposten mit Hex-Energieschild-Emitter | Bio-Assel mit dickem Frontpanzer |
| Huscher | Ramm-Käfer (Horn, Bio-Türkis-Rücken) | Wartungs-Saugbot mit Greifzangen | Schrott-Spinne mit Bohrnase | Sporen-Zecke mit leuchtendem Rückensack |

### A1 – Gemeinsame Gegner-KI (parallel zu A0 möglich, ohne Grafik)

- `data/enemies.json` auf das Schema der Leitlinie §7 heben (`movementMode`, `defenseMode`, `shieldArcDeg`, `attackPattern`, `timings{telegraphMs,executeMs,vulnerableMs,cooldownMs}`, `canFlyOverPits`, `animKey`, `lootTable`) – die zwei vorhandenen Gegner werden migriert, das Verhalten bleibt gleich (Test).
- Neues Modul `src/core/enemyAi.ts`: **eine** FSM `POSITION → TELEGRAPH (aimLock) → EXECUTE → RECOVER`, Bewegungs- und Angriffsbausteine je Enum (`axis_smart`, `stop_and_go`, `shield_advance`; `axis_shot`, `melee_lunge`, `shield_bash`) – kein Code pro Monster.
- Verteidigung in `combat.ts`: `front_shield` (Winkeltest gegen `facing`, offen in RECOVER) → 0 Schaden, graue/blaue Funken, kleiner Rückstoß für den Spieler, `sfx:hit_blocked`.
- Projektile: Typ-Feld, **perfekte Parade reflektiert** (Besitzerwechsel, Gegner wird getroffen).
- `spawnEnemy` nimmt beliebige IDs aus den Daten.
- **Tests:** `scripts/tests/enemy_ai.test.ts` (Phasen-Reihenfolge, aimLock ohne Richtungswechsel, Schild blockt vorne/hinten nicht, Reflexion, Gruben werden respektiert).

### A2–A4 – Sprites & Einbau je gewähltem Gegner (erst nach A0)

Je Gegner, nach V7-Rezept (`HANDOFF.md`) und den Lehren aus 2.1.14:
1. Referenz = gewähltes Konzept; Posen-Streifen per Art Gen (Bildbearbeitung „alles identisch, nur Pose“), **ein** Maßstab pro Gegner (Zielhöhe), Median-Downsample, gemeinsame Palette, Fußlinie fix, Soft-Lineless, `check_prop_integration.py`-ähnliche Prüfung.
2. Minimal-Sheets (rechts; links gespiegelt): `idle` (4f), `move` (6f), `telegraph` (2–4f), `attack` (2–4f), `recover` (2f), `hurt` (1f) + bei Schildträger `block` (1–2f). Hoch/Runter nur, wenn die Seitenansicht in der Achse nicht lesbar ist (Entscheid nach erstem Test).
3. Effekte: Projektil (Achsen-Schütze), Schild-Funken, Vorstoß-Staub – matte Flat-Pixel-PNGs in `assets/prod/vfx/`.
4. Kontaktbogen (3×) + Vorschau-GIF in `docs/preview/`, **Nutzer-Abnahme vor dem Einbau in den Raum-Pool**.
5. Einträge in `enemies.json` / `animations.json`, F9 „Gegner spawnen“ je Typ.

### A5 – Raum-Komposition & Ebenen-Skalierung

- Begegnungs-Tabellen in `room_templates.json`: 2–3 Archetypen je Raum (z. B. Schildträger + 2 Huscher; 2 Achsen-Schützen an den Seiten + 1 Krabbeldrohne), ≥ 40 % freie Fläche, Spawns nicht auf Gruben/Blockern (bestehender `reach`-Test erweitert).
- Ebenen-Skalierung (HP/Schaden ×1.0/1.25/1.5) + Stufen-Pips über dem HP-Balken.
- **Abnahme A:** Build grün, `enemy_ai`/`reach`/`blockers`-Tests grün, Playwright-Clip je Gegner (Telegraph → Angriff → Konter), Nutzer-Playtest.

---

## Teil B – Fracht-Anomalien im `[I]`-Frachtraum

Grundlage: Blueprint §4 „Relikt-Anomalien“. In der alten Aufgabenliste standen außerdem *Korrosiv, Magnetisch, Verflucht* – diese sind im Blueprint nicht beschrieben → **Nutzer-Entscheid**, ob sie dazukommen (Vorschlag unten).

| Anomalie | Zeitpunkt | Regel | Sektor 1? |
|---|---|---|---|
| **Rand-Bindung** (richtungsgebunden) | `OnDropValidate` | nur am linken/rechten bzw. oberen/unteren Rand ablegbar | ja |
| **Fragil** (zerbrechlich) | `OnPlayerDamage` | zerbricht, wenn ein einzelner Treffer ≥ Schwelle (z. B. 20 HP) | ja |
| **Stabilisator** | `OnPlaceImmediate` | neutralisiert die Anomalie des Slots in Pfeilrichtung | ja |
| **Instabil** | `OnDungeonExit` | löscht den Slot in Pfeilrichtung (Konter: Pfeil an den Rand/leeren Slot) | ja |
| **Unbekanntes Signal** | `OnDungeonExit` | wird zu einem zufälligen Sektor-Relikt (deterministischer Seed) | ja |
| Transmutieren/Kopieren | `OnDungeonExit` | Ziel-Slot wird Kopie (bis `maxStackSize`) | später (Wert-Balancing mit Shop) |
| Auto-Beam | `OnPlaceImmediate` | sendet Ziel ins Lager | später (Lager existiert noch nicht) |
| *Vorschlag Korrosiv* | Raumwechsel | beschädigt nach N Räumen den Nachbarn darunter | Nutzer-Entscheid |
| *Vorschlag Magnetisch* | `OnPlaceImmediate` | zieht ein Relikt aus dem Nachbarslot an sich | Nutzer-Entscheid |
| *Vorschlag Verflucht* | dauerhaft | nicht in Sicherheitsreihe ablegbar, −x % Wert | Nutzer-Entscheid |

- **Daten:** `items.json` → `anomaly: { kind, dir? , threshold? }`; Zuweisung beim Drop (Chance je Ebene, z. B. 10/18/25 %), Seed aus Raum + Drop-Index.
- **Kern:** `src/core/cargoAnomalies.ts` (renderfrei, deterministisch): `validateDrop`, `onPlace`, `onPlayerDamage`, `resolveExit` (feste Reihenfolge Signal → Kopie → Instabil → neutralisieren). In Lager-/Sicherheits-Kontext inaktiv laut Blueprint (Sicherheitsreihe: Vorschlag aktiv lassen, sonst wird das Rätsel trivial – Entscheid).
- **UI:** Anomalie-Rahmen + Richtungspfeil am Slot (Art-Gen-Icons 8–10 px, Pixel-Raster wie `digits_4x6.png`), Tooltip, rote Markierung ungültiger Drop-Ziele, Bruch-/Lösch-Animation (Art-Gen-Frames), Ebenen-Timer pausiert im Frachtraum (vorbereitet, Timer kommt mit Echo-Jäger).
- **Tests:** `scripts/tests/cargo_anomaly.test.ts` (jede Regel, Exit-Reihenfolge, Determinismus).
- **Abnahme B:** Build/Tests grün, Playwright-Screenshots aller Anomalie-Zustände, Nutzer-Playtest.

---

## Teil C – Notfall-Teleporter & Sprung-Bake

| Gadget | Verhalten (Blueprint §3) | Umsetzung jetzt (ohne Port Solaris) |
|---|---|---|
| **Notfall-Teleporter** (1-Weg) | `[E]` halten (~1,2 s, Ladering), Kosten ×1,0/1,5/2,0 je Ebene; Fracht bleibt erhalten | Kauf/Benutzung über das Icon im `[I]`-Menü + Halten von `[E]` außerhalb des Kampfs; Ziel vorerst **„Extraktions-Bilanz“-Bildschirm** (gesicherte Fracht, Wert) → Neustart Sektor 1 Ebene 1. Später Port Solaris. |
| **Sprung-Bake** (2-Wege, ab Ebene 3) | Kosten ~3–5× Teleporter; Rückkehr genau in denselben Raum, deckt Minimap auf, setzt Ebenen-Timer zurück; verfällt bei Kollaps/Teleporter/Neustart | Bake wird im aktuellen Raum gesetzt (Art-Gen-Prop am Boden), Rücksprung als Zustand im Run gespeichert; „Rückkehr“ führt vorerst direkt aus der Bilanz zurück in den Raum. Timer-Reset als Haken, sobald Echo-Jäger existiert. |

- **Animation:** Ein-/Ausstieg per Art-Gen-Frames (Captain in Spielgröße, Größen-Lock beachten) + Licht-Layer-Puls, nach Vorbild Beam-Ankunft (2.1.9) – Scanline, ganzzahlige Crops, keine Skalierung.
- **Code:** neue `exitSequence.kind` `teleport_out` / `beacon_return` (Regel 6 in „Worauf man achten soll“: `types.ts`, `updateExitSequence`, Renderer, `exit.test.ts`), Credits-Abzug, `[E]`-Prompt während Sequenz leer.
- **Abnahme C:** Build/Tests grün (`exit`, neuer `gadgets.test.ts`), Vorschau-GIF, Nutzer-Playtest.

---

## Reihenfolge der Sessions

1. **A0** Konzeptbilder → Nutzerwahl. Parallel: **A1** KI-Fundament (ohne Grafik, alte Gegner migriert).
2. **A2** erster gewählter Gegner (Sprites → Abnahme → Einbau).
3. **A3/A4** die beiden anderen Gegner.
4. **A5** Raum-Komposition + Playtest.
5. **B** Anomalien (Kern + Tests, dann UI/Grafik).
6. **C** Gadgets + Animationen.
7. Playtest 2.2 → Fix-Runde 2.2.x.

## A0 Ergebnis
12 Konzepte erzeugt (`assets/staging/p22a/concepts/{shooter,shield,skitter}_{1..4}.png`, gitignored; Prompts in Session-Skript, Stil-Anker Krabbe + Captain). Vergleichstafel: `docs/preview/p22a_concepts.png` (oben groß, darunter grob auf Spielgröße neben dem Captain – nur Größen-/Lesbarkeits-Eindruck, noch kein fertiges Pixel-Sheet). Auffällig: Bio-Assel wird bei 32 px Höhe ~60 px breit (zu wuchtig für Taktik-Mob → bei Wahl auf ~26 px Höhe setzen); Energie-Wachposten-Schild ist ein Leuchteffekt (müsste matt/flach bleiben).

## A2 Schrott-Spinne – Sprites (Stand: wartet auf Nutzer-Abnahme)
- **Problem „gepresst/matschig“:** Das detailreiche Konzept direkt auf 24–26 px zu rechnen (Lanczos oder Median + Quantisierung) verschmiert Akzente (Auge) und lässt 1-px-Beine zerfallen. Art Gen kann **kein** echtes 32×32-Raster liefern (malt nur Gitterlinien über feine Zeichnung) – Versuch verworfen.
- **Lösung:** (1) Art Gen zeichnet das Konzept **vereinfacht** neu (große Formen, wenige Farben; `staging/p22a/spider/simple_1.png`) und dient als Referenz für alle Posen-Streifen; (2) neues Herunterrechnen `scripts/p22a_small_sprite.py`: gemeinsame k-means-Palette über alle Streifen mit eigenen Akzent-Clustern, je Zielpixel **häufigste** Farbe mit Akzent-Bonus (statt Median), dünne dunkle Strukturen ab 22 % Deckung; (3) `scripts/extract_p22a_spider.py`: Frames über Zeilen-/Spaltenlücken trennen, mitgemalte Bodenlinie und eingeschlossene Weißreste entfernen, **Maßstab je Streifen über den Augendurchmesser** (kein Größensprung zwischen Animationen), Fußlinie y=46 in 48×48-Zellen, `lineless_top`, Tiefen → Pflaume `#281e22`.
- **Ergebnis:** `assets/prod/enemies/scrap_spider/{idle(4),move(4),telegraph(3),attack(3),recover(2),hurt(1)}_right.png`, Idle 27×26 px, links per `flipX`. Vorschau: `docs/preview/p22a_spider.gif`, `docs/preview/p22a_spider_sheets.png`.
- Move-Reihe 2 von Art Gen hatte schwarze Konturen → nur Frames 1–4 genutzt. Einbau ins Spiel folgt mit A1 (KI `stop_and_go` + `melee_lunge`).
- Für Schienenläufer/Lade-Mech dasselbe Verfahren (vereinfachte Neuzeichnung → Streifen → Augen-/Merkmals-Maßstab).

## A2b Spinne – Festhängen & Panzer (Nutzerwunsch)
- Festhängen nur an Wand/Hindernis (4 Richtungen, eigene Animation, Funken/Bröckel, Ruckeln, 96 Ticks offen); Abgrundkante/ins Leere = normales Recover (54 Ticks).
- Gepanzerter Rücken: Schaden nur im Recover/Stun, sonst Block-Feedback.
- Vorschau: `docs/preview/p22a_spider_stuck.gif`.

## A2c Spinne – Playtest-Fixes
- Entrauschen (`clean_sprite`), Bohrer endet an der Hindernis-/Wandkante, Vorstoß ~103 px (doppelt).

## A2d Spinne – Objekte, Festfrieren, diagonal, Look
- Stoß auch durch Kiste/Schrott hindurch (nur Abgrund verhindert), kein Festfrieren, diagonal → fest, nicht durch Schrott, Mittelwert-Downsampling.

## A2e/A2f Spinne – Farben
- A2e: `punch_palette` streckt Kontrast (×1,45) und Sättigung (×1,3) nach dem Mitteln. A2f: `match_house_palette` – Körper Blaugrau, Auge gedecktes Mint, Gold gedeckt, Schatten Richtung Pflaume (wie Krabbler). Auch für A3/A4 anwenden. Vergleich: `docs/preview/p22a_spider_vs_crawler.png`.

## T1 Türen (Nebenpaket, Playtest)
- Neues Schott (Konzept B) wurde probiert und vom Nutzer verworfen (Sticker-Look) → zurückgenommen; stattdessen gezielte Pixelfixes an den alten Türen (N Blatt/Wandfuß, S Stufe bündig, E = gespiegelte W): `scripts/fix_p22_door_pixels.py`, Details und Lehren im `HANDOFF.md` (2.2-T1/T1c) und Regel in `AGENTS.md`. Vorschau: `docs/preview/tueren_fix_vorher_nachher.png`.

## A1 Ergebnis
Umgesetzt wie oben beschrieben, abweichend vom Plan: statt einer generischen Baustein-FSM ein **eigenes Verhaltensmodul je Archetyp** (Nutzerwunsch „eigene passende KI je Gegnertyp wie in der Vorlage“), gemeinsam sind nur Telegraph/aimLock, Vorstoß-Treffer und Recover. Details: `artifacts/starlighter/HANDOFF.md` → „2.2-A1/A2“.

## Entscheidungen (vom Nutzer)
- **A0 gewählt** (Stil-Anker unter `assets/refs/`):
  | Rolle | Entwurf | ID | Ziel-Höhe | Stil-Anker |
  |---|---|---|---|---|
  | Achsen-Schütze | shooter_4 Sensor-Schienenläufer | `sector1_rail_runner` | **~32 px** (≈ Captain) | `mob_sector1_rail_runner_master.png` |
  | Schildträger | shield_2 Lade-Mech mit Containerdeckel | `sector1_loader_mech` | **~40 px** (etwas größer als Captain) | `mob_sector1_loader_mech_master.png` |
  | Huscher | skitter_3 Schrott-Spinne | `sector1_scrap_spider` | **~24 px** (kleiner als Captain) | `mob_sector1_scrap_spider_master.png` |
- **Größen-Regel (Nutzer):** Gegner müssen nicht kleiner als der Spieler sein – wie bei der Referenz ist der Schütze etwa gleich groß und die Schildwache etwas größer. Damit liegen Schienenläufer/Spinne in der Taktik-Spanne, der Lade-Mech bewusst darüber (~118 %, zwischen Taktik und Elite). Vorschau: `docs/preview/p22a_sizes.png`. Die Achsen-Schütze-Zeile der Tabelle oben („Standard 18–22 px“) und die Huscher-Zeile („16–20 px“) sind damit überholt.
- B Korrosiv/Magnetisch/Verflucht: _offen_
- B Anomalien in der Sicherheitsreihe aktiv? _offen_ (Empfehlung: ja)

### A3 – Sensor-Schienenläufer (Sprites & Einbau, wartet auf Nutzer-Abnahme)
- **Was:** `assets/prod/enemies/rail_runner/{idle(4),move(6),telegraph(3),attack(3),recover(2),hurt(1)}_right.png` (48×48-Zellen, ~32 px hoch ≈ Kapitän, Anker 0.5/0.9375, links per flipX); Block `sector1_rail_runner` in `animations.json`; `enemies.json` `spriteReady: true` (damit auch im Raum-Pool, Gewicht 2 ab Ebene 1); Debug-Knopf `+ SCHIENENLÄUFER`.
- **Wie:** Art Gen vereinfachte Neuzeichnung des gewählten Konzepts (`staging/p22a/rail/simple_1.png`) → Posen-Streifen (`gen.sh`: Idle a, Fahren b, Aufladen b, Salve a, Erholen/Treffer a) → `scripts/extract_p22a_rail.py` (Kopie des Mech-Verfahrens: Modus-Downsampling, Maßstab über die Linse, Umriss, Pflaume statt Schwarz). Neu: weiß glühende Linse beim Aufladen bleibt erhalten (Weiß-Inseln an Mint = Licht), Palette 20 Farben, dunkle Rillen ab 42 % (Räder). Aufladen per Flächen-Maßstab (glühende Linse verfälscht das Augen-Maß).
- **KI** (stand schon, A1): fährt nur quer zur Schussachse in die Spieler-Zeile/-Spalte, weicht bei < 90 px zurück, lädt 36 Ticks auf, Salve 3 Schuss (Abstand 10 Ticks), 50 Ticks Erholung. Neu: Schuss kommt aus der Linse (15 px vor, 12 px hoch), Fahrgeräusch `rail_move` alle 26 Ticks.
- **Sound:** eigene Material-Familie (dünne Blechkuppel `dome` + Glaslinse `lens`): `rail_hurt`, `rail_death` (Servo läuft aus, Linse platzt, Kuppel-Teile klappern); dazu `rail_telegraph`, `projectile`, `rail_move`.
- **Prüfung:** Build + 6 Tests grün; im Spiel stalk → plant_telegraph → lunge (Salve) → recover, Schüsse treffen, keine Fehler. Vorschau `docs/preview/p22a_rail_ingame.gif`.
- **A3b (Nutzer: „Schüsse hässlich gepixelt; er fährt auf seiner Rolle, aber die dreht sich nicht und zeigt die Richtung nicht – sieht aus wie ein hoch/runter geschobenes PNG“):**
  - *Richtungen:* neue Front-/Rückansicht (`idle/move/telegraph/attack_{down,up}`, Art Gen von der vereinfachten Referenz). Fährt er senkrecht, dreht er sich in Fahrtrichtung (`EnemyState.view`); schießt er senkrecht, zeigt die Linse nach unten (Front) bzw. leuchtet über der Kuppel (Rücken). Renderer nimmt `<phase>_<view>[_left]`, falls vorhanden, sonst die Seitenansicht.
  - *Räder:* Profil-Lauf in `extract_p22a_rail.py` (`tread`): helle Rillen wandern pro Bild 1 px in Fahrtrichtung über die Reifenblöcke (nur große bräunliche Flächen im unteren Teil, keine Kabel) -> Rollen sichtbar.
  - *Einschränkung:* Bildgenerierung war beim Nachbessern gesperrt (Google-Projekt hat das monatliche Ausgabenlimit erreicht, RESOURCE_EXHAUSTED). Darum: Fahren hoch/runter = Idle-Bilder + Profil-Lauf; Aufladen/Schuss nach oben = Rücken-Idle mit aufhellendem Linsen-Schein (`glow`). Die Rückansicht ist schräg (nach rechts oben), links gespiegelt. Mit wieder freiem Kontingent: eigene Streifen von `simple_up2.png` (gerade von hinten, liegt schon in staging) und Fahr-Streifen mit gemaltem Profil.
  - *Projektil:* Platzhalter-Quadrat (`PlaceholderAtlas`) ersetzt durch Pixel-Art-Plasmakugel mit Schweif (`scripts/extract_p22a_bolt.py` aus Art-Gen-Bild `bolt_a.png`: Kern gefüllt, Stufen nach Randabstand auf einer 5-stufigen Mint-Rampe, harte Kanten), 4 Bilder @12 fps, je Richtung eigenes Sheet (der Pixel-Renderer dreht Sprites nicht), Parade-Fassung Bernstein; Einschlag (Kugel bläht auf → Pixel-Ring) an Wand, Schild, Spieler, Gegner (`boltImpact`).
- **Offen:** Abnahme (zusammen mit dem Lade-Mech); eigene Oben-Streifen, sobald die Bildgenerierung wieder geht.

### A4 – Lade-Mech (Sprites & Einbau, wartet auf Nutzer-Abnahme)
- **Was:** `assets/prod/enemies/loader_mech/{idle,move,telegraph,attack,recover,hurt}_right.png` (64×64-Zellen, ~40 px hoch, Anker 0.5/0.9375); Animationsblock `sector1_loader_mech` in `data/animations.json` (links per flipX); `enemies.json` `spriteReady: true`; Debug-Button `+ LADE-MECH`.
- **Wie:** Art Gen (Streifen je Animation) → `scripts/extract_p22a_mech.py`: Weiß-Freistellung, gleiche Zellen mit Schnitt an der dünnsten Spalte, Skalierung über Visier, Modus-Downsampling (siehe A4b), `clean_sprite`, Silhouetten-Umriss, Pflaume statt Schwarz.
- **Warum:** scharfe Pixel wie Kapitän/Krabbler; Grundton Blaugrau + Mint-Visier passt zur Familie, Akzente dürfen abweichen.
- **Prüfung:** 6 Tests + Build grün; Phasenfolge im Spiel stalk→plant_telegraph→lunge→recover. Vorschau `docs/preview/p22a_mech_ingame.gif`.
- **A4b Schärfe:** Nutzer-Befund „unscharf, nicht wie der Rest“ → Mitteln/Median/`match_house_palette` raus; Modus-Downsampling (16 Farben aus dem Rohbild, dunkle Linien nur bei Mehrheit), `clean_sprite`, 1-px-Silhouetten-Umriss. Farben dürfen abweichen (Messing/Moos/Rost = Abwechslung, Nutzer-OK). Vergleich `docs/preview/p22a_mech_vs_team.png`.
- **A4c (Nutzer: „zu klein, nicht träge/gefährlich genug, Reichweite zu klein“):** Sprite 40 → 52 px (Zelle 80×80, Anker 0.5/0.95, ~150 % Kapitän), breiterer Schatten. Träge: speed 22, Drehung 1,1°/Tick, Lauf 5 fps, Idle 4 fps, Stampfschritt alle 36 Ticks (Staub, Wackeln 0,7, `sfx:mech_step`). Gefährlich: Ausholen 50 Ticks (`sfx:mech_windup`), Vorstoß 280 px/s · Drag 0,93 · 22 Ticks = ~53 px (vorher ~24), Trefferzone 36×30 / reach 22, engage 84, Schaden 24, Wackeln 3,6 beim Losstoßen, Aufschlag am Ende mit Staub + Wackeln (`sfx:mech_slam`). Test `enemy_ai` prüft Treffer aus ~80 px, Vorstoß ≥ 45 px, Stampfschritte.
- **Offen:** Abnahme; Schild bei Zielrichtung hoch/runter (Sprite kennt nur links/rechts) → ggf. Varianten.

### S – Sound-Rework (4. Runde eingebaut, wartet auf Abhören im Spiel)
- **Warum:** Nutzer-Befund „Töne brauchen ein komplettes Rework, Schlagsounds passen nicht, Gegner brauchen eigene Töne“. Bisher waren alle ~35 Töne Oszillator-Pieptöne (`AudioEngine.ts`, Sägezahn/Rechteck-Sweeps).
- **Entscheidung (Nutzer):** Quelle Gemini/Lyria + Vorhörseite, Stil wie Moonlighter (weich, warm, dumpf, befriedigend). Externe Sound-Seiten sind aus der Umgebung gesperrt.
- **Katalog:** `scripts/sfx_catalog.json`, 47 Töne (Spieler/Waffen, je Gegner: Krabbler, Spinne, Lade-Mech, Schienenläufer; Welt, UI) mit Prompt, Art (impact/whoosh/tonal/mech) und Längen-Fenster.
- **Erzeugen:** `scripts/gen_sfx.py gen` (Lyria 3 Pro, ~60 s „Aufnahmesitzung mit Varianten und Stille“ je Ton, Rohclips in `assets/staging/sfx/raw/`, gitignored) → `slice` (Ereignisse an Pausen/Anschlägen schneiden, Bewertung nach Art + Isolation, damit Einzel-Effekte statt Takt-Ausschnitten gewinnen; 4 Kandidaten L1–L4). Lyria ist ein Musik-Modell: viele Clips sind rhythmisch/tonal, darum zusätzlich `scripts/synth_sfx.py` → 2 Offline-Synth-Kandidaten S1/S2 je Ton (Schichten aus Thump, Klick, Bandrauschen, Metall-Resonanz, Servo, Glocke, Knistern; Tiefpass + kleiner Raumhall).
- **Auswahl:** Vorhörseite `tools/sound_lab/index.html` (claude.ai-Artifact „STARLIGHTER Sound-Auswahl“; je Ton ein MP3 mit allen Kandidaten, Web-Audio-Abschnitt). Nutzer schickt den Auswahl-Text → `python3 scripts/gen_sfx.py pick key=L2 key=S1 key=keiner ...` schreibt `assets/prod/audio/<key>.wav` (22 kHz mono) und setzt `ready` in `data/sfx.json`.
- **Spiel:** `AudioEngine` spielt Samples (Tonhöhen-Streuung, Stimmen-Grenze, 35-ms-Sperre gegen Doppelungen, Master-Kompressor); ohne Datei weiter der alte Synth-Ton (Übergangstabelle `SYNTH_FALLBACK`). `data/sfx.json`: `alias` alte → neue Namen (z. B. `slash` → `blade_swing`). Gegner-eigene Töne: `enemies.json` `sfx` {telegraph, attack, hurt, death, step, stuck}, ausgelöst über `enemySfx()` (enemyAi.ts) in KI und Sim; `hurt` kommt zusätzlich zum Waffen-Treffer (Material des Gegners). Leerer Ton-Name = stumm (`EventBus.sound`).
- **S2 (Nutzer: „Lyria-Töne sind Quatsch, klingt nach Musik – selbst erzeugen“):** Lyria verworfen. Nur noch `scripts/synth_sfx.py`, je Ton 4 Charakter-Varianten: A warm (Grundrezept), B weicher/dumpfer (Tiefpass ×0,7), C tiefer/schwerer (0,8× abgespielt), D heller/knackiger (1,22×). Zufall je Ton/Variante fest (crc32) -> reproduzierbar. Vorhörseite zeigt A–D; `gen_sfx.py pick key=A..D|keiner`.
- **S3 (Nutzer: „muss alles passend sein, Schwerthieb, der abprallt oder trifft, sauber zusammen“; Set A übernehmen):** Rezepte als Klang-Familien mit geteilten Bausteinen (`synth_sfx.py`): Plasmaklinge `blade_ring`/`blade_edge` in Schwung, Finisher, Treffer, Abprallen, Parade, Waffenwechsel; Treffer = Klingen-Anschlag + dumpfer Körper (Schwerpunkt ~420 Hz, 0,32 s), Abprallen = gleicher Anschlag + heller Panzer-Klang ohne Körper (~910 Hz, 0,54 s). Großschwert `great_ring` (300 Hz). Schild `shield_ping` 1400 Hz in Schild hoch/Block/Parade/Bruch. Kapitän Keramik. Gegner-Material in allen Tönen eines Gegners: Krabbler Blechpanzer `shell` (~1 kHz), Spinne Messing `brass` + Bohrer `drill`, Mech Stahl `steel` (260 Hz) + Hydraulik; Tod = Material-Teile fallen (`clatter`). Gegner-`hurt` setzt 12 ms nach dem Waffen-Anschlag ein (Waffe führt, Material antwortet). Fix in der Sim: abgeprallter Hieb spielte zusätzlich den Treffer-Ton -> Treffer-Ton nur noch bei echtem Schaden. `gain`-Hierarchie in `sfx.json`, Master 0,8 (Szenen-Summen bis ~1,2). Szenen-Prüfung (Schwung+Treffer+Material, Abprallen, Großschwert, Tod, Mech-Stoß auf Schild) per Spektrogramm/Messung. **Set A für alle 47 Töne übernommen** (`assets/prod/audio/*.wav`, 1,3 MB, alle `ready`); im Spiel laden alle 47 (200), keine Fehler.
- **S4 (Nutzer: „klingt kein bisschen passend, zu laut, nicht harmonisch zum Setting, wie ein billiges Web-Game; keine Lauf- oder Rollgeräusche“):** Referenz-Analyse der Pre-Release-Videos (`art-references`, nur Messung, nichts übernommen): Gameplay-Clip −21 LUFS *mit* Musik; Effekte liegen nur ~6 dB über einem durchgehenden Klangbett; Spektrum fällt steil (−9 dB 250–800 Hz, −19 dB 0,8–2,5 kHz, −28 dB 2,5–6 kHz ggü. Bass), über 6 kHz fast nichts; Effekte kurz (50–150 ms), keine stehenden Töne. Unsere Fassung: jede Datei auf −1 dBFS Spitze, helle Sinus-„Pings“ (Klinge 2,25 kHz, Schild 1,4 kHz), kein Bett, kein Raum → „aufgeklebt“. **Umbau:** (1) Metall-Klänge über Rauschstoß + Resonatoren statt Sinus (klingt nach Gegenstand), Nachklang −30 %, Tonhöhen gesenkt (Klinge 1,45 kHz, Schild 880 Hz, Krabbler 760, Spinne 1050, Melodien eine Oktave tiefer), Servos Dreieck statt Sägezahn, Rauschen ≤ 5,2 kHz, Tiefpass je Art 3,6–6 kHz, weiche Sättigung. (2) Normierung auf gleiche Lautheit (lautestes 50-ms-Fenster −14 dBFS) und `gain` aus Ziel-Pegeln (Treffer ≈ −18, Schwung −25, Schritt −31, Atmo −34 dBFS). (3) AudioEngine: gemeinsamer Stationsraum-Hall (Convolver, 0,45 s, Send je Ton), Master-Tiefpass 6,5 kHz, sanfterer Kompressor, Master 0,9 (Kampfszene ≈ −24 LUFS). (4) Neu: **Schritte** des Kapitäns (`step`, 6 Fassungen im Wechsel, Pegelstreuung; Takt aus der Animation: Laufen alle 12 Ticks, Gehen 20, hoch/runter 15), **Ausweichrolle** (`dash` = Rascheln + zwei gedämpfte Keramik-Kontakte + Landung statt Wusch), **Raum-Atmo** (`amb_station`, 18,5-s-Schleife: Anlagen-Brummen, Luft, ferne Ächzer/Tropfen, sanft eingeblendet, stumm mit Mute). Erzeugen: `python3 scripts/synth_sfx.py --prod [key …]` schreibt direkt nach `assets/prod/audio` (22 kHz). Hörprobe (Offline-Nachbau der Mischung): `docs/preview/p22s6_hoerprobe.mp3 (ersetzt die S4-Probe)`. Geprüft: Build + 6 Tests grün, im Browser 54 Dateien 200, 7 Schritte in 2 s Laufen, Rolle + Atmo-Schleife starten, keine Fehler.
- **S5 (Nutzer: „klingt fröhlich wie Spielhalle/Glücksspielautomat, nicht nach Geheimnis, Gefahr, Abgrund“):** Ursache = helle Glocken-Arpeggien in Dur (Truhe C-E-G, Relikt, Heilung, Geheimnis-Glitzern, Stim, UI-Bling, Schild-Glas-Ping, Telegraph-Piepser). Ersetzt durch: `drone` (wenige tiefe, leicht verstimmte Teiltöne mit Schwebung, langsam ein-/ausgeblendet) und `bowl` (gedämpfte, unharmonische Metallschale) – Truhe = Riegel, knarrender Deckel, dumpfes Aufliegen + leiser Moll-Klang; Relikt = Schale + Moll-Terz; Geheimnis = Grollen (55/82 Hz) + dissonanter Klang (kleine Sekunde/Tritonus); Heilung = Atem + warme tiefe Quinte; UI = Relais-Klicks ohne Ton; Schild = Energie-Summen statt Glas; Parade = Klinge + fallendes Rauschen; Schienenläufer-Telegraph = aufsteigendes Laden statt Piepen. Raum-Atmo: Abgrund-Drone (41/62 Hz), Wind aus der Tiefe, seltene ferne Schläge, leises dissonantes Singen; −31 statt −34 dBFS. Hörprobe `docs/preview/p22s6_hoerprobe.mp3` (Kampf → Truhe → Relikt → Geheimnis → Heilung).
- **S6 (Nutzer: „klingt immer noch sehr hoch; muss komplett atmosphärisch passen, Kampf-Sounds wie in anderen Space-/Adventure-Games und Moonlighter“):** Messung: Schwerpunkt (Spektral-Zentroid) vieler Kampf-/Gegner-Töne lag bei 1,5–2,6 kHz. **Umbau:** Bausteine global tiefer/dunkler – Anschlag-Klick-Band ≤ 2,6 kHz, Rauschen ≤ 3 kHz, Wusch-Sweep ≤ 1,8 kHz, Servos ≤ 1,3 kHz, Tiefpass je Art 1,8–3 kHz; alle Material-Familien knapp eine Oktave tiefer (Klinge 720 Hz, Rüstung 300, Krabbler-Panzer 420, Spinnen-Messing 540, Mech-Stahl 160, Schienenläufer-Kuppel 360, Linse 780). Kampf nach Action-Adventure-Muster neu: **Schwung** = Luftkörper-Wusch 200–900 Hz; **Treffer** = tiefer Schlag (~125 Hz) + kurzer Knack + gedämpftes Knirschen 0,4–1,6 kHz + leiser Klingennachklang; **Großschwert** 110–600 Hz mit Bodenschlag ~90 Hz; **Block/Parade** = dumpfer Schlag statt Klingeln; Gegner-Angriffe/Telegraphs/Projektil/Türen/Truhe/UI ebenfalls tiefer. Engine-Master-Tiefpass 6,5 → 4,2 kHz. Ergebnis: Zentroide jetzt 50–650 Hz (nur Zerfall 870 Hz), Anteil über 2 kHz ≤ 1,4 %. Hörprobe `docs/preview/p22s6_hoerprobe.mp3` (ersetzt S5). Geprüft: Build + 6 Tests grün, Browser 56 Dateien 200, Schritte/Rolle/Atmo laufen.
- **Geprüft:** 6 Tests + Build grün; Probe-Auswahl lädt im Spiel (`*.wav` 200), danach zurückgesetzt.
- **Offen:** Nutzer-Auswahl übernehmen, im Spiel abhören, Lautstärken (`gain`) nachjustieren; Töne mit „keiner“ neu erzeugen (Prompt anpassen) oder Synth-Rezept nachbessern.

