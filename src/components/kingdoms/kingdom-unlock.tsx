import { useEffect, useId } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { KingdomCrest } from '@/components/kingdoms/kingdom-crest';
import { Text } from '@/components/text';
import { Button, Kicker } from '@/components/ui';
import { cardShadow, Radius, Spacing, Tabular, Type } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { hapticCorrect } from '@/lib/haptics';
import { unlockCopy, type Unlock } from '@/lib/dashboard/kingdom-worlds';

/**
 * The unlock moment, after simplytk.com's KingdomUnlockMoment: when the quest total climbs
 * into a new university, its crest rises in a burst of its colour (rays, a glow and ten
 * sparks), with what it makes you and a button to carry on. The site's version runs up to
 * 900 ms; here every part lands within the app's 300 ms, ease-out, and Reduce Motion shows
 * the finished card at once with no sparks. One success haptic as it opens.
 */

const MS = 280;
const BURST = 112;
const SPARKS = 10;
const ease = Easing.out(Easing.cubic);
/** The crest overshoots a touch as it lands: the one bit of bounce in the moment. */
const land = Easing.out(Easing.back(1.4));

export function KingdomUnlock({ unlock, onClose }: { unlock: Unlock | null; onClose: () => void }) {
  return (
    <Modal visible={!!unlock} transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      {unlock ? <Moment unlock={unlock} onClose={onClose} /> : null}
    </Modal>
  );
}

function Moment({ unlock, onClose }: { unlock: Unlock; onClose: () => void }) {
  const palette = usePalette();
  const reduce = useReducedMotion();
  const copy = unlockCopy(unlock);
  const colour = unlock.kingdom.colour;
  const id = `unlock${useId().replace(/[^A-Za-z0-9]/g, '')}`;

  const veil = useSharedValue(reduce ? 1 : 0);
  const card = useSharedValue(reduce ? 1 : 0);
  const crest = useSharedValue(reduce ? 1 : 0);
  const spark = useSharedValue(reduce ? 1 : 0);

  useEffect(() => {
    hapticCorrect();
    if (reduce) return;
    veil.set(withTiming(1, { duration: 200, easing: ease }));
    card.set(withTiming(1, { duration: MS, easing: ease }));
    crest.set(withDelay(60, withTiming(1, { duration: MS - 60, easing: land })));
    spark.set(withDelay(100, withTiming(1, { duration: MS - 100, easing: ease })));
  }, [reduce, veil, card, crest, spark]);

  const veilStyle = useAnimatedStyle(() => ({ opacity: veil.get() }));
  const cardStyle = useAnimatedStyle(() => ({
    opacity: card.get(),
    transform: [{ translateY: 16 * (1 - card.get()) }, { scale: 0.92 + 0.08 * card.get() }],
  }));
  const glowStyle = useAnimatedStyle(() => ({ opacity: card.get(), transform: [{ scale: 0.4 + 0.6 * card.get() }] }));
  const crestStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, crest.get() * 2),
    transform: [{ scale: 0.3 + 0.7 * crest.get() }, { rotate: `${-12 * (1 - crest.get())}deg` }],
  }));

  return (
    <View style={styles.fill} accessibilityViewIsModal>
      <Animated.View style={[StyleSheet.absoluteFill, styles.veil, veilStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" accessibilityRole="button" />
      </Animated.View>
      <Animated.View style={[styles.card, { backgroundColor: palette.surface }, cardShadow(palette.shadow), cardStyle]}>
        {/* The card's top is lit with the university's colour, as the site's. */}
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
          <Defs>
            <RadialGradient id={`${id}-wash`} cx="0.5" cy="0" rx="0.6" ry="0.35" fx="0.5" fy="0">
              <Stop offset="0" stopColor={colour} stopOpacity={0.22} />
              <Stop offset="1" stopColor={colour} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#${id}-wash)`} />
        </Svg>

        <View style={styles.burst} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Rays colour={colour} id={id} />
          <Animated.View style={[styles.glow, glowStyle]}>
            <Svg width={BURST + 24} height={BURST + 24}>
              <Defs>
                <RadialGradient id={`${id}-glow`} cx="0.5" cy="0.5" r="0.5">
                  <Stop offset="0" stopColor={colour} stopOpacity={0.45} />
                  <Stop offset="0.7" stopColor={colour} stopOpacity={0} />
                </RadialGradient>
              </Defs>
              <Rect width="100%" height="100%" fill={`url(#${id}-glow)`} />
            </Svg>
          </Animated.View>
          {reduce
            ? null
            : Array.from({ length: SPARKS }, (_, i) => <Spark key={i} angle={(i * 360) / SPARKS} colour={colour} progress={spark} />)}
          <Animated.View style={crestStyle}>
            <KingdomCrest kingdom={unlock.kingdom} size={BURST} />
          </Animated.View>
        </View>

        <View style={styles.words}>
          <Kicker color={palette.tint}>{copy.eyebrow}</Kicker>
          <Text style={[styles.title, { color: palette.text }]} accessibilityRole="header">
            {copy.title}
          </Text>
          <Text style={[styles.body, { color: palette.text }]}>{copy.body}</Text>
          <Text style={[styles.reached, Tabular, { color: palette.textSecondary }]}>{copy.reachedAt}</Text>
        </View>
        <Button label="Continue the climb" onPress={onClose} />
      </Animated.View>
    </View>
  );
}

/** The site's rays: wedges of the university's colour fading out from the crest. Still, not spinning. */
function Rays({ colour, id }: { colour: string; id: string }) {
  const size = BURST + 88;
  const c = size / 2;
  const wedges: string[] = [];
  for (let deg = 0; deg < 360; deg += 24) {
    const a = (deg * Math.PI) / 180;
    const b = ((deg + 9) * Math.PI) / 180;
    wedges.push(`M${c} ${c}L${c + Math.cos(a) * c} ${c + Math.sin(a) * c}L${c + Math.cos(b) * c} ${c + Math.sin(b) * c}Z`);
  }
  return (
    <Svg width={size} height={size} style={styles.rays}>
      <Defs>
        <RadialGradient id={`${id}-rays`} cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0.3" stopColor={colour} stopOpacity={0.3} />
          <Stop offset="0.7" stopColor={colour} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Path d={wedges.join('')} fill={`url(#${id}-rays)`} />
    </Svg>
  );
}

/** One spark flying out from the crest and fading. */
function Spark({ angle, colour, progress }: { angle: number; colour: string; progress: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      opacity: p === 0 ? 0 : 1 - p,
      transform: [{ rotate: `${angle}deg` }, { translateY: -86 * p }, { scale: 1 - 0.6 * p }],
    };
  });
  return <Animated.View style={[styles.spark, { backgroundColor: colour }, style]} />;
}

const styles = StyleSheet.create({
  fill: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.four },
  veil: { backgroundColor: 'rgba(12,16,25,0.45)' },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: Radius.card,
    paddingTop: 44,
    paddingHorizontal: Spacing.five,
    paddingBottom: Spacing.five,
    gap: Spacing.five,
    alignItems: 'stretch',
  },
  burst: { width: BURST, height: BURST, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  rays: { position: 'absolute', top: -44, left: -44 },
  glow: { position: 'absolute', top: -12, left: -12 },
  spark: { position: 'absolute', width: 6, height: 6, borderRadius: 3, top: BURST / 2 - 3, left: BURST / 2 - 3 },
  words: { alignItems: 'center', gap: Spacing.one },
  title: { ...Type.title2, textAlign: 'center' },
  body: { ...Type.subhead, textAlign: 'center' },
  reached: { ...Type.footnote, textAlign: 'center' },
});
