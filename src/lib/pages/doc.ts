/**
 * A text page from simplytk.com (privacy, terms, the listing policy) as data, so the app
 * draws it natively. A paragraph is a list of pieces: plain text, bold text, or a link.
 * A link's `to` is a site path ("/terms"), a mailto: address or a web address.
 */
export type Inline = string | { bold: string } | { text: string; to: string };

export type Block =
  | { kind: 'p'; parts: Inline[] }
  | { kind: 'list'; items: Inline[][] };

export type DocSection = {
  title: string;
  blocks: Block[];
  /** Left out of the iOS app, which sells nothing (App Store rules). */
  sells?: boolean;
};

export type Doc = {
  eyebrow: string;
  title: string;
  /** "Last updated ..." line under the title. */
  updated?: string;
  intro: Block[];
  /** Number the section headings, as the legal pages do. */
  numbered?: boolean;
  sections: DocSection[];
  /** Small print after the last section. */
  outro?: Block[];
};

/** What tapping a link in a page does. */
export type LinkTarget =
  | { kind: 'site'; path: string }
  | { kind: 'mail'; url: string }
  | { kind: 'web'; url: string };

const SITE_HOST = /^https?:\/\/(www\.)?simplytk\.com(?=\/|$|\?|#)/i;

export function linkTarget(to: string): LinkTarget {
  const trimmed = to.trim();
  if (/^mailto:/i.test(trimmed)) return { kind: 'mail', url: trimmed };
  if (SITE_HOST.test(trimmed)) return { kind: 'site', path: trimmed.replace(SITE_HOST, '') || '/' };
  if (/^https?:\/\//i.test(trimmed)) return { kind: 'web', url: trimmed };
  return { kind: 'site', path: trimmed.startsWith('/') ? trimmed : `/${trimmed}` };
}

/** The plain words of a paragraph, for screen readers and search. */
export function plainText(parts: Inline[]): string {
  return parts.map((part) => (typeof part === 'string' ? part : 'bold' in part ? part.bold : part.text)).join('');
}

/** The sections a platform shows: iOS leaves out the ones about paying. */
export function visibleSections(doc: Doc, ios: boolean): DocSection[] {
  return ios ? doc.sections.filter((section) => !section.sells) : doc.sections;
}
