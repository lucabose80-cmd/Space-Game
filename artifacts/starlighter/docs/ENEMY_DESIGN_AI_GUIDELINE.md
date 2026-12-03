# STARLIGHTER: Gegner-Design- & KI-Guideline (Moonlighter-Standard)

## 1. Kernphilosophie: Gegner sind kleine Kampf-Rätsel
Gegner in STARLIGHTER sind keine stumpfen Verfolger, die blind auf den Spieler zulaufen und Kontakt-Schaden machen. Jeder Gegner funktioniert wie ein klar lesbares Mini-Rätsel mit eindeutiger Lösung durch **Positionierung, Timing, Ausweichrolle (`SPACE`) oder Perfekt-Parade (`RMB/K`)**.

- **Kein Homing-Kleben:** Gegner kleben nicht permanent an der Spieler-Position. Sie halten Abstände, laufen feste Bahnen ab oder rasten vor Angriffen an einer Position ein.
- **Klares Risiko-Belohnungs-Fenster:** Jede gefährliche Attacke öffnet direkt danach ein faires Konterfenster.
- **Keine direkten Credit-Drops:** Besiegte Gegner lassen ausschließlich sektor-passende Relikte/Materialien (und selten Heil-Orbs) fallen, niemals Credits.

## 2. Größen-Hierarchie & Visuelle Integration

Alle Gegner laufen auf dem `640×360`-Pixel-Raster im **Soft-Lineless `1×1`-Pixelgrid** (beleuchtete Oberkanten lineless, feine `1 px`-Innenschatten nur in Vertiefungen in warmem Dunkelbraun/Pflaume, keine Comic-Outlines) mit sauberem, flachem Pixel-Oval-Schatten exakt auf der Boden-Hitbox (`anchor: [0.5, 1.0]`).

| Kategorie | Maßstab (vs. Kapitän `30–34 px` in `640×360`) | Typische Rolle |
| :--- | :--- | :--- |
| **Kleiner Standard-Mob** | `55–68 %` (`16–22 px`) | Kompakte Huscher, Bio-Schleime, Drohnen, kleine Schützen |
| **Mittlerer Taktik-Mob** | `85–100 %` (`26–34 px`) | Schildträger, stationäre aufklappbare Geschütze/Kerne |
| **Elite / Miniboss** | `135–165 %` (`44–56 px`) | Raum-Wächter, schwere Konstrukte mit Corrupted-Ebene-2-Variante |
| **Sektor-Hauptboss** | `350–480 %` (`115–165 px`) | Sektor-Endgegner mit eigenem Intro und Arena-Mechaniken |

> **Nutzer-Entscheid (Paket 2.2):** Die Tabelle ist eine Orientierung, keine Obergrenze. Gegner müssen nicht kleiner als der Kapitän sein – Fernkämpfer dürfen etwa gleich groß sein, Schildwachen etwas größer (Sektor 1: Schienenläufer ~32 px, Lade-Mech ~40 px, Schrott-Spinne ~24 px). Entscheidend sind Rolle und Lesbarkeit.

### Integrations-Regeln
- **Sektor-Zugehörigkeit:** Jeder Gegner wirkt wie ein logischer Bewohner seines Sektors (z. B. überwucherte Wartungsbots und Bio-Käfer in Sektor 1, schwebende Prisma-Konstrukte in Sektor 2, Schmelz-Automaten in Sektor 3, Astral-Wächter in Sektor 4).
- **Farb-Trennung zum Boden:** Gegner-Körper setzen sich farblich immer klar von der entsättigten Bodenpalette ab (z. B. kühles Schiefer-Violett oder Stahlblau auf warmen Bronze-Platten).
- **Kollision nach Fortbewegung:** Boden-Gegner respektieren Abgründe/Gruben als solide Hindernisse. Nur explizit als `canFlyOverPits: true` markierte Drohnen oder Schwebekerne dürfen Gruben überqueren.

## 3. Verbindliche Gegner-Archetypen (Bewegung & Mechanik)

Statt viele ähnliche Verfolger zu bauen, kombiniert jeder Raum 2 bis 3 klar unterschiedliche Archetypen aus diesem Baukasten:

### A. Achsen-Läufer & Schütze (`axis_patrol_shooter`)
- **Verhalten:** Bewegt sich strikt nur entlang einer Achse (nur hoch/runter ODER nur links/rechts), orientiert sich dabei an der X- oder Y-Linie des Spielers. Sobald er auf derselben Linie steht, stoppt er kurz, kündigt den Schuss an und feuert 1 bis 3 klare Projektile geradeaus ab.
- **Lösung für den Spieler:** Seitlich aus der Schusslinie treten, den Schuss mit dem Energieschild perfekt parieren (reflektiert das Projektil zurück) oder in der Schusspause seitlich angreifen.
- **Sci-Fi-Umsetzung:** Schienen-Wartungsdrohne, schwebender Kristall-Emitter, Reaktor-Spucker.

### B. Stationärer Kern-Gegner (`stationary_core_exposer`)
- **Verhalten:** Bleibt fest an einer Position im Raum (oder bewegt sich extrem träge). Im Ruhezustand ist seine äußere Panzerung geschlossen und **komplett immun gegen Schaden** (Treffer erzeugen ein metallisches *Kling* und graue Funken). Nähert sich der Spieler oder läuft ein Timer ab, holt er aus und führt einen Rundum-Schlag (360-Grad-Schockwelle / Ranken-Peitsche) aus. Direkt danach bleibt sein weicher, leuchtender Bio-Schleim bzw. Energiekern für `1,0-1,5 s` sichtbar offen.
- **Lösung für den Spieler:** Angriff auslösen, per Dash aus dem Radius weichen und sofort in den offenen Kern schlagen, bevor sich die Panzerung wieder schließt.
- **Sci-Fi-Umsetzung:** Gepanzerte Bio-Kapsel / Reaktor-Muschel (legt leuchtenden Schleimkern frei), Plasma-Sporen-Turm.

### C. Richtungs-Schildträger (`directional_shield_bearer`)
- **Verhalten:** Rückt langsam und bedacht vor und hält dabei permanent einen physischen Panzer- oder Energieschild vor sich (`shieldArcDeg: 130-150 Grad`). Alle Frontalangriffe prallen wirkungslos mit Funken und kleinem Rückstoß ab.
- **Zwei klare Lösungen für den Spieler:**
  1. **Umrollen:** Mit `SPACE` durch/um ihn herum in seinen ungeschützten Rücken dashen und dort vollen Schaden austeilen.
  2. **Angriff provozieren:** Kurz vor ihm stehen bleiben, bis er zum schweren Schlag ausholt (Schild geht zur Seite), ausweichen und das offene Fenster direkt nach dem Hieb (`0,8-1,0 s`) ausnutzen.
- **Sci-Fi-Umsetzung:** Korvetten-Sicherheitseinheit, Solar-Schildgolem, Ältesten-Phalanx.

### D. Kompakter Stop-and-Go-Huscher (`skitter_charger`)
- **Verhalten:** Kleiner, bodennaher Nahkämpfer (z. B. Sektor-1-Käfer). Läuft nicht dauerhaft klebend hinterher, sondern pirscht flach in kurzen Etappen an, stoppt fest an einer Stelle (Telegraph), macht einen schnellen, geraden Vorstoß in die eingelockte Richtung und bleibt kurz verwundbar.
- **Lösung für den Spieler:** Im rechten Winkel zur eingelockten Vorstoß-Linie ausweichen und von der Seite kontern.

### E. Phasen- / Tauch-Hinterhalt (`phase_ambusher`)
- **Verhalten:** Taucht kurz ab oder geht in Phasen-Tarnung (kurz unverwundbar), markiert seinen Zielpunkt für `0,55-0,7 s` deutlich mit einem leuchtenden Boden-Zielring, bricht heraus, führt einen kurzen Hieb oder Projektil-Fächer aus und bleibt danach für `1,0 s` angreifbar.
- **Lösung für den Spieler:** Aus dem Bodenring herauslaufen und beim Auftauchen sofort bestrafen.

### F. Distanz-Störer (`kiting_turret`)
- **Verhalten:** Weicht zurück, wenn der Spieler zu nah kommt, und platziert langsame Energie-Kugeln oder Boden-Gefahrenzonen, die Raumkontrolle erzwingen.

### G. Wand-Stun-Roller (`wall_stun_roller`)
- **Verhalten:** Lockt die Richtung ein (`aimLock`) und rollt/schießt linear mit hoher Geschwindigkeit über den Raum — **während des Rollens unverwundbar**. Prallt an einer Raumwand ab und bleibt kurz benommen (`STUNNED_VULNERABLE`, `0,75–1,2 s`).
- **Lösung für den Spieler:** Seitlich aus der Bahn gehen, Gegner gegen eine Wand locken und das offene Stun-Fenster bestrafen.
- **Sci-Fi-Umsetzung:** Schwerer Gyro-Wartungskern, gepanzerter Schmelz-Rolldroide.

### H. Hinterhalt / Support / Utility (`mimic_or_support`)
- **Verhalten:**
  - **Tarn-Mimic:** Tarnt sich als Frachtkiste (`DISGUISED_CRATE`), enttarnt sich erst bei Nähe oder Test-Treffer (mit Impuls-Blaster/Hieb prüfbar).
  - **Loot-Dieb-Drohne:** Scannt am Boden liegende Relikte, fliegt hin, greift ein Item und flieht — priorisiertes Ziel!
  - **Reparatur-/Heil-Einheit & Spawner:** Heilt Verbündete oder produziert kleine Schwarm-Drohnen.

### I. Ebenen-Timer-Stalker (`floor_timer_stalker`)
- **Verhalten:** Unverwundbarer **Echo-Jäger**, der erst erscheint, wenn ein Ebenen-Timer abläuft oder ein gesichertes Sockel-Relikt ohne Ersatz entwendet wird. Verfolgt den Kapitän über Räume hinweg (betritt **keine** Hauptboss- oder Geheimräume), zerstört unaufgesammelten Loot und zwingt zur Flucht auf die nächste Ebene oder per Teleporter/Sprung-Bake.
- **UX-Schutzregel:** Der Ebenen-Timer pausiert standardmäßig bei geöffnetem Frachtraum (`pauseFloorTimerInInventory: true`).

## 4. Verbindliche 4-Phasen-Kampflogik (State Machine)

Jeder Gegner durchläuft strikt diese vier klar voneinander getrennten Zustände:

1. **`POSITION` (Bewegung / Lauer-Phase):** Folgt exakt seinem `movementMode` (Achse, stationär, Stop-and-Go, Abstand halten).
2. **`TELEGRAPH` (Vorwarnung, `0,35-0,70 s`):**
   - Zielrichtung oder Einschlagzone wird **zu Beginn oder Mitte dieser Phase eingefroren** (`aimLock: true`). Kein unfairer 180-Grad-Richtungswechsel im letzten Frame vor dem Treffer!
   - Klares visuelles Signal: 2-4 Aushol-Frames + kurzes weißes/rotes Aufblitzen oder Boden-Zielring (bei Luftangriffen: skalierender dunkler Kreisschatten am Boden) + markanter Audio-Cue (`sfx:telegraph`).
3. **`EXECUTE` (Aktive Attacke):** Hitbox, Vorstoß oder Projektil wird ausgelöst. Bei Schildträgern oder gepanzerten Kernen wird die Verteidigung hier geöffnet.
4. **`VULNERABLE / RECOVER` (Konterfenster, `0,60-1,50 s`):**
   - Gegner bewegt sich kurz nicht oder sehr langsam.
   - Bei `armored_until_recover` ist jetzt der weiche Kern/Schleim sichtbar und verwundbar.
   - Bei `front_shield` ist der Schild kurz zur Seite genommen.

### Ebenen-Skalierung, Minibosse & Hauptboss-Prinzipien
- **Visuelle Stufen-Anzeige:** Stärkere Ebenen-Varianten regulärer Gegner zeigen kleine weiße **Stufen-Pips** direkt über ihrem HP-Balken.
- **Miniboss-Eskalation:** Ebene 1 endet mit einem Sektor-Miniboss; Ebene 2 bringt dessen **verdorbene (Corrupted) Variante** mit mehr HP und einer zusätzlichen Mobilitäts- oder Raumkontroll-Mechanik (z. B. Phasen-Ausweichen oder rotierender Energiestrahl).
- **Sektor-Hauptbosse (Ebene 3):** Jeder der 4 Hauptbosse verkörpert eine eigene Arena-Mechanik statt nur mehr HP — z. B. (1) stationärer Raum-Koloss mit herabfallenden Trümmern/Bodenschatten + Pushback-Nova, (2) überwucherter Sporen-/Ranken-Wächter mit zerstörbaren Geschützen & sicheren Randzonen, (3) Multi-Segment-Konstrukt (Kopf erst nach Zerstörung der Körpersegmente verwundbar), (4) Knoten-Teleporter mit Boden-Gefahrenfeldern & Zielstrahl-Rush — gekrönt vom 2-Phasen-Omega-Finale hinter dem 5. Tor.

## 5. Treffer- & Verteidigungs-Feedback (Pflicht)

Der Spieler muss innerhalb einer Zehntelsekunde erkennen, ob sein Angriff durchgegangen ist oder abgewehrt wurde:
- **Normaler Treffer:** `100 %` White-Flash (80 ms), waffenspezifischer Hit-Stop (3-6 Frames), Knockback (zwingend via swept `MoveAndSlide`, kein Arena-Out-of-Bounds!), Schadenszahl, dumpfer Treffer-Sound (`sfx:hit`).
- **Abgeblockt (Schild oder geschlossene Panzerung):** **0 Schaden**, kein White-Flash des ganzen Körpers, stattdessen helle graue/blaue Funken an der Aufprallstelle, kleiner Rückstoß für den Spieler und klares metallisches Abprall-Geräusch (`sfx:hit_blocked`). So versteht der Spieler ohne Tutorial sofort, dass er umrollen oder auf das offene Fenster warten muss.

## 6. Raum-Kompositions-Regel (Begegnungen)
- Ein Standard-Kampfraum kombiniert maximal **2 bis 3 unterschiedliche Archetypen** (z. B. 1 stationärer Kern-Gegner in der Mitte + 2 Achsen-Schützen an den Seiten, oder 1 Schildträger + 2 kleine Käfer).
- Nie einfach 5 identische Nahkampf-Verfolger zusammen in einen engen Raum spawnen.
- Mindestens `40 %` der Bodenfläche bleiben als freie Ausweich- und Roll-Zonen erhalten.

## 7. Modulares JSON-Schema (`data/enemies.json`)

Neue Gegner werden ausschließlich über diese Datenfelder konfiguriert (keine Sonder-Hacks pro Monster im Code):

```json
{
  "id": "sector1_core_clam",
  "name": "Reaktor-Kapsel",
  "sector": 1,
  "sizeCategory": "medium",
  "hp": 90,
  "canFlyOverPits": false,
  "movementMode": "stationary",
  "defenseMode": "armored_until_recover",
  "shieldArcDeg": 0,
  "attackPattern": "radial_slam",
  "timings": {
    "cooldownMs": 1400,
    "telegraphMs": 550,
    "executeMs": 220,
    "vulnerableMs": 1400
  },
  "attackRangePx": 68,
  "damage": 18,
  "knockbackResist": 0.9,
  "animKey": "enemy_sector1_core_clam",
  "lootTable": [
    { "itemId": "corvette_bio_slime", "chance": 0.75, "min": 1, "max": 2 }
  ]
}
```

### Zulässige Enum-Werte für die KI-Engine:
- `movementMode`: `"axis_vertical"` | `"axis_horizontal"` | `"axis_smart"` (wählt nähere Achse) | `"stationary"` | `"stop_and_go"` | `"keep_distance"` | `"phase_ambush"` | `"wall_roll"` | `"loot_thief"` | `"stalker_chase"`
- `defenseMode`: `"none"` | `"front_shield"` (blockt Frontal-Kegel `shieldArcDeg`, offen im Rücken & während `RECOVER`) | `"armored_until_recover"` (immun außer in `VULNERABLE/RECOVER`) | `"invulnerable_while_charging"` (nur nach Wandprall im Stun verwundbar)
- `attackPattern`: `"melee_lunge"` | `"radial_slam"` | `"axis_shot"` | `"spread_shot"` | `"shield_bash"` | `"ambush_strike"` | `"linear_roll"` | `"beam_sweep"` | `"mimic_reveal"` | `"support_heal"`
