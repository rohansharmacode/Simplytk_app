/**
 * Training programme builder.
 *
 * The research plan had this as an AI tool. It is not, and that is a deliberate
 * downgrade in machinery for an upgrade in trust.
 *
 * Writing a sensible programme is template selection, not generation: how many
 * days you have decides the split, your goal decides the rep ranges, and your
 * training age decides how the weight goes up. All of that is settled, so a
 * language model would be guessing at something already known, and it would be
 * capable of inventing an exercise, giving a beginner a peaking block, or
 * quietly contradicting itself between two sessions. A deterministic builder
 * cannot do any of those, runs instantly, costs nothing, works signed out and
 * is unit-testable line by line.
 *
 * Everything below is standard programming practice rather than invented data:
 * movement patterns, rep ranges by goal, and the three progression models.
 */

export type TrainingLevel = "novice" | "intermediate" | "advanced";

/** From the site's src/lib/fitness/body-change.ts. */
export const TRAINING_LEVELS: { id: TrainingLevel; label: string; detail: string }[] = [
  {
    id: "novice",
    label: "First year of lifting",
    detail: "Still adding weight to the bar most weeks",
  },
  { id: "intermediate", label: "One to three years", detail: "Progress now comes month to month" },
  { id: "advanced", label: "Three years or more", detail: "Progress is measured over a year" },
];

export type TrainingGoal = "strength" | "hypertrophy" | "general";
export type GymAccess = "full-gym" | "dumbbells" | "minimal";

export const TRAINING_GOALS: { id: TrainingGoal; label: string; detail: string }[] = [
  { id: "strength", label: "Get stronger", detail: "Heavier singles, doubles and triples" },
  { id: "hypertrophy", label: "Build muscle", detail: "More volume in the six to fifteen range" },
  { id: "general", label: "A bit of both", detail: "The sensible default if you are unsure" },
];

export const GYM_ACCESS: { id: GymAccess; label: string; detail: string }[] = [
  { id: "full-gym", label: "Full gym", detail: "Barbells, racks, machines" },
  { id: "dumbbells", label: "Dumbbells and a bench", detail: "A home setup or a hotel gym" },
  { id: "minimal", label: "Almost nothing", detail: "Bodyweight and a pull-up bar" },
];

export type MovementPattern =
  | "squat"
  | "hinge"
  | "single-leg"
  | "horizontal-push"
  | "vertical-push"
  | "horizontal-pull"
  | "vertical-pull"
  | "arms"
  | "core";

/**
 * The exercise vocabulary, by pattern and by what you have access to.
 *
 * A closed list rather than free generation: every exercise a programme can
 * name is one somebody deliberately put here, so nothing invented can reach a
 * user, and the same movement is always called the same thing.
 */
export const EXERCISE_LIBRARY: Record<MovementPattern, Record<GymAccess, string[]>> = {
  squat: {
    "full-gym": ["Back squat", "Front squat", "Hack squat"],
    dumbbells: ["Goblet squat", "Dumbbell front squat", "Bulgarian split squat"],
    minimal: ["Bodyweight squat", "Pause bodyweight squat", "Shrimp squat"],
  },
  hinge: {
    "full-gym": ["Deadlift", "Romanian deadlift", "Good morning"],
    dumbbells: ["Dumbbell Romanian deadlift", "Single-leg Romanian deadlift", "Dumbbell swing"],
    minimal: ["Single-leg hip thrust", "Nordic curl negative", "Glute bridge"],
  },
  "single-leg": {
    "full-gym": ["Walking lunge", "Bulgarian split squat", "Step-up"],
    dumbbells: ["Dumbbell lunge", "Bulgarian split squat", "Dumbbell step-up"],
    minimal: ["Reverse lunge", "Split squat", "Step-up onto a chair"],
  },
  "horizontal-push": {
    "full-gym": ["Bench press", "Incline bench press", "Close-grip bench press"],
    dumbbells: ["Dumbbell bench press", "Incline dumbbell press", "Dumbbell floor press"],
    minimal: ["Press-up", "Feet-elevated press-up", "Diamond press-up"],
  },
  "vertical-push": {
    "full-gym": ["Overhead press", "Seated dumbbell press", "Push press"],
    dumbbells: ["Seated dumbbell press", "Arnold press", "Standing dumbbell press"],
    minimal: ["Pike press-up", "Handstand press-up progression", "Wall walk"],
  },
  "horizontal-pull": {
    "full-gym": ["Barbell row", "Seated cable row", "Chest-supported row"],
    dumbbells: ["Dumbbell row", "Chest-supported dumbbell row", "Renegade row"],
    minimal: ["Inverted row", "Towel row", "Feet-elevated inverted row"],
  },
  "vertical-pull": {
    "full-gym": ["Pull-up", "Lat pulldown", "Chin-up"],
    dumbbells: ["Pull-up", "Half-kneeling single-arm pulldown", "Chin-up"],
    minimal: ["Pull-up", "Chin-up", "Negative pull-up"],
  },
  arms: {
    "full-gym": [
      "Barbell curl and triceps pushdown",
      "Hammer curl and skullcrusher",
      "Cable curl and overhead extension",
    ],
    dumbbells: [
      "Dumbbell curl and overhead extension",
      "Hammer curl and kickback",
      "Incline curl and skullcrusher",
    ],
    minimal: ["Chin-up and bench dip", "Towel curl and diamond press-up", "Isometric curl and dip"],
  },
  core: {
    "full-gym": ["Hanging leg raise", "Cable crunch", "Ab wheel"],
    dumbbells: ["Plank", "Dumbbell side bend", "Dead bug"],
    minimal: ["Plank", "Hollow hold", "Dead bug"],
  },
};

type SlotRole = "main" | "secondary" | "accessory";

interface Slot {
  pattern: MovementPattern;
  role: SlotRole;
}

interface SessionTemplate {
  name: string;
  slots: Slot[];
}

const FULL_BODY_A: SessionTemplate = {
  name: "Full body A",
  slots: [
    { pattern: "squat", role: "main" },
    { pattern: "horizontal-push", role: "secondary" },
    { pattern: "horizontal-pull", role: "secondary" },
    { pattern: "core", role: "accessory" },
  ],
};

const FULL_BODY_B: SessionTemplate = {
  name: "Full body B",
  slots: [
    { pattern: "hinge", role: "main" },
    { pattern: "vertical-push", role: "secondary" },
    { pattern: "vertical-pull", role: "secondary" },
    { pattern: "core", role: "accessory" },
  ],
};

const FULL_BODY_C: SessionTemplate = {
  name: "Full body C",
  slots: [
    { pattern: "squat", role: "main" },
    { pattern: "horizontal-push", role: "secondary" },
    { pattern: "vertical-pull", role: "secondary" },
    { pattern: "single-leg", role: "accessory" },
  ],
};

const UPPER: SessionTemplate = {
  name: "Upper",
  slots: [
    { pattern: "horizontal-push", role: "main" },
    { pattern: "vertical-pull", role: "secondary" },
    { pattern: "vertical-push", role: "secondary" },
    { pattern: "horizontal-pull", role: "accessory" },
    { pattern: "arms", role: "accessory" },
  ],
};

const LOWER: SessionTemplate = {
  name: "Lower",
  slots: [
    { pattern: "squat", role: "main" },
    { pattern: "hinge", role: "secondary" },
    { pattern: "single-leg", role: "accessory" },
    { pattern: "core", role: "accessory" },
  ],
};

const PUSH: SessionTemplate = {
  name: "Push",
  slots: [
    { pattern: "horizontal-push", role: "main" },
    { pattern: "vertical-push", role: "secondary" },
    { pattern: "arms", role: "accessory" },
  ],
};

const PULL: SessionTemplate = {
  name: "Pull",
  slots: [
    { pattern: "vertical-pull", role: "main" },
    { pattern: "horizontal-pull", role: "secondary" },
    { pattern: "arms", role: "accessory" },
  ],
};

const LEGS: SessionTemplate = {
  name: "Legs",
  slots: [
    { pattern: "squat", role: "main" },
    { pattern: "hinge", role: "secondary" },
    { pattern: "single-leg", role: "accessory" },
    { pattern: "core", role: "accessory" },
  ],
};

export const MIN_DAYS = 2;
export const MAX_DAYS = 6;

/**
 * The split for a number of days a week.
 *
 * Novices get full body work at three days because frequency drives their
 * progress more than volume does; everyone else moves to upper and lower, which
 * is where more volume per muscle starts to matter.
 */
function splitFor(days: number, level: TrainingLevel): SessionTemplate[] {
  switch (days) {
    case 2:
      return [FULL_BODY_A, FULL_BODY_B];
    case 3:
      return level === "novice"
        ? [FULL_BODY_A, FULL_BODY_B, FULL_BODY_C]
        : [UPPER, LOWER, FULL_BODY_A];
    case 4:
      return [UPPER, LOWER, UPPER, LOWER];
    case 5:
      return [UPPER, LOWER, PUSH, PULL, LEGS];
    default:
      return [PUSH, PULL, LEGS, PUSH, PULL, LEGS];
  }
}

interface Prescription {
  sets: number;
  reps: string;
  intensity: string;
}

/** Sets, reps and effort by role and goal. */
function prescribe(role: SlotRole, goal: TrainingGoal): Prescription {
  if (goal === "strength") {
    if (role === "main") return { sets: 4, reps: "4", intensity: "RPE 7 to 8" };
    if (role === "secondary") return { sets: 3, reps: "6", intensity: "RPE 7" };
    return { sets: 3, reps: "10", intensity: "RPE 8" };
  }
  if (goal === "hypertrophy") {
    if (role === "main") return { sets: 4, reps: "6 to 8", intensity: "RPE 8" };
    if (role === "secondary") return { sets: 3, reps: "10", intensity: "RPE 8" };
    return { sets: 3, reps: "12 to 15", intensity: "RPE 9" };
  }
  if (role === "main") return { sets: 3, reps: "5 to 8", intensity: "RPE 7 to 8" };
  if (role === "secondary") return { sets: 3, reps: "8 to 10", intensity: "RPE 8" };
  return { sets: 3, reps: "12", intensity: "RPE 8" };
}

export interface ProgressionRule {
  title: string;
  detail: string;
  /** When to back off, which is the half people skip. */
  deload: string;
}

/**
 * How the weight goes up, which is the part that actually decides whether a
 * programme works. Training age is what sets it.
 */
function progressionFor(level: TrainingLevel): ProgressionRule {
  if (level === "novice") {
    return {
      title: "Add weight every session",
      detail:
        "Hit all your sets and reps on a lift, and add 2.5 kg to it next time (5 kg on the deadlift). This works for longer than most people expect and stops working suddenly, which is the signal to move on rather than to try harder.",
      deload:
        "Miss the target reps two sessions running on the same lift, drop that lift by 10% and build back up.",
    };
  }
  if (level === "intermediate") {
    return {
      title: "Double progression, week to week",
      detail:
        "Stay at the same weight until you hit the top of the rep range on every set, then add the smallest jump available and start again at the bottom of the range. Session to session progress has stopped by now, so judge it across weeks.",
      deload:
        "Every fifth week, keep the weights and halve the sets. You will come back stronger, not detrained.",
    };
  }
  return {
    title: "Wave the intensity across four weeks",
    detail:
      "Run three weeks of rising effort on the main lifts (roughly RPE 7, then 8, then 9) at a fixed weight or a small weekly jump, then reset. Progress now shows up over months, so autoregulate by RPE rather than forcing the number every week.",
    deload:
      "Week four is the deload: same exercises, about 60% of the working weight, half the sets.",
  };
}

export interface ProgrammeExercise {
  name: string;
  pattern: MovementPattern;
  role: SlotRole;
  sets: number;
  reps: string;
  intensity: string;
}

export interface ProgrammeSession {
  /** "Day 1", so it maps onto whatever days of the week actually work. */
  day: number;
  name: string;
  exercises: ProgrammeExercise[];
}

export interface Programme {
  daysPerWeek: number;
  goal: TrainingGoal;
  level: TrainingLevel;
  access: GymAccess;
  sessions: ProgrammeSession[];
  progression: ProgressionRule;
  /** Weekly hard sets per pattern, so the balance is inspectable. */
  weeklyVolume: { pattern: MovementPattern; sets: number }[];
  notes: string[];
}

export interface ProgrammeInput {
  daysPerWeek: number;
  goal: TrainingGoal;
  level: TrainingLevel;
  access: GymAccess;
}

/**
 * Build a week of training.
 *
 * Exercise choice rotates through the library per pattern, so a split that hits
 * the same pattern twice gets two different lifts rather than the same one
 * repeated, and the same inputs always produce the same programme.
 */
export function buildProgramme(input: ProgrammeInput): Programme | null {
  const days = Math.round(input.daysPerWeek);
  if (!Number.isFinite(days) || days < MIN_DAYS || days > MAX_DAYS) return null;

  const templates = splitFor(days, input.level);
  const seen = new Map<MovementPattern, number>();

  const sessions: ProgrammeSession[] = templates.map((template, index) => ({
    day: index + 1,
    name:
      templates.filter((t) => t.name === template.name).length > 1
        ? `${template.name} ${countBefore(templates, index) + 1}`
        : template.name,
    exercises: template.slots.map((slot) => {
      const options = EXERCISE_LIBRARY[slot.pattern][input.access];
      const used = seen.get(slot.pattern) ?? 0;
      seen.set(slot.pattern, used + 1);
      const prescription = prescribe(slot.role, input.goal);
      return {
        name: options[used % options.length],
        pattern: slot.pattern,
        role: slot.role,
        ...prescription,
      };
    }),
  }));

  const volume = new Map<MovementPattern, number>();
  for (const session of sessions) {
    for (const exercise of session.exercises) {
      volume.set(exercise.pattern, (volume.get(exercise.pattern) ?? 0) + exercise.sets);
    }
  }

  return {
    daysPerWeek: days,
    goal: input.goal,
    level: input.level,
    access: input.access,
    sessions,
    progression: progressionFor(input.level),
    weeklyVolume: [...volume.entries()]
      .map(([pattern, sets]) => ({ pattern, sets }))
      .sort((a, b) => b.sets - a.sets),
    notes: notesFor(input, days),
  };
}

/** How many earlier templates share this one's name, for numbering repeats. */
function countBefore(templates: SessionTemplate[], index: number): number {
  return templates.slice(0, index).filter((t) => t.name === templates[index].name).length;
}

function notesFor(input: ProgrammeInput, days: number): string[] {
  const notes: string[] = [
    "Days are numbered rather than named, so put them wherever your week allows. Leave at least one rest day between two sessions that train the same thing.",
    "Warm up to the first working set of each main lift rather than jumping straight in. The plate calculator will build the ramp for you.",
  ];
  if (days >= 5) {
    notes.push(
      "Five and six day weeks only beat four if you are actually recovering. If lectures, sleep or exams get in the way, drop a day rather than pushing through a week you cannot recover from.",
    );
  }
  if (input.level === "novice") {
    notes.push(
      "In your first year the weight going up week on week matters more than which exercises you picked. Resist swapping things around before the progression stops working.",
    );
  }
  if (input.access === "minimal") {
    notes.push(
      "With no external load, progress comes from harder variations and more reps rather than more weight. Move to the next progression when a set gets comfortable.",
    );
  }
  return notes;
}

/** Human label for a pattern, for the volume table. */
export function patternLabel(pattern: MovementPattern): string {
  const labels: Record<MovementPattern, string> = {
    squat: "Squat",
    hinge: "Hinge",
    "single-leg": "Single leg",
    "horizontal-push": "Horizontal push",
    "vertical-push": "Vertical push",
    "horizontal-pull": "Horizontal pull",
    "vertical-pull": "Vertical pull",
    arms: "Arms",
    core: "Core",
  };
  return labels[pattern];
}
