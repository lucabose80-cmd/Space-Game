# STARLIGHTER: Visuelle Referenz-Analyse & Art-Reboot-Briefing

> **Ausgewerteter Bestand (80 Dateien):** `24` `.avif`, `28` `.gif`, `23` `.webp`, `2` `.png` unter `references/moonlighter-art/` sowie `3` native `640×360` `.mp4`-Videos aus dem GitHub-Release `art-references`.
> **Verbindliche Regel:** Keine Figuren, Namen, Raumpläne, Logos oder Assets aus Moonlighter kopieren — alle Befunde werden eigenständig in STARLIGHTERs Sci-Fi-Welt (Port Solaris, Astro-Barter, Bergungskapitän, Sektoren 1–4) übersetzt.

---

## 1. Kern-Diagnose: Warum der Hintergrund „ganz okay“ wirkte, der Rest aber nicht

Der direkte 1:1-Pixelvergleich zwischen den nativen `640×360`-Referenzvideos und unserem Golden Room V6 deckt **fünf konkrete, messbare Ursachen** auf:

| Kriterium | Gemessener Referenz-Wert (`640×360`) | STARLIGHTER V6 (Ist-Stand) | Wirkung & Fehlerbild |
| :--- | :--- | :--- | :--- |
| **Spielfigur-Größe** | **`22 × 33 px`** (`9,2 %` der `360 px` Höhe) | **`31 × 46 px`** (`12,8 %` Höhe — **~40 % zu groß!**) | Raum wirkt eng/klein statt weitläufig und taktisch; Figur wirkt wie ein Spielzeug auf kleinem Brett |
| **Standard-Mob-Größe** | **`18 × 18 px`** (`5,0 %` Höhe, `~55 %` der Figur) | **`28 px`** (Käfer mit dünnen Spinnenbeinen) | Verhältnis war schon besser, aber Stil/Formensprache zu realistisch statt kompakt-ikonisch |
| **Echte Pixel-Dichte (`1×1`)** | Feine **`1×1`-Pixel** exakt identisch zum Boden-Raster | Grobe **`2×2`-Fake-Pixel** + `BOX`-Weichzeichnung | Figur wirkt klobig/Duplo-artig im Vergleich zum fein gepixelten Hintergrund (Mixel-Gefühl) |
| **Farbharmonie & Fokus** | Kühler dunkler Boden (**Luma `55`**), Figur in **entsättigten Naturtönen + 1 heller Fokus-Anker** (cremeweißes Haar) | Satter Warnwesten-Orange-Anzug (`#ef8633`) auf warm-braunem Bronze-Boden (**Luma `69`**) | Plastik-Look & schwacher Farbtemperatur-Kontrast (Orange auf Braun statt hell/kühl auf dunkel/warm) |
| **HUD-Stil & 4-Ecken-Balance** | Rahmenlose **weiche Creme-Kreise** (`#e0cdaa`, ohne dicke schwarze Rahmen), **Rucksack unten rechts**, flacher Korallen-HP-Balken | Dunkle/dick umrandete Kreise, **alles oben rechts gequetscht**, zu viel Rahmendicke | Wirkt technisch/schwer statt leicht, warm und handgemalt |

---

## 2. Die 6 verbindlichen Stil-Regeln aus den Referenzen (für den STARLIGHTER-Neuanlauf)

### A. Korrigierte Größen-Hierarchie in `640×360` (echte Raum-Weite!)
Die Referenzen (`M3`, `M2`, `A05`, `A23`, `W11`) beweisen eindeutig: Das luftige, abenteuerliche Raumgefühl entsteht erst, wenn die Spielfigur **`~32–34 px`** (nicht `46–48 px`) groß ist:

| Kategorie | Zielgröße in `640×360` | Anteil an `360 px` Höhe | Zellgröße (mit Swing-/Umhang-Platz) |
| :--- | :--- | :--- | :--- |
| **Kapitän (Referenz `100 %`)** | **`22–26 px` breit × `30–34 px` hoch** | `~8,5–9,5 %` | `48×48` oder `64×64` (nur Padding für Hiebe/Umhang) |
| **Kleiner Standard-Mob** | **`16–22 px`** (`55–68 %` Kapitän) | `~4,5–6,0 %` | `32×32` / `48×48` |
| **Mittlerer Taktik-Mob** | **`26–34 px`** (`85–100 %` Kapitän) | `~7,5–9,5 %` | `48×48` / `64×64` |
| **Elite / Miniboss** | **`44–56 px`** (`135–165 %` Kapitän) | `~12–15,5 %` | `96×96` |
| **Sektor-Hauptboss** | **`115–165 px`** (`350–480 %` Kapitän) | `~32–46 %` | `192×192`+ |

### B. Echte `1×1`-Pixel-Dichte & „Soft Lineless“-Shading (`P02`, `G21`, `W19`)
- **Kein `2×2`-Block-Look, kein `BOX`-Blur:** Jeder sichtbare Pixel an Kapitän, Gegner und Prop entspricht exakt **1 Pixel** im `640×360`-Raster — identisch zum Raum-Hintergrund.
- **Wie „Lineless“ in den Referenzen wirklich funktioniert (`P02`, `G21`):**
  - **Oberseiten & beleuchtete Kanten sind 100 % lineless** (keine Umrandung um Helm-Oberseite, Schultern, Kisten-Deckel oder Felsen).
  - **Dunkle Pixel sitzen nur gezielt als 1px-Innenschatten / Ambient Occlusion** (unter dem Helmrand, unter Armen/Rucksack, zwischen den Schuhen) in einem **warmen Dunkelbraun/Pflaume (`RGB ~[36, 26, 30]`)** — niemals als rundum laufender schwarzer Comic-Sticker-Rand!
  - **Bodenschatten:** Flache, sauber gepixelte dunkle Oval-Stufe (`~35 %` Deckkraft, direkt auf der Boden-Hitbox), kein weicher Vektor-Blur.

### C. Farbpalette: Malerisch-entsättigt + 1 heller Fokus-Anker
- **Raum-Hintergrund behalten & leicht beruhigen:** Unser Sektor-1-Hintergrund (`sector1_cargo_deck_bg.png`) bleibt als Basis; den Multiplikator leicht Richtung **Luma `~52–58`** beruhigen, damit Figuren und Projektile sofort leuchten.
- **Kapitän-Palette neu denken (weg von Warnwesten-Orange!):**
  - **Heller Fokus-Anker ganz oben:** Helle **Warm-Creme/Elfenbein-Helmkuppel** oder sehr helles **Eis-Mint-Visier** (übernimmt exakt die Leit-Funktion von hellem Haar im dunklen Dungeon — das Auge findet den Kapitän in jedem Kampf-Chaos in 0,05 Sekunden!).
  - **Anzug & Ausrüstung:** Malerische, leicht entsättigte Sci-Fi-Töne — z. B. **gedecktes Terrakotta/Rost-Ocker** (`#c96c3e` / `#9c4b2d`) statt Neon-Orange, **erdiger Leder-/Schiefer-Rucksack** (`#6e523e`), **warmes Messing** (`#d9b366`), Schatten in **warmem Dunkelpflaume (`#2d2229`)**.
- **Gegner-Design (`M3`, `G14`, `G20`, `G27`, `A05`):**
  - Kompakte, klar lesbare **geometrisch-organische Silhouetten** statt überdetaillierter Realismus-Insekten.
  - Gedeckter Körper (Schiefer-Steingrau, Oxid-Violett, verwittertes Metall) + **1 klarer Leucht-Kern** (Bio-Mint, Korallenrot oder Amber) als Blickfang und Telegraph-Träger.

### D. Waffen, Kampf-Smears & Rüstungs-Upgrades (`G10`, `G20`, `G27`, `A14`)
- **Kein schwebender Stock im Idle/Walk:** Im Laufen sind Hände/Haltung ruhig; die Waffe erscheint in den Angriffs-Keyframes fest in der Hand mit echtem Körper-Lunge und Rucksack-Schwung (`G10`).
- **Malerische Flat-Pixel-Smears (`G20`):** Hiebbögen bestehen aus **2–3 flachen, matten Off-White-/Hellmint-Pixel-Tönen** mit spitz auslaufendem Schweif (im exakten `1×1`-Pixelraster) — **keine** glühenden Neon-Airbrush-Laserbögen!
- **Pixel-Telegraphen (`G27`, `A05`, `M2 t=92s`):** Dünne gestrichelte weiße/mintfarbene Pixel-Kreise, wachsende Bodenschatten und klare 2–3-Frame-Rot-/Weiß-Flashes auf dem Gegner.
- **Rüstungs-Tiers (`A14`):** Alle 4 Stufen halten exakt dieselbe `~32 px` Körperhöhe und den hellen Kopf-/Helm-Anker, verändern aber deutlich **Schulterform, Umhang/Kragen, Brustpanzer und Materialfarbe** (Bergung → Titan-Stahl → Kristall-Umhang → Ältesten-Gold/Keramik).

### E. Das echte 4-Ecken-HUD (`M3`, `A05`, `A23`, `P01`)
Die Referenzen zeigen eine deutlich ruhigere, leichtere 4-Ecken-Verteilung ohne gequetschte rechte Ecke:

1. **Oben links (Vitalität & Credits — rahmenlos leicht):**
   - Warmes Creme-Kreis-Medaillon (`#e0cdaa`, weicher unterer Rand `#9f9075`, **kein dicker schwarzer Außenrahmen**) mit rotem Herz.
   - Direkt angeschlossen: flacher **korallenroter HP-Balken** (`~74×10 px` in `640×360`, `#f44f3a`) ohne schweren Kastenrahmen, optional eine hauchdünne (`3 px`) Cyan-EN-Linie direkt darunter.
   - Direkt daneben/darunter frei schwebend: winzige gestochen scharfe Zahl `100/100` (ohne Box!) + darunter kleines Gold-Credit-Icon mit Zahl (`0`).
2. **Oben rechts (Waffen- & Aktions-Medaillons):**
   - 2 bis 3 **weiche Creme-Kreise** (`~29–30 px` in `640×360`, `#e0cdaa` + sanfter unterer Schattenbogen, **ohne dicke schwarze Kontur**):
     - Kleines grünes/türkises **Wechsel-Symbol (`I / II` bzw. `[Q]`)** links neben dem Waffen-Kreis.
     - **Waffen-Kreis** (dunkles Pixel-Waffen-Icon, winziges dunkles Keycap `[J]` unten links angelehnt).
     - **Schild-/Dash-Kreis** (`[K]` / `[SPC]`) und **Stim-/Teleporter-Kreis** (`[R]` / `[E]`).
3. **Unten links (Minimal-Minimap):**
   - Halbdurchsichtige dunkle Fläche (`~44×36 px`), hauchdünne `1 px` Mint-Teal-Raumkästchen, winziger **Kapitäns-Helm-Icon** im aktuellen Raum, winziges `[M]` direkt darüber.
4. **Unten rechts (Fracht-Rucksack — entlastet oben rechts komplett!):**
   - Einzelner **warmer Creme-Kreis** (`~30–32 px`) mit gepixeltem Fracht-Rucksack-Icon, `[I]`-Keycap unten links und kleinem Zähler (`0/24`).
5. **Oben Mitte & Unten Mitte:**
   - Im normalen Kampf **100 % leer** (Raumname höchstens `1,5 s` als ruhiger Text ohne Kasten).
   - Unten Mitte zeigt **nur im Bosskampf** eine schmale rote Boss-HP-Leiste mit kleinem Bossnamen (`A05`, `A23`).
6. **Menüs, Inventar, Codex & In-World-Prompts (`A04`, `A06`, `A10`, `P01`, `W05`, `W14`):**
   - Warme **Pergament-/Elfenbein-Karten (`#e8dec2` / `#d6c9a6`)** kombiniert mit **Mint-Teal-Akzent-Tabs (`#3aa382`)** und warm-dunkler Schrift (`#2d2522`) statt kaltem Schwarz-Blau.
   - Interaktions-Prompts direkt in der Welt (`[E] Öffnen`, `[E] Verkaufen`) als kleine **warme Creme-Sprechblase** mit dunklem rundem Keycap (`W05`, `G11`).

---

## 3. Echte Bild-für-Bild-Bewegungsanalyse (alle 54 animierten Clips aus `art-references`)

Nach Download aller 80 unkomprimierten Originaldateien aus dem Release `art-references` (alle **51** GIFs/WebPs voll animiert + **3** native `640×360` MP4s) wurden dichte Sequenz-Filmstreifen Bild für Bild vermessen. Daraus ergeben sich **6 konkrete Bewegungs- und Game-Feel-Gesetze** für STARLIGHTER:

### 1. Exakte Lauf-, Idle- & Secondary-Motion-Mechanik (`60792b86`, `32a4b6c1`, `acb99eb2`)
- **8-Frame-Laufzyklus mit festgenageltem Schatten:** Vermessung an `60792b86` zeigt einen exakt symmetrischen 8-Frame-Zyklus (`4` Frames je Schritt) mit **`0 px → -1 px → -2 px → 0 px`** vertikalem Körper-Wippen, **während die Unterkante des ovalen Bodenschattens auf `0 px` Toleranz fixiert bleibt**.
- **Gewicht & Secondary Motion:** Der Oberkörper lehnt beim Laufen klar nach vorn; der Rucksack/das Jetpack schwingt mit **1 Frame Verzögerung** (Follow-Through) leicht mit — genau das macht eine `32 px`-Figur lebendig statt steif.
- **10-FPS-Idle (`100 ms/Frame`, `acb99eb2`):** Nur `1 px` subtiles Brust-/Schulter-Atmen über `8` Frames bei absolut ruhigen Füßen.

### 2. Waffen-Rhythmus & Smear-Ökonomie (`3196bf61`, `5bef658e`, `09e868f3`, `f7956f13`, `09266c96`, `991be3be`)
- **Langer Wind-up → 1–2 explosive Smear-Frames → schweres Ausschwingen:** Beim Großschwert (`3196bf61`, `f=10..19`) zieht die Figur die Klinge `5–6` Frames lang spürbar schwer auf, entlädt dann in **genau `1–2` Frames** einen weiten, matten **Off-White/Mint-Flat-Pixel-Smear (`270°–360°`, `2–3` flache Farbstufen, null Neon-Airbrush!)** und federt über `2–3` Frames in die Endpose aus.
- **Verzauberte/Mod-Waffen (`5bef658e`):** Flache, scharfkantige Pixel-Klinge + `3–5` winzige umgebende Funken-Pixel + scharfer Flat-Pixel-Smear (`f=58`).
- **Körper-Lunge & Dash-Rolle:** Jeder Kombo-Hieb drückt den Körper klar in Schlagrichtung nach vorn; die Dash-Rolle klappt den Kapitän kurz in eine flache Vorwärts-Kugel mit Rucksack-Überschlag und **kleinen runden weißen Pixel-Staubringen** am Absprung.

### 3. Zweistufiges Impact-Feedback & Rauchwolken-Tod (`8c2a37d9`, `a24d932d`, `6db7724b`, `f3407f03`)
- **Impact-Punch statt einfachem White-Flash (`8c2a37d9` `f=86..90`, `6db7724b` `f=86..98`):**
  1. **Frame 1–2 (Treffer):** Gegner blitzt **knallrot (`#ff2222`)** auf (Bosse: erst **Weiß-Rosa**, dann **Rot**), gleichzeitig platzt an der Trefferstelle eine **flache weiße Pixel-Impact-Wolke** mit oranger Schadenszahl direkt darüber auf.
  2. **Frame 3–4:** Ein **dünner, expandierender weißer Pixel-Schockwellen-Ring** breitet sich vom Aufprallpunkt aus.
- **Gegner-Tod (`a24d932d` `f=50..80`):** Kein bloßes Alpha-Ausblenden — besiegte Gegner zerplatzen in **3–5 runde helle Pixel-Rauchwölkchen** plus aufspringende Trümmer/Relikte.

### 4. Lesbare Gegner-Bewegungsmuster & Telegraphen (`3885670d`, `1a1f899f`, `04765d62`, `5f683cea`, `b24046fa`)
- **Aufklappender Kern-Gegner (`3885670d`):** Geschlossene Panzer-Form → glühende Risse + Zittern (`Telegraph`) → Platten klappen blütenartig auf und zeigen den hellen Kern (`Execute/Vulnerable`) → sauberes Schließen.
- **Tauch-/Phasen-Hinterhalt (`1a1f899f`):** Wirbelnder Pixel-Bodenring → komplettes Verschwinden (`leer`) → gezielter Ausbruch am Zielpunkt → Konterfenster.
- **Zielstrahl- & Abgrund-Springer (`04765d62`):** Rotes Kern-Blinken + **dünne rote Pixel-Ziellinie** zum Zielpunkt → Sprung über den Abgrund mit **kleinen weißen Pixel-Staubringen** als Spur.
- **Silhouette-Test für Standard-Mobs (`5f683cea`):** Selbst als rein schwarze Silhouette bleibt jede Gegner-Aktion über markante Körperform + wackelnde Secondary-Details (Fühler/Flossen/Kern) in `6–8` Frames sofort erkennbar.

### 5. Prop- & Truhen-Juice (`787c8e5a`)
- Kisten/Truhen öffnen nicht linear: `1` Frame leichtes Zusammendrücken (`Anticipation`) → `2–3` schnelle Aufklapp-Frames mit **Überschwinger (`Overshoot`)** → `1` Frame Zurückfedern in die Ruheposition.

### 6. Shop- & UI-Lesbarkeit (`1a8658e5`, `03a64eac`)
- Kunden kommunizieren ausschließlich über **kleine runde Creme-Emote-Blasen** direkt über dem Kopf (Lächeln / Ärger / Staunen / `?`), nie über überlappende Textkästen; Laufwege zwischen Tischen und Kasse sind kurz und schnörkellos.

---

## 4. Konkreter Plan für den sauberen Neuanlauf (Asset-Pipeline & Umsetzung)

Damit der nächste Versuch im Golden Room sofort überzeugt (ohne wieder in `2×2`-Blöcke oder falsche Proportionen zu rutschen):

1. **Maßstabs- & Stil-Anpassung abnicken:**
   - Kapitän-Zielhöhe in `640×360` von `44–48 px` auf echte **`30–34 px`** korrigieren (Standard-Mobs `18–22 px`), damit der Raum sofort weitläufig wirkt.
   - Stil von „kalt-plastik lineless“ auf **„Moonlighter Soft-Lineless (`1×1`-Pixelgrid, lineless oben, 1px warm-dunkle Innenschatten nur in Vertiefungen, malerisch entsättigte Farben + heller Helm-Fokus)“** umstellen.
   - Kampf-Feedback um **2-stufigen Rot/Weiß-Impact + Pixel-Impact-Wolke + expandierenden Schockwellen-Ring + Rauchwolken-Tod** erweitern.
2. **Neuer Pixel-Art-Workflow (keine unscharfen `BOX`-Herunterskalierungen mehr!):**
   - Für die Kern-Sprites des Golden Rooms (`Kapitän 32×34`, `Sektor-1-Mob 20×18`, `Kiste 26×24`, `Flat-Pixel-Slash`) erstellen wir ein **sauberes Master-Referenzbild mit echten Stil-Ankern** aus `references/moonlighter-art/` (`P02` + `G21` + `60792b86` nur für Shading/Pixel-Dichte/Bewegungsrhythmus, niemals Figuren kopieren) UND quantisieren mit **echter `1×1`-Pixelgrid-Erkennung + Nearest-Sampling + 14-Farben-Palette** (plus Pixel-Cleanup-Pass, sodass jeder Pixel gestochen scharf sitzt — null `2×2`-Blöcke, null Halo!).
3. **HUD-Umbau auf echtes 4-Ecken-Layout:**
   - Rucksack (`[I]`) nach **unten rechts** verlegen; weiche rahmenlose Creme-Medaillons (`#e0cdaa`), flacher Korallen-HP-Balken (`#f44f3a`), winzige scharfe Zahlen ohne Kästen.
4. **Sichtprüfung vor Push:**
   - Nach jedem einzelnen neuen Asset (zuerst **nur Kapitän + neuer Mob + neues 4-Ecken-HUD** auf unserem bestehenden Hintergrund) erzeugen wir ein kompaktes **1:1-Standbild / leichtes Inline-Preview**, bis du sagst „Genau das ist es!“ — erst dann generieren wir volle Lauf-/Kampf-Sheets und Rüstungs-Tiers.

---

## Prop-Komposition im Dungeonraum (Paket 2.1.4-E, Re-Analyse der Dungeon-Clips)

Quelle: Dungeon-Frames `203669f2…`, `9347507c…`, `b24046fa…`, `c269e940…`, `f3407f03…`, `2dd957fa…`, `f0cb6181…` (Repo-Kopien, 480×270 bzw. skaliert).

| Beobachtung | Regel für Sektor 1 |
|---|---|
| Der Boden ist **nie leer**: 30–60 winzige Decals (1–5 px Steinchen/Krümel, hell und dunkel) streuen über den ganzen Raum, dichter zu den Wänden hin | Boden-Decals-Streuung: ~40 Krümel pro Raum, Dichte ×3 im 40-px-Band an Wänden/Gruben |
| **Flecken unter und neben Props** (Schleim, Moos, dunkle Pfützen, 16–40 px), mit leichtem Glanz bzw. Leuchtpunkten | Sektor-1-Entsprechung: Kühlmittel (cyan, leicht leuchtend), Öl (dunkel), Rostlache, Brandfleck; je Raum 3–5 |
| **Steinhaufen** (3–6 Brocken, 8–24 px) stehen an Wänden, in Ecken und **an Grubenkanten**; teils mit leuchtendem Moos | Schrott-/Trümmerhaufen an Wand/Ecke/Grube; bevorzugt ≤ 24 px Abstand |
| Große Props (Säulen, Töpfe, Truhen) sitzen **am Rand**, nie frei in der Raummitte; jedes hat 1–3 kleine Begleiter | Große Trümmer ≤ 24 px an Wand/Grube; je 2–4 Krümel + 1 Fleck als Begleiter |
| Die **Raummitte bleibt Kampffläche**: nur Krümel/Flecken, keine festen Hindernisse (außer Gruben-Layout) | Keine festen Props in der Mitte (außer `island_abyss`) |
| Bodenfliesen variieren (heller/dunkler, Risse) statt einer einzigen Textur | Variation über Flecken + vereinzelte Kratzer/Risse als Decals |

Umsetzung: `assets/prod/props/decals_*.png` (Art-Gen, Palette), Stempeln ins BG-Canvas in `ensureRoomBackgroundComposed()` (deterministisch aus Raum-Hash, begehbar, `envTint` automatisch).
