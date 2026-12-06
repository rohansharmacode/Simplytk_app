import type { Block } from '@/lib/article';
import type { OpeningType } from '@/lib/tracker/openings';

/** Which list a guide sits in on the guides screen, as on simplytk.com/guides. */
export type GuideGroup = 'internships' | 'school';

/** A link to a simplytk.com page, opened natively when the app has a screen for it. */
export type GuideLink = { label: string; path: string };

export type Guide = {
  slug: string;
  group: GuideGroup;
  /** The large title: the question or claim a student would search. */
  title: string;
  description: string;
  /** The direct answer, shown first. */
  answer: string;
  /** A how-to guide's steps, then the explanation. */
  blocks: Block[];
  /** Common questions, as qa blocks. */
  faq: Extract<Block, { type: 'qa' }>[];
  /** Where to go next. */
  related: GuideLink[];
  /** The tracker rows shown under the answer; none for a guide not about openings. */
  live?: { programmes?: OpeningType[]; label: string; path: string };
  /** ISO date the guide was last updated. */
  updated: string;
};
