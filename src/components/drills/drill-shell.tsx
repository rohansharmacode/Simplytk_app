import { useCallback, useEffect, useEffectEvent, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ResultCard } from '@/components/drills/result-card';
import { Text } from '@/components/text';
import { Button, Kicker } from '@/components/ui';
import { MonoFont, Radius, Readable, Spacing, Type } from '@/constants/theme';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { usePalette } from '@/hooks/use-palette';
import { useHeaderInset } from '@/hooks/use-header-inset';
import { useDrillSession, useSiteScore } from '@/hooks/use-site-score';
import { getBestScore, recordScore } from '@/lib/best-scores';
import {
  createRunLog,
  OFFLINE_RUN_LINE,
  SIGNED_OUT_LINE,
  UNRANKED_SETUP_LINE,
  type DrillSessionRequest,
} from '@/lib/drills/ranked';
import { useSession } from '@/lib/session';
import { hapticFinished } from '@/lib/haptics';

type Phase = 'ready' | 'playing' | 'done';

type Result = { seconds: number; score: number; best: number | null; newBest: boolean; summary?: string };

export type DrillRun = {
  /** Count one point towards this run's score. */
  addPoint: () => void;
  /** Take a point off, for drills where a wrong answer costs one. A run never ends below 0. */
  losePoint: () => void;
  /**
   * The problems simplytk.com issued for this run, to be played in order, or null for a
   * practice run on the drill's own problems.
   */
  problems: unknown[] | null;
  /**
   * Record an answer to problem `index` (a wrong pick too, where the drill counts those).
   * False when it came too soon after the one before for the site to accept: the drill
   * holds it back and does nothing, as the site's pages do. Always true in practice runs.
   */
  answer: (index: number, value: string) => boolean;
  /** How long until a held-back answer can be recorded, in ms. */
  answerWaitMs: () => number;
};

/** How a drill's runs reach simplytk.com (src/lib/drills/ranked.ts). */
export type DrillSite = {
  /** The site's game key. */
  game: string;
  /**
   * A verified drill: the session to ask for at this length, or null when the site doesn't
   * play this length (the run stays on the phone).
   */
  session?: (duration: number) => DrillSessionRequest | null;
  /** Whether the drill can draw every problem the site issued; a run it can't is practice. */
  playable?: (problems: unknown[]) => boolean;
  /** A score-only drill: whether a run at this length is the site's game. All are by default. */
  submits?: (duration: number) => boolean;
};

type Props = {
  slug: string;
  intro: string;
  rules: string[];
  durations: readonly number[];
  defaultDuration: number;
  /** A line under the final score, from the run's right and wrong answers. */
  summary?: (right: number, wrong: number) => string;
  /** Save runs on simplytk.com when signed in. Without it runs are practice on the phone. */
  site?: DrillSite;
  /** The game board, shown while a run is playing. Remounted for every run. */
  children: (run: DrillRun) => ReactNode;
};

function formatClock(seconds: number) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/**
 * The frame every native drill shares: pick a time, play against the clock, see the score
 * against your best. The best is kept on the device (src/lib/best-scores.ts); with `site`, a
 * signed-in run is also saved on simplytk.com (src/lib/drills/ranked.ts).
 */
export function DrillShell({ slug, intro, rules, durations, defaultDuration, summary, site, children }: Props) {
  const palette = usePalette();
  const headerInset = useHeaderInset();
  const [phase, setPhase] = useState<Phase>('ready');
  // Back mid-run asks first; the run's score would be thrown away.
  useLeaveGuard(phase === 'playing');
  const [duration, setDuration] = useState(defaultDuration);
  const [right, setRight] = useState(0);
  const [wrong, setWrong] = useState(0);
  const score = right - wrong;
  const [remaining, setRemaining] = useState(defaultDuration);
  const [run, setRun] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [endsAt, setEndsAt] = useState(0);
  const variant = `${duration}s`;
  // Read on every render, so it follows the selected time and a new best shows at once.
  const best = getBestScore(slug, variant);
  const signedIn = !!useSession();
  const siteScore = useSiteScore();
  const sessionRequest = site?.session?.(duration) ?? null;
  const takeSession = useDrillSession(sessionRequest);
  // This run's session and the answers recorded against it.
  const [log, setLog] = useState(() => createRunLog(null, 0));

  const start = () => {
    const taken = sessionRequest ? takeSession() : null;
    const session = taken && (site?.playable?.(taken.problems) ?? true) ? taken : null;
    const now = Date.now();
    setLog(createRunLog(session, now));
    setRight(0);
    setWrong(0);
    setRemaining(duration);
    setEndsAt(now + duration * 1000);
    setRun((n) => n + 1);
    setPhase('playing');
  };

  // The clock is read every 200 ms, so a tap can land after time is up but before the run
  // ends on screen. It doesn't count.
  const addPoint = useCallback(() => {
    if (Date.now() < endsAt) setRight((n) => n + 1);
  }, [endsAt]);
  const losePoint = useCallback(() => {
    if (Date.now() < endsAt) setWrong((n) => n + 1);
  }, [endsAt]);
  // An answer after time is up isn't counted on the phone, so it isn't sent either.
  const answer = useCallback((index: number, value: string) => Date.now() < endsAt && log.record(index, value), [log, endsAt]);
  const waitMs = useCallback(() => log.waitMs(), [log]);

  /** Posts the run, or says why it stays on the phone. */
  const postRun = (final: number) => {
    if (!site) return;
    if (site.session) {
      if (log.session) siteScore.submitAnswers(site.game, log.session.sessionId, log.answers());
      else if (!sessionRequest) siteScore.keepLocal(UNRANKED_SETUP_LINE);
      else siteScore.keepLocal(signedIn ? OFFLINE_RUN_LINE : SIGNED_OUT_LINE);
    } else if (site.submits?.(duration) ?? true) {
      siteScore.submitScore(site.game, final);
    } else {
      siteScore.keepLocal(UNRANKED_SETUP_LINE);
    }
  };

  // An effect event, so the timer sees the latest score without restarting on every point.
  const finish = useEffectEvent(() => {
    const final = Math.max(0, score);
    const newBest = recordScore(slug, variant, final);
    postRun(final);
    setResult({
      seconds: duration,
      score: final,
      best: getBestScore(slug, variant),
      newBest,
      summary: summary?.(right, wrong),
    });
    hapticFinished();
    setPhase('done');
  });

  useEffect(() => {
    if (phase !== 'playing') return;
    const timer = setInterval(() => {
      const left = (endsAt - Date.now()) / 1000;
      setRemaining(left);
      if (left <= 0) {
        clearInterval(timer);
        finish();
      }
    }, 200);
    return () => clearInterval(timer);
  }, [phase, endsAt]);

  if (phase === 'playing') {
    const fraction = Math.max(0, Math.min(1, remaining / duration));
    return (
      <View style={[styles.flex, { backgroundColor: palette.background, paddingTop: headerInset }]}>
        <View style={[styles.statusBar, { borderColor: palette.border, backgroundColor: palette.surface }]}>
          <Text style={[styles.status, styles.clock, { color: palette.text }]} accessibilityLabel={`Time left ${formatClock(remaining)}`}>
            {formatClock(remaining)}
          </Text>
          <Text style={[styles.status, { color: palette.text }]} accessibilityLabel={`Score ${score}`}>
            {score}
          </Text>
        </View>
        <View style={[styles.track, { backgroundColor: palette.muted }]}>
          <View
            style={[styles.progress, { backgroundColor: palette.tint, width: `${fraction * 100}%` }]}
          />
        </View>
        <View key={run} style={[styles.flex, Readable]}>
          {children({ addPoint, losePoint, problems: log.session?.problems ?? null, answer, answerWaitMs: waitMs })}
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={[styles.content, Readable]}
      contentInsetAdjustmentBehavior="automatic">
      {phase === 'done' && result ? (
        <ResultCard
          caption={`${formatClock(result.seconds)} run`}
          value={result.score}
          lines={[result.summary, site ? (siteScore.line ?? undefined) : undefined]}
          best={result.best !== null ? `Your best: ${result.best}` : 'No score this time'}
          newBest={result.newBest}
        />
      ) : (
        <View style={styles.intro}>
          <Text style={[styles.body, { color: palette.text }]}>{intro}</Text>
          {rules.map((rule) => (
            <View key={rule} style={styles.rule}>
              <Text style={[styles.body, { color: palette.tint }]}>•</Text>
              <Text style={[styles.body, styles.flex, { color: palette.textSecondary }]}>{rule}</Text>
            </View>
          ))}
        </View>
      )}

      <View style={styles.section}>
        {durations.length > 1 ? (
          <>
            <Kicker>Time</Kicker>
            <View style={styles.chips} accessibilityRole="radiogroup">
              {durations.map((seconds) => {
                const selected = seconds === duration;
                return (
                  <Pressable
                    key={seconds}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    onPress={() => setDuration(seconds)}
                    style={[
                      styles.chip,
                      { borderColor: selected ? palette.tint : palette.border },
                      selected && { backgroundColor: palette.tint },
                    ]}>
                    <Text style={[styles.chipLabel, { color: selected ? palette.onTint : palette.text }]}>
                      {seconds < 60 ? `${seconds}s` : `${seconds / 60} min`}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : null}
        <Text style={[styles.note, { color: palette.textSecondary }]}>
          {best !== null ? `Your best at this length: ${best}` : 'No score at this length yet'}
        </Text>
      </View>

      <Button label={phase === 'done' ? 'Play again' : 'Start'} onPress={start} />

      <Text style={[styles.note, { color: palette.textSecondary }]}>
        {!site
          ? 'Practice run: your best is saved on this phone. Ranked runs and leaderboards are on simplytk.com for now.'
          : signedIn
            ? 'Your runs count on simplytk.com, as they do on the site. Your best is kept on this phone too.'
            : 'Sign in to count your runs on simplytk.com. Until then your best is saved on this phone.'}
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    padding: Spacing.four,
    paddingBottom: Spacing.six,
    gap: Spacing.five,
  },
  intro: {
    gap: Spacing.two,
  },
  rule: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  body: {
    ...Type.callout,
  },
  note: {
    ...Type.footnote,
  },
  section: {
    gap: Spacing.two,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  chip: {
    minWidth: 72,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    borderRadius: Radius.button,
    borderWidth: 1,
  },
  chipLabel: {
    ...Type.subhead,
    fontWeight: '600',
  },
  statusBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  status: {
    ...Type.title3,
    fontVariant: ['tabular-nums'],
  },
  clock: {
    fontFamily: MonoFont,
  },
  track: {
    height: 3,
  },
  progress: {
    height: 3,
  },
});
