import { bandsByQuestion } from '@/lib/course';
import {
  EFDS_BEFORE,
  EFDS_FACTS,
  EFDS_FAQS,
  EFDS_PRACTICE_QUESTION_COUNT,
  EFDS_STEPS,
  EFDS_TRACK,
  ENGINEERING_BEFORE,
  ENGINEERING_DEPARTMENTS,
  ENGINEERING_FAQS,
  ENGINEERING_PRACTICE_QUESTION_COUNT,
  ENGINEERING_STEPS,
  ENGINEERING_TRACK,
  findUniModule,
  courseCopyFor,
  formatIsoDate,
  LAST_CHECKED,
  moduleKicker,
  startModules,
  trackProgress,
  trackQuestionIds,
  type UniTrack,
} from '@/lib/uni-interviews';
import * as content from '@/lib/uni-interviews';

const TRACKS: { id: string; track: UniTrack; count: number }[] = [
  { id: 'efds', track: EFDS_TRACK, count: EFDS_PRACTICE_QUESTION_COUNT },
  { id: 'engineering', track: ENGINEERING_TRACK, count: ENGINEERING_PRACTICE_QUESTION_COUNT },
];

describe('uni-interviews tracks', () => {
  it.each(TRACKS)('$id has unique, prefixed module and question ids', ({ track }) => {
    const moduleIds = track.modules.map((m) => m.id);
    expect(moduleIds.length).toBeGreaterThan(0);
    expect(new Set(moduleIds).size).toBe(moduleIds.length);
    for (const module of track.modules) {
      expect(module.id.startsWith(track.prefix)).toBe(true);
      expect(module.title.trim()).not.toBe('');
      expect(module.objectives.length).toBeGreaterThan(0);
      expect(module.questionIds.length).toBeGreaterThan(0);
      for (const id of module.questionIds) {
        expect(id.trim()).not.toBe('');
        expect(id.startsWith(track.prefix)).toBe(true);
      }
      for (const drill of module.drills) expect(drill.to.startsWith('/')).toBe(true);
    }
    const questionIds = trackQuestionIds(track);
    expect(new Set(questionIds).size).toBe(questionIds.length);
  });

  it.each(TRACKS)('$id holds the number of questions its page quotes', ({ track, count }) => {
    expect(trackQuestionIds(track)).toHaveLength(count);
  });

  it('keeps the two tracks apart', () => {
    const efds = new Set([...EFDS_TRACK.modules.map((m) => m.id), ...trackQuestionIds(EFDS_TRACK)]);
    for (const id of [...ENGINEERING_TRACK.modules.map((m) => m.id), ...trackQuestionIds(ENGINEERING_TRACK)]) {
      expect(efds.has(id)).toBe(false);
    }
  });

  it('counts a track’s progress and ignores other tracks’ questions', () => {
    const bands = bandsByQuestion([
      { questionId: 'efds-mot-1', band: 5 },
      { questionId: 'efds-pri-2', band: 3 },
      { questionId: 'efds-pri-2', band: 1 },
      { questionId: 'eng-mec-1', band: 5 },
      { questionId: 'q-prob-1', band: 5 },
    ]);
    expect(trackProgress(EFDS_TRACK, bands)).toEqual({ answered: 2, ready: 1, total: 70 });
    expect(trackProgress(ENGINEERING_TRACK, bands)).toEqual({ answered: 1, ready: 1, total: 48 });
  });

  it('labels modules', () => {
    const module = EFDS_TRACK.modules[0];
    expect(moduleKicker(0, module)).toBe(`Module 1 · ${module.questionIds.length} questions`);
    expect(moduleKicker(2, { ...module, questionIds: ['x'] })).toBe('Module 3 · 1 question');
  });
});

describe('uni-interviews pages', () => {
  it('starts each department with motivation, then modules that exist', () => {
    for (const department of ENGINEERING_DEPARTMENTS) {
      for (const id of department.focusModules) expect(findUniModule(ENGINEERING_TRACK, id)).toBeDefined();
      const start = startModules(department);
      expect(start[0].id).toBe('eng-motivation');
      expect(start).toHaveLength(department.focusModules.length + 1);
      expect(department.url.startsWith('https://www.imperial.ac.uk/')).toBe(true);
    }
  });

  it('links facts to Imperial and steps to site paths', () => {
    for (const fact of EFDS_FACTS) expect(fact.url.startsWith('https://www.imperial.ac.uk/')).toBe(true);
    for (const step of [...EFDS_STEPS, ...ENGINEERING_STEPS]) {
      for (const link of step.links ?? []) expect(link.path.startsWith('/')).toBe(true);
    }
    for (const link of [...EFDS_BEFORE.links, ...ENGINEERING_BEFORE.links]) expect(link.path.startsWith('/')).toBe(true);
    expect(EFDS_FAQS.length).toBeGreaterThan(0);
    expect(ENGINEERING_FAQS.length).toBeGreaterThan(0);
  });

  it('gives each track’s modules their page’s words', () => {
    expect(courseCopyFor('efds-prices')?.solutionHeading).toBe('A strong line of reasoning');
    expect(courseCopyFor('eng-flight')?.web.path).toBe('/engineering-interview');
    expect(courseCopyFor('q-probability')).toBeNull();
  });

  it('formats the last-checked date', () => {
    expect(formatIsoDate(LAST_CHECKED)).toBe('10 November 2026');
  });

  it('copies no em or en dashes and nothing paid', () => {
    const text = JSON.stringify(content);
    expect(text).not.toMatch(/[\u2013\u2014]/);
    expect(text).not.toMatch(/playbook|checkout|£/i);
  });
});
