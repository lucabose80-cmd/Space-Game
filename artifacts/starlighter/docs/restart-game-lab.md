# Abgebrochener Grafik-Neustart

Der Nutzer hat den neuen Spielprototyp abgelehnt und ausdrücklich verlangt:

- `?hdlab` entfernen.
- Den Astronauten auf die ursprüngliche Darstellung vor den Remastern
  zurückstellen.
- Das bisherige Bild- und Feedbackarchiv behalten.

## Ergebnis

- `?hdlab` und der frühere `?shoppreview`-Alias öffnen keine Laboroberfläche
  mehr. Die Parameter werden aus der Adresse entfernt; das normale Spiel
  startet.
- Der aktive Asset-Loader verwendet wieder `hero_down.png`, `hero_up.png` und
  `hero_right.png` aus `public/art/sprites/`. Links wird das Original rechts
  gespiegelt. Neue Richtungs- und Laufstudien sind nicht mehr aktiv.
- Alte Bilder, Studien, Labordokumentation und browserlokale Bewertungen
  bleiben erhalten. Der Review-Speicherschlüssel wurde weder gelöscht noch
  umgeschrieben.
- Die spezifisch für den abgelehnten spielbaren Laden erzeugten Code- und
  Grafikdateien wurden entfernt. Frühere Projektstände sind weiterhin im
  Git-Verlauf verfügbar.
- Andere Spielgrafik, Spielmechanik, Spielstände und Vercel-Konfiguration
  wurden nicht geändert.

Die sichtbaren alten Labor- und Feedbackmodule bleiben nur als
Quellmaterial erhalten; es gibt keinen aktiven Einstieg. Zukünftige Arbeit
an einem neuen Labor oder einer anderen Spielgrafik nur nach einem neuen
ausdrücklichen Auftrag.
