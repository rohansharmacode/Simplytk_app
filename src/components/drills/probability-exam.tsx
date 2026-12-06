import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';

import { ToggleRow } from '@/components/community';
import { Text } from '@/components/text';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { getBestScore } from '@/lib/best-scores';
import {
  countDepartures,
  departureText,
  examGapText,
  MAX_DISTRACTION_EVENTS,
  type DistractionEvent,
} from '@/lib/drills/site/exam-conditions';

/**
 * Exam conditions for the native Probability (Hard) and Logical Statements drills, after the
 * site's use-exam-conditions.ts. A phone has no tabs or full screen to leave, so what is
 * logged is leaving the app: going to the background, or the app losing focus (Control
 * Centre, a call). The site folds a blur and the hidden tab that follows into one
 * departure, and the same count folds inactive then background here.
 */
export function useExamLog() {
  const events = useRef<DistractionEvent[]>([]);
  const startedAt = useRef(0);
  const armed = useRef(false);
  const [departures, setDepartures] = useState(0);

  const arm = useCallback(() => {
    events.current = [];
    startedAt.current = Date.now();
    armed.current = true;
    setDepartures(0);
  }, []);

  const disarm = useCallback(() => {
    armed.current = false;
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (!armed.current || events.current.length >= MAX_DISTRACTION_EVENTS) return;
      if (state !== 'background' && state !== 'inactive') return;
      events.current.push({ type: state === 'background' ? 'hidden' : 'blur', t: Date.now() - startedAt.current });
      setDepartures(countDepartures(events.current));
    });
    return () => {
      armed.current = false;
      subscription.remove();
    };
  }, []);

  return { departures, arm, disarm };
}

/** The switch on the setup screen. */
export function ExamToggle({ value, onChange }: { value: boolean; onChange: (value: boolean) => void }) {
  return (
    <ToggleRow
      title="Exam conditions"
      subtitle="Every time you leave the app during the run is counted and shown at the end. Exam bests are kept apart."
      value={value}
      onChange={onChange}
    />
  );
}

/** The line over a run under exam conditions, with the departure count. */
export function ExamBanner({ departures }: { departures: number }) {
  const palette = usePalette();
  const color = departures > 0 ? palette.warning : palette.textSecondary;
  return (
    <View style={styles.banner} accessibilityRole="text" accessibilityLiveRegion="polite">
      <Text style={[styles.small, { color }]}>Exam conditions</Text>
      <Text style={[styles.small, styles.strong, { color }]}>
        {departures === 0 ? 'Still in the app' : `Left the app ${departures} time${departures === 1 ? '' : 's'}`}
      </Text>
    </View>
  );
}

/** Under a finished exam run: how many times they left, and closed-book against open-book bests. */
export function ExamResult({ slug, departures }: { slug: string; departures: number }) {
  const palette = usePalette();
  const gap = examGapText({
    examBest: getBestScore(slug, 'exam'),
    openBest: getBestScore(slug, 'best'),
    examRuns: 0,
    openRuns: 0,
  });
  return (
    <View style={styles.result}>
      <Text style={[styles.title, { color: palette.text }]}>Exam conditions</Text>
      <Text style={[styles.small, { color: palette.textSecondary }]}>{departureText(departures)}</Text>
      {gap ? <Text style={[styles.small, { color: palette.textSecondary }]}>{gap}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
  },
  small: {
    fontSize: 13,
    lineHeight: 18,
  },
  strong: {
    fontWeight: '600',
  },
  result: {
    alignSelf: 'stretch',
    gap: Spacing.one,
    marginTop: Spacing.three,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
  },
});
