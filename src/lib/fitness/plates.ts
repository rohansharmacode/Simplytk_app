/**
 * Barbell loading and warm-up ramps.
 *
 * This is the only tool on the site somebody opens while standing in a gym, so
 * it is built for that: it works in kg and lb, it knows that a bar is not
 * always 20 kg, and it lets you tell it which plates your gym actually owns.
 *
 * That last part is the difference. Every web plate calculator assumes an
 * unlimited set, so it happily tells you to load 3 x 1.25 kg a side in a
 * university gym that owns one pair. Here the inventory is an input, and when a
 * weight cannot be made the tool says so and gives you the closest weight that
 * can, rather than printing an arrangement that does not exist.
 *
 * Loading is solved rather than approximated. A greedy largest-first pass is
 * right for a full commercial set and quietly wrong for a limited one: with two
 * pairs of 20s and no 15s, greedy fails to reach 110 kg from a 20 kg bar even
 * though 20 + 20 + 5 per side makes it exactly. The search below always finds
 * the closest reachable weight, and among equally close options prefers the one
 * with fewest plates to change.
 */

import { roundToIncrement, type WeightUnit } from "@/lib/fitness/units";

export interface PlatePair {
  /** Weight of a single plate, in the working unit. */
  weight: number;
  /** How many pairs of this plate are available. */
  pairs: number;
}

/** IPF calibrated plate colours, used to make the loading diagram readable. */
export const PLATE_COLOURS: Record<string, string> = {
  "25": "red",
  "20": "blue",
  "15": "yellow",
  "10": "green",
  "5": "white",
  "2.5": "red",
  "2": "blue",
  "1.5": "yellow",
  "1.25": "green",
  "0.5": "white",
  "0.25": "grey",
  "45": "blue",
  "35": "yellow",
  "2.75": "grey",
};

export const DEFAULT_PLATES: Record<WeightUnit, PlatePair[]> = {
  kg: [
    { weight: 25, pairs: 4 },
    { weight: 20, pairs: 4 },
    { weight: 15, pairs: 2 },
    { weight: 10, pairs: 2 },
    { weight: 5, pairs: 2 },
    { weight: 2.5, pairs: 2 },
    { weight: 1.25, pairs: 2 },
    { weight: 0.5, pairs: 1 },
  ],
  lb: [
    { weight: 45, pairs: 4 },
    { weight: 35, pairs: 2 },
    { weight: 25, pairs: 2 },
    { weight: 10, pairs: 2 },
    { weight: 5, pairs: 2 },
    { weight: 2.5, pairs: 2 },
  ],
};

export const BAR_OPTIONS: Record<WeightUnit, { weight: number; label: string }[]> = {
  kg: [
    { weight: 20, label: "20 kg, standard men's bar" },
    { weight: 15, label: "15 kg, standard women's bar" },
    { weight: 10, label: "10 kg, technique bar" },
    { weight: 25, label: "25 kg, safety squat or specialty bar" },
    { weight: 7, label: "7 kg, fixed studio bar" },
  ],
  lb: [
    { weight: 45, label: "45 lb, standard men's bar" },
    { weight: 35, label: "35 lb, standard women's bar" },
    { weight: 25, label: "25 lb, technique bar" },
  ],
};

export interface LoadedPlate {
  weight: number;
  count: number;
}

export interface LoadResult {
  /** The weight the bar actually ends up at, which may not be the target. */
  total: number;
  /** Plates on one side, heaviest first. */
  perSide: LoadedPlate[];
  /** True when the target was hit exactly. */
  exact: boolean;
  /** Signed difference from the requested weight, in the working unit. */
  gap: number;
  /** Total plates on the bar, both sides. */
  plateCount: number;
}

/** Everything is solved in integer hundredths to keep the maths exact. */
const SCALE = 100;
const toUnits = (value: number) => Math.round(value * SCALE);
const fromUnits = (units: number) => units / SCALE;

/**
 * Heaviest target worth solving. Nothing near this is a real barbell, and the
 * bound keeps the search table below a megabyte or so for any input.
 */
const MAX_TARGET = 2000;

/**
 * Load a bar as close to `target` as the available plates allow.
 *
 * Returns null when the target is below the bar itself, since there is nothing
 * sensible to show for that.
 */
export function loadBarbell(
  target: number,
  barWeight: number,
  inventory: PlatePair[],
): LoadResult | null {
  if (!Number.isFinite(target) || !Number.isFinite(barWeight)) return null;
  if (target < barWeight || target > MAX_TARGET) return null;

  // Plate sums are exact integers in units, but the target is whatever the user
  // typed. Rounding the target to the same grid would break exact ties: a 0.625
  // per-side target sits precisely between nothing and a 1.25 plate, and
  // rounding it up hands the tie to the heavier option for no reason. So the
  // grid stays integer and the distance is measured against the real number.
  const perSideExact = ((target - barWeight) / 2) * SCALE;
  const perSideTarget = Math.round(perSideExact);
  if (perSideExact === 0) {
    return { total: barWeight, perSide: [], exact: true, gap: 0, plateCount: 0 };
  }

  const usable = inventory
    .filter((p) => p.weight > 0 && p.pairs > 0)
    .sort((a, b) => b.weight - a.weight);
  if (usable.length === 0) {
    return {
      total: barWeight,
      perSide: [],
      exact: false,
      gap: barWeight - target,
      plateCount: 0,
    };
  }

  // Never search above the target by more than the heaviest single plate: any
  // heavier arrangement has a strictly closer one with that plate removed.
  const ceiling = perSideTarget + toUnits(usable[0].weight);

  const units = usable.map((p) => toUnits(p.weight));
  // Heaviest reachable sum from plate `index` onward, used to prune branches
  // that cannot possibly close the remaining gap.
  const remainingCapacity: number[] = new Array(usable.length + 1).fill(0);
  for (let i = usable.length - 1; i >= 0; i -= 1) {
    remainingCapacity[i] = remainingCapacity[i + 1] + units[i] * usable[i].pairs;
  }

  // Without memoisation the search is exponential in the number of pairs, and a
  // gym with ten pairs of small plates would hang the browser on every
  // keystroke. Two routes to the same per-side sum at the same plate lead to
  // identical options below, so each (plate index, sum) state is explored once,
  // keeping only the cheapest plate count that reached it. That turns the
  // search into a table bounded by plate types times the ceiling.
  const width = ceiling + 1;
  const seen = new Int32Array(width * (usable.length + 1)).fill(-1);

  let bestSum = -1;
  let bestDistance = Number.POSITIVE_INFINITY;
  let bestPlateCount = Number.POSITIVE_INFINITY;
  let bestCounts: number[] = [];
  const counts: number[] = new Array(usable.length).fill(0);

  const consider = (sum: number, plateCount: number) => {
    const distance = Math.abs(sum - perSideExact);
    // Closest wins; ties go to the arrangement with fewest plates to load, and
    // then to the lighter side so the bar is never needlessly over the target.
    if (
      distance < bestDistance ||
      (distance === bestDistance && plateCount < bestPlateCount) ||
      (distance === bestDistance && plateCount === bestPlateCount && sum < bestSum)
    ) {
      bestDistance = distance;
      bestPlateCount = plateCount;
      bestSum = sum;
      bestCounts = [...counts];
    }
  };

  // Candidates are only recorded at a leaf, where every plate has had its count
  // assigned on this path. Recording at intermediate nodes would snapshot slots
  // still holding counts from a sibling branch.
  const search = (index: number, sum: number, plateCount: number) => {
    if (index >= usable.length) {
      consider(sum, plateCount);
      return;
    }
    // Even taking every remaining plate lands further below the target than the
    // best arrangement found so far, so nothing under this node can win.
    if (sum + remainingCapacity[index] < perSideExact - bestDistance) return;

    const state = index * width + sum;
    const previous = seen[state];
    if (previous >= 0 && previous <= plateCount) return;
    seen[state] = plateCount;

    for (let used = 1; used <= usable[index].pairs; used += 1) {
      const next = sum + units[index] * used;
      if (next > ceiling) break;
      counts[index] = used;
      search(index + 1, next, plateCount + used);
    }
    counts[index] = 0;
    search(index + 1, sum, plateCount);
  };

  search(0, 0, 0);
  if (bestSum < 0) return null;

  const perSide = usable
    .map((plate, index) => ({ weight: plate.weight, count: bestCounts[index] ?? 0 }))
    .filter((entry) => entry.count > 0);

  const total = barWeight + fromUnits(bestSum) * 2;
  return {
    total: Number(total.toFixed(2)),
    perSide,
    exact: Math.abs(bestSum - perSideExact) < 1e-9,
    gap: Number((total - target).toFixed(2)),
    plateCount: perSide.reduce((sum, p) => sum + p.count, 0) * 2,
  };
}

/** Reverse mode: what is already on the bar. */
export function totalFromPlates(perSide: LoadedPlate[], barWeight: number): number {
  const plates = perSide.reduce((sum, p) => sum + p.weight * p.count, 0);
  return Number((barWeight + plates * 2).toFixed(2));
}

/* -------------------------------------------------------------------------- */
/* Warm-up ramps                                                               */
/* -------------------------------------------------------------------------- */

export interface WarmupSet {
  /** Percentage of the working weight this set sits at. */
  percentage: number;
  reps: number;
  load: LoadResult | null;
  /** Empty bar sets are labelled rather than given a percentage. */
  isBar: boolean;
}

const RAMP = [
  { percentage: 40, reps: 5 },
  { percentage: 55, reps: 4 },
  { percentage: 70, reps: 3 },
  { percentage: 82, reps: 2 },
  { percentage: 90, reps: 1 },
];

/**
 * A warm-up ramp to a working weight.
 *
 * Rungs that land at or below the bar are dropped rather than printed as
 * duplicate empty-bar sets, and reps come down as the weight goes up, which is
 * what warming up is for: groove the movement, then get used to the load,
 * without spending the session's energy before the working sets.
 */
export function warmupSets(
  workingWeight: number,
  barWeight: number,
  inventory: PlatePair[],
  unit: WeightUnit,
): WarmupSet[] {
  if (!Number.isFinite(workingWeight) || workingWeight <= barWeight) return [];
  const increment = unit === "kg" ? 2.5 : 5;
  const sets: WarmupSet[] = [
    {
      percentage: 0,
      reps: 8,
      load: loadBarbell(barWeight, barWeight, inventory),
      isBar: true,
    },
  ];

  // Track the weight the bar can actually be loaded to, not the weight the
  // percentage asked for. On a limited plate set two rungs can round to the
  // same achievable weight, and a ramp that repeats a set is worse than one
  // that skips it.
  let previous = barWeight;
  for (const rung of RAMP) {
    const rounded = roundToIncrement((workingWeight * rung.percentage) / 100, increment);
    if (rounded <= previous || rounded >= workingWeight) continue;
    const load = loadBarbell(rounded, barWeight, inventory);
    if (!load || load.total <= previous || load.total >= workingWeight) continue;
    sets.push({ percentage: rung.percentage, reps: rung.reps, load, isBar: false });
    previous = load.total;
  }

  return sets;
}
