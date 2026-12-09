import { NavigationContext } from 'expo-router/react-navigation';
import { useContext, useEffect, useId, useState, type ReactNode } from 'react';
import { AppState, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, Rect } from 'react-native-svg';

import { Text } from '@/components/text';
import { MascotColors, Spacing, Type, type MascotPalette } from '@/constants/theme';
import { useScheme } from '@/hooks/use-palette';
import { REP_MOTION, repSize, RepSize, type RepPose } from '@/lib/mascot';

/**
 * Rep, the app's guide: the logo's dumbbell stood on end. The top plate is the head, the bar
 * the body, the bottom plate stands on two feet, and the gold sweatband is the one accent.
 * Drawn from the concept's 240 unit artwork (app-redesign/mascot/source/rep.js), one pose at a
 * time, in `MascotColors` so it sits on both grounds.
 *
 * Decorative: the line beside Rep carries the message, so screen readers skip it. Each pose is
 * a few stacked layers so its moving part (the waving arm, the head, the eyes) can turn on the
 * UI thread with transforms only. Every move is under 300 ms and eases out; a loop rests between
 * moves, stops after a few rounds and while the screen is hidden or the app is in the
 * background. Under Reduce Motion Rep shows the finished pose and nothing moves.
 */

const ease = Easing.out(Easing.cubic);
const timing = (to: number, duration: number) => withTiming(to, { duration, easing: ease, reduceMotion: ReduceMotion.System });

/** Where a point of the 240 unit artwork sits, as a transform origin. */
const origin = (x: number, y: number) => `${((x / 240) * 100).toFixed(2)}% ${((y / 240) * 100).toFixed(2)}%`;

export function Rep({
  pose,
  size = RepSize.empty,
  style,
}: {
  pose: RepPose;
  /** In points, 48 to 240. */
  size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const colors = MascotColors[useScheme()];
  const reduce = useReducedMotion();
  const onScreen = useOnScreen();
  const side = repSize(size);
  const clip = `rep${useId().replace(/[^A-Za-z0-9]/g, '')}`;

  const enter = useSharedValue(reduce ? 1 : 0);
  const arm = useSharedValue(0);
  const hop = useSharedValue(0);
  const twinkle = useSharedValue(1);
  const tilt = useSharedValue(reduce || pose !== 'sad' ? REP_MOTION.tiltDeg : 0);
  const blink = useSharedValue(1);

  // The pop as Rep appears, and the sad head's tilt: once per pose.
  useEffect(() => {
    if (reduce) {
      enter.set(1);
      tilt.set(REP_MOTION.tiltDeg);
      return;
    }
    enter.set(0);
    enter.set(timing(1, REP_MOTION.enterMs));
    if (pose === 'sad') {
      tilt.set(0);
      tilt.set(withDelay(REP_MOTION.enterMs, timing(REP_MOTION.tiltDeg, REP_MOTION.tiltMs), ReduceMotion.System));
    }
  }, [pose, reduce, enter, tilt]);

  // The idle loop: a few rounds of the pose's move, resting between, only while on screen.
  useEffect(() => {
    const rest = () => {
      for (const value of [arm, hop, twinkle, blink]) cancelAnimation(value);
      arm.set(0);
      hop.set(0);
      twinkle.set(1);
      blink.set(1);
    };
    if (reduce || !onScreen) {
      rest();
      return;
    }
    const { loops, restMs, enterMs } = REP_MOTION;
    const rounds = (move: () => number) =>
      withSequence(withDelay(enterMs, move()), withRepeat(withDelay(restMs, move()), loops - 1, false, undefined, ReduceMotion.System));
    if (pose === 'wave') {
      const swing = () =>
        withSequence(
          timing(-REP_MOTION.waveDeg, REP_MOTION.waveMs),
          timing(REP_MOTION.waveDeg * 0.6, REP_MOTION.waveMs),
          timing(0, REP_MOTION.waveMs),
        );
      arm.set(rounds(swing));
    }
    if (pose === 'point') {
      arm.set(rounds(() => withSequence(timing(-REP_MOTION.nudgeDeg, REP_MOTION.nudgeMs), timing(0, REP_MOTION.nudgeMs))));
    }
    if (pose === 'point' || pose === 'celebrate') {
      const half = REP_MOTION.twinkleMs / 2;
      twinkle.set(rounds(() => withSequence(timing(0, half), timing(1, half))));
    }
    if (pose === 'celebrate') {
      const half = REP_MOTION.hopMs / 2;
      hop.set(rounds(() => withSequence(timing(-REP_MOTION.hop, half), timing(0, half))));
    } else {
      // Blinks, with the eyes open: the celebrate pose's eyes are happy arcs.
      const half = REP_MOTION.blinkMs / 2;
      blink.set(
        withRepeat(
          withDelay(REP_MOTION.blinkRestMs, withSequence(timing(0.1, half), timing(1, half))),
          loops,
          false,
          undefined,
          ReduceMotion.System,
        ),
      );
    }
    return rest;
  }, [pose, reduce, onScreen, arm, hop, twinkle, blink]);

  const enterStyle = useAnimatedStyle(() => ({
    opacity: enter.get(),
    transform: [{ scale: REP_MOTION.enterFrom + (1 - REP_MOTION.enterFrom) * enter.get() }],
  }));

  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
      pointerEvents="none"
      style={[{ width: side, height: side }, style]}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.feet, enterStyle]}>
        <Pose pose={pose} size={side} colors={colors} clip={clip} arm={arm} hop={hop} twinkle={twinkle} tilt={tilt} blink={blink} />
      </Animated.View>
    </View>
  );
}

/** True while the screen holding Rep is the one showing and the app is in the foreground. */
function useOnScreen(): boolean {
  const navigation = useContext(NavigationContext);
  const [focused, setFocused] = useState(() => navigation?.isFocused() ?? true);
  const [active, setActive] = useState(() => AppState.currentState !== 'background');
  useEffect(() => {
    if (!navigation) return;
    const offFocus = navigation.addListener('focus', () => setFocused(true));
    const offBlur = navigation.addListener('blur', () => setFocused(false));
    return () => {
      offFocus();
      offBlur();
    };
  }, [navigation]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => setActive(state === 'active'));
    return () => sub.remove();
  }, []);
  return focused && active;
}

type Motion = {
  arm: SharedValue<number>;
  hop: SharedValue<number>;
  twinkle: SharedValue<number>;
  tilt: SharedValue<number>;
  blink: SharedValue<number>;
};

function Pose({ pose, size, colors: c, clip, arm, hop, twinkle, tilt, blink }: { pose: RepPose; size: number; colors: MascotPalette; clip: string } & Motion) {
  const armStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${arm.get()}deg` }] }));
  const hopStyle = useAnimatedStyle(() => ({ transform: [{ translateY: (hop.get() * size) / 240 }] }));
  const floorStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: 1 + (hop.get() / REP_MOTION.hop) * 0.15 }] }));
  const twinkleStyle = useAnimatedStyle(() => ({
    opacity: 0.45 + 0.55 * twinkle.get(),
    transform: [{ scale: 0.85 + 0.15 * twinkle.get() }],
  }));
  const tiltStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${tilt.get()}deg` }] }));
  const blinkStyle = useAnimatedStyle(() => ({ transform: [{ scaleY: blink.get() }] }));

  const layer = (children: ReactNode, motion?: object, at?: string) => (
    <Animated.View style={[StyleSheet.absoluteFill, at ? { transformOrigin: at } : null, motion]}>
      <Art size={size}>{children}</Art>
    </Animated.View>
  );

  if (pose === 'wave') {
    return (
      <>
        {layer(
          <>
            <Floor c={c} rx={58} />
            <Body c={c} />
            <Limb c={c} from={[105, 148]} via={[82, 150]} to={[78, 168]} />
          </>,
        )}
        {layer(
          <>
            <Limb c={c} from={[135, 148]} via={[190, 152]} to={[198, 112]} hand={10.5} />
            <Line c={c.highlight} d="M212 98 Q220 108 214 120" width={4.5} />
            <Line c={c.highlight} d="M220 88 Q232 106 222 126" width={4.5} opacity={0.6} />
          </>,
          armStyle,
          origin(135, 148),
        )}
        {layer(
          <>
            <Head c={c} />
            <Headband c={c} clip={clip} />
            <Brow c={c} from={[89, 68]} to={[109, 66]} bend={-4} />
            <Brow c={c} from={[131, 66]} to={[151, 68]} bend={-4} />
            <Cheeks c={c} />
            <Path d="M107 107 Q120 124 133 107 Z" fill={c.ink} stroke={c.ink} strokeWidth={3} strokeLinejoin="round" />
            <Path d="M113 114 Q120 110 127 114 Q124 119 120 119 Q116 119 113 114Z" fill={c.tongue} />
          </>,
        )}
        {layer(
          <>
            <Eye c={c} x={99} y={88} />
            <Eye c={c} x={141} y={88} />
          </>,
          blinkStyle,
          origin(120, 88),
        )}
      </>
    );
  }

  if (pose === 'point') {
    return (
      <>
        {layer(
          <>
            <Floor c={c} rx={58} />
            <Body c={c} />
            <Limb c={c} from={[105, 150]} via={[84, 150]} to={[96, 134]} hand={9.5} />
          </>,
        )}
        {layer(
          <>
            <Limb c={c} from={[135, 150]} via={[176, 156]} to={[204, 146]} hand={10.5} />
            <Circle cx={215} cy={143} r={5.5} fill={c.body} />
          </>,
          armStyle,
          origin(135, 150),
        )}
        {layer(
          <>
            <Sparkle x={226} y={120} r={9} fill={c.gold} />
            <Sparkle x={212} y={110} r={5} fill={c.highlight} />
          </>,
          twinkleStyle,
          origin(220, 116),
        )}
        {layer(
          <>
            <Head c={c} />
            <Headband c={c} clip={clip} />
            <Brow c={c} from={[89, 70]} to={[109, 69]} bend={-2} />
            <Brow c={c} from={[131, 64]} to={[151, 62]} bend={-6} />
            <Cheeks c={c} />
            <Line c={c.ink} d="M111 113 Q121 119 131 110" width={5} />
          </>,
        )}
        {layer(
          <>
            <Eye c={c} x={99} y={88} px={4} py={0} />
            <Eye c={c} x={141} y={88} px={4} py={0} />
          </>,
          blinkStyle,
          origin(120, 88),
        )}
      </>
    );
  }

  if (pose === 'celebrate') {
    return (
      <>
        {layer(<Floor c={c} rx={44} cy={228} opacity={0.6} />, floorStyle, origin(120, 228))}
        {layer(
          <>
            <Sparkle x={34} y={62} r={12} fill={c.gold} />
            <Sparkle x={210} y={30} r={9} fill={c.gold} />
            <Sparkle x={24} y={150} r={7} fill={c.highlight} />
            <Sparkle x={222} y={160} r={8} fill={c.gold} />
            <Confetti x={44} y={104} w={12} h={6} rotate={30} fill={c.body} />
            <Confetti x={200} y={82} w={12} h={6} rotate={-40} fill={c.gold} />
            <Confetti x={60} y={26} w={10} h={5} rotate={-20} fill={c.highlight} />
            <Confetti x={186} y={196} w={10} h={5} rotate={50} fill={c.body} />
            <Confetti x={34} y={200} w={10} h={5} rotate={20} fill={c.gold} />
          </>,
          twinkleStyle,
          origin(120, 120),
        )}
        {layer(
          <G transform="translate(0 -12)">
            <Body c={c} />
            <Limb c={c} from={[105, 146]} via={[52, 156]} to={[36, 106]} hand={10.5} />
            <Limb c={c} from={[135, 146]} via={[188, 156]} to={[204, 106]} hand={10.5} />
            <Head c={c} />
            <Headband c={c} clip={clip} fly />
            <Brow c={c} from={[88, 64]} to={[108, 62]} bend={-5} />
            <Brow c={c} from={[132, 62]} to={[152, 64]} bend={-5} />
            <HappyEye c={c} x={99} y={88} />
            <HappyEye c={c} x={141} y={88} />
            <Cheeks c={c} />
            <Path d="M103 104 Q120 130 137 104 Z" fill={c.ink} stroke={c.ink} strokeWidth={3} strokeLinejoin="round" />
            <Path d="M111 114 Q120 108 129 114 Q126 121 120 121 Q114 121 111 114Z" fill={c.tongue} />
          </G>,
          hopStyle,
        )}
      </>
    );
  }

  // Sad but kind: head tilted, band slipped, a tear, hands together, a small brave smile.
  return (
    <>
      {layer(
        <>
          <Floor c={c} rx={58} />
          <Body c={c} />
          <Limb c={c} from={[105, 148]} via={[92, 166]} to={[111, 166]} hand={9.5} />
          <Limb c={c} from={[135, 148]} via={[148, 166]} to={[129, 166]} hand={9.5} />
        </>,
      )}
      <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: origin(120, 130) }, tiltStyle]}>
        <Art size={size}>
          <Head c={c} />
          <Headband c={c} clip={clip} slip={7} />
          <Brow c={c} from={[89, 72]} to={[108, 64]} bend={2} />
          <Brow c={c} from={[132, 64]} to={[151, 72]} bend={2} />
          <Cheeks c={c} />
          <Line c={c.ink} d="M112 115 Q120 120 128 115" width={4.5} />
        </Art>
        <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: origin(120, 90) }, blinkStyle]}>
          <Art size={size}>
            <Eye c={c} x={99} y={90} py={4} lid={9} lidTilt={-3} />
            <Eye c={c} x={141} y={90} py={4} lid={9} lidTilt={3} />
          </Art>
        </Animated.View>
        <Art size={size} style={StyleSheet.absoluteFill}>
          <Tear c={c} x={152} y={104} scale={0.9} />
        </Art>
      </Animated.View>
    </>
  );
}

function Art({ size, children, style }: { size: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 240 240" style={style}>
      {children}
    </Svg>
  );
}

type C = { c: MascotPalette };
type Point = [number, number];
const r1 = (n: number) => Math.round(n * 10) / 10;

function Floor({ c, rx, cy = 226, opacity = 1 }: C & { rx: number; cy?: number; opacity?: number }) {
  return <Ellipse cx={120} cy={cy} rx={rx} ry={6.5} fill={c.floor} opacity={opacity} />;
}

/** Feet, the bottom plate with its gloss, and the bar. */
function Body({ c }: C) {
  return (
    <>
      <Ellipse cx={94} cy={216} rx={17} ry={9} fill={c.shade} />
      <Ellipse cx={146} cy={216} rx={17} ry={9} fill={c.shade} />
      <Rect x={66} y={174} width={108} height={38} rx={17} fill={c.body} />
      <Path d="M82 184 H158" stroke={c.highlight} strokeWidth={4} strokeLinecap="round" opacity={0.7} />
      <Rect x={104} y={118} width={32} height={68} rx={12} fill={c.shade} />
    </>
  );
}

/** The top plate, with a soft gloss on its top-left shoulder. */
function Head({ c }: C) {
  return (
    <>
      <Rect x={56} y={34} width={128} height={96} rx={36} fill={c.body} />
      <Line c={c.highlight} d="M70 74 Q70 66 74 60" width={5} opacity={0.85} />
    </>
  );
}

/** The gold sweatband, clipped to the plate, knotted on the right; its tails fly on a jump. */
function Headband({ c, clip, slip = 0, fly = false }: C & { clip: string; slip?: number; fly?: boolean }) {
  return (
    <>
      <Defs>
        <ClipPath id={clip}>
          <Rect x={56} y={34} width={128} height={96} rx={36} />
        </ClipPath>
      </Defs>
      <G clipPath={`url(#${clip})`}>
        <Rect x={40} y={44} width={160} height={15} fill={c.gold} transform={`rotate(${slip} 120 54)`} />
      </G>
      <G transform={`translate(0 ${r1(slip * 0.9)})`}>
        {fly ? (
          <>
            <Path d="M182 50 Q200 30 214 34 Q204 44 186 56Z" fill={c.gold} />
            <Path d="M182 56 Q204 48 218 56 Q204 62 184 62Z" fill={c.goldShade} />
          </>
        ) : (
          <>
            <Path d="M182 50 Q202 46 208 60 Q196 58 184 58Z" fill={c.gold} />
            <Path d="M182 56 Q198 64 198 80 Q190 72 182 62Z" fill={c.goldShade} />
          </>
        )}
        <Circle cx={183} cy={54} r={6} fill={c.goldShade} />
      </G>
    </>
  );
}

function Cheeks({ c }: C) {
  return (
    <>
      <Ellipse cx={80} cy={106} rx={9} ry={5.5} fill={c.cheek} opacity={0.75} />
      <Ellipse cx={160} cy={106} rx={9} ry={5.5} fill={c.cheek} opacity={0.75} />
    </>
  );
}

/** A rubber-hose arm: a curve with round caps and a round hand. */
function Limb({ c, from, via, to, hand = 9.5 }: C & { from: Point; via: Point; to: Point; hand?: number }) {
  return (
    <>
      <Path
        d={`M${from[0]} ${from[1]} Q${via[0]} ${via[1]} ${to[0]} ${to[1]}`}
        fill="none"
        stroke={c.body}
        strokeWidth={13}
        strokeLinecap="round"
      />
      <Circle cx={to[0]} cy={to[1]} r={hand} fill={c.body} />
    </>
  );
}

function Line({ c, d, width, opacity }: { c: string; d: string; width: number; opacity?: number }) {
  return <Path d={d} fill="none" stroke={c} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" opacity={opacity} />;
}

function Brow({ c, from, to, bend }: C & { from: Point; to: Point; bend: number }) {
  const mx = (from[0] + to[0]) / 2;
  const my = (from[1] + to[1]) / 2 + bend;
  return <Line c={c.ink} d={`M${from[0]} ${from[1]} Q${mx} ${my} ${to[0]} ${to[1]}`} width={5} />;
}

/**
 * An open eye: white, pupil, catchlight. `lid` draws a lid in the body colour down from the
 * top, tilted by `lidTilt` (positive drops its right end), following the eye's curve.
 */
function Eye({ c, x, y, px = 0, py = 2, lid = 0, lidTilt = 0 }: C & { x: number; y: number; px?: number; py?: number; lid?: number; lidTilt?: number }) {
  const rx = 13;
  const ry = 15;
  const pr = 8.5;
  let lidPath: string | null = null;
  if (lid) {
    const at = (yy: number) => rx * Math.sqrt(Math.max(0, 1 - ((yy - y) / ry) ** 2));
    const yl = y - ry + lid - lidTilt;
    const yr = y - ry + lid + lidTilt;
    const big = (yl + yr) / 2 > y ? 1 : 0;
    lidPath = `M${r1(x - at(yl) - 0.6)} ${r1(yl)} A${rx + 0.6} ${ry + 0.6} 0 ${big} 1 ${r1(x + at(yr) + 0.6)} ${r1(yr)} Q${x} ${r1((yl + yr) / 2 + 4)} ${r1(x - at(yl) - 0.6)} ${r1(yl)}Z`;
  }
  return (
    <>
      <Ellipse cx={x} cy={y} rx={rx} ry={ry} fill={c.white} />
      <Circle cx={x + px} cy={y + py} r={pr} fill={c.ink} />
      <Circle cx={r1(x + px + pr * 0.38)} cy={r1(y + py - pr * 0.42)} r={r1(pr * 0.36)} fill={c.white} />
      {lidPath ? <Path d={lidPath} fill={c.body} /> : null}
    </>
  );
}

/** A closed, happy eye: an upward arc. */
function HappyEye({ c, x, y }: C & { x: number; y: number }) {
  return <Line c={c.ink} d={`M${x - 11} ${y + 4} Q${x} ${y - 11} ${x + 11} ${y + 4}`} width={6} />;
}

function Tear({ c, x, y, scale: s }: C & { x: number; y: number; scale: number }) {
  return (
    <Path
      d={`M${x} ${y} C${r1(x + 5 * s)} ${r1(y + 8 * s)} ${r1(x + 6 * s)} ${r1(y + 12 * s)} ${x} ${r1(y + 14 * s)} C${r1(x - 6 * s)} ${r1(y + 12 * s)} ${r1(x - 5 * s)} ${r1(y + 8 * s)} ${x} ${y}Z`}
      fill={c.tear}
    />
  );
}

/** A four-point sparkle. */
function Sparkle({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) {
  const k = r * 0.18;
  return (
    <Path
      d={`M${x} ${r1(y - r)} Q${r1(x + k)} ${r1(y - k)} ${r1(x + r)} ${y} Q${r1(x + k)} ${r1(y + k)} ${x} ${r1(y + r)} Q${r1(x - k)} ${r1(y + k)} ${r1(x - r)} ${y} Q${r1(x - k)} ${r1(y - k)} ${x} ${r1(y - r)}Z`}
      fill={fill}
    />
  );
}

function Confetti({ x, y, w, h, rotate, fill }: { x: number; y: number; w: number; h: number; rotate: number; fill: string }) {
  return (
    <Rect
      x={r1(x - w / 2)}
      y={r1(y - h / 2)}
      width={w}
      height={h}
      rx={r1(Math.min(w, h) / 2)}
      fill={fill}
      transform={`rotate(${rotate} ${x} ${y})`}
    />
  );
}

/**
 * Rep beside one short line: a missed streak, a first application, Home when nothing needs
 * attention. Rep is decorative; the line is what a screen reader hears.
 */
export function RepNote({
  pose,
  line,
  color,
  size = RepSize.note,
  style,
  children,
}: {
  pose: RepPose;
  line: string;
  /** The line's colour: the page's secondary text unless a screen asks otherwise. */
  color: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
  /** In place of the plain line, for a line with its own styling. */
  children?: ReactNode;
}) {
  return (
    <View style={[styles.note, style]}>
      <Rep pose={pose} size={size} />
      <View style={styles.noteText}>{children ?? <Text style={[styles.noteLine, { color }]}>{line}</Text>}</View>
    </View>
  );
}


const styles = StyleSheet.create({
  feet: {
    // Rep pops up from the floor, not from the middle.
    transformOrigin: '50% 92%',
  },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  noteText: {
    flex: 1,
    minWidth: 0,
  },
  noteLine: {
    ...Type.subhead,
    // Beside Rep the line reads from Rep outwards, even in a centred card.
    textAlign: 'left',
  },
});
