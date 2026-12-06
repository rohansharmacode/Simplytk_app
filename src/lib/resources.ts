import { call } from '@/lib/site-api';

/**
 * Resources (simplytk.com/resources) and Submit an opening (simplytk.com/submit-opening).
 * The site's `resources` and `contributions` tables are only readable by its server, so the
 * app goes through /api/app/resources and /api/app/contributions (docs/app-api.md).
 * The app sells nothing: paid resources never reach a screen, on any platform.
 */

export type ResourceCategory = 'careers' | 'alevel' | 'fitness';

/** How a resource is unlocked in the app: straight away, or with the account's own email. */
export type ResourceAccess = 'free' | 'email';

export type Resource = {
  id: string;
  title: string;
  description: string;
  category: ResourceCategory;
  subject: string | null;
  examBoard: string | null;
  tags: string[];
  fileType: string | null;
  fileSizeBytes: number | null;
  access: ResourceAccess;
};

/** The three tabs, in the site's order. The short label fits the segmented control. */
export const RESOURCE_TABS: readonly (readonly [ResourceCategory, string, string])[] = [
  ['careers', 'Careers', 'Careers and UCAS'],
  ['alevel', 'A-Level', 'A-Level notes'],
  ['fitness', 'Fitness', 'Health and fitness'],
];

/** The fitness guides' tags, as the site filters them. */
export const FITNESS_TAGS = ['training', 'nutrition', 'habits'] as const;

const CATEGORIES: readonly string[] = ['careers', 'alevel', 'fitness'];
const ACCESS: readonly string[] = ['free', 'email'];

const text = (value: unknown) => (typeof value === 'string' ? value : '');
const textOrNull = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : null);

/**
 * The resources the app may show, tidied. Anything that is not free or email gated (a paid
 * resource, or a kind the app does not know yet) is dropped, so nothing for sale is ever
 * drawn even if the site sends it.
 */
export function appResources(rows: unknown): Resource[] {
  if (!Array.isArray(rows)) return [];
  const resources: Resource[] = [];
  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;
    const r = row as Record<string, unknown>;
    const access = r.access ?? r.access_level;
    const category = r.category;
    if (typeof r.id !== 'string' || !r.id) continue;
    if (typeof access !== 'string' || !ACCESS.includes(access)) continue;
    if (typeof category !== 'string' || !CATEGORIES.includes(category)) continue;
    const title = text(r.title).trim();
    if (!title) continue;
    const size = r.fileSizeBytes ?? r.file_size_bytes;
    resources.push({
      id: r.id,
      title,
      description: text(r.description).trim(),
      category: category as ResourceCategory,
      subject: textOrNull(r.subject),
      examBoard: textOrNull(r.examBoard ?? r.exam_board),
      tags: Array.isArray(r.tags) ? r.tags.filter((tag): tag is string => typeof tag === 'string' && !!tag.trim()) : [],
      fileType: textOrNull(r.fileType ?? r.file_type),
      fileSizeBytes: typeof size === 'number' && Number.isFinite(size) && size > 0 ? size : null,
      access: access as ResourceAccess,
    });
  }
  return resources;
}

/** "640 KB", "2.4 MB", or null when the size is unknown. */
export function fileSizeLabel(bytes: number | null): string | null {
  if (!bytes || bytes <= 0) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** "PDF", "Anki deck", "DOCX", or "File" when the type is unknown. */
export function fileTypeLabel(fileType: string | null): string {
  const type = (fileType ?? '').trim().toLowerCase();
  if (!type) return 'File';
  if (type === 'apkg') return 'Anki deck';
  return type.toUpperCase();
}

/** The small line over a resource: subject, board, type, size and tags. */
export function resourceMeta(resource: Resource): string {
  return [
    resource.subject,
    resource.examBoard,
    fileTypeLabel(resource.fileType),
    fileSizeLabel(resource.fileSizeBytes),
    ...resource.tags,
  ]
    .filter(Boolean)
    .join(' · ');
}

/** Each distinct value, sorted, for a row of filter chips. */
function distinct(values: (string | null)[]): string[] {
  return Array.from(new Set(values.filter((value): value is string => !!value))).sort((a, b) => a.localeCompare(b));
}

export const subjectsOf = (resources: Resource[]) => distinct(resources.map((r) => r.subject));
export const boardsOf = (resources: Resource[]) => distinct(resources.map((r) => r.examBoard));

export type ResourceFilter = {
  category: ResourceCategory;
  /** A-Level notes: one subject, or null for every subject. */
  subject?: string | null;
  /** A-Level notes: one exam board, or null for every board. */
  board?: string | null;
  /** Fitness: the tags ticked; none means every guide. */
  tags?: readonly string[];
};

/**
 * The resources one tab shows, with its filters applied, in the site's order. Each tab has its
 * own filters, as on the site: a subject picked on A-Level notes never empties Fitness.
 */
export function filterResources(resources: Resource[], filter: ResourceFilter): Resource[] {
  const alevel = filter.category === 'alevel';
  const subject = alevel ? filter.subject : null;
  const board = alevel ? filter.board : null;
  const tags = filter.category === 'fitness' ? (filter.tags ?? []) : [];
  return resources.filter(
    (r) =>
      r.category === filter.category &&
      (!subject || r.subject === subject) &&
      (!board || r.examBoard === board) &&
      (tags.length === 0 || r.tags.some((tag) => tags.includes(tag))),
  );
}

/**
 * Ticks or unticks a fitness tag. Ticking every tag is the same as none ticked, so it goes
 * back to "All", as on the site.
 */
export function toggleTag(tags: readonly string[], tag: string, all: readonly string[] = FITNESS_TAGS): string[] {
  const next = tags.includes(tag) ? tags.filter((t) => t !== tag) : [...tags, tag];
  return next.length >= all.length ? [] : next;
}

// ---- Submit an opening ---------------------------------------------------------------------

export const OPENING_LINK_MAX = 2000;
export const OPENING_NOTES_MAX = 2000;

/**
 * The link as typed, made sendable: trimmed, and given https:// when it was pasted without a
 * scheme ("careers.example.com/job/1").
 */
export function openingLink(input: string): string {
  const link = input.trim();
  if (!link) return '';
  return /^[a-z][a-z0-9+.-]*:/i.test(link) ? link : `https://${link}`;
}

/** Why the link can't be sent, or null when it can. The site checks it again. */
export function openingLinkProblem(input: string): string | null {
  const link = openingLink(input);
  if (!link) return 'Paste the link to the opening.';
  if (link.length > OPENING_LINK_MAX) return 'That link is too long.';
  let parsed: URL;
  try {
    parsed = new URL(link);
  } catch {
    return 'That doesn’t look like a link. Paste the full address of the job page.';
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return 'Paste a web link, starting with https://.';
  const host = parsed.hostname.toLowerCase();
  if (!host.includes('.') || host.startsWith('.') || host.endsWith('.')) {
    return 'That doesn’t look like a link. Paste the full address of the job page.';
  }
  return null;
}

// ---- Endpoints -----------------------------------------------------------------------------

export const getResources = () =>
  call<{ resources: unknown }>('GET', '/api/app/resources').then((reply) => appResources(reply?.resources));

/** A short-lived signed link to the file. Email-gated ones are unlocked with the account's email. */
export const getResourceDownload = (id: string) => call<{ url: string }>('POST', '/api/app/resources/download', { id });

export type OpeningAllowance = { limit: number; remaining: number };

/** How many more openings the student can submit this hour. */
export const getOpeningAllowance = () => call<OpeningAllowance>('GET', '/api/app/contributions');

export const submitOpening = ({ url, notes }: { url: string; notes: string }) =>
  call<{ ok: true }>('POST', '/api/app/contributions', {
    url: openingLink(url),
    notes: notes.trim() ? notes.trim().slice(0, OPENING_NOTES_MAX) : null,
  });
