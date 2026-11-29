/** Local HD acceptance notes, deliberately separate from gameplay saves. */
export type ReviewStatus = 'unreviewed' | 'good' | 'rework';
export interface ReviewEntry {
  id: string; label: string; category: string;
  original?: string; study?: string;
  aliases?: string[];
  contextScene?: string;
  contextNote?: string;
}
export interface Review {
  status: ReviewStatus;
  note: string;
  mergedFrom?: Record<string, { status: ReviewStatus; note: string }>;
}
export const REVIEW_KEY = 'starlighter-hdlab-review-v1';
export const REVIEW_FORMAT = 'starlighter-hdlab-feedback';
export const STATUS_LABELS: Record<ReviewStatus, string> = {
  unreviewed: 'Ungeprüft', good: 'Gut', rework: 'Nacharbeit',
};
export interface ReviewUiState {
  search: string;
  filter: string;
  reviews?: Record<string, Review>;
}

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
    const mergedFrom: Review['mergedFrom'] = {};
    if (review.mergedFrom && typeof review.mergedFrom === 'object') {
      for (const [sourceId, sourceReview] of Object.entries(review.mergedFrom)) {
        if (!sourceReview || !Object.hasOwn(STATUS_LABELS, sourceReview.status) || typeof sourceReview.note !== 'string') {
          throw new Error('Ungültige zusammengeführte Bewertung');
        }
        mergedFrom[sourceId] = { status: sourceReview.status, note: sourceReview.note };
      }
    }
    result[id] = {
      status: review.status,
      note: review.note,
      ...(Object.keys(mergedFrom).length ? { mergedFrom } : {}),
    };
  }
  return result;
}

function reviewPairKey(entry: ReviewEntry): string | null {
  if (!entry.original || !entry.study || entry.original === entry.study) return null;
  return JSON.stringify([entry.original, entry.study]);
}

/** Keep every source ID for imports, but show identical image pairs only once for acceptance. */
export function deduplicateReviewEntries(entries: ReviewEntry[]): ReviewEntry[] {
  const byPair = new Map<string, ReviewEntry>();
  const result: ReviewEntry[] = [];
  for (const entry of entries) {
    const key = reviewPairKey(entry);
    const existing = key ? byPair.get(key) : undefined;
    if (existing) {
      existing.aliases = [...new Set([...(existing.aliases ?? []), entry.id, ...(entry.aliases ?? [])])];
      existing.contextScene ??= entry.contextScene;
      existing.contextNote ??= entry.contextNote;
      continue;
    }
    const canonical = { ...entry, aliases: [...(entry.aliases ?? [])] };
    result.push(canonical);
    if (key) byPair.set(key, canonical);
  }
  return result;
}

function mergeReviewValues(values: Array<[string, Review]>): Review {
  const rank: Record<ReviewStatus, number> = { unreviewed: 0, good: 1, rework: 2 };
  const status = values.reduce<ReviewStatus>((best, [, review]) =>
    rank[review.status] > rank[best] ? review.status : best, 'unreviewed');
  const notes = new Map<string, string>();
  for (const [id, review] of values) {
    const note = review.note.trim();
    if (note && !notes.has(note)) notes.set(note, id);
  }
  const note = [...notes].map(([text, id]) =>
    values.length > 1 ? `[Übernommen von ${id}] ${text}` : text,
  ).join('\n\n');
  const mergedFrom: Record<string, { status: ReviewStatus; note: string }> = {};
  for (const [id, review] of values) {
    mergedFrom[id] = { status: review.status, note: review.note };
    Object.assign(mergedFrom, review.mergedFrom ?? {});
  }
  return {
    status,
    note,
    ...(Object.keys(mergedFrom).length > 1 ? { mergedFrom } : {}),
  };
}

/** Canonicalize existing 260-entry exports without discarding notes or evaluated alias states. */
export function migrateReviewMap(
  sourceEntries: ReviewEntry[],
  sourceReviews: Record<string, Review>,
): Record<string, Review> {
  const unique = deduplicateReviewEntries(sourceEntries);
  const knownIds = new Set(unique.flatMap((entry) => [entry.id, ...(entry.aliases ?? [])]));
  const migrated: Record<string, Review> = Object.create(null);
  for (const entry of unique) {
    const ids = [entry.id, ...(entry.aliases ?? [])];
    const existing = ids.filter((id) => sourceReviews[id]).map((id) => [id, sourceReviews[id]] as [string, Review]);
    if (existing.length === 1) migrated[entry.id] = { ...existing[0][1] };
    else if (existing.length > 1) migrated[entry.id] = mergeReviewValues(existing);
  }
  // Never silently drop feedback from an ID that has disappeared from the current catalog.
  for (const [id, review] of Object.entries(sourceReviews)) {
    if (!knownIds.has(id) && !Object.hasOwn(migrated, id)) migrated[id] = review;
  }
  return migrated;
}

export function canonicalReviewId(entries: ReviewEntry[], requestedId: string): string {
  return entries.find((entry) => entry.id === requestedId || entry.aliases?.includes(requestedId))?.id ?? requestedId;
}

export function mergeImportedReviews(
  entries: ReviewEntry[],
  local: Record<string, Review>,
  incoming: Record<string, Review>,
): Record<string, Review> {
  const result = migrateReviewMap(entries, local);
  const imported = migrateReviewMap(entries, incoming);
  for (const [id, review] of Object.entries(imported)) {
    const existing = result[id];
    if (!existing) {
      result[id] = review;
      continue;
    }
    const sameValue = (value: Pick<Review, 'status' | 'note'>) =>
      value.status === review.status && value.note === review.note;
    // Re-importing an old backup must not append the same notes repeatedly or undo a later decision.
    if (sameValue(existing) || Object.values(existing.mergedFrom ?? {}).some(sameValue)) continue;
    result[id] = mergeReviewValues([[`${id} (lokal)`, existing], [`${id} (Import)`, review]]);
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
      'aliases sind frühere IDs desselben Bildvergleichs. mergedFrom dokumentiert Historie; maßgeblich ist der aktuelle Status im Haupteintrag.',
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
      original: entry.original?.startsWith('data:') ? 'Dynamischer Spielrenderer (wird im Labor erzeugt)' : entry.original,
      study: entry.study?.startsWith('data:') ? 'Dynamischer Spielrenderer (wird im Labor erzeugt)' : entry.study,
      labView: `?hdlab&scene=${encodeURIComponent(entry.id)}`,
      aliases: entry.aliases ?? [],
      contextScene: entry.contextScene,
      contextNote: entry.contextNote,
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
      ...(entry.aliases?.length ? [`Zusammengeführte Ansichten: ${entry.aliases.join(', ')}`] : []),
      ...(entry.contextNote ? [`Kontexthinweis: ${entry.contextNote}`] : []),
      `Notiz: ${reviews[entry.id]?.note || '—'}`, '',
    ]),
  ].join('\n');
}

export function mountHdReview(
  panel: HTMLElement, sourceEntries: ReviewEntry[], selectedId: string,
  select: (id: string, reviewItem?: string) => void,
  showContextMenu: () => void,
  session: ReviewUiState = { search: '', filter: 'all' },
): void {
  const entries = deduplicateReviewEntries(sourceEntries);
  let reviews: Record<string, Review> = session.reviews ?? {};
  let storageError = '';
  let migrationNotice = '';
  try {
    const raw = session.reviews ? JSON.stringify(session.reviews) : localStorage.getItem(REVIEW_KEY);
    const before = parseReviews(raw);
    reviews = migrateReviewMap(sourceEntries, before);
    const aliasIds = new Set(entries.flatMap((entry) => entry.aliases ?? []));
    const hasDuplicateIds = Object.keys(before).some((id) => aliasIds.has(id));
    if (hasDuplicateIds) {
      localStorage.setItem(REVIEW_KEY, JSON.stringify(reviews));
      migrationNotice = 'Doppelte Bildvergleiche zusammengeführt. Alle Bewertungen und Notizen bleiben erhalten; alte IDs sind im Export dokumentiert.';
    }
  }
  catch { storageError = 'Gespeicherte Abnahme konnte nicht gelesen werden. Bitte vor Änderungen einen Export sichern.'; }
  session.reviews = reviews;
    panel.innerHTML = `
    <p>Identische Original-/Studienpaare werden nur einmal bewertet.
    Ansichten und Inventar dürfen weiterhin dieselbe Quelle öffnen, teilen sich aber eine Bewertung.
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
      <button type="button" data-review-context>Kontext ansehen</button>
    </div>
    <p data-review-context-note></p>
    <p data-review-selected role="status"></p>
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
  search.value = session.search;
  filter.value = session.filter;
  message.textContent = storageError || migrationNotice;
  let current = canonicalReviewId(entries, selectedId);
  if (!entries.some((entry) => entry.id === current)) current = entries[0]?.id ?? '';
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
    const selectedEntry = entries.find((entry) => entry.id === current);
    const heading = get<HTMLElement>('selected');
    if (heading) heading.textContent = selectedEntry
      ? `Bewertung für: ${selectedEntry.label} · ${selectedEntry.id}` : 'Keine Treffer';
    const contextButton = get<HTMLButtonElement>('context');
    contextButton.disabled = !selectedEntry?.contextScene && !selectedEntry?.contextNote;
    contextButton.textContent = selectedEntry?.contextScene ? 'Passende Ansicht öffnen'
      : selectedEntry?.contextNote?.includes('Cutscene-Menü') ? 'Cutscene-Menü öffnen'
        : 'Kontexthinweis';
    get<HTMLElement>('context-note').textContent = selectedEntry?.contextNote
      ?? (selectedEntry?.contextScene
        ? 'Diese Quelle wird zusätzlich in einer passenden Spielszene gezeigt. Die Kontextansicht bleibt separat und wird nicht automatisch bewertet.'
        : 'Kein passender In-Szene-Renderer zugeordnet. Einzelmotiv daher nicht als In-Game-Abnahme werten.');
  };
  const updateList = () => {
    visible = entries.filter((entry) =>
      (filter.value === 'all' || (reviews[entry.id]?.status ?? 'unreviewed') === filter.value)
      && `${entry.label} ${entry.category} ${entry.id} ${reviews[entry.id]?.note ?? ''}`
        .toLocaleLowerCase().includes(search.value.trim().toLocaleLowerCase()));
    entrySelect.replaceChildren(...visible.map((entry) => {
      const option = document.createElement('option');
      option.value = entry.id;
      option.textContent = `${STATUS_LABELS[reviews[entry.id]?.status ?? 'unreviewed']} · ${entry.category} · ${entry.label}${entry.aliases?.length ? ` · ${entry.aliases.length} gleiche Ansicht(en)` : ''}`;
      return option;
    }));
    if (!visible.some((entry) => entry.id === current)) {
      const active = entries.find((entry) => entry.id === current);
      if (active) {
        const option = document.createElement('option');
        option.value = active.id;
        option.textContent = `Aktuell angezeigt (außerhalb Filter): ${active.label}`;
        entrySelect.prepend(option);
      } else {
        current = visible[0]?.id ?? '';
      }
    }
    entrySelect.value = current;
    updateCounts();
    updateEditor();
  };
  const persist = () => {
    if (!current) return;
    reviews[current] = {
      status: status.value as ReviewStatus,
      note: note.value,
      ...(reviews[current]?.mergedFrom ? { mergedFrom: reviews[current].mergedFrom } : {}),
    };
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
  const changeFilter = () => {
    session.search = search.value;
    session.filter = filter.value;
    updateList();
  };
  search.addEventListener('input', changeFilter);
  filter.addEventListener('change', changeFilter);
  entrySelect.addEventListener('change', () => {
    current = entrySelect.value;
    updateEditor();
    if (current) select(current, current);
  });
  get('open').addEventListener('click', () => { if (current) select(current, current); });
  get('context').addEventListener('click', () => {
    const entry = entries.find((item) => item.id === current);
    if (entry?.contextScene) select(entry.contextScene, current);
    else if (entry?.contextNote?.includes('Cutscene-Menü')) showContextMenu();
  });
  for (const [name, step] of [['prev', -1], ['next', 1]] as const) {
    get(name).addEventListener('click', () => {
      const index = visible.findIndex((entry) => entry.id === current);
      const next = index < 0 ? (step > 0 ? visible[0] : visible.at(-1)) : visible[index + step];
      if (next) { current = next.id; entrySelect.value = current; updateEditor(); select(current, current); }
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
      reviews = mergeImportedReviews(sourceEntries, reviews, parseReviews(await file.text()));
      session.reviews = reviews;
      localStorage.setItem(REVIEW_KEY, JSON.stringify(reviews));
      updateList();
      message.textContent = 'Import zusammengeführt. Abweichende lokale und importierte Notizen wurden erhalten; Nacharbeit hat Vorrang.';
    } catch {
      message.textContent = 'Import oder Speicherung fehlgeschlagen. Bitte gültige JSON-Sicherung wählen bzw. exportieren.';
    }
  });
  updateList();
}
