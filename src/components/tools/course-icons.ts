import type { Icon } from '@/components/ui';

/**
 * One icon per Interview Course module, as the site's module map gives each tile its own
 * (src/components/course/interview-course-map.tsx). A module the app doesn't know yet
 * falls back to a book.
 */
const MODULE_ICONS: Record<string, Icon> = {
  // Quant
  'mental-arithmetic': { ios: 'plus.forwardslash.minus', android: 'calculate' },
  'probability-foundations': { ios: 'dice.fill', android: 'casino' },
  combinatorics: { ios: 'shuffle', android: 'shuffle' },
  'conditional-bayes': { ios: 'arrow.triangle.branch', android: 'call_split' },
  'expectation-variance': { ios: 'sum', android: 'functions' },
  'random-walks': { ios: 'figure.walk', android: 'directions_walk' },
  'markov-chains': { ios: 'arrow.triangle.2.circlepath', android: 'account_tree' },
  martingales: { ios: 'scalemass.fill', android: 'balance' },
  'order-statistics': { ios: 'list.number', android: 'format_list_numbered' },
  distributions: { ios: 'chart.bar.fill', android: 'bar_chart' },
  brainteasers: { ios: 'puzzlepiece.fill', android: 'extension' },
  'market-making-ev': { ios: 'arrow.left.arrow.right', android: 'swap_horiz' },
  'options-intuition': { ios: 'chart.line.uptrend.xyaxis', android: 'trending_up' },
  'linear-algebra': { ios: 'square.grid.3x3.fill', android: 'grid_on' },
  'statistics-regression': { ios: 'chart.xyaxis.line', android: 'show_chart' },
  'fermi-estimation': { ios: 'globe.europe.africa.fill', android: 'public' },
  'probability-pressure': { ios: 'timer', android: 'timer' },
  // IB
  'accounting-linkage': { ios: 'tablecells.fill', android: 'table_chart' },
  valuation: { ios: 'speedometer', android: 'speed' },
  'ma-lbo': { ios: 'arrow.triangle.merge', android: 'merge' },
  'markets-macro': { ios: 'globe', android: 'public' },
  behavioural: { ios: 'bubble.left.and.bubble.right.fill', android: 'forum' },
  // Consulting
  'case-opening': { ios: 'list.bullet.indent', android: 'account_tree' },
  'market-sizing': { ios: 'ruler.fill', android: 'straighten' },
  profitability: { ios: 'banknote.fill', android: 'savings' },
  'entry-growth': { ios: 'arrow.up.right.circle.fill', android: 'rocket_launch' },
  'pricing-deals': { ios: 'tag.fill', android: 'handshake' },
  'exhibits-maths': { ios: 'chart.pie.fill', android: 'pie_chart' },
  'synthesis-fit': { ios: 'person.wave.2.fill', android: 'co_present' },
};

const FALLBACK: Icon = { ios: 'book.fill', android: 'menu_book' };

export function courseModuleIcon(moduleId: string): Icon {
  return MODULE_ICONS[moduleId] ?? FALLBACK;
}

/** One icon per drill route, so a drill link says what kind of practice it opens. */
const DRILL_ICONS: Record<string, Icon> = {
  '/mental-maths': { ios: 'plus.forwardslash.minus', android: 'calculate' },
  '/fast-fractions': { ios: 'divide', android: 'percent' },
  '/practice': { ios: 'checklist', android: 'checklist' },
  '/dice-markets': { ios: 'dice.fill', android: 'casino' },
  '/card-markets': { ios: 'suit.spade.fill', android: 'playing_cards' },
  '/sequences': { ios: 'list.number', android: 'format_list_numbered' },
  '/fermi': { ios: 'globe.europe.africa.fill', android: 'public' },
  '/quant-interview': { ios: 'mic.fill', android: 'mic' },
  '/interview-prep': { ios: 'briefcase.fill', android: 'work' },
  '/case-structure': { ios: 'list.bullet.indent', android: 'account_tree' },
  '/case-interview': { ios: 'bubble.left.and.bubble.right.fill', android: 'forum' },
  '/case-maths': { ios: 'plus.forwardslash.minus', android: 'calculate' },
  '/case-exhibits': { ios: 'tablecells.fill', android: 'table_chart' },
  '/mock-interview': { ios: 'video.fill', android: 'videocam' },
  '/probability': { ios: 'dice.fill', android: 'casino' },
};

export function courseDrillIcon(to: string): Icon {
  return DRILL_ICONS[to] ?? { ios: 'dumbbell.fill', android: 'fitness_center' };
}
