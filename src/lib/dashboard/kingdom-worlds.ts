import { formatPoints } from './progress';
import { KINGDOMS, kingdomIndex, type Kingdom, type KingdomId } from './kingdoms';
import { unlockedSince } from './quest-road';

/**
 * Each university on the quest road drawn as its own world, after simplytk.com: the quest
 * sky (a pastel dusk in the light theme, a starry night in the dark one) lit by the
 * kingdom's own glows from the site's KingdomBackdrop, its crest's grandeur, and the words
 * of the road and of the unlock moment. Pure data and arithmetic; the drawing is in
 * src/components/kingdoms.
 */

export type SkyScheme = 'light' | 'dark';

/** One soft light in a world's sky, as the site's radial gradients. Positions and radii are shares of the box. */
export type Glow = {
  colour: string;
  /** Centre, 0 to 1 across and down (may sit just outside the box). */
  cx: number;
  cy: number;
  /** Radii, as shares of the box's width and height. */
  rx: number;
  ry: number;
  /** Peak opacity, 0 to 1. */
  opacity: number;
};

export type WorldSky = {
  /** The sky's base, top to bottom. */
  base: readonly string[];
  /** Lights over the base, back to front. */
  glows: Glow[];
  /** Stars twinkle only at night. */
  stars: boolean;
};

type SiteGlow = { colour: string; at: [number, number]; size: [number, number]; strength: number };

/**
 * The site's SKIES (src/components/kingdoms/kingdom-backdrop.tsx), positions and sizes in
 * percent as the CSS has them: more hues join as the road climbs, Derbypool the grandest.
 */
const SKIES: Record<KingdomId, SiteGlow[]> = {
  oxbridge: [{ colour: '#6f9fe0', at: [50, -8], size: [70, 45], strength: 16 }],
  koxbridge: [
    { colour: '#46a36c', at: [50, -8], size: [75, 48], strength: 18 },
    { colour: '#3f86b0', at: [-5, 105], size: [45, 40], strength: 7 },
  ],
  oxbrimp: [
    { colour: '#22a3b4', at: [50, -10], size: [80, 50], strength: 20 },
    { colour: '#5fc8e0', at: [105, 30], size: [40, 45], strength: 8 },
    { colour: '#2a5fb0', at: [-5, 100], size: [45, 40], strength: 7 },
  ],
  woxbridge: [
    { colour: '#d0762f', at: [50, -10], size: [85, 52], strength: 22 },
    { colour: '#9a8f86', at: [-8, 70], size: [50, 50], strength: 8 },
    { colour: '#e8a33c', at: [108, 95], size: [45, 40], strength: 8 },
  ],
  mimperial: [
    { colour: '#c0559f', at: [50, -12], size: [85, 55], strength: 24 },
    { colour: '#3fae9a', at: [108, 40], size: [45, 50], strength: 9 },
    { colour: '#7a4fc8', at: [-8, 95], size: [50, 42], strength: 10 },
  ],
  stanbridge: [
    { colour: '#c8434f', at: [50, -12], size: [90, 55], strength: 26 },
    { colour: '#e8a35a', at: [-8, 45], size: [48, 52], strength: 11 },
    { colour: '#3d8f6a', at: [108, 95], size: [52, 45], strength: 9 },
  ],
  harvford: [
    { colour: '#7b55d6', at: [50, -12], size: [90, 58], strength: 27 },
    { colour: '#a8334a', at: [108, 50], size: [50, 55], strength: 12 },
    { colour: '#3d5fc8', at: [-8, 100], size: [52, 45], strength: 10 },
    { colour: '#e0c070', at: [50, 120], size: [60, 30], strength: 6 },
  ],
  derbypool: [
    { colour: '#e2b23c', at: [50, -14], size: [95, 60], strength: 32 },
    { colour: '#f5d98a', at: [50, -4], size: [40, 22], strength: 18 },
    { colour: '#c8402f', at: [-8, 40], size: [48, 55], strength: 13 },
    { colour: '#2f6fd0', at: [108, 60], size: [52, 58], strength: 11 },
    { colour: '#e2b23c', at: [50, 118], size: [80, 34], strength: 12 },
  ],
};

/** The quest sky's base (the site's .quest-sky), dusk by day and night in the dark. */
const BASE: Record<SkyScheme, readonly string[]> = {
  light: ['#f1eefc', '#f3ecfb', '#fbefef'],
  dark: ['#05050e', '#0a0919', '#120c2a', '#1a1138'],
};

/** The site's nebula: the kingdom's colour twice and a violet haze, a little stronger at night. */
function nebula(colour: string, scheme: SkyScheme): Glow[] {
  return scheme === 'dark'
    ? [
        { colour, cx: 0.72, cy: 0.4, rx: 0.55, ry: 0.42, opacity: 0.22 },
        { colour: '#6b46d8', cx: 0.16, cy: 0.6, rx: 0.48, ry: 0.38, opacity: 0.18 },
        { colour: '#3a5bd8', cx: 0.4, cy: 0.22, rx: 0.35, ry: 0.25, opacity: 0.1 },
        { colour, cx: 0.5, cy: 1.1, rx: 1, ry: 0.38, opacity: 0.2 },
      ]
    : [
        { colour, cx: 0.72, cy: 0.38, rx: 0.6, ry: 0.45, opacity: 0.16 },
        { colour: '#9b7bff', cx: 0.18, cy: 0.62, rx: 0.5, ry: 0.4, opacity: 0.12 },
        { colour, cx: 0.5, cy: 1.08, rx: 0.9, ry: 0.35, opacity: 0.14 },
      ];
}

/**
 * The site's QuestSky behind the islands: the quest sky's base and its nebula, lit by the
 * colour of the university you have reached (stars only at night).
 */
export function questSky(colour: string, scheme: SkyScheme): WorldSky {
  return { base: BASE[scheme], glows: nebula(colour, scheme), stars: scheme === 'dark' };
}

/**
 * A world's sky. The kingdom's glows use the site's strength (1.8 times, at most 70%), at
 * full strength at night and 40% by day, as the site's backdrop layer. A world still ahead
 * keeps its shape in cool grey, dimmer, as the site's islands ahead are stone and dark.
 */
export function worldSky(id: KingdomId, scheme: SkyScheme, locked = false): WorldSky {
  const kingdom = KINGDOMS[Math.max(0, kingdomIndex(id))];
  const layer = scheme === 'dark' ? 1 : 0.4;
  const own = SKIES[id].map(
    (glow): Glow => ({
      colour: glow.colour,
      cx: glow.at[0] / 100,
      cy: glow.at[1] / 100,
      rx: glow.size[0] / 100,
      ry: glow.size[1] / 100,
      opacity: round((Math.min(70, Math.round(glow.strength * 1.8)) / 100) * layer),
    }),
  );
  const glows = [...nebula(kingdom.colour, scheme), ...own];
  if (!locked) return { base: BASE[scheme], glows, stars: scheme === 'dark' };
  return {
    base: BASE[scheme].map(lockedTone),
    glows: glows.map((glow) => ({ ...glow, colour: lockedTone(glow.colour), opacity: round(glow.opacity * 0.5) })),
    stars: scheme === 'dark',
  };
}

/** A few stars, the site's tile of seven at two sizes, as shares of a world's box. */
export const STARS: readonly { x: number; y: number; r: number; opacity: number }[] = (() => {
  const near: [number, number, number][] = [
    [23, 41, 1.2],
    [97, 13, 1],
    [151, 88, 1.4],
    [61, 132, 1],
    [189, 167, 1.2],
    [131, 203, 1],
    [7, 221, 1.6],
  ];
  const stars: { x: number; y: number; r: number; opacity: number }[] = [];
  for (const [x, y, r] of near) {
    for (const dx of [0, 233]) {
      stars.push({ x: round((x + dx) / 466), y: round(y / 241), r, opacity: 0.6 });
      stars.push({ x: round(((x * 0.67 + 61 + dx) % 466) / 466), y: round(((y * 0.62 + 37) % 241) / 241), r: r * 0.8, opacity: 0.35 });
    }
  }
  return stars;
})();

/** Where a university sits on the road, 0 for Oxbridge: its crest's grandeur, as on the site. */
export function crestTier(id: KingdomId): number {
  return Math.max(0, kingdomIndex(id));
}

/** Mixes two hex colours (#rrggbb or #rgb), t of the way from a to b. */
export function mixHex(a: string, b: string, t: number): string {
  const x = rgb(a);
  const y = rgb(b);
  return hex(x.map((v, i) => v + (y[i] - v) * t) as [number, number, number]);
}

/**
 * A colour as a locked crest wears it: the site's filter (saturation 0.08, then each channel
 * at 0.7 plus a cool lift), so the road ahead keeps its shape in cool grey.
 */
export function lockedTone(colour: string): string {
  const [r, g, b] = rgb(colour).map((v) => v / 255);
  // The SVG saturate matrix at s = 0.08.
  const s = 0.08;
  const r1 = (0.213 + 0.787 * s) * r + (0.715 - 0.715 * s) * g + (0.072 - 0.072 * s) * b;
  const g1 = (0.213 - 0.213 * s) * r + (0.715 + 0.285 * s) * g + (0.072 - 0.072 * s) * b;
  const b1 = (0.213 - 0.213 * s) * r + (0.715 - 0.715 * s) * g + (0.072 + 0.928 * s) * b;
  return hex([(r1 * 0.7 + 0.05) * 255, (g1 * 0.7 + 0.06) * 255, (b1 * 0.7 + 0.09) * 255]);
}

function rgb(colour: string): [number, number, number] {
  let h = colour.replace('#', '');
  if (h.length === 3) h = h.replace(/./g, (c) => c + c);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}

function hex(channels: [number, number, number]): string {
  return `#${channels.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')}`;
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export type WorldState = 'reached' | 'current' | 'ahead';

/** The line under a world's name: what it took, that you are here, or what is left. */
export function worldStatus(kingdom: Kingdom, state: WorldState, points: number): string {
  if (state === 'current') return 'You are here';
  if (state === 'reached') return `Reached at ${formatPoints(kingdom.min)} points`;
  const total = Number.isFinite(points) ? Math.max(0, Math.floor(points)) : 0;
  return `${formatPoints(Math.max(0, kingdom.min - total))} points to go`;
}

/** What a screen reader hears for one world on the road. */
export function worldLabel(kingdom: Kingdom, index: number, state: WorldState, points: number): string {
  const place = `${kingdom.name}, world ${index + 1} of ${KINGDOMS.length}`;
  if (state === 'ahead') return `${place}, locked. ${worldStatus(kingdom, state, points)}, gives the title ${kingdom.title}.`;
  return `${place}, ${state === 'current' ? 'your university' : 'unlocked'}, title ${kingdom.title}. ${kingdom.tagline}`;
}

/** "a Fresher", "an Undergrad". */
export function withArticle(title: string): string {
  return `${/^[AEIOU]/.test(title) ? 'an' : 'a'} ${title}`;
}

export type Unlock = { kingdom: Kingdom; skipped: number };

/**
 * The unlock moment for a climb from the points this phone last saw to the points now: the
 * highest university reached and how many others were passed on the way. Nothing on a first
 * visit (`seen` null), so an old account isn't shown its whole road, as on the site.
 */
export function unlockFor(seen: number | null, points: number): Unlock | null {
  const reached = unlockedSince(seen, points);
  const kingdom = reached.at(-1);
  return kingdom ? { kingdom, skipped: reached.length - 1 } : null;
}

/** The unlock moment's words, as the site's KingdomUnlockMoment. */
export function unlockCopy({ kingdom, skipped }: Unlock): { eyebrow: string; title: string; body: string; reachedAt: string } {
  const passed =
    skipped > 0 ? ` You passed ${skipped} other ${skipped === 1 ? 'university' : 'universities'} on the way.` : '';
  return {
    eyebrow: 'You got in',
    title: kingdom.name,
    body: `You are now ${withArticle(kingdom.title)}. ${kingdom.tagline}${passed}`,
    reachedAt: `Reached at ${formatPoints(kingdom.min)} quest points`,
  };
}
