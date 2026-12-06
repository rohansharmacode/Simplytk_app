// From the website (simplytk-mentor-hub src/lib/cognitive-sprint-bank.ts), kept in step with it so the app
// and the site draw and mark the same way.
/**
 * The written half of the 12-Minute Sprint bank.
 *
 * Analogies, vocabulary, disarranged sentences and proverbs cannot be
 * generated from seeds without producing nonsense, so they are written out
 * here. Everything numeric, logical and spatial is generated instead, in
 * cognitive-sprint.ts, and never repeats.
 *
 * Two rules run through this file.
 *
 * Items are written by relation, not one at a time. Analogies are grouped by
 * the relation they test (part to whole, cause to effect, worker to tool, and
 * so on) with roughly ten per relation, because writing a long list freehand
 * is how the tail of a bank turns into weaker copies of its opening. The
 * relation is kept on the item so the tests can check the spread.
 *
 * Disarranged sentences must survive being reordered. The item hands over a
 * bag of words, so if some other arrangement is also a sentence with the
 * opposite truth value the question is unanswerable however well you reason.
 * Comparatives are the obvious case ("A is heavier than B" reverses to "B is
 * heavier than A") and the tests ban them outright, but the same fault hides
 * in plain statements: "The Earth orbits the sun" reorders into "The sun
 * orbits the Earth", and "Sharks are fish" into "Fish are sharks". No test
 * catches those, so sentences here use measures and numbers that cannot become
 * a subject, or a subject and object that disagree in number so that only one
 * order agrees with the verb.
 *
 * Exactly one option is defensible. The failure that ruins a speeded verbal
 * item is a second answer an intelligent reader can argue for, so distractors
 * are drawn from the same part of speech and the same register as the key,
 * but from a plainly different relation to the stem. The vitest suite checks
 * what a machine can check: one key per item, no duplicate stems, no repeated
 * option inside an item, a spread of answer positions and no key that is
 * simply the longest option. It cannot check ambiguity, which is why the
 * relation grouping does that job by construction.
 */

export type SprintDifficulty = 1 | 2 | 3;

export type SprintVerbalType = "analogy" | "vocabulary" | "disarranged" | "proverb";

export interface SprintBankItem {
  /** Stable id, unique across the bank. */
  id: string;
  type: SprintVerbalType;
  prompt: string;
  /** Options in authoring order; the paper reshuffles them per sitting. */
  options: string[];
  /** Index into options. */
  answer: number;
  difficulty: SprintDifficulty;
  /** What the item tests, for difficulty balancing and the bank tests. */
  family: string;
  explanation: string;
}

/**
 * Authoring shape: stem, key, distractors separated by a pipe, difficulty.
 *
 * Compact on purpose. A hundred and twenty analogies written as full objects
 * is a file nobody proofreads, and proofreading is the only real quality
 * control a written bank has.
 */
type Row = [stem: string, key: string, distractors: string, difficulty: SprintDifficulty];

function analogies(family: string, rows: Row[], from: number): SprintBankItem[] {
  return rows.map(([stem, key, distractors, difficulty], i) => ({
    id: `an-${String(from + i).padStart(3, "0")}`,
    type: "analogy" as const,
    prompt: stem,
    options: [key, ...distractors.split("|")],
    answer: 0,
    difficulty,
    family,
    explanation: `The relation is ${family}.`,
  }));
}

/* -------------------------------------------------------------------------
 * Analogies, ten per relation.
 * ---------------------------------------------------------------------- */

const SYNONYM: Row[] = [
  ["Begin is to start as conclude is to ?", "finish", "argue|delay|repeat", 1],
  ["Rapid is to quick as enormous is to ?", "huge", "heavy|distant|narrow", 1],
  ["Error is to mistake as reply is to ?", "answer", "question|silence|letter", 1],
  ["Purchase is to buy as depart is to ?", "leave", "arrive|remain|travel", 1],
  ["Difficult is to hard as simple is to ?", "easy", "small|plain|single", 1],
  ["Assist is to help as permit is to ?", "allow", "forbid|request|record", 2],
  ["Conceal is to hide as reveal is to ?", "disclose", "notice|inspect|cover", 2],
  ["Abundant is to plentiful as scarce is to ?", "rare", "cheap|useful|hidden", 2],
  ["Candid is to frank as obstinate is to ?", "stubborn", "cheerful|careless|anxious", 3],
  ["Prudent is to cautious as lucid is to ?", "clear", "bright|lengthy|honest", 3],
];

const ANTONYM: Row[] = [
  ["Hot is to cold as heavy is to ?", "light", "solid|wide|rough", 1],
  ["Arrive is to depart as accept is to ?", "reject", "receive|consider|expect", 1],
  ["Ancient is to modern as rural is to ?", "urban", "distant|quiet|scenic", 1],
  ["Increase is to decrease as expand is to ?", "contract", "measure|stretch|repeat", 1],
  ["Victory is to defeat as profit is to ?", "loss", "wage|market|price", 2],
  ["Generous is to mean as humble is to ?", "arrogant", "quiet|gentle|honest", 2],
  ["Praise is to criticise as gather is to ?", "scatter", "collect|arrange|carry", 2],
  ["Transparent is to opaque as flexible is to ?", "rigid", "narrow|smooth|fragile", 3],
  ["Frugal is to extravagant as tranquil is to ?", "turbulent", "distant|shallow|sombre", 3],
  ["Novice is to expert as ally is to ?", "adversary", "stranger|colleague|neighbour", 3],
];

const PART_WHOLE: Row[] = [
  ["Page is to book as brick is to ?", "wall", "clay|builder|house", 1],
  ["Petal is to flower as branch is to ?", "tree", "leaf|forest|garden", 1],
  ["Wheel is to car as key is to ?", "keyboard", "lock|door|pocket", 1],
  ["Chapter is to novel as movement is to ?", "symphony", "orchestra|composer|concert", 2],
  ["Island is to archipelago as star is to ?", "constellation", "sky|planet|telescope", 2],
  ["Soldier is to army as juror is to ?", "jury", "court|verdict|judge", 2],
  ["Verse is to poem as scene is to ?", "play", "actor|stage|theatre", 2],
  ["Cell is to tissue as chapter is to ?", "book", "author|library|reader", 3],
  ["Rung is to ladder as link is to ?", "chain", "metal|fence|anchor", 3],
  ["Clause is to sentence as spoke is to ?", "wheel", "bicycle|axle|journey", 3],
];

const CATEGORY: Row[] = [
  ["Oak is to tree as sparrow is to ?", "bird", "nest|feather|flight", 1],
  ["Copper is to metal as oxygen is to ?", "gas", "water|air|breath", 1],
  ["Trumpet is to instrument as lettuce is to ?", "vegetable", "salad|garden|leaf", 1],
  ["Cricket is to sport as algebra is to ?", "mathematics", "school|equation|teacher", 2],
  ["Sonnet is to poem as waltz is to ?", "dance", "music|ballroom|partner", 2],
  ["Granite is to rock as cheddar is to ?", "cheese", "dairy|sandwich|village", 2],
  ["Spaniel is to dog as birch is to ?", "tree", "bark|wood|forest", 2],
  ["Mercury is to planet as sonata is to ?", "composition", "pianist|concert|melody", 3],
  ["Novella is to fiction as elegy is to ?", "poetry", "funeral|sorrow|music", 3],
  ["Kestrel is to raptor as trout is to ?", "fish", "river|angler|scales", 3],
];

const TOOL_FUNCTION: Row[] = [
  ["Knife is to cut as pen is to ?", "write", "paper|ink|read", 1],
  ["Broom is to sweep as needle is to ?", "sew", "cloth|sharp|knit", 1],
  ["Scissors is to trim as hammer is to ?", "strike", "nail|wood|build", 1],
  ["Telescope is to magnify as filter is to ?", "purify", "pour|store|heat", 2],
  ["Compass is to navigate as thermometer is to ?", "measure", "heat|doctor|mercury", 2],
  ["Anchor is to hold as rudder is to ?", "steer", "sail|float|row", 2],
  ["Sieve is to separate as clamp is to ?", "grip", "cut|lift|bend", 2],
  ["Barometer is to pressure as odometer is to ?", "distance", "speed|engine|fuel", 3],
  ["Bellows is to air as syringe is to ?", "fluid", "needle|patient|medicine", 3],
  ["Metronome is to tempo as stopwatch is to ?", "duration", "distance|speed|accuracy", 3],
];

const WORKER_PLACE: Row[] = [
  ["Chef is to kitchen as pilot is to ?", "cockpit", "airport|runway|passenger", 1],
  ["Teacher is to classroom as farmer is to ?", "field", "tractor|harvest|village", 1],
  ["Actor is to stage as surgeon is to ?", "theatre", "patient|scalpel|ward", 2],
  ["Judge is to court as monk is to ?", "monastery", "prayer|abbot|robe", 2],
  ["Barista is to cafe as pharmacist is to ?", "pharmacy", "medicine|patient|doctor", 1],
  ["Miner is to pit as sailor is to ?", "ship", "ocean|harbour|rope", 1],
  ["Librarian is to library as archivist is to ?", "archive", "record|history|shelf", 2],
  ["Broker is to exchange as diplomat is to ?", "embassy", "treaty|nation|passport", 3],
  ["Conductor is to podium as bowler is to ?", "crease", "wicket|pavilion|ball", 3],
  ["Apiarist is to apiary as potter is to ?", "workshop", "clay|kiln|glaze", 3],
];

const DEGREE: Row[] = [
  ["Warm is to hot as cool is to ?", "cold", "wet|mild|damp", 1],
  ["Like is to love as dislike is to ?", "hate", "ignore|avoid|doubt", 1],
  ["Damp is to soaked as chilly is to ?", "freezing", "cloudy|breezy|dark", 1],
  ["Nudge is to shove as sip is to ?", "gulp", "pour|taste|spill", 2],
  ["Concerned is to alarmed as pleased is to ?", "delighted", "content|calm|amused", 2],
  ["Rain is to deluge as breeze is to ?", "gale", "cloud|drizzle|chill", 2],
  ["Tired is to exhausted as hungry is to ?", "ravenous", "thirsty|full|weak", 2],
  ["Mistake is to catastrophe as disagreement is to ?", "war", "debate|silence|apology", 3],
  ["Fond is to besotted as irked is to ?", "enraged", "puzzled|bored|weary", 3],
  ["Whisper is to bellow as glimmer is to ?", "blaze", "shadow|dusk|flicker", 3],
];

const CAUSE_EFFECT: Row[] = [
  ["Fire is to smoke as rain is to ?", "puddle", "cloud|umbrella|wind", 1],
  ["Injury is to pain as joke is to ?", "laughter", "comedian|audience|stage", 1],
  ["Study is to knowledge as exercise is to ?", "fitness", "gym|sweat|running", 1],
  ["Drought is to famine as flooding is to ?", "displacement", "rainfall|river|winter", 2],
  ["Virus is to illness as spark is to ?", "flame", "metal|friction|match", 2],
  ["Neglect is to decay as practice is to ?", "mastery", "instrument|effort|teacher", 2],
  ["Flood is to evacuation as strike is to ?", "shutdown", "union|wages|picket", 3],
  ["Shortage is to price rises as surplus is to ?", "price falls", "demand|tariff|export", 3],
  ["Insomnia is to fatigue as malnutrition is to ?", "weakness", "hunger|diet|poverty", 3],
  ["Erosion is to gully as sedimentation is to ?", "delta", "river|silt|estuary", 3],
];

const MATERIAL: Row[] = [
  ["Shirt is to cotton as window is to ?", "glass", "frame|view|curtain", 1],
  ["Table is to wood as horseshoe is to ?", "iron", "hoof|farrier|luck", 1],
  ["Tyre is to rubber as coin is to ?", "metal", "value|pocket|change", 1],
  ["Bottle is to glass as sail is to ?", "canvas", "mast|wind|boat", 2],
  ["Rope is to hemp as parchment is to ?", "hide", "quill|scroll|ink", 3],
  ["Candle is to wax as brick is to ?", "clay", "wall|kiln|mortar", 1],
  ["Blade is to steel as cushion is to ?", "foam", "sofa|comfort|cover", 2],
  ["Pane is to glass as tile is to ?", "ceramic", "roof|grout|floor", 2],
  ["Sweater is to wool as tapestry is to ?", "thread", "wall|weaver|pattern", 3],
  ["Barrel is to oak as flute is to ?", "silver", "music|breath|orchestra", 3],
];

const ACTION_RESULT: Row[] = [
  ["Sow is to sprout as ignite is to ?", "burn", "match|smoke|warm", 1],
  ["Sow is to harvest as invest is to ?", "return", "bank|risk|save", 2],
  ["Write is to publish as film is to ?", "release", "camera|actor|script", 2],
  ["Train is to improve as rest is to ?", "recover", "sleep|pause|tire", 1],
  ["Question is to answer as offer is to ?", "acceptance", "price|seller|market", 2],
  ["Apply is to interview as rehearse is to ?", "perform", "script|stage|director", 2],
  ["Negotiate is to agreement as deliberate is to ?", "verdict", "jury|evidence|trial", 3],
  ["Excavate is to discovery as audit is to ?", "report", "ledger|accountant|invoice", 3],
  ["Boil is to steam as freeze is to ?", "ice", "cold|winter|kettle", 2],
  ["Weld is to joint as knit is to ?", "garment", "wool|needle|pattern", 3],
];

const SEQUENCE: Row[] = [
  ["Morning is to afternoon as spring is to ?", "summer", "winter|season|warmth", 1],
  ["First is to second as Monday is to ?", "Tuesday", "weekend|week|Sunday", 1],
  ["Infant is to child as sapling is to ?", "tree", "seed|forest|leaf", 1],
  ["Question is to answer as cause is to ?", "effect", "reason|origin|result", 2],
  ["Draft is to final as rehearsal is to ?", "performance", "script|stage|actor", 2],
  ["Prologue is to epilogue as dawn is to ?", "dusk", "noon|night|light", 2],
  ["Seed is to fruit as egg is to ?", "bird", "nest|shell|feather", 2],
  ["Apprentice is to master as recruit is to ?", "veteran", "sergeant|barracks|uniform", 3],
  ["Hypothesis is to conclusion as blueprint is to ?", "building", "architect|drawing|site", 3],
  ["Overture is to finale as preface is to ?", "afterword", "chapter|author|index", 3],
];

const SYMBOL: Row[] = [
  ["Dove is to peace as lion is to ?", "courage", "mane|jungle|roar", 1],
  ["Crown is to monarchy as scales is to ?", "justice", "weight|market|balance", 2],
  ["Red is to danger as white is to ?", "surrender", "snow|cloth|silence", 1],
  ["Owl is to wisdom as fox is to ?", "cunning", "forest|tail|hunt", 1],
  ["Anchor is to hope as olive branch is to ?", "peace", "tree|oil|garden", 3],
  ["Skull is to death as heart is to ?", "love", "blood|chest|pulse", 1],
  ["Laurel is to victory as chain is to ?", "captivity", "metal|link|strength", 3],
  ["Flag is to nation as logo is to ?", "company", "design|colour|advert", 2],
  ["Hourglass is to time as compass is to ?", "direction", "needle|map|travel", 2],
  ["Bell is to warning as beacon is to ?", "guidance", "fire|hill|light", 3],
];

export const SPRINT_ANALOGIES: SprintBankItem[] = [
  ...analogies("synonym", SYNONYM, 1),
  ...analogies("antonym", ANTONYM, 11),
  ...analogies("part to whole", PART_WHOLE, 21),
  ...analogies("category to member", CATEGORY, 31),
  ...analogies("tool to function", TOOL_FUNCTION, 41),
  ...analogies("worker to workplace", WORKER_PLACE, 51),
  ...analogies("degree of intensity", DEGREE, 61),
  ...analogies("cause to effect", CAUSE_EFFECT, 71),
  ...analogies("object to material", MATERIAL, 81),
  ...analogies("action to result", ACTION_RESULT, 91),
  ...analogies("order in a sequence", SEQUENCE, 101),
  ...analogies("symbol to meaning", SYMBOL, 111),
];

/* -------------------------------------------------------------------------
 * Vocabulary: synonym, antonym and "which two mean most nearly the same".
 *
 * Built from tiered word lists rather than judged one at a time, so
 * difficulty is a property of the tier and not of the mood I wrote it in.
 * Distractors share the key's part of speech, because a distractor that is
 * the wrong word class is discounted without reading it.
 * ---------------------------------------------------------------------- */

function vocabulary(
  family: string,
  rows: Row[],
  from: number,
  ask: (w: string) => string,
): SprintBankItem[] {
  return rows.map(([stem, key, distractors, difficulty], i) => ({
    id: `vo-${String(from + i).padStart(3, "0")}`,
    type: "vocabulary" as const,
    prompt: ask(stem),
    options: [key, ...distractors.split("|")],
    answer: 0,
    difficulty,
    family,
    explanation: `${stem}: ${key}.`,
  }));
}

/** Tier 1 words: everyday register, the opening of the paper. */
const SYN_EASY: Row[] = [
  ["BRAVE", "courageous", "cautious|selfish|patient", 1],
  ["ANCIENT", "old", "sacred|distant|ruined", 1],
  ["REPAIR", "mend", "replace|inspect|discard", 1],
  ["CALM", "peaceful", "silent|slow|shallow", 1],
  ["GATHER", "collect", "divide|choose|carry", 1],
  ["WEALTHY", "rich", "generous|famous|powerful", 1],
  ["SHUT", "close", "lock|press|cover", 1],
  ["QUICK", "swift", "eager|early|sharp", 1],
  ["TIRED", "weary", "bored|ill|idle", 1],
  ["ODD", "strange", "single|rough|wrong", 1],
  ["HUGE", "immense", "heavy|tall|broad", 1],
  ["GRIEF", "sorrow", "anger|regret|fear", 1],
  ["FIRM", "solid", "level|dry|thick", 1],
  ["HALT", "stop", "slow|turn|wait", 1],
  ["VACANT", "empty", "quiet|open|clean", 1],
];

/** Tier 2: the register a graduate test actually sits at. */
const SYN_MEDIUM: Row[] = [
  ["ABUNDANT", "plentiful", "valuable|generous|fertile", 2],
  ["RELUCTANT", "unwilling", "nervous|slow|doubtful", 2],
  ["DIMINISH", "reduce", "conceal|weaken|delay", 2],
  ["CANDID", "frank", "cheerful|polite|curious", 2],
  ["OBSOLETE", "outdated", "broken|rare|useless", 2],
  ["TRIVIAL", "unimportant", "brief|simple|common", 2],
  ["VOLATILE", "unstable", "explosive|rapid|hostile", 2],
  ["DILIGENT", "hardworking", "clever|honest|punctual", 2],
  ["AMBIGUOUS", "unclear", "complicated|dishonest|lengthy", 2],
  ["SCRUTINISE", "examine", "criticise|approve|record", 2],
  ["PRUDENT", "sensible", "wealthy|modest|elderly", 2],
  ["ADVERSE", "unfavourable", "opposite|sudden|severe", 2],
  ["NOVICE", "beginner", "traveller|neighbour|spectator", 2],
  ["CONCISE", "brief", "clear|polite|accurate", 2],
  ["RESILIENT", "hardy", "punctual|talkative|wealthy", 2],
];

/** Tier 3: where the tail of the paper separates people. */
const SYN_HARD: Row[] = [
  ["EPHEMERAL", "fleeting", "delicate|mysterious|weightless", 3],
  ["LACONIC", "terse", "lazy|calm|dull", 3],
  ["UBIQUITOUS", "widespread", "famous|invisible|essential", 3],
  ["INTRANSIGENT", "uncompromising", "ignorant|impatient|dishonest", 3],
  ["PERFUNCTORY", "cursory", "polite|compulsory|habitual", 3],
  ["SPURIOUS", "false", "sudden|hostile|obscure", 3],
  ["TACITURN", "reserved", "gloomy|slow|rude", 3],
  ["MITIGATE", "lessen", "prevent|explain|postpone", 3],
  ["OSTENSIBLE", "apparent", "obvious|showy|official", 3],
  ["INTREPID", "fearless", "reckless|tireless|curious", 3],
  ["EQUIVOCAL", "ambiguous", "equal|hesitant|mistaken", 3],
  ["PARSIMONIOUS", "stingy", "poor|cautious|precise", 3],
  ["SALIENT", "prominent", "salty|hollow|frequent", 3],
  ["INNOCUOUS", "harmless", "circular|audible|frequent", 3],
  ["PRESCIENT", "far-sighted", "wise|anxious|ancient", 3],
];

const ANT_EASY: Row[] = [
  ["EXPAND", "shrink", "stretch|measure|repeat", 1],
  ["ACCEPT", "refuse", "receive|expect|consider", 1],
  ["ARRIVE", "depart", "travel|delay|return", 1],
  ["ROUGH", "smooth", "hard|dirty|steep", 1],
  ["ANCIENT", "modern", "young|brief|fresh", 1],
  ["PRAISE", "criticise", "ignore|thank|reward", 1],
  ["SCARCE", "plentiful", "cheap|hidden|useless", 1],
  ["ASCEND", "descend", "hover|lean|drift", 1],
  ["PERMIT", "forbid", "ignore|delay|require", 1],
  ["FRAGILE", "sturdy", "heavy|coarse|dense", 1],
];

const ANT_MEDIUM: Row[] = [
  ["TRANSPARENT", "opaque", "coloured|thick|dull", 2],
  ["HUMBLE", "arrogant", "wealthy|loud|selfish", 2],
  ["GENEROUS", "miserly", "cruel|cautious|poor", 2],
  ["FLEXIBLE", "rigid", "brittle|narrow|heavy", 2],
  ["CONCEAL", "reveal", "notice|guard|forget", 2],
  ["TEMPORARY", "permanent", "lengthy|stable|annual", 2],
  ["COMPLEX", "simple", "small|orderly|obvious", 2],
  ["HOSTILE", "friendly", "calm|distant|passive", 2],
  ["ABUNDANT", "sparse", "cheap|shrinking|modest", 2],
  ["REJECT", "accept", "gather|explain|delay", 2],
];

const ANT_HARD: Row[] = [
  ["FRUGAL", "extravagant", "wealthy|careless|generous", 3],
  ["TRANQUIL", "turbulent", "gloomy|crowded|harsh", 3],
  ["COHERENT", "confusing", "quiet|costly|recent", 3],
  ["MAGNANIMOUS", "petty", "poor|timid|hostile", 3],
  ["ORTHODOX", "unconventional", "modern|secular|flexible", 3],
  ["TENACIOUS", "yielding", "weak|careless|brief", 3],
  ["CONSPICUOUS", "inconspicuous", "modest|dull|distant", 3],
  ["ZENITH", "nadir", "border|centre|slope", 3],
  ["PROLIFIC", "unproductive", "silent|clumsy|obscure", 3],
  ["AMELIORATE", "worsen", "delay|conceal|complicate", 3],
];

/** A second pass over each tier, to bring vocabulary level with analogies. */
const SYN_EASY_2: Row[] = [
  ["ENTIRE", "whole", "large|equal|useful", 1],
  ["REPLY", "respond", "request|refuse|repeat", 1],
  ["SELECT", "choose", "collect|arrange|reject", 1],
  ["DANGER", "peril", "warning|damage|fear", 1],
  ["JOIN", "connect", "follow|meet|gather", 1],
  ["SILENT", "quiet", "still|empty|hidden", 1],
  ["BEGIN", "commence", "attempt|prepare|arrange", 1],
  ["STRONG", "powerful", "polite|distant|curious", 1],
  ["FINISH", "complete", "attempt|improve|deliver", 1],
  ["NEAR", "close", "quick|narrow|direct", 1],
  ["SHOW", "display", "notice|explain|offer", 1],
  ["LOUD", "noisy", "harsh|urgent|angry", 1],
  ["KEEP", "retain", "gather|guard|hide", 1],
  ["FAIR", "just", "pale|average|open", 1],
  ["BUILD", "construct", "design|repair|invent", 1],
];

const SYN_MEDIUM_2: Row[] = [
  ["METICULOUS", "thorough", "slow|anxious|orderly", 2],
  ["SUBSTANTIAL", "considerable", "punctual|circular|audible", 2],
  ["ARDUOUS", "demanding", "lengthy|dangerous|dull", 2],
  ["COHERENT", "logical", "audible|calm|joined", 2],
  ["PERTINENT", "relevant", "urgent|precise|persistent", 2],
  ["ALLEVIATE", "relieve", "explain|remove|delay", 2],
  ["ATTAINABLE", "achievable", "affordable|frequent|circular", 2],
  ["INHERENT", "built-in", "inherited|obvious|permanent", 2],
  ["CURTAIL", "shorten", "publish|combine|inspect", 2],
  ["ROBUST", "sturdy", "hollow|distant|recent", 2],
  ["DISPARATE", "dissimilar", "scattered|unequal|separate", 2],
  ["EXPEDITE", "hasten", "arrange|dispatch|simplify", 2],
  ["LATENT", "hidden", "costly|circular|audible", 2],
  ["FEASIBLE", "workable", "frequent|audible|circular", 2],
  ["CANDOUR", "frankness", "warmth|fairness|brightness", 2],
];

const SYN_HARD_2: Row[] = [
  ["RECALCITRANT", "defiant", "forgetful|slow|nervous", 3],
  ["PELLUCID", "clear", "pale|delicate|shallow", 3],
  ["ASSIDUOUS", "persistent", "helpful|acidic|watchful", 3],
  ["INCHOATE", "undeveloped", "chaotic|incoherent|early", 3],
  ["PROPITIOUS", "favourable", "wealthy|prophetic|proper", 3],
  ["TRENCHANT", "incisive", "stubborn|hostile|deep", 3],
  ["ANODYNE", "inoffensive", "painful|medicinal|ancient", 3],
  ["OBDURATE", "unyielding", "obscure|dull|enduring", 3],
  ["QUOTIDIAN", "everyday", "frequent|measured|dated", 3],
  ["SANGUINE", "optimistic", "circular|audible|punctual", 3],
  ["PROLIX", "long-winded", "productive|forbidden|complex", 3],
  ["ABSTRUSE", "obscure", "abstract|absurd|abrupt", 3],
  ["VENAL", "corruptible", "poisonous|spiteful|minor", 3],
  ["NASCENT", "emerging", "natural|fragrant|hidden", 3],
  ["INIMICAL", "harmful", "imitative|matchless|inaudible", 3],
];

export const SPRINT_VOCABULARY: SprintBankItem[] = [
  ...vocabulary("synonym", SYN_EASY, 1, (w) => `Which word means most nearly the same as ${w}?`),
  ...vocabulary("synonym", SYN_MEDIUM, 16, (w) => `Which word means most nearly the same as ${w}?`),
  ...vocabulary("synonym", SYN_HARD, 31, (w) => `Which word means most nearly the same as ${w}?`),
  ...vocabulary(
    "antonym",
    ANT_EASY,
    46,
    (w) => `Which word means most nearly the opposite of ${w}?`,
  ),
  ...vocabulary(
    "antonym",
    ANT_MEDIUM,
    56,
    (w) => `Which word means most nearly the opposite of ${w}?`,
  ),
  ...vocabulary(
    "antonym",
    ANT_HARD,
    66,
    (w) => `Which word means most nearly the opposite of ${w}?`,
  ),
  ...vocabulary("synonym", SYN_EASY_2, 76, (w) => `Which word means most nearly the same as ${w}?`),
  ...vocabulary(
    "synonym",
    SYN_MEDIUM_2,
    91,
    (w) => `Which word means most nearly the same as ${w}?`,
  ),
  ...vocabulary(
    "synonym",
    SYN_HARD_2,
    106,
    (w) => `Which word means most nearly the same as ${w}?`,
  ),
];

/* -------------------------------------------------------------------------
 * Disarranged sentences.
 *
 * The format's own item: the words make a sentence when reordered, and the
 * question is whether that sentence is true. Semi-mechanical on purpose. The
 * scramble is derived from the sentence rather than written out, so the
 * quality lives in one pool of statements instead of a hundred separate acts
 * of item writing, and the tail stays as even as the opening.
 *
 * Statements are plain general knowledge with no room to argue, because an
 * arguable fact turns a reasoning item into a trivia dispute.
 */

type Fact = [sentence: string, isTrue: boolean, difficulty: SprintDifficulty];

/** Stable shuffle from the sentence itself, so an item never moves between runs. */
function scramble(sentence: string): string {
  const words = sentence.replace(/\.$/, "").split(" ");
  let h = 2166136261;
  for (let i = 0; i < sentence.length; i += 1) {
    h ^= sentence.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  const out = [...words];
  for (let i = out.length - 1; i > 0; i -= 1) {
    h = (Math.imul(h, 1103515245) + 12345) >>> 0;
    const j = h % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  // A shuffle that happens to return the original order is not an item.
  if (out.join(" ") === words.join(" ") && out.length > 1) [out[0], out[1]] = [out[1], out[0]];
  return out.join(" ");
}

function disarranged(rows: Fact[], from: number): SprintBankItem[] {
  return rows.map(([sentence, isTrue, difficulty], i) => ({
    id: `di-${String(from + i).padStart(3, "0")}`,
    type: "disarranged" as const,
    prompt: `Reorder these words into a sentence. Is the sentence true or false?\n${scramble(sentence)}`,
    options: ["True", "False"],
    answer: isTrue ? 0 : 1,
    difficulty,
    family: "disarranged sentence",
    explanation: `The sentence is "${sentence}", which is ${isTrue ? "true" : "false"}.`,
  }));
}

const FACTS: Fact[] = [
  ["Water freezes at zero degrees Celsius.", true, 1],
  ["All birds are able to fly.", false, 1],
  ["A triangle has three sides.", true, 1],
  ["The sun rises in the west.", false, 1],
  ["Water expands when it freezes.", true, 1],
  ["A week contains eight days.", false, 1],
  ["A complete adult set numbers thirty two teeth.", true, 1],
  ["Spiders have six legs.", false, 1],
  ["Milk comes from cows.", true, 1],
  ["The moon produces its own light.", false, 1],
  ["A square has four equal sides.", true, 1],
  ["Fish breathe through lungs.", false, 1],
  ["Britain has four seasons in a year.", true, 1],
  ["Lead floats on water.", false, 1],
  ["Bees make honey.", true, 1],
  ["A dozen means twenty.", false, 1],
  ["Snow melts above zero degrees Celsius.", true, 1],
  ["Cats are a kind of bird.", false, 1],
  ["Doctors study medicine for many years.", true, 1],
  ["A year has thirteen months.", false, 1],
  ["Rain falls from clouds.", true, 1],
  ["Iron floats on water.", false, 1],
  ["A bicycle usually has two wheels.", true, 1],
  ["Salt tastes sweet.", false, 1],
  ["A mature oak can live for several hundred years.", true, 1],
  ["Glass is a kind of metal.", false, 1],
  ["The heart beats about once a second.", true, 1],
  ["All fruit is red.", false, 1],
  ["Books are made of paper.", true, 1],
  ["An hour contains one hundred minutes.", false, 1],
  ["Some mammals live in the sea.", true, 2],
  ["Every mammal lays eggs.", false, 2],
  ["Sound cannot travel through a vacuum.", true, 2],
  ["The Atlantic is the largest ocean on Earth.", false, 2],
  ["Rust forms when iron meets air and water.", true, 2],
  ["Plants get all of their food from the soil.", false, 2],
  ["A prime number has exactly two factors.", true, 2],
  ["Every even number is divisible by three.", false, 2],
  ["Copper turns green as it weathers.", true, 2],
  ["Deserts always have hot nights.", false, 2],
  ["Antarctica is a continent.", true, 2],
  ["Gold rusts when left in damp air.", false, 2],
  ["Whales feed their young on milk.", true, 2],
  ["Lightning never strikes the same place twice.", false, 2],
  ["Wool is a natural fibre.", true, 2],
  ["The Amazon flows through Australia.", false, 2],
  ["A leap year happens roughly every four years.", true, 2],
  ["Sound can travel through empty space.", false, 2],
  ["Most of the human body is water.", true, 2],
  ["A kilogram contains a hundred grams.", false, 2],
  ["Mercury is the closest planet to the sun.", true, 2],
  ["Chalk is the hardest natural substance.", false, 2],
  ["Vaccines work by training the immune system.", true, 2],
  ["Bats are blind.", false, 2],
  ["The Nile is a river in Africa.", true, 2],
  ["Every triangle contains a right angle.", false, 2],
  ["Bread is a staple food in many countries.", true, 1],
  ["Aluminium is the densest common metal.", false, 2],
  ["A shark breathes through gills.", true, 2],
  ["The equator passes through Britain.", false, 2],
  ["Money left to compound grows by a larger amount each year.", true, 3],
  ["A share price and a company's value are always the same thing.", false, 3],
  ["Inflation reduces the buying power of money.", true, 3],
  ["Every bond carries a guaranteed positive return.", false, 3],
  ["Correlation between two things does not prove one caused the other.", true, 3],
  ["A larger sample always guarantees a correct conclusion.", false, 3],
  ["An average on its own says nothing about how spread out the numbers are.", true, 3],
  ["Every distribution has the same mean and median.", false, 3],
  ["Diversifying a portfolio can reduce its overall risk.", true, 3],
  ["Past investment returns reliably predict future ones.", false, 3],
  ["A percentage rise then an equal percentage fall does not return the original value.", true, 3],
  ["Doubling every input always doubles the output of any process.", false, 3],
  ["Compound interest pays interest on interest already earned.", true, 3],
  ["A company with rising revenue must also be profitable.", false, 3],
  ["Supply and demand together influence market prices.", true, 3],
  ["Raising a price always increases total revenue.", false, 3],
  ["Two events can be dependent without either causing the other.", true, 3],
  ["An average tells you how spread out a set of numbers is.", false, 3],
  ["A currency can strengthen against one currency and weaken against another.", true, 3],
  ["Every recession is caused by a stock market crash.", false, 3],
  ["Light from the sun takes about eight minutes to reach Earth.", true, 1],
  ["All metals are magnetic.", false, 2],
  ["A fire goes out without oxygen.", true, 1],
  ["The heart is located in the abdomen.", false, 1],
  ["Steam is water in gas form.", true, 1],
  ["All snakes are venomous.", false, 2],
  ["A century is one hundred years.", true, 1],
  ["Sugar comes from cane or beet.", true, 1],
  ["Penguins can fly long distances.", false, 1],
  ["The Earth spins once every twenty four hours.", true, 1],
  ["Humans breathe out pure oxygen.", false, 2],
  ["A rectangle has four right angles.", true, 1],
  ["Mount Everest is below sea level.", false, 1],
  ["Butter melts when it is heated.", true, 1],
  ["All rivers flow towards the north.", false, 2],
  ["Vitamins are found in fruit and vegetables.", true, 1],
  ["A decade is fifty years.", false, 1],
  ["Rubber is used for electrical wiring because it conducts well.", false, 2],
  ["Clouds form when water vapour cools and condenses.", true, 1],
  ["Mercury and Venus are orbited by moons of their own.", false, 3],
];

export const SPRINT_DISARRANGED: SprintBankItem[] = disarranged(FACTS, 1);

/* -------------------------------------------------------------------------
 * Proverbs.
 *
 * Sixty rather than a hundred, and deliberately so: past the well known ones
 * a proverb item tests whether you have met the phrase, not whether you can
 * reason, and that is a worse question. Asking for the meaning rather than
 * matching two proverbs also removes the usual ambiguity, where two proverbs
 * are close enough that both readings are defensible.
 */

type ProverbRow = [stem: string, key: string, theme: string, difficulty: SprintDifficulty];

/**
 * Distractors are other proverbs' meanings, drawn from different themes.
 *
 * Written freehand they gave the answer away: the key was a full sentence and
 * the distractors were shorter phrases, so on 97% of these items the longest
 * option was the right one and a student could score without reading the
 * proverb. Reusing another item's key fixes that by construction, because
 * every option is then the same kind of sentence in the same register, and it
 * stays fixed as the bank grows rather than needing 180 lengths kept in line
 * by hand. The theme filter is what stops a borrowed meaning also fitting the
 * stem, which is the one way this trade could go wrong.
 */
function proverbs(rows: ProverbRow[], from: number): SprintBankItem[] {
  return rows.map(([stem, key, theme, difficulty], i) => {
    const distractors: string[] = [];
    for (let step = 1; distractors.length < 3 && step < rows.length; step += 1) {
      const other = rows[(i + step * 7 + 1) % rows.length];
      if (other[2] === theme || other[1] === key || distractors.includes(other[1])) continue;
      distractors.push(other[1]);
    }
    return {
      id: `pr-${String(from + i).padStart(3, "0")}`,
      type: "proverb" as const,
      prompt: `What does this proverb mean?\n"${stem}"`,
      options: [key, ...distractors],
      answer: 0,
      difficulty,
      family: `proverb: ${theme}`,
      explanation: `"${stem}" means: ${key.charAt(0).toLowerCase()}${key.slice(1)}`,
    };
  });
}

const PROVERBS: ProverbRow[] = [
  [
    "Don't count your chickens before they hatch.",
    "Do not rely on something before it happens.",
    "caution",
    1,
  ],
  ["Too many cooks spoil the broth.", "Too many people involved ruins the work.", "cooperation", 1],
  ["A stitch in time saves nine.", "Fixing a problem early avoids a bigger one.", "timing", 1],
  ["Don't put all your eggs in one basket.", "Do not risk everything on one thing.", "caution", 1],
  [
    "Actions speak louder than words.",
    "What people do matters more than what they say.",
    "communication",
    1,
  ],
  ["The early bird catches the worm.", "Acting first gives you the advantage.", "timing", 1],
  [
    "Don't judge a book by its cover.",
    "Appearances do not tell you what something is really like.",
    "appearance",
    1,
  ],
  [
    "When in Rome, do as the Romans do.",
    "Follow the customs of the place you are in.",
    "conformity",
    1,
  ],
  [
    "Every cloud has a silver lining.",
    "Something good can come out of a bad situation.",
    "optimism",
    1,
  ],
  ["Look before you leap.", "Think before you act.", "caution", 1],
  ["Better late than never.", "Doing something eventually beats not doing it at all.", "timing", 1],
  ["Practice makes perfect.", "Repetition improves your skill.", "effort", 1],
  [
    "Two heads are better than one.",
    "Two people solve a problem better than one.",
    "cooperation",
    1,
  ],
  ["Honesty is the best policy.", "Telling the truth serves you best in the end.", "honesty", 1],
  ["Rome wasn't built in a day.", "Important things take time.", "patience", 1],
  ["Don't bite the hand that feeds you.", "Do not harm the person who helps you.", "gratitude", 2],
  [
    "A bird in the hand is worth two in the bush.",
    "Something certain is worth more than a bigger maybe.",
    "caution",
    2,
  ],
  [
    "The grass is always greener on the other side.",
    "Other people's situations look better than they are.",
    "envy",
    2,
  ],
  ["Strike while the iron is hot.", "Act while the opportunity is there.", "timing", 2],
  [
    "Don't throw the baby out with the bathwater.",
    "Do not discard what is valuable while getting rid of what is not.",
    "judgement",
    2,
  ],
  [
    "People in glass houses shouldn't throw stones.",
    "Do not criticise others for faults you share.",
    "hypocrisy",
    2,
  ],
  [
    "A rolling stone gathers no moss.",
    "Someone who keeps moving never settles or accumulates.",
    "stability",
    2,
  ],
  [
    "Necessity is the mother of invention.",
    "Need drives people to find new solutions.",
    "resourcefulness",
    2,
  ],
  [
    "You can't have your cake and eat it too.",
    "You cannot enjoy two things that rule each other out.",
    "tradeoff",
    2,
  ],
  [
    "The proof of the pudding is in the eating.",
    "You judge something by how it works in practice.",
    "evidence",
    2,
  ],
  [
    "Don't cross that bridge until you come to it.",
    "Do not worry about a problem before it arrives.",
    "worry",
    2,
  ],
  [
    "Familiarity breeds contempt.",
    "Knowing something too well makes you value it less.",
    "familiarity",
    2,
  ],
  [
    "He who pays the piper calls the tune.",
    "Whoever provides the money makes the decisions.",
    "power",
    2,
  ],
  [
    "Make hay while the sun shines.",
    "Make the most of favourable conditions while they last.",
    "timing",
    2,
  ],
  [
    "A chain is only as strong as its weakest link.",
    "The whole is limited by its worst part.",
    "weakness",
    2,
  ],
  ["Absence makes the heart grow fonder.", "Being apart increases affection.", "affection", 2],
  [
    "Beggars can't be choosers.",
    "If you have no alternative you must take what is offered.",
    "necessity",
    2,
  ],
  [
    "Birds of a feather flock together.",
    "Similar people tend to associate with each other.",
    "similarity",
    2,
  ],
  ["Fortune favours the bold.", "Taking a risk tends to be rewarded.", "risk", 2],
  [
    "Give someone an inch and they'll take a mile.",
    "A small concession invites a much larger demand.",
    "concession",
    2,
  ],
  ["Great oaks from little acorns grow.", "Large things start from small beginnings.", "growth", 2],
  [
    "Half a loaf is better than none.",
    "Getting part of what you wanted beats getting nothing.",
    "compromise",
    2,
  ],
  ["Let sleeping dogs lie.", "Do not stir up a settled problem.", "avoidance", 2],
  ["Many hands make light work.", "A task is easier when more people share it.", "cooperation", 1],
  ["One swallow does not make a summer.", "A single sign is not proof of a trend.", "evidence", 3],
  [
    "Out of the frying pan and into the fire.",
    "Escaping one bad situation into a worse one.",
    "worsening",
    2,
  ],
  [
    "Still waters run deep.",
    "A quiet person may have a great deal beneath the surface.",
    "appearance",
    3,
  ],
  [
    "The pen is mightier than the sword.",
    "Writing and ideas have more power than force.",
    "influence",
    2,
  ],
  ["There's no smoke without fire.", "Rumours usually have some basis in truth.", "evidence", 2],
  [
    "Too good to be true.",
    "Something that seems perfect is probably not genuine.",
    "scepticism",
    1,
  ],
  ["Waste not, want not.", "Using resources carefully prevents future shortage.", "thrift", 2],
  ["You reap what you sow.", "You get the consequences of your own actions.", "consequence", 2],
  [
    "Don't look a gift horse in the mouth.",
    "Do not find fault with something given to you free.",
    "gratitude",
    3,
  ],
  [
    "Empty vessels make the most noise.",
    "Those who know least often say the most.",
    "communication",
    3,
  ],
  ["Every dog has its day.", "Everyone gets their moment of success eventually.", "fortune", 2],
  [
    "A watched pot never boils.",
    "Time drags when you wait anxiously for something.",
    "patience",
    2,
  ],
  [
    "All that glitters is not gold.",
    "Attractive appearances can hide poor value.",
    "appearance",
    2,
  ],
  [
    "Cut your coat according to your cloth.",
    "Live within the means you actually have.",
    "thrift",
    3,
  ],
  [
    "Discretion is the better part of valour.",
    "Caution is often wiser than boldness.",
    "caution",
    3,
  ],
  ["Don't shoot the messenger.", "Do not blame the person who brings bad news.", "blame", 2],
  ["Nothing ventured, nothing gained.", "You cannot win without taking a risk.", "risk", 2],
  [
    "A picture is worth a thousand words.",
    "Showing something communicates it better than a long description.",
    "communication",
    2,
  ],
  ["Where there's a will there's a way.", "Determination finds a method.", "determination", 1],
  [
    "You can lead a horse to water but you can't make it drink.",
    "You can give someone an opportunity but not force them to take it.",
    "persuasion",
    2,
  ],
  [
    "The squeaky wheel gets the grease.",
    "The one who complains loudest gets attention.",
    "attention",
    2,
  ],
];

export const SPRINT_PROVERBS: SprintBankItem[] = proverbs(PROVERBS, 1);

/**
 * The whole written bank.
 *
 * The paper builder falls back across difficulty and, once a player has been
 * through a type, recycles it rather than leaving a paper short.
 */
export const SPRINT_VERBAL_BANK: SprintBankItem[] = [
  ...SPRINT_ANALOGIES,
  ...SPRINT_VOCABULARY,
  ...SPRINT_DISARRANGED,
  ...SPRINT_PROVERBS,
];
