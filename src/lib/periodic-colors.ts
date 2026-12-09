import type { ElementCategory } from './periodic-table';

/**
 * One hue per category, spaced round the colour wheel as on simplytk.com/periodic-table, so
 * no two categories sit close. The post-transition metals are left grey. Each cell is a pale
 * fill, an edge and a dark ink of its hue; in dark mode the same three at night lightness.
 * The colour never works alone: the legend names each one and the panel spells it out.
 */
const HUES: Record<ElementCategory, { hue: number; grey?: boolean }> = {
  'alkali-metal': { hue: 25 },
  'alkaline-earth-metal': { hue: 65 },
  'reactive-non-metal': { hue: 105 },
  actinide: { hue: 145 },
  metalloid: { hue: 185 },
  halogen: { hue: 225 },
  'transition-metal': { hue: 265 },
  'noble-gas': { hue: 305 },
  lanthanide: { hue: 345 },
  'post-transition-metal': { hue: 265, grey: true },
};

export type ElementTint = { fill: string; edge: string; ink: string };

export function elementTint(category: ElementCategory, scheme: 'light' | 'dark'): ElementTint {
  const { hue, grey } = HUES[category];
  const s = (value: number) => `${grey ? Math.round(value * 0.15) : value}%`;
  return scheme === 'dark'
    ? { fill: `hsl(${hue}, ${s(30)}, 22%)`, edge: `hsl(${hue}, ${s(30)}, 38%)`, ink: `hsl(${hue}, ${s(70)}, 88%)` }
    : { fill: `hsl(${hue}, ${s(70)}, 93%)`, edge: `hsl(${hue}, ${s(45)}, 76%)`, ink: `hsl(${hue}, ${s(55)}, 26%)` };
}
