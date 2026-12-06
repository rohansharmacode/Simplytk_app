import { allText, headings, PRICE_PATTERN, type Block } from '@/lib/article';
import { FREE_EDITION } from '@/lib/playbook/free-edition';

const chapterText = (title: string, kicker: string | undefined, blocks: Block[]) => [
  title,
  ...(kicker ? [kicker] : []),
  ...allText(blocks),
];

/** U+2014, written as a code so this file holds none. */
const EM_DASH = String.fromCharCode(0x2014);

const everything = FREE_EDITION.flatMap((c) => chapterText(c.title, c.kicker, c.blocks));

describe('the free Spring Week Playbook', () => {
  it('has chapters, each with text', () => {
    expect(FREE_EDITION.length).toBeGreaterThan(0);
    for (const chapter of FREE_EDITION) {
      expect(chapter.title.length).toBeGreaterThan(0);
      expect(chapter.blocks.length).toBeGreaterThan(0);
    }
  });

  it('has unique chapter ids', () => {
    const ids = FREE_EDITION.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('keeps chapter titles out of the blocks, so the reader adds each once', () => {
    for (const chapter of FREE_EDITION) expect(headings(chapter.blocks)).toEqual([]);
  });

  it('has no em dashes', () => {
    for (const text of everything) expect(text).not.toContain(EM_DASH);
  });

  it('shows no price', () => {
    for (const text of everything) expect(text).not.toMatch(PRICE_PATTERN);
  });

  it('never says buy or checkout', () => {
    for (const text of everything) {
      expect(text).not.toMatch(/buy/i);
      expect(text).not.toMatch(/checkout/i);
    }
  });
});
