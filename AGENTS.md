# STARLIGHTER — Einstieg für alle KI-Werkzeuge

1. Zuerst [HANDOFF.md](HANDOFF.md) und
   [Altmaterial-Archiv](artifacts/starlighter/docs/legacy-art-archive.md) lesen.
   [PC-Redesign / HD-Labor](artifacts/starlighter/docs/pc-redesign.md) ist
   historische Dokumentation, keine Beschreibung des aktiven Spiels.
2. Der aktuelle PC-Redesign-Schritt wurde aus dem Hauptspiel zurückgenommen.
   Shop-Renderauflösung, Zusatzbeleuchtung, Vignette und neuer Startbildschirm
   bleiben deaktiviert, bis der Nutzer etwas anderes beauftragt.
3. `?hdlab` und `?shoppreview` sind nicht aktiv. Studien und Bewertungen
   bleiben Archivmaterial; keine Laborroute wieder einschalten oder Studien
   ohne ausdrücklichen Auftrag in Produktionsgrafik integrieren.
4. Ältere Produktionsgrafiken aus dem vorherigen Art-Overhaul, darunter
   Kapitänstafel, Quartier und Port, bleiben erhalten. Nicht pauschal
   zurücksetzen.
5. Neue Astronauten müssen vollständig verhüllt sein: **kein sichtbares
   Gesicht, keine Hautfarbe**, blickdichtes Visier, geschlossener Anzug und
   Handschuhe.
6. Aktiver Code: `artifacts/starlighter/`. `.migration-backup/` enthält
   historische Quellen und Dokumentation, nicht eine zweite aktive App.
   Bei widersprüchlichen historischen Angaben gilt diese Übergabe.
7. Vercel als Hosting beibehalten. Keine Änderung an Saves, Firebase oder
   Spielregeln als Nebenwirkung von Grafikarbeiten.
8. Keine API-Schlüssel in Code, Dokumentation, Logs oder Browser-Bundles.
   Offline-Bildwerkzeuge verwenden ausschließlich die sicher hinterlegte
   Umgebungsvariable `GEMINI_API_KEY`.
9. Änderungen samt Prüfungen und Grenzen in der Übergabe dokumentieren.
   Ein GitHub-Push ist keine Bestätigung eines erfolgreichen Vercel-Deployments.
