import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { BackHandler, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeInLeft, FadeInRight, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HomePreview, OptionCard, RepSays, StepProgress } from '@/components/onboarding';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { Button, Kicker, useLargeText } from '@/components/ui';
import { Press, Spacing, Type } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { hapticFinished } from '@/lib/haptics';
import { WIDGETS, type HomeLayout } from '@/lib/home-widgets/layout';
import { onboardingCue } from '@/lib/mascot';
import { saveLayout } from '@/lib/home-widgets/store';
import {
  AIM_OPTIONS,
  SECTOR_OPTIONS,
  startingAnswers,
  stepsFor,
  toggled,
  YEAR_GROUPS,
  type Answers,
  type Step,
} from '@/lib/onboarding/answers';
import { offeredCards, presetLayout, toggleCard } from '@/lib/onboarding/preset';
import { finishOnboarding, readOnboarding, skipOnboarding } from '@/lib/onboarding/store';
import { useSession } from '@/lib/session';

/** A step slides in from the side it comes from, under 300 ms, and simply appears with Reduce Motion on. */
const forward = FadeInRight.duration(220).easing(Easing.out(Easing.cubic)).reduceMotion(ReduceMotion.System);
const backward = FadeInLeft.duration(220).easing(Easing.out(Easing.cubic)).reduceMotion(ReduceMotion.System);

const COPY: Record<Step, { title: string; subtitle: string }> = {
  aims: { title: 'What are you aiming for?', subtitle: 'Pick all that apply.' },
  sectors: { title: 'Which sectors?', subtitle: 'Pick all that apply. Every other sector stays in the tracker.' },
  year: { title: 'Which year are you in?', subtitle: 'Openings and tools change with the year.' },
  home: { title: 'Your Home', subtitle: 'Built from your answers. Tap a card to add it or take it off.' },
};

/** Pairs, for answers laid out two to a row. */
function pairs<T>(list: readonly T[]): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < list.length; i += 2) rows.push(list.slice(i, i + 2));
  return rows;
}

/**
 * The app's first-launch setup, after simplytk.com's /welcome: what the student is aiming
 * for, which sectors, which year, then the Home those answers build, with cards to add or take
 * off. Finish saves that Home; Skip, at any step, leaves Home as it is. Home opens it once for
 * a new account on this phone, and "Personalise your app" in More opens it again with the last
 * answers ticked.
 */
export default function WelcomeScreen() {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const largeText = useLargeText();
  const session = useSession();
  const userId = session?.user.id ?? null;
  const [saved] = useState(() => readOnboarding(userId));
  const [answers, setAnswers] = useState<Answers>(() => startingAnswers(saved, session?.user.user_metadata));
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');
  // The Home on the last screen, and the answers it was built from: changed answers rebuild it.
  const [home, setHome] = useState<{ from: string; layout: HomeLayout } | null>(null);

  const steps = stepsFor(answers);
  const step = steps[Math.min(index, steps.length - 1)];
  const copy = COPY[step];
  const first = (session?.user.user_metadata?.full_name as string | undefined)?.split(' ')[0];
  const eyebrow = saved ? 'Personalise your app' : first ? `Welcome, ${first}` : 'Welcome to simplytk';
  const layout = home?.layout ?? presetLayout(answers);

  const valid =
    step === 'aims'
      ? answers.aims.length > 0
      : step === 'sectors'
        ? answers.sectors.length > 0
        : step === 'year'
          ? answers.year !== null
          : layout.items.length > 0;

  const close = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, []);

  const skip = useCallback(() => {
    skipOnboarding(userId, answers);
    close();
  }, [userId, answers, close]);

  function next() {
    if (!valid) return;
    if (step === 'home') {
      saveLayout(layout);
      finishOnboarding(userId, answers);
      hapticFinished();
      close();
      return;
    }
    const upcoming = steps[index + 1];
    if (upcoming === 'home') {
      const from = JSON.stringify(answers);
      if (home?.from !== from) setHome({ from, layout: presetLayout(answers) });
    }
    setDirection('forward');
    setIndex(index + 1);
  }

  const back = useCallback(() => {
    if (index === 0) return false;
    setDirection('back');
    setIndex((i) => Math.max(0, i - 1));
    return true;
  }, [index]);

  // Android's back key steps back through the questions, and from the first one skips.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (!back()) skip();
        return true;
      });
      return () => sub.remove();
    }, [back, skip]),
  );

  const twoUp = !largeText;

  return (
    <View style={[styles.screen, { backgroundColor: palette.background }]}>
      <View style={[styles.top, styles.column, { paddingTop: insets.top + Spacing.two }]}>
        <View style={styles.topSide} />
        <StepProgress index={index} count={steps.length} />
        <View style={[styles.topSide, styles.topRight]}>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={saved ? 'Close' : 'Skip'}
            accessibilityHint="Keeps your Home as it is"
            onPress={skip}
            scaleTo={1}
            opacityTo={Press.dim}
            hitSlop={8}
            style={styles.link}>
            <Text style={[styles.linkText, { color: palette.textSecondary }]}>{saved ? 'Close' : 'Skip'}</Text>
          </PressableScale>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, styles.column, { paddingBottom: Spacing.six }]}
        showsVerticalScrollIndicator={false}>
        <Animated.View key={step} entering={direction === 'forward' ? forward : backward} style={styles.step}>
          <RepSays cue={onboardingCue(step, { redo: !!saved })} />
          <View style={styles.heading}>
            <Kicker color={palette.tint}>{eyebrow}</Kicker>
            <Text accessibilityRole="header" style={[styles.title, { color: palette.text }]}>
              {copy.title}
            </Text>
            <Text style={[styles.subtitle, { color: palette.textSecondary }]}>{copy.subtitle}</Text>
          </View>

          {step === 'aims' ? (
            <View style={styles.options} accessibilityRole="list">
              {AIM_OPTIONS.map((option) => (
                <OptionCard
                  key={option.value}
                  multi
                  label={option.label}
                  hint={option.hint}
                  selected={answers.aims.includes(option.value)}
                  onPress={() => setAnswers((a) => ({ ...a, aims: toggled(a.aims, option.value) }))}
                />
              ))}
            </View>
          ) : null}

          {step === 'sectors' ? (
            <View style={styles.options} accessibilityRole="list">
              {(twoUp ? pairs(SECTOR_OPTIONS) : SECTOR_OPTIONS.map((o) => [o])).map((row) => (
                <View key={row.map((o) => o.value).join('+')} style={styles.pair}>
                  {row.map((option) => (
                    <View key={option.value} style={styles.cell}>
                      <OptionCard
                        multi
                        label={option.label}
                        selected={answers.sectors.includes(option.value)}
                        onPress={() => setAnswers((a) => ({ ...a, sectors: toggled(a.sectors, option.value) }))}
                      />
                    </View>
                  ))}
                </View>
              ))}
            </View>
          ) : null}

          {step === 'year' ? (
            <View style={styles.groups} accessibilityRole="radiogroup">
              {YEAR_GROUPS.map((group) => (
                <View key={group.title} style={styles.options}>
                  <View style={styles.groupTitle}>
                    <Kicker>{group.title}</Kicker>
                  </View>
                  {(twoUp && group.options.every((o) => !o.hint) ? pairs(group.options) : group.options.map((o) => [o])).map((row) => (
                    <View key={row.map((o) => o.value).join('+')} style={styles.pair}>
                      {row.map((option) => (
                        <View key={option.value} style={styles.cell}>
                          <OptionCard
                            multi={false}
                            label={option.label}
                            hint={option.hint}
                            selected={answers.year === option.value}
                            onPress={() => setAnswers((a) => ({ ...a, year: option.value }))}
                          />
                        </View>
                      ))}
                    </View>
                  ))}
                </View>
              ))}
            </View>
          ) : null}

          {step === 'home' ? (
            <View style={styles.groups}>
              <HomePreview layout={layout} />
              <View style={styles.options} accessibilityRole="list">
                <View style={styles.groupTitle}>
                  <Kicker>Cards</Kicker>
                </View>
                {offeredCards(answers).map((id) => {
                  const widget = WIDGETS.get(id)!;
                  return (
                    <OptionCard
                      key={id}
                      multi
                      icon={widget.icon}
                      label={widget.title}
                      hint={widget.line}
                      selected={layout.items.some((item) => item.id === id)}
                      onPress={() =>
                        setHome((current) => ({
                          from: current?.from ?? JSON.stringify(answers),
                          layout: toggleCard(current?.layout ?? layout, id),
                        }))
                      }
                    />
                  );
                })}
              </View>
            </View>
          ) : null}
        </Animated.View>
      </ScrollView>

      <View style={[styles.bottom, styles.column, { paddingBottom: insets.bottom + Spacing.three }]}>
        {index > 0 ? (
          <PressableScale
            accessibilityRole="button"
            onPress={back}
            scaleTo={1}
            opacityTo={Press.dim}
            hitSlop={8}
            style={styles.link}>
            <Text style={[styles.linkText, { color: palette.textSecondary }]}>Back</Text>
          </PressableScale>
        ) : null}
        <View style={styles.continue}>
          <Button label={step === 'home' ? 'Finish' : 'Continue'} onPress={next} disabled={!valid} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.two,
  },
  topSide: {
    width: 64,
  },
  topRight: {
    alignItems: 'flex-end',
  },
  link: {
    minHeight: 44,
    minWidth: 44,
    justifyContent: 'center',
  },
  linkText: {
    ...Type.subhead,
    fontWeight: '500',
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.five,
  },
  // A comfortable reading width on a tablet, centred: the progress, the steps and the buttons
  // line up in one column, so Continue never stretches across an iPad.
  column: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  step: {
    gap: Spacing.five,
  },
  heading: {
    alignItems: 'center',
    gap: Spacing.two,
  },
  title: {
    ...Type.title1,
    textAlign: 'center',
  },
  subtitle: {
    ...Type.subhead,
    textAlign: 'center',
  },
  groups: {
    gap: Spacing.five,
  },
  groupTitle: {
    alignItems: 'center',
  },
  options: {
    gap: Spacing.two,
  },
  pair: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  cell: {
    flex: 1,
    minWidth: 0,
  },
  bottom: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.four,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
  },
  continue: {
    flex: 1,
  },
});
