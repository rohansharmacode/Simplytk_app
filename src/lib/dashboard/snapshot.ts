/**
 * What the Journey knows about a student's progress, gathered once per page
 * from the tables the tools already write. Counts and latest timestamps
 * only: nothing here carries a CV, a letter or a diary entry.
 *
 * Every field defaults to zero or null, so a table the deploy has not
 * created yet (or a query that failed) reads as "nothing done" rather than
 * breaking the page.
 */
export interface JourneySnapshot {
  cv: {
    ratings: number;
    tailored: number;
    latestScore: number | null;
    latestAt: string | null;
  };
  applications: {
    coverLetters: number;
    coverLetterAt: string | null;
    outreachSent: number;
    outreachAt: string | null;
    /** Tracked applications past "not started". */
    applied: number;
  };
  tests: {
    sessions: number;
    latestAt: string | null;
    latestGame: string | null;
    dailyPlays: number;
    dailyAt: string | null;
    duels: number;
  };
  interviews: {
    practiceAttempts: number;
    practiceAt: string | null;
    courseAnswers: number;
    /** Lessons finished on the technicals path (/learn), at level 1 or more. */
    lessonsDone: number;
    mockRounds: number;
    mockAt: string | null;
  };
  openings: {
    /** Tracked openings of any status, plus starred ones. */
    tracked: number;
    alertsOn: boolean;
    pushOn: boolean;
  };
  personalStatement: {
    draftAt: string | null;
    studyMarks: number;
  };
  /** This Monday-based week's counts, for the weekly quests. */
  week: {
    ratings: number;
    tailored: number;
    coverLetters: number;
    outreachSent: number;
    applied: number;
    tracked: number;
    sessions: number;
    daily: number;
    practiceAttempts: number;
    mockRounds: number;
    psReviews: number;
    studyMarks: number;
  };
  /** Step keys recorded in journey_progress, as "track:step". */
  recorded: string[];
  /** When the snapshot was taken, ISO. */
  takenAt: string;
}

export function emptySnapshot(now: Date = new Date()): JourneySnapshot {
  return {
    cv: { ratings: 0, tailored: 0, latestScore: null, latestAt: null },
    applications: {
      coverLetters: 0,
      coverLetterAt: null,
      outreachSent: 0,
      outreachAt: null,
      applied: 0,
    },
    tests: {
      sessions: 0,
      latestAt: null,
      latestGame: null,
      dailyPlays: 0,
      dailyAt: null,
      duels: 0,
    },
    interviews: {
      practiceAttempts: 0,
      practiceAt: null,
      courseAnswers: 0,
      lessonsDone: 0,
      mockRounds: 0,
      mockAt: null,
    },
    openings: { tracked: 0, alertsOn: false, pushOn: false },
    personalStatement: { draftAt: null, studyMarks: 0 },
    week: {
      ratings: 0,
      tailored: 0,
      coverLetters: 0,
      outreachSent: 0,
      applied: 0,
      tracked: 0,
      sessions: 0,
      daily: 0,
      practiceAttempts: 0,
      mockRounds: 0,
      psReviews: 0,
      studyMarks: 0,
    },
    recorded: [],
    takenAt: now.toISOString(),
  };
}
