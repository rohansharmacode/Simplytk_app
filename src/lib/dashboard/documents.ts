/**
 * The document library on simplytk.com/dashboard/documents: cover letters and HireVue
 * plans written against an application, from `app_documents` (each student's own under
 * row-level security).
 */

export type DocumentKind = 'cover_letter' | 'hirevue_plan' | 'cv_tailored';

export const DOCUMENT_KIND_LABELS: Record<DocumentKind, string> = {
  cover_letter: 'Cover letter',
  hirevue_plan: 'HireVue plan',
  cv_tailored: 'Tailored CV notes',
};

export type LibraryDocument = {
  id: string;
  application_id: string;
  kind: DocumentKind;
  content: string;
  version: number;
  updated_at: string;
  job_title: string | null;
  company_name: string | null;
};

export function documentLabel(kind: string): string {
  return DOCUMENT_KIND_LABELS[kind as DocumentKind] ?? 'Document';
}

/** "Just now", "5 min ago", "3 h ago", "2 days ago", then the date. */
export function relativeTime(iso: string, now: Date = new Date()): string {
  const then = new Date(iso);
  const ms = now.getTime() - then.getTime();
  if (Number.isNaN(ms)) return '';
  const minutes = Math.round(ms / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return days === 1 ? 'Yesterday' : `${days} days ago`;
  return then.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Words in a document, for the line under the editor. */
export function wordCount(text: string): number {
  const words = text.trim().split(/\s+/);
  return words[0] ? words.length : 0;
}
