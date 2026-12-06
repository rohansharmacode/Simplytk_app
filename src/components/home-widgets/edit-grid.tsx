import { SymbolView, type AndroidSymbol, type SFSymbol } from 'expo-symbols';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, StyleSheet, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { PressableScale } from '@/components/pressable-scale';
import { useScrollGesture } from '@/components/scroll-gesture';
import { Text } from '@/components/text';
import { IconTile } from '@/components/ui';
import { cardShadow, Press, Radius, Spacing, Type } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { hapticDrop, hapticPickUp, hapticSelect } from '@/lib/haptics';
import {
  canResize,
  dropCentres,
  gridFrames,
  LAYOUT_VERSION,
  moveWidget,
  nearestIndex,
  WIDGETS,
  type Frame,
  type GridColumns,
  type LayoutItem,
  type WidgetSize,
} from '@/lib/home-widgets/layout';

const GAP = Spacing.three;

/** How long a finger rests on a card before it lifts, as long enough not to steal a scroll. */
const HOLD_MS = 250;

/** The other cards making room: under 300 ms, ease-out. */
const SHIFT = { duration: 200, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System };
/** A card let go glides into its place carrying the finger's speed, without a wobble. */
const SETTLE = { duration: 300, dampingRatio: 0.85, reduceMotion: ReduceMotion.System };
const LIFT = { duration: 150, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System };

/** `order` is the cards' order when it was picked up, as a key, so the move is shown only until it is saved. */
type Drag = { id: string; from: number; to: number; order: string };

const orderOf = (items: LayoutItem[]) => items.map((item) => item.id).join('|');

/**
 * Home in edit mode: every card as a tile of the same height, in Home's order and widths
 * (on a phone small two to a row and large the full width; on a wide window four small or two
 * large to a row). Hold a tile and drag it: it follows the finger
 * 1:1, the others make room, and it settles into place on release. Each tile also has a
 * remove button, a size toggle and screen reader actions to move it without dragging.
 */
export function EditGrid({
  items,
  columns,
  onMove,
  onRemove,
  onResize,
  onDragging,
}: {
  items: LayoutItem[];
  /** Home's columns, so a card lands where Home will draw it. */
  columns: GridColumns;
  onMove: (from: number, to: number) => void;
  onRemove: (id: string) => void;
  onResize: (id: string, size: WidgetSize) => void;
  /** Tells the page to stop scrolling while a card is held. */
  onDragging: (dragging: boolean) => void;
}) {
  const [width, setWidth] = useState(0);
  const { fontScale } = useWindowDimensions();
  // Room for the icon, two lines of title and the corner buttons, growing with the text size.
  const rowHeight = Math.round(70 + 40 * Math.min(fontScale, 2.5));
  const grid = { width, rowHeight, gap: GAP, columns };

  const [drag, setDrag] = useState<Drag | null>(null);
  // The gesture's callbacks can outlive a render, so they read the latest values from here.
  const latest = useRef({ items, grid, drag });
  useEffect(() => {
    latest.current = { items, grid, drag };
  });

  // Where the held card would land at each index, and the index it is over now.
  const centres = useSharedValue<{ x: number; y: number }[]>([]);
  const hover = useSharedValue(-1);

  // On release the saved order changes and the drag clears in separate renders (the store's comes
  // first), so the held move is previewed only while the order is still the one it was made on.
  const previewing = drag !== null && drag.order === orderOf(items);
  const preview = previewing ? moveWidget({ version: LAYOUT_VERSION, items }, drag.from, drag.to).items : items;
  const { frames, height } = gridFrames(preview, grid);

  const pickUp = useCallback(
    (id: string) => {
      const { items: current, grid: size } = latest.current;
      const from = current.findIndex((item) => item.id === id);
      if (from < 0) return;
      centres.set(dropCentres(current, from, size));
      hover.set(from);
      const next = { id, from, to: from, order: orderOf(current) };
      latest.current.drag = next;
      setDrag(next);
      onDragging(true);
      hapticPickUp();
    },
    [centres, hover, onDragging],
  );

  const moveTo = useCallback((to: number) => {
    const current = latest.current.drag;
    if (!current || current.to === to) return;
    latest.current.drag = { ...current, to };
    setDrag({ ...current, to });
    hapticSelect();
  }, []);

  const drop = useCallback(() => {
    const current = latest.current.drag;
    centres.set([]);
    hover.set(-1);
    latest.current.drag = null;
    setDrag(null);
    onDragging(false);
    if (!current) return;
    if (current.to !== current.from) onMove(current.from, current.to);
    hapticDrop();
  }, [centres, hover, onDragging, onMove]);

  // Leaving edit mode mid-drag (or removing the last card) unmounts the grid before the drop.
  const onDraggingRef = useRef(onDragging);
  useEffect(() => {
    onDraggingRef.current = onDragging;
  });
  useEffect(() => () => onDraggingRef.current(false), []);

  return (
    <View
      testID="edit-grid"
      style={{ height: width ? height : undefined }}
      onLayout={(event: LayoutChangeEvent) => setWidth(Math.floor(event.nativeEvent.layout.width))}>
      {width
        ? preview.map((item, index) => (
            <Tile
              key={item.id}
              item={item}
              frame={frames[index]}
              index={items.findIndex((it) => it.id === item.id)}
              count={items.length}
              held={previewing && drag?.id === item.id}
              centres={centres}
              hover={hover}
              onPickUp={pickUp}
              onHover={moveTo}
              onDrop={drop}
              onMove={onMove}
              onRemove={onRemove}
              onResize={onResize}
            />
          ))
        : null}
    </View>
  );
}

function Tile({
  item,
  frame,
  index,
  count,
  held,
  centres,
  hover,
  onPickUp,
  onHover,
  onDrop,
  onMove,
  onRemove,
  onResize,
}: {
  item: LayoutItem;
  frame: Frame;
  /** Its place in the saved order, for the screen reader. */
  index: number;
  count: number;
  held: boolean;
  centres: SharedValue<{ x: number; y: number }[]>;
  hover: SharedValue<number>;
  onPickUp: (id: string) => void;
  onHover: (to: number) => void;
  onDrop: () => void;
  onMove: (from: number, to: number) => void;
  onRemove: (id: string) => void;
  onResize: (id: string, size: WidgetSize) => void;
}) {
  const palette = usePalette();
  const widget = WIDGETS.get(item.id);

  const x = useSharedValue(frame.x);
  const y = useSharedValue(frame.y);
  const w = useSharedValue(frame.width);
  const h = useSharedValue(frame.height);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const velocityX = useSharedValue(0);
  const velocityY = useSharedValue(0);
  const lift = useSharedValue(0);

  // Off the finger, a tile goes where the order puts it: the others glide to make room, and the
  // one just let go settles with the speed it was released at.
  const wasHeld = useRef(false);
  useEffect(() => {
    w.set(frame.width);
    h.set(frame.height);
    if (held) {
      wasHeld.current = true;
      return;
    }
    if (wasHeld.current) {
      wasHeld.current = false;
      x.set(withSpring(frame.x, { ...SETTLE, velocity: velocityX.get() }));
      y.set(withSpring(frame.y, { ...SETTLE, velocity: velocityY.get() }));
    } else {
      x.set(withTiming(frame.x, SHIFT));
      y.set(withTiming(frame.y, SHIFT));
    }
  }, [frame.x, frame.y, frame.width, frame.height, held, x, y, w, h, velocityX, velocityY]);

  // The page's scroll waits for the hold to fail, and never starts once a card is lifted.
  const scroll = useScrollGesture();
  const id = item.id;
  const pan = usePanGesture({
    activateAfterLongPress: HOLD_MS,
    block: scroll ?? undefined,
    onActivate: () => {
      'worklet';
      startX.set(x.get());
      startY.set(y.get());
      lift.set(withTiming(1, LIFT));
      scheduleOnRN(onPickUp, id);
    },
    onUpdate: (event) => {
      'worklet';
      // The tile is the finger: no easing while it is down.
      x.set(startX.get() + event.translationX);
      y.set(startY.get() + event.translationY);
      const to = nearestIndex(centres.get(), x.get() + w.get() / 2, y.get() + h.get() / 2);
      if (to >= 0 && to !== hover.get()) {
        hover.set(to);
        scheduleOnRN(onHover, to);
      }
    },
    onDeactivate: (event) => {
      'worklet';
      velocityX.set(event.velocityX);
      velocityY.set(event.velocityY);
      lift.set(withTiming(0, LIFT));
      scheduleOnRN(onDrop);
    },
  });

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: 1 + 0.03 * lift.get() }],
  }));

  if (!widget) return null;
  const sizeName = item.size === 'large' ? 'large' : 'small';
  const resizable = canResize(item.id);
  const other: WidgetSize = item.size === 'large' ? 'small' : 'large';

  const actions = [
    ...(index > 0 ? [{ name: 'moveUp', label: 'Move up' }] : []),
    ...(index < count - 1 ? [{ name: 'moveDown', label: 'Move down' }] : []),
    { name: 'remove', label: 'Remove from Home' },
    ...(resizable ? [{ name: 'resize', label: other === 'large' ? 'Make large' : 'Make small' }] : []),
  ];

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        style={[
          styles.tile,
          {
            width: frame.width,
            height: frame.height,
            backgroundColor: palette.surface,
            borderColor: palette.hair,
            zIndex: held ? 10 : 0,
          },
          held && cardShadow(palette.shadow),
          style,
        ]}
        accessible
        accessibilityLabel={`${widget.title}, ${sizeName} card, ${index + 1} of ${count}`}
        accessibilityHint="Hold and drag to move it, or use the actions."
        accessibilityActions={actions}
        onAccessibilityAction={(event) => {
          const name = event.nativeEvent.actionName;
          if (name === 'moveUp' || name === 'moveDown') {
            const to = name === 'moveUp' ? index - 1 : index + 1;
            onMove(index, to);
            AccessibilityInfo.announceForAccessibility(`Moved to position ${to + 1} of ${count}`);
          } else if (name === 'remove') onRemove(item.id);
          else if (name === 'resize') onResize(item.id, other);
        }}>
        <IconTile icon={widget.icon} size={32} />
        <Text style={[styles.title, { color: palette.text }]} numberOfLines={2}>
          {widget.title}
        </Text>
        <CornerButton
          corner="left"
          icon={{ ios: 'minus.circle.fill', android: 'do_not_disturb_on' }}
          color={palette.danger}
          label={`Remove ${widget.title}`}
          onPress={() => onRemove(item.id)}
        />
        {resizable ? (
          <CornerButton
            corner="right"
            icon={
              item.size === 'large'
                ? { ios: 'arrow.down.right.and.arrow.up.left', android: 'close_fullscreen' }
                : { ios: 'arrow.up.left.and.arrow.down.right', android: 'open_in_full' }
            }
            color={palette.tint}
            label={`Make ${widget.title} ${other}`}
            onPress={() => onResize(item.id, other)}
          />
        ) : null}
      </Animated.View>
    </GestureDetector>
  );
}

function CornerButton({
  corner,
  icon,
  color,
  label,
  onPress,
}: {
  corner: 'left' | 'right';
  icon: { ios: SFSymbol; android: AndroidSymbol };
  color: string;
  label: string;
  onPress: () => void;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      // 28 pt drawn, 44 pt to touch.
      hitSlop={8}
      haptic
      scaleTo={Press.scale}
      onPress={onPress}
      style={[styles.corner, corner === 'left' ? styles.cornerLeft : styles.cornerRight]}>
      <SymbolView name={{ ...icon, web: icon.android }} tintColor={color} size={22} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  tile: {
    position: 'absolute',
    left: 0,
    top: 0,
    borderRadius: Radius.card,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.six,
    paddingVertical: Spacing.three,
  },
  title: {
    ...Type.subhead,
    fontWeight: '500',
    textAlign: 'center',
  },
  corner: {
    position: 'absolute',
    top: Spacing.one,
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cornerLeft: {
    left: Spacing.one,
  },
  cornerRight: {
    right: Spacing.one,
  },
});
