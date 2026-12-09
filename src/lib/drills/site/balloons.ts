/**
 * Balloons: the balloon game from the pymetrics battery, on its own.
 *
 * Blackstone sends the pymetrics (now Harver) games for its analyst and
 * summer analyst processes, and the balloon game is the one candidates talk
 * about, because it is the one where a decision is visibly being read. It is
 * the Balloon Analogue Risk Task (Lejuez et al., 2002) with pymetrics' own
 * settings: thirty nine balloons in three colours, five cents a pump, collect
 * whenever you like, and a burst loses what that balloon held. Nothing on
 * screen says where a colour bursts; the first few of each colour are the
 * only way to find out.
 *
 * This module is the deterministic half: the constants, the run generator
 * with an injectable `rand` so the tests get a reproducible run, the expected
 * value arithmetic behind the strategy notes, and the summary the readout
 * prints. The screen lives in balloons-drill.tsx.
 *
 * Not session verified. As with Battery and the pymetrics battery, the burst
 * pump of a balloon only exists in the browser that drew it, so the score is
 * a plain total submitted under the plausibility cap BALLOONS_CEILING, behind
 * the submission rate limit every unverified game shares.
 *
 * Every number here is a reported or published setting, not a pymetrics
 * one: pymetrics publishes neither the burst ranges nor the pay per pump.
 * The ranges are the original BART's, which pymetrics is understood to keep.
 */

/** Balloons in a run: pymetrics' reported count. */
export const BALLOONS_COUNT = 39;

/** What one pump adds to the balloon, in cents. */
export const BALLOONS_CENTS_PER_PUMP = 5;

export const BALLOONS_COLOURS = ["orange", "yellow", "blue"] as const;
export type BalloonsColour = (typeof BALLOONS_COLOURS)[number];

/**
 * The most pumps a balloon of each colour can take. The burst pump is drawn
 * uniformly from 1 to this, so orange bursts on the fourth or fifth pump on
 * average, yellow around the sixteenth, blue around the sixty fourth. These
 * are the original task's three ranges; the colours are the order pymetrics
 * is reported to use them in.
 */
export const BALLOONS_MAX_PUMPS: Readonly<Record<BalloonsColour, number>> = {
  orange: 8,
  yellow: 32,
  blue: 128,
};

/** Thirteen of each colour, which is what thirty nine splits into. */
export const BALLOONS_PER_COLOUR = BALLOONS_COUNT / BALLOONS_COLOURS.length;

export interface BalloonsTrial {
  colour: BalloonsColour;
  /** The pump on which this balloon bursts: 1 to its colour's maximum. */
  burstAt: number;
}

function shuffled<T>(items: readonly T[], rand: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * A run: thirteen balloons of each colour in a shuffled order, each with its
 * burst pump drawn uniformly from 1 to its colour's maximum. Uniform is what
 * the original task does (a pump draws one of N numbers without replacement
 * and the balloon bursts on the marked one), and it is what makes the
 * expected value below come out the way it does.
 */
export function generateBalloons(rand: () => number = Math.random): BalloonsTrial[] {
  const colours: BalloonsColour[] = [];
  for (let i = 0; i < BALLOONS_COUNT; i += 1) {
    colours.push(BALLOONS_COLOURS[i % BALLOONS_COLOURS.length]);
  }
  return shuffled(colours, rand).map((colour) => ({
    colour,
    burstAt: 1 + Math.floor(rand() * BALLOONS_MAX_PUMPS[colour]),
  }));
}

/**
 * Expected cents from deciding in advance to collect after `pumps` pumps on
 * a balloon whose burst pump is uniform on 1 to N: it survives when the
 * burst pump is later than the last pump, which is (N - pumps) of N cases.
 */
export function balloonsExpectedCents(maxPumps: number, pumps: number): number {
  if (pumps <= 0 || pumps >= maxPumps) return 0;
  return (pumps * BALLOONS_CENTS_PER_PUMP * (maxPumps - pumps)) / maxPumps;
}

/** The pump count that maximises the expected value above: half the range. */
export function balloonsOptimalPumps(maxPumps: number): number {
  let best = 1;
  for (let pumps = 1; pumps < maxPumps; pumps += 1) {
    if (balloonsExpectedCents(maxPumps, pumps) > balloonsExpectedCents(maxPumps, best)) {
      best = pumps;
    }
  }
  return best;
}

/**
 * What a run pays on average to a player who knows every colour's range and
 * collects at the optimum each time: 10, 40 and 160 cents a balloon by
 * colour, thirteen of each. This is the reference for the strategy notes,
 * not a cap: a lucky run beats it.
 */
export const BALLOONS_OPTIMAL_MEAN_CENTS = BALLOONS_COLOURS.reduce(
  (total, colour) =>
    total +
    BALLOONS_PER_COLOUR *
      balloonsExpectedCents(
        BALLOONS_MAX_PUMPS[colour],
        balloonsOptimalPumps(BALLOONS_MAX_PUMPS[colour]),
      ),
  0,
);

/**
 * The most a run can pay: every balloon collected one pump short of the
 * largest burst its colour allows. The leaderboard's plausibility cap.
 */
export const BALLOONS_CEILING = BALLOONS_COLOURS.reduce(
  (total, colour) =>
    total + BALLOONS_PER_COLOUR * (BALLOONS_MAX_PUMPS[colour] - 1) * BALLOONS_CENTS_PER_PUMP,
  0,
);

/** What happened to one balloon. */
export interface BalloonsOutcome {
  colour: BalloonsColour;
  /** Pumps made, the bursting pump included when it burst. */
  pumps: number;
  burst: boolean;
  /** Cents this balloon added to the total: zero when it burst. */
  cents: number;
}

/** Resolves a collect: the balloon's pumps paid out. */
export function collectBalloon(trial: BalloonsTrial, pumps: number): BalloonsOutcome {
  return { colour: trial.colour, pumps, burst: false, cents: pumps * BALLOONS_CENTS_PER_PUMP };
}

/** Resolves a burst on the pump that did it. */
export function burstBalloon(trial: BalloonsTrial): BalloonsOutcome {
  return { colour: trial.colour, pumps: trial.burstAt, burst: true, cents: 0 };
}

/** Cents as the game prints money: 2730 is "$27.30". */
export function formatCents(cents: number): string {
  const whole = Math.floor(Math.abs(cents) / 100);
  const rest = Math.abs(cents) % 100;
  return `${cents < 0 ? "-" : ""}$${whole}.${String(rest).padStart(2, "0")}`;
}

export interface BalloonsColourSummary {
  colour: BalloonsColour;
  played: number;
  bursts: number;
  /**
   * The task's own measure, the adjusted average pumps: the mean pumps on
   * the balloons that did not burst. Null before any balloon of the colour
   * has been collected.
   */
  adjustedPumps: number | null;
  cents: number;
}

/** Per colour totals for the readout at the end of a run. */
export function summariseBalloons(
  outcomes: readonly BalloonsOutcome[],
): BalloonsColourSummary[] {
  return BALLOONS_COLOURS.map((colour) => {
    const mine = outcomes.filter((outcome) => outcome.colour === colour);
    const collected = mine.filter((outcome) => !outcome.burst);
    return {
      colour,
      played: mine.length,
      bursts: mine.length - collected.length,
      adjustedPumps:
        collected.length === 0
          ? null
          : collected.reduce((total, outcome) => total + outcome.pumps, 0) / collected.length,
      cents: mine.reduce((total, outcome) => total + outcome.cents, 0),
    };
  });
}

/** Cents earned across a run. */
export function totalCents(outcomes: readonly BalloonsOutcome[]): number {
  return outcomes.reduce((total, outcome) => total + outcome.cents, 0);
}
