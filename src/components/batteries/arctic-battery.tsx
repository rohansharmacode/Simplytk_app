import {
  ARCTIC_CEILINGS,
  ARCTIC_TOTAL_MINUTES,
  ARCTIC_TYPICAL_SECONDS,
  ARROWS_COUNT,
  ARROWS_INTERVAL_MS,
  ARROWS_REVERSAL_AFTER,
  ARROWS_SECONDS,
  BALANCE_MAX_PER_SHAPE,
  BALANCE_ROUNDS,
  BALANCE_SECONDS,
  BALLOON_COUNT,
  BALLOON_PENCE_PER_PUMP,
  BALLOON_SECONDS,
  DOOR_MOVING_FROM,
  DOOR_POSITIONS,
  DOOR_ROUNDS,
  generateArcticSession,
  GENERATOR_COUNT,
  GENERATOR_SECONDS,
  GENERATOR_TARGET,
  ORDER_ROUNDS,
  ORDER_SECONDS,
  PATTERNS_COUNT,
  PATTERNS_SECONDS,
  PREDICTION_TRIALS,
  SALES_ROUNDS,
  SEQUENCE_MAX,
  SEQUENCE_START,
  TICKETS_COUNT,
  TICKETS_MS,
  TICKETS_REMINDER_UNTIL,
  TOKEN_ROUND_SECONDS,
  type ArcticSession,
} from '@/lib/batteries/arctic-tasks';

import {
  ArcticArrowsTask,
  ArcticBalanceTask,
  ArcticBalloonTask,
  ArcticDoorTask,
  ArcticGeneratorTask,
  ArcticOrderTask,
  ArcticPatternsTask,
  ArcticPredictionTask,
  ArcticSequenceTask,
  ArcticTeamSalesTask,
  ArcticTicketsTask,
  ArcticTokenSearchTask,
} from './arctic-games';
import { BatteryRunner, type SubGame } from './battery-runner';

/** The site's "Reads as trait: measures" line, worded to follow "Measures" on the ready screen. */
function reads(trait: string, measures: string): string {
  return `${measures.charAt(0).toUpperCase()}${measures.slice(1)}, read as ${trait.toLowerCase()}`;
}

/**
 * simplytk.com/arctic-shores-style-tasks: the site's twelve tasks with its briefs, traits,
 * timings and ceilings. Key presses in the briefs are taps here. Each task draws its own
 * clock, so none passes `seconds` to the runner.
 */
export const ARCTIC_BATTERY: SubGame<ArcticSession>[] = [
  {
    key: 'balloon',
    name: 'Balloon',
    tag: 'Risk appetite',
    brief: `${BALLOON_COUNT} balloons in three colours against one ${BALLOON_SECONDS} second clock. Each pump adds ${BALLOON_PENCE_PER_PUMP}p; bank whenever you like; a burst loses the balloon's money. Each colour bursts somewhere different and you are not told where. A point per 10p banked.`,
    measures: reads('Risk appetite', 'how far you push against an unknown burst point, and whether each colour teaches you'),
    typicalSeconds: ARCTIC_TYPICAL_SECONDS.balloon,
    maxPoints: ARCTIC_CEILINGS.balloon,
    ceiling: ARCTIC_CEILINGS.balloon,
    render: (props) => <ArcticBalloonTask {...props} />,
  },
  {
    key: 'arrows',
    name: 'Arrows',
    tag: 'Attention',
    brief: `${ARROWS_COUNT} arrows in ${ARROWS_SECONDS} seconds, one every ${ARROWS_INTERVAL_MS}ms whether you answer or not. Say which way the middle arrow points and ignore the four around it. After arrow ${ARROWS_REVERSAL_AFTER} a rule is added in one line: a red arrow means answer the opposite way. Right less wrong; a miss is a wrong.`,
    measures: reads('Attention', 'holding focus on one arrow under interference, and switching to a reversed rule'),
    typicalSeconds: ARCTIC_TYPICAL_SECONDS.arrows,
    maxPoints: ARCTIC_CEILINGS.arrows,
    ceiling: ARCTIC_CEILINGS.arrows,
    render: (props) => <ArcticArrowsTask {...props} />,
  },
  {
    key: 'sequence',
    name: 'Sequence',
    tag: 'Working memory',
    brief: `A 4 by 3 grid lights up in sequence and you repeat it. Starts at ${SEQUENCE_START}, one longer each time you get it right, faster as it goes, up to ${SEQUENCE_MAX}. Three misses end it. Points are the longest sequence you replayed.`,
    measures: reads('Working memory', 'how much ordered spatial information you can hold as it speeds up'),
    typicalSeconds: ARCTIC_TYPICAL_SECONDS.sequence,
    maxPoints: ARCTIC_CEILINGS.sequence,
    ceiling: ARCTIC_CEILINGS.sequence,
    render: (props) => <ArcticSequenceTask {...props} />,
  },
  {
    key: 'tickets',
    name: 'Tickets',
    tag: 'Task switching',
    brief: `${TICKETS_COUNT} tickets, ${TICKETS_MS}ms each. A ticket at the top asks whether its number is even; a ticket at the bottom asks whether its shape is a circle. Tap Yes or No. The position switches most of the time, and the reminders vanish after ticket ${TICKETS_REMINDER_UNTIL}. Right less wrong; no answer is a wrong.`,
    measures: reads('Task switching', 'how much a change of question costs you, and whether you keep the rules once the reminders go'),
    typicalSeconds: ARCTIC_TYPICAL_SECONDS.tickets,
    maxPoints: ARCTIC_CEILINGS.tickets,
    ceiling: ARCTIC_CEILINGS.tickets,
    render: (props) => <ArcticTicketsTask {...props} />,
  },
  {
    key: 'door',
    name: 'Security Door',
    tag: 'Attention',
    brief: `${DOOR_ROUNDS} rounds on a ${DOOR_POSITIONS} position dial. Stop the pointer on the highlighted number with a tap. The dial speeds up every round, and from round ${DOOR_MOVING_FROM} the target moves one step every turn. Three points for exact, one for one off.`,
    measures: reads('Attention', 'sustained timing under a rising pace, and adapting when the target starts moving'),
    typicalSeconds: ARCTIC_TYPICAL_SECONDS.door,
    maxPoints: ARCTIC_CEILINGS.door,
    ceiling: ARCTIC_CEILINGS.door,
    render: (props) => <ArcticDoorTask {...props} />,
  },
  {
    key: 'token_search',
    name: 'Token Search',
    tag: 'Working memory',
    brief: `Rounds of 4, 6, 8, 10, 12 and 12 boxes, ${TOKEN_ROUND_SECONDS} seconds each, laid out afresh every round. One token hides at a time; find it, and the next hides in a box that has not held one yet. Opening a box that already paid out is an error and nothing on screen marks them. Ten points a round completed, less one per error.`,
    measures: reads('Working memory', 'how well you keep track of where you have already been, and whether you search in a system'),
    typicalSeconds: ARCTIC_TYPICAL_SECONDS.token_search,
    maxPoints: ARCTIC_CEILINGS.token_search,
    ceiling: ARCTIC_CEILINGS.token_search,
    render: (props) => <ArcticTokenSearchTask {...props} />,
  },
  {
    key: 'generator',
    name: 'Power Generator',
    tag: 'Learning',
    brief: `${GENERATOR_COUNT} generators, ${GENERATOR_SECONDS} seconds each, three buttons. Each button adds or drains power under a rule you are not told, and some rules depend on what you pressed before. Reach ${GENERATOR_TARGET} watts. Fifteen points for the target, a share of it otherwise.`,
    measures: reads('Learning', 'how quickly you work out hidden rules from feedback, including ones with memory'),
    typicalSeconds: ARCTIC_TYPICAL_SECONDS.generator,
    maxPoints: ARCTIC_CEILINGS.generator,
    ceiling: ARCTIC_CEILINGS.generator,
    render: (props) => <ArcticGeneratorTask {...props} />,
  },
  {
    key: 'order',
    name: 'Order',
    tag: 'Learning',
    brief: `${ORDER_ROUNDS} rounds, ${ORDER_SECONDS} seconds each. Four figures follow rules for shape, colour, size and rotation. Build the fifth from the menus and submit. The notch marks the top of each figure. Five points a round.`,
    measures: reads('Learning', 'inferring several rules at once from a short series and applying them together'),
    typicalSeconds: ARCTIC_TYPICAL_SECONDS.order,
    maxPoints: ARCTIC_CEILINGS.order,
    ceiling: ARCTIC_CEILINGS.order,
    render: (props) => <ArcticOrderTask {...props} />,
  },
  {
    key: 'balance',
    name: 'Balance',
    tag: 'Planning',
    brief: `${BALANCE_ROUNDS} rounds, ${BALANCE_SECONDS} seconds each. Three shapes have hidden weights. Two or three balanced scales are shown; choose how many of each shape go on the empty pan so the last scale balances, up to ${BALANCE_MAX_PER_SHAPE} of each. There is one answer other than copying the given pan. Six points a round.`,
    measures: reads('Planning', 'working relations out from what is given before committing, rather than trying combinations'),
    typicalSeconds: ARCTIC_TYPICAL_SECONDS.balance,
    maxPoints: ARCTIC_CEILINGS.balance,
    ceiling: ARCTIC_CEILINGS.balance,
    render: (props) => <ArcticBalanceTask {...props} />,
  },
  {
    key: 'team_sales',
    name: 'Team Sales',
    tag: 'Cooperation',
    brief: `${SALES_ROUNDS} rounds of pricing against another team whose approach you are not told. Both high pays 8 each; one low and one high pays the low team 12 and the high team 2; both low pays 4 each. The score is your earnings plus half the company's revenue, all over two.`,
    measures: reads('Cooperation', 'whether you cooperate, how you respond to being undercut, and whether you read the other team'),
    typicalSeconds: ARCTIC_TYPICAL_SECONDS.team_sales,
    maxPoints: ARCTIC_CEILINGS.team_sales,
    ceiling: ARCTIC_CEILINGS.team_sales,
    render: (props) => <ArcticTeamSalesTask {...props} />,
  },
  {
    key: 'patterns',
    name: 'Patterns',
    tag: 'Attention',
    brief: `${PATTERNS_COUNT} grids of nine tiles, ${PATTERNS_SECONDS} seconds each. Eight tiles follow one rule and one breaks it; pick the one that breaks it. Five points a right answer.`,
    measures: reads('Attention', 'finding the one feature that splits nine tiles eight against one, quickly'),
    typicalSeconds: ARCTIC_TYPICAL_SECONDS.patterns,
    maxPoints: ARCTIC_CEILINGS.patterns,
    ceiling: ARCTIC_CEILINGS.patterns,
    render: (props) => <ArcticPatternsTask {...props} />,
  },
  {
    key: 'prediction',
    name: 'Prediction',
    tag: 'Learning',
    brief: `${PREDICTION_TRIALS} trials, three doors. One pays far more often than the others, and which one changes without warning during the run. Pick a door each trial and use what happens. Points are hits above the one in three chance rate, doubled.`,
    measures: reads('Learning', 'learning odds from feedback and updating when the evidence turns'),
    typicalSeconds: ARCTIC_TYPICAL_SECONDS.prediction,
    maxPoints: ARCTIC_CEILINGS.prediction,
    ceiling: ARCTIC_CEILINGS.prediction,
    render: (props) => <ArcticPredictionTask {...props} />,
  },
];

export function ArcticDrill() {
  return (
    <BatteryRunner
      slug="arctic-shores-style-tasks"
      heading={`Twelve tasks, about ${ARCTIC_TOTAL_MINUTES} minutes`}
      intro="Each task starts on its own and does not pause once running."
      games={ARCTIC_BATTERY}
      makeSession={() => generateArcticSession()}
      allowSkip
      outOfCeiling
      footnote="The real test shows no total; it matches you to a role profile."
    />
  );
}
