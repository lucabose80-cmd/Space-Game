# Paket 2.1.5 – Integrations-Fixes nach Playtest 2.1.4 (Plan für Sonnet)

Quelle: Vercel-Playtest des Nutzers nach 2.1.4 (Foto Kryo-Raum + Textfeedback). Jedes Teilpaket ist einzeln umsetzbar,
hat Ursache → Lösung → Dateien → Schritte → Abnahme. **Grundregel für alles hier:** Was nicht sauber integriert werden
kann, wird **weggelassen** statt als „Sticker“ draufgelegt (Nutzer-Vorgabe).

Pflicht vor jedem Teilpaket: `AGENTS.md`, `HANDOFF.md` lesen. Nach jedem Teilpaket: Build
(`pnpm --filter @workspace/starlighter run build`), Ingame-Screenshot (Dev-Hook `window.__sim`, siehe HANDOFF),
`TASKS.md` abhaken, `HANDOFF.md` 3–5 Zeilen (Was/Wie/Warum), lokal committen. **Nicht pushen** ohne Nutzer-Auftrag.

---

## Befund (Analyse vom 2026-12-02, Screenshots in-game + Asset-Sheets + Moonlighter-Re-Analyse)

| # | Nutzer-Feedback | Gemessene Ursache |
|---|---|---|
| 1 | Kiste: Farbe besser, Design (zu + offen) deutlich schlechter | 2.1.4-C hat die **Silhouette** ersetzt (flacher Olivkasten ohne gewölbten Deckel, offener Deckel = leere helle Fläche ohne Innenraum). Das 2.1.3-Design (gewölbter Deckel, Messingbänder, Schloss) war besser; nur die Farbe war falsch. |
| 2 | Dreck-Partikel wie Sticker → lieber weglassen | `stampFloorDecals()` stempelt Flecken (gesättigtes Cyan/Orange/Dunkelbraun, Alpha 0.78) + ~40 graue Krümel mit hartem Kontrast. Sie folgen weder dem Licht des Decks (Lichtkegel/Vignette) noch dessen Farbfamilie. In Moonlighter sind Boden-Krümel **Ton-in-Ton** (gleiche Farbfamilie, ±1 Helligkeitsstufe). |
| 3 | Müll (außer Tonne) wirkt wie Sticker, nicht wie Moonlighter-Steine/Reihen | `debris_scrap/pipes/thruster` sind Einzelobjekte mit eigener, kontrastreicher Palette (Türkis-Akzente, Blaugrau) und einem generischen Ellipsen-Schatten. Moonlighter (Re-Analyse `203669f2`, `9347507c`, `b24046fa`): Steine sind **aus dem Material des Bodens** (gleicher Farbton, oben heller, Front dunkler), stehen in **Clustern/Reihen** (Barrieren), haben einen **gebackenen Kontaktschatten** und keinen Leuchtakzent. |
| 4 | Geheimloch erkennbar, aber Ränder „drübergepixelt“, keine eigenen Sprites | 2.1.4-J zeichnet Rand-Pixel + Puls-Rechtecke zur Laufzeit per `Graphics.rect` über die normale Grube. Die Grube selbst nutzt den Standard-Grubenrahmen. Moonlighter: Löcher haben **eigene, gezackte Bruchkanten-Kacheln** im Tileset. |
| 5 | Boss-Luke: Fahrstuhl ist schon unten, fährt nicht hoch → sieht aus wie Abgrund. Roboter „flitscht“ beim Abstieg durchs Bild | `boss_hatch_shaft.png` enthält die Plattform **tief im Schacht** (statisch). Beim Abstieg wird nur die Kapitän-Textur unten **abgeschnitten** (`hatchSink`-Crop), Plattform bewegt sich nicht. |
| 6 | Rohr-Übergänge in die Wand weiterhin schlecht; ein Rohr hängt nicht mehr an der Kryo-Kammer | Im gebackenen `sector1_heal_bg.png` (auch `boss_bg`, `camp_bg`) enden Rohre an der Wandlinie **flach abgeschnitten** (2.1.4-I hat die Wand aus dem Basis-Deck zurückkopiert → harte Kante). Oben rechts endet ein dunkles Rohr diagonal **vor** dem Kammer-Sockel. |
| 7 | Türen: Lücken unten, überragen Wandpixel, seitliche verzerrt. Sollen als Teil der Wand generiert werden, pro Richtung einzeln, ≥ 10 Frames, keine Verzerrung | `door_wall_*` sind 7-Frame-**Overlays**, deren Silhouette aus der alten `door_leaf`-Alpha stammt, nicht aus der realen Türöffnung im Deck → 1–3 px Lücken (dunkle Linien) und Überstand. W/E wurden aus einer Nordwand-Textur (`PATCH`) **umgefärbt/umgemappt** → wirken schräg/verzerrt. Nur 7 Frames → ruckig. |

---

## Reihenfolge (6 Sessions)

| Session | Teilpakete | Grund |
|---|---|---|
| 1 | **A** Decals raus + J-Overlay raus · **F** Rohr-Enden | Sofort sichtbarer Gewinn, reine Entfernung / BG-Edit |
| 2 | **C** Kiste (altes Design, neue Farbe, 10 Frames) | Isoliert, ein Asset |
| 3 | **D** Türen als Wandsegmente (4 Richtungen, 12 Frames, Naht-Test) | Größtes Asset-Paket |
| 4 | **E** Boss-Lift (Plattform fährt hoch / mit Roboter runter) | Sim + Render + 2 Assets |
| 5 | **B** Trümmer nach Moonlighter-Prinzip | Asset-Set + Platzierung |
| 6 | **G** Geheimschlucht mit eigenen Bruchkanten-Sprites | Asset-Set + BG-Komposition |

---

## A – Boden-Decals & Laufzeit-Rand der Geheimschlucht entfernen

**Ziel:** Keine Sticker mehr. Boden wirkt wie vor 2.1.4-E (sauberes Deck), Variation kommt nur noch aus dem Deck selbst.

**Dateien:** `src/render/PixelWorldLayer.ts`, `data/decals.json`, `assets/prod/props/decals_*.png`.

**Schritte:**
1. Aufruf von `stampFloorDecals(...)` in `ensureRoomBackgroundComposed` entfernen; Methode, `decalImgs`, Ladecode (Zeilen ~386–392) und `import decalsData` löschen.
2. `assets/prod/props/decals_{stains,crumbs,heaps}.png`, `data/decals.json`, `scripts/extract_p214_decals.py` löschen (Git-Historie reicht als Rückweg).
3. Im Block „Secret chasm hint“ die 2.1.4-J-Rechtecke (Puls-`rect`s + Warnband-Schleifen) entfernen; nur die Staub-Motes bleiben (2 immer, 4 nah). Die eigentlichen Rand-Sprites kommen in **G**.
4. `docs/VISUAL_REFERENCE_ANALYSIS.md` Abschnitt „Prop-Komposition“: Zeile „Boden nie leer“ ergänzen um: *„Nur Ton-in-Ton (±1 Helligkeitsstufe der Deck-Farbe). Kontrastreiche/gesättigte Decals verboten – lieber weglassen.“*

**Abnahme:** Start-, Kampf-, Kryo-Raum-Screenshot ohne Krümel/Flecken; Build grün; `reach`/`blockers`-Tests grün.

---

## F – Rohr-Enden in Spezialräumen (Kryo, Boss, Camp)

**Ziel:** Kein Rohr endet flach an der Wandkante oder lose im Raum. Jedes Rohrende ist eines von drei **sauberen Enden**:
(a) taucht in ein **Bodengitter** ab, (b) endet in einem **Flansch mit Bolzen** im Boden, (c) ist **gebrochen/defekt** (abgerissenes Ende, 2–3 Splitter, kleine Öllache Ton-in-Ton). Das nicht verbundene Rohr bei der Kryo-Kammer wird **an den Sockel angeschlossen** oder bekommt Ende (b).

**Ursache:** Rohre im Set-Piece-BG laufen bis zur Wand; 2.1.4-I hat die Wand aus dem Basis-Deck zurückkopiert → harte Schnittkante.

**Dateien:** neu `scripts/fix_p215_pipe_ends.py`, neu `assets/prod/props/pipe_ends.png` (Sheet), `assets/prod/sector1_{heal,boss,camp}_bg.png`, `data/pipe_ends.json`.

**Schritte:**
1. **Enden inventarisieren:** Für jedes der 3 BGs die Rohrenden an der Wandkante (Raum-Innenkante: oben y≈74, unten y≈310, links x≈62, rechts x≈578 – exakt per Script messen: Spalten/Zeilen, in denen Rohrfarbe direkt an Wandfarbe grenzt) und lose Enden auflisten → `data/pipe_ends.json` (`{bg, x, y, dir, endType}`), Typ pro Ende von Hand wählen: Wand oben → (a) Gitter, seitlich → (b) Flansch, 1–2 pro Raum → (c) defekt.
2. **Assets generieren** (`gen_asset.py`, Refs: Crop des Rohres aus `sector1_heal_bg.png` + `assets/refs/crate_sector1_ortho_master.png` als Stil-Anker):
   Ein Sheet mit 3 Endtypen × 2 Ausrichtungen (vertikal/horizontal), Rohrdurchmesser **exakt** wie im BG (messen, ca. 6–8 px), Licht oben-links, Palette `sector1_corvette.json`, kein Schwarz (Plum `#281e22`).
   Pipeline: `crisp_median_downsample` → `map_to_palette` → `finalize` (`p213_common.py`). **Keine Größenänderung nach dem Downsample.**
3. **Einbacken:** Für jedes Ende: Rohr ab dem Endpunkt bis zur Wand mit Bodenpixeln aus `sector1_open_deck_bg.png` (gleiche Koordinaten) überschreiben (Boden ist dort identisch), dann End-Sprite pixelgenau auf den Rohrstumpf setzen, 1-px Plum-Kontaktschatten unten. Das lose Rohr bei der Kammer: Verbindungsstück bis zum Sockel aus dem Rohr selbst verlängern (Rohr-Spalte kopieren) oder Ende (b).
4. `check_prop_integration.py` gegen die 3 BGs laufen lassen.

**Abnahme:** Zoom-Screenshot (×3) aller Rohrenden je Raum: kein Ende berührt die Wand, keine flache Schnittkante, keine Lücke. Kryo-Kammer: jedes Rohr hat Anschluss oder ein sauberes Ende.

---

## C – Kiste: 2.1.3-Silhouette + Rost-Titan-Farbe + 10 Öffnungs-Frames

**Ziel:** Das bessere Design (gewölbter Deckel, 2 Metallbänder, Schloss in der Mitte, Füße) aus 2.1.3, aber als **Metall-Bergungskiste** in der 2.1.4-Farbe (gealtertes Oliv-Titan, Rost an Kanten, Messingbänder). Offen: **Innenraum sichtbar** (dunkler Innenboden Plum, Deckelinnenseite mit Querstrebe, leichtes Bio-Mint-Glimmen vom Inhalt).

**Ursache:** 2.1.4-C hat neu generiert statt umgefärbt → Silhouette verloren, Offen-Frame zeigt flache Deckelinnenseite ohne Tiefe.

**Dateien:** neu `scripts/extract_p215_crate.py`, `assets/prod/v7_crate_sector1.png`, Renderer-Stelle des Kisten-Frames (`PixelWorldLayer.ts`, Suche `v7_crate`), `GoldenRoomSim` `openingTicks`.

**Schritte:**
1. **Basis = 2.1.3-Kiste** aus Git: `git show 6c51ef1^:artifacts/starlighter/assets/prod/v7_crate_sector1.png` (4 Frames à 32×40). Silhouette/Alpha bleibt **pixelgleich**.
2. **Umfärben statt neu generieren:** Holz-Töne → Oliv-Titan-Rampe aus `CRATE_PAL` (`extract_p214_crate.py`), Bänder → Messing, Rost-Akzente nur an Unterkante/Ecken (aus 2.1.4-Kiste übernehmen: Pixel, die dort Rost sind, mappen). Mapping per Helligkeitsrang (Luma-Rampe Holz → Luma-Rampe Titan), nicht per Farbabstand.
3. **Offen-Zustand neu malen** (Art-Gen mit 2.1.3-Offen-Frame als Ref, Prompt: „same chest, lid open 110°, dark interior visible, faint mint glow, metal salvage chest“), danach auf exakt 32×40 Raster und Palette.
4. **10 Frames** (Deckel 0° → 110°): Frames 0, 4, 9 sind die gemalten Keyframes (zu / halb / offen); dazwischen **keine Interpolation per Skalierung**, sondern Deckel-Zeilen als Streifen um ganze Pixel verschieben (Deckel = oberer Teil, Zeilen pro Frame nach oben schieben/stauchen durch Zeilen-Weglassen). Sheet 320×40.
5. Renderer: Frame-Index `round(min(1, openingTicks/OPEN_TICKS) * 9)`; `OPEN_TICKS` so, dass 10 Frames ≈ 12 FPS (≈ 50 Ticks).
6. `check_prop_integration.py` (Kanten-Plum, Palette).

**Abnahme:** Zoom-Screenshot zu/halb/offen neben der 2.1.3-Kiste: Silhouette identisch, Farbe = Rost-Titan, offen mit sichtbarem Innenraum.

---

## D – Türen als Wandsegment-Sprites (pro Richtung einzeln, 12 Frames, nahtlos)

**Ziel:** Jede Tür ist ein **ausgeschnittenes Stück der echten Wand** (Rahmen-Pfeiler, Sturz, Schwelle), in dem sich die Schotthälften bewegen. Offen-Frame = **pixelidentisch** zum Deck → keine Naht. Keine Verzerrung: jede Richtung eigene Generierung, nie umgemappt/gestreckt.

**Ursache:** Overlay-Silhouette aus `door_leaf`-Alpha ≠ echte Kavität im Deck → Lücken/Überstand; W/E aus Nordwand-Textur umgemappt → verzerrt; 7 Frames.

**Dateien:** neu `scripts/extract_p215_doors.py`, neu `scripts/tests/door_seam.test.py` (oder `.ts`), `assets/prod/props/door_wall_{n,s,w,e}.png` (ersetzen), `data/door_wall.json`, `PixelWorldLayer.ts` (`DOOR_WALL_FRAMES`, `doorFrameTex`, Position je Richtung).

**Schritte:**
1. **Segment-Rechteck je Richtung festlegen:** Aus `sector1_open_deck_bg.png` (und gegenprüfen mit `cargo_deck`, `heal`, `boss`, `camp` – alle müssen an den Türstellen identische Pixel haben; Abweichungen auflisten und ggf. dort aus dem Basis-Deck angleichen) das Rechteck der **ganzen Türnische inkl. Rahmen** bestimmen (Rahmen-Pfeiler bis Wandfuge). Das ist das Sprite-Format, z. B. N ≈ 76×66, W ≈ 54×88 (die vorhandenen `wall_plug_*`-Maße als Startwert).
2. **Kavitätsmaske** = Pixel im Segment, die im Deck dunkler „Durchgang“ sind (Luma < Schwelle + zusammenhängend vom Durchgang aus, Flood-Fill). Nur dort dürfen sich Pixel zwischen Frames ändern.
3. **Geschlossen-Keyframe generieren, je Richtung eigener Aufruf** (`gen_asset.py`, Ref = das Segment-Crop ×8 nearest hochskaliert + `wall_plug_*` als „so sieht geschlossene Wand aus“): Prompt „fill the doorway with a heavy two-leaf sliding bulkhead door made of the same wall plates, same perspective, same light, nothing else changed“. Für N/S: Hälften fahren **seitlich**; für W/E (Seitenwände in 3/4-Sicht): Hälften fahren **hoch/runter** entlang der schrägen Laibung.
4. Downsample auf **exakt** Segmentgröße (`crisp_median_downsample`, kein Nachskalieren), Palette, dann **außerhalb der Kavitätsmaske mit Deck-Pixeln überschreiben** (garantiert Nahtlosigkeit).
5. **12 Frames ohne Verzerrung:** Die zwei Türhälften (aus dem Keyframe per Maske links/rechts bzw. oben/unten der Mittelfuge) werden pro Frame um **ganze Pixel** in den Rahmen geschoben (Ease-in-out, Offsets aus Tabelle), Teil außerhalb der Kavität wird abgeschnitten, freigelegte Fläche = Deck-Pixel (offener Durchgang). Frame 0 = zu, Frame 11 = offen = Deck. Plus 1-px Plum-Schatten an der Vorderkante jeder Hälfte. Sheet = 12 × Segmentbreite.
6. Renderer: `DOOR_WALL_FRAMES = 12`, Sprite an Segment-Position (ersetzt den alten Overlay-Versatz), `zIndex` wie Wand. Animationsdauer bleibt `DOOR_CLOSE_TICKS` (12 Frames ≈ 2 Ticks/Frame bei 24 Ticks; bei Bedarf auf 30 Ticks verlängern).
7. **Naht-Test** `door_seam`: für jede Richtung Frame 11 vs. Deck-Crop → 0 Pixel Differenz; Frames 0–10: Differenzen **nur** innerhalb der Kavitätsmaske. Test failt sonst.

**Abnahme:** Naht-Test grün; ×3-Zoom aller 4 Richtungen zu/halb/offen; keine dunklen Linien unten, kein Überstand, W/E ohne Schräglage/Verzerrung; Ausgangs-Sequenz (2.1.4-G) läuft flüssig.

---

## E – Boss-Lift: Plattform fährt hoch, dann mit dem Roboter runter

**Ziel:** Moonlighter-artiger Lift. Ablauf:
1. Luke entriegelt (LEDs grün) → Lukenhälften fahren auf (bestehend).
2. **Plattform fährt aus dem Schacht hoch** bis Bodenhöhe (≈ 1,2 s): Plattform-Sprite wird von „tief“ (kleiner um 2 Stufen, dunkler, weiter unten) zu „Bodenhöhe“ (volle Größe, normales Licht) animiert, darunter der dunkle Schacht. Erst danach ist die Luke begehbar/`[E]` aktiv.
3. `[E]` → Kapitän läuft auf Plattform-Mitte (bestehend `walk`), Lift-Summen + kurzes Ruckeln (1 px, 6 Ticks).
4. **Plattform + Kapitän fahren gemeinsam runter** (≈ 1,5 s): beide gleicher y-Versatz, Abdunklung pro Stufe; **Clipping am Schachtrand** (Maske = Lukenöffnung), nicht Textur-Crop. Kapitän bleibt vollständig sichtbar, bis der Schachtrand ihn verdeckt.
5. Lukenhälften schließen über dem Schacht (bestehend `close`), dann `descendToNextFloor`.

**Ursache:** Plattform ist Teil von `boss_hatch_shaft.png` (statisch unten); Abstieg = Kapitän-Crop („flitscht“).

**Dateien:** `assets/prod/props/boss_hatch_shaft.png` (nur noch leerer Schacht), neu `assets/prod/props/boss_lift_platform.png` (Draufsicht-Plattform mit Warnstreifen, Breite = Lukenöffnung − 4 px), neu `boss_lift_platform_steps.png` (optional: 4 vorgerechnete Tiefenstufen, kleiner/dunkler, statt Laufzeit-Skalierung), `scripts/extract_p215_lift.py`, `GoldenRoomSim.ts` (`ExitSequenceState.phase` + `'lift_up'`, `'ride'`), `PixelWorldLayer.ts` (Hatch-Block ~Zeile 1040, Kapitän-Block `hatchSink` ersetzen).

**Schritte:**
1. Assets: Plattform aus aktuellem `boss_hatch_shaft.png` ausschneiden (sie ist schon gezeichnet), auf Bodenhöhen-Größe bringen (Neugenerierung, falls Upscale nötig wäre – **nie hochskalieren**), Schacht-Sprite ohne Plattform (Lücke mit Schachtwand-Textur füllen). Tiefenstufen als **eigene vorgerenderte Sprites** (je −6 % Größe per `crisp_median_downsample`, −1 Helligkeitsstufe per Palette), damit zur Laufzeit nicht skaliert wird.
2. Sim: Prop `floor_hatch` bekommt `liftTicks` (0 → `LIFT_UP_TICKS = 72`) nach vollständiger Öffnung; Interaktion erst bei `liftTicks === LIFT_UP_TICKS`. Exit-Sequenz: `walk` → `ride` (90 Ticks) → `close` → descend. Kapitän-Position im Sim bleibt Plattformmitte; Render-Versatz aus `ticks`.
3. Renderer: Container `liftLayer` mit Rechteck-Maske = Lukenöffnung (eine `Graphics`-Maske, pixelgenau, ganzzahlige Koordinaten). Darin: Plattform-Stufe + Kapitän-Sprite mit gleichem y-Versatz (ganze Pixel). Alten `hatchSink`-Crop entfernen.
4. Beim Betreten eines bereits geräumten Boss-Raums (`openTicks = HATCH_OPEN_TICKS`): Plattform steht oben (`liftTicks` voll).
5. Test `exit.test.ts` erweitern: Interaktion vor Lift-oben gesperrt; Sequenz-Phasen-Reihenfolge; descend erst nach `close`.

**Abnahme:** Frame-Strip (Playwright, `__adv`) Lift hoch → Fahrt runter → zu: Plattform sichtbar auf Bodenhöhe, bevor man sie betreten kann; Roboter fährt **auf** der Plattform ab, wird vom Schachtrand verdeckt, kein Springen/Abschneiden.

---

## B – Trümmer nach Moonlighter-Prinzip (Material statt Sticker)

**Ziel:** Hindernisse sehen aus wie **heruntergefallene Teile dieses Schiffs**: Deckplatten-Brocken, eingestürzte Wandverkleidung, Träger-Stücke – im **Material und Farbton von Boden/Wand**, gruppiert in **Clustern und Reihen**, mit gebackenem Kontaktschatten. Die Tonne bleibt (Nutzer: passt). `scrap/pipes/thruster` entfallen.

**Regeln (aus Re-Analyse Moonlighter-Dungeon-Clips):**
- Farbe: nur Rampen aus Deck-/Wandpalette (Rostbraun, Stahlgrau des Decks), Oberseite +1 Stufe heller, Front −1/−2 Stufen, Unterkante Plum. **Keine** Türkis-/Leuchtakzente auf Trümmern.
- Form: 3/4-Volumen (Deckfläche + Frontfläche sichtbar), Größen in 3 Stufen: klein 12–16 px, mittel 20–28 px, groß 32–44 px breit.
- Anordnung: **Reihen** von 3–6 Brocken entlang einer Kachelachse (bilden Barrieren/Gänge) oder **Cluster** 1 groß + 2–3 klein an Wand/Ecke/Grubenkante. Nie einzeln mitten im Raum.
- Schatten: weicher Plum-Kontaktschatten (2 Stufen, kein Blur) **ins BG gebacken** für feste Brocken; zerstörbare Brocken eigener kleiner Schatten-Sprite.

**Dateien:** neu `scripts/extract_p215_rubble.py`, neu `assets/prod/props/rubble_{s,m,l}.png` (je 3 Varianten), `data/room_templates.json` (Debris → `rubble` Gruppen), `types.ts` `DebrisKind` (+ `'rubble_s'|'rubble_m'|'rubble_l'`, `scrap|pipes|thruster` raus), `GoldenRoomSim` (Kollisions-Größen), `PixelWorldLayer.ts` (Debris-Block ~Zeile 1093; feste Brocken + Schatten ins BG-Canvas stempeln wie Wand-AO), `check_prop_integration.py`.

**Schritte:**
1. Art-Gen mit Refs = Crop Deckplatte + Wandplatte aus `sector1_open_deck_bg.png` (×8 nearest) + 1 Moonlighter-Felsen-Frame **nur als Form-/Licht-Referenz** (nicht ins Bundle). Prompt: „broken deck plates and hull chunks made of exactly this metal floor material, 3/4 top-down, top-left light, no glowing parts, isolated on white“.
2. Pipeline wie üblich; danach **Palette auf die 12 häufigsten Deck-Farben** beschränken (`map_to_palette(..., max_colors=…)` mit Deck-Palette statt Gesamtpalette).
3. Templates: je Template 2–4 Gruppen (Reihe/Cluster) an Rand/Grubenkante; `reach.test.ts` muss weiter 150/150 Floors erreichbar melden.
4. Zerstörbar: nur kleine Brocken + Tonne; große Reihen sind fest (Blocker).

**Abnahme:** Screenshot Start/Kampf/Island-Raum: Trümmer farblich nicht vom Boden „abstehend“ (Luma-Differenz Brocken-Oberseite vs. Boden ≤ 25), stehen in Gruppen, Tonne unverändert; `reach`-Test grün.

---

## G – Geheimschlucht mit eigenen Bruchkanten-Sprites

**Ziel:** Die Geheimgrube ist eine **eingebrochene Bodenstelle**: gezackte, abgebrochene Deckplatten als Rand (eigene Kacheln), 1–2 schräg in die Tiefe hängende Plattenstücke, Kabel-/Trägerreste. Damit unterscheidet sie sich vom sauberen Standard-Grubenrahmen ohne Stern/Leuchtpunkte. Schwacher warmer Schein aus der Tiefe als **vorgerendertes Pixel-Sprite** (3 Stufen, gemalt), Puls nur über Alpha (0.10–0.20, 4 s).

**Ursache:** 2.1.4-J malt Rand-Pixel per `Graphics.rect` zur Laufzeit über den Standardrahmen.

**Dateien:** neu `scripts/extract_p215_broken_pit.py`, neu `assets/prod/props/pit_broken_9slice.png` (Ecken/Kanten-Kacheln wie `pit_9slice.png`, gleiche Maße 48×88-Layout), neu `pit_broken_glow.png`, `PixelWorldLayer.ts` (Gruben-Komposition ~Zeile 413/789: für `secretPitIndex` das Broken-Sheet statt Standard; Glow-Sprite statt Rechtecke).

**Schritte:**
1. Layout von `pit_9slice.png` analysieren (Kachelgrößen dokumentieren), Broken-Variante im **identischen Layout** generieren (Ref = Standard-9-Slice ×8 + Deckplatte), damit die bestehende Komposition sie unverändert einsetzen kann.
2. Rand-Kacheln: Plattenkante abgebrochen, 1–3 px Zacken in die Grube, Oberseite Deckfarbe, Bruchkante 1 Stufe heller (Licht oben-links), Unterkante Plum.
3. Glow-Sprite: ovaler, 3-stufiger gemalter Schein (warm Ocker → Bio-Mint am Kern) in Grubenmitte, `alpha` pulsiert per Laufzeit.
4. Staub-Motes (A) bleiben.
5. Gilt nur solange `!secretDiscovered`? → **Nein**, die Bruchkante bleibt dauerhaft (es ist ein Loch im Boden); nur der Schein/Staub endet nach Entdeckung.

**Abnahme:** ×3-Zoom Standardgrube vs. Geheimgrube: Geheimgrube klar als eingebrochener Boden erkennbar, Rand aus Sprites (keine Einzelpixel-Overlays), kein Stern/Chime; Build + Tests grün.

---

## Gemeinsame Qualitätsregeln (für Sonnet)

1. **Nie hochskalieren, nie verzerren.** Jede Richtung/Größe wird einzeln generiert und auf das Zielraster heruntergerechnet.
2. **Naht = 0:** Sprites, die Teil von Wand/Boden sind, werden außerhalb ihres „beweglichen“ Bereichs mit den Deck-Pixeln überschrieben.
3. **Farbe aus dem Raum:** Integrierte Objekte nutzen Rampen der Deck-Palette; Akzentfarben (Türkis/Mint) nur auf Leuchtobjekten.
4. **Lieber weglassen** als Sticker: Wenn ein Asset die Abnahme nach 2 Iterationen nicht schafft, Feature entfernen und in `HANDOFF.md` notieren.
5. Jede visuelle Abnahme mit ×3-Zoom-Screenshot gegen die Nachbarpixel prüfen (Playwright, `deviceScaleFactor: 1`, Crop + `NEAREST`).
