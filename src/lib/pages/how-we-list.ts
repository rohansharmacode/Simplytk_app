import type { Doc } from './doc';

/** simplytk.com/how-we-list, word for word (src/routes/how-we-list.tsx on the website). */
export const HOW_WE_LIST: Doc = {
  eyebrow: 'Listing policy',
  title: 'How listings get on simplytk, and who pays for what',
  intro: [{ kind: 'p', parts: ['Where openings come from, what we never do, and how the site makes money.'] }],
  sections: [
    {
      title: 'Where openings come from',
      blocks: [
        {
          kind: 'p',
          parts: [
            'New openings are read straight off the employer\'s own careers system (Workday, Greenhouse, Oracle, Lever, Ashby, Workable, Pinpoint and the firm-specific boards), each board every few minutes to every hour. A row like that shows "confirmed live" with the time we last saw it there.',
          ],
        },
        {
          kind: 'p',
          parts: [
            "Until November 2026 some rows came from an aggregator feed. That import has stopped. The rows it wrote are labelled as first listed from an aggregator, are checked against the employer's own page every day, and close when the employer takes the posting down. As each of those firms' own careers systems is switched on, its board takes the row over.",
          ],
        },
        {
          kind: 'p',
          parts: [
            "Students and admins can submit an opening we missed. Submitted rows say so, and are checked against the employer's page before they go live.",
          ],
        },
      ],
    },
    {
      title: 'What we never do',
      blocks: [
        {
          kind: 'p',
          parts: [
            'No employer pays to be listed, ranked higher, or marked in any way. There is no sponsored row and no promoted placement. Rows an aggregator tagged as promoted were filtered out before import.',
          ],
        },
        {
          kind: 'p',
          parts: [
            'We do not invent deadlines. A deadline is shown when the source states it or when enrichment reads it with enough confidence; otherwise the row says there is no stated deadline, and a low-confidence reading carries an unverified marker.',
          ],
        },
        {
          kind: 'p',
          parts: [
            'We do not keep expired postings in the index. A closed listing leaves the tracker and the sitemap the moment the board drops it, and its page says it has closed.',
          ],
        },
      ],
    },
    {
      title: 'How corrections work',
      blocks: [
        {
          kind: 'p',
          parts: [
            "Every row has a report link. A report is checked against the employer's page automatically, then by a person where the page is ambiguous. If the listing is wrong it is fixed or closed; if it matches, the report is dismissed and nothing changes.",
          ],
        },
        {
          kind: 'p',
          parts: [
            'The counts (reports received, listings corrected, median time to check) are published on the stats page, so you can see whether reporting is worth your time.',
          ],
        },
      ],
    },
    {
      title: 'How the site makes money',
      sells: true,
      blocks: [
        {
          kind: 'p',
          parts: [
            'The tracker, alerts, calendar, digest, drills and firm pages are free. Revenue comes from the passes, the playbooks and the human reviews. None of it changes what is listed or where.',
          ],
        },
        {
          kind: 'p',
          parts: ['A week of the pass is given for inviting friends. It unlocks the paid layer; it never affects a listing.'],
        },
      ],
    },
  ],
  outro: [
    {
      kind: 'p',
      parts: [
        'The numbers are on the ',
        { text: 'stats page', to: '/stats' },
        '. Report a listing from any row on the ',
        { text: 'tracker', to: '/internship-tracker' },
        '.',
      ],
    },
  ],
};
