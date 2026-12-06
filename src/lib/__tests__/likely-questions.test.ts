import {
  basisLabel,
  categoryLabel,
  citedParts,
  countWords,
  documentDetail,
  documentFileProblem,
  documentLabel,
  documentPhrase,
  DOCUMENT_KIND_OPTIONS,
  extraSources,
  formatListDate,
  hasExpectations,
  INTERVIEW_KIND_OPTIONS,
  interviewerFocus,
  interviewSubject,
  isDocumentFile,
  isListId,
  LQ_DOCUMENT_MAX_CHARS,
  LQ_MAX_DOCUMENTS,
  newSavedList,
  pastedDocument,
  prepareFirst,
  questionGroups,
  questionsAsText,
  quotaUsedUp,
  researchLine,
  roleReady,
  runSteps,
  safeHref,
  savedDetail,
  SUGGESTED_DOCUMENTS,
  withDocument,
  type HeldDocument,
} from '@/lib/likely-questions';
import {
  forgetList,
  jobDescriptionFor,
  keepList,
  loadList,
  predictLikelyQuestions,
  RunLost,
  type LikelyQuestion,
  type LikelyQuestionsResult,
} from '@/lib/likely-questions-api';
import { SiteApiMissing } from '@/lib/site-api';

jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('expo-file-system', () => ({ File: jest.fn() }));
jest.mock('@/lib/site-api', () => {
  class SiteApiMissing extends Error {}
  return {
    SiteApiMissing,
    accessToken: jest.fn(async () => 'token-1'),
    call: jest.fn(async (method: string, path: string) => ({ method, path })),
  };
});

function question(overrides: Partial<LikelyQuestion> = {}): LikelyQuestion {
  return {
    question: 'Why this firm?',
    category: 'motivation',
    likelihood: 'medium',
    basis: 'role',
    document: null,
    why: '',
    approach: '',
    followUps: [],
    sources: [],
    ...overrides,
  };
}

function list(overrides: Partial<LikelyQuestionsResult> = {}): LikelyQuestionsResult {
  return {
    id: '0b7c6f2e-5d1a-4c3b-9e8f-1a2b3c4d5e6f',
    title: 'Summer analyst, Goldman Sachs',
    kind: 'job',
    organisation: 'Goldman Sachs',
    role: 'Summer analyst',
    summary: 'A superday of three interviews [1].',
    format: '',
    lookFor: [],
    news: [],
    questions: [
      question({ question: 'Walk me through your CV.', category: 'opening', likelihood: 'high', basis: 'role' }),
      question({ question: 'Why Goldman Sachs?', likelihood: 'high', basis: 'reported', why: 'Asked often [1].', sources: [1] }),
      question({ question: 'Tell me about a deal.', category: 'commercial', approach: 'Pick one you know.', followUps: ['What were the fees?'] }),
    ],
    sources: [{ url: 'https://example.com/report', title: 'Interview report', domain: 'example.com' }],
    researched: true,
    researchNote: '',
    searches: 2,
    consulted: 9,
    documents: [{ kind: 'cv', name: 'cv.pdf' }],
    tier: 'full',
    createdAt: '2026-12-06T09:00:00Z',
    ...overrides,
  };
}

describe('Likely questions: the setup', () => {
  it('offers the site’s kinds of interview and of document, and the document each kind suggests', () => {
    expect(INTERVIEW_KIND_OPTIONS.map((o) => o.key)).toEqual(['job', 'university', 'investor', 'other']);
    expect(INTERVIEW_KIND_OPTIONS[0].label).toBe('Job or internship');
    expect(DOCUMENT_KIND_OPTIONS.map((o) => o.label)).toEqual([
      'CV',
      'Personal statement',
      'Cover letter',
      'Pitch deck',
      'Job or course description',
      'Other notes',
    ]);
    expect(SUGGESTED_DOCUMENTS).toEqual({ job: 'cv', university: 'personal_statement', investor: 'pitch_deck', other: 'cv' });
  });

  it('needs a role of three characters, and names the subject for the progress line', () => {
    expect(roleReady('  ab ')).toBe(false);
    expect(roleReady('PPE')).toBe(true);
    expect(interviewSubject(' Summer analyst ', ' Goldman Sachs ')).toBe('Summer analyst at Goldman Sachs');
    expect(interviewSubject('PPE', '')).toBe('PPE');
  });

  it('moves the run’s steps on with the clock, and has one step without research', () => {
    expect(runSteps(true, 'PPE at Oxford', 3)).toEqual({
      steps: [
        'Searching the web for PPE at Oxford',
        'Reading interview reports, the format and recent news',
        'Writing your questions from the research and your documents',
      ],
      current: 0,
    });
    expect(runSteps(true, '', 30).steps[0]).toBe('Searching the web for this interview');
    expect(runSteps(true, '', 30).current).toBe(1);
    expect(runSteps(true, '', 90).current).toBe(2);
    expect(runSteps(false, 'x', 90)).toEqual({ steps: ['Writing your questions from the role and your documents'], current: 0 });
  });

  it('knows when today’s lists are used up, never while a pass or a credit is there', () => {
    const quota = { pass: false, freePerDay: 1, freeLeft: 0, credits: 0, quickPerDay: 2, quickLeft: 0 };
    expect(quotaUsedUp(quota)).toBe(true);
    expect(quotaUsedUp({ ...quota, quickLeft: 1 })).toBe(false);
    expect(quotaUsedUp({ ...quota, credits: 1 })).toBe(false);
    expect(quotaUsedUp({ ...quota, pass: true })).toBe(false);
  });
});

describe('Likely questions: documents', () => {
  it('takes PDF, Word, PowerPoint and text files under 5 MB, in the site’s words', () => {
    expect(isDocumentFile('Deck.PPTX')).toBe(true);
    expect(isDocumentFile('cv.pages')).toBe(false);
    expect(documentFileProblem('cv.pdf', 1000, 'Your CV')).toBeNull();
    expect(documentFileProblem('cv.pdf', undefined, 'Your CV')).toBeNull();
    expect(documentFileProblem('cv.pages', 1000, 'Your CV')).toBe(
      'Your CV needs to be a PDF, Word, PowerPoint or text file. Or paste the text instead.',
    );
    expect(documentFileProblem('deck.pptx', 6 * 1024 * 1024, 'Your pitch deck')).toBe(
      'That file is over 5 MB. Export a smaller PDF, or paste the text instead.',
    );
  });

  it('names documents the way the site does', () => {
    expect(documentLabel('pitch_deck')).toBe('Your pitch deck');
    expect(documentPhrase('cv')).toBe('your CV');
    expect(documentPhrase('job_description')).toBe('the job description');
    expect(documentPhrase('other')).toBe('your notes');
    expect(documentPhrase('personal_statement')).toBe('your personal statement');
    expect(documentDetail({ kind: 'cv', words: 1234 })).toBe('CV, 1,234 words');
    expect(documentDetail({ kind: 'other', words: 1 })).toBe('Other notes, 1 word');
    expect(countWords('  one two\nthree ')).toBe(3);
  });

  it('turns pasted text into a document once it is long enough, capped at the site’s length', () => {
    expect(pastedDocument('cv', 'too short')).toEqual({ ok: false, error: 'That is too short to ask about. Paste the whole document.' });
    const text = 'word '.repeat(5000);
    const pasted = pastedDocument('cover_letter', text);
    expect(pasted.ok).toBe(true);
    if (!pasted.ok) return;
    expect(pasted.document.name).toBe('Pasted cover letter');
    expect(pasted.document.text.length).toBe(LQ_DOCUMENT_MAX_CHARS);
    expect(pasted.document.words).toBe(5000);
  });

  it('holds at most five documents', () => {
    const doc = { kind: 'cv' as const, name: 'cv.pdf', text: 'x', words: 1 };
    let documents: HeldDocument[] = [];
    for (let i = 0; i < LQ_MAX_DOCUMENTS + 2; i += 1) documents = withDocument(documents, doc, `d${i}`);
    expect(documents.map((d) => d.id)).toEqual(['d0', 'd1', 'd2', 'd3', 'd4']);
  });
});

describe('Likely questions: the list', () => {
  it('splits text on its source markers, dropping ones with no source', () => {
    expect(citedParts('Asked often [1] and late [3].', 2)).toEqual([{ text: 'Asked often' }, { source: 1 }, { text: ' and late' }, { text: '.' }]);
    expect(citedParts('No markers.', 0)).toEqual([{ text: 'No markers.' }]);
    expect(extraSources({ why: 'Asked [1].', sources: [1, 2, 7] }, 2)).toEqual([2]);
  });

  it('only links web addresses', () => {
    expect(safeHref('https://example.com')).toBe('https://example.com');
    expect(safeHref('javascript:alert(1)')).toBeNull();
    expect(safeHref('simplytk://x')).toBeNull();
  });

  it('labels categories and where a question comes from by the kind of interview', () => {
    expect(categoryLabel('knowledge', 'university')).toBe('Subject knowledge');
    expect(categoryLabel('commercial', 'investor')).toBe('Market, numbers and competition');
    expect(categoryLabel('motivation', 'investor')).toBe('Why this, why you, why now');
    expect(categoryLabel('behavioural', 'job')).toBe('Behavioural and competency');
    expect(basisLabel({ basis: 'documents', document: 'cv' })).toBe('From your CV');
    expect(basisLabel({ basis: 'documents', document: null })).toBe('From what you sent');
    expect(basisLabel({ basis: 'reported', document: null })).toBe('Reported by candidates');
  });

  it('puts the very likely questions first, reported ones ahead', () => {
    const questions = [
      question({ question: 'a', likelihood: 'high', basis: 'role' }),
      question({ question: 'b', likelihood: 'low', basis: 'reported' }),
      question({ question: 'c', likelihood: 'high', basis: 'reported' }),
      question({ question: 'd', likelihood: 'high', basis: 'documents' }),
    ];
    expect(prepareFirst(questions).map((q) => q.question)).toEqual(['c', 'd', 'a']);
    expect(prepareFirst(questions, 1).map((q) => q.question)).toEqual(['c']);
  });

  it('groups the questions in interview order and numbers them straight through', () => {
    const groups = questionGroups(list());
    expect(groups.map((g) => [g.label, g.start, g.items.length])).toEqual([
      ['Opening questions', 1, 1],
      ['Motivation', 2, 1],
      ['Commercial awareness and news', 3, 1],
    ]);
  });

  it('says how the list was made', () => {
    expect(researchLine(list())).toBe('Checked against 9 web pages in 2 searches, then written from that research and your documents.');
    expect(researchLine(list({ searches: 1, documents: [] }))).toBe('Checked against 9 web pages in 1 search, then written from that research.');
    expect(researchLine(list({ researched: false, researchNote: 'Web search is switched off just now.' }))).toBe(
      'Web search is switched off just now.',
    );
    expect(researchLine(list({ researched: false, researchNote: '' }))).toBe(
      'Written from the role and your documents, without a web search.',
    );
    expect(hasExpectations(list())).toBe(false);
    expect(hasExpectations(list({ news: ['A merger [1].'] }))).toBe(true);
  });

  it('copies as the site does: grouped, numbered, with the sources at the end', () => {
    expect(questionsAsText(list())).toBe(
      [
        'Summer analyst, Goldman Sachs',
        '',
        'A superday of three interviews [1].',
        '',
        'OPENING QUESTIONS',
        '1. Walk me through your CV. (Very likely)',
        '',
        'MOTIVATION',
        '2. Why Goldman Sachs? (Very likely)',
        '   Why: Asked often [1].',
        '',
        'COMMERCIAL AWARENESS AND NEWS',
        '3. Tell me about a deal. (Likely)',
        '   How to answer: Pick one you know.',
        '   Then: What were the fees?',
        '',
        'SOURCES',
        '[1] Interview report: https://example.com/report',
      ].join('\n'),
    );
  });

  it('hands the AI Interviewer a focus that starts with the questions to prepare first and fits its box', () => {
    const focus = interviewerFocus(list());
    expect(focus).toBe(
      'Interview me for Summer analyst at Goldman Sachs. Ask the questions most likely to come up, starting with these: Why Goldman Sachs? Walk me through your CV. Tell me about a deal.',
    );
    expect(interviewerFocus(list(), 120).length).toBeLessThanOrEqual(120);
  });
});

describe('Likely questions: saved lists', () => {
  it('describes a saved list', () => {
    expect(formatListDate('2026-12-06T09:00:00Z')).toBe('6 Dec 2026');
    expect(formatListDate('not a date')).toBe('');
    expect(savedDetail({ questions: 30, createdAt: '2026-12-06T09:00:00Z' })).toBe('30 questions, 6 Dec 2026');
    expect(savedDetail({ questions: 1, createdAt: 'x' })).toBe('1 question');
  });

  it('finds the list a run saved after its connection dropped', () => {
    const old = { id: 'a', title: 'Old', questions: 30, createdAt: '2026-12-01T09:00:00Z' };
    const fresh = { id: 'b', title: 'New', questions: 30, createdAt: '2026-12-06T09:01:30Z' };
    const started = Date.parse('2026-12-06T09:00:00Z');
    expect(newSavedList(['a'], [fresh, old], started)).toBe(fresh);
    expect(newSavedList(['a', 'b'], [fresh, old], started)).toBeNull();
    expect(newSavedList([], [], started)).toBeNull();
    // One made on the website an hour before the run is not this run's.
    expect(newSavedList([], [old], Date.parse('2026-12-01T10:00:00Z'))).toBeNull();
    // A phone clock a little ahead of the site's still matches.
    expect(newSavedList(['a'], [fresh, old], started + 3 * 60_000)).toBe(fresh);
  });

  it('knows a saved list’s id', () => {
    expect(isListId('0b7c6f2e-5d1a-4c3b-9e8f-1a2b3c4d5e6f')).toBe(true);
    expect(isListId('unsaved-1')).toBe(false);
  });

  it('keeps lists made this visit, opens saved ones from the site, and refuses an unsaved one it lost', async () => {
    const saved = list();
    expect(keepList(saved, 'The job description.')).toBe(saved.id);
    expect(await loadList(saved.id!)).toBe(saved);
    expect(jobDescriptionFor(saved.id!)).toBe('The job description.');
    forgetList(saved.id!);
    expect(jobDescriptionFor(saved.id!)).toBe('');
    expect(await loadList(saved.id!)).toEqual({ method: 'GET', path: `/api/app/likely-questions?id=${saved.id}` });

    const unsaved = list({ id: null });
    const key = keepList(unsaved, '');
    expect(key).toMatch(/^unsaved-\d+$/);
    expect(await loadList(key)).toBe(unsaved);
    await expect(loadList('unsaved-999')).rejects.toThrow('That list wasn’t saved');
  });
});

describe('Likely questions: a run', () => {
  type Fake = {
    open: jest.Mock;
    setRequestHeader: jest.Mock;
    send: jest.Mock;
    timeout: number;
    status: number;
    responseText: string;
    contentType: string;
    getResponseHeader: (name: string) => string | null;
    onload: (() => void) | null;
    onerror: (() => void) | null;
    ontimeout: (() => void) | null;
  };
  let request: Fake;
  const original = global.XMLHttpRequest;

  beforeEach(() => {
    request = {
      open: jest.fn(),
      setRequestHeader: jest.fn(),
      send: jest.fn(),
      timeout: 0,
      status: 0,
      responseText: '',
      contentType: 'application/json; charset=utf-8',
      getResponseHeader(name: string) {
        return name.toLowerCase() === 'content-type' ? this.contentType : null;
      },
      onload: null,
      onerror: null,
      ontimeout: null,
    };
    (global as unknown as { XMLHttpRequest: unknown }).XMLHttpRequest = jest.fn(() => request);
  });

  afterAll(() => {
    global.XMLHttpRequest = original;
  });

  const input = { kind: 'job' as const, organisation: 'Goldman Sachs', role: 'Summer analyst', notes: '', documents: [] };

  async function answer(status: number, body: string, contentType = 'application/json') {
    const pending = predictLikelyQuestions(input);
    await Promise.resolve();
    await Promise.resolve();
    request.status = status;
    request.responseText = body;
    request.contentType = contentType;
    request.onload?.();
    return pending;
  }

  it('posts the run with the bearer token and a timeout longer than the site’s own', async () => {
    const result = await answer(200, JSON.stringify(list()));
    expect(result.title).toBe('Summer analyst, Goldman Sachs');
    expect(request.open).toHaveBeenCalledWith('POST', 'https://simplytk.com/api/app/likely-questions');
    expect(request.timeout).toBeGreaterThan(150_000);
    expect(request.setRequestHeader).toHaveBeenCalledWith('Authorization', 'Bearer token-1');
    expect(JSON.parse(request.send.mock.calls[0][0])).toEqual({ action: 'predict', ...input });
  });

  it('shows the site’s message when it refuses, and falls back to the web page before the route is live', async () => {
    await expect(answer(400, JSON.stringify({ error: 'Say what the interview is for.' }))).rejects.toThrow(
      'Say what the interview is for.',
    );
    await expect(answer(500, JSON.stringify({ error: 'Something went wrong on our side.' }))).rejects.toThrow(
      'Something went wrong on our side.',
    );
    await expect(answer(429, 'slow down', 'text/plain')).rejects.toThrow('Request failed (429)');
    await expect(answer(404, '<html></html>', 'text/html')).rejects.toBeInstanceOf(SiteApiMissing);
  });

  it('reports a dropped connection, a timeout or a gateway’s error page as RunLost, so the screen can look for the saved list', async () => {
    await expect(answer(524, '<html>timeout</html>', 'text/html')).rejects.toBeInstanceOf(RunLost);

    const dropped = predictLikelyQuestions(input);
    await Promise.resolve();
    await Promise.resolve();
    request.onerror?.();
    await expect(dropped).rejects.toBeInstanceOf(RunLost);

    const slow = predictLikelyQuestions(input);
    await Promise.resolve();
    await Promise.resolve();
    request.ontimeout?.();
    await expect(slow).rejects.toBeInstanceOf(RunLost);
  });
});
