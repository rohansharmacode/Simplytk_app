import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Button, Card, Kicker } from '@/components/ui';
import { MonoFont, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { getBestScore, recordScore } from '@/lib/best-scores';
import { hapticFinished } from '@/lib/haptics';
import {
  clockText,
  endSection,
  endSitting,
  secondsLeft,
  startSection,
  startSitting,
  tickSitting,
  type SittingClock,
  type SittingPlan,
} from '@/lib/sitting';

/** What a board gets while its section runs. */
export type SittingControls<P> = {
  /** The section on screen, counted from 0. */
  section: number;
  secondsLeft: number;
  /** Ends this section early, e.g. after its last question. */
  endSection: () => void;
  /** Ends the whole sitting at once: handing the paper in. */
  finish: () => void;
  /** Records into the paper: an answer, a tally, the question on screen. */
  update: (change: (paper: P) => void) => void;
};

export type SittingResult = {
  score: number;
  max: number;
  /** The line under the score. */
  detail: string;
};

type Props<P> = {
  /** The best-score key, the drill's path on simplytk.com. */
  slug: string;
  /** Kept apart in the bests, e.g. one SIG paper from another. */
  variant?: string;
  intro: string;
  /** The parts of the sitting, as a list on the start screen: "1. Situational judgement", "12 scenarios". */
  parts: { label: string; detail: string }[];
  rules: string[];
  plan: SittingPlan;
  /** The brief shown before a section, when the plan has briefs. */
  brief?: (section: number) => { title: string; body: string };
  /** Draws a fresh paper for a sitting. */
  build: () => P;
  /** Called when a section ends, by its clock or early, so the board can record what it never reached. */
  onSectionEnd?: (paper: P, section: number) => void;
  /** The board for the running section. Remounted for every section of every sitting. */
  board: (paper: P, controls: SittingControls<P>) => ReactNode;
  result: (paper: P) => SittingResult;
  /** Everything worth another look, under the score. */
  review?: (paper: P) => ReactNode;
  /** Shown under the start button, e.g. a choice of paper. */
  footer?: ReactNode;
};

/** Under this many seconds the clock turns red. */
const LOW_SECONDS = 60;

/**
 * One runner for every timed sitting (Wonderlic-style, Capp-style, EY-style, SIG-style,
 * Maven-style): the start screen, each section's brief and clock, the board, and the score
 * with its review. The clock is src/lib/sitting.ts; sittings are practice runs whose best is
 * kept on the phone (src/lib/best-scores.ts), like the other native drills.
 */
export function SittingRunner<P>({
  slug,
  variant = 'best',
  intro,
  parts,
  rules,
  plan,
  brief,
  build,
  onSectionEnd,
  board,
  result,
  review,
  footer,
}: Props<P>) {
  const palette = usePalette();
  const [clock, setClock] = useState<SittingClock>({ phase: 'ready' });
  const [now, setNow] = useState(() => Date.now());
  const [run, setRun] = useState(0);
  const [outcome, setOutcome] = useState<(SittingResult & { newBest: boolean; best: number | null }) | null>(null);
  // The paper is one mutable object for the whole sitting: the state for rendering it, the
  // ref for the clock's callbacks.
  const [paper, setPaper] = useState<P | null>(null);
  const paperRef = useRef<P | null>(null);
  const clockRef = useRef<SittingClock>(clock);
  const best = getBestScore(slug, variant);

  // The latest callbacks, so the ticking effect never restarts on a render.
  const latest = useRef({ onSectionEnd, result, slug, variant, plan });
  useLayoutEffect(() => {
    latest.current = { onSectionEnd, result, slug, variant, plan };
  });

  const apply = useCallback((next: SittingClock) => {
    clockRef.current = next;
    setClock(next);
    setNow(Date.now());
    if (next.phase !== 'done' || !paperRef.current) return;
    const { result: score, slug: key, variant: kept } = latest.current;
    const final = score(paperRef.current);
    const newBest = recordScore(key, kept, final.score);
    setOutcome({ ...final, newBest, best: getBestScore(key, kept) });
    hapticFinished();
  }, []);

  const start = () => {
    const fresh = build();
    paperRef.current = fresh;
    setPaper(fresh);
    setOutcome(null);
    setRun((n) => n + 1);
    apply(startSitting(plan, Date.now()));
  };

  const closeSection = useCallback(() => {
    const current = clockRef.current;
    if (current.phase !== 'running' || !paperRef.current) return;
    latest.current.onSectionEnd?.(paperRef.current, current.section);
    apply(endSection(current, latest.current.plan, Date.now()));
  }, [apply]);

  const finish = useCallback(() => {
    if (clockRef.current.phase === 'done' || clockRef.current.phase === 'ready') return;
    apply(endSitting());
  }, [apply]);

  const update = useCallback((change: (paper: P) => void) => {
    if (paperRef.current && clockRef.current.phase === 'running') change(paperRef.current);
  }, []);

  const ticking = clock.phase === 'brief' || clock.phase === 'running';
  useEffect(() => {
    if (!ticking) return;
    const timer = setInterval(() => {
      const at = Date.now();
      const { clock: next, ended } = tickSitting(clockRef.current, latest.current.plan, at);
      if (next === clockRef.current) {
        // Redrawn once a second, when the clock's figure changes, not on every tick.
        setNow((then) => (secondsLeft(next, then) === secondsLeft(next, at) ? then : at));
        return;
      }
      if (ended !== null && paperRef.current) latest.current.onSectionEnd?.(paperRef.current, ended);
      apply(next);
    }, 250);
    return () => clearInterval(timer);
  }, [ticking, apply]);

  const left = secondsLeft(clock, now);
  const multi = plan.sections.length > 1;

  if (clock.phase === 'brief') {
    const section = plan.sections[clock.section];
    const words = brief?.(clock.section);
    return (
      <ScrollView style={{ backgroundColor: palette.background }} contentContainerStyle={styles.content} contentInsetAdjustmentBehavior="automatic">
        <Card>
          <Kicker>
            Section {clock.section + 1} of {plan.sections.length}
          </Kicker>
          <Text accessibilityRole="header" style={[styles.heading, { color: palette.text }]}>
            {words?.title ?? section.label}
          </Text>
          {words?.body ? <Text style={[styles.body, { color: palette.textSecondary }]}>{words.body}</Text> : null}
          <Text
            style={[styles.body, Tabular, { color: palette.textSecondary }]}
            accessibilityLiveRegion="polite">
            Starts in {left}s.
          </Text>
          <Button label="Start now" onPress={() => apply(startSection(clockRef.current, plan, Date.now()))} />
        </Card>
      </ScrollView>
    );
  }

  if (clock.phase === 'running' && paper) {
    const section = plan.sections[clock.section];
    const fraction = Math.max(0, Math.min(1, left / section.seconds));
    const low = left <= LOW_SECONDS;
    return (
      <View style={[styles.flex, { backgroundColor: palette.background }]}>
        <View style={[styles.statusBar, { borderColor: palette.hair, backgroundColor: palette.surface }]}>
          <Text numberOfLines={1} style={[styles.statusLabel, { color: palette.textSecondary }]}>
            {multi ? `${clock.section + 1}. ${section.label}` : section.label}
          </Text>
          <Text
            accessibilityLabel={`Time left, ${clockText(left)}`}
            style={[styles.clock, { color: low ? palette.danger : palette.text }]}>
            {clockText(left)}
          </Text>
        </View>
        <View style={[styles.track, { backgroundColor: palette.muted }]}>
          <View style={[styles.track, { backgroundColor: low ? palette.danger : palette.tint, width: `${fraction * 100}%` }]} />
        </View>
        <ScrollView
          key={`${run}-${clock.section}`}
          style={styles.flex}
          contentContainerStyle={styles.board}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets>
          <BoardHost
            render={board}
            paper={paper}
            controls={{ section: clock.section, secondsLeft: left, endSection: closeSection, finish, update }}
          />
        </ScrollView>
      </View>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic">
      {clock.phase === 'done' && outcome ? (
        <Card style={styles.result}>
          <Kicker>Score</Kicker>
          <Text style={[styles.bigScore, Tabular, { color: palette.text }]} accessibilityLabel={`Score ${outcome.score} out of ${outcome.max}`}>
            {outcome.score}
            <Text style={[styles.outOf, { color: palette.textSecondary }]}>/{outcome.max}</Text>
          </Text>
          <Text style={[styles.body, styles.centered, { color: palette.textSecondary }]}>{outcome.detail}</Text>
          <Text style={[styles.note, { color: outcome.newBest ? palette.success : palette.textSecondary }]}>
            {outcome.newBest ? 'New personal best' : outcome.best !== null ? `Your best: ${outcome.best}` : 'No score this time'}
          </Text>
        </Card>
      ) : (
        <View style={styles.intro}>
          <Text style={[styles.body, { color: palette.text }]}>{intro}</Text>
          <Card style={styles.parts}>
            {parts.map((part, index) => (
              <View key={part.label} style={[styles.part, index > 0 && { borderTopColor: palette.hair, borderTopWidth: StyleSheet.hairlineWidth }]}>
                <Text style={[styles.partLabel, { color: palette.text }]}>{part.label}</Text>
                <Text style={[styles.partDetail, Tabular, { color: palette.textSecondary }]}>{part.detail}</Text>
              </View>
            ))}
          </Card>
          {rules.map((rule) => (
            <View key={rule} style={styles.rule}>
              <Text style={[styles.body, { color: palette.tint }]}>•</Text>
              <Text style={[styles.body, styles.flex, { color: palette.textSecondary }]}>{rule}</Text>
            </View>
          ))}
        </View>
      )}

      <View style={styles.startBlock}>
        <Button label={clock.phase === 'done' ? 'Sit it again' : 'Start'} onPress={start} />
        {clock.phase !== 'done' ? (
          <Text style={[styles.note, { color: palette.textSecondary }]}>
            {best !== null ? `Your best: ${best}` : 'No score yet'}. Practice sitting: your best is saved on this phone.
          </Text>
        ) : null}
        {footer}
      </View>

      {clock.phase === 'done' && paper && review ? review(paper) : null}
    </ScrollView>
  );
}

/** Draws a board as its own component, so its callbacks are only ever called from its events. */
function BoardHost<P>({
  render,
  paper,
  controls,
}: {
  render: (paper: P, controls: SittingControls<P>) => ReactNode;
  paper: P;
  controls: SittingControls<P>;
}) {
  return render(paper, controls);
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    padding: Spacing.four,
    paddingBottom: Spacing.six * 2,
    gap: Spacing.five,
  },
  board: {
    padding: Spacing.four,
    paddingBottom: Spacing.six * 2,
    gap: Spacing.four,
  },
  intro: { gap: Spacing.three },
  heading: { fontSize: 22, lineHeight: 28, fontWeight: '700', letterSpacing: -0.4 },
  body: { fontSize: 16, lineHeight: 22 },
  note: { fontSize: 13, lineHeight: 18, textAlign: 'center' },
  centered: { textAlign: 'center' },
  rule: { flexDirection: 'row', gap: Spacing.two },
  parts: { paddingVertical: Spacing.one, gap: 0 },
  part: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: Spacing.three,
    paddingVertical: Spacing.three,
  },
  partLabel: { fontSize: 15, fontWeight: '600', flexShrink: 1 },
  partDetail: { fontSize: 14 },
  startBlock: { gap: Spacing.three },
  result: { alignItems: 'center', paddingVertical: Spacing.five, gap: Spacing.two },
  bigScore: { fontSize: 64, lineHeight: 72, fontWeight: '700' },
  outOf: { fontSize: 24, fontWeight: '500' },
  statusBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  statusLabel: { fontSize: 14, fontWeight: '600', flexShrink: 1 },
  clock: { fontFamily: MonoFont, fontSize: 22, fontWeight: '700' },
  track: { height: 3 },
});
