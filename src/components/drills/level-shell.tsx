import { useCallback, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ResultCard } from '@/components/drills/result-card';
import { Text } from '@/components/text';
import { Button } from '@/components/ui';
import { Readable, Spacing, Tabular, Type } from '@/constants/theme';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { usePalette } from '@/hooks/use-palette';
import { useSiteScore } from '@/hooks/use-site-score';
import { getBestScore, recordScore } from '@/lib/best-scores';
import { hapticFinished } from '@/lib/haptics';
import { useSession } from '@/lib/session';

type Phase = 'ready' | 'playing' | 'done';

export type LevelResult = {
  /** The number shown as the result. */
  value: number;
  /** The score kept as a best, or null when this run doesn't count. Defaults to `value` above 0. */
  saved?: number | null;
  /** The line under the result: the run's detail and the site's benchmark. */
  detail: string;
};

export type LevelRun = {
  /** End the run and show its result. */
  finish: (result: LevelResult) => void;
};

type Props = {
  slug: string;
  intro: string;
  rules: string[];
  /** The caption over the result, like "Level reached". */
  resultLabel: string;
  /** A unit after scores, like "ms". */
  unit?: string;
  /** For times: a lower score is a better one. */
  lowerIsBetter?: boolean;
  /**
   * The site's game key, to save a signed-in run's saved score on simplytk.com as the drill
   * page does. Without it runs are practice on the phone.
   */
  siteGame?: string;
  /** The game board, shown while a run is playing. Remounted for every run. */
  children: (run: LevelRun) => ReactNode;
};

const VARIANT = 'best';

/**
 * The frame the level games share (Chimp Test, Sequence Memory, Visual Memory, Memory
 * Digits, Reaction Time): no clock, the run goes on until the game ends it, then the
 * result shows against your best. The best is kept on the device; with `siteGame`, a signed-in
 * run is also saved on simplytk.com.
 */
export function LevelShell({ slug, intro, rules, resultLabel, unit, lowerIsBetter = false, siteGame, children }: Props) {
  const palette = usePalette();
  const [phase, setPhase] = useState<Phase>('ready');
  // Back mid-run asks first; the run's score would be thrown away.
  useLeaveGuard(phase === 'playing');
  const [run, setRun] = useState(0);
  const [result, setResult] = useState<(LevelResult & { newBest: boolean }) | null>(null);
  const best = getBestScore(slug, VARIANT);
  const signedIn = !!useSession();
  const withUnitFormat = useCallback((value: number) => (unit ? `${value} ${unit}` : String(value)), [unit]);
  const site = useSiteScore(withUnitFormat);
  const { submitScore, keepLocal } = site;
  const withUnit = (value: number) => (unit ? `${value} ${unit}` : String(value));

  const start = () => {
    setRun((n) => n + 1);
    setPhase('playing');
  };

  const finish = useCallback(
    (outcome: LevelResult) => {
      const saved = outcome.saved === undefined ? (outcome.value > 0 ? outcome.value : null) : outcome.saved;
      const newBest = saved !== null && recordScore(slug, VARIANT, saved, lowerIsBetter);
      // The site saves the same score the drill page would, and nothing for a run it wouldn't.
      if (siteGame) {
        if (saved !== null) submitScore(siteGame, saved);
        else keepLocal(null);
      }
      setResult({ ...outcome, newBest });
      // The game already buzzed for the miss that ended it; a second, opposite buzz on top
      // read as a contradiction. Only a new best earns its own.
      if (newBest) hapticFinished();
      setPhase('done');
    },
    [slug, lowerIsBetter, siteGame, submitScore, keepLocal],
  );

  if (phase === 'playing') {
    return (
      <ScrollView
        key={run}
        style={{ backgroundColor: palette.background }}
        contentContainerStyle={Readable}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled">
        {children({ finish })}
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={[styles.content, Readable]}
      contentInsetAdjustmentBehavior="automatic">
      {phase === 'done' && result ? (
        <ResultCard
          caption={resultLabel}
          value={result.value}
          suffix={unit}
          lines={[result.detail, siteGame ? (site.line ?? undefined) : undefined]}
          best={best !== null ? `Your best: ${withUnit(best)}` : 'No score this time'}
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
          <Text style={[styles.note, { color: palette.textSecondary }]}>
            {best !== null ? `Your best: ${withUnit(best)}` : 'No score yet'}
          </Text>
        </View>
      )}

      <Button label={phase === 'done' ? 'Play again' : 'Start'} onPress={start} />

      <Text style={[styles.note, { color: palette.textSecondary }]}>
        {!siteGame
          ? 'Practice run: your best is saved on this phone. Ranked runs and leaderboards are on simplytk.com for now.'
          : signedIn
            ? 'Your runs count on simplytk.com, as they do on the site. Your best is kept on this phone too.'
            : 'Sign in to count your runs on simplytk.com. Until then your best is saved on this phone.'}
      </Text>
    </ScrollView>
  );
}

/** The line over a level game's board: a big number, then small labels. */
export function LevelStatus({ value, label, children }: { value: string | number; label: string; children?: ReactNode }) {
  const palette = usePalette();
  return (
    <View style={styles.status} accessibilityLiveRegion="polite">
      <Text style={[styles.statusValue, { color: palette.text }]} accessibilityLabel={`${label} ${value}`}>
        {value}
      </Text>
      {children}
    </View>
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
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.four,
    paddingVertical: Spacing.four,
  },
  statusValue: {
    ...Type.title1,
    ...Tabular,
  },
});
