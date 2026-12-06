import {
  BALLOON_MAX_PUMPS,
  balloonOptimalPumps,
  NEURO_CEILINGS,
  TRADING_CEILINGS,
  WITHHOLD_DIGIT,
} from '@/lib/batteries/battery-games';

import { BatteryRunner, type SubGame } from './battery-runner';
import { ActivateGame, CollectGame, ConnectGame, SynchroniseGame } from './neuro-games';
import { BalloonGame, CodeCompareGame, IndicatorGame, NumberBoxGame, PatternGuessGame } from './trading-games';

type Empty = Record<string, never>;
const emptySession = (): Empty => ({});

/** simplytk.com/battery: five short trading-style games, back to back. */
export const TRADING_BATTERY: SubGame<Empty>[] = [
  {
    key: 'number_box',
    name: 'Number Box',
    brief: 'Make the target from all four numbers, using + - × ÷ and brackets.',
    measures: 'Arithmetic under a clock, and searching a space rather than following a method',
    seconds: 150,
    maxPoints: 50,
    ceiling: TRADING_CEILINGS.number_box,
    render: (props) => <NumberBoxGame {...props} />,
  },
  {
    key: 'code_compare',
    name: 'Code Compare',
    brief: 'Pick the option identical to the code shown.',
    measures: 'Perceptual speed and accuracy, the thing that decays first when you rush',
    seconds: 60,
    maxPoints: 45,
    ceiling: TRADING_CEILINGS.code_compare,
    render: (props) => <CodeCompareGame {...props} />,
  },
  {
    key: 'pattern_guess',
    name: 'Pattern Guess',
    brief: 'Deduce a hidden figure from how many of its properties you matched.',
    measures: 'Deduction from partial feedback, and planning a sequence of questions',
    seconds: 150,
    maxPoints: 30,
    ceiling: TRADING_CEILINGS.pattern_guess,
    render: (props) => <PatternGuessGame {...props} />,
  },
  {
    key: 'balloon',
    name: 'Balloon',
    brief: 'Pump for value, bank before it bursts.',
    measures: 'Risk taken against expected value, which is the one a trading firm reads closest',
    rounds: true,
    typicalSeconds: 120,
    maxPoints: 60,
    ceiling: TRADING_CEILINGS.balloon,
    render: (props) => <BalloonGame {...props} />,
  },
  {
    key: 'indicator',
    name: 'Indicator',
    brief: 'Tap while the panel is green, and not before.',
    measures: 'Timing and impulse control, with a window that keeps shrinking',
    rounds: true,
    typicalSeconds: 90,
    maxPoints: 36,
    ceiling: TRADING_CEILINGS.indicator,
    render: (props) => <IndicatorGame {...props} />,
  },
];

/** simplytk.com/neuro: four longer cognitive tasks. */
export const NEURO_BATTERY: SubGame<Empty>[] = [
  {
    key: 'collect',
    name: 'Collect',
    brief: 'Respond when the letter matches the one two back.',
    measures: 'Working memory that has to be updated on every item, not just held',
    rounds: true,
    typicalSeconds: 130,
    maxPoints: 18,
    ceiling: NEURO_CEILINGS.collect,
    render: (props) => <CollectGame {...props} />,
  },
  {
    key: 'activate',
    name: 'Activate',
    brief: 'Judge when the marker reaches the line, after it disappears.',
    measures: 'Anticipation and timing, extrapolating rather than reacting',
    rounds: true,
    typicalSeconds: 60,
    maxPoints: 36,
    ceiling: NEURO_CEILINGS.activate,
    render: (props) => <ActivateGame {...props} />,
  },
  {
    key: 'connect',
    name: 'Connect',
    brief: 'Respond on the letters the current rule wants. The rule keeps changing.',
    measures: 'Control and mental flexibility: inhibiting the old rule after a switch',
    rounds: true,
    typicalSeconds: 120,
    maxPoints: 28,
    ceiling: NEURO_CEILINGS.connect,
    render: (props) => <ConnectGame {...props} />,
  },
  {
    key: 'synchronise',
    name: 'Synchronise',
    brief: `Respond to every digit except ${WITHHOLD_DIGIT}.`,
    measures: 'Sustained attention, and whether it holds steady once responding is automatic',
    rounds: true,
    typicalSeconds: 110,
    maxPoints: 80,
    ceiling: NEURO_CEILINGS.synchronise,
    render: (props) => <SynchroniseGame {...props} />,
  },
];

export function BatteryDrill() {
  return (
    <BatteryRunner
      slug="battery"
      heading="Five games, back to back"
      intro="Five short trading-style games, with new rules every time. Read each brief: the clock starts when you press start."
      games={TRADING_BATTERY}
      makeSession={emptySession}
      footnote={`A real battery reports a profile, not a total, so read the bars. On Balloon the expected value peaks at about ${balloonOptimalPumps()} pumps, as the burst point is uniform over ${BALLOON_MAX_PUMPS}.`}
    />
  );
}

export function NeuroDrill() {
  return (
    <BatteryRunner
      slug="neuro"
      heading="Four tasks, back to back"
      intro="Four longer cognitive tasks for the neuroscience style assessments. Every response task scores hits less false alarms, so pressing on everything scores nothing."
      games={NEURO_BATTERY}
      makeSession={emptySession}
    />
  );
}
