# STARLIGHTER: Technik- & System-Blaupause (Deep-Research-Integration)

> Dieses Dokument übersetzt die zentralen Architektur-, Kampf-, Generator-, Wirtschafts- und UX-Erkenntnisse unserer Deep-Research-Analyse vollständig in STARLIGHTERs eigene Sci-Fi-Welt (Port Solaris, Astro-Barter, Sektoren 1–4, Omega-Anomalie) — ohne Namen, Figuren oder Assets fremder Spiele zu übernehmen. Es ergänzt [STARLIGHTER_MASTER_SPEC.md](STARLIGHTER_MASTER_SPEC.md) und [ENEMY_DESIGN_AI_GUIDELINE.md](ENEMY_DESIGN_AI_GUIDELINE.md).

---

## 1. Render-Pipeline, Farbkontrast & Shader-Härtung

### 9-Stufen-Sorting-Reihenfolge (PixiJS 8)
Innerhalb der `640×360`-Pixelwelt (`nearest` → `4×` `2560×1440` `nearest` → Sharp Bilinear `linear`) und der nativen Overlay-Schichten gilt verbindlich diese Reihenfolge:
`0: Void / PitfallBackdrop` → `1: FloorTiles & HazardPuddles` → `2: GroundDecals & OvalShadows` → `3: DynamicEntities (Y-Sortiert über Bottom-Center-Pivot)` → `4: OverheadWalls & RoofTrim` → `5: LightSuperpositionSprites (Additive / Soft-Light)` → `6: Particles & FloatingCombatText` → `7: CameraPostProcessing` → `8: ScreenSpaceHUD (HTML/CSS cqw)`.

### Beleuchtung & Pixel-Stabilität
- **Sprite-Superposition statt PBR/Echtzeit-Licht:** Keine Normal-Maps oder weichen Echtzeit-Lichtgradienten in der Pixelwelt. Stimmung entsteht aus drei Schichten: (1) globaler **Ambient-Tint** (Multiply pro Sektor/Tageszeit), (2) vorab gezeichnete, dezent gestufte **Licht-Sprites** über Pylonen/Türen/Terminals und (3) **Gameplay-Schatten** (Kontakt-Ellipsen + wachsende Bodenschatten für Luftangriffe).
- **Camera-Texel-Snapping:** Weltkamera snappt auf ganze Pixel; bei sanften Scroll-Übergängen wird der Subpixel-Rest als UV-Offset im Upscale-Schritt kompensiert (null Pixel-Walking).
- **Deterministische Simulation & Pooling:** Fixed Timestep `60 Hz` (`16,67 ms`) mit oberer Zeitklammer **`maxDeltaTime = 0,05 s`** gegen Tunneling bei Tab-Wechsel oder Frame-Spikes. **Object Pooling pro Etage** für Projektile, Schadenszahlen, Funken und Loot-Drops verhindert GC-Mikroruckler mitten im Kampf.
- **Farb- & Kontrast-Qualitätsregel (unabhängig vom finalen Outline-/Lineless-Entscheid nach Referenzanalyse):**
  - Mindestens **30 % Value Separation** (Graustufen-Check) zwischen entsättigtem Boden und Spielfiguren/Gegnern.
  - Konsequentes **Hue-Shifting** (Schatten 10–30° Richtung Kalt/Blau-Violett, Highlights 10–25° Richtung Warmgelb/Hellcyan; niemals `#000000`).
  - Kein manuelles Anti-Aliasing auf Mini-Sprites (`<= 16×16 px`); Sprite-Sheets mit sauberem Padding/Abstand gegen UV-Bluten.
- **Asset-Skalierung (Produktion):** Rüstungs-Tiers nutzen echte Silhouetten-Änderungen (`assets/prod/armors/<spriteSetId>/`), während Waffen-Smears, Schilde, Upgrade-Glints und Staub bewusst als **separate Overlay-Sheets (`assets/prod/vfx/`)** liegen, damit der Zeichenaufwand nicht multiplikativ explodiert.

### Shader- & Post-FX-Katalog + Accessibility
| Effekt | Einsatz in STARLIGHTER | Technische Regel |
| :--- | :--- | :--- |
| **Hit-Flash** | Treffer-Feedback (Spieler/Gegner/Kisten) | `100 %` Weiß-Blend für `2–4` Frames bei unverändertem Alpha |
| **Mod-Waffen-Trail (3 Stufen)** | Waffen-Upgrades bei Kael (`Mk+`, `Mk++`, `Mk+++`) | Partikel-/Trail-Intensität skaliert über 3 Ausbaustufen & Elementartyp |
| **Inventar-Glint-Scan** | Aufgewertete Ausrüstung / seltene Relikte | Diagonaler Specular-Scan über UV-Alpha im Fracht-/Shop-UI |
| **Pixelation-Zoom-Transition** | Kollaps / Notfall-Extraktion | Stufenweise UV-Block-Quantisierung über `~0,4 s` |
| **Screen-Shake-Regler** | Barrierefreiheit in Optionen | Muss bis auf **echte `0 %`** skalieren und jedes sekundäre Kamera-Nachfedern vollständig deaktivieren |

---

## 2. Kampfsystem-Architektur (`PlayerCombatFSM` & Kollisionsmatrix)

### Progressions-Prinzip (Kein XP-/Levelsystem)
STARLIGHTER verzichtet bewusst auf klassische Charakter-Level und XP. Sämtliche Kampfstärke entsteht aus **Ausrüstung (Waffen + Rüstungs-Tiers), Waffen-Mods, Kojen-Buffs im Kapitänsquartier und Begleit-Drohnen**.

### Weapon-Swap-Kombo-Transfer & 5 Waffenklassen
- Der aktuelle Kombo-Index (`comboStep ∈ {0, 1, 2}`) liegt im **`PlayerCombatController`**, nicht auf der einzelnen Waffe.
- **Weapon-Swap-Transfer:** Führt der Kapitän Hit 1 und Hit 2 mit einer schnellen Waffe (z. B. Puls-Handschuhe oder Plasma-Klinge) aus und drückt vor Hit 3 `[Q]`, löst der Controller sofort den schweren **`2,0×`-Finisher** der Zweitwaffe (z. B. Gravitations-Großklinge) inkl. verlängertem Vorwärtsschritt aus. Ein Impuls-Blaster-Schuss kann als 4. Kombo-Anschluss folgen.
- **Geschwindigkeits-Hierarchie:** Puls-Handschuhe (schnellste) ≥ Plasma-Klinge + Schild > Impuls-Blaster > Energie-Speer > Gravitations-Großklinge (langsamste, höchstes Commitment).

| Waffenklasse (Sci-Fi) | Geometrie & Tempo | Kombo & Cancel-Regel | Sekundäraktion (`RMB/K`) | Besonderheit |
| :--- | :--- | :--- | :--- | :--- |
| **Plasma-Klinge + Energieschild** | ~180°-Bogen, kurz, schnell | 3-Hit (`1× / 1× / 2×`); **Block-Cancel ab Recovery → sofort Roll-Cancel** | **Energieschild & Perfekt-Parade:** Blockt gerade Projektile, bricht nach 3 schweren Nahkampftreffern (Guard-Break); blockt keine Pfützen/AoE/Schock | Perfekt-Parade reflektiert Projektile, betäubt Gegner & stellt `EN` her |
| **Gravitations-Großklinge** | ~180°-Breitbogen, langsam, durchdringt Hindernisse | 3-Hit (`1× / 1× / 2×`), hohes Commitment, Hit 3 bewegt `~2×` weiter | **360°-Gravitations-Wirbel (Charge):** Immobil beim Laden, `2×` Schaden (2 Treffer), volle I-Frames während des Wirbels | `-10` Lauf-Speed solange aktiv; `6` Frames Hit-Stop |
| **Energie-Speer** | Schmaler Frontalkegel (`~15°`), hohe Reichweite | 3-Hit, linearer Vorwärtsstoß, Hit 3 verlängert | **Sturm-Stoß (Charge):** `2×` Schaden, volle I-Frames, **überquert Abgründe** | Ideal gegen Achsen-Schützen & Pfützen-Abstand |
| **Puls-Handschuhe** | Sehr kurzer Nahbereich, höchste Einzelziel-DPS | 3-Hit, **Pre-Hitbox-Roll-Cancel jederzeit möglich**; Richtungswechsel bremst Kombo | **Kurz-Rush (schneller Charge):** `2×` Schaden, volle I-Frames im Vorstoß | Maximale Beweglichkeit, anfällig gegen Einkreisung |
| **Impuls-Blaster** | Fernkampf-Projektil über Raumbreite | Mittlere Feuerrate, Rückstoß-Backstep (`~6–8 px`), als 4. Kombo-Treffer anhängbar | **Durchdringender Kurven-Schuss (Charge):** `2×` Schaden, durchschlägt Gegner & Hindernisse | Zentrale Sekundärwaffe gegen Bosse |

### Waffen-Pfade, Rüstungs-Trade-offs & Kojen-Buffs
- **Zwei Ausbaupfade bei Kael (ab Tier 1):**
  - **Normal-Pfad:** Maximaler Rohschaden (`+3` Mod-Stufen bei Kael/Vex; Großklinge skaliert konstant `~25 %` über den schnellen Nahkampfklassen; Mod-Stufen verfallen beim Hochschmieden auf den nächsten Tier).
  - **Elementar-Pfad:** `~20–30 %` weniger Basisschaden für `50 %` Status-Chance (Sektor 1: Betäubung/EMP, Sektor 2: Säure/Gift, Sektor 3: Brand, Sektor 4: Schock).
- **Rüstungs-Archetypen (Leicht / Mittel / Schwer):** Neben dem visuellen Silhouette-Redesign (`captain_mk1` bis `captain_mk4_elder`) balancieren Rüstungsstufen **Max-HP, EN, Verteidigung und Laufgeschwindigkeit** — **wichtige Regel:** Der **Thruster-Dash (`SPACE`) wird durch schwere Rüstung niemals verlangsamt** (`16–18` Frames I-Frames + Pit-Ignore, `100 ms` Input-Buffer).
- **Schadens- & Überlebensformel:**
  - `Damage_out = (WeaponBase + ModBonus) * M_combo * M_module` (`M_combo = 1.0` für Hit 1–2, `2.0` für Finisher/Special).
  - `Damage_taken = max(1, round(EnemyBaseDmg * M_difficulty * (1 - Defense / 100)))`.
  - **Absorptions-Reihenfolge vor regulären HP:** (1) **Schild-Ladungen** aus Kojen-Upgrade im Quartier (1 Ladung negiert 1 Treffer komplett) → (2) **Oranger Overheal-Balken** aus Kojen-Upgrade (nicht im Sektor auffüllbar) → (3) reguläre **HP**.

### 4-Layer-Kollisionsmatrix (Pflicht-Bug-Absicherungen)
1. **`WorldWall` (Shot-Wall-Clip-Fix):** Projektile spawnen im Charakterzentrum; der erste `4 px`-Raycheck ignoriert die unmittelbar rückseitige Wand, damit Schüsse nahe an Wänden niemals sofort stecken bleiben.
2. **`PitfallZone` (Safe-Tile-Stack-Fix):** `lastSafePosition` wird **ausschließlich** aktualisiert, wenn **alle 4 Ecken** der Fuß-Hitbox gleichzeitig auf solidem, gefahrlosem Boden (`!Pitfall && !Hazard`) stehen — schließt Endlos-Sturzschleifen vollständig aus.
3. **`HazardPuddle` (Status-Timer-Fix):** Sektor-Gefahren (Sektor 1: nur Gruben; Sektor 2: Bio-Säure/Sporen; Sektor 3: Magma-Brand; Sektor 4: Schock-Felder) umgehen den Energieschild; jeder Debuff hat eine harte Maximaldauer plus explizites Reset bei Raum- oder Sektorwechsel.
4. **`KnockbackClamp` (Out-of-Bounds-Fix):** Sämtlicher Knockback nutzt zwingend swept `MoveAndSlide` gegen `WorldWall`, niemals direktes Positions-Addieren (verhindert Herausstoßen aus der Arena).

---

## 3. Prozeduraler Sektor-Generator & Zeit-Automat

### Strukturierte Zufälligkeit (`7×7`-Grid, `10–14` Räume pro Ebene)
Jeder der 4 Haupt-Sektoren hat **3 Ebenen** (Ebene 1: Miniboss, Ebene 2: verdorbener/Corrupted Miniboss mit Zusatzmechanik, Ebene 3: einmaliger Sektor-Wächter) plus das **5. Tiefenraum-Tor** (Omega-Anomalie) und die endlose **Dimensionsspirale**.

### 6 verbindliche Topologie-Invarianten pro Ebene
1. **Sicherer Start & Sackgassen-Wracklager:** Start-Deck ist immer gegnerfrei. Genau **1 verlassenes Wrack-Lager** spawnt gegnerfrei als Sackgasse mit einem Lore-/Echo-Log.
2. **Heilquelle auf dem kritischen Pfad:** Genau **1 gegnerfreie Heilquelle** spawnt pro Ebene, heilt vollständig nach kurzem Verweilen und liegt zwingend **1 bis 2 Räume vor dem Miniboss-/Boss-Raum** auf dem kürzesten Pfad.
3. **Cross-Sector-Teaser-Raum:** Mit `~20–25 %` Wahrscheinlichkeit spawnt ein einzelner Raum im Stil des nächsten Sektors (teasert wertvolleren Loot und bricht visuelle Monotonie).
4. **Post-Boss-Challenge-Raum:** Nach dem erstmaligen Sieg über den Sektor-Wächter enthält die Boss-Kammer bei Folgebesuchen eine Kampf-Prüfung mit 3 langsam versinkenden Relikt-Kapseln (alle Gegner besiegen stoppt den Sink-Timer).
5. **1–2 Geheimabgründe pro Ebene:** Beim **erstmaligen** Raumeintritt glitzert ein markierter Abgrund `1,5 s` lang (`3+` Funken). Hineindashen öffnet einen Sub-Deck-Raum mit Rückkehr-Seil in Varianten (Lager-Beam-Kapsel, 4-Wellen-Arena mit Truhen-Upgrade, Risiko-Sockel mit Anomalie-Alarm, Wrack-Loot-Kammer, Dimensionsriss).
6. **BFS-Erreichbarkeits-Validator (Pflicht):** Nach der Raum-Template-Zuweisung prüft eine Breitensuche (BFS) auf dem Tile-Grid, dass **alle Türen, Kisten und Geheimabgründe** (unter Einbeziehung der maximalen Dash-Weite von `2` Kacheln) erreichbar sind.

### Extraktions-Ökonomie & Diskreter Schicht-Automat (`TAG ↔ NACHT`)
- **4 Ausstiegspfade:**
  1. **Kollaps:** Verliert die ungesicherten Fracht-Slots (Zeilen 1–4); behält die oberste Sicherheitsreihe (4 Slots), Ausrüstung & optionale Lager-Drohne; `+1` Schicht/Phase Zeitstrafe.
  2. **Boss-Rückkehr-Tor:** Kostenlose Extraktion nach Boss-/Challenge-Sieg.
  3. **Notfall-Teleporter (1-Weg):** Skaliert pro Ebene streng `1,0× / 1,5× / 2,0×` und pro Sektor `~4×`.
  4. **Sprung-Bake (2-Wege-Portal, ab Sektor 1 Ebene 3):** Kostet `~3–5×` so viel wie der Notfall-Teleporter; erlaubt einmalige Rückkehr genau in denselben Raum, deckt dabei die gesamte Ebenen-Minimap auf und setzt den Ebenen-Timer zurück. Verfällt sofort bei Kollaps, Haupteingang-Neustart oder Notfall-Teleporter.
- **Diskreter Zeit-Automat auf Port Solaris:** Keine laufende Echtzeit-Uhr im Hub — untätiges Stehen auf der Promenade lässt keine Zeit verstreichen. `TAG ↔ NACHT` schaltet ausschließlich durch Aktionen weiter (Laden-Schicht beenden, Expedition starten/beenden, Kollaps, Schlafen in der Koje → frischt morgens Kojen-Overheal & Schild-Ladungen auf).

---

## 4. Astro-Barter Shop-Ökonomie & Fracht-Anomalien

### Deterministische 5-Stufen-Preis-Engine (Festkomma-Arithmetik!)
Um IEEE-754-Floating-Point-Off-by-One-Fehler bei `Math.ceil` (z. B. `1.1 + 0.05 = 1.1500000000000001`) auszuschließen, rechnet `src/core/economy/` **zwingend in ganzzahligen Basispunkten (Skala ×100)** statt mit Floats:

- **Effektiver Basiswert `B_eff`:** `B * 0,75` bei `Nachfrage = LOW`, sonst `B` (multipliziert mit aktivem Sektor-Marktereignis).
- **Perfekt-Multiplikator `M_perf`:** `1,10 + (0,25 falls Nachfrage HIGH) + (0,15 falls wohlhabender Käufer)`.
- **5 Reaktions-Stufen auf Verkaufspreis `P`:**
  1. **Spottpreis (`Cheap` — goldene Augen, sofortiger Kauf, Marge verschenkt):** `1 <= P <= ceil(B_eff * 0,90) - 1`
  2. **Perfekt (`Perfect` — glücklich, maximaler Gewinn ohne Nachfrageverlust):** `ceil(B_eff * 0,90) <= P <= P_perf`, mit `P_perf = ceil(B_eff * M_perf)`
  3. **Teuer (`Expensive` — unzufrieden, KAUFT NOCH, senkt Item-Nachfrage auf LOW):** `P_perf + 1 <= P <= max(P_perf + 1, ceil(B_eff * (M_perf + 0,05)))`
  4. **Überteuert (`Overpriced` — verärgert, kauft NICHT; `2×` hintereinander → verlässt Laden):** `P_exp + 1 <= P <= ceil(B_eff * 2,00)`
  5. **Wucher (`VeryOverpriced` — wütend, kauft NICHT, senkt Laden-Reputation):** `P > ceil(B_eff * 2,00)`

### Shop-Zusatzsysteme & Kunden-FSM (`ShopActorFSM`)
- **Codex-Log-Regel:** Preisreaktionen werden nur dann als verlässlicher Referenzwert im Händler-Codex gespeichert, wenn `Nachfrage == NEUTRAL && !isRich && !timedOut`.
- **Sicherheits-Vitrinen (ab Laden-Stufe 2):** Verkäufe an wohlhabende Käufer erzielen `~200 %` des Basiswerts, haben eine Chance auf `+1` Nachfrage und sind **immun gegen Diebe**.
- **Schnellverkauf-Box & Feld-Konverter:** Automatischer Abverkauf im Laden (`-75 % / -60 % / -50 %` je Ausbaustufe) sowie Not-Konverter im Dungeon (`25–35 %` von `B`, mit **Mehrfachauswahl-Cursor** per Klick statt einzelnem Ziehen).
- **Kassen-Timeout, Diebe & Störungen:**
  - Läuft die Geduld an der Kasse ab, nimmt der Kunde den gesamten Stapel mit und zahlt nur `floor(Stückpreis / 2)` für ein einzelnes Stück (kein Codex-Eintrag).
  - Unentschlossene Kunden (`?`-Blase) kaufen nach direkter Ansprache garantiert.
  - Diebe (stehlen von offenen Tischen oder der Kasse) werden per **Thruster-Dash (`SPACE`)** abgefangen → geben alle Waren zurück.
  - Eine automatische **Kassendrohne** (Laden-Upgrade) entlastet beim Bedienen/Dieb-Abfangen, verzichtet aber im Autopilot auf Trinkgeld-Boni und Kunden-Aufträge (bewusster Trade-off!).
- **9 Deko-Multiplikatoren (Laden-Module):** Trinkgeld `+%`, Geduld `+%`, Kundenlimit, Gehgeschwindigkeit, Dieb-Abschreckung `-%`, längere Verkaufsschicht, `+1` Tag Auftragsfrist, Anteil wohlhabender Käufer, bessere Verhandlungsstimmung.
- **Aufträge & Langzeit-Ökonomie:** Maximal 1 neuer Auftrag pro Tag (bis zu 3 aktiv, 3 Tage Frist; prüft Lager + Fracht, aber keine ausgestellten Verkaufstische). Optionales Handels-Terminal / NG+-Skalierung (`B_NG+ = 5,6 * B - 1`).

### Frachtraum-Puzzle: Relikt-Anomalien (`24` Slots: 4 Sicherheits- + 20 Fracht-Slots)
Um Beute-Entscheidungen im Sektor taktisch spannend zu machen, können Relikte im Frachtraum **räumliche Anomalie-Effekte** tragen (inaktiv innerhalb von Lager-Beam-Kapseln):
- **`OnDropValidate`:** *Rand-Bindung* (nur an linkem/rechtem oder oberem/unterem Rand platzierbar).
- **`OnPlaceImmediate`:** *Stabilisator/Entstören* (neutralisiert Anomalien in Pfeilrichtung) und *Auto-Beam* (sendet anvisierten Nachbar-Slot oder sich selbst sofort ins Astro-Barter-Lager).
- **`OnPlayerDamage`:** *Fragil* (zerbricht, wenn erlittener Schaden während des Tragens einen Schwellenwert überschreitet).
- **`OnDungeonExit` (deterministischer Snapshot):** (1) *Unbekanntes Signal* enthüllt zufälliges Sektor-Relikt → (2) *Transmutieren/Kopieren* wandelt Ziel-Slot in Kopie um (geclampt auf `maxStackSize`) → (3) *Instabil/Zerstören* löscht anvisierten Nachbar-Slot (Konter: Pfeil an den Rand oder auf leeren Slot richten) → (4) verbleibende Anomalien bei Rückkehr nach Port Solaris neutralisieren.

---

## 5. UX-, Eingabe- & Speicher-Architektur (Pflicht-Korrekturen)

1. **Strikt getrennte Input-Action-Maps (`Gameplay` vs. `UI`):** Umgelegte Kampf-Tasten dürfen niemals Menü-Bestätigungen brechen. Im Fracht-/Codex-/Shop-UI laufen **native PC-Mausbedienung (Drag-and-Drop + Quick-Click + Mehrfachauswahl)** und verzögerungsfreie **Tastatur-/Gamepad-Grid-Steuerung** vollwertig parallel.
2. **Reaktiver Wishlist-Container-Sync:** Markierte Crafting-/Upgrade-Rezepte zeigen einen Stern an benötigten Relikten im Sektor; der Zähler aggregiert reaktiv **alle Container** (`Frachtraum + Quartier-Lager + Laden-Lager`) ohne Desync.
3. **Inventar-Timer-Option (`pauseFloorTimerInInventory = true`):** Ein etwaiger Ebenen-Timer (Echo-Jäger) pausiert standardmäßig bei geöffnetem Frachtraum, damit das räumliche Anomalie-Puzzle stressfrei gelöst werden kann.
4. **Deterministisches Auto-Save:** Speichert automatisch bei Expeditions-Start/-Ende, nach jeder Verkaufsschicht und nach Shop-/Stations-Upgrades (zusätzlich optionaler manueller Speicher-Trigger auf Port Solaris).
