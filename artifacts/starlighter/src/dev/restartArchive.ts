import manifest from './legacyArtManifest.json';
import { REVIEW_KEY } from './hdReview';

function download(text: string, name: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const anchor = document.createElement('a');
  anchor.href = url; anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
/** Read-only legacy viewer: never migrates, clears or writes review/game storage. */
export function mountRestartArchive(host: HTMLElement): () => void {
  host.innerHTML = `
    <p>Die bisherigen Bilder bleiben unverändert an ihren Originalpfaden.
    Das Verzeichnis enthält ${manifest.assets.length} Bilder samt Prüfsummen.
    Es ist Altmaterial, keine Freigabe für die neue Grafik.</p>
    <label>Bilder suchen <input type="search" placeholder="Zum Beispiel shop, hero, chest …" data-legacy-search></label>
    <label>Bereich <select data-legacy-group>
      <option value="">Alle Bereiche</option><option>Originale</option><option>Studien</option><option>Alte Rigs</option>
    </select></label>
    <p data-legacy-count aria-live="polite"></p>
    <div data-legacy-list style="max-height:210px;overflow:auto"></div>
    <button type="button" data-legacy-more>Weitere Bilder</button>
    <hr>
    <button type="button" data-legacy-manifest>Quellenverzeichnis sichern</button>
    <button type="button" data-legacy-feedback>Alte Bewertungen sichern</button>
    <p data-legacy-message role="status"></p>
    <p>Dokumentation: docs/legacy-art-archive.md · docs/restart-game-lab.md.
    Die bisherigen Bewertungen bleiben browserlokal; Sicherung ändert sie nicht.</p>`;
  const search = host.querySelector<HTMLInputElement>('[data-legacy-search]')!;
  const group = host.querySelector<HTMLSelectElement>('[data-legacy-group]')!;
  const list = host.querySelector<HTMLElement>('[data-legacy-list]')!;
  const counter = host.querySelector<HTMLElement>('[data-legacy-count]')!;
  const more = host.querySelector<HTMLButtonElement>('[data-legacy-more]')!;
  const dialog = document.createElement('dialog');
  dialog.className = 'rp-image-dialog';
  dialog.style.cssText = 'width:min(1500px,96vw);max-width:96vw;max-height:94vh;padding:12px;color:#ede2c9;background:#132027;border:1px solid #91a399';
  const close = document.createElement('button');
  close.type = 'button'; close.textContent = 'Bild schließen';
  const name = document.createElement('p');
  const image = document.createElement('img');
  image.style.cssText = 'display:block;max-width:100%;max-height:78vh;object-fit:contain;margin:auto;image-rendering:pixelated';
  image.alt = 'Archiviertes Einzelmotiv';
  const link = document.createElement('a');
  link.textContent = 'Originaldatei herunterladen';
  link.style.color = '#f2bd68';
  dialog.append(close, name, image, link);
  host.append(dialog);
  close.onclick = () => dialog.close();
  let limit = 40;
  function render() {
    const term = search.value.toLowerCase().trim();
    const rows = manifest.assets.filter((entry) =>
      (!term || entry.path.toLowerCase().includes(term)) && (!group.value || group.value === entry.group));
    list.replaceChildren();
    counter.textContent = `${rows.length} Treffer · ${Math.min(limit, rows.length)} angezeigt`;
    for (const entry of rows.slice(0, limit)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.style.cssText = 'display:block;width:100%;text-align:left;margin:3px 0;overflow-wrap:anywhere;font-size:12px';
      button.textContent = `[${entry.group}] ${entry.path}`;
      button.onclick = () => {
        image.src = `${import.meta.env.BASE_URL}art/${entry.path}`;
        name.textContent = entry.path;
        link.href = image.src; link.download = entry.path.split('/').at(-1)!;
        if (!dialog.open) dialog.showModal();
      };
      list.append(button);
    }
    more.hidden = rows.length <= limit;
  }
  search.oninput = group.onchange = () => { limit = 40; render(); };
  more.onclick = () => { limit += 40; render(); };
  host.querySelector<HTMLButtonElement>('[data-legacy-manifest]')!.onclick = () =>
    download(JSON.stringify(manifest, null, 2), 'starlighter-altmaterial-verzeichnis.json');
  host.querySelector<HTMLButtonElement>('[data-legacy-feedback]')!.onclick = () => {
    const message = host.querySelector<HTMLElement>('[data-legacy-message]')!;
    try {
      const raw = localStorage.getItem(REVIEW_KEY);
      if (!raw) {
        message.textContent = 'In diesem Browser liegt keine alte Bewertung vor. Deine exportierte JSON bleibt separat verwendbar.';
        return;
      }
      // Preserve original bytes, including unknown IDs and notes.
      download(raw, 'starlighter-alte-bewertungen.json');
      message.textContent = 'Browserbewertungen als unveränderte Sicherung heruntergeladen.';
    } catch {
      message.textContent = 'Der Browser hat den Zugriff auf die alten Bewertungen verweigert. Es wurde nichts verändert.';
    }
  };
  render();
  return () => dialog.remove();
}
