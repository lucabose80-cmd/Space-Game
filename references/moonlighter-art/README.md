# Moonlighter Art Referenzen

Dieser Ordner dient ausschließlich als visuelle Referenz für **Lesbarkeit, Kontrast, Lichtstimmung, 3/4-Top-Down-Proportionen und Pixel-Qualität**.

## Regeln
- Dateien hier werden **niemals** in `artifacts/starlighter/assets/prod/` oder ins Spiel-Bundle übernommen.
- Keine Figuren, Namen, Raumpläne, Logos oder Assets aus Moonlighter kopieren — nur als Stil- und Qualitätsmaßstab für STARLIGHTER nutzen.

## Ordnerstruktur
- `avif/` — `.avif`-Referenzen
- `gif/` — `.gif`-Animationen
- `webp/` — `.webp`-Bilder & -Animationen
- `mp4/` — kleinere `.mp4`-Videos (≤ 25 MB)

## Große `.mp4`-Videos (> 25 MB) — GitHub Release `art-references`
Große Referenz-Videos (bis **2 GB pro Datei**) liegen außerhalb des Git-Baums im GitHub-Pre-Release **`art-references`**:
- **Übersicht:** https://github.com/lucabose80-cmd/Space-Game/releases/tag/art-references
- **Hochladen (Drag & Drop):** https://github.com/lucabose80-cmd/Space-Game/releases/edit/art-references
- **Herunterladen zur Analyse (für Agenten/zukünftige Chats):**
  ```bash
  gh release view art-references --repo lucabose80-cmd/Space-Game --json assets --jq '.assets[].name'
  gh release download art-references --repo lucabose80-cmd/Space-Game --dir /tmp/moonlighter-mp4
  ```

## Hochladen über GitHub (Dateien ≤ 25 MB)
1. Den passenden Format-Ordner öffnen (`avif/`, `gif/`, `webp/` oder `mp4/`).
2. Oben rechts auf **Add file** → **Upload files** klicken.
3. Referenzbilder/-videos per Drag & Drop hineinziehen und mit **Commit changes** speichern.
