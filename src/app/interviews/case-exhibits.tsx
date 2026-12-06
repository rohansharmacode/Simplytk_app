import { useFocusEffect } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { OptionButton, SiteLink } from '@/components/interviews';
import { ExhibitTable } from '@/components/tools/case-exhibit';
import { Text } from '@/components/text';
import { Button, Card, Kicker, Screen, Segmented, Title } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { useQuestionClock } from '@/hooks/use-countdown';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { usePalette } from '@/hooks/use-palette';
import { useSiteScore } from '@/hooks/use-site-score';
import { getBestScore, recordScore } from '@/lib/best-scores';
import { SITE_GAMES, UNRANKED_SETUP_LINE } from '@/lib/drills/ranked';
import { hapticCorrect, hapticFinished, hapticWrong } from '@/lib/haptics';
import { CASE_EXHIBIT_SECOND_CHOICES, isRankedCaseExhibits, optionLetter } from '@/lib/interviews/case-drills';
import {
  CASE_EXHIBIT_QUESTIONS,
  CASE_EXHIBIT_SECONDS,
  CASE_EXHIBITS,
  drawCaseExhibits,
  EXHIBIT_SKILL_LABELS,
  type CaseExhibit,
} from '@/lib/interviews/case-exhibits';
import { hideSplash } from '@/lib/splash';

type Phase = 'setup' | 'answering' | 'revealed' | 'finished';

const SLUG = 'case-exhibits';

/** simplytk.com/case-exhibits: compute the number, name the so-what, pick the next step. */
export default function CaseExhibitsScreen() {
  const palette = usePalette();
  useFocusEffect(hideSplash);

  const [phase, setPhase] = useState<Phase>('setup');
  useLeaveGuard(phase === 'answering' || phase === 'revealed');
  const [seconds, setSeconds] = useState<number>(CASE_EXHIBIT_SECONDS);
  const [exhibits, setExhibits] = useState<CaseExhibit[]>([]);
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [newBest, setNewBest] = useState(false);
  const clock = useQuestionClock(() => reveal(null));

  const ranked = isRankedCaseExhibits(seconds);
  const site = useSiteScore();
  const variant = `${seconds}s`;
  const best = getBestScore(SLUG, variant);
  const exhibit = exhibits[index];

  // One finish per run: a second tap on the last Next before the re-render must not post the score twice.
  const finishedRef = useRef(false);

  const start = () => {
    finishedRef.current = false;
    setExhibits(drawCaseExhibits(CASE_EXHIBIT_QUESTIONS));
    setIndex(0);
    setScore(0);
    setChosen(null);
    setPhase('answering');
    clock.start(seconds);
  };

  function reveal(option: number | null) {
    if (!exhibit || phase !== 'answering') return;
    clock.stop();
    setChosen(option);
    if (option === exhibit.correct) {
      setScore((s) => s + 1);
      hapticCorrect();
    } else {
      hapticWrong();
    }
    setPhase('revealed');
  }

  const next = () => {
    if (index + 1 >= exhibits.length) {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setNewBest(recordScore(SLUG, variant, score));
      // Saved on simplytk.com as the drill page saves it: its ranked setup only.
      if (ranked) site.submitScore(SITE_GAMES['case-exhibits'], Math.max(0, score));
      else site.keepLocal(UNRANKED_SETUP_LINE);
      hapticFinished();
      setPhase('finished');
      return;
    }
    setIndex((i) => i + 1);
    setChosen(null);
    setPhase('answering');
    clock.start(seconds);
  };

  return (
    <Screen>
      <Title eyebrow="Case prep" title="Case Exhibits" />

      {phase === 'setup' ? (
        <Card style={styles.card}>
          <Text style={[styles.body, { color: palette.textSecondary }]}>
            {`${CASE_EXHIBITS.length} exhibits: compute the number, name the so-what, pick the next step. ${CASE_EXHIBIT_QUESTIONS} a run, one point each. Read the footnote first.`}
          </Text>
          <Kicker>Time per exhibit</Kicker>
          <Segmented
            bleed={false}
            options={CASE_EXHIBIT_SECOND_CHOICES.map((n) => [String(n), n === CASE_EXHIBIT_SECONDS ? `${n}s · ranked` : `${n}s`] as const)}
            value={String(seconds)}
            onChange={(value) => setSeconds(Number(value))}
          />
          <Text style={[styles.small, { color: palette.textSecondary }]}>
            {ranked ? 'The standard clock, the one the website ranks.' : `Only ${CASE_EXHIBIT_SECONDS}s is ranked on the website.`}
            {best !== null ? ` Your best at this clock: ${best}/${CASE_EXHIBIT_QUESTIONS}.` : ''}
          </Text>
          <Button label="Start" onPress={start} />
        </Card>
      ) : null}

      {(phase === 'answering' || phase === 'revealed') && exhibit ? (
        <View style={styles.card}>
          <View style={styles.status}>
            <Text style={[styles.small, Tabular, { color: palette.textSecondary }]}>{`Exhibit ${index + 1}/${exhibits.length}`}</Text>
            <Text
              accessibilityLabel={phase === 'answering' ? `${clock.left} seconds left` : undefined}
              style={[styles.small, Tabular, { color: phase === 'answering' && clock.left <= 10 ? palette.danger : palette.textSecondary }]}>
              {phase === 'answering' ? `${clock.left}s` : '·'}
            </Text>
            <Text style={[styles.small, Tabular, { color: palette.text }]}>{`Score ${score}`}</Text>
          </View>
          <Kicker>{EXHIBIT_SKILL_LABELS[exhibit.skill]}</Kicker>
          <Text style={[styles.body, { color: palette.textSecondary }]}>{exhibit.context}</Text>
          <ExhibitTable exhibit={exhibit} />
          <Text accessibilityRole="header" style={[styles.question, { color: palette.text }]}>
            {exhibit.question}
          </Text>
          {exhibit.options.map((option, i) => {
            const revealed = phase === 'revealed';
            const state = revealed && i === exhibit.correct ? 'correct' : revealed && i === chosen ? 'wrong' : 'idle';
            return (
              <OptionButton
                key={option}
                letter={optionLetter(i)}
                label={option}
                state={state}
                disabled={revealed}
                onPress={() => reveal(i)}
              />
            );
          })}
          {phase === 'revealed' ? (
            <Card style={styles.card}>
              <Text style={[styles.verdict, { color: chosen === exhibit.correct ? palette.success : palette.danger }]}>
                {chosen === null ? 'Out of time.' : chosen === exhibit.correct ? 'Correct.' : 'Not this one.'}
              </Text>
              <Text style={[styles.body, { color: palette.textSecondary }]}>{exhibit.explanation}</Text>
              <Button label={index + 1 >= exhibits.length ? 'See results' : 'Next exhibit'} onPress={next} />
            </Card>
          ) : null}
        </View>
      ) : null}

      {phase === 'finished' ? (
        <Card style={[styles.card, styles.center]}>
          <Kicker>Final score</Kicker>
          <Text accessibilityLabel={`Final score ${score} of ${exhibits.length}`} style={[styles.bigScore, Tabular, { color: palette.text }]}>
            {`${score}/${exhibits.length}`}
          </Text>
          <Text style={[styles.body, { color: palette.textSecondary }]}>Say the so-what first, then the numbers.</Text>
          <Text style={[styles.body, { color: newBest ? palette.success : palette.textSecondary }]}>
            {newBest ? 'New personal best' : best !== null ? `Your best: ${best}` : 'No score this time'}
          </Text>
          <Text style={[styles.small, styles.centerText, { color: palette.faint }]}>
            {site.line ?? 'Your best is saved on this phone.'}
          </Text>
          <Button label="Play again" onPress={start} />
          <SiteLink label="Run a full case" to="/case-interview" />
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.three },
  center: { alignItems: 'center' },
  centerText: { textAlign: 'center' },
  body: { fontSize: 15, lineHeight: 22 },
  small: { fontSize: 13, lineHeight: 18 },
  status: { flexDirection: 'row', justifyContent: 'space-between' },
  question: { fontSize: 18, lineHeight: 24, fontWeight: '700', letterSpacing: -0.2 },
  verdict: { fontSize: 16, fontWeight: '700' },
  bigScore: { fontSize: 64, fontWeight: '700', letterSpacing: -2 },
});
