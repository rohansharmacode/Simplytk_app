import { call, type Option } from '@/lib/site-api';

/**
 * The consulting case tools on simplytk.com: the full AI case interview (/case-interview)
 * and the structuring drill (/case-structure), through /api/app/case-interview and
 * /api/app/case-structure. The cases' facts, exhibits' so-whats and model answers stay on the
 * site and come back one stage at a time, after the student has answered that stage.
 */

// ---- Case interview ----------------------------------------------------------------------

/** One of the six stages, in the order the site lists them under `stages`. */
export type CaseStage = 'clarify' | 'structure' | 'exhibit' | 'maths' | 'brainstorm' | 'recommend';

export type CaseStageInfo = {
  key: CaseStage;
  label: string;
  /** What the stage is marked for, in one line. */
  tests: string;
  /** The clock for the stage. It is not cut off when it runs out, only marked slower. */
  seconds: number;
};

export type CaseDifficulty = 'easy' | 'medium' | 'hard';

export type CaseSummary = {
  id: string;
  /** "Northern Bakehouse: profits falling as the chain grows". */
  title: string;
  type: string;
  region: string;
  industry: string;
  difficulty: CaseDifficulty;
  style: string;
  /** Rough time for the six stages, in minutes. */
  minutes: number;
  /** One line that gives nothing away. */
  teaser: string;
};

export type CaseExhibit = {
  title: string;
  /** The first column is the label column; it can be blank. */
  columns: string[];
  rows: (string | number)[][];
  note?: string;
};

/** What the student sees for one stage: the ask, and an exhibit when the stage has one. */
export type CaseStageContent = { stage: CaseStage; prompt: string; exhibit?: CaseExhibit };

export type CaseStageResult = {
  stage: CaseStage;
  /** 1 to 5. */
  band: number;
  feedback: string[];
  /** What the interviewer says back: the answers to clarifying questions, or a nudge on. */
  interviewerReply: string;
  modelAnswer: string;
  /** The next stage, or null after the last. */
  next: CaseStageContent | null;
};

export type CaseDebrief = {
  bands: Partial<Record<CaseStage, number>>;
  /** Out of five times the number of stages (30). */
  total: number;
  /** The one habit to fix before the next case. */
  fixFirst: string;
};

export type CaseAttempt = {
  id: string;
  caseId: string;
  bands: Partial<Record<CaseStage, number>>;
  total: number;
  fixFirst: string | null;
  createdAt: string;
};

export type CaseInterviewSetup = {
  cases: CaseSummary[];
  /** The student's last 50 cases, newest first. */
  attempts: CaseAttempt[];
  stages: CaseStageInfo[];
  /** A band's name, by band: index 0 is "No attempt", 5 "Interview-ready". */
  bands: string[];
  types: Option[];
  regions: Option[];
  /** "Interviewer-led (McKinsey style)" and "Candidate-led (BCG and Bain style)". */
  styles: Option[];
};

export const getCaseInterview = () => call<CaseInterviewSetup>('GET', '/api/app/case-interview');

export const startCase = (caseId: string) =>
  call<{ opening: string; first: CaseStageContent }>('POST', '/api/app/case-interview', { action: 'start', caseId });

export const submitCaseStage = (input: { caseId: string; stage: CaseStage; answer: string; seconds: number }) =>
  call<CaseStageResult>('POST', '/api/app/case-interview', { action: 'stage', ...input });

/** Reads the six marks back on the site, writes the debrief and saves the attempt. */
export const finishCase = (caseId: string) =>
  call<CaseDebrief>('POST', '/api/app/case-interview', { action: 'finish', caseId });

// ---- Case structure ----------------------------------------------------------------------

export type StructurePrompt = {
  id: string;
  type: string;
  region: string;
  /** The case opening, as the interviewer reads it. */
  prompt: string;
  /** Answers to the clarifying questions candidates usually ask, shown on request. */
  clarifications: string[];
};

export type StructureScoreKey = 'tailored' | 'mece' | 'prioritised' | 'hypothesis';

export type StructureFeedback = {
  /** 1 to 5 each. */
  scores: Record<StructureScoreKey, number>;
  /** 1 to 5: the four scores' average, rounded. */
  band: number;
  feedback: string[];
  fixFirst: string;
  /** Two valid ways in, each a list of buckets. Not the answer. */
  models: { name: string; buckets: string[] }[];
};

export type CaseStructureSetup = {
  /** The clock: two minutes. */
  seconds: number;
  types: Option[];
  regions: Option[];
  /** The four things a structure is marked for, in order. */
  scores: { key: StructureScoreKey; label: string }[];
  prompts: StructurePrompt[];
};

export const getCaseStructure = () => call<CaseStructureSetup>('GET', '/api/app/case-structure');

export const markStructure = (input: { promptId: string; structure: string; seconds: number }) =>
  call<StructureFeedback>('POST', '/api/app/case-structure', input);
