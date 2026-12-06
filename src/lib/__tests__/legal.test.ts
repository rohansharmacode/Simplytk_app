import { allText, headings, PRICE_PATTERN } from '@/lib/article';
import { privacy } from '@/lib/legal/privacy';
import { terms } from '@/lib/legal/terms';

const docs = { privacy, terms };
const EM_DASH = String.fromCharCode(0x2014);

const SAMPLES: Record<keyof typeof docs, string[]> = {
  privacy: [
    'It is written to be read, not skimmed past, so it is short and in plain English.',
    'We check whether the date puts you at 18 or over and keep only that answer, not the date you entered.',
    'we will report it to the ICO within 72 hours of finding out, and tell you directly if it is likely to be a high risk to you.',
  ],
  terms: [
    'Models get things wrong, including confidently.',
    'Unused sessions in a package expire six months after purchase.',
    'If any part of these terms turns out to be unenforceable, the rest still stands.',
  ],
};

describe('legal pages', () => {
  for (const [name, doc] of Object.entries(docs) as [keyof typeof docs, typeof privacy][]) {
    describe(name, () => {
      const text = allText(doc.blocks);

      it('has blocks, headings and an updated date', () => {
        expect(doc.blocks.length).toBeGreaterThan(5);
        expect(headings(doc.blocks).length).toBeGreaterThan(5);
        expect(doc.updated).toMatch(/^\d{1,2} [A-Z][a-z]+ \d{4}$/);
      });

      it('has no em dashes', () => {
        for (const line of [doc.title, ...text]) expect(line).not.toContain(EM_DASH);
      });

      it('shows no prices', () => {
        for (const line of text) expect(line).not.toMatch(PRICE_PATTERN);
      });

      it('points nowhere to buy', () => {
        for (const line of text) expect(line).not.toMatch(/checkout on simplytk|buy (it|them|access) on/i);
      });

      it("keeps the site's wording", () => {
        const all = text.join('\n');
        for (const sample of SAMPLES[name]) expect(all).toContain(sample);
      });
    });
  }
});
