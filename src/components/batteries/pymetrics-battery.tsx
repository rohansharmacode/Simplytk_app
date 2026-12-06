import {
  CARDS_DRAWS,
  CARDS_START_BALANCE,
  DOTS_MS,
  EASY_HARD_ROUNDS,
  EASY_TASK,
  FACES_PHOTO_MS,
  FACES_STORY_MS,
  FACES_STORY_TRIALS,
  FACES_TRIALS,
  FRACTIONS_MS,
  generatePymetricsSession,
  HARD_TASK,
  KEYPRESSES_REST_SECONDS,
  KEYPRESSES_SECONDS,
  LENGTHS_TRIALS,
  MAGNITUDES_TRIALS,
  MONEY_COMPLETION_POINTS,
  MONEY_ENDOWMENT,
  PYMETRICS_CEILINGS,
  PYMETRICS_TOTAL_MINUTES,
  PYMETRICS_TYPICAL_SECONDS,
  STOP_SHOW_MS,
  STOP_TRIALS,
  TOWERS_SECONDS,
  type PymetricsSession,
} from '@/lib/batteries/pymetrics-games';

import { BatteryRunner, type SubGame } from './battery-runner';
import {
  CardsGame,
  EasyHardGame,
  FacesGame,
  KeypressesGame,
  LengthsGame,
  MagnitudesGame,
  MoneyExchangeGame,
  PymetricsTowersGame,
  StopGame,
} from './pymetrics-games';

/** simplytk.com/pymetrics-style-games: the nine games, in the site's order and words. */
export const PYMETRICS_BATTERY: SubGame<PymetricsSession>[] = [
  {
    key: 'towers',
    name: 'Towers',
    brief: `Six Tower of London puzzles. Rearrange the discs on three pegs to match the target in as few moves as you can. The pegs hold 5, 3 and 2 discs, any disc may sit on any disc, and only the top disc of a peg can move. Up to ${TOWERS_SECONDS} seconds a puzzle. Three points for the fewest moves, two for within two extra, one for any solve.`,
    measures: 'Planning: whether you work the route out before the first move or discover it by moving',
    typicalSeconds: PYMETRICS_TYPICAL_SECONDS.towers,
    maxPoints: 14,
    ceiling: PYMETRICS_CEILINGS.towers,
    render: (props) => <PymetricsTowersGame {...props} />,
  },
  {
    key: 'cards',
    name: 'Cards',
    brief: `Four decks, ${CARDS_DRAWS} draws. Every card pays and some also take money away. Two decks pay more per card but lose more over time; two pay less and come out ahead. You start with ${CARDS_START_BALANCE} and the running balance is shown. Points come from where you finish.`,
    measures: 'Learning from outcomes: whether the running balance overrides the size of the wins',
    typicalSeconds: PYMETRICS_TYPICAL_SECONDS.cards,
    maxPoints: 25,
    ceiling: PYMETRICS_CEILINGS.cards,
    render: (props) => <CardsGame {...props} />,
  },
  {
    key: 'keypresses',
    name: 'Keypresses',
    brief: `Tap the panel as many times as you can for ${KEYPRESSES_SECONDS} seconds, rest for ${KEYPRESSES_REST_SECONDS}, then do it again. A point for every four presses.`,
    measures: 'Processing speed and effort: raw motor pace, and whether it holds up in the second round',
    typicalSeconds: PYMETRICS_TYPICAL_SECONDS.keypresses,
    maxPoints: 32,
    ceiling: PYMETRICS_CEILINGS.keypresses,
    render: (props) => <KeypressesGame {...props} />,
  },
  {
    key: 'easy_hard',
    name: 'Easy or Hard',
    brief: `${EASY_HARD_ROUNDS} rounds. Each offers an easy task (${EASY_TASK.presses} presses in ${EASY_TASK.seconds} seconds for ${EASY_TASK.reward.toFixed(2)}) or a hard one (${HARD_TASK.presses} presses in ${HARD_TASK.seconds} seconds for between 1.24 and 4.30, shown). Completing a task only pays if the round's chance comes in, and the chance (12%, 50% or 88%) is shown before you choose. Two points per unit earned.`,
    measures: 'Effort against reward: whether the chance of payout changes how hard you are willing to work',
    typicalSeconds: PYMETRICS_TYPICAL_SECONDS.easy_hard,
    maxPoints: 32,
    ceiling: PYMETRICS_CEILINGS.easy_hard,
    render: (props) => <EasyHardGame {...props} />,
  },
  {
    key: 'lengths',
    name: 'Lengths',
    brief: `${LENGTHS_TRIALS} bars, one at a time. Say whether each is long or short. There is no reference on screen: you learn it from the feedback, which comes after every answer. Some right answers pay a small amount and say so. A point per right answer.`,
    measures: 'Learning from feedback, and whether a reward changes your attention',
    typicalSeconds: PYMETRICS_TYPICAL_SECONDS.lengths,
    maxPoints: 34,
    ceiling: PYMETRICS_CEILINGS.lengths,
    render: (props) => <LengthsGame {...props} />,
  },
  {
    key: 'magnitudes',
    name: 'Magnitudes',
    brief: `${MAGNITUDES_TRIALS} trials in alternating blocks. Dots: two panels of yellow and blue dots, pick the one with the larger share of yellow, ${DOTS_MS / 1000} seconds each. Fractions: two fractions, pick the bigger, ${FRACTIONS_MS / 1000} seconds each. A point per right answer.`,
    measures: 'Number sense: judging quantity at a glance, and comparing fractions without a pen',
    typicalSeconds: PYMETRICS_TYPICAL_SECONDS.magnitudes,
    maxPoints: 26,
    ceiling: PYMETRICS_CEILINGS.magnitudes,
    render: (props) => <MagnitudesGame {...props} />,
  },
  {
    key: 'stop',
    name: 'Stop',
    brief: `${STOP_TRIALS} circles, each on screen for ${STOP_SHOW_MS}ms with a jittered gap between. Tap on red, do nothing on green. About three in ten are red. Scored as hits less presses on green, so accuracy beats speed.`,
    measures: 'Impulse control: withholding a response once responding has become the habit',
    typicalSeconds: PYMETRICS_TYPICAL_SECONDS.stop,
    maxPoints: 16,
    ceiling: PYMETRICS_CEILINGS.stop,
    render: (props) => <StopGame {...props} />,
  },
  {
    key: 'money_exchange',
    name: 'Money Exchange',
    brief: `Two rounds of the trust game with scripted partners. Round 1: you hold ${MONEY_ENDOWMENT}, choose how much to send, it is tripled, and the partner chooses how much to return. Round 2: the partner sends you a tripled amount and you choose how much to return. ${MONEY_COMPLETION_POINTS} points for completing it. Nothing you send is scored as right or wrong.`,
    measures: 'Trust and fairness, and how you send after a partner keeps most of it',
    typicalSeconds: PYMETRICS_TYPICAL_SECONDS.money_exchange,
    maxPoints: MONEY_COMPLETION_POINTS,
    ceiling: PYMETRICS_CEILINGS.money_exchange,
    render: (props) => <MoneyExchangeGame {...props} />,
  },
  {
    key: 'faces',
    name: 'Faces',
    brief: `${FACES_TRIALS} photographs of faces, one at a time, with the same ten words under each: Anger, Determination, Disgust, Fear, Happiness, Hope, Pain, Sadness, Surprise and Puzzlement. Pick the word that best describes what the person is feeling. ${FACES_STORY_TRIALS} of the photographs come with a short story about the situation, and those give you ${FACES_STORY_MS / 1000} seconds; the rest give you ${FACES_PHOTO_MS / 1000}. No feedback until the end. A point per answer that fits the face, or the story where the two pull apart.`,
    measures: 'Emotion recognition, and whether you read a feeling from the face or from the situation around it',
    typicalSeconds: PYMETRICS_TYPICAL_SECONDS.faces,
    maxPoints: 12,
    ceiling: PYMETRICS_CEILINGS.faces,
    render: (props) => <FacesGame {...props} />,
  },
];

export function PymetricsDrill() {
  return (
    <BatteryRunner
      slug="pymetrics-style-games"
      heading={`Nine games, about ${PYMETRICS_TOTAL_MINUTES} minutes`}
      intro="Each game is explained first and does not pause. The real battery reports a trait profile, not a score, so read the line under each game at the end."
      games={PYMETRICS_BATTERY}
      makeSession={() => generatePymetricsSession()}
      footnote="The points are ours. The real battery never shows a score: it turns the same games into a trait profile matched against people already doing the job, with no pass mark."
    />
  );
}
