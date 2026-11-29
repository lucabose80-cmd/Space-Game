# STARLIGHTER — Einstieg für alle KI-Werkzeuge

1. Zuerst [HANDOFF.md](HANDOFF.md) und danach
   [PC-Redesign / HD-Labor](artifacts/starlighter/docs/pc-redesign.md) lesen.
2. **Priorität 1 ist jetzt das PC-Redesign.** Full HD ist die erste
   Qualitätsabnahme; danach 4K. Mobile bleibt nachrangig. Keine anderen
   Roadmap-Themen ohne ausdrücklichen Auftrag vorziehen.
3. Der neue Astronaut ist vollständig verhüllt: **kein sichtbares Gesicht,
   keine Hautfarbe**, blickdichtes Visier, geschlossene Handschuhe/Anzug.
   Für spätere Blickrichtungen und Animationen gilt dieselbe Vorgabe.
4. Aktiver Code: `artifacts/starlighter/`. `.migration-backup/` enthält
   historische Quellen und Dokumentation, nicht eine zweite aktive App.
   Bei widersprüchlichen historischen Angaben gilt diese Übergabe.
5. Vercel als Hosting beibehalten. Keine Änderung an Saves, Firebase,
   Spielregeln oder Produktionsgrafiken als Nebenwirkung der Grafikstudien.
6. Neue Motive zunächst im `/?hdlab` prüfen. Es sind statische Stilvorschauen,
   keine validierten Animationen oder Kollisionskarten.
7. Keine API-Schlüssel in Code, Dokumentation, Logs oder Browser-Bundles.
   Offline-Bildwerkzeuge verwenden ausschließlich die sicher hinterlegte
   Umgebungsvariable `GEMINI_API_KEY`.
8. Änderungen samt Prüfungen und Grenzen in der Übergabe dokumentieren.
   Ein GitHub-Push ist keine Bestätigung eines erfolgreichen Vercel-Deployments.
