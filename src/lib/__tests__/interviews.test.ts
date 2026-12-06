import { hrefForSitePath } from '../routes';
import {
  caseMathsMax,
  caseMathsVariant,
  isRankedCaseExhibits,
  isRankedCaseMaths,
  optionLetter,
} from '../interviews/case-drills';
import { INTERVIEW_HUB } from '../interviews/hub';
import {
  answeredInModule,
  departmentStartModules,
  EFDS_MODULES,
  EFDS_PRACTICE_QUESTION_COUNT,
  ENGINEERING_DEPARTMENTS,
  ENGINEERING_MODULES,
  ENGINEERING_PRACTICE_QUESTION_COUNT,
  formatIsoDate,
  moduleQuestionPrefix,
  trackProgress,
} from '../interviews/university';

const EM_DASH = String.fromCharCode(0x2014);

describe('the case drills setup', () => {
  it('ranks only the website standard setups', () => {
    expect(isRankedCaseMaths(10, 40)).toBe(true);
    expect(isRankedCaseMaths(5, 40)).toBe(false);
    expect(isRankedCaseMaths(10, 60)).toBe(false);
    expect(isRankedCaseExhibits(60)).toBe(true);
    expect(isRankedCaseExhibits(45)).toBe(false);
  });

  it('keeps bests per setup and knows the maximum', () => {
    expect(caseMathsVariant(10, 40)).toBe('10q-40s');
    expect(caseMathsMax(10)).toBe(150);
    expect(optionLetter(0)).toBe('A');
    expect(optionLetter(3)).toBe('D');
  });
});

describe('university interview practice', () => {
  it('lists every question of both tracks', () => {
    expect(EFDS_MODULES.reduce((n, m) => n + m.questionCount, 0)).toBe(EFDS_PRACTICE_QUESTION_COUNT);
    expect(ENGINEERING_MODULES.reduce((n, m) => n + m.questionCount, 0)).toBe(ENGINEERING_PRACTICE_QUESTION_COUNT);
  });

  it('starts each department at motivation, then its focus modules', () => {
    for (const department of ENGINEERING_DEPARTMENTS) {
      const start = departmentStartModules(department);
      expect(start[0].id).toBe('eng-motivation');
      expect(start).toHaveLength(1 + department.focusModules.length);
    }
  });

  it('matches question ids to their module and track', () => {
    expect(moduleQuestionPrefix('eng-mechanics')).toBe('eng-mec-');
    expect(moduleQuestionPrefix('efds-data')).toBe('efds-dat-');
    const bands = new Map([
      ['eng-mec-1', 3],
      ['eng-mec-2', 5],
      ['efds-dat-4', 5],
    ]);
    expect(answeredInModule('eng-mechanics', bands)).toBe(2);
    expect(answeredInModule('eng-energy', bands)).toBe(0);
    const progress = [
      { questionId: 'eng-mec-1', band: 3 },
      { questionId: 'eng-mec-1', band: 5 },
      { questionId: 'eng-cir-2', band: 2 },
      { questionId: 'efds-dat-4', band: 5 },
      { questionId: 'ib-acc-1', band: 5 },
    ];
    expect(trackProgress(ENGINEERING_MODULES, progress)).toEqual({ answered: 2, ready: 1, total: 48 });
    expect(trackProgress(EFDS_MODULES, progress)).toEqual({ answered: 1, ready: 1, total: 70 });
  });

  it('writes dates as the site does', () => {
    expect(formatIsoDate('2026-11-10')).toBe('10 November 2026');
    expect(formatIsoDate('nonsense')).toBe('nonsense');
  });
});

describe('the Interviews hub', () => {
  const items = INTERVIEW_HUB.flatMap((section) => section.items);

  it('opens every native page natively and says why the rest stay on the web', () => {
    for (const item of items) {
      const href = hrefForSitePath(item.path);
      if (item.web) expect(href.startsWith('/page?')).toBe(true);
      else expect(href.startsWith('/page?')).toBe(false);
    }
  });

  it('lists each page once, with no em dashes', () => {
    expect(new Set(items.map((i) => i.path)).size).toBe(items.length);
    for (const item of items) expect(`${item.title}${item.blurb}${item.web ?? ''}`).not.toContain(EM_DASH);
  });
});
