/**
 * Copied from simplytk.com (src/lib/decks-markdown.ts); keep the two in step.
 *
 * A deck as Markdown, and back again.
 *
 * The deck's name is the h1 and each card is an h2 (the front) followed by
 * its back as plain paragraphs, so the file reads well in any notes app and
 * the importer turns it straight back into the same cards:
 *
 *     # Organic chemistry
 *
 *     ## What is an alkane?
 *
 *     A saturated hydrocarbon.
 *
 * A line break inside a front is written as `<br>`, since a heading is one
 * line. A line of a back that starts with `#` or `\` gets a `\` in front of
 * it, which Markdown hides and the importer removes, so a back can hold a
 * line like "# of moles" without it turning into a new card.
 */

import { cleanDeckName, cleanDraft, MAX_CARDS_PER_ADD, type CardDraft } from "./schedule";

const FENCE = /^\s{0,3}(```|~~~)/;

function escapeBackLine(line: string): string {
  return /^\s{0,3}[#\\]/.test(line) ? `\\${line.trimStart()}` : line;
}

function frontHeading(front: string): string {
  const line = front
    .split("\n")
    .map((part) => part.trim())
    .join("<br>");
  // A heading's trailing " #" run is a closing sequence Markdown drops.
  return line.replace(/(\s)(#+)$/, "$1\\$2");
}

/** The deck as a Markdown document. */
export function deckToMarkdown(name: string, cards: CardDraft[]): string {
  const title = cleanDeckName(name) || "Flashcards";
  const parts = [`# ${title}`];
  for (const card of cards) {
    parts.push(`## ${frontHeading(card.front)}`);
    let fence = false;
    const back = card.back.split("\n").map((line) => {
      if (FENCE.test(line)) fence = !fence;
      return fence ? line : escapeBackLine(line);
    });
    parts.push(back.join("\n"));
  }
  return `${parts.join("\n\n")}\n`;
}

/** A file name for the download: the deck's name, lower case, hyphenated. */
export function markdownFileName(name: string): string {
  const slug = name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${slug || "flashcards"}.md`;
}

/** True when pasted text is a Markdown deck: at least one `## ` heading. */
export function looksLikeMarkdownDeck(text: string): boolean {
  return /^##[ \t]+\S/m.test(text);
}

export interface MarkdownDeck {
  /** The h1, or an empty string when the file has none. */
  title: string;
  cards: CardDraft[];
  /** Headings with no back under them. */
  skipped: number;
}

function unescapeHeading(text: string): string {
  return text
    .replace(/\s+#+\s*$/, "")
    .replace(/\\#/g, "#")
    .replace(/<br\s*\/?>/gi, "\n");
}

/** Cards from a Markdown deck, written by deckToMarkdown or by hand. */
export function parseMarkdownDeck(raw: string, limit: number = MAX_CARDS_PER_ADD): MarkdownDeck {
  const lines = raw.replace(/\r\n?/g, "\n").split("\n");
  let title = "";
  let skipped = 0;
  const cards: CardDraft[] = [];
  let front: string | null = null;
  let back: string[] = [];
  let fence = false;

  const flush = () => {
    if (front == null) return;
    const draft = cleanDraft({ front, back: back.join("\n") });
    if (draft) {
      if (cards.length < limit) cards.push(draft);
    } else {
      skipped += 1;
    }
    front = null;
    back = [];
  };

  for (const line of lines) {
    if (FENCE.test(line)) fence = !fence;
    if (!fence) {
      const h2 = /^\s{0,3}##[ \t]+(.*)$/.exec(line);
      if (h2) {
        flush();
        front = unescapeHeading(h2[1]);
        continue;
      }
      const h1 = /^\s{0,3}#[ \t]+(.*)$/.exec(line);
      if (h1) {
        flush();
        if (!title) title = cleanDeckName(unescapeHeading(h1[1]));
        continue;
      }
    }
    if (front == null) continue;
    back.push(!fence && /^\s{0,3}\\[#\\]/.test(line) ? line.trimStart().slice(1) : line);
  }
  flush();
  return { title, cards, skipped };
}
