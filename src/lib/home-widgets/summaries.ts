import { stageOf, type ApplicationStage } from '@/lib/applications/stages';
import { drillBySlug } from '@/lib/drills/catalogue';
import { timeLeft, TIER_LABELS, zoneLabel } from '@/lib/leaderboard';
import type { League } from '@/lib/site-api';
import { deadlineLabel } from '@/lib/tracker/openings';

/**
 * What each live Home card says, worked out from the student's own data. Pure: the cards
 * (src/components/home-widgets/live.tsx) load the data and hand it here, and the tests feed
 * it fixed values and a clock. A card with nothing stored yet says so in a personal line
 * ("Not rated yet") rather than showing made-up numbers.
 */

export type SummaryTone = 'urgent' | 'soon' | 'good' | null;

export type WidgetSummary = {
  /** The big number, or null when the card leads with words. */
  figure: string | null;
  /** Said after the figure, smaller: " / 100", " tracked". */
  unit?: string;
  /** A short line in the figure's place: a firm, a drill, "Not rated yet". */
  headline?: string;
  /** The one line under it, on every size. */
  note: string;
  /** More facts, on a large card only. */
  more: string[];
  /** Colours the figure or headline: a deadline about to pass, a day's habits done. */
  tone?: SummaryTone;
  /** What a screen reader says after the card's name. */
  label: string;
};

const DAY_MS = 24 * 60 * 60 * 1000;

function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

function dayStart(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/** "today", "yesterday", "3 days ago", "2 weeks ago" or "12 Nov" for something that happened at `iso`. */
export function whenLine(iso: string | null | undefined, now: Date): string | null {
  if (!iso) return null;
  const at = new Date(iso);
  if (Number.isNaN(at.getTime())) return null;
  const days = Math.round((dayStart(now) - dayStart(at)) / DAY_MS);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 35) return `${plural(Math.floor(days / 7), 'week')} ago`;
  return at.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    ...(at.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }),
  });
}

function capitalise(text: string): string {
  return text ? text[0].toUpperCase() + text.slice(1) : text;
}

/** "closes 20 Jan" from "Closes 20 Jan": only the first letter, so a month keeps its capital. */
function lowerFirst(text: string): string {
  return text ? text[0].toLowerCase() + text.slice(1) : text;
}

/** "+3", "-2". */
function signed(delta: number): string {
  return delta > 0 ? `+${delta}` : String(delta);
}

/** A card with nothing stored yet: the reason and what to do first. */
function empty(headline: string, note: string): WidgetSummary {
  return { figure: null, headline, note, more: [], label: `${headline}. ${note}` };
}

/** While the first answer is on its way: a dash, and the feature's own line. */
export function loadingSummary(line: string): WidgetSummary {
  return { figure: '–', note: line, more: [], label: line };
}

/** The data couldn't be read (signed out, offline, an older site): the feature's own line. */
export function unavailableSummary(line: string): WidgetSummary {
  return { figure: null, note: line, more: [], label: line };
}

// ---- CV Rater -------------------------------------------------------------------------------

export type CvScorePoint = { score: number; created_at: string; target_role: string | null };

/** The last score and when, the change on the one before, and the best. Oldest first in. */
export function cvRaterSummary(scores: readonly CvScorePoint[], now: Date): WidgetSummary {
  if (scores.length === 0) return empty('Not rated yet', 'Upload your CV for a score out of 100');
  const last = scores[scores.length - 1];
  const previous = scores.length > 1 ? scores[scores.length - 2] : null;
  const best = Math.max(...scores.map((point) => point.score));
  const when = whenLine(last.created_at, now);
  const delta = previous ? last.score - previous.score : 0;
  const note = [when ? `Rated ${when}` : 'Last rating', delta ? signed(delta) : null].filter(Boolean).join(' · ');
  const more = [
    last.target_role ? `For ${last.target_role}` : null,
    scores.length > 1 ? `Best ${best} across ${plural(scores.length, 'rating')}` : null,
  ].filter((line): line is string => !!line);
  return {
    figure: String(last.score),
    unit: ' / 100',
    note,
    more,
    tone: last.score >= 80 ? 'good' : null,
    label: `last score ${last.score} out of 100, ${note}`,
  };
}

// ---- Drills and the OA board -----------------------------------------------------------------

/** "Mental Maths" for the site's game key "mental_maths". */
export function gameLabel(key: string, boardLabel?: string | null): string {
  if (boardLabel) return boardLabel;
  const drill = drillBySlug(key.replace(/_/g, '-'));
  return drill?.title ?? capitalise(key.replace(/[_-]+/g, ' '));
}

export type TestsSnapshot = {
  sessions: number;
  latestAt: string | null;
  latestGame: string | null;
};

export type GameBest = { game: string; label: string; best: number | null; points: number };

/** The last drill played, when, its best on the board, and this week's runs. */
export function drillsSummary(tests: TestsSnapshot, weekSessions: number, games: readonly GameBest[] | null, now: Date): WidgetSummary {
  if (!tests.latestGame && tests.sessions === 0) return empty('No drills yet', 'Your first run sets a best to beat');
  const board = tests.latestGame ? games?.find((game) => game.game === tests.latestGame) : undefined;
  const name = tests.latestGame ? gameLabel(tests.latestGame, board?.label) : 'Drills';
  const when = whenLine(tests.latestAt, now);
  const week = weekSessions > 0 ? `${plural(weekSessions, 'run')} this week` : 'None this week';
  const note = [when ? capitalise(when) : null, week].filter(Boolean).join(' · ');
  const more = [
    board?.best != null ? `Your best: ${board.best}` : null,
    tests.sessions > 0 ? `${plural(tests.sessions, 'run')} in all` : null,
  ].filter((line): line is string => !!line);
  return { figure: null, headline: name, note, more, label: `last played ${name}, ${note}` };
}

export type OaStanding = { rank: number; total: number; gamesPlayed: number; breakdown: readonly GameBest[] };

/** Your place on the online test board and your best games. */
export function oaSummary(you: OaStanding | null): WidgetSummary {
  if (!you || you.gamesPlayed === 0) return empty('No ranked runs yet', 'Play a drill to get on the board');
  const top = [...you.breakdown]
    .filter((game) => game.best != null)
    .sort((a, b) => b.points - a.points)
    .slice(0, 3)
    .map((game) => `${game.label}: best ${game.best}`);
  const note = `${you.total.toLocaleString('en-GB')} points · ${plural(you.gamesPlayed, 'game')}`;
  return { figure: `#${you.rank}`, unit: ' on the board', note, more: top, label: `ranked ${you.rank}, ${note}` };
}

/** A single drill's own best, kept on the phone: TMUA Logic's closed-book and open-book runs. */
export function bestSummary(examBest: number | null, openBest: number | null): WidgetSummary {
  if (examBest == null && openBest == null) return empty('Not tried yet', 'Your best run shows here');
  const best = examBest ?? openBest!;
  const note = examBest != null ? 'Closed-book best' : 'Open-book best';
  const more = examBest != null && openBest != null ? [`Open-book best ${openBest}`] : [];
  return { figure: String(best), unit: ' correct', note, more, label: `${note} ${best} correct` };
}

export type DuelLike = {
  status: 'open' | 'live' | 'settled' | 'void' | 'cancelled';
  result: 'challenger' | 'opponent' | 'draw' | null;
  yourRole: 'challenger' | 'opponent' | 'spectator';
  label: string;
  createdAt: string;
  /** Your score is in once you have played your run. */
  yourScore: number | null;
};

/** 1v1s in play, any waiting on your run, and how the settled ones went. */
export function duelsSummary(duels: readonly DuelLike[]): WidgetSummary {
  const own = duels.filter((duel) => duel.yourRole !== 'spectator');
  if (own.length === 0) return empty('No 1v1s yet', 'Race a friend on the same set');
  const active = own.filter((duel) => duel.status === 'open' || duel.status === 'live');
  const toPlay = own.filter((duel) => duel.status === 'live' && duel.yourScore == null);
  const settled = own
    .filter((duel) => duel.status === 'settled')
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  const won = settled.filter((duel) => duel.result === duel.yourRole).length;
  const last = settled[0];
  const lastLine = last
    ? `Last: ${last.result === 'draw' ? 'a draw' : last.result === last.yourRole ? 'won' : 'lost'} at ${last.label}`
    : null;
  const note = toPlay.length > 0 ? `${plural(toPlay.length, 'run')} to play` : (lastLine ?? 'Waiting for opponents');
  const more = [settled.length > 0 ? `Won ${won} of ${settled.length}` : null, toPlay.length > 0 ? lastLine : null].filter(
    (line): line is string => !!line,
  );
  return {
    figure: String(active.length),
    unit: ' in play',
    note,
    more,
    tone: toPlay.length > 0 ? 'soon' : null,
    label: `${active.length} in play, ${note}`,
  };
}

/** Your place and tier in this week's league; a large card adds points and the time left. */
export function leagueSummary(league: Pick<League, 'tier' | 'members' | 'you' | 'endsAt'>, now: Date): WidgetSummary {
  const tier = `${TIER_LABELS[league.tier]} league`;
  const zone = zoneLabel(league.you.zone, league.tier);
  const left = timeLeft(league.endsAt, now);
  const note = `${tier} · ${zone}`;
  return {
    figure: `#${league.you.rank}`,
    unit: ` of ${league.members.length}`,
    note,
    more: [`${league.you.points.toLocaleString('en-GB')} points this week`, capitalise(left)],
    tone: league.you.zone === 'demote' ? 'urgent' : null,
    label: `${league.you.rank} of ${league.members.length}, ${note}, ${left}`,
  };
}

// ---- Deadlines and applications -------------------------------------------------------------------

/** "Today", "Tomorrow", "In 3 days". */
export function dueIn(days: number): string {
  if (days <= 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
}

export type DueItem = { company: string; label: string; days: number; done: boolean };

/** The next one to three dates across the student's applications, soonest first. */
export function deadlinesSummary(items: readonly DueItem[], tracked: number): WidgetSummary {
  const open = items.filter((item) => !item.done && item.days >= 0).sort((a, b) => a.days - b.days);
  if (open.length === 0) {
    return tracked === 0
      ? empty('Nothing tracked', 'Track an application to see its dates')
      : empty('Nothing due', 'No dates coming up on your applications');
  }
  const [next, ...rest] = open;
  const note = `${next.label} · ${dueIn(next.days)}`;
  const more = rest.slice(0, 2).map((item) => `${item.company}: ${item.label}, ${lowerFirst(dueIn(item.days))}`);
  const week = open.filter((item) => item.days <= 7).length;
  if (week > 1) more.push(`${week} dates this week`);
  return {
    figure: null,
    headline: next.company,
    note,
    more,
    tone: next.days <= 1 ? 'urgent' : next.days <= 7 ? 'soon' : null,
    label: `next, ${next.company}, ${note}`,
  };
}

export type StarredLike = { id: string; title: string; deadline: string | null; companies: { name: string } | null };

/** The starred opening closing first, and on a large card the two after it. */
export function starredDeadlineSummary(upcoming: readonly StarredLike[], now: Date): WidgetSummary {
  const dated = upcoming.filter((opening) => opening.deadline);
  const next = dated[0];
  if (!next) return empty('No deadlines starred', 'Star an opening to see its deadline here');
  const label = deadlineLabel(next.deadline, now);
  const firm = next.companies?.name ?? next.title;
  const more = dated
    .slice(1, 3)
    .map((opening) => `${opening.companies?.name ?? opening.title}: ${lowerFirst(deadlineLabel(opening.deadline, now).text)}`);
  return {
    figure: null,
    headline: firm,
    note: label.text,
    more,
    tone: label.tone === 'urgent' ? 'urgent' : label.tone === 'soon' ? 'soon' : null,
    label: `${firm}, ${label.text}`,
  };
}

type StageGroup = { stages: ApplicationStage[]; one: string; many?: string };

const STAGE_GROUPS: StageGroup[] = [
  { stages: ['not_started'], one: 'not started', many: 'not started' },
  { stages: ['applied'], one: 'applied', many: 'applied' },
  { stages: ['online_test', 'online_test_done'], one: 'at online test', many: 'at online test' },
  { stages: ['interview', 'interview_done'], one: 'at interview', many: 'at interview' },
  { stages: ['offer'], one: 'offer', many: 'offers' },
  { stages: ['rejected'], one: 'rejected', many: 'rejected' },
];

export type ApplicationRowLike = { status?: string | null; stage_completed_at?: string | null; kind?: string | null };

/** How many applications sit at each stage, two stages to a line. */
export function applicationsSummary(rows: readonly ApplicationRowLike[]): WidgetSummary {
  const internships = rows.filter((row) => row.kind !== 'event');
  if (internships.length === 0) return empty('Nothing tracked', 'Track an opening to follow it by stage');
  const stages = internships.map((row) => stageOf(row));
  const count = (group: StageGroup) => stages.filter((stage) => group.stages.includes(stage)).length;
  const parts = STAGE_GROUPS.map((group) => ({ group, n: count(group) }))
    .filter(({ n }) => n > 0)
    .map(({ group, n }) => `${n} ${n === 1 ? group.one : (group.many ?? group.one)}`);
  const applied = internships.length - stages.filter((stage) => stage === 'not_started').length;
  const interviews = stages.filter((stage) => stage === 'interview' || stage === 'interview_done').length;
  const note = `${applied} applied · ${interviews} at interview`;
  const more: string[] = [];
  for (let i = 0; i < parts.length && more.length < 3; i += 2) more.push(parts.slice(i, i + 2).join(' · '));
  return {
    figure: String(internships.length),
    unit: ' tracked',
    note,
    more,
    label: `${internships.length} tracked, ${parts.join(', ')}`,
  };
}

// ---- Writing tools ---------------------------------------------------------------------------

/** A count of things made and when the last was, from the journey snapshot. */
export function countSummary(
  count: number,
  at: string | null,
  now: Date,
  words: { one: string; many?: string; done: string; none: [string, string]; week?: number },
): WidgetSummary {
  if (count <= 0) return empty(words.none[0], words.none[1]);
  const when = whenLine(at, now);
  const note = when ? `Last ${when}` : `${capitalise(words.done)}`;
  const more = words.week ? [`${words.week} this week`] : [];
  const unit = ` ${count === 1 ? words.one : (words.many ?? `${words.one}s`)}`;
  return { figure: String(count), unit, note, more, label: `${count}${unit}, ${note}` };
}

export type PsDraftLike = { course: string; answers: string[]; updatedAt: string };

/** The personal statement draft: its course, when it was edited and how long it is. */
export function psBuilderSummary(draft: PsDraftLike | null, totalLimit: number | null, now: Date): WidgetSummary {
  const answers = (draft?.answers ?? []).filter((answer): answer is string => typeof answer === 'string');
  const characters = answers.reduce((sum, answer) => sum + answer.trim().length, 0);
  if (!draft || characters === 0) return empty('No draft yet', 'Plan your three answers');
  const started = answers.filter((answer) => answer.trim().length > 0).length;
  const when = whenLine(draft.updatedAt, now);
  const note = when ? `Edited ${when}` : 'Draft saved';
  const more = [
    `${started} of ${answers.length} answers started`,
    totalLimit ? `${characters.toLocaleString('en-GB')} of ${totalLimit.toLocaleString('en-GB')} characters` : null,
  ].filter((line): line is string => !!line);
  const headline = (draft.course ?? '').trim() || 'Your statement';
  return { figure: null, headline, note, more, label: `${headline} draft, ${note}` };
}

export type StudyProgressLike = {
  recent: { subject: string; topic: string; awarded: number; total: number; createdAt: string }[];
  weakTopics: { topic: string; subject: string; averagePercent: number }[];
};

/** The last essay the Study Coach marked, and the topic to work on. */
export function studyCoachSummary(progress: StudyProgressLike | null, now: Date): WidgetSummary {
  const recent = [...(progress?.recent ?? [])].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  const last = recent[0];
  if (!last) return empty('No essays marked yet', 'Ask about a topic or get an essay marked');
  const when = whenLine(last.createdAt, now);
  const note = [last.subject, when].filter(Boolean).join(' · ');
  const weak = progress?.weakTopics?.[0];
  const more = [last.topic ? `On ${last.topic}` : null, weak ? `Work on ${weak.topic} (${Math.round(weak.averagePercent)}%)` : null].filter(
    (line): line is string => !!line,
  );
  return {
    figure: `${last.awarded}/${last.total}`,
    unit: ' marks',
    note,
    more,
    label: `last essay ${last.awarded} of ${last.total} marks, ${note}`,
  };
}

export type WrittenRunLike = { kind: 'draft' | 'score'; company: string; score: number | null; createdAt: string };

/** The last answer scored or drafted, and the best score. */
export function writtenAnswersSummary(runs: readonly WrittenRunLike[], now: Date): WidgetSummary {
  const sorted = [...runs].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  const last = sorted[0];
  if (!last) return empty('No answers yet', 'Score an answer or draft one from your CV');
  const when = whenLine(last.createdAt, now);
  const scored = sorted.filter((run) => run.score != null);
  const best = scored.length ? Math.max(...scored.map((run) => run.score!)) : null;
  const where = (last.company ?? '').trim() || (last.kind === 'draft' ? 'Draft' : 'Answer');
  const note = [where, when].filter(Boolean).join(' · ');
  const more = [best != null && scored.length > 1 ? `Best ${best}` : null, `${plural(sorted.length, 'answer')} saved`].filter(
    (line): line is string => !!line,
  );
  if (last.score == null) return { figure: null, headline: 'Draft written', note, more, label: `draft written, ${note}` };
  return { figure: String(last.score), unit: ' / 100', note, more, label: `last score ${last.score}, ${note}` };
}

// ---- Learning -------------------------------------------------------------------------------------

/** Lessons done on the technicals path, and this week's practice. */
export function learnSummary(
  state: { lessonsDone: number; xpTotal: number; xpWeek: number; sessionsToday: number; activeDays: string[] },
  totalLessons: number,
): WidgetSummary {
  if (state.lessonsDone === 0 && state.xpTotal === 0) return empty('Not started', 'Short lessons, a few minutes each');
  const note = state.sessionsToday > 0 ? `Done today · ${state.xpWeek} XP this week` : `${state.xpWeek} XP this week`;
  const more = [`${plural(state.activeDays.length, 'day')} active this week`, `${state.xpTotal.toLocaleString('en-GB')} XP in all`];
  return {
    figure: String(state.lessonsDone),
    unit: ` / ${totalLessons} lessons`,
    note,
    more,
    tone: state.sessionsToday > 0 ? 'good' : null,
    label: `${state.lessonsDone} of ${totalLessons} lessons, ${note}`,
  };
}

/** Questions answered on the interview course, and how many reached the top band. */
export function courseSummary(progress: { answered: number; ready: number; total: number }): WidgetSummary {
  if (progress.answered === 0) return empty('Not started', 'Answer a question and the tutor marks it');
  const note = `${progress.ready} interview-ready`;
  return {
    figure: String(progress.answered),
    unit: ` / ${progress.total} answered`,
    note,
    more: progress.total > 0 ? [`${Math.round((progress.answered / progress.total) * 100)}% of the course`] : [],
    label: `${progress.answered} of ${progress.total} answered, ${note}`,
  };
}

/** Share right across the practice questions, and the weakest topic. */
export function practiceSummary(
  stats: readonly { topic: string; attempts: number; correct: number }[],
  topicLabel: (topic: string) => string,
): WidgetSummary {
  const attempts = stats.reduce((sum, row) => sum + row.attempts, 0);
  const correct = stats.reduce((sum, row) => sum + row.correct, 0);
  if (attempts === 0) return empty('Not tried yet', 'Eight questions, worked answers');
  const percent = Math.round((correct / attempts) * 100);
  const weakest = [...stats]
    .filter((row) => row.attempts > 0)
    .sort((a, b) => a.correct / a.attempts - b.correct / b.attempts)[0];
  const note = `${plural(attempts, 'question')} answered`;
  const more = weakest ? [`Weakest: ${topicLabel(weakest.topic)} (${Math.round((weakest.correct / weakest.attempts) * 100)}%)`] : [];
  return { figure: `${percent}%`, unit: ' right', note, more, label: `${percent}% right, ${note}` };
}

// ---- Habits, diary and training -------------------------------------------------------------------

export type HabitsToday = { total: number; doneToday: number; openToday: number; week: number | null };

/** Today's habits ticked, what is left, and whether the diary is written. */
export function habitsSummary(habits: HabitsToday | null, diaryToday: boolean | null): WidgetSummary {
  const diary = diaryToday == null ? null : diaryToday ? 'Diary written today' : 'Diary not written yet today';
  if (!habits || habits.total === 0) {
    return diary
      ? { figure: null, headline: 'No habits yet', note: diary, more: [], label: `no habits yet, ${diary}` }
      : empty('No habits yet', 'Pick a few to tick off each day');
  }
  const allDone = habits.openToday === 0;
  const note = allDone ? 'All done today' : `${habits.openToday} still to do`;
  const more = [diary, habits.week != null ? `${habits.week}% of this week kept` : null].filter((line): line is string => !!line);
  return {
    figure: `${habits.doneToday}/${habits.total}`,
    unit: ' habits today',
    note,
    more,
    tone: allDone ? 'good' : null,
    label: `${habits.doneToday} of ${habits.total} habits done today, ${note}${diary ? `, ${diary}` : ''}`,
  };
}

export type LiftLike = { exercise: string; weightKg: number; reps: number; performedOn: string };

/**
 * Training days in the last 7 days (today and the six before) against the target, and the last
 * session's top set. A day after today (a set logged ahead, or a phone clock moved back) counts
 * for neither.
 */
export function liftSummary(
  allEntries: readonly LiftLike[],
  target: number,
  today: string,
  exerciseLabel: (id: string) => string,
  now: Date,
): WidgetSummary {
  const entries = allEntries.filter((entry) => entry.performedOn <= today);
  if (entries.length === 0) return empty('No sessions logged', 'Log a set to follow your strength');
  const lastDay = entries.reduce((latest, entry) => (entry.performedOn > latest ? entry.performedOn : latest), '');
  const weekStart = new Date(new Date(`${today}T00:00:00`).getTime() - 6 * DAY_MS);
  const days = new Set(entries.filter((entry) => new Date(`${entry.performedOn}T00:00:00`) >= weekStart).map((entry) => entry.performedOn));
  const lastSets = entries.filter((entry) => entry.performedOn === lastDay);
  const top = lastSets.reduce((best, entry) => (entry.weightKg > best.weightKg ? entry : best), lastSets[0]);
  const when = whenLine(`${lastDay}T12:00:00`, now);
  const note = `Last ${when ?? lastDay}`;
  const more = [`Top set: ${exerciseLabel(top.exercise)} ${top.weightKg} kg x ${top.reps}`];
  return {
    figure: `${days.size}/${target}`,
    unit: ' sessions, last 7 days',
    note,
    more,
    tone: days.size >= target ? 'good' : null,
    label: `${days.size} of ${target} sessions in the last 7 days, ${note}`,
  };
}

// ---- Progress, quests and the snapshot's other counts ----------------------------------------------

export type QuestLike = {
  points: number;
  kingdom: { name: string; title: string };
  next: { kingdom: { name: string }; points: number } | null;
  progress: number;
};

/** The world the student has reached on the quest road and how far to the next. */
export function questSummary(quest: QuestLike): WidgetSummary {
  const percent = Math.round(quest.progress * 100);
  const note = quest.next ? `${percent}% of the way to ${quest.next.kingdom.name}` : 'The top of the road';
  const more = [
    `${quest.points.toLocaleString('en-GB')} quest points · ${quest.kingdom.title}`,
    quest.next ? `${quest.next.points.toLocaleString('en-GB')} points to go` : null,
  ].filter((line): line is string => !!line);
  return { figure: null, headline: quest.kingdom.name, note, more, label: `${quest.kingdom.name}, ${note}` };
}

/** The reward stage the readiness score has reached, and the next. */
export function rewardsSummary(summary: {
  readiness: { score: number };
  stage: { label: string };
  nextStage: { stage: { label: string }; points: number } | null;
  earned: number;
  badges: readonly unknown[];
}): WidgetSummary {
  const note = summary.nextStage ? `${summary.nextStage.points} to ${summary.nextStage.stage.label}` : 'The top stage';
  return {
    figure: null,
    headline: summary.stage.label,
    note,
    more: [`Readiness ${summary.readiness.score}`, `${summary.earned} of ${summary.badges.length} badges`],
    label: `${summary.stage.label}, ${note}`,
  };
}

/** Email and push alerts, from the journey snapshot. */
export function alertsSummary(openings: { alertsOn: boolean; pushOn: boolean }): WidgetSummary {
  const headline = openings.alertsOn ? 'Email alerts on' : 'Email alerts off';
  const note = openings.pushOn ? 'Push alerts on' : 'Push alerts off';
  return { figure: null, headline, note, more: [], tone: openings.alertsOn ? 'good' : null, label: `${headline}, ${note}` };
}

/** Applications sent and tracked, from the journey snapshot. */
export function statsSummary(applied: number, tracked: number, appliedThisWeek: number): WidgetSummary {
  if (applied === 0 && tracked === 0) return empty('Season not started', 'Track an opening to start counting');
  const note = `${tracked} tracked · ${appliedThisWeek} this week`;
  return { figure: String(applied), unit: ' applied', note, more: [], label: `${applied} applied, ${note}` };
}

/** Follow-ups due in the outreach queue, as the queue's own three numbers count them. */
export function outreachQueueSummary(stats: { writtenTo: number; due: number; replies: number }): WidgetSummary {
  if (stats.writtenTo === 0) return empty('Queue empty', 'Write to someone and follow-ups line up here');
  const note = `${stats.writtenTo} written to · ${plural(stats.replies, 'reply', 'replies')}`;
  return {
    figure: String(stats.due),
    unit: ` follow-up${stats.due === 1 ? '' : 's'} due`,
    note,
    more: [],
    tone: stats.due > 0 ? 'soon' : null,
    label: `${stats.due} follow-ups due, ${note}`,
  };
}

/** Flashcards due across the decks on the phone, and lessons done. */
export function academicsSummary(decks: readonly { dueCount: number; cardCount: number }[], lessonsDone: number): WidgetSummary {
  if (decks.length === 0 && lessonsDone === 0) return empty('Not started', 'Make a flashcard deck or start a lesson');
  const due = decks.reduce((sum, deck) => sum + deck.dueCount, 0);
  const note = [decks.length ? plural(decks.length, 'deck') : null, lessonsDone ? `${plural(lessonsDone, 'lesson')} done` : null]
    .filter(Boolean)
    .join(' · ');
  if (decks.length === 0) return { figure: null, headline: 'No decks yet', note, more: [], label: `no decks yet, ${note}` };
  return {
    figure: String(due),
    unit: ` card${due === 1 ? '' : 's'} due`,
    note,
    more: [],
    tone: due === 0 ? 'good' : null,
    label: `${due} cards due, ${note}`,
  };
}
