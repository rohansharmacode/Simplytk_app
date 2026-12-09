import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';

import { ToggleRow } from '@/components/community';
import { Options, Statements } from '@/components/tmua-logic/item-view';
import { Text } from '@/components/text';
import { Button, Card, Group, Kicker, Row, Screen, SectionHeader, Segmented, Title } from '@/components/ui';
import { MonoFont, Radius, Spacing, Tabular } from '@/constants/theme';
import { useHeaderInset } from '@/hooks/use-header-inset';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { usePalette } from '@/hooks/use-palette';
import { useDrillSession, useSiteScore } from '@/hooks/use-site-score';
import { getBestScore, recordScore } from '@/lib/best-scores';
import {
  createRunLog,
  isTmuaItem,
  OFFLINE_RUN_LINE,
  SIGNED_OUT_LINE,
  SITE_GAMES,
  SKIP_ANSWER,
} from '@/lib/drills/ranked';
import { hapticCorrect, hapticFinished, hapticWrong } from '@/lib/haptics';
import { openOutside } from '@/lib/open';
import { useSession } from '@/lib/session';
import { hideSplash } from '@/lib/splash';
import { openSitePath, openWebPage } from '@/lib/web-pages';
import {
  advance,
  bestVariant,
  clockLabel,
  countDepartures,
  currentItem,
  departureBadge,
  departureText,
  DRILL_NOTES,
  examFromParam,
  examGapText,
  EXAMPLE_ITEM,
  EXTRA_TIME_OPTIONS,
  focusFromParam,
  focusNotice,
  formatClock,
  generateTmuaLogicSession,
  isRunComplete,
  LOBBY_CONVENTIONS,
  logDistraction,
  NON_AFFILIATION,
  pickAnswer,
  RELATED_GUIDES,
  resultLine,
  REVEAL_MS,
  reviewVerdict,
  runSeconds,
  skipItem,
  startRun,
  TMUA_LOGIC_EYEBROW,
  TMUA_LOGIC_ITEM_COUNT,
  TMUA_LOGIC_LOBBY,
  TMUA_LOGIC_SUBTITLE,
  TMUA_LOGIC_TITLE,
  topicLabel,
  UAT_LOGIC_NOTES_PDF,
  UAT_TMUA_PAPERS_URL,
  type DistractionEvent,
  type ExtraTimePercent,
  type RunState,
  type TmuaLogicItem,
  type TmuaLogicTopic,
} from '@/lib/tmua-logic';
import { getExtraTime, setExtraTime } from '@/lib/tmua-logic/storage';

/** The drill's key for the personal bests kept on this phone (src/lib/best-scores.ts). */
const BEST_KEY = 'tmua-logic';

type Phase = 'setup' | 'playing' | 'finished';

type RunConfig = { exam: boolean; focused: boolean; extra: ExtraTimePercent; seconds: number };

type Result = {
  /** The clock ran out before the last item. */
  timedOut: boolean;
  focused: boolean;
  exam: boolean;
  newBest: boolean;
  best: number | null;
  departures: number;
  gap: string | null;
  extra: ExtraTimePercent;
};

const EXTRA_TIME_SEGMENTS = EXTRA_TIME_OPTIONS.map(
  (option) => [String(option), option === 0 ? 'Standard' : `+${option}%`] as const,
);

/**
 * TMUA Logic and Proof, simplytk.com/tmua-logic: sixteen items on the logic content of TMUA
 * Paper 2 in twenty minutes, easiest first. A pick shows the right answer for a moment and
 * moves on; every item missed or skipped is listed at the end with its explanation.
 *
 * Signed in, an ordinary run plays the items simplytk.com issues for it and is saved there
 * as the website's run is (src/lib/drills/ranked.ts), so it counts for the board, the
 * league, clans, quests and 1v1s. A focused run is practice, as on the site. The personal
 * best is kept on this phone as well, for runs played signed out or offline.
 */
export default function TmuaLogicScreen() {
  const palette = usePalette();
  const router = useRouter();
  const params = useLocalSearchParams<{ focus?: string; exam?: string }>();
  const [focus, setFocus] = useState<TmuaLogicTopic | null>(() => focusFromParam(params.focus));
  const [examOn, setExamOn] = useState(() => examFromParam(params.exam));
  const [extra, setExtra] = useState<ExtraTimePercent>(getExtraTime);
  const [phase, setPhase] = useState<Phase>('setup');
  const [run, setRun] = useState<RunState>(() => startRun([]));
  const [remaining, setRemaining] = useState(0);
  const [departures, setDepartures] = useState(0);
  const [result, setResult] = useState<Result | null>(null);

  /** The settings this run was started with; the lobby's may change before the next. */
  const [runConfig, setRunConfig] = useState<RunConfig>({ exam: false, focused: false, extra: 0, seconds: 0 });
  const startedAt = useRef(0);
  const endsAt = useRef(0);
  const revealTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const distractions = useRef<DistractionEvent[]>([]);
  /** Set once a run has ended, so the clock and the last answer cannot both end it. */
  const ended = useRef(false);
  const signedIn = !!useSession();
  const site = useSiteScore();
  // The site never ranks a focused run, so only an ordinary one asks for its items.
  const takeSession = useDrillSession(focus === null ? { game: SITE_GAMES['tmua-logic'], extraTime: extra } : null);
  const runLog = useRef(createRunLog(null, 0));

  useFocusEffect(hideSplash);

  const clearReveal = () => {
    if (revealTimer.current) clearTimeout(revealTimer.current);
    revealTimer.current = null;
  };
  useEffect(() => clearReveal, []);

  const start = () => {
    clearReveal();
    const seconds = runSeconds(extra);
    setRunConfig({ exam: examOn, focused: focus !== null, extra, seconds });
    distractions.current = [];
    ended.current = false;
    setDepartures(0);
    const taken = focus === null ? takeSession() : null;
    const session = taken && taken.problems.length > 0 && taken.problems.every(isTmuaItem) ? taken : null;
    runLog.current = createRunLog(session, Date.now());
    setRun(startRun(session ? (session.problems as TmuaLogicItem[]) : generateTmuaLogicSession(Math.random, focus)));
    setRemaining(seconds);
    startedAt.current = Date.now();
    endsAt.current = startedAt.current + seconds * 1000;
    setResult(null);
    setPhase('playing');
  };

  const finish = useEffectEvent((timedOut: boolean) => {
    if (ended.current) return;
    ended.current = true;
    clearReveal();
    const { exam, focused, extra: runExtra } = runConfig;
    const variant = bestVariant(exam, runExtra);
    // A focused run is weighted toward one topic, so it is practice and never a best.
    const newBest = focused ? false : recordScore(BEST_KEY, variant, run.correct);
    const counted = countDepartures(distractions.current);
    const { session } = runLog.current;
    if (session) site.submitAnswers(SITE_GAMES['tmua-logic'], session.sessionId, runLog.current.answers());
    else site.keepLocal(focused ? null : signedIn ? OFFLINE_RUN_LINE : SIGNED_OUT_LINE);
    setResult({
      timedOut,
      focused,
      exam,
      newBest,
      best: getBestScore(BEST_KEY, variant),
      departures: counted,
      gap: exam
        ? examGapText(getBestScore(BEST_KEY, bestVariant(true, runExtra)), getBestScore(BEST_KEY, bestVariant(false, runExtra)))
        : null,
      extra: runExtra,
    });
    hapticFinished();
    setPhase('finished');
  });

  // The clock runs on the wall clock, so time away from the app still counts, as it would
  // in the real test.
  useEffect(() => {
    if (phase !== 'playing') return;
    const timer = setInterval(() => {
      const left = (endsAt.current - Date.now()) / 1000;
      setRemaining(left);
      if (left <= 0) {
        clearInterval(timer);
        finish(true);
      }
    }, 250);
    return () => clearInterval(timer);
  }, [phase]);

  // The last item answered ends the run.
  useEffect(() => {
    if (phase === 'playing' && run.items.length > 0 && isRunComplete(run)) finish(false);
  }, [phase, run]);

  // Exam conditions: every time the app is left or covered, the moment is logged.
  useEffect(() => {
    if (phase !== 'playing' || !runConfig.exam) return;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'background' && state !== 'inactive') return;
      distractions.current = logDistraction(distractions.current, {
        type: state === 'background' ? 'hidden' : 'blur',
        t: Date.now() - startedAt.current,
      });
      setDepartures(countDepartures(distractions.current));
    });
    return () => subscription.remove();
  }, [phase, runConfig.exam]);

  /** A tap after 0:00 but before the next clock tick does not count. */
  const outOfTime = () => Date.now() >= endsAt.current;

  /**
   * Records a pick or skip for the site. False when it came too soon after the last one for
   * the site to accept: the tap is ignored, as on the site's page.
   */
  const record = (value: string) => runLog.current.record(run.index, value);

  const pick = (label: string) => {
    const item = currentItem(run);
    if (!item || run.picked !== null || outOfTime() || !item.options.includes(label)) return;
    if (!record(label)) return;
    if (label === item.answer) hapticCorrect();
    else hapticWrong();
    setRun(pickAnswer(run, label));
    clearReveal();
    revealTimer.current = setTimeout(() => {
      revealTimer.current = null;
      setRun((state) => advance(state));
    }, REVEAL_MS);
  };

  const skip = () => {
    if (!currentItem(run) || run.picked !== null || outOfTime()) return;
    if (!record(SKIP_ANSWER)) return;
    setRun(skipItem(run));
  };

  const chooseExtra = (value: string) => {
    const next = EXTRA_TIME_OPTIONS.find((option) => String(option) === value) ?? 0;
    setExtra(next);
    setExtraTime(next);
  };

  // The header and Android back buttons ask before a run in progress is thrown away.
  useLeaveGuard(phase === 'playing', () => {
    clearReveal();
    ended.current = true;
  });

  // While a run plays, a stray swipe from the edge must not throw away twenty minutes.
  const screenOptions = (
    <Stack.Screen options={{ gestureEnabled: phase !== 'playing', headerLargeTitleEnabled: phase !== 'playing' }} />
  );

  if (phase === 'playing') {
    return (
      <>
        {screenOptions}
        <Playing
          run={run}
          remaining={remaining}
          seconds={runConfig.seconds}
          exam={runConfig.exam}
          departures={departures}
          onPick={pick}
          onSkip={skip}
        />
      </>
    );
  }

  return (
    <>
      {screenOptions}
      <Screen>
        <Title eyebrow={TMUA_LOGIC_EYEBROW} title={TMUA_LOGIC_TITLE} subtitle={TMUA_LOGIC_SUBTITLE} />

        {phase === 'finished' && result ? (
          <Finished
            run={run}
            result={result}
            siteLine={site.line}
            onAgain={start}
            onSettings={() => setPhase('setup')}
          />
        ) : (
          <Lobby
            focus={focus}
            onClearFocus={() => {
              setFocus(null);
              router.setParams({ focus: undefined });
            }}
            examOn={examOn}
            onExam={setExamOn}
            extra={extra}
            onExtra={chooseExtra}
            onStart={start}
          />
        )}

        <SectionHeader title="About this drill" />
        {DRILL_NOTES.map((note) => (
          <Card key={note.title} style={styles.gapSmall}>
            <Kicker>{note.title}</Kicker>
            {note.paragraphs.map((paragraph) => (
              <Text key={paragraph} style={[styles.body, { color: palette.textSecondary }]}>
                {paragraph}
              </Text>
            ))}
          </Card>
        ))}

        <Group>
          <Row
            icon={{ ios: 'trophy.fill', android: 'trophy' }}
            title="Ranked run and leaderboard"
            subtitle="On simplytk.com"
            chevron
            // This page's own path opens natively, so the ranked run is opened as the web page.
            onPress={() => openWebPage('/tmua-logic', TMUA_LOGIC_TITLE)}
          />
          <Row
            icon={{ ios: 'doc.text.fill', android: 'description' }}
            tone="green"
            title="Notes on Logic and Proof"
            subtitle="UAT-UK's free PDF"
            onPress={() => void openOutside(UAT_LOGIC_NOTES_PDF, 'browser')}
          />
          <Row
            icon={{ ios: 'doc.on.doc.fill', android: 'library_books' }}
            tone="green"
            title="TMUA past papers"
            subtitle="On UAT-UK's site"
            onPress={() => void openOutside(UAT_TMUA_PAPERS_URL, 'browser')}
          />
          {RELATED_GUIDES.map((guide) => (
            <Row
              key={guide.path}
              icon={{ ios: 'book.fill', android: 'menu_book' }}
              tone="amber"
              title={guide.title}
              chevron
              onPress={() => openSitePath(guide.path, guide.title)}
            />
          ))}
        </Group>

        <Text style={[styles.fine, { color: palette.faint }]}>{NON_AFFILIATION}</Text>
      </Screen>
    </>
  );
}

function Lobby({
  focus,
  onClearFocus,
  examOn,
  onExam,
  extra,
  onExtra,
  onStart,
}: {
  focus: TmuaLogicTopic | null;
  onClearFocus: () => void;
  examOn: boolean;
  onExam: (on: boolean) => void;
  extra: ExtraTimePercent;
  onExtra: (value: string) => void;
  onStart: () => void;
}) {
  const palette = usePalette();
  const signedIn = !!useSession();
  const best = getBestScore(BEST_KEY, bestVariant(examOn, extra));
  return (
    <>
      {focus ? (
        <Card style={styles.gapSmall}>
          <Kicker color={palette.tint}>{topicLabel(focus)}</Kicker>
          <Text style={[styles.body, { color: palette.text }]}>{focusNotice(focus)}</Text>
          <Button label="Play an ordinary run instead" variant="secondary" onPress={onClearFocus} />
        </Card>
      ) : null}

      <Card style={styles.gap}>
        <Text style={[styles.lead, { color: palette.text }]}>{TMUA_LOGIC_LOBBY}</Text>
        <ToggleRow
          title="Exam conditions"
          subtitle="No pause, and every time you leave the app it is logged."
          value={examOn}
          onChange={onExam}
        />
        <View style={styles.gapSmall}>
          <Text style={[styles.label, { color: palette.text }]}>Extra time</Text>
          <Segmented bleed={false} options={EXTRA_TIME_SEGMENTS} value={String(extra)} onChange={onExtra} />
          <Text style={[styles.note, { color: palette.textSecondary }]}>{`Clock: ${clockLabel(extra)}`}</Text>
        </View>
        <Text style={[styles.note, Tabular, { color: palette.textSecondary }]}>
          {focus
            ? 'Focused runs are practice and do not set a best.'
            : best !== null
              ? `Your best with these settings: ${best}/${TMUA_LOGIC_ITEM_COUNT}`
              : 'No score with these settings yet'}
        </Text>
        <Button label="Start" onPress={onStart} />
        <Text style={[styles.note, { color: palette.textSecondary }]}>
          {signedIn
            ? 'An ordinary run counts on simplytk.com, as it does on the site. Your best is kept on this phone too.'
            : 'Sign in to count your runs on simplytk.com. Until then your best is saved on this phone.'}
        </Text>
      </Card>

      <SectionHeader title="An example" />
      <Card style={styles.gap}>
        <Statements item={EXAMPLE_ITEM} />
        <Text style={[styles.body, { color: palette.textSecondary }]}>
          <Text style={[styles.body, styles.strong, { color: palette.text }]}>{`${EXAMPLE_ITEM.answer}. `}</Text>
          {EXAMPLE_ITEM.explanation}
        </Text>
      </Card>

      <SectionHeader title="TMUA conventions" />
      <Card style={styles.gapSmall}>
        {LOBBY_CONVENTIONS.map((convention) => (
          <View key={convention.text} style={styles.convention}>
            <SymbolView
              name={{ ...convention.icon, web: convention.icon.android }}
              tintColor={palette.textSecondary}
              size={16}
            />
            <Text style={[styles.body, styles.flex, { color: palette.text }]}>{convention.text}</Text>
          </View>
        ))}
      </Card>
    </>
  );
}

function Playing({
  run,
  remaining,
  seconds,
  exam,
  departures,
  onPick,
  onSkip,
}: {
  run: RunState;
  remaining: number;
  seconds: number;
  exam: boolean;
  departures: number;
  onPick: (label: string) => void;
  onSkip: () => void;
}) {
  const palette = usePalette();
  const headerInset = useHeaderInset();
  const item = currentItem(run);
  const scroll = useRef<ScrollViewInstance>(null);
  const fraction = seconds > 0 ? Math.max(0, Math.min(1, remaining / seconds)) : 0;
  const number = Math.min(run.index + 1, run.items.length);

  // Each new item starts at the top of the page.
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [run.index]);

  return (
    <View style={[styles.flex, { backgroundColor: palette.background, paddingTop: headerInset }]}>
      <View style={[styles.statusBar, { borderColor: palette.hair, backgroundColor: palette.surface }]}>
        <Text
          style={[styles.status, Tabular, { color: palette.textSecondary }]}
          accessibilityLabel={`Item ${number} of ${TMUA_LOGIC_ITEM_COUNT}, ${run.correct} right`}>
          {`${number}/${TMUA_LOGIC_ITEM_COUNT} · ${run.correct} right`}
        </Text>
        <Text
          style={[styles.clock, { color: palette.text }]}
          accessibilityRole="timer"
          accessibilityLabel={`Time left ${formatClock(remaining)}`}>
          {formatClock(remaining)}
        </Text>
      </View>
      <View style={[styles.track, { backgroundColor: palette.muted }]}>
        <View style={[styles.track, { backgroundColor: palette.tint, width: `${fraction * 100}%` }]} />
      </View>

      <ScrollView
        ref={scroll}
        style={styles.flex}
        contentContainerStyle={styles.playContent}
        contentInsetAdjustmentBehavior="automatic">
        {exam ? (
          <View style={styles.examBanner} accessibilityRole="text">
            <Kicker color={departures > 0 ? palette.warning : palette.textSecondary}>Exam conditions</Kicker>
            <Text style={[styles.note, { color: departures > 0 ? palette.warning : palette.textSecondary }]}>
              {departureBadge(departures)}
            </Text>
          </View>
        ) : null}

        {item ? (
          <>
            <Kicker color={palette.tint}>{topicLabel(item.topic)}</Kicker>
            <Statements item={item} />
            <Options item={item} picked={run.picked} onPick={onPick} />
            <View style={styles.playFooter}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Skip this item"
                accessibilityState={{ disabled: run.picked !== null }}
                disabled={run.picked !== null}
                onPress={onSkip}
                hitSlop={12}
                style={({ pressed }) => [
                  styles.skip,
                  { backgroundColor: palette.raised },
                  run.picked !== null && { opacity: 0.5 },
                  pressed && { transform: [{ scale: 0.97 }] },
                ]}>
                <Text style={[styles.skipLabel, { color: palette.text }]}>Skip</Text>
              </Pressable>
              <Text style={[styles.note, Tabular, { color: palette.textSecondary }]}>
                {resultLine(run.wrong, run.skipped)}
              </Text>
            </View>
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

function Finished({
  run,
  result,
  siteLine,
  onAgain,
  onSettings,
}: {
  run: RunState;
  result: Result;
  siteLine: string | null;
  onAgain: () => void;
  onSettings: () => void;
}) {
  const palette = usePalette();
  const bestLine = result.focused
    ? 'Focused practice: not counted toward your best.'
    : result.newBest
      ? 'New personal best'
      : result.best !== null
        ? `Your best: ${result.best}/${TMUA_LOGIC_ITEM_COUNT}`
        : 'No score this time';
  return (
    <>
      <Card style={styles.result}>
        <Kicker>{result.timedOut ? 'Time' : 'Score'}</Kicker>
        <Text
          style={[styles.bigScore, Tabular, { color: palette.text }]}
          accessibilityLabel={`${run.correct} out of ${TMUA_LOGIC_ITEM_COUNT}`}>
          {run.correct}
          <Text style={[styles.outOf, { color: palette.textSecondary }]}>{`/${TMUA_LOGIC_ITEM_COUNT}`}</Text>
        </Text>
        <Text style={[styles.note, Tabular, { color: palette.textSecondary }]}>
          {resultLine(run.wrong, run.skipped)}
        </Text>
        <Text style={[styles.body, { color: result.newBest ? palette.success : palette.textSecondary }]}>
          {bestLine}
        </Text>
        {siteLine ? <Text style={[styles.note, { color: palette.textSecondary }]}>{siteLine}</Text> : null}
        {result.extra > 0 ? (
          <Text style={[styles.note, { color: palette.textSecondary }]}>
            {`${result.extra}% extra time, kept apart from your standard best.`}
          </Text>
        ) : null}
        <View style={styles.actions}>
          <Button label="Again" onPress={onAgain} />
          <Button label="Change settings" variant="secondary" onPress={onSettings} />
        </View>
      </Card>

      {result.exam ? (
        <Card style={styles.gapSmall}>
          <Kicker color={palette.tint}>Exam conditions</Kicker>
          <Text style={[styles.body, { color: palette.text }]}>{departureText(result.departures)}</Text>
          {result.gap ? <Text style={[styles.body, { color: palette.textSecondary }]}>{result.gap}</Text> : null}
        </Card>
      ) : null}

      {run.review.length > 0 ? (
        <>
          <SectionHeader title="Missed" count={run.review.length} />
          {run.review.map((entry, index) => (
            <Card key={index} style={styles.gapSmall}>
              <Kicker>{topicLabel(entry.item.topic)}</Kicker>
              <Statements item={entry.item} small />
              <Text style={[styles.small, styles.strong, { color: palette.success }]}>{`${entry.item.answer}.`}</Text>
              <Text style={[styles.small, { color: entry.picked == null ? palette.textSecondary : palette.danger }]}>
                {reviewVerdict(entry.picked)}
              </Text>
              <Text style={[styles.small, { color: palette.textSecondary }]}>{entry.item.explanation}</Text>
            </Card>
          ))}
        </>
      ) : run.correct === TMUA_LOGIC_ITEM_COUNT ? (
        <Card>
          <Text style={[styles.body, { color: palette.text }]}>Every item right. Nothing to review.</Text>
        </Card>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  gap: {
    gap: Spacing.four,
  },
  gapSmall: {
    gap: Spacing.two,
  },
  lead: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '600',
  },
  body: {
    fontSize: 15,
    lineHeight: 21,
  },
  small: {
    fontSize: 14,
    lineHeight: 20,
  },
  strong: {
    fontWeight: '700',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
  },
  fine: {
    fontSize: 12,
    lineHeight: 17,
  },
  convention: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  status: {
    fontSize: 15,
    fontWeight: '600',
  },
  clock: {
    fontFamily: MonoFont,
    fontSize: 24,
    fontWeight: '700',
  },
  track: {
    height: 3,
  },
  playContent: {
    padding: Spacing.four,
    paddingBottom: Spacing.six,
    gap: Spacing.four,
  },
  examBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  playFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  skip: {
    minHeight: 44,
    minWidth: 88,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.pill,
  },
  skipLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  result: {
    alignItems: 'center',
    gap: Spacing.one,
  },
  bigScore: {
    fontSize: 64,
    lineHeight: 72,
    fontWeight: '700',
  },
  outOf: {
    fontSize: 24,
    fontWeight: '600',
  },
  actions: {
    alignSelf: 'stretch',
    gap: Spacing.two,
    marginTop: Spacing.three,
  },
});
