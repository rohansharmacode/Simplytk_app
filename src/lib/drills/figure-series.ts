/**
 * The phone's side of Figure Series: the worked examples on the ready screen, the review
 * line for a missed item and how many figures sit in a row. The items are the site's, from
 * site/figure-series.ts.
 */

import {
  describeFigure,
  isGridPanel,
  type Figure,
  type FigureSeriesProblem,
  type GridCell,
  type GridPanel,
  type Panel,
} from './site/figure-series';

/**
 * The site's first example: shape repeats in a cycle of three and the count goes up by one,
 * everything else still.
 */
export const FIGURE_EXAMPLE_PANELS: Panel[] = [
  { shape: 'circle', count: 1, fill: 'solid', colour: 'blue', marker: null },
  { shape: 'triangle', count: 2, fill: 'solid', colour: 'blue', marker: null },
  { shape: 'square', count: 3, fill: 'solid', colour: 'blue', marker: null },
  { shape: 'circle', count: 4, fill: 'solid', colour: 'blue', marker: null },
];
export const FIGURE_EXAMPLE_ANSWER: Panel = { shape: 'triangle', count: 5, fill: 'solid', colour: 'blue', marker: null };

/**
 * The site's grid example: the triangle top right alternates amber and rose, the star in
 * the centre appears in the third figure, and bottom middle repeats cross, diamond, circle.
 */
function exampleGrid(triangle: GridCell['colour'], star: boolean, bottom: GridCell['shape']): GridPanel {
  return {
    cells: [
      { shape: 'circle', colour: 'blue' },
      null,
      { shape: 'triangle', colour: triangle },
      null,
      star ? { shape: 'star', colour: 'emerald' } : null,
      null,
      { shape: 'square', colour: 'purple' },
      { shape: bottom, colour: 'slate' },
      { shape: 'diamond', colour: 'rose' },
    ],
  };
}
export const FIGURE_EXAMPLE_GRIDS: GridPanel[] = [
  exampleGrid('amber', false, 'cross'),
  exampleGrid('rose', false, 'diamond'),
  exampleGrid('amber', true, 'circle'),
  exampleGrid('rose', true, 'cross'),
];
export const FIGURE_EXAMPLE_GRID_ANSWER = exampleGrid('amber', true, 'diamond');

/**
 * Figures per row on a phone. Single panels sit five across. A grid holds nine shapes, too
 * small to read at a fifth of the width, so grids go three across and wrap, as the site
 * does on a narrow screen.
 */
export function figureColumns(figures: readonly Figure[]): number {
  return figures.some(isGridPanel) ? 3 : 5;
}

/** The review line under a missed item: what the player picked, or that they skipped it. */
export function figureMissLine(item: FigureSeriesProblem, picked: string | null): string {
  const option = picked === null ? undefined : item.options.find((o) => o.id === picked);
  if (!option) return 'You skipped this one.';
  // A grid in words is a paragraph. The number is under the options, where the pick is marked.
  if (isGridPanel(option.panel)) return `You picked option ${item.options.indexOf(option) + 1}.`;
  return `You picked ${describeFigure(option.panel).toLowerCase()}.`;
}
