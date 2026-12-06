import type { CourseDrill, CourseTrack } from '@/lib/site-api';

/** The tutor's bands, as /interview-course names them: 0 is no attempt, 5 interview-ready. */
export const BAND_LABELS = [
  'No attempt',
  'Off track',
  'Some relevant ideas',
  'Partial answer',
  'Nearly there',
  'Interview-ready',
] as const;

export function bandLabel(band: number): string {
  return BAND_LABELS[Math.max(0, Math.min(BAND_LABELS.length - 1, Math.round(band)))];
}

export type BandTone = 'green' | 'blue' | 'amber' | 'red';

export function bandTone(band: number): BandTone {
  if (band >= 5) return 'green';
  if (band >= 3) return 'blue';
  if (band >= 2) return 'amber';
  return 'red';
}

export const DIFFICULTY_LABELS = { easy: 'Easy', medium: 'Medium', hard: 'Hard' } as const;

/** Where a module's drill opens on the site: practice drills carry their topic. */
export function coursePathFor(drill: CourseDrill): string {
  return drill.practiceTopic ? `${drill.to}?topic=${encodeURIComponent(drill.practiceTopic)}` : drill.to;
}

export type ProgressRow = { questionId: string; band: number };

/**
 * The caller's band per question. The site keeps one row per question, its latest mark, so
 * a later row wins, as it does on /interview-course.
 */
export function bandsByQuestion(progress: ProgressRow[]): Map<string, number> {
  const bands = new Map<string, number>();
  for (const row of progress) bands.set(row.questionId, row.band);
  return bands;
}

/** The progress rows with a new mark for one question in place of its old one. */
export function withBand(progress: ProgressRow[], questionId: string, band: number): ProgressRow[] {
  return [...progress.filter((row) => row.questionId !== questionId), { questionId, band }];
}

/**
 * How many of a module's questions are answered (a band above "No attempt", as the site
 * counts them), and how many reached interview-ready.
 */
export function moduleProgress(questionIds: string[], bands: Map<string, number>) {
  let answered = 0;
  let ready = 0;
  for (const id of questionIds) {
    const band = bands.get(id) ?? 0;
    if (band <= 0) continue;
    answered += 1;
    if (band >= 5) ready += 1;
  }
  return { answered, ready, total: questionIds.length };
}

/**
 * Answered and interview-ready across the tracks the course lists. The progress rows also
 * hold the EFDS and engineering practice's marks, so only these tracks' questions count;
 * a site build that sends no question ids counts every row.
 */
export function courseProgress(tracks: CourseTrack[], bands: Map<string, number>) {
  const ids = tracks.flatMap((track) => track.modules.flatMap((module) => module.questionIds ?? []));
  return moduleProgress(ids.length ? ids : [...bands.keys()], bands);
}

/** A track's size, as the site's row of stats over the modules gives it. */
export function trackStats(track: CourseTrack) {
  const questions = track.modules.reduce((sum, module) => sum + module.questionCount, 0);
  const drills = new Set(track.modules.flatMap((module) => module.drills.map(drillKey))).size;
  return { modules: track.modules.length, questions, drills };
}

/** The track a link asks for, else quant (the site's default), else the first. */
export function pickTrack(tracks: CourseTrack[], wanted: string | null | undefined): CourseTrack | undefined {
  return tracks.find((t) => t.id === wanted) ?? tracks.find((t) => t.id === 'quant') ?? tracks[0];
}

export function drillKey(drill: CourseDrill): string {
  return `${drill.to}-${drill.practiceTopic ?? ''}`;
}

/** A drill link's label without the word "drill": the icon already says it is one. */
export function drillChipLabel(label: string): string {
  return label.replace(/\s+drill$/i, '');
}

/** The tutor needs a real attempt: a few characters at least, as on the site. */
export function canAsk(answer: string): boolean {
  return answer.trim().length >= 3;
}
