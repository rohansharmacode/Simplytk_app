import {
  answerScoreTone,
  bankEntryState,
  draftBlocker,
  EMPTY_STATE,
  findAnswerCliches,
  hasWork,
  inferQuestionType,
  likelyLimitFor,
  limitLabel,
  limitNote,
  limitStatus,
  lostPoints,
  needsEmployerNamed,
  notesPlaceholder,
  otherEmployersNamed,
  parseLimitAmount,
  pickedQuestionPatch,
  questionReady,
  quotaUsedUp,
  readAnswerLimit,
  readWorkingState,
  relativeTime,
  reportedSectors,
  scoreBlocker,
  startingState,
  submissionKey,
  targetOf,
  typeOf,
  type WorkingState,
} from '@/lib/written-answers';

const words = (n: number) => Array.from({ length: n }, (_, i) => `word${i}`).join(' ');

const ready: WorkingState = {
  ...EMPTY_STATE,
  company: 'Barclays',
  question: 'Why do you want to work at Barclays?',
  answer: words(30),
};

describe('the kind of question', () => {
  it('reads it from the wording, examples first', () => {
    expect(inferQuestionType('Why do you want to work at this firm?')).toBe('motivation');
    expect(inferQuestionType('Tell us about a time you worked in a team to achieve a goal.')).toBe('competency');
    expect(inferQuestionType('Why did you choose this example? Describe a time you led a project.')).toBe('competency');
    expect(inferQuestionType('Tell us about a recent deal that interested you.')).toBe('commercial');
    expect(inferQuestionType('What achievement are you most proud of?')).toBe('about_you');
    expect(inferQuestionType('Is there anything else we should know?')).toBe('other');
    expect(inferQuestionType('   ')).toBe('motivation');
  });

  it('uses the picked kind over the guess, and asks for the employer only on a why-us answer', () => {
    expect(typeOf({ ...EMPTY_STATE, question: 'Tell us about a time you led', questionType: 'other' })).toBe('other');
    expect(typeOf({ ...EMPTY_STATE, question: 'Tell us about a time you led a team' })).toBe('competency');
    expect(needsEmployerNamed('motivation')).toBe(true);
    expect(needsEmployerNamed('competency')).toBe(false);
  });
});

describe('the form’s limit', () => {
  it('clamps to what the site accepts and falls back to a default', () => {
    expect(readAnswerLimit(250, 'words')).toEqual({ amount: 250, unit: 'words' });
    expect(readAnswerLimit(5, 'words')).toEqual({ amount: 30, unit: 'words' });
    expect(readAnswerLimit(9999, 'characters')).toEqual({ amount: 5000, unit: 'characters' });
    expect(readAnswerLimit(0, 'characters')).toEqual({ amount: 1500, unit: 'characters' });
    expect(readAnswerLimit('x', 'lines')).toEqual({ amount: 250, unit: 'words' });
    expect(limitLabel({ amount: 1500, unit: 'characters' })).toBe('1,500 characters');
  });

  it('keeps digits only, four at most', () => {
    expect(parseLimitAmount('2a5b0')).toBe(250);
    expect(parseLimitAmount('123456')).toBe(1234);
    expect(parseLimitAmount('')).toBe(0);
  });

  it('says when it marks against the nearest limit it works to', () => {
    expect(limitNote({ ...EMPTY_STATE, limitAmount: 10 })).toBe('Marked against 30 words, the nearest this tool works to.');
    expect(limitNote(EMPTY_STATE)).toBe('Characters count spaces, the way a form counts them.');
  });

  it('guesses the limit a banked answer was written to', () => {
    expect(likelyLimitFor(words(180))).toEqual({ amount: 200, unit: 'words' });
    expect(likelyLimitFor(words(2000))).toEqual({ amount: 800, unit: 'words' });
  });

  it('counts against the limit in its own unit', () => {
    const limit = { amount: 100, unit: 'words' as const };
    expect(limitStatus('', limit)).toEqual({ used: 0, tone: 'empty', note: '0 of 100 words' });
    expect(limitStatus(words(50), limit).tone).toBe('warn');
    expect(limitStatus(words(50), limit).note).toBe('50 of 100 words: room for 50 more words');
    expect(limitStatus(words(90), limit)).toEqual({ used: 90, tone: 'ok', note: '90 of 100 words' });
    expect(limitStatus(words(104), limit).note).toBe('104 of 100 words: 4 over, the form will not take it');
    expect(limitStatus('  abc  ', { amount: 150, unit: 'characters' }).used).toBe(3);
  });
});

describe('instant warnings', () => {
  it('finds stock phrases from both lists, but not letter conventions', () => {
    const found = findAnswerCliches('I have a passion for finance. This experience taught me a lot. Thank you for your consideration.');
    expect(found.map((c) => c.phrase)).toEqual(['passion for', 'this experience taught me']);
    expect(findAnswerCliches('I led the team\u2014and we won.').map((c) => c.kind)).toEqual(['ai']);
    expect(findAnswerCliches('I rebuilt the society’s budget.')).toEqual([]);
  });

  it('flags another employer left in, but not the one applied to', () => {
    expect(otherEmployersNamed('My internship at Barclays and a talk by Goldman.', 'Goldman Sachs')).toEqual(['Barclays']);
    expect(otherEmployersNamed('I met J.P. Morgan analysts.', 'JP Morgan')).toEqual([]);
    expect(otherEmployersNamed('I worked at EY.', '')).toEqual(['EY']);
    expect(otherEmployersNamed('the US market', 'Citi')).toEqual([]);
  });
});

describe('the working state', () => {
  it('knows when the editor holds writing', () => {
    expect(hasWork(EMPTY_STATE)).toBe(false);
    expect(hasWork({ ...EMPTY_STATE, notes: ' notes ' })).toBe(true);
  });

  it('is ready once the question, limit and, for a why-us answer, the employer are there', () => {
    expect(questionReady(ready)).toBe(true);
    expect(questionReady({ ...ready, company: '' })).toBe(false);
    expect(questionReady({ ...ready, limitAmount: 0 })).toBe(false);
    expect(questionReady({ ...ready, question: 'Why?' })).toBe(false);
    expect(questionReady({ ...ready, company: '', questionType: 'other' })).toBe(true);
  });

  it('says what is missing before a score or a draft', () => {
    expect(scoreBlocker(ready)).toBeNull();
    expect(scoreBlocker({ ...ready, answer: words(10) })).toBe('Write at least 25 words to score it.');
    expect(scoreBlocker({ ...ready, company: '' })).toMatch(/employer/);
    expect(scoreBlocker(EMPTY_STATE)).toBe('Add the question as the form asks it.');
    expect(draftBlocker(ready, false)).toBe('Pick a CV you have rated, or upload one.');
    expect(draftBlocker({ ...ready, answer: '' }, true)).toBeNull();
  });

  it('sends the clamped limit and the guessed kind', () => {
    expect(targetOf({ ...ready, limitAmount: 3 })).toMatchObject({ questionType: 'motivation', limitAmount: 30, limitUnit: 'words' });
  });

  it('keys a submission on the question and the trimmed answer, not on notes', () => {
    expect(submissionKey(ready)).toBe(submissionKey({ ...ready, answer: `  ${ready.answer}\n`, notes: 'x' }));
    expect(submissionKey(ready)).not.toBe(submissionKey({ ...ready, company: 'Citi' }));
  });

  it('opens a banked answer with no employer and a likely limit', () => {
    const next = bankEntryState({ ...ready, sector: 'law', level: 'graduate' }, 'Why law?', words(120));
    expect(next).toMatchObject({ company: '', role: '', sector: 'law', level: 'graduate', limitAmount: 150, limitUnit: 'words', notes: '' });
  });

  it('makes a stored state safe whatever it holds', () => {
    expect(readWorkingState(null)).toEqual(EMPTY_STATE);
    const read = readWorkingState({ company: 'x'.repeat(100), questionType: 'nope', limitAmount: 99999, limitUnit: 'characters', answer: 7 });
    expect(read.company).toHaveLength(80);
    expect(read.questionType).toBe('');
    expect(read.limitAmount).toBe(5000);
    expect(read.answer).toBe('');
  });

  it('turns a picked question into the editor change', () => {
    expect(pickedQuestionPatch({ question: 'Why us?', type: 'motivation', limit: null })).toEqual({ question: 'Why us?', questionType: 'motivation' });
    expect(
      pickedQuestionPatch({ question: 'Why HL?', type: 'motivation', limit: { amount: 250, unit: 'words' }, employer: 'Houlihan Lokey', sector: 'investment_banking' }),
    ).toEqual({ question: 'Why HL?', questionType: 'motivation', limitAmount: 250, limitUnit: 'words', company: 'Houlihan Lokey', sector: 'investment_banking' });
    expect(reportedSectors([{ sector: 'law' }, { sector: 'tech' }, { sector: 'law' }])).toEqual(['law', 'tech']);
  });

  it('gives a prompt for the notes that fits the kind of question', () => {
    expect(notesPlaceholder('competency')).toMatch(/what you did yourself/);
    expect(notesPlaceholder('other')).toBe('Rough notes on what you want this answer to say.');
  });
});

describe('where the editor starts', () => {
  const bank = [{ id: 'b1', question: 'Why law?', answer: words(40) }];

  it('restores the saved state when no link asks for anything', () => {
    expect(startingState({ saved: ready, bank, link: {} })).toEqual({ state: ready, bankId: null, pending: null });
    expect(startingState({ saved: null, bank, link: {} }).state).toEqual(EMPTY_STATE);
  });

  it('opens a banked answer straight away when the editor is empty', () => {
    const start = startingState({ saved: { ...EMPTY_STATE, sector: 'law' }, bank, link: { bank: 'b1' } });
    expect(start.bankId).toBe('b1');
    expect(start.pending).toBeNull();
    expect(start.state).toMatchObject({ question: 'Why law?', sector: 'law' });
  });

  it('holds a link back while the editor has writing, to be offered', () => {
    const start = startingState({ saved: ready, bank, link: { company: 'Citi', role: 'Spring week' } });
    expect(start.state).toEqual(ready);
    expect(start.pending?.label).toBe('A new answer for Citi');
    expect(start.pending?.state).toMatchObject({ company: 'Citi', role: 'Spring week', answer: '' });
  });

  it('links the bank entry already in the editor without replacing anything', () => {
    const saved = { ...ready, question: 'Why law?', answer: bank[0].answer };
    expect(startingState({ saved, bank, link: { bank: 'b1' } })).toEqual({ state: saved, bankId: 'b1', pending: null });
  });

  it('ignores a link for the employer already open, or a bank entry that has gone', () => {
    expect(startingState({ saved: ready, bank, link: { company: 'Barclays' } }).pending).toBeNull();
    expect(startingState({ saved: ready, bank, link: { bank: 'gone' } }).pending).toBeNull();
  });
});

describe('results', () => {
  it('colours a score on the site’s bands', () => {
    expect(answerScoreTone(75)).toBe('green');
    expect(answerScoreTone(55)).toBe('amber');
    expect(answerScoreTone(54)).toBe('red');
  });

  it('lists what cost points, flags first', () => {
    expect(lostPoints({ flags: ['Generic'], deductions: [{ detail: 'Over the limit' }] })).toEqual(['Generic', 'Over the limit']);
  });

  it('knows when today is used up, without naming a plan', () => {
    const quota = { pass: false, freePerDay: 4, freeLeft: 0, credits: 0, quickPerDay: 2, quickLeft: 0 };
    expect(quotaUsedUp(quota)).toBe(true);
    expect(quotaUsedUp({ ...quota, quickLeft: 1 })).toBe(false);
    expect(quotaUsedUp({ ...quota, pass: true })).toBe(false);
    expect(quotaUsedUp(undefined)).toBe(false);
  });

  it('says how long ago, as the site does', () => {
    const now = Date.parse('2026-12-06T12:00:00Z');
    expect(relativeTime('2026-12-06T11:59:30Z', now)).toBe('just now');
    expect(relativeTime('2026-12-06T11:15:00Z', now)).toBe('45 min ago');
    expect(relativeTime('2026-12-06T11:00:00Z', now)).toBe('1 hour ago');
    expect(relativeTime('2026-12-03T12:00:00Z', now)).toBe('3 days ago');
    expect(relativeTime('2026-09-01T12:00:00Z', now)).toBe('3 months ago');
    expect(relativeTime('nonsense', now)).toBe('just now');
  });
});
