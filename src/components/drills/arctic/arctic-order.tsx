import { useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Button } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useCountdown } from '@/hooks/use-countdown';
import { usePalette } from '@/hooks/use-palette';
import { roundPoints, roundsReadout } from '@/lib/drills/arctic-shores-style-tasks';
import {
  ARCTIC_CEILINGS,
  ORDER_COLOURS,
  ORDER_ROTATIONS,
  ORDER_ROUNDS,
  ORDER_SECONDS,
  ORDER_SHAPES,
  ORDER_SIZES,
  describeOrderFigure,
  sameOrderFigure,
  type OrderColour,
  type OrderFigure,
  type OrderRotation,
  type OrderShape,
  type OrderSize,
} from '@/lib/drills/site/arctic-tasks';
import { COLOUR_HEX } from '@/lib/drills/site/inductive-tiles';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

import { OrderFigureArt, ShapeIcon } from './arctic-shapes';
import {
  EmptyTask,
  Option,
  TaskMessage,
  TaskPrompt,
  TaskStatus,
  kitStyles,
  useTaskEnd,
  useTimeouts,
  type ArcticTaskProps,
} from './arctic-kit';

type Choice = { shape?: OrderShape; colour?: OrderColour; size?: OrderSize; rotation?: OrderRotation };

const SIZE_LABELS: Record<OrderSize, string> = { small: 'Small', medium: 'Medium', large: 'Large' };
const GAP = Spacing.two;

/** Four figures follow rules for shape, colour, size and rotation: build the fifth. */
export function OrderTask({ session, onDone }: ArcticTaskProps) {
  const palette = usePalette();
  const rounds = session.order;
  const { ended, end, isEnded } = useTaskEnd(onDone);
  const schedule = useTimeouts();
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<Choice>({});
  const [message, setMessage] = useState<string | null>(null);
  const [correct, setCorrect] = useState(0);
  const [rowWidth, setRowWidth] = useState(0);
  const indexRef = useRef(0);
  const correctRef = useRef(0);
  const timedOutRef = useRef(0);
  const lockedRef = useRef(false);

  const finish = () => {
    end(
      roundPoints(correctRef.current, ARCTIC_CEILINGS.order, ORDER_ROUNDS),
      roundsReadout(correctRef.current, rounds.length, timedOutRef.current),
    );
  };

  const settle = (figure: OrderFigure | null) => {
    if (lockedRef.current || isEnded()) return;
    lockedRef.current = true;
    const at = indexRef.current;
    const answer = rounds[at].answer;
    const right = figure !== null && sameOrderFigure(figure, answer);
    if (right) {
      correctRef.current += 1;
      setCorrect(correctRef.current);
      hapticCorrect();
    } else {
      if (figure === null) timedOutRef.current += 1;
      hapticWrong();
    }
    setMessage(
      right
        ? 'Right.'
        : `${figure === null ? 'Time. ' : 'Not that one. '}The next figure was a ${describeOrderFigure(answer)}.`,
    );
    schedule(() => {
      lockedRef.current = false;
      setChoice({});
      setMessage(null);
      if (at + 1 >= rounds.length) {
        finish();
        return;
      }
      indexRef.current = at + 1;
      setIndex(at + 1);
    }, 1200);
  };

  const secondsLeft = Math.ceil(
    useCountdown({ ms: ORDER_SECONDS * 1000, resetKey: index, active: !ended && rounds.length > 0, stepMs: 1000 }, () => settle(null)) / 1000,
  );

  if (rounds.length === 0) {
    return <EmptyTask onSkip={() => end(0, 'No rounds could be drawn.')} />;
  }

  const round = rounds[Math.min(index, rounds.length - 1)];
  const { shape, colour, size, rotation } = choice;
  const built: OrderFigure | null =
    shape && colour && size && rotation !== undefined ? { shape, colour, size, rotation } : null;
  const tile = rowWidth > 0 ? (rowWidth - GAP * 4) / 5 : 0;
  const art = Math.max(0, tile - 8);
  const pick = (next: Choice) => setChoice((current) => ({ ...current, ...next }));

  return (
    <View style={styles.container}>
      <TaskPrompt>Build the fifth figure. The notch marks the top.</TaskPrompt>
      <View style={styles.figures} onLayout={(event) => setRowWidth(event.nativeEvent.layout.width)}>
        {round.shown.map((figure, i) => (
          <View
            key={i}
            style={[styles.tile, { width: tile, height: tile, backgroundColor: palette.muted }]}
            accessible
            accessibilityRole="image"
            accessibilityLabel={`Figure ${i + 1}: ${describeOrderFigure(figure)}`}>
            {art > 0 ? <OrderFigureArt figure={figure} size={art} notchColor={palette.surface} /> : null}
          </View>
        ))}
        <View
          style={[styles.tile, { width: tile, height: tile, backgroundColor: palette.tintSoft }]}
          accessible
          accessibilityRole="image"
          accessibilityLabel={built ? `Your figure: ${describeOrderFigure(built)}` : 'Your figure, not built yet'}>
          {built && art > 0 ? (
            <OrderFigureArt figure={built} size={art} notchColor={palette.surface} />
          ) : (
            <Text style={[styles.question, { color: palette.tint }]}>?</Text>
          )}
        </View>
      </View>

      <View style={styles.menus}>
        <Menu label="Shape">
          {ORDER_SHAPES.map((value) => (
            <Option key={value} label={value} selected={shape === value} onPress={() => pick({ shape: value })}>
              <ShapeIcon shape={value} size={24} color={palette.text} />
            </Option>
          ))}
        </Menu>
        <Menu label="Colour">
          {ORDER_COLOURS.map((value) => (
            <Option key={value} label={value} selected={colour === value} onPress={() => pick({ colour: value })}>
              <View style={[styles.swatch, { backgroundColor: COLOUR_HEX[value] }]} />
            </Option>
          ))}
        </Menu>
        <Menu label="Size">
          {ORDER_SIZES.map((value) => (
            <Option key={value} label={SIZE_LABELS[value]} selected={size === value} onPress={() => pick({ size: value })}>
              <Text style={[styles.optionLabel, { color: palette.text }]}>{SIZE_LABELS[value]}</Text>
            </Option>
          ))}
        </Menu>
        <Menu label="Rotation">
          {ORDER_ROTATIONS.map((value) => (
            <Option
              key={value}
              label={`${value} degrees`}
              selected={rotation === value}
              onPress={() => pick({ rotation: value })}>
              <Text style={[styles.optionLabel, { color: palette.text }]}>{value}°</Text>
            </Option>
          ))}
        </Menu>
      </View>

      <Button label="Submit figure" onPress={() => built && settle(built)} disabled={!built || message !== null} />
      <TaskStatus seconds={secondsLeft}>
        Round {Math.min(index + 1, ORDER_ROUNDS)} of {rounds.length} · {correct} right
      </TaskStatus>
      <TaskMessage>{message}</TaskMessage>
    </View>
  );
}

function Menu({ label, children }: { label: string; children: ReactNode }) {
  const palette = usePalette();
  return (
    <View style={styles.menu} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Text style={[kitStyles.caption, { color: palette.textSecondary }]}>{label.toUpperCase()}</Text>
      <View style={styles.options}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.four,
  },
  figures: {
    flexDirection: 'row',
    gap: GAP,
  },
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.small,
  },
  question: {
    fontSize: 24,
    fontWeight: '700',
  },
  menus: {
    gap: Spacing.three,
  },
  menu: {
    gap: Spacing.two,
  },
  options: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  swatch: {
    width: 22,
    height: 22,
    borderRadius: 11,
  },
  optionLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
});
