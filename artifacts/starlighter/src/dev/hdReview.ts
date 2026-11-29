/** Local HD acceptance notes, deliberately separate from gameplay saves. */
export type ReviewStatus = 'unreviewed' | 'good' | 'rework';
export interface ReviewEntry {
  id: string; label: string; category: string;
  original?: string; study?: string;
}
export interface Review { status: ReviewStatus; note: string }
export const REVIEW_KEY = 'starlighter-hdlab-review-v1';
export const REVIEW_FORMAT = 'starlighter-hdlab-feedback';
export const STATUS_LABELS: Record<ReviewStatus, string> = {
  unreviewed: 'Ungeprüft', good: 'Gut', rework: 'Nacharbeit',
};

export function parseReviews(raw: string | null): Record<string, Review> {
  if (!raw) return {};
  let parsed: unknown = JSON.parse(raw);
  if (parsed && typeof parsed === 'object' && 'format' in parsed) {
    const envelope = parsed as { format: string; version?: number; reviews?: unknown };
    if (envelope.format !== REVIEW_FORMAT || envelope.version !== 1) {
      throw new Error('Nicht unterstütztes Feedbackformat');
    }
    parsed = envelope.reviews;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Ungültige Abnahmedaten');
  }
  const result: Record<string, Review> = Object.create(null);
  for (const [id, value] of Object.entries(parsed)) {
    if (!value || typeof value !== 'object') throw new Error('Ungültiger Eintrag');
    const review = value as Review;
    if (!Object.hasOwn(STATUS_LABELS, review.status) || typeof review.note !== 'string') {
      throw new Error('Ungültige Bewertung');
    }
    result[id] = { status: review.status, note: review.note };
  }
  return result;
}

/** Self-contained context for another AI; the reviews map also restores local progress. */
export function reviewJson(entries: ReviewEntry[], reviews: Record<string, Review>): string {
  return JSON.stringify({
    format: REVIEW_FORMAT,
    version: 1,
    exportedAt: new Date().toISOString(),
    project: 'STARLIGHTER',
    entryPoint: '?hdlab',
    scope: 'PC-Redesign zuerst; Full-HD-Abnahme. Gegner und Bosse zurückgestellt.',
    agentGuide: [
      'Bewertungen sind Nutzerfeedback, keine automatische Freigabe für Änderungen oder Veröffentlichung.',
      'IDs mit ALL_SCENES in src/dev/hdLab.ts und dem Asset-Inventar abgleichen.',
      'rework = Nacharbeit, good = gut, unreviewed = ungeprüft. Notizen wörtlich beachten.',
      'Szenen-/Gruppenbewertungen nicht als Einzelabnahme aller Animationsframes auslegen.',
      'Neue Studien erst nach ausdrücklicher Freigabe ins Gameplay integrieren; Vercel-Hosting beibehalten.',
      'Details: HANDOFF.md und artifacts/starlighter/docs/hd-remaster-inventory.md.',
    ],
    summary: Object.fromEntries(Object.keys(STATUS_LABELS).map((status) => [
      status, entries.filter((entry) => (reviews[entry.id]?.status ?? 'unreviewed') === status).length,
    ])),
    reviews,
    entries: entries.map((entry) => ({
      ...entry,
      labView: `?hdlab&scene=${encodeURIComponent(entry.id)}`,
      status: reviews[entry.id]?.status ?? 'unreviewed',
      note: reviews[entry.id]?.note ?? '',
    })),
  }, null, 2);
}

export function reviewReport(entries: ReviewEntry[], reviews: Record<string, Review>): string {
  return ['# STARLIGHTER – HD-Abnahme', '',
    'Gegner und Bosse sind zurückgestellt. IDs bitte beim Feedback beibehalten.', '',
    ...entries.flatMap((entry) => [
      `## ${entry.label} · ${STATUS_LABELS[reviews[entry.id]?.status ?? 'unreviewed']}`,
      `ID: ${entry.id}`, `Kategorie: ${entry.category}`,
      `Notiz: ${reviews[entry.id]?.note || '—'}`, '',
    ]),
  ].join('\n');
}

export function mountHdReview(
  panel: HTMLElement, entries: ReviewEntry[], selectedId: string,
  select: (id: string) => void,
): void {
  let reviews: Record<string, Review> = {};
  let storageError = '';
  try { reviews = parseReviews(localStorage.getItem(REVIEW_KEY)); }
  catch { storageError = 'Gespeicherte Abnahme konnte nicht gelesen werden. Bitte vor Änderungen einen Export sichern.'; }
  panel.innerHTML = `
    <p>Hier kannst du alle Inventareinträge und zusätzlichen Vergleichsansichten einzeln bewerten.
    Gegner/Bosse bleiben zurückgestellt. Bewertungen gelten für das gesamte Motiv;
    notiere bei Bedarf Richtung, Frame, Ereignis oder Raumzustand.</p>
    <p>Alles hier im normalen ?hdlab: Bewertungen werden automatisch in diesem Browser gespeichert,
    nicht im Spielstand oder auf dem Server. Über „JSON für KI-Chat exportieren“ erhältst du
    dein vollständiges Feedback zum Hochladen in einen beliebigen KI-Chat. Keine weitere Testadresse nötig.</p>
    <p data-review-message role="status"></p>
    <p data-review-count></p>
    <label>Suche <input type="search" data-review-search></label>
    <label>Filter <select data-review-filter>
      <option value="all">Alle</option><option value="unreviewed">Ungeprüft</option>
      <option value="good">Gut</option><option value="rework">Nacharbeit</option>
    </select></label>
    <label>Prüfpunkt <select data-review-entry style="max-width:100%;width:100%"></select></label>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0">
      <button type="button" data-review-prev>Vorheriger</button>
      <button type="button" data-review-next>Nächster</button>
      <button type="button" data-review-open>Motiv ansehen</button>
    </div>
    <label>Bewertung <select data-review-status>
      <option value="unreviewed">Ungeprüft</option><option value="good">Gut</option>
      <option value="rework">Nacharbeit</option>
    </select></label>
    <label style="display:block">Notizen
      <textarea data-review-note rows="3" style="width:100%;box-sizing:border-box"
        placeholder="Was passt? Was soll geändert werden?"></textarea>
    </label>
    <button type="button" data-review-save>Im HD-Labor speichern</button>
    <button type="button" data-review-report>Feedback als Text exportieren</button>
    <button type="button" data-review-backup>JSON für KI-Chat exportieren</button>
    <label>Sicherung zusammenführen <input type="file" accept=".json,application/json" data-review-import></label>`;
  const get = <T extends HTMLElement>(name: string) => panel.querySelector<T>(`[data-review-${name}]`)!;
  const entrySelect = get<HTMLSelectElement>('entry');
  const filter = get<HTMLSelectElement>('filter');
  const search = get<HTMLInputElement>('search');
  const status = get<HTMLSelectElement>('status');
  const note = get<HTMLTextAreaElement>('note');
  const message = get<HTMLElement>('message');
  message.textContent = storageError;
  let current = entries.some((entry) => entry.id === selectedId) ? selectedId : entries[0]?.id;
  let visible: ReviewEntry[] = [];
  const updateCounts = () => {
    const count = (value: ReviewStatus) => entries.filter((entry) =>
      (reviews[entry.id]?.status ?? 'unreviewed') === value).length;
    get('count').textContent = `${entries.length} Prüfpunkte · ${count('unreviewed')} ungeprüft · ${count('good')} gut · ${count('rework')} Nacharbeit`;
  };
  const updateEditor = () => {
    const review = reviews[current] ?? { status: 'unreviewed', note: '' };
    status.value = review.status;
    note.value = review.note;
    for (const control of [status, note, get<HTMLButtonElement>('open')]) control.disabled = !current;
  };
  const updateList = () => {
    visible = entries.filter((entry) =>
      (filter.value === 'all' || (reviews[entry.id]?.status ?? 'unreviewed') === filter.value)
      && `${entry.label} ${entry.category} ${entry.id} ${reviews[entry.id]?.note ?? ''}`
        .toLocaleLowerCase().includes(search.value.trim().toLocaleLowerCase()));
    entrySelect.replaceChildren(...visible.map((entry) => {
      const option = document.createElement('option');
      option.value = entry.id;
      option.textContent = `${STATUS_LABELS[reviews[entry.id]?.status ?? 'unreviewed']} · ${entry.category} · ${entry.label}`;
      return option;
    }));
    if (!visible.some((entry) => entry.id === current)) current = visible[0]?.id ?? '';
    entrySelect.value = current;
    updateCounts();
    updateEditor();
  };
  const persist = () => {
    if (!current) return;
    reviews[current] = { status: status.value as ReviewStatus, note: note.value };
    try {
      localStorage.setItem(REVIEW_KEY, JSON.stringify(reviews));
      message.textContent = 'Bewertung lokal gespeichert.';
    } catch {
      message.textContent = 'Speichern fehlgeschlagen! Bitte jetzt exportieren; Änderungen sind nur im Arbeitsspeicher.';
    }
    updateCounts();
    const option = [...entrySelect.options].find((item) => item.value === current);
    const entry = entries.find((item) => item.id === current);
    if (option && entry) option.textContent = `${STATUS_LABELS[reviews[current].status]} · ${entry.category} · ${entry.label}`;
  };
  status.addEventListener('change', persist);
  note.addEventListener('input', persist);
  get('save').addEventListener('click', persist);
  search.addEventListener('input', updateList);
  filter.addEventListener('change', updateList);
  entrySelect.addEventListener('change', () => { current = entrySelect.value; updateEditor(); });
  get('open').addEventListener('click', () => { if (current) select(current); });
  for (const [name, step] of [['prev', -1], ['next', 1]] as const) {
    get(name).addEventListener('click', () => {
      const index = visible.findIndex((entry) => entry.id === current);
      const next = visible[index + step];
      if (next) { current = next.id; entrySelect.value = current; updateEditor(); select(current); }
    });
  }
  const download = (name: string, content: string, type: string) => {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const anchor = document.createElement('a');
    anchor.href = url; anchor.download = name; anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  get('report').addEventListener('click', () =>
    download('starlighter-hd-feedback.md', reviewReport(entries, reviews), 'text/markdown;charset=utf-8'));
  get('backup').addEventListener('click', () =>
    download('starlighter-hd-abnahme.json', reviewJson(entries, reviews), 'application/json'));
  get<HTMLInputElement>('import').addEventListener('change', async (event) => {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      const imported = parseReviews(await file.text());
      // Keep current notes on conflicts rather than silently overwriting feedback.
      for (const [id, review] of Object.entries(imported)) if (!Object.hasOwn(reviews, id)) reviews[id] = review;
      localStorage.setItem(REVIEW_KEY, JSON.stringify(reviews));
      updateList();
      message.textContent = 'Sicherung ergänzt. Vorhandene Bewertungen wurden beibehalten.';
    } catch {
      message.textContent = 'Import oder Speicherung fehlgeschlagen. Bitte gültige JSON-Sicherung wählen bzw. exportieren.';
    }
  });
  updateList();
}
