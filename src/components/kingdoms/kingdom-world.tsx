import { useCallback, useId, useMemo, useRef, useState } from 'react';
import { FlatList, StyleSheet, useWindowDimensions, View, type ListRenderItem, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { KingdomCrest } from '@/components/kingdoms/kingdom-crest';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { Radius, Spacing, Tabular, Type } from '@/constants/theme';
import { usePalette, useScheme } from '@/hooks/use-palette';
import { READABLE_WIDTH } from '@/lib/adaptive';
import { hapticSelect } from '@/lib/haptics';
import { lockedTone, mixHex, STARS, worldLabel, worldSky, worldStatus, type WorldState } from '@/lib/dashboard/kingdom-worlds';
import { KINGDOMS, kingdomIndexFor, type Kingdom } from '@/lib/dashboard/kingdoms';
import { questRoad } from '@/lib/dashboard/quest-road';

/**
 * The quest road as worlds, after simplytk.com/progress: each made-up university is its own
 * place in the quest sky (dusk by day, a starry night in the dark), lit by its own glows,
 * with its island floating in the middle and its crest standing on it. The site flies a 3D
 * camera along a chain of islands; here the worlds are cards you swipe through, with the
 * site's row of dots underneath to jump between them. Reached worlds are in full colour,
 * yours is outlined, and the ones ahead are stone grey with a padlock on the crest.
 */

const WORLD_HEIGHT = 340;
const GAP = Spacing.two;
/** How much of the next world shows at each side, so the road reads as swipeable. */
const PEEK = Spacing.five;

/** A world's sky: the base gradient, the kingdom's glows and, at night, a few stars. */
export function WorldSky({ kingdom, locked, width, height }: { kingdom: Kingdom; locked: boolean; width: number; height: number }) {
  const scheme = useScheme();
  const sky = worldSky(kingdom.id, scheme, locked);
  const id = `sky${useId().replace(/[^A-Za-z0-9]/g, '')}`;
  if (width <= 0) return null;
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <LinearGradient id={`${id}-base`} x1="0" y1="0" x2="0" y2="1">
          {sky.base.map((colour, index) => (
            <Stop key={index} offset={index / (sky.base.length - 1)} stopColor={colour} />
          ))}
        </LinearGradient>
        {sky.glows.map((glow, index) => (
          <RadialGradient key={index} id={`${id}-g${index}`} cx="0.5" cy="0.5" r="0.5">
            <Stop offset="0" stopColor={glow.colour} stopOpacity={glow.opacity} />
            <Stop offset="1" stopColor={glow.colour} stopOpacity={0} />
          </RadialGradient>
        ))}
      </Defs>
      <Rect width={width} height={height} fill={`url(#${id}-base)`} />
      {sky.glows.map((glow, index) => (
        <Ellipse
          key={index}
          cx={glow.cx * width}
          cy={glow.cy * height}
          rx={glow.rx * width}
          ry={glow.ry * height}
          fill={`url(#${id}-g${index})`}
        />
      ))}
      {sky.stars
        ? STARS.map((star, index) => (
            <Circle key={index} cx={star.x * width} cy={star.y * height * 0.7} r={star.r * 0.6} fill="#ffffff" opacity={star.opacity} />
          ))
        : null}
    </Svg>
  );
}

/**
 * A world's floating island, after the site's: a round terraced platform in the university's
 * colour with a striped rim and crystal spikes underneath, growing a little along the road.
 * Ahead of you it is stone, as the site's dark islands are.
 */
function Island({ kingdom, index, locked }: { kingdom: Kingdom; index: number; locked: boolean }) {
  const id = `island${useId().replace(/[^A-Za-z0-9]/g, '')}`;
  const tone = locked ? lockedTone : (colour: string) => colour;
  const top = tone(mixHex(kingdom.colour, '#ffffff', 0.25));
  const rim = tone(mixHex(kingdom.colour, '#000000', 0.25));
  const stripe = tone(mixHex(kingdom.colour, '#000000', 0.45));
  const rock = tone('#5d4c55');
  const crystal = tone('#3a2c55');
  // The site's islands grow along the road (1.75 + 0.09 per stop).
  const r = 64 * ((1.75 + index * 0.09) / 2.38);
  const cx = 90;
  const cy = 30;
  const ry = r * 0.28;
  const depth = 10;
  const spikes = [-0.62, -0.3, 0, 0.32, 0.6].map((share, n) => {
    const x = cx + share * r;
    const length = (n === 2 ? 34 : n % 2 ? 24 : 16) * (r / 64);
    const half = (n === 2 ? 11 : 8) * (r / 64);
    return `M${x - half} ${cy + depth + ry * 0.6}L${x} ${cy + depth + ry * 0.6 + length}L${x + half} ${cy + depth + ry * 0.6}Z`;
  });
  return (
    <Svg width={180} height={96} viewBox="0 0 180 96" pointerEvents="none">
      <Defs>
        <RadialGradient id={`${id}-glow`} cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0" stopColor={kingdom.colour} stopOpacity={locked ? 0 : 0.45} />
          <Stop offset="1" stopColor={kingdom.colour} stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id={`${id}-top`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={mixHex(top, '#ffffff', 0.2)} />
          <Stop offset="1" stopColor={top} />
        </LinearGradient>
      </Defs>
      <Ellipse cx={cx} cy={cy + 26} rx={r * 1.25} ry={30} fill={`url(#${id}-glow)`} />
      {spikes.map((d, n) => (
        <Path key={n} d={d} fill={n % 2 ? crystal : rock} />
      ))}
      {/* The rim: the platform's side, striped. */}
      <Path d={`M${cx - r} ${cy}V${cy + depth}A${r} ${ry} 0 0 0 ${cx + r} ${cy + depth}V${cy}Z`} fill={rim} />
      <Path d={`M${cx - r} ${cy + depth * 0.5}A${r} ${ry} 0 0 0 ${cx + r} ${cy + depth * 0.5}`} fill="none" stroke={stripe} strokeWidth={2} />
      {/* The terraced top: a lawn and a raised inner terrace. */}
      <Ellipse cx={cx} cy={cy} rx={r} ry={ry} fill={`url(#${id}-top)`} />
      <Ellipse cx={cx} cy={cy - 3} rx={r * 0.62} ry={ry * 0.62} fill={mixHex(top, '#ffffff', 0.3)} opacity={0.9} />
    </Svg>
  );
}

/** One university as a world: its sky, island and crest, its name, title and line. */
export function WorldCard({
  kingdom,
  index,
  state,
  points,
  width,
}: {
  kingdom: Kingdom;
  index: number;
  state: WorldState;
  points: number;
  width: number;
}) {
  const palette = usePalette();
  const locked = state === 'ahead';
  const current = state === 'current';
  const statusColor = current ? palette.tint : locked ? palette.textSecondary : palette.success;
  return (
    <View
      accessible
      accessibilityLabel={worldLabel(kingdom, index, state, points)}
      style={[
        styles.world,
        { width, backgroundColor: palette.surface },
        current && { borderColor: palette.tint, borderWidth: 1.5 },
      ]}>
      <WorldSky kingdom={kingdom} locked={locked} width={width} height={WORLD_HEIGHT} />
      <View style={styles.worldTop}>
        <Text style={[styles.count, Tabular, { color: palette.textSecondary }]}>{`World ${index + 1} of ${KINGDOMS.length}`}</Text>
        <Text style={[styles.badge, { color: statusColor }]}>{current ? 'You are here' : locked ? 'Locked' : 'Reached'}</Text>
      </View>
      <View style={styles.stage}>
        <View style={styles.crest}>
          <KingdomCrest kingdom={kingdom} locked={locked} size={96} />
        </View>
        <View style={styles.island}>
          <Island kingdom={kingdom} index={index} locked={locked} />
        </View>
      </View>
      <View style={styles.words}>
        <Text style={[styles.name, { color: locked ? palette.textSecondary : palette.text }]}>{kingdom.name}</Text>
        <Text style={[styles.title, { color: palette.text }]}>{kingdom.title}</Text>
        <Text style={[styles.tagline, { color: palette.textSecondary }]} numberOfLines={2}>
          {kingdom.tagline}
        </Text>
        <Text style={[styles.status, Tabular, { color: statusColor }]}>{worldStatus(kingdom, state, points)}</Text>
      </View>
    </View>
  );
}

/**
 * Every world in road order, swiped one at a time, opening on yours. The dots underneath
 * jump to a world: open ones in their colour, the ones ahead grey, the shown one larger.
 */
export function WorldRoad({ points }: { points: number }) {
  const palette = usePalette();
  const reduceMotion = useReducedMotion();
  const here = kingdomIndexFor(points);
  // The window's width (to the readable column) stands in until the road has measured itself.
  const window = useWindowDimensions();
  const [width, setWidth] = useState(() => Math.min(window.width, READABLE_WIDTH));
  const [shown, setShown] = useState(here);
  const list = useRef<FlatList<Kingdom>>(null);
  const cardWidth = Math.max(0, width - 2 * PEEK);
  const step = cardWidth + GAP;

  // A climb while the screen is open moves the road on to the new world (the list remounts there).
  const [was, setWas] = useState(here);
  if (was !== here) {
    setWas(here);
    setShown(here);
  }

  const states = useMemo(() => questRoad(points).map((stop): WorldState => stop.state), [points]);

  const renderItem = useCallback<ListRenderItem<Kingdom>>(
    ({ item, index }) => <WorldCard kingdom={item} index={index} state={states[index]} points={points} width={cardWidth} />,
    [states, points, cardWidth],
  );

  const onSettle = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (step <= 0) return;
    const index = Math.min(KINGDOMS.length - 1, Math.max(0, Math.round(event.nativeEvent.contentOffset.x / step)));
    if (index !== shown) {
      setShown(index);
      hapticSelect();
    }
  };

  const jump = (index: number) => {
    setShown(index);
    list.current?.scrollToOffset({ offset: index * step, animated: !reduceMotion });
  };

  return (
    <View style={styles.road} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {cardWidth > 0 ? (
        <FlatList
          key={here}
          ref={list}
          data={KINGDOMS}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={step}
          decelerationRate="fast"
          disableIntervalMomentum
          initialScrollIndex={here}
          getItemLayout={(_, index) => ({ length: step, offset: step * index, index })}
          contentContainerStyle={{ paddingHorizontal: PEEK }}
          ItemSeparatorComponent={Separator}
          onMomentumScrollEnd={onSettle}
          accessibilityLabel="Quest worlds"
        />
      ) : (
        <View style={{ height: WORLD_HEIGHT }} />
      )}
      <View style={styles.dots} accessibilityRole="tablist" accessibilityLabel="Universities">
        {KINGDOMS.map((kingdom, index) => {
          const open = index <= here;
          const on = index === shown;
          return (
            <PressableScale
              key={kingdom.id}
              accessibilityRole="tab"
              accessibilityLabel={kingdom.name}
              accessibilityState={{ selected: on }}
              onPress={() => jump(index)}
              haptic
              hitSlop={8}
              style={styles.dot}>
              <View
                style={[
                  styles.dotMark,
                  on && styles.dotOn,
                  { backgroundColor: open ? kingdom.colour : palette.faint, opacity: on ? 1 : open ? 0.7 : 0.35 },
                ]}
              />
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

function Separator() {
  return <View style={{ width: GAP }} />;
}

const styles = StyleSheet.create({
  road: { marginHorizontal: -Spacing.four, gap: Spacing.two },
  world: { height: WORLD_HEIGHT, borderRadius: Radius.card, overflow: 'hidden', padding: Spacing.four, justifyContent: 'space-between' },
  worldTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: Spacing.two },
  count: { ...Type.footnote, fontWeight: '500' },
  badge: { ...Type.footnote, fontWeight: '600' },
  stage: { alignItems: 'center', justifyContent: 'center' },
  crest: { zIndex: 1, marginBottom: -40 },
  island: { alignItems: 'center' },
  words: { gap: 2 },
  name: { ...Type.title2 },
  title: { ...Type.subhead, fontWeight: '500' },
  tagline: { ...Type.footnote },
  status: { ...Type.footnote, fontWeight: '600', marginTop: Spacing.one },
  dots: { flexDirection: 'row', justifyContent: 'center' },
  dot: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  dotMark: { width: 8, height: 8, borderRadius: 4 },
  dotOn: { width: 11, height: 11, borderRadius: 5.5 },
});
