import {
  ANY,
  averageLine,
  bandName,
  bandTone,
  bestTotal,
  canMark,
  canSend,
  caseLinkTarget,
  clockLine,
  drawPrompt,
  drillForStage,
  exhibitSummary,
  FIRMS,
  filterPrompts,
  formatCell,
  HUB_STAGES,
  labelFor,
  optionsWithPrompts,
  PIECE_DRILLS,
  PREP_STEPS,
  promptCount,
  shortStyle,
  splitCaseTitle,
  stageAverages,
  STRUCTURE_PLACEHOLDER,
  TIMELINES,
  weakestStage,
} from '@/lib/case';
import type { CaseAttempt, StructurePrompt } from '@/lib/case-api';

const STAGES = ['clarify', 'structure', 'exhibit', 'maths', 'brainstorm', 'recommend'];
const BANDS = ['No attempt', 'Off track', 'Some of it', 'Partial', 'Nearly there', 'Interview-ready'];

function attempt(caseId: string, bands: CaseAttempt['bands'], total = 0): CaseAttempt {
  return { id: `${caseId}-${total}`, caseId, bands, total, fixFirst: null, createdAt: '2026-12-01T00:00:00Z' };
}

function prompt(id: string, type: string, region: string): StructurePrompt {
  return { id, type, region, prompt: `Case ${id}`, clarifications: [] };
}

describe('case links', () => {
  it('opens the case screens and the course in the app, keeping the course track', () => {
    expect(caseLinkTarget('/case-interview')).toEqual({ kind: 'app', href: '/case-interview' });
    expect(caseLinkTarget('/case-structure')).toEqual({ kind: 'app', href: '/case-structure' });
    expect(caseLinkTarget('/interview-course?track=consulting')).toEqual({ kind: 'app', href: '/course?track=consulting' });
    expect(caseLinkTarget('/interview-course')).toEqual({ kind: 'app', href: '/course' });
  });

  it("keeps a consulting list of openings on the site, whose tracker filters by sector", () => {
    expect(caseLinkTarget('/internship-tracker?sector=consulting&region=hk')).toEqual({
      kind: 'web',
      path: '/internship-tracker?sector=consulting&region=hk',
    });
    expect(caseLinkTarget('/internship-tracker')).toEqual({ kind: 'site', path: '/internship-tracker' });
  });

  it('leaves the drills and the rest to openSitePath', () => {
    for (const path of ['/case-maths', '/case-exhibits', '/pymetrics-style-games', '/oa-prep', '/community']) {
      expect(caseLinkTarget(path)).toEqual({ kind: 'site', path });
    }
  });

  it("links every stage, firm, timeline and step of the hub, with no em dashes", () => {
    expect(HUB_STAGES.map((s) => s.key)).toEqual(STAGES);
    const links = [
      ...HUB_STAGES.map((s) => s.tool),
      ...FIRMS.flatMap((f) => f.train),
      ...TIMELINES.map((t) => t.tracker),
      ...PREP_STEPS.map((p) => p.link),
      ...PIECE_DRILLS,
    ];
    for (const link of links) expect(link.path).toMatch(/^\/[a-z0-9-]+(\?[a-z]+=[a-z]+(&[a-z]+=[a-z]+)*)?$/);
    const text = JSON.stringify({ HUB_STAGES, FIRMS, TIMELINES, PREP_STEPS, STRUCTURE_PLACEHOLDER });
    expect(text).not.toMatch(/\u2014/);
  });
});

describe('case labels', () => {
  it('uses the site label, else the key in words', () => {
    expect(labelFor([{ key: 'ma', label: 'M&A' }], 'ma')).toBe('M&A');
    expect(labelFor([], 'pe_due_diligence')).toBe('Pe due diligence');
  });

  it('splits a case title into a name and a question', () => {
    expect(splitCaseTitle('Northern Bakehouse: profits falling as the chain grows')).toEqual({
      name: 'Northern Bakehouse',
      question: 'Profits falling as the chain grows',
    });
    expect(splitCaseTitle('No question here')).toEqual({ name: 'No question here', question: '' });
  });

  it('shortens the style and names and colours a band as the site does', () => {
    expect(shortStyle('Candidate-led (BCG and Bain style)')).toBe('Candidate-led');
    expect(shortStyle('Interviewer-led')).toBe('Interviewer-led');
    expect(bandTone(4)).toBe('green');
    expect(bandTone(3.5)).toBe('amber');
    expect(bandTone(2.9)).toBe('red');
    expect(bandName(BANDS, 4)).toBe('Nearly there');
    expect(bandName(BANDS, 9)).toBe('Interview-ready');
    expect(bandName(BANDS, -1)).toBe('No attempt');
    expect(averageLine(BANDS, 21, 6)).toBe('Nearly there on average across the six stages.');
    expect(averageLine(BANDS, 6, 6)).toBe('Off track on average across the six stages.');
  });
});

describe('the case interview', () => {
  it('wants a sentence before it marks a stage', () => {
    expect(canSend('Too short')).toBe(false);
    expect(canSend('   The objective is margin.   ')).toBe(true);
  });

  it('shows the clock, then the nudge once it runs out', () => {
    expect(clockLine(150)).toBe('2:30');
    expect(clockLine(0)).toBe('Over time: finish the thought');
  });

  it("averages each stage's bands, finds the weakest and the best total", () => {
    const attempts = [
      attempt('a', { clarify: 4, structure: 2, maths: 3 }, 20),
      attempt('a', { clarify: 5, structure: 3, maths: 4 }, 24),
      attempt('b', { clarify: 3, structure: 3, maths: 0 }, 15),
    ];
    const averages = stageAverages(attempts, STAGES);
    expect(averages.clarify).toBe(4);
    expect(averages.structure).toBe(2.7);
    expect(averages.maths).toBe(3.5);
    expect(averages.exhibit).toBeNull();
    expect(weakestStage(attempts, STAGES)).toBe('structure');
    expect(weakestStage([], STAGES)).toBeNull();
    expect(bestTotal(attempts, 'a')).toBe(24);
    expect(bestTotal(attempts, 'c')).toBe(0);
  });

  it('offers the drill for a weak structure, maths or exhibit stage only', () => {
    expect(drillForStage('structure')).toEqual({ label: 'Drill structures on their own', path: '/case-structure' });
    expect(drillForStage('maths')?.path).toBe('/case-maths');
    expect(drillForStage('exhibit')?.path).toBe('/case-exhibits');
    expect(drillForStage('clarify')).toBeNull();
    expect(drillForStage(null)).toBeNull();
  });

  it('prints and reads out an exhibit row by row', () => {
    expect(formatCell(1350)).toBe('1,350');
    expect(formatCell(-150)).toBe('-150');
    expect(formatCell('Revenue')).toBe('Revenue');
    expect(
      exhibitSummary({
        title: 'Average store economics (£000)',
        columns: ['', 'Mature', 'New'],
        rows: [
          ['Revenue per store', 1350, 850],
          ['Operating profit', 168, -150],
        ],
        note: 'Mature stores have traded for two years.',
      }),
    ).toBe(
      'Average store economics (£000). Revenue per store, Mature: 1,350, New: 850. Operating profit, Mature: 168, New: -150. Mature stores have traded for two years.',
    );
  });
});

describe('the structuring drill', () => {
  const prompts = [prompt('a', 'pricing', 'uk'), prompt('b', 'pricing', 'hk'), prompt('c', 'growth', 'uk')];

  it('wants the buckets and a line on each before it marks', () => {
    expect(canMark('1. Costs 2. Revenue')).toBe(false);
    expect(canMark('1. Costs: rent and labour\n2. Revenue: footfall and ticket')).toBe(true);
  });

  it('filters by type and market, "any" taking all', () => {
    expect(filterPrompts(prompts, ANY, ANY)).toHaveLength(3);
    expect(filterPrompts(prompts, 'pricing', ANY).map((p) => p.id)).toEqual(['a', 'b']);
    expect(filterPrompts(prompts, ANY, 'uk').map((p) => p.id)).toEqual(['a', 'c']);
    expect(filterPrompts(prompts, 'growth', 'hk')).toEqual([]);
  });

  it('only offers types and markets that have prompts', () => {
    const regions = [
      { key: 'uk', label: 'UK' },
      { key: 'hk', label: 'Hong Kong' },
      { key: 'global', label: 'Global' },
    ];
    expect(optionsWithPrompts(regions, prompts, 'region').map((r) => r.key)).toEqual(['uk', 'hk']);
  });

  it('draws a prompt not done yet, then any once all are done', () => {
    expect(drawPrompt(prompts, new Set(['a', 'b']), () => 0.99)?.id).toBe('c');
    expect(drawPrompt(prompts, new Set(['a']), () => 0)?.id).toBe('b');
    expect(drawPrompt(prompts, new Set(['a', 'b', 'c']), () => 0.5)?.id).toBe('b');
    expect(drawPrompt(prompts, new Set(), () => 1)?.id).toBe('c');
    expect(drawPrompt([], new Set(), () => 0)).toBeNull();
  });

  it('counts prompts', () => {
    expect(promptCount(1)).toBe('1 prompt');
    expect(promptCount(22)).toBe('22 prompts');
  });
});
