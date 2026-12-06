import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, View, type AccessibilityActionEvent } from 'react-native';
import {
  GestureDetector,
  useCompetingGestures,
  usePanGesture,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { usePalette } from '@/hooks/use-palette';
import {
  corridorsFor,
  dragMove,
  dragOffset,
  dragSteps,
  pieceColour,
  reachOf,
  type Reach,
} from '@/lib/drills/motion';
import {
  describeMove,
  describePiece,
  isSolved,
  type Direction,
  type MotionMove,
  type MotionPiece,
  type MotionPuzzle,
  type Positions,
} from '@/lib/drills/site/motion-puzzle';

/** A tapped slide: quick and ease-out, under interface-design's 300 ms. */
const SLIDE = { duration: 180, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System };
/** A dropped piece settles into its cell with a little give and no wobble. */
const SETTLE = { damping: 26, stiffness: 420, mass: 0.6, reduceMotion: ReduceMotion.System };
/** Finger travel before a drag picks its axis. */
const AXIS_LOCK = 6;

type Props = {
  puzzle: MotionPuzzle;
  positions: Positions;
  /** The board's width and height in points. */
  size: number;
  /**
   * Plays a move and says whether it was taken. Null draws a still board: the example, and
   * the review before it is played.
   */
  onMove: ((move: MotionMove) => boolean) | null;
  selected?: number | null;
  onSelect?: (piece: number | null) => void;
  /** Pieces follow the finger. Off on boards inside a scrolling list, where taps still work. */
  drag?: boolean;
  label: string;
};

/**
 * The Motion board. Tap a piece and dots show every cell it can be sent to; tap a dot to send
 * it. Or drag the piece: it follows the finger along one axis, stops at the last free cell
 * with a little give, and lands on the nearest whole cell. A tap and a drag make the same
 * move, so the move count never depends on which was used. Screen readers get each piece as
 * a button with actions that slide it as far as it goes.
 */
export function MotionBoard({ puzzle, positions, size, onMove, selected = null, onSelect, drag = true, label }: Props) {
  const palette = usePalette();
  const cell = size / puzzle.size;
  const solved = isSolved(puzzle, positions);
  const corridors = useMemo(
    () => (onMove && selected !== null ? corridorsFor(puzzle, positions, selected) : new Map<string, MotionMove>()),
    [onMove, puzzle, positions, selected],
  );
  const lines = Array.from({ length: puzzle.size - 1 }, (_, i) => (i + 1) * cell);

  return (
    <View
      accessibilityLabel={label}
      style={[styles.board, { width: size, height: size, backgroundColor: palette.muted }]}>
      <Pressable
        accessible={false}
        style={StyleSheet.absoluteFill}
        onPress={() => onSelect?.(null)}
        disabled={!onMove}
      />
      {lines.map((at) => (
        <View
          key={`v${at}`}
          pointerEvents="none"
          style={[styles.lineV, { left: at, backgroundColor: palette.border }]}
        />
      ))}
      {lines.map((at) => (
        <View
          key={`h${at}`}
          pointerEvents="none"
          style={[styles.lineH, { top: at, backgroundColor: palette.border }]}
        />
      ))}

      {puzzle.walls.map((wall) => (
        <View
          key={`wall-${wall.row}-${wall.col}`}
          pointerEvents="none"
          accessible
          accessibilityLabel={`Wall at row ${wall.row + 1}, column ${wall.col + 1}`}
          style={[
            styles.wall,
            {
              left: wall.col * cell,
              top: wall.row * cell,
              width: cell,
              height: cell,
              backgroundColor: palette.faint,
            },
          ]}
        />
      ))}

      <View
        pointerEvents="none"
        accessible
        accessibilityLabel={`Exit at row ${puzzle.target.row + 1}, column ${puzzle.target.col + 1}`}
        style={[
          styles.exitCell,
          { left: puzzle.target.col * cell, top: puzzle.target.row * cell, width: cell, height: cell },
        ]}>
        <View
          style={[
            styles.exit,
            {
              width: cell * 0.62,
              height: cell * 0.62,
              borderColor: solved ? palette.success : palette.text,
              opacity: solved ? 1 : 0.7,
            },
          ]}
        />
      </View>

      {puzzle.pieces.map((piece, index) => {
        const at = positions[index];
        if (!at) return null;
        return (
          <MotionPieceView
            key={index}
            puzzle={puzzle}
            positions={positions}
            piece={piece}
            index={index}
            row={at.row}
            col={at.col}
            cell={cell}
            active={!!onMove}
            drag={drag}
            selected={selected === index}
            solved={solved && piece.kind === 'ball'}
            onMove={onMove}
            onSelect={onSelect}
          />
        );
      })}

      {[...corridors.entries()].map(([key, move]) => {
        const [row, col] = key.split(':').map(Number);
        return (
          <Pressable
            key={`go-${key}`}
            accessibilityRole="button"
            accessibilityLabel={describeMove(puzzle, move)}
            onPress={() => {
              onMove?.(move);
              onSelect?.(null);
            }}
            style={({ pressed }) => [
              styles.go,
              {
                left: col * cell,
                top: row * cell,
                width: cell,
                height: cell,
                backgroundColor: pressed ? palette.tintSoft : 'transparent',
              },
            ]}>
            <View style={[styles.dot, { backgroundColor: palette.tint }]} />
          </Pressable>
        );
      })}
    </View>
  );
}

type PieceProps = {
  puzzle: MotionPuzzle;
  positions: Positions;
  piece: MotionPiece;
  index: number;
  row: number;
  col: number;
  cell: number;
  active: boolean;
  drag: boolean;
  selected: boolean;
  solved: boolean;
  onMove: ((move: MotionMove) => boolean) | null;
  onSelect?: (piece: number | null) => void;
};

const DIRECTION_ACTIONS: { name: Direction; label: string }[] = [
  { name: 'U', label: 'Slide up' },
  { name: 'D', label: 'Slide down' },
  { name: 'L', label: 'Slide left' },
  { name: 'R', label: 'Slide right' },
];

function MotionPieceView({
  puzzle,
  positions,
  piece,
  index,
  row,
  col,
  cell,
  active,
  drag,
  selected,
  solved,
  onMove,
  onSelect,
}: PieceProps) {
  const palette = usePalette();
  const reach = useMemo<Reach>(() => reachOf(puzzle, positions, index), [puzzle, positions, index]);

  // Where the piece is drawn, in points. Its cell comes from the props; a drag moves it from there.
  const x = useSharedValue(col * cell);
  const y = useSharedValue(row * cell);
  const homeX = useSharedValue(col * cell);
  const homeY = useSharedValue(row * cell);
  const free = useSharedValue<Reach>(reach);
  const axis = useSharedValue<0 | 1 | 2>(0);

  useEffect(() => {
    homeX.set(col * cell);
    homeY.set(row * cell);
    x.set(withTiming(col * cell, SLIDE));
    y.set(withTiming(row * cell, SLIDE));
  }, [row, col, cell, x, y, homeX, homeY]);

  useEffect(() => {
    free.set(reach);
  }, [reach, free]);

  // The gestures' callbacks can outlive a render, so they read the latest handlers from here.
  const latest = useRef({ onMove, onSelect, selected });
  useEffect(() => {
    latest.current = { onMove, onSelect, selected };
  });

  const commit = useCallback(
    (move: MotionMove) => {
      const taken = latest.current.onMove?.(move) ?? false;
      latest.current.onSelect?.(null);
      // A move the game refused (the board changed under the finger, or the move limit) puts
      // the piece back where it is; a taken one is placed by the new props.
      if (!taken) {
        x.set(withSpring(homeX.get(), SETTLE));
        y.set(withSpring(homeY.get(), SETTLE));
      }
    },
    [x, y, homeX, homeY],
  );
  const toggle = useCallback(() => {
    const { onSelect: select, selected: isSelected } = latest.current;
    select?.(isSelected ? null : index);
  }, [index]);
  const pickUp = useCallback(() => latest.current.onSelect?.(null), []);

  const pan = usePanGesture({
    enabled: active && drag,
    minDistance: 4,
    onActivate: () => {
      'worklet';
      axis.set(0);
      x.set(homeX.get());
      y.set(homeY.get());
      scheduleOnRN(pickUp);
    },
    onUpdate: (event) => {
      'worklet';
      const reachNow = free.get();
      let lock = axis.get();
      if (lock === 0) {
        const dx = Math.abs(event.translationX);
        const dy = Math.abs(event.translationY);
        if (Math.max(dx, dy) < AXIS_LOCK) return;
        lock = dx >= dy ? 1 : 2;
        axis.set(lock);
      }
      if (lock === 1) {
        x.set(homeX.get() + dragOffset(event.translationX, cell, reachNow.L, reachNow.R));
      } else {
        y.set(homeY.get() + dragOffset(event.translationY, cell, reachNow.U, reachNow.D));
      }
    },
    onDeactivate: (event) => {
      'worklet';
      const lock = axis.get();
      axis.set(0);
      // A drag the system took away (a call, a scroll) goes back where it was.
      if (event.canceled) {
        x.set(withSpring(homeX.get(), SETTLE));
        y.set(withSpring(homeY.get(), SETTLE));
        return;
      }
      const reachNow = free.get();
      let move: MotionMove | null = null;
      if (lock === 1) {
        const steps = dragSteps(x.get() - homeX.get(), cell, reachNow.L, reachNow.R);
        x.set(withSpring(homeX.get() + steps * cell, SETTLE));
        move = dragMove(index, 'x', steps);
      } else if (lock === 2) {
        const steps = dragSteps(y.get() - homeY.get(), cell, reachNow.U, reachNow.D);
        y.set(withSpring(homeY.get() + steps * cell, SETTLE));
        move = dragMove(index, 'y', steps);
      }
      if (move) scheduleOnRN(commit, move);
    },
  });

  const tap = useTapGesture({
    enabled: active,
    runOnJS: true,
    onDeactivate: (event) => {
      if (!event.canceled) toggle();
    },
  });

  const gesture = useCompetingGestures(pan, tap);

  const placed = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { translateY: y.get() }],
  }));

  const name = describePiece(piece);
  const actions = active
    ? [
        { name: 'activate', label: selected ? 'Put down' : 'Pick up' },
        ...DIRECTION_ACTIONS.filter((action) => reach[action.name] > 0),
      ]
    : undefined;

  const onAction = (event: AccessibilityActionEvent) => {
    const action = event.nativeEvent.actionName;
    if (action === 'activate') {
      toggle();
      return;
    }
    const dir = action as Direction;
    if (reach[dir] > 0) commit({ piece: index, dir, steps: reach[dir] });
  };

  const face = (
    <Animated.View
      accessible
      accessibilityRole={active ? 'button' : 'image'}
      accessibilityLabel={`${name.charAt(0).toUpperCase()}${name.slice(1)} at row ${row + 1}, column ${col + 1}`}
      accessibilityState={active ? { selected } : undefined}
      accessibilityActions={actions}
      onAccessibilityAction={active ? onAction : undefined}
      style={[styles.piece, { width: piece.width * cell, height: piece.height * cell }, placed]}>
      <View
        style={[
          styles.face,
          piece.kind === 'ball' ? styles.ball : styles.block,
          { backgroundColor: pieceColour(piece) },
          selected && { borderWidth: 3, borderColor: palette.text },
          solved && { borderWidth: 3, borderColor: palette.success },
        ]}
      />
    </Animated.View>
  );

  return <GestureDetector gesture={gesture}>{face}</GestureDetector>;
}

const styles = StyleSheet.create({
  board: {
    alignSelf: 'center',
    borderRadius: 12,
    overflow: 'hidden',
  },
  lineV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: StyleSheet.hairlineWidth,
  },
  lineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
  },
  wall: {
    position: 'absolute',
    opacity: 0.6,
  },
  exitCell: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  exit: {
    borderRadius: 999,
    borderWidth: 3,
  },
  piece: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  face: {
    position: 'absolute',
    top: 3,
    left: 3,
    right: 3,
    bottom: 3,
  },
  ball: {
    borderRadius: 999,
  },
  block: {
    borderRadius: 6,
  },
  go: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: '22%',
    height: '22%',
    borderRadius: 999,
    opacity: 0.6,
  },
});
