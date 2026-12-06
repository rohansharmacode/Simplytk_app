import { Image, type ImageRef } from 'expo-image';
import { useEffect, useId, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, type NativeScrollEvent, type ScrollViewInstance, type NativeSyntheticEvent } from 'react-native';
import { GestureDetector, ScrollView, usePanGesture, type NativeGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { SPIN } from '@/components/kingdoms/island-spin-frames';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { Radius, Spacing, Tabular, Type } from '@/constants/theme';
import { usePalette, useScheme } from '@/hooks/use-palette';
import { hapticSelect } from '@/lib/haptics';
import { mixHex, questSky, STARS } from '@/lib/dashboard/kingdom-worlds';
import { KINGDOMS, kingdomIndexFor, type KingdomId } from '@/lib/dashboard/kingdoms';
import { arcPath, ISLAND_FRAMES, islandAt, islandLabel, islandStatus, spinFrame } from '@/lib/dashboard/quest-islands';

/**
 * The quest as islands, after simplytk.com's QuestIslands in its quest sky: one floating
 * island per university in a row you swipe, yours in the middle with the glowing diamond
 * over it and the next peeking in at the edge, dotted arcs joining them, the name and
 * points of the island in view under it and the site's row of dots under that. The islands
 * are pictures rendered from the site's own three.js scene, in colour once reached and in
 * stone while ahead. A sideways drag that starts on the island in view turns it, through
 * pictures rendered 15 degrees apart; one that starts beside it moves along the row.
 */

const LIT: Record<KingdomId, number> = {
  oxbridge: require('@/assets/images/quest/oxbridge.webp'),
  koxbridge: require('@/assets/images/quest/koxbridge.webp'),
  oxbrimp: require('@/assets/images/quest/oxbrimp.webp'),
  woxbridge: require('@/assets/images/quest/woxbridge.webp'),
  mimperial: require('@/assets/images/quest/mimperial.webp'),
  stanbridge: require('@/assets/images/quest/stanbridge.webp'),
  harvford: require('@/assets/images/quest/harvford.webp'),
  derbypool: require('@/assets/images/quest/derbypool.webp'),
};

/** Oxbridge is where everyone starts, so it has no stone picture. */
const LOCKED: Partial<Record<KingdomId, number>> = {
  koxbridge: require('@/assets/images/quest/koxbridge-locked.webp'),
  oxbrimp: require('@/assets/images/quest/oxbrimp-locked.webp'),
  woxbridge: require('@/assets/images/quest/woxbridge-locked.webp'),
  mimperial: require('@/assets/images/quest/mimperial-locked.webp'),
  stanbridge: require('@/assets/images/quest/stanbridge-locked.webp'),
  harvford: require('@/assets/images/quest/harvford-locked.webp'),
  derbypool: require('@/assets/images/quest/derbypool-locked.webp'),
};

const BEACON: Record<KingdomId, number> = {
  oxbridge: require('@/assets/images/quest/oxbridge-beacon.webp'),
  koxbridge: require('@/assets/images/quest/koxbridge-beacon.webp'),
  oxbrimp: require('@/assets/images/quest/oxbrimp-beacon.webp'),
  woxbridge: require('@/assets/images/quest/woxbridge-beacon.webp'),
  mimperial: require('@/assets/images/quest/mimperial-beacon.webp'),
  stanbridge: require('@/assets/images/quest/stanbridge-beacon.webp'),
  harvford: require('@/assets/images/quest/harvford-beacon.webp'),
  derbypool: require('@/assets/images/quest/derbypool-beacon.webp'),
};

/** The islands' strip, as the site's rewards panel draws it (280 px). */
const STAGE = 280;
/** Each island's picture, square, the share of the stage the site's camera gives it. */
const PICTURE = 210;
/** Where the pictures sit in the stage. */
const PICTURE_TOP = 52;
/** How far apart the islands are, as a share of the box: the next one peeks in at the edge. */
const STEP_SHARE = 0.58;
/** The site's arcs ahead of you: dim violet grey at half strength. */
const ARC_AHEAD = '#5a5566';

export function QuestIslands({ points }: { points: number }) {
  const palette = usePalette();
  const scheme = useScheme();
  const reduceMotion = useReducedMotion();
  const here = kingdomIndexFor(points);
  const [width, setWidth] = useState(0);
  const [shown, setShown] = useState(here);
  const scroller = useRef<ScrollViewInstance>(null);
  const [rowGesture, setRowGesture] = useState<NativeGesture | null>(null);
  const step = Math.round(width * STEP_SHARE);
  const pad = (width - step) / 2;

  // A climb while the screen is open moves the row on to the new island.
  const [was, setWas] = useState(here);
  if (was !== here) {
    setWas(here);
    setShown(here);
  }
  useEffect(() => {
    if (step > 0) scroller.current?.scrollTo({ x: here * step, animated: false });
  }, [here, step]);

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = islandAt(event.nativeEvent.contentOffset.x, step);
    if (index !== shown) {
      setShown(index);
      hapticSelect();
    }
  };

  const go = (index: number) => {
    setShown(index);
    scroller.current?.scrollTo({ x: index * step, animated: !reduceMotion });
  };

  const kingdom = KINGDOMS[shown];
  const reached = shown <= here;
  const turn = useSpin(reached ? kingdom.id : null, rowGesture);

  return (
    <View testID="quest-islands" style={styles.box} onLayout={(event) => setWidth(Math.round(event.nativeEvent.layout.width))}>
      <Sky colour={KINGDOMS[here].colour} scheme={scheme} width={width} />
      {step > 0 ? (
        <ScrollView
          ref={scroller}
          onGestureUpdate_CAN_CAUSE_INFINITE_RERENDER={setRowGesture}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={step}
          decelerationRate="fast"
          disableIntervalMomentum
          contentOffset={{ x: here * step, y: 0 }}
          contentContainerStyle={{ paddingHorizontal: pad, height: STAGE }}
          onScroll={onScroll}
          scrollEventThrottle={32}
          accessibilityLabel="Universities">
          <Arcs here={here} step={step} pad={pad} />
          {KINGDOMS.map((item, index) => (
            <Pressable
              key={item.id}
              onPress={() => go(index)}
              accessibilityRole="button"
              accessibilityLabel={islandLabel(item, points)}
              style={{ width: step, height: STAGE }}>
              <Island
                id={item.id}
                locked={index > here}
                current={index === here}
                step={step}
                still={reduceMotion}
                turned={index === shown ? turn.source : undefined}
              />
              {index === shown && reached ? (
                <GestureDetector gesture={turn.pan}>
                  <View style={[styles.picture, { left: (step - PICTURE) / 2 }]} />
                </GestureDetector>
              ) : null}
            </Pressable>
          ))}
        </ScrollView>
      ) : (
        <View style={{ height: STAGE }} />
      )}
      <Feather scheme={scheme} width={width} />
      <View style={styles.words} accessibilityLiveRegion="polite">
        <Text style={[styles.name, { color: reached ? kingdom.colour : palette.text }]}>{kingdom.name}</Text>
        <Text style={[styles.status, Tabular, { color: palette.textSecondary }]}>{islandStatus(kingdom, points)}</Text>
      </View>
      <View style={styles.dots} accessibilityLabel="Universities">
        {KINGDOMS.map((item, index) => {
          const open = index <= here;
          const on = index === shown;
          const colour = open ? item.colour : palette.faint;
          return (
            <PressableScale
              key={item.id}
              accessibilityRole="button"
              accessibilityLabel={item.name}
              accessibilityState={{ selected: on }}
              onPress={() => go(index)}
              hitSlop={4}
              style={styles.dot}>
              {on ? (
                <View style={[styles.ring, { backgroundColor: `${colour}4D`, shadowColor: colour }]}>
                  <View style={[styles.dotOn, { backgroundColor: colour }]} />
                </View>
              ) : (
                <View style={[styles.dotMark, { backgroundColor: colour, opacity: open ? 0.6 : 0.35 }]} />
              )}
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

/**
 * Turning the island in view: a sideways drag on it moves on a picture every few points and
 * wraps round. The row's own scroll waits for this drag to fail, so a swipe that starts on
 * the island turns it, and one beside it pages. The island's pictures are decoded up front
 * so the turn never shows a blank frame; until they are, the bundled files stand in.
 */
function useSpin(id: KingdomId | null, row: NativeGesture | null) {
  const [turned, setTurned] = useState<{ id: KingdomId | null; frame: number }>({ id, frame: 0 });
  const [decoded, setDecoded] = useState<{ id: KingdomId; refs: ImageRef[] } | null>(null);
  const frame = turned.id === id ? turned.frame : 0;
  const at = useSharedValue(0);
  const start = useSharedValue(0);
  useEffect(() => {
    at.set(frame);
  }, [at, frame]);

  useEffect(() => {
    if (!id) return;
    let live = true;
    let refs: ImageRef[] = [];
    Promise.all(SPIN[id].map((asset) => Image.loadAsync(asset)))
      .then((loaded) => {
        refs = loaded.filter(Boolean);
        if (refs.length !== loaded.length) return;
        if (live) setDecoded({ id, refs });
        else refs.forEach((ref) => ref.release());
      })
      .catch(() => {
        // The bundled files still turn the island, a little less smoothly.
      });
    return () => {
      live = false;
      refs.forEach((ref) => ref.release());
    };
  }, [id]);

  const show = (next: number) => setTurned({ id, frame: next });
  const pan = usePanGesture({
    enabled: id !== null,
    activeOffsetX: [-8, 8],
    failOffsetY: [-12, 12],
    block: row ?? undefined,
    onActivate: () => {
      'worklet';
      start.set(at.get());
    },
    onUpdate: (event) => {
      'worklet';
      const next = spinFrame(start.get(), event.translationX);
      if (next !== at.get()) {
        at.set(next);
        scheduleOnRN(show, next);
      }
    },
  });

  // At rest the island shows its full-size picture; turned, the frame it has reached.
  const source = !id || frame === 0 ? undefined : ((decoded?.id === id ? decoded.refs[frame] : undefined) ?? SPIN[id][frame]);
  return { pan, source };
}

/** One island's picture, the current one bobbing gently with its diamond above it. */
function Island({
  id,
  locked,
  current,
  step,
  still,
  turned,
}: {
  id: KingdomId;
  locked: boolean;
  current: boolean;
  step: number;
  still: boolean;
  /** The picture the island has been turned to, if it has been. */
  turned?: ImageRef | number;
}) {
  const frame = ISLAND_FRAMES[id];
  const bob = useSharedValue(0);
  const beaconBob = useSharedValue(0);
  useEffect(() => {
    if (!current || still) {
      cancelAnimation(bob);
      cancelAnimation(beaconBob);
      bob.value = 0;
      beaconBob.value = 0;
      return;
    }
    // The site's island bobs a tenth of a unit every eight seconds; its diamond faster, a little more.
    bob.value = withRepeat(withTiming(1, { duration: 3900, easing: Easing.inOut(Easing.sin) }), -1, true);
    beaconBob.value = withRepeat(withTiming(1, { duration: 1570, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => {
      cancelAnimation(bob);
      cancelAnimation(beaconBob);
    };
  }, [current, still, bob, beaconBob]);
  const floating = useAnimatedStyle(() => ({ transform: [{ translateY: -3 + bob.value * 6 }] }));
  const hovering = useAnimatedStyle(() => ({ transform: [{ translateY: -3.5 + beaconBob.value * 7 }] }));
  const source = turned ?? (locked ? (LOCKED[id] ?? LIT[id]) : LIT[id]);
  const beacon = frame.beaconSize * PICTURE;
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.picture, { left: (step - PICTURE) / 2 }, current && floating]}>
      <Image source={source} style={styles.image} contentFit="contain" transition={0} accessible={false} />
      {current ? (
        <Animated.View
          style={[
            {
              position: 'absolute',
              width: beacon,
              height: beacon,
              left: frame.beaconX * PICTURE - beacon / 2,
              top: frame.beaconY * PICTURE - beacon / 2,
            },
            hovering,
          ]}>
          <Image source={BEACON[id]} style={styles.image} contentFit="contain" transition={0} accessible={false} />
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

/**
 * The thin dotted arcs between islands, as the site's glowing arcs with their beads: lit in
 * the next university's colour up to yours, dim grey beyond.
 */
function Arcs({ here, step, pad }: { here: number; step: number; pad: number }) {
  return (
    <Svg width={step * KINGDOMS.length} height={STAGE} style={[styles.arcs, { left: pad }]} pointerEvents="none">
      {KINGDOMS.slice(1).map((next, index) => {
        const lit = index < here;
        return (
          <Path
            key={next.id}
            d={arcPath(index, step, PICTURE, PICTURE_TOP)}
            fill="none"
            stroke={lit ? mixHex('#ffffff', next.colour, 0.7) : ARC_AHEAD}
            strokeOpacity={lit ? 0.95 : 0.5}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeDasharray="0.1 7"
          />
        );
      })}
    </Svg>
  );
}

/** The site's QuestSky: the quest sky's base and nebula, lit by the colour of your university. */
function Sky({ colour, scheme, width }: { colour: string; scheme: 'light' | 'dark'; width: number }) {
  const sky = questSky(colour, scheme);
  const id = `qs${useId().replace(/[^A-Za-z0-9]/g, '')}`;
  if (width <= 0) return null;
  return (
    <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <LinearGradient id={`${id}-base`} x1="0" y1="0" x2="0" y2="1">
          {sky.base.map((stop, index) => (
            <Stop key={index} offset={index / (sky.base.length - 1)} stopColor={stop} />
          ))}
        </LinearGradient>
        {sky.glows.map((glow, index) => (
          <RadialGradient key={index} id={`${id}-g${index}`} cx="0.5" cy="0.5" r="0.5">
            <Stop offset="0" stopColor={glow.colour} stopOpacity={glow.opacity} />
            <Stop offset="1" stopColor={glow.colour} stopOpacity={0} />
          </RadialGradient>
        ))}
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id}-base)`} />
      {sky.glows.map((glow, index) => (
        <Ellipse
          key={index}
          cx={`${glow.cx * 100}%`}
          cy={`${glow.cy * 100}%`}
          rx={`${glow.rx * 100}%`}
          ry={`${glow.ry * 100}%`}
          fill={`url(#${id}-g${index})`}
        />
      ))}
      {sky.stars
        ? STARS.map((star, index) => (
            <Circle key={index} cx={`${star.x * 100}%`} cy={`${star.y * 70}%`} r={star.r * 0.6} fill="#ffffff" opacity={star.opacity} />
          ))
        : null}
    </Svg>
  );
}

/** The site feathers the islands' sides into the sky (9% each side), so they float rather than sit in a window. */
function Feather({ scheme, width }: { scheme: 'light' | 'dark'; width: number }) {
  const id = `qf${useId().replace(/[^A-Za-z0-9]/g, '')}`;
  if (width <= 0) return null;
  const tone = scheme === 'dark' ? '#0e0b22' : '#f2edfb';
  const edge = Math.round(width * 0.09);
  return (
    <Svg width={width} height={STAGE} style={styles.feather} pointerEvents="none">
      <Defs>
        <LinearGradient id={`${id}-l`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={tone} stopOpacity={1} />
          <Stop offset="1" stopColor={tone} stopOpacity={0} />
        </LinearGradient>
        <LinearGradient id={`${id}-r`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={tone} stopOpacity={0} />
          <Stop offset="1" stopColor={tone} stopOpacity={1} />
        </LinearGradient>
      </Defs>
      <Rect x={0} y={0} width={edge} height={STAGE} fill={`url(#${id}-l)`} />
      <Rect x={width - edge} y={0} width={edge} height={STAGE} fill={`url(#${id}-r)`} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: Radius.card, overflow: 'hidden', paddingBottom: Spacing.four },
  arcs: { position: 'absolute', top: 0 },
  picture: { position: 'absolute', top: PICTURE_TOP, width: PICTURE, height: PICTURE },
  image: { width: '100%', height: '100%' },
  feather: { position: 'absolute', top: 0, left: 0 },
  words: { alignItems: 'center', marginTop: Spacing.two, gap: 2 },
  name: { ...Type.headline },
  status: { ...Type.subhead },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: Spacing.one, marginTop: Spacing.three },
  dot: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  dotMark: { width: 8, height: 8, borderRadius: 4 },
  ring: {
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
  },
  dotOn: { width: 10, height: 10, borderRadius: 5 },
});
