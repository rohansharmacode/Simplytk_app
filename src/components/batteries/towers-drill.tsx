import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { LevelShell, type LevelResult } from '@/components/drills/level-shell';
import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  canMove,
  generateRun,
  levelPoints,
  moveFloor,
  sameTowers,
  TOWER_CAPACITY,
  TOWERS_LEVELS,
  TOWERS_MAX_SCORE,
  type Towers,
  type TowersLevel,
} from '@/lib/batteries/towers';
import { towersSummary, type TowersLevelResult } from '@/lib/batteries/towers-summary';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

import { Label, Meta, useCountdown } from './kit';

/** A letter on each floor, so the floors never depend on colour alone. */
const FLOOR_LETTERS = ['A', 'B', 'C', 'D', 'E'];
/** The floors' fills: content colours, the same in light and dark, each under white text. */
const FLOOR_COLOURS = ['#2B54E8', '#0E9F6E', '#C2570C', '#D92D20', '#7C3AED'];

function describeTower(tower: number[]): string {
  if (tower.length === 0) return 'empty';
  return `${[...tower]
    .reverse()
    .map((floor) => FLOOR_LETTERS[floor])
    .join(', ')} from the top`;
}

/** simplytk.com/towers: ten levels of the tower planning task, each on its own clock. */
export function TowersDrill() {
  return (
    <LevelShell
      slug="towers"
      intro="Rebuild the target by moving one top floor at a time, in as few moves as you can. Ten levels, each on a clock."
      rules={[
        `Tap a tower to lift its top floor, tap another to drop it. Each holds ${TOWER_CAPACITY}. Plan first: extra moves cost more than seconds.`,
        `A level solved in the fewest moves is worth 100, and each move over that costs 20, down to 20 for any solve. Up to 50 more comes from the share of the clock you left. Run out of time and the level scores nothing.`,
        `Levels run from ${TOWERS_LEVELS[0].minMoves} moves to ${TOWERS_LEVELS[TOWERS_LEVELS.length - 1].minMoves}, out of ${TOWERS_MAX_SCORE} in all.`,
      ]}
      resultLabel="Score">
      {({ finish }) => <Board onFinish={finish} />}
    </LevelShell>
  );
}

/** Seconds since a Date.now() reading, for the planning time and the time bonus. */
function secondsSince(start: number): number {
  return (Date.now() - start) / 1000;
}

function Board({ onFinish }: { onFinish: (result: LevelResult) => void }) {
  const palette = usePalette();
  const [levels] = useState<TowersLevel[]>(() => generateRun());
  const [index, setIndex] = useState(0);
  const [towers, setTowers] = useState<Towers>(() => levels[0].start);
  const [held, setHeld] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const results = useRef<TowersLevelResult[]>([]);
  const levelStart = useRef(0);
  const planning = useRef<number | null>(null);
  const levelDone = useRef(false);
  const level = levels[index];
  useEffect(() => {
    levelStart.current = Date.now();
  }, []);

  const finishLevel = (solved: boolean, made: number) => {
    if (levelDone.current) return;
    levelDone.current = true;
    const elapsed = secondsSince(levelStart.current);
    results.current.push({
      solved,
      moves: made,
      minMoves: level.minMoves,
      planning: planning.current,
      points: levelPoints({
        solved,
        moves: made,
        minMoves: level.minMoves,
        secondsLeft: Math.max(0, level.seconds - elapsed),
        seconds: level.seconds,
      }),
    });
    if (solved) hapticCorrect();
    else hapticWrong();
    if (index + 1 < levels.length) {
      const next = index + 1;
      setIndex(next);
      setTowers(levels[next].start);
      setHeld(null);
      setMoves(0);
      levelStart.current = Date.now();
      planning.current = null;
      levelDone.current = false;
      return;
    }
    const summary = towersSummary(results.current);
    onFinish({ value: summary.total, detail: summary.detail });
  };

  const secondsLeft = useCountdown(level.seconds, () => finishLevel(false, moves), index);

  const onTower = (tower: number) => {
    if (levelDone.current) return;
    if (held === null) {
      if (towers[tower].length > 0) setHeld(tower);
      return;
    }
    if (held === tower) {
      setHeld(null);
      return;
    }
    const moved = moveFloor(towers, held, tower);
    if (!moved) return;
    if (planning.current === null) planning.current = secondsSince(levelStart.current);
    const made = moves + 1;
    setTowers(moved);
    setMoves(made);
    setHeld(null);
    if (sameTowers(moved, level.target)) finishLevel(true, made);
  };

  return (
    <View style={styles.board}>
      <View style={styles.stats} accessibilityLiveRegion="polite">
        <Stat label="Level" value={`${index + 1}`} of={`/${levels.length}`} />
        <Stat label="Moves" value={`${moves}`} of={`/${level.minMoves}`} />
        <Stat label="Time" value={`${secondsLeft}s`} danger={secondsLeft <= 5} />
      </View>

      <View style={styles.targetWrap}>
        <Label center>Target</Label>
        <View
          style={[styles.targetBox, { backgroundColor: palette.tintSoft }]}
          accessible
          accessibilityRole="image"
          accessibilityLabel={`Target. ${level.target
            .map((tower, i) => `Tower ${i + 1}: ${describeTower(tower)}`)
            .join('. ')}`}>
          {level.target.map((tower, i) => (
            <TowerStack key={i} tower={tower} small />
          ))}
        </View>
      </View>

      <Label center>Yours</Label>
      <View style={styles.yours}>
        {towers.map((tower, i) => {
          const blocked = held !== null && held !== i && !canMove(towers, held, i);
          return (
            <Pressable
              key={i}
              accessibilityRole="button"
              accessibilityState={{ selected: held === i }}
              accessibilityLabel={`Tower ${i + 1}: ${describeTower(tower)}. ${
                held === null
                  ? 'Pick up the top floor'
                  : held === i
                    ? 'Put the floor back'
                    : blocked
                      ? 'Full'
                      : 'Put the floor here'
              }`}
              onPress={() => onTower(i)}
              style={({ pressed }) => [
                styles.tower,
                { backgroundColor: held === i ? palette.tintSoft : palette.surface, borderColor: palette.border },
                blocked && styles.blocked,
                pressed && styles.pressed,
              ]}>
              <TowerStack tower={tower} lifted={held === i} />
            </Pressable>
          );
        })}
      </View>
      <Meta center>
        {held !== null ? `Holding the top floor of tower ${held + 1}.` : 'Tap a tower to lift its top floor.'}
      </Meta>
    </View>
  );
}

function Stat({ label, value, of, danger }: { label: string; value: string; of?: string; danger?: boolean }) {
  const palette = usePalette();
  return (
    <View style={styles.stat}>
      <Label>{label}</Label>
      <Text style={[styles.statValue, { color: danger ? palette.danger : palette.text }]}>
        {value}
        {of ? <Text style={[styles.statValue, { color: palette.textSecondary }]}>{of}</Text> : null}
      </Text>
    </View>
  );
}

function TowerStack({ tower, small = false, lifted = false }: { tower: number[]; small?: boolean; lifted?: boolean }) {
  const palette = usePalette();
  const height = small ? 18 : 40;
  return (
    <View style={styles.stack}>
      <View style={styles.floors}>
        {Array.from({ length: TOWER_CAPACITY }, (_, slot) => {
          const floor = tower[slot];
          const top = slot === tower.length - 1;
          if (floor === undefined) return <View key={slot} style={{ height }} />;
          return (
            <View
              key={slot}
              style={[
                styles.floor,
                { height, backgroundColor: FLOOR_COLOURS[floor] },
                lifted && top && styles.lifted,
              ]}>
              <Text style={[styles.floorLetter, { fontSize: small ? 10 : 15 }]}>{FLOOR_LETTERS[floor]}</Text>
            </View>
          );
        })}
      </View>
      <View style={[styles.base, { height: small ? 3 : 5, backgroundColor: palette.border }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  board: {
    padding: Spacing.four,
    gap: Spacing.three,
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  stat: {
    gap: 2,
    alignItems: 'center',
    minWidth: 80,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    ...Tabular,
  },
  targetWrap: {
    alignSelf: 'center',
    width: 200,
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  targetBox: {
    flexDirection: 'row',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.small,
  },
  yours: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  tower: {
    flex: 1,
    paddingHorizontal: Spacing.two,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.two,
    borderRadius: Radius.small,
    borderWidth: StyleSheet.hairlineWidth,
  },
  blocked: {
    opacity: 0.6,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
  },
  stack: {
    flex: 1,
  },
  floors: {
    flexDirection: 'column-reverse',
    gap: 4,
  },
  floor: {
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floorLetter: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  lifted: {
    transform: [{ translateY: -12 }],
  },
  base: {
    marginTop: 4,
    borderRadius: 3,
  },
});
