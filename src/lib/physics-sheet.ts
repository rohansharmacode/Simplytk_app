import { LEVEL_LABELS, TOPIC_LABELS, groupByTopic, type PhysicsEquation } from './physics-equations';

/**
 * The equations on screen as plain text, the app's stand-in for the site's Print button:
 * it goes to the share sheet, from which it can be printed, saved to Files or sent.
 */
export function equationSheet(equations: readonly PhysicsEquation[], applied: string[] = []): string {
  const lines = [`Physics equations${applied.length ? ` (${applied.join(', ')})` : ''}`, ''];
  for (const group of groupByTopic(equations)) {
    lines.push(TOPIC_LABELS[group.topic].toUpperCase(), '');
    for (const equation of group.equations) {
      lines.push(`${equation.name} (${LEVEL_LABELS[equation.level]})`, `  ${equation.equation}`);
      for (const symbol of equation.symbols) lines.push(`  ${symbol.symbol}: ${symbol.meaning}, ${symbol.unit}`);
      if (equation.note) lines.push(`  ${equation.note}`);
      lines.push('');
    }
  }
  lines.push('From simplytk.com/physics-equations. Your exam board’s equation sheet is the final word.');
  return lines.join('\n');
}
