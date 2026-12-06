/**
 * Long-form text bundled with the app (guides, the free playbook, privacy, terms), as plain
 * data. `ArticleBody` (src/components/article.tsx) draws it with the app's own type.
 */

/** A run of text. `path` is a simplytk.com path (opens natively when the app has a screen), `url` a full outside link. */
export type Span = string | { text: string; bold?: boolean; path?: string; url?: string };

/** Text: a plain string, or runs of text with bold parts and links. */
export type Inline = string | Span[];

export type Block =
  | { type: 'h2'; text: string; id?: string }
  | { type: 'h3'; text: string }
  | { type: 'p'; text: Inline }
  | { type: 'list'; items: Inline[]; ordered?: boolean }
  | { type: 'callout'; title?: string; text: Inline }
  | { type: 'qa'; q: string; a: Inline }
  | { type: 'table'; head: string[]; rows: string[][] };

/** The plain text of an inline run, for search, accessibility labels and tests. */
export function plainText(text: Inline): string {
  if (typeof text === 'string') return text;
  return text.map((span) => (typeof span === 'string' ? span : span.text)).join('');
}

/** Every piece of text in a block list, for checks such as "no em dashes" and "no prices". */
export function allText(blocks: Block[]): string[] {
  const out: string[] = [];
  for (const block of blocks) {
    switch (block.type) {
      case 'h2':
      case 'h3':
        out.push(block.text);
        break;
      case 'p':
        out.push(plainText(block.text));
        break;
      case 'list':
        out.push(...block.items.map(plainText));
        break;
      case 'callout':
        if (block.title) out.push(block.title);
        out.push(plainText(block.text));
        break;
      case 'qa':
        out.push(block.q, plainText(block.a));
        break;
      case 'table':
        out.push(...block.head, ...block.rows.flat());
        break;
    }
  }
  return out;
}

/** The h2 headings, for a contents list. */
export function headings(blocks: Block[]): string[] {
  return blocks.filter((b): b is Extract<Block, { type: 'h2' }> => b.type === 'h2').map((b) => b.text);
}

/** A price in pounds, dollars or euros. The iOS app shows none (App Store rules). */
export const PRICE_PATTERN = /[£$€]\s?\d/;
