import { router, useFocusEffect } from 'expo-router';
import { SymbolView, type AndroidSymbol, type SFSymbol } from 'expo-symbols';
import { useCallback, useContext, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { HeaderHeightContext } from 'expo-router/react-navigation';
import { Alert, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  interpolate,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { DeadlinePill, FirmLogo } from '@/components/opening-card';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { Button, Empty, Loading } from '@/components/ui';
import { LoadError } from '@/components/load-error';
import { Press, Radius, Spacing, cardShadow } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { FLY_OUT_MS, dragRotation, flyOutDuration, swipeOutcome, type SwipeOutcome } from '@/lib/deck/deck';
import { fetchDeck, recordDecision, undoDecision, type RecordedDecision } from '@/lib/deck/queries';
import { hapticCorrect } from '@/lib/haptics';
import { openOutside } from '@/lib/open';
import { hideSplash } from '@/lib/splash';
import { toggleStar, useStars } from '@/lib/stars';
import { typeLabel } from '@/lib/tracker/openings';
import type { Opening } from '@/lib/tracker/queries';

const EASE_OUT = { duration: FLY_OUT_MS, easing: Easing.out(Easing.cubic) };

/**
 * New openings, one card at a time, as on simplytk.com/deck. Right saves (the star and the
 * tracker at "not started"), left skips, up opens the apply link and saves. Every swipe
 * has a button too, and the last decision can be undone.
 */
export default function DeckScreen() {
  const palette = usePalette();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  // iOS draws the navigation bar over the screen (header-options.ts); Android's sits above it.
  const top = Platform.OS === 'ios' ? headerHeight : 0;
  const deck = useLoad(fetchDeck);
  const stars = useStars();
  const [index, setIndex] = useState(0);
  const [last, setLast] = useState<{ recorded: RecordedDecision; opening: Opening; starred: boolean } | null>(null);

  useFocusEffect(hideSplash);

  const cardWidth = Math.min(width - Spacing.five * 2, 420);
  // The count, buttons, hint and Undo take about 280 pt; the card gets what is left, between
  // the navigation bar and the home indicator, so nothing sits under either.
  const room = height - (Platform.OS === 'ios' ? headerHeight : 0) - insets.bottom - 280;
  const cardHeight = Math.max(280, Math.min(height * 0.5, 460, room));
  const frame = { backgroundColor: palette.background, paddingTop: top + Spacing.five, paddingBottom: insets.bottom + Spacing.five };
  const cards = deck.data ?? [];
  const current = cards[index];
  const next = cards[index + 1];

  // The gesture's callbacks can outlive a render, so they read the latest state from here.
  const latest = useRef({ cards, index, stars: stars.list });
  // Counts swipes, so a late save can tell it is no longer the last card swiped.
  const swipes = useRef(0);
  useEffect(() => {
    latest.current = { cards, index, stars: stars.list };
  });
  // The top card flies itself off; the buttons ask it to through this.
  const topCard = useRef<TopCardHandle>(null);

  const commit = useCallback(
    async (outcome: SwipeOutcome) => {
      const { cards, index, stars } = latest.current;
      const opening = cards[index];
      if (!opening) return;
      hapticCorrect();
      // Saves can come back out of order, so only the newest swipe's save arms Undo.
      const swipe = ++swipes.current;
      setLast(null);
      setIndex(index + 1);
      if (outcome === 'apply') void openOutside(opening.apply_url, 'browser');
      const decision = outcome === 'skipped' ? 'skipped' : 'saved';
      // A save is also the app's star, so it shows on Home and in the Tracker.
      const starred = decision === 'saved' && !stars?.some((o) => o.id === opening.id);
      if (starred) void toggleStar(opening);
      try {
        const recorded = await recordDecision(opening.id, decision, index);
        if (swipe === swipes.current) setLast({ recorded, opening, starred });
      } catch (failure) {
        // Undo must never take back an earlier card's decision instead.
        if (swipe === swipes.current) setLast(null);
        Alert.alert('Couldn’t save that', failure instanceof Error ? failure.message : String(failure));
      }
    },
    [],
  );

  async function undo() {
    if (!last) return;
    setLast(null);
    try {
      await undoDecision(last.recorded);
      if (last.starred) void toggleStar(last.opening);
      setIndex((i) => Math.max(0, i - 1));
    } catch (failure) {
      Alert.alert('Couldn’t undo that', failure instanceof Error ? failure.message : String(failure));
    }
  }

  if (deck.error && !deck.data) return <LoadError onRetry={deck.reload} />;
  if (!deck.data) return <Loading />;

  // The slot is always there, so the centred stack doesn't jump when Undo comes and goes.
  const undoButton = last ? (
    <PressableScale accessibilityRole="button" onPress={() => void undo()} hitSlop={12} scaleTo={1} opacityTo={Press.dim} style={styles.undo}>
      <SymbolView name={{ ios: 'arrow.uturn.backward', android: 'undo', web: 'undo' }} tintColor={palette.tint} size={17} />
      <Text style={[styles.undoLabel, { color: palette.tint }]}>Undo</Text>
    </PressableScale>
  ) : (
    <View style={styles.undo} />
  );

  if (!current) {
    return (
      <View style={[styles.screen, frame]}>
        <Empty
          title="You’re up to date"
          body="No new openings to decide on. New ones arrive every day."
          action={<Button variant="secondary" label="Browse the tracker" onPress={() => router.navigate('/tracker')} />}
        />
        {undoButton}
      </View>
    );
  }

  return (
    <View style={[styles.screen, frame]}>
      <Text style={[styles.count, { color: palette.textSecondary }]}>
        {index + 1} of {cards.length}
      </Text>

      <View style={{ width: cardWidth, height: cardHeight }}>
        {next ? (
          <View style={[StyleSheet.absoluteFill, styles.behind]}>
            <DeckCard opening={next} />
          </View>
        ) : null}
        {/* Keyed: each card mounts fresh in the middle, with its own drag, and unmounts once filed. */}
        <TopCard key={current.id} ref={topCard} opening={current} width={cardWidth} height={cardHeight} onDecide={commit} />
      </View>

      <View style={styles.actions}>
        <RoundButton label="Skip" icon={{ ios: 'xmark', android: 'close' }} color={palette.danger} onPress={() => topCard.current?.flyOut('skipped')} />
        <RoundButton
          label="Apply"
          icon={{ ios: 'arrow.up.right', android: 'open_in_new' }}
          color={palette.tint}
          onPress={() => topCard.current?.flyOut('apply')}
        />
        <RoundButton label="Save" icon={{ ios: 'star.fill', android: 'star' }} color={palette.success} onPress={() => topCard.current?.flyOut('saved')} />
      </View>
      <Text style={[styles.hint, { color: palette.faint }]}>Swipe right to save, left to skip, up to apply.</Text>
      {undoButton}
    </View>
  );
}

type TopCardHandle = { flyOut: (outcome: SwipeOutcome) => void };

/** The card on top: it follows the finger, stamps what a release would do, and flies off. */
function TopCard({
  ref,
  opening,
  width,
  height,
  onDecide,
}: {
  ref: React.Ref<TopCardHandle>;
  opening: Opening;
  width: number;
  height: number;
  onDecide: (outcome: SwipeOutcome) => void;
}) {
  const palette = usePalette();
  const screen = useWindowDimensions();
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  // True once the card starts flying off, so a second tap or grab can't file it twice.
  const busy = useSharedValue(false);

  // A swipe passes its release velocity (points per millisecond) so the card leaves at the
  // speed the finger let go of it; a button tap passes none and takes the standard 220 ms.
  function flyOut(outcome: SwipeOutcome, velocity?: { vx: number; vy: number }) {
    'worklet';
    if (busy.get()) return;
    busy.set(true);
    const done = (finished?: boolean) => {
      'worklet';
      if (finished !== false) scheduleOnRN(onDecide, outcome);
      else busy.set(false);
    };
    const value = outcome === 'apply' ? y : x;
    const target =
      outcome === 'apply' ? -screen.height : outcome === 'saved' ? screen.width * 1.3 : -screen.width * 1.3;
    const toward = outcome === 'apply' ? -1 : outcome === 'saved' ? 1 : -1;
    const speed = velocity ? (outcome === 'apply' ? velocity.vy : velocity.vx) * toward : 0;
    const duration = velocity ? flyOutDuration(target - value.get(), speed) : FLY_OUT_MS;
    value.set(withTiming(target, { ...EASE_OUT, duration, reduceMotion: ReduceMotion.System }, done));
  }

  // A button tap runs on the JS thread, where a fast second tap may not see `busy` yet.
  const tapped = useRef(false);
  useImperativeHandle(ref, () => ({
    flyOut: (outcome) => {
      if (tapped.current) return;
      tapped.current = true;
      flyOut(outcome);
    },
  }));

  // The card behind sits at 0.95; once on top it grows to full size instead of jumping.
  const scale = useSharedValue(0.95);
  useEffect(() => {
    scale.set(withTiming(1, { ...EASE_OUT, reduceMotion: ReduceMotion.System }));
  }, [scale]);

  // Where the card was when the finger took it, so a grab during spring-back carries on
  // from there instead of jumping to the finger's offset from the centre.
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);

  const pan = usePanGesture({
    onActivate: () => {
      'worklet';
      startX.set(x.get());
      startY.set(y.get());
    },
    onUpdate: (event) => {
      'worklet';
      if (busy.get()) return;
      x.set(startX.get() + event.translationX);
      y.set(Math.min(0, startY.get() + event.translationY));
    },
    onDeactivate: (event) => {
      'worklet';
      if (busy.get()) return;
      const vx = event.velocityX / 1000;
      const vy = event.velocityY / 1000;
      const outcome = swipeOutcome({
        dx: startX.get() + event.translationX,
        dy: startY.get() + event.translationY,
        vx,
        vy,
        width,
        height,
      });
      if (outcome) {
        flyOut(outcome, { vx, vy });
      } else {
        x.set(withSpring(0, { reduceMotion: ReduceMotion.System }));
        y.set(withSpring(0, { reduceMotion: ReduceMotion.System }));
      }
    },
  });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.get() },
      { translateY: y.get() },
      { rotate: `${dragRotation(x.get(), width)}deg` },
      { scale: scale.get() },
    ],
  }));
  const saveStyle = useAnimatedStyle(() => ({ opacity: interpolate(x.get(), [0, width * 0.35], [0, 1], 'clamp') }));
  const skipStyle = useAnimatedStyle(() => ({ opacity: interpolate(x.get(), [-width * 0.35, 0], [1, 0], 'clamp') }));
  const applyStyle = useAnimatedStyle(() => ({ opacity: interpolate(y.get(), [-height * 0.25, 0], [1, 0], 'clamp') }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[StyleSheet.absoluteFill, cardStyle]}>
        <DeckCard opening={opening} />
        <Animated.View style={[styles.stamp, styles.stampLeft, { borderColor: palette.success }, saveStyle]}>
          <Text style={[styles.stampText, { color: palette.success }]}>SAVE</Text>
        </Animated.View>
        <Animated.View style={[styles.stamp, styles.stampRight, { borderColor: palette.danger }, skipStyle]}>
          <Text style={[styles.stampText, { color: palette.danger }]}>SKIP</Text>
        </Animated.View>
        <Animated.View style={[styles.stamp, styles.stampBottom, { borderColor: palette.tint }, applyStyle]}>
          <Text style={[styles.stampText, { color: palette.tint }]}>APPLY</Text>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

function DeckCard({ opening }: { opening: Opening }) {
  const palette = usePalette();
  const meta = [typeLabel(opening.programme_type), opening.location].filter(Boolean).join(' · ');
  return (
    <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.hair }, cardShadow(palette.shadow)]}>
      <FirmLogo opening={opening} size={72} />
      <Text style={[styles.firm, { color: palette.textSecondary }]} numberOfLines={1}>
        {opening.companies?.name ?? ''}
      </Text>
      <Text style={[styles.title, { color: palette.text }]} numberOfLines={4}>
        {opening.title}
      </Text>
      {meta ? (
        <Text style={[styles.meta, { color: palette.textSecondary }]} numberOfLines={2}>
          {meta}
        </Text>
      ) : null}
      <DeadlinePill deadline={opening.deadline} now={new Date()} />
    </View>
  );
}

function RoundButton({
  label,
  icon,
  color,
  onPress,
}: {
  label: string;
  icon: { ios: SFSymbol; android: AndroidSymbol };
  color: string;
  onPress: () => void;
}) {
  const palette = usePalette();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={[styles.round, { backgroundColor: palette.surface, borderColor: palette.hair }, cardShadow(palette.shadow)]}>
      <SymbolView name={{ ...icon, web: icon.android }} tintColor={color} size={26} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  behind: {
    transform: [{ scale: 0.95 }],
  },
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.four,
    padding: Spacing.five,
  },
  count: {
    fontSize: 13,
    fontWeight: '600',
  },
  card: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.five,
    borderRadius: Radius.card,
    borderWidth: 1,
  },
  firm: {
    fontSize: 15,
    fontWeight: '600',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  meta: {
    fontSize: 14,
    textAlign: 'center',
  },
  stamp: {
    position: 'absolute',
    borderWidth: 2,
    borderRadius: Radius.small,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
  },
  stampLeft: { top: Spacing.five, left: Spacing.five, transform: [{ rotate: '-12deg' }] },
  stampRight: { top: Spacing.five, right: Spacing.five, transform: [{ rotate: '12deg' }] },
  stampBottom: { bottom: Spacing.five, alignSelf: 'center' },
  stampText: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 1,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.five,
  },
  round: {
    width: 60,
    height: 60,
    borderRadius: Radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: {
    fontSize: 13,
  },
  undo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    minHeight: 44,
  },
  undoLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
});
