/**
 * Written Answers: the free-text questions on an application form ("Why this firm?", "Tell
 * us about a time..."), scored out of 100 or drafted from the student's CV. Everything here
 * is pure, so the count against the form's limit and the warnings show as the student types,
 * from the same rules the site's src/lib/written-answers.ts uses before any model reads the
 * answer. The calls are in written-answers-api.ts.
 */

import { countWords } from '@/lib/ai-tools';
import type { AiQuota } from '@/lib/site-api';

/** Longest answer the tool reads, in characters. Matches the answer bank. */
export const WRITTEN_ANSWER_MAX_CHARS = 6000;
/** Longest question the tool reads. Multi-part questions run long. */
export const WRITTEN_QUESTION_MAX_CHARS = 600;
/** Fewer words than this is not an answer yet, and is not sent to be scored. */
export const WRITTEN_ANSWER_MIN_WORDS = 25;
/** The draft's notes, as the site caps them. */
export const WRITTEN_NOTES_MAX_CHARS = 3000;
export const COMPANY_MAX_CHARS = 80;
export const ROLE_MAX_CHARS = 120;

// ---- The kind of question ---------------------------------------------------------------

/** What the question is testing, which decides what the answer is marked on. */
export const QUESTION_TYPES = ['motivation', 'competency', 'commercial', 'about_you', 'other'] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  motivation: 'Why this firm or role',
  competency: 'Tell us about a time',
  commercial: 'Commercial awareness',
  about_you: 'Achievements, strengths and interests',
  other: 'Something else',
};

/** One line on what each kind is marked on, shown under the picker. */
export const QUESTION_TYPE_HINTS: Record<QuestionType, string> = {
  motivation: 'Marked on research a competitor could not claim, tied to your own reasons.',
  competency: 'Marked on one example: what you did yourself, and what came of it.',
  commercial: 'Marked on getting the facts right, the so-what, and a view of your own.',
  about_you: 'Marked on evidence, and on what it shows about how you work.',
  other: 'Marked on answering what was asked, with evidence.',
};

export function isQuestionType(value: unknown): value is QuestionType {
  return QUESTION_TYPES.includes(value as QuestionType);
}

/**
 * The kind a question most likely is, from its wording, as the site guesses it. The student
 * can change it. Example-seeking patterns go first: "Why did you choose this example of
 * teamwork?" is a competency question that contains "why".
 */
export function inferQuestionType(question: string): QuestionType {
  const text = question.toLowerCase();
  if (text.trim().length === 0) return 'motivation';
  if (
    /\b(tell (us|me) about|describe|give|provide|share|outline|explain)\b[^.?!]*\b(a time|an occasion|a situation|an example|an instance|an experience|a challenge|a project)\b/.test(
      text,
    ) ||
    /\b(when (have|did) you|a time (when|where|you)|an example of (a time|when|how you))\b/.test(text) ||
    /\bhow (have|did) you (deal|dealt|handle|handled|overc|work|worked|respond|manag|lead|led)\b/.test(text)
  ) {
    return 'competency';
  }
  if (
    /\b(recent|current|latest)\b[^.?!]*\b(deal|transaction|merger|acquisition|ipo|news|story|article|development|trend|issue|event|case|headline)\b/.test(
      text,
    ) ||
    /\b(commercial(ly)? aware|commercial awareness|business story|news story|market trend|macro|challenges? (facing|for)|opportunit(y|ies) (facing|for)|threats? (facing|to)|impact on (our|the) (firm|clients|business|industry|sector))\b/.test(
      text,
    ) ||
    /\b(a company|a business|a stock|an investment) (you|that you) (would|admire|follow|find)\b/.test(text)
  ) {
    return 'commercial';
  }
  if (
    /\bwhy\b[^.?!]*\b(us|our|this (firm|company|bank|role|programme|program|scheme|division|team|position|opportunity)|apply|applying|applied|join|career|industry|sector|law|consulting|banking|finance|the civil service)\b/.test(
      text,
    ) ||
    /\b(what (attracts|attracted|appeals|interests|motivates|draws)|motivation for|interest in (this|the|our|a career)|reasons? for (applying|choosing))\b/.test(
      text,
    ) ||
    /\bwhy (do|have|did|are|would) you\b/.test(text)
  ) {
    return 'motivation';
  }
  if (
    /\b(achievement|accomplishment|proud(est)?|strengths?|weakness(es)?|hobb(y|ies)|interests?|extra-?curricular|outside (of )?(your )?(studies|academics|work|university)|positions? of responsibility|about yourself|sets you apart|makes you (different|unique|stand out)|values?|skills (do|would|can) you)\b/.test(
      text,
    )
  ) {
    return 'about_you';
  }
  return 'other';
}

/** A "why us" answer has to name the employer, so the employer is required for it. */
export function needsEmployerNamed(type: QuestionType): boolean {
  return type === 'motivation';
}

// ---- The form's limit -------------------------------------------------------------------

export const LIMIT_UNITS = ['words', 'characters'] as const;
export type LimitUnit = (typeof LIMIT_UNITS)[number];
export type AnswerLimit = { amount: number; unit: LimitUnit };

/** The limit most forms use, and the one the tool starts on. */
export const DEFAULT_ANSWER_LIMIT: AnswerLimit = { amount: 250, unit: 'words' };

/** The limits the site accepts; outside these it marks against the nearest one. */
const LIMIT_RANGE: Record<LimitUnit, { min: number; max: number }> = {
  words: { min: 30, max: 800 },
  characters: { min: 150, max: 5000 },
};

/** The limits forms set most often, for guessing the one an answer was written to. */
const COMMON_WORD_LIMITS = [100, 150, 200, 250, 300, 400, 500, 600, 800];

export function isLimitUnit(value: unknown): value is LimitUnit {
  return LIMIT_UNITS.includes(value as LimitUnit);
}

/** A limit the tool can work with, whatever was typed. The site clamps the same way. */
export function readAnswerLimit(amount: unknown, unit: unknown): AnswerLimit {
  const safeUnit: LimitUnit = isLimitUnit(unit) ? unit : DEFAULT_ANSWER_LIMIT.unit;
  const range = LIMIT_RANGE[safeUnit];
  const parsed = Math.round(Number(amount));
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return safeUnit === 'words' ? DEFAULT_ANSWER_LIMIT : { amount: 1500, unit: 'characters' };
  }
  return { amount: Math.max(range.min, Math.min(range.max, parsed)), unit: safeUnit };
}

/**
 * The limit a finished answer was most likely written to: the smallest common one it fits.
 * The starting point for an answer opened from the bank, which keeps no limit.
 */
export function likelyLimitFor(answer: string): AnswerLimit {
  const words = countWords(answer);
  const fit = COMMON_WORD_LIMITS.find((amount) => amount >= words);
  return { amount: fit ?? LIMIT_RANGE.words.max, unit: 'words' };
}

/** "250 words", "1,500 characters". */
export function limitLabel(limit: AnswerLimit): string {
  return `${limit.amount.toLocaleString('en-GB')} ${limit.unit}`;
}

/** Characters as a form counts them: every one, spaces and line breaks included. */
export function countCharacters(text: string): number {
  return text.trim().length;
}

/** How much of the limit an answer uses, in the limit's own unit. */
export function limitUse(text: string, limit: AnswerLimit): number {
  return limit.unit === 'words' ? countWords(text) : countCharacters(text);
}

/** At or above 80% of the limit the space is being used. */
const GOOD_FILL = 0.8;

export type LimitTone = 'empty' | 'ok' | 'warn' | 'over';

/** The line under the answer box: how much of the limit is used, and whether that's a problem. */
export function limitStatus(text: string, limit: AnswerLimit): { used: number; tone: LimitTone; note: string } {
  const used = limitUse(text, limit);
  if (used === 0) return { used, tone: 'empty', note: `0 of ${limitLabel(limit)}` };
  const usedText = used.toLocaleString('en-GB');
  if (used > limit.amount) {
    const over = (used - limit.amount).toLocaleString('en-GB');
    return { used, tone: 'over', note: `${usedText} of ${limitLabel(limit)}: ${over} over, the form will not take it` };
  }
  if (used / limit.amount < GOOD_FILL) {
    const room = (limit.amount - used).toLocaleString('en-GB');
    return { used, tone: 'warn', note: `${usedText} of ${limitLabel(limit)}: room for ${room} more ${limit.unit}` };
  }
  return { used, tone: 'ok', note: `${usedText} of ${limitLabel(limit)}` };
}

/** What the limit box holds as it's typed: digits only, four at most. */
export function parseLimitAmount(typed: string): number {
  return Number(typed.replace(/\D/g, '').slice(0, 4));
}

// ---- Instant warnings -------------------------------------------------------------------

export type FoundCliche = { phrase: string; kind: 'cliche' | 'ai'; fix: string };
type ClicheRule = FoundCliche & { pattern: RegExp };

/**
 * The site's cover letter list (src/lib/cover-letter.ts), less the two letter conventions
 * that mean nothing in an answer box ("To whom it may concern", "thank you for your
 * consideration"), as the site leaves them out of an answer too.
 */
const LETTER_CLICHES: ClicheRule[] = [
  {
    pattern: /\bi am writing to (apply|express|submit|formally)\b/i,
    phrase: 'I am writing to apply',
    kind: 'ai',
    fix: 'Open with the reason you are worth reading, not with the fact that you are applying.',
  },
  {
    pattern: /\b(from|since) a (very )?young age\b/i,
    phrase: 'from a young age',
    kind: 'cliche',
    fix: 'Start from the specific moment that actually got you into this, with a date.',
  },
  {
    pattern: /\b(a )?(passion|passionate) (for|about)\b/i,
    phrase: 'passion for',
    kind: 'cliche',
    fix: 'Delete the word and show the interest instead: what you read, built or traded, and when.',
  },
  { pattern: /\bteam player\b/i, phrase: 'team player', kind: 'cliche', fix: 'Name the team, your role in it and what it delivered.' },
  {
    pattern: /\bhit the ground running\b/i,
    phrase: 'hit the ground running',
    kind: 'cliche',
    fix: 'Say which skill means you can start on day one, and where you built it.',
  },
  {
    pattern: /\bfast[- ]paced (and )?(dynamic|challenging)?\s*environment\b/i,
    phrase: 'fast-paced environment',
    kind: 'cliche',
    fix: 'Every employer calls itself this. Name what the team actually does instead.',
  },
  {
    pattern: /\b(prestigious|esteemed|renowned|world[- ]class|market[- ]leading|industry[- ]leading)\b/i,
    phrase: 'prestigious / world-class',
    kind: 'cliche',
    fix: 'Flattery reads as filler. Replace it with one specific thing the employer does.',
  },
  {
    pattern: /\bi believe (i|that i) (would|will|am)\b/i,
    phrase: 'I believe I would be',
    kind: 'cliche',
    fix: 'Drop the hedge and state the evidence directly.',
  },
  {
    pattern: /\b(perfect|ideal|great|strong) (fit|candidate) for\b/i,
    phrase: 'perfect fit for',
    kind: 'cliche',
    fix: 'Let the evidence make that case; asserting it does not.',
  },
  {
    pattern: /\bwealth of (experience|knowledge)\b/i,
    phrase: 'wealth of experience',
    kind: 'cliche',
    fix: 'Give the two experiences that matter most, with outcomes.',
  },
  { pattern: /\bthinking outside the box\b/i, phrase: 'thinking outside the box', kind: 'cliche', fix: 'Describe the unusual thing you actually did.' },
  {
    pattern: /\bexcellent communication skills\b/i,
    phrase: 'excellent communication skills',
    kind: 'cliche',
    fix: 'Show it: what did you present, to whom, and what happened.',
  },
  {
    pattern: /\bi would relish the opportunity\b/i,
    phrase: 'I would relish the opportunity',
    kind: 'cliche',
    fix: 'Say what you want to work on and why, in your own words.',
  },
  {
    pattern: /\bproven track record\b/i,
    phrase: 'proven track record',
    kind: 'ai',
    fix: 'One of the phrases screeners now read as unedited AI. Give the record instead of the claim.',
  },
  {
    pattern: /\b(detail[- ]oriented|meticulous attention to detail)\b/i,
    phrase: 'detail-oriented',
    kind: 'ai',
    fix: 'Everyone writes this. Name the task where the detail mattered and what it caught.',
  },
  {
    pattern: /\b(results[- ]driven|highly motivated|self[- ]motivated|motivated individual|dynamic individual)\b/i,
    phrase: 'results-driven / highly motivated',
    kind: 'ai',
    fix: 'Adjectives about yourself carry no weight. Replace with one outcome you produced.',
  },
  {
    pattern: /\balign(s|ed)? (perfectly )?with (your|the company'?s?) (values|mission|vision)\b/i,
    phrase: 'aligns with your values',
    kind: 'ai',
    fix: 'Name the value, then the thing you did that actually evidences it.',
  },
  { pattern: /\bleverage my (skills|expertise|experience)\b/i, phrase: 'leverage my skills', kind: 'ai', fix: 'Say which skill, on which part of the job.' },
  {
    pattern: /\bunique (blend|combination) of\b/i,
    phrase: 'unique blend of',
    kind: 'ai',
    fix: 'List the two things and let the reader judge whether the combination is unusual.',
  },
  {
    pattern: /\bi am (excited|thrilled|eager) to (contribute|apply|join|bring)\b/i,
    phrase: 'excited to contribute',
    kind: 'ai',
    fix: 'Enthusiasm is assumed. Spend the sentence on what you would contribute instead.',
  },
  {
    pattern: /\bin today'?s (fast[- ]paced|ever[- ]changing|competitive) (world|market|landscape)\b/i,
    phrase: "in today's fast-paced world",
    kind: 'ai',
    fix: 'Cut the scene setting and start at your own evidence.',
  },
  {
    pattern: /\b(delve|delving) into\b/i,
    phrase: 'delve into',
    kind: 'ai',
    fix: 'A word almost nobody writes by hand any more. Say what you actually did with it.',
  },
  {
    pattern: /\bhoned my (skills|abilities|craft)\b/i,
    phrase: 'honed my skills',
    kind: 'ai',
    fix: 'Say what changed: what could you do afterwards that you could not do before.',
  },
  {
    pattern: /\bi am confident that my\b/i,
    phrase: 'I am confident that my',
    kind: 'ai',
    fix: 'Confidence in a claim is not evidence for it. Lead with the evidence.',
  },
  {
    pattern: /\binvaluable (experience|insight|opportunity)\b/i,
    phrase: 'invaluable experience',
    kind: 'ai',
    fix: 'Say what you learned specifically enough that it could be wrong.',
  },
];

/** The answer-only phrases, from the site's WRITTEN_ANSWER_CLICHES. */
const ANSWER_CLICHES: ClicheRule[] = [
  {
    pattern: /\bi (have|'ve) always (been|had|wanted|dreamed|dreamt)\b/i,
    phrase: 'I have always been',
    kind: 'cliche',
    fix: 'Nobody has always wanted to work in equity research. Name the moment the interest started.',
  },
  {
    pattern: /\bever since i (was|can remember|first)\b/i,
    phrase: 'ever since I was',
    kind: 'cliche',
    fix: 'Start from the specific thing that got you interested, with a date.',
  },
  {
    pattern: /\b(i am|i'm) (very |really |extremely |deeply )?(fascinated|intrigued) by\b/i,
    phrase: 'I am fascinated by',
    kind: 'cliche',
    fix: 'Show the interest instead: what you read, built or followed, and what you made of it.',
  },
  {
    pattern:
      /\b(one of the (world'?s )?(leading|top|largest|biggest|most (prestigious|respected|successful))|a (world|global|market)[- ]lead(ing|er)|a (leading|top|prestigious)( global| international)?) ([a-z&-]+ ){0,3}(firms?|banks?|compan(y|ies)|employers?|institutions?)\b/i,
    phrase: "one of the world's leading firms",
    kind: 'cliche',
    fix: 'They know what they are. Spend the words on one specific thing they do that others do not.',
  },
  {
    pattern: /\b(global (reach|presence|footprint|network)|international (reach|presence|network))\b/i,
    phrase: 'global reach',
    kind: 'cliche',
    fix: 'Every large firm has offices abroad. Name the office, team or deal that matters to you and why.',
  },
  {
    pattern: /\b(cross-?border (work|deals|transactions|matters)|high-?calibre (clients|work)|prestigious (and|firm|company|bank|reputation))\b/i,
    phrase: 'cross-border work, high-calibre clients',
    kind: 'cliche',
    fix: 'True of every firm of this size, so it says nothing about this one. Name a matter, client or team and what drew you to it.',
  },
  {
    pattern: /\b(i (would )?relish|unique blend of|i am (confident|certain|sure) (that )?i (would|will|can) (be|make))\b/i,
    phrase: 'I relish, a unique blend of skills',
    kind: 'cliche',
    fix: 'A claim about yourself with nothing behind it. Give the example and let the reader draw the conclusion.',
  },
  {
    pattern: /\b(collaborative|inclusive|supportive|meritocratic|entrepreneurial) (culture|environment|atmosphere)\b/i,
    phrase: 'collaborative culture',
    kind: 'cliche',
    fix: "Lifted from the careers page, and every firm's says it. Say who you met or what you saw that showed it.",
  },
  {
    pattern: /\b(steep|unparalleled|unrivalled|excellent|exceptional) learning (curve|opportunit(y|ies))\b/i,
    phrase: 'steep learning curve',
    kind: 'cliche',
    fix: 'This is what you would take from them. Say what you would do with it, or what you bring.',
  },
  {
    pattern: /\b(the )?opportunity to (learn from|work alongside|work with) (the )?(best|brightest|leading|top|talented|industry)\b/i,
    phrase: 'learn from the best',
    kind: 'cliche',
    fix: 'Flattery every competitor receives too. Name the team or the work, and why it fits you.',
  },
  {
    pattern: /\bcommitment to (diversity|innovation|excellence|sustainability|its (clients|people))\b/i,
    phrase: 'commitment to excellence',
    kind: 'cliche',
    fix: "A phrase from the firm's own website. Give one thing they did that shows it, and why you care.",
  },
  {
    pattern: /\b(strong|keen|genuine|deep|long-?standing) interest in (finance|the financial markets|banking|law|consulting|business|technology)\b/i,
    phrase: 'a keen interest in finance',
    kind: 'cliche',
    fix: 'Claimed by everybody applying. Replace it with the evidence: the thing you did because of it.',
  },
  {
    pattern: /\b(taught|showed) me the (importance|value) of (teamwork|communication|hard work|resilience|time management)\b/i,
    phrase: 'taught me the importance of teamwork',
    kind: 'cliche',
    fix: 'Say what you now do differently because of it. A lesson anyone could state proves nothing.',
  },
  {
    pattern: /\b(i|we) (stepped|rose) up to the (challenge|plate|occasion)\b/i,
    phrase: 'rose to the challenge',
    kind: 'cliche',
    fix: 'Say what you actually did first, second and third.',
  },
  {
    pattern: /\bthis experience (has )?(taught|showed|shown|gave|given|allowed|enabled|equipped) me\b/i,
    phrase: 'this experience taught me',
    kind: 'ai',
    fix: 'The stock closing line of a generated answer. End on the result, or on what you changed afterwards.',
  },
  {
    pattern:
      /\b(navigat(e|ed|ing) (the )?(complex|complexit)|multifaceted|ever-?evolving|rapidly evolving|dynamic landscape|testament to|underscor(e|es|ed)|foster(ed|ing)? (a |an )?(sense|culture|environment|collaboration)|spearhead(ed)?|pivotal|tapestry|resonates? (deeply |strongly )?with me)\b/i,
    phrase: 'navigate, foster, testament, pivotal',
    kind: 'ai',
    fix: 'Words that mark an answer as generated. Say the plain thing you mean.',
  },
  {
    pattern: /\b(not only\b[^.]{3,80}\bbut also|not just\b[^.]{3,80}\bbut (also )?)/i,
    phrase: 'not only X but also Y',
    kind: 'ai',
    fix: 'A sentence shape generated answers lean on. State the two things plainly.',
  },
  {
    pattern: /\u2014/,
    phrase: 'a long dash mid-sentence',
    kind: 'ai',
    fix: 'Chat tools use this far more than people typing into a form do. Use a comma or a full stop.',
  },
];

/** Every stock phrase in an answer: the letter list, then the answer-only ones. */
export function findAnswerCliches(text: string): FoundCliche[] {
  return [...LETTER_CLICHES, ...ANSWER_CLICHES]
    .filter((rule) => rule.pattern.test(text))
    .map(({ phrase, kind, fix }) => ({ phrase, kind, fix }));
}

/**
 * Employers students apply to in the same season. Used for one thing: spotting another
 * employer's name left in an answer reused from a different application.
 */
const COMMON_EMPLOYERS: { name: string; pattern: RegExp }[] = [
  { name: 'Goldman Sachs', pattern: /\bgoldman( sachs)?\b/i },
  { name: 'J.P. Morgan', pattern: /\bj\.?\s?p\.?\s?morgan\b/i },
  { name: 'Morgan Stanley', pattern: /\bmorgan stanley\b/i },
  { name: 'Bank of America', pattern: /\b(bank of america|bofa)\b/i },
  { name: 'Citi', pattern: /\bciti(group|bank)?\b/i },
  { name: 'Barclays', pattern: /\bbarclays\b/i },
  { name: 'UBS', pattern: /\bUBS\b/ },
  { name: 'Deutsche Bank', pattern: /\bdeutsche bank\b/i },
  { name: 'HSBC', pattern: /\bHSBC\b/ },
  { name: 'Nomura', pattern: /\bnomura\b/i },
  { name: 'BNP Paribas', pattern: /\bbnp paribas\b/i },
  { name: 'Rothschild & Co', pattern: /\brothschild\b/i },
  { name: 'Lazard', pattern: /\blazard\b/i },
  { name: 'Evercore', pattern: /\bevercore\b/i },
  { name: 'Jefferies', pattern: /\bjefferies\b/i },
  { name: 'Houlihan Lokey', pattern: /\bhoulihan\b/i },
  { name: 'Macquarie', pattern: /\bmacquarie\b/i },
  { name: 'BlackRock', pattern: /\bblackrock\b/i },
  { name: 'Fidelity', pattern: /\bfidelity\b/i },
  { name: 'Schroders', pattern: /\bschroders\b/i },
  { name: 'Jane Street', pattern: /\bjane street\b/i },
  { name: 'Optiver', pattern: /\boptiver\b/i },
  { name: 'Citadel', pattern: /\bcitadel\b/i },
  { name: 'McKinsey', pattern: /\bmckinsey\b/i },
  { name: 'BCG', pattern: /\b(BCG|boston consulting)\b/ },
  { name: 'Bain', pattern: /\bbain\b/i },
  { name: 'Oliver Wyman', pattern: /\boliver wyman\b/i },
  { name: 'Accenture', pattern: /\baccenture\b/i },
  { name: 'Deloitte', pattern: /\bdeloitte\b/i },
  { name: 'PwC', pattern: /\b(pwc|pricewaterhousecoopers)\b/i },
  { name: 'EY', pattern: /\b(EY|ernst (&|and) young)\b/ },
  { name: 'KPMG', pattern: /\bKPMG\b/i },
  { name: 'Clifford Chance', pattern: /\bclifford chance\b/i },
  { name: 'Linklaters', pattern: /\blinklaters\b/i },
  { name: 'Freshfields', pattern: /\bfreshfields\b/i },
  { name: 'A&O Shearman', pattern: /\b(a&o shearman|allen (&|and) overy)\b/i },
  { name: 'Slaughter and May', pattern: /\bslaughter (and|&) may\b/i },
  { name: 'Herbert Smith Freehills', pattern: /\bherbert smith\b/i },
  { name: 'Hogan Lovells', pattern: /\bhogan lovells\b/i },
  { name: 'Latham & Watkins', pattern: /\blatham\b/i },
  { name: 'Kirkland & Ellis', pattern: /\bkirkland\b/i },
  { name: 'White & Case', pattern: /\bwhite (&|and) case\b/i },
];

function sameEmployer(a: string, b: string): boolean {
  const left = a.toLowerCase().replace(/[^a-z0-9]+/g, '');
  const right = b.toLowerCase().replace(/[^a-z0-9]+/g, '');
  return left.length > 0 && left === right;
}

/**
 * Other employers named in the answer: a warning to check, never a penalty, since "my
 * internship at Barclays" in an answer for Citi is evidence.
 */
export function otherEmployersNamed(answer: string, company: string): string[] {
  const target = company.trim();
  return COMMON_EMPLOYERS.filter((employer) => employer.pattern.test(answer))
    .filter((employer) => {
      if (target.length < 2) return true;
      if (sameEmployer(employer.name, target)) return false;
      // "JP Morgan" typed against "J.P. Morgan", "Goldman" against the full name.
      return !employer.pattern.test(target);
    })
    .map((employer) => employer.name);
}

// ---- The working state ------------------------------------------------------------------

/** What the editor holds. The site keeps the same shape, so it follows the student between devices. */
export type WorkingState = {
  company: string;
  role: string;
  sector: string;
  level: string;
  question: string;
  /** Empty while the kind is still read from the question's wording. */
  questionType: QuestionType | '';
  limitAmount: number;
  limitUnit: LimitUnit;
  notes: string;
  answer: string;
};

export const EMPTY_STATE: WorkingState = {
  company: '',
  role: '',
  sector: 'general',
  level: 'internship',
  question: '',
  questionType: '',
  limitAmount: DEFAULT_ANSWER_LIMIT.amount,
  limitUnit: DEFAULT_ANSWER_LIMIT.unit,
  notes: '',
  answer: '',
};

/** Whether the editor holds writing that replacing it would lose. */
export function hasWork(state: WorkingState): boolean {
  return state.answer.trim().length > 0 || state.notes.trim().length > 0;
}

export function typeOf(state: WorkingState): QuestionType {
  return state.questionType || inferQuestionType(state.question);
}

export function limitOf(state: WorkingState): AnswerLimit {
  return readAnswerLimit(state.limitAmount, state.limitUnit);
}

/** The line under the limit box. */
export function limitNote(state: WorkingState): string {
  const limit = limitOf(state);
  return state.limitAmount > 0 && limit.amount !== state.limitAmount
    ? `Marked against ${limitLabel(limit)}, the nearest this tool works to.`
    : 'Characters count spaces, the way a form counts them.';
}

/** What both runs send about the question. */
export function targetOf(state: WorkingState) {
  const limit = limitOf(state);
  return {
    company: state.company,
    role: state.role,
    sector: state.sector,
    level: state.level,
    question: state.question,
    questionType: typeOf(state),
    limitAmount: limit.amount,
    limitUnit: limit.unit,
  };
}

/** Whether the question is set up well enough to run either tool on it. */
export function questionReady(state: WorkingState): boolean {
  if (state.question.trim().length < 10) return false;
  if (state.limitAmount <= 0) return false;
  return !needsEmployerNamed(typeOf(state)) || state.company.trim().length >= 2;
}

/** What's still missing before a score, in a line, or null when it can be scored. */
export function scoreBlocker(state: WorkingState): string | null {
  if (state.question.trim().length < 10) return 'Add the question as the form asks it.';
  if (state.limitAmount <= 0) return 'Add the form’s limit.';
  if (needsEmployerNamed(typeOf(state)) && state.company.trim().length < 2) return 'Add the employer: a “why us” answer is marked on them.';
  if (countWords(state.answer) < WRITTEN_ANSWER_MIN_WORDS) return `Write at least ${WRITTEN_ANSWER_MIN_WORDS} words to score it.`;
  return null;
}

/** What's still missing before a draft, in a line, or null when one can be written. */
export function draftBlocker(state: WorkingState, hasCv: boolean): string | null {
  if (state.question.trim().length < 10) return 'Add the question as the form asks it.';
  if (state.limitAmount <= 0) return 'Add the form’s limit.';
  if (needsEmployerNamed(typeOf(state)) && state.company.trim().length < 2) return 'Add the employer: a “why us” answer is about them.';
  if (!hasCv) return 'Pick a CV you have rated, or upload one.';
  return null;
}

/**
 * The same answer to the same question scores the same, so the button rests once it has
 * been scored, rather than spending one of the day's scores on the number already shown.
 */
export function submissionKey(state: WorkingState): string {
  return JSON.stringify([targetOf(state), state.answer.trim()]);
}

/**
 * The editor set up for an answer from the bank. The bank keeps a question and an answer and
 * nothing else, so the employer and role start empty and the limit starts at the smallest
 * common one the answer fits.
 */
export function bankEntryState(base: WorkingState, question: string, answer: string): WorkingState {
  const limit = likelyLimitFor(answer);
  return { ...EMPTY_STATE, sector: base.sector, level: base.level, question, answer, limitAmount: limit.amount, limitUnit: limit.unit };
}

/** A working state from the site, made safe for the editor whatever a stale copy holds. */
export function readWorkingState(value: unknown): WorkingState {
  const raw = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  const text = (key: string, max: number) => (typeof raw[key] === 'string' ? (raw[key] as string).slice(0, max) : '');
  const limit = readAnswerLimit(raw.limitAmount, raw.limitUnit);
  return {
    company: text('company', COMPANY_MAX_CHARS),
    role: text('role', ROLE_MAX_CHARS),
    sector: text('sector', 40) || EMPTY_STATE.sector,
    level: text('level', 40) || EMPTY_STATE.level,
    question: text('question', WRITTEN_QUESTION_MAX_CHARS),
    questionType: isQuestionType(raw.questionType) ? raw.questionType : '',
    limitAmount: limit.amount,
    limitUnit: limit.unit,
    notes: text('notes', WRITTEN_NOTES_MAX_CHARS),
    answer: text('answer', WRITTEN_ANSWER_MAX_CHARS),
  };
}

/** An answer a link asked to open, held back while the editor has writing in it. */
export type Incoming = { state: WorkingState; bankId: string | null; label: string };

/**
 * Where the editor starts: the saved working state, or what a link asked for (an answer from
 * the bank, or a fresh answer for an employer from an opening). A link never replaces
 * writing still in the editor: that comes back as `pending`, to be offered.
 */
export function startingState(input: {
  saved: WorkingState | null;
  bank: { id: string; question: string; answer: string }[];
  link: { bank?: string; company?: string; role?: string };
}): { state: WorkingState; bankId: string | null; pending: Incoming | null } {
  const base = input.saved ?? EMPTY_STATE;
  const company = (input.link.company ?? '').trim().slice(0, COMPANY_MAX_CHARS);
  const role = (input.link.role ?? '').trim().slice(0, ROLE_MAX_CHARS);
  const banked = input.link.bank ? input.bank.find((entry) => entry.id === input.link.bank) : undefined;
  let incoming: Incoming | null = null;
  if (banked) {
    if (banked.question !== base.question || banked.answer !== base.answer) {
      incoming = { state: bankEntryState(base, banked.question, banked.answer), bankId: banked.id, label: 'The answer you opened from your bank' };
    } else {
      return { state: base, bankId: banked.id, pending: null };
    }
  } else if (company && company !== base.company) {
    incoming = {
      state: { ...EMPTY_STATE, sector: base.sector, level: base.level, company, role },
      bankId: null,
      label: `A new answer for ${company}`,
    };
  }
  if (incoming && hasWork(base)) return { state: base, bankId: null, pending: incoming };
  if (incoming) return { state: incoming.state, bankId: incoming.bankId, pending: null };
  return { state: base, bankId: null, pending: null };
}

/** A question picked from the list, as the change it makes to the editor. */
export function pickedQuestionPatch(picked: {
  question: string;
  type: QuestionType;
  limit: AnswerLimit | null;
  employer?: string;
  sector?: string;
}): Partial<WorkingState> {
  return {
    question: picked.question.slice(0, WRITTEN_QUESTION_MAX_CHARS),
    questionType: picked.type,
    ...(picked.limit ? { limitAmount: picked.limit.amount, limitUnit: picked.limit.unit } : {}),
    ...(picked.employer ? { company: picked.employer.slice(0, COMPANY_MAX_CHARS) } : {}),
    ...(picked.sector ? { sector: picked.sector } : {}),
  };
}

/** The fields that have reported questions, in the order they first appear. */
export function reportedSectors(reported: { sector: string }[]): string[] {
  const seen: string[] = [];
  for (const entry of reported) if (!seen.includes(entry.sector)) seen.push(entry.sector);
  return seen;
}

/** The notes box's prompt, for the kind of question. */
export function notesPlaceholder(type: QuestionType): string {
  if (type === 'competency') {
    return 'What happened, in rough notes: the situation, what you did yourself, what came of it. The more of your own detail, the less there is to fill in after.';
  }
  if (type === 'motivation') {
    return 'Your real reasons, in rough notes: a team or deal you followed, someone you met, an event you went to, what you want to do there.';
  }
  if (type === 'commercial') return 'The story or deal, what you know about it, and what you think it means.';
  return 'Rough notes on what you want this answer to say.';
}

// ---- Results ----------------------------------------------------------------------------

export type ScoreTone = 'green' | 'amber' | 'red';

/** An answer's score as a colour, on the site's bands: green from 75, amber from 55. */
export function answerScoreTone(score: number): ScoreTone {
  if (score >= 75) return 'green';
  if (score >= 55) return 'amber';
  return 'red';
}

/** What cost points: the judgement flags, then the counted faults with their reasons. */
export function lostPoints(result: { flags: string[]; deductions: { detail: string }[] }): string[] {
  return [...result.flags, ...result.deductions.map((deduction) => deduction.detail)];
}

/** No run left today: no pass, no saved runs, no full-depth or quick ones. */
export function quotaUsedUp(quota: AiQuota | null | undefined): boolean {
  if (!quota) return false;
  return !quota.pass && quota.credits <= 0 && quota.freeLeft <= 0 && quota.quickLeft <= 0;
}

/** "just now", "5 min ago", "2 days ago", as the site words it. */
export function relativeTime(iso: string, now: number = Date.now()): string {
  const seconds = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000));
  if (!Number.isFinite(seconds) || seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
  const days = Math.floor(hours / 24);
  if (days < 31) return `${days} ${days === 1 ? 'day' : 'days'} ago`;
  const months = Math.floor(days / 30);
  return `${months} ${months === 1 ? 'month' : 'months'} ago`;
}
