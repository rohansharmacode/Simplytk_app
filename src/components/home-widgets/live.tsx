import { router } from 'expo-router';
import { useMemo } from 'react';

import { SummaryCard } from '@/components/home-widgets/card';
import { openFeature } from '@/components/home-widgets/open-feature';
import type { HomeData } from '@/components/home-widgets/widgets';
import { useDeviceLog } from '@/hooks/use-device-log';
import { useWidgetData } from '@/hooks/use-widget-data';
import { fetchApplications } from '@/lib/applications/queries';
import { getBestScore } from '@/lib/best-scores';
import { bandsByQuestion, courseProgress } from '@/lib/course';
import { buildDeadlines } from '@/lib/dashboard/deadlines';
import { completeSnapshot, progressFrom } from '@/lib/dashboard/progress';
import { fetchCvScores, fetchTrackerRows } from '@/lib/dashboard/queries';
import type { JourneySnapshot } from '@/lib/dashboard/snapshot';
import { yourSide } from '@/lib/duels';
import { exerciseLabel } from '@/lib/fitness/lift-log';
import { parseLiftLog } from '@/lib/fitness/lift-log-store';
import { listDecks } from '@/lib/flashcards/library';
import { getLibrary } from '@/lib/flashcards/store';
import type { CacheEntry } from '@/lib/home-widgets/cache';
import { WIDGETS, type WidgetSize } from '@/lib/home-widgets/layout';
import {
  academicsSummary,
  alertsSummary,
  applicationsSummary,
  bestSummary,
  countSummary,
  courseSummary,
  cvRaterSummary,
  deadlinesSummary,
  drillsSummary,
  duelsSummary,
  habitsSummary,
  learnSummary,
  liftSummary,
  loadingSummary,
  oaSummary,
  outreachQueueSummary,
  practiceSummary,
  psBuilderSummary,
  questSummary,
  rewardsSummary,
  statsSummary,
  studyCoachSummary,
  unavailableSummary,
  writtenAnswersSummary,
  type GameBest,
  type WidgetSummary,
} from '@/lib/home-widgets/summaries';
import { learnState } from '@/lib/learn/record';
import { readLearn } from '@/lib/learn/store';
import { LEARN_TRACK_SUMMARIES } from '@/lib/learn/summaries';
import { outreachQueue } from '@/lib/outreach';
import { getOutreach } from '@/lib/outreach-api';
import { PRACTICE_TOPIC_LABELS } from '@/lib/practice/bank';
import { getPracticeStats } from '@/lib/practice/stats';
import { diaryEntry, habitsWithDays, parseDailyLog } from '@/lib/self-improvement/daily-log';
import { localDayKey } from '@/lib/self-improvement/day';
import { summariseAll } from '@/lib/self-improvement/habits';
import { parseSiteHabits } from '@/lib/self-improvement/site-sync';
import {
  getCourse,
  getDiary,
  getDuels,
  getHabits,
  getOaLeaderboard,
  getProgress,
  getPsBuilder,
  getStudyCoach,
  SiteApiMissing,
  type OaBoard,
} from '@/lib/site-api';
import { bestVariant } from '@/lib/tmua-logic/run';
import { getExtraTime } from '@/lib/tmua-logic/storage';
import { getWrittenAnswers } from '@/lib/written-answers-api';

/**
 * Home cards that show the student's own state: the last CV score, the next deadlines, the
 * world on the quest road, today's habits. Each reads what the app already keeps (the phone's
 * stores, the Supabase reads and /api/app routes its screens use) through a cache the cards
 * share, so the journey snapshot behind several of them is fetched once. Only cards on Home
 * load anything. The wording is worked out in src/lib/home-widgets/summaries.ts.
 */

type Props = { id: string; size: WidgetSize; data: HomeData };

const TOTAL_LESSONS = LEARN_TRACK_SUMMARIES.reduce(
  (sum, track) => sum + track.units.reduce((inner, unit) => inner + unit.lessons.length, 0),
  0,
);

/** The summary once the source has answered, else a dash while it loads or the feature's line when it can't. */
function from<T>(entry: CacheEntry<T>, line: string, build: (value: T) => WidgetSummary): WidgetSummary {
  if (entry.at > 0 && entry.value != null) return build(entry.value);
  return entry.error || entry.at > 0 ? unavailableSummary(line) : loadingSummary(line);
}

function Live({ id, size, data, summary, onPress }: Props & { summary: WidgetSummary; onPress?: () => void }) {
  const widget = WIDGETS.get(id);
  if (!widget) return null;
  const go = onPress ?? (() => (widget.feature ? openFeature(widget.feature) : undefined));
  return <SummaryCard title={widget.title} size={size} summary={summary} onPress={go} onLongPress={data.onEdit} />;
}

function line(id: string) {
  return WIDGETS.get(id)?.line ?? '';
}

// ---- Shared sources ----------------------------------------------------------------------------

function useProgress(data: HomeData) {
  return useWidgetData('progress', getProgress, data);
}

const fetchOaBoard = () => getOaLeaderboard('players', 'all');

function boardGames(board: OaBoard | undefined): GameBest[] | null {
  return board?.view === 'players' && board.you ? board.you.breakdown : null;
}

/** A card worked out from the journey snapshot (GET /api/app/progress). */
function SnapshotCard({
  build,
  onPress,
  ...props
}: Props & { build: (snapshot: JourneySnapshot, now: Date) => WidgetSummary; onPress?: () => void }) {
  const progress = useProgress(props.data);
  const summary = from(progress, line(props.id), (view) => build(completeSnapshot(view.journey), props.data.now));
  return <Live {...props} summary={summary} onPress={onPress} />;
}

// ---- Cards ---------------------------------------------------------------------------------------

function CvRaterCard(props: Props) {
  const scores = useWidgetData('cv-scores', fetchCvScores, props.data);
  return <Live {...props} summary={from(scores, line(props.id), (rows) => cvRaterSummaryFor(rows, props.data.now))} />;
}

function cvRaterSummaryFor(rows: Awaited<ReturnType<typeof fetchCvScores>>, now: Date) {
  return cvRaterSummary(rows.map((row) => ({ ...row, score: Number(row.score) })), now);
}

function DrillsCard(props: Props) {
  // Both at once: the snapshot names the last drill, the board holds its best.
  const progress = useProgress(props.data);
  const board = useWidgetData('oa-board', fetchOaBoard, props.data, { needsAccount: false });
  const summary = from(progress, line(props.id), (view) => {
    const snapshot = completeSnapshot(view.journey);
    return drillsSummary(snapshot.tests, snapshot.week.sessions, boardGames(board.value), props.data.now);
  });
  return <Live {...props} summary={summary} />;
}

function OaCard(props: Props) {
  const board = useWidgetData('oa-board', fetchOaBoard, props.data, { needsAccount: false });
  return (
    <Live
      {...props}
      summary={from(board, line(props.id), (value) => oaSummary(value.view === 'players' ? value.you : null))}
    />
  );
}

function TmuaCard(props: Props) {
  const { focusKey } = props.data;
  const summary = useMemo(() => {
    void focusKey;
    const extra = getExtraTime();
    return bestSummary(getBestScore('tmua-logic', bestVariant(true, extra)), getBestScore('tmua-logic', bestVariant(false, extra)));
  }, [focusKey]);
  return <Live {...props} summary={summary} />;
}

function DuelsCard(props: Props) {
  const duels = useWidgetData('duels', getDuels, props.data);
  const summary = from(duels, line(props.id), (value) =>
    duelsSummary((value.duels ?? []).map((duel) => ({ ...duel, yourScore: yourSide(duel)?.score ?? null }))),
  );
  return <Live {...props} summary={summary} />;
}

function DeadlinesCard(props: Props) {
  const rows = useWidgetData('tracker-rows', fetchTrackerRows, props.data);
  const summary = from(rows, line(props.id), (value) => {
    const internships = value.filter((row) => row.kind !== 'event');
    return deadlinesSummary(buildDeadlines(internships, { now: props.data.now }), internships.length);
  });
  return <Live {...props} summary={summary} />;
}

function ApplicationsCard(props: Props) {
  // The same load as My applications, only made while the card is on Home.
  const rows = useWidgetData('applications', fetchApplications, props.data);
  return <Live {...props} summary={from(rows, line(props.id), applicationsSummary)} />;
}

function OutreachQueueCard(props: Props) {
  const outreach = useWidgetData('outreach', getOutreach, props.data);
  const summary = from(outreach, line(props.id), (value) =>
    outreachQueueSummary(outreachQueue(value.contacts ?? [], localDayKey(props.data.now)).stats),
  );
  return <Live {...props} summary={summary} />;
}

function WrittenAnswersCard(props: Props) {
  const home = useWidgetData('written-answers', getWrittenAnswers, props.data);
  return (
    <Live {...props} summary={from(home, line(props.id), (value) => writtenAnswersSummary(value.runs ?? [], props.data.now))} />
  );
}

function PsBuilderCard(props: Props) {
  const ps = useWidgetData('ps-builder', getPsBuilder, props.data);
  return (
    <Live
      {...props}
      summary={from(ps, line(props.id), (value) => psBuilderSummary(value.draft ?? null, value.totalLimit ?? null, props.data.now))}
    />
  );
}

function StudyCoachCard(props: Props) {
  const coach = useWidgetData('study-coach', getStudyCoach, props.data);
  return (
    <Live {...props} summary={from(coach, line(props.id), (value) => studyCoachSummary(value.progress ?? null, props.data.now))} />
  );
}

function CourseCard(props: Props) {
  const course = useWidgetData('course', getCourse, props.data);
  const summary = from(course, line(props.id), (value) =>
    courseSummary(courseProgress(value.tracks ?? [], bandsByQuestion(value.progress ?? []))),
  );
  return <Live {...props} summary={summary} />;
}

function LearnCard(props: Props) {
  const { focusKey, now } = props.data;
  // Kept on the phone; read again each time Home comes back into view.
  const summary = useMemo(() => {
    void focusKey;
    return learnSummary(learnState(readLearn(), now), TOTAL_LESSONS);
    // `now` moves on with every render; the read only needs to follow a return to Home.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusKey]);
  return <Live {...props} summary={summary} />;
}

function PracticeCard(props: Props) {
  const { focusKey } = props.data;
  const summary = useMemo(() => {
    void focusKey;
    return practiceSummary(getPracticeStats(), (topic) => PRACTICE_TOPIC_LABELS[topic as keyof typeof PRACTICE_TOPIC_LABELS] ?? topic);
  }, [focusKey]);
  return <Live {...props} summary={summary} />;
}

function AcademicsCard(props: Props) {
  const { focusKey, now } = props.data;
  const summary = useMemo(() => {
    void focusKey;
    return academicsSummary(listDecks(getLibrary(), now), learnState(readLearn(), now).lessonsDone);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusKey]);
  return <Live {...props} summary={summary} />;
}

function SelfImprovementCard(props: Props) {
  const today = localDayKey(props.data.now);
  // Signed in, the habit tracker and diary live on the site; before its routes are live, or
  // signed out, on the phone (src/hooks/use-daily-log-sync.ts). Signed in and the site can't
  // be reached, the phone's copy may be out of date, so the card says so instead.
  const signedIn = !!props.data.userId;
  const site = useWidgetData(
    'habits',
    () => getHabits(today, new Date().getTimezoneOffset()).then((answer) => parseSiteHabits(answer?.habits)),
    props.data,
  );
  const diary = useWidgetData('diary', getDiary, props.data);
  const [log] = useDeviceLog('daily-log', parseDailyLog);
  const onPhone = (entry: CacheEntry<unknown>) => !signedIn || (entry.value == null && entry.error instanceof SiteApiMissing);
  const summary = (() => {
    if (onPhone(site)) {
      return habitsSummary(summariseAll(habitsWithDays(log, {}, today), today), diaryEntry(log, today) !== null);
    }
    if (site.value == null) return site.error ? unavailableSummary(line(props.id)) : loadingSummary(line(props.id));
    const diaryToday = diary.value ? diary.value.entries.some((entry) => entry.day === today) : null;
    return habitsSummary(summariseAll(site.value, today), diaryToday);
  })();
  return <Live {...props} summary={summary} />;
}

function HealthCard(props: Props) {
  const [log] = useDeviceLog('lift-log', parseLiftLog);
  const summary = liftSummary(log.entries, log.target, localDayKey(props.data.now), exerciseLabel, props.data.now);
  return <Live {...props} summary={summary} />;
}

function RewardsCard(props: Props) {
  const progress = useProgress(props.data);
  return <Live {...props} summary={from(progress, line(props.id), (view) => rewardsSummary(progressFrom(view)))} />;
}

function QuestCard(props: Props) {
  const progress = useProgress(props.data);
  return (
    <Live
      {...props}
      summary={from(progress, line(props.id), (view) => questSummary(progressFrom(view).quest))}
      onPress={() => router.push('/quest')}
    />
  );
}

/** One live card, by id; null for an id that has no live card. */
export function LiveWidget(props: Props) {
  switch (props.id) {
    case 'cv-rater':
      return <CvRaterCard {...props} />;
    case 'drills':
      return <DrillsCard {...props} />;
    case 'oa-prep':
      return <OaCard {...props} />;
    case 'tmua-logic':
      return <TmuaCard {...props} />;
    case 'duels':
      return <DuelsCard {...props} />;
    case 'deadlines':
      return <DeadlinesCard {...props} />;
    case 'applications':
      return <ApplicationsCard {...props} />;
    case 'outreach-queue':
      return <OutreachQueueCard {...props} />;
    case 'written-answers':
      return <WrittenAnswersCard {...props} />;
    case 'ps-builder':
      return <PsBuilderCard {...props} />;
    case 'study-coach':
      return <StudyCoachCard {...props} />;
    case 'course':
      return <CourseCard {...props} />;
    case 'learn':
      return <LearnCard {...props} />;
    case 'practice':
      return <PracticeCard {...props} />;
    case 'academics':
      return <AcademicsCard {...props} />;
    case 'self-improvement':
      return <SelfImprovementCard {...props} />;
    case 'health-fitness':
      return <HealthCard {...props} />;
    case 'rewards':
      return <RewardsCard {...props} />;
    case 'quest':
      return <QuestCard {...props} />;
    case 'cover-letter':
      return (
        <SnapshotCard
          {...props}
          build={(s, now) =>
            countSummary(s.applications.coverLetters, s.applications.coverLetterAt, now, {
              one: 'letter',
              done: 'letters written',
              none: ['No letters yet', 'Draft one from your CV'],
              week: s.week.coverLetters,
            })
          }
        />
      );
    case 'cold-email':
      return (
        <SnapshotCard
          {...props}
          build={(s, now) =>
            countSummary(s.applications.outreachSent, s.applications.outreachAt, now, {
              one: 'email sent',
              many: 'emails sent',
              done: 'emails sent',
              none: ['No emails sent yet', 'Write to someone at a firm'],
              week: s.week.outreachSent,
            })
          }
        />
      );
    case 'interview-prep':
      return (
        <SnapshotCard
          {...props}
          build={(s, now) =>
            countSummary(s.interviews.practiceAttempts, s.interviews.practiceAt, now, {
              one: 'answer scored',
              many: 'answers scored',
              done: 'answers scored',
              none: ['Not tried yet', 'Practise the questions firm by firm'],
              week: s.week.practiceAttempts,
            })
          }
        />
      );
    case 'mock-interview':
      return (
        <SnapshotCard
          {...props}
          build={(s, now) =>
            countSummary(s.interviews.mockRounds, s.interviews.mockAt, now, {
              one: 'round',
              done: 'rounds recorded',
              none: ['Not tried yet', 'Record answers on camera'],
              week: s.week.mockRounds,
            })
          }
        />
      );
    case 'alerts':
      return <SnapshotCard {...props} build={(s) => alertsSummary(s.openings)} />;
    case 'my-stats':
    case 'season':
      return <SnapshotCard {...props} build={(s) => statsSummary(s.applications.applied, s.openings.tracked, s.week.applied)} />;
    default:
      return null;
  }
}
