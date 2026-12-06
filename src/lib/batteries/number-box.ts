import { evaluateExpression, type NumberBoxPuzzle } from './battery-games';

/**
 * Number Box on a phone: the expression is built by tapping the four number tiles and the
 * operator keys rather than typed, so each tile can only be used once and the result is
 * always something the site's parser reads. Checking is the site's own rule: every number
 * exactly once, and the value hits the target.
 */

export type NumberBoxToken = { kind: 'number'; tile: number } | { kind: 'op'; value: NumberBoxOp };
export type NumberBoxOp = '+' | '-' | '×' | '÷' | '(' | ')';

export const NUMBER_BOX_OPS: readonly NumberBoxOp[] = ['+', '-', '×', '÷', '(', ')'];

/** The expression as shown, with spaces round the operators. */
export function numberBoxText(puzzle: NumberBoxPuzzle, tokens: readonly NumberBoxToken[]): string {
  return tokens
    .map((token) => {
      if (token.kind === 'number') return String(puzzle.numbers[token.tile]);
      return token.value === '(' || token.value === ')' ? token.value : ` ${token.value} `;
    })
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
}

/** The expression in the parser's alphabet. */
export function numberBoxSource(puzzle: NumberBoxPuzzle, tokens: readonly NumberBoxToken[]): string {
  return tokens
    .map((token) => {
      if (token.kind === 'number') return String(puzzle.numbers[token.tile]);
      return token.value === '×' ? '*' : token.value === '÷' ? '/' : token.value;
    })
    .join('');
}

/** Whether tile `tile` is already in the expression. */
export function tileUsed(tokens: readonly NumberBoxToken[], tile: number): boolean {
  return tokens.some((token) => token.kind === 'number' && token.tile === tile);
}

/**
 * Whether a key can follow what is there. Two numbers cannot sit side by side (the tiles
 * would read as one bigger number), so a number needs an operator or an opening bracket
 * before it.
 */
export function canAppend(tokens: readonly NumberBoxToken[], next: NumberBoxToken): boolean {
  const last = tokens[tokens.length - 1];
  const lastIsValue = !!last && (last.kind === 'number' || last.value === ')');
  if (next.kind === 'number') return !lastIsValue && !tileUsed(tokens, next.tile);
  if (next.value === '(') return !lastIsValue;
  if (next.value === ')') {
    const open = tokens.filter((t) => t.kind === 'op' && t.value === '(').length;
    const close = tokens.filter((t) => t.kind === 'op' && t.value === ')').length;
    return lastIsValue && open > close;
  }
  // A leading minus is a negative sign, which the parser reads; other operators need a value.
  if (next.value === '-') return true;
  return lastIsValue;
}

export type NumberBoxVerdict = { solved: true } | { solved: false; message: string };

/** The site's check, with its wording. */
export function checkNumberBox(puzzle: NumberBoxPuzzle, source: string): NumberBoxVerdict {
  const used = source.match(/\d+/g)?.map(Number) ?? [];
  const wanted = [...puzzle.numbers].sort((a, b) => a - b);
  const got = [...used].sort((a, b) => a - b);
  if (wanted.length !== got.length || wanted.some((value, i) => value !== got[i])) {
    return { solved: false, message: 'Use each of the four numbers exactly once.' };
  }
  let value: number;
  try {
    value = evaluateExpression(source);
  } catch {
    return { solved: false, message: 'That is not an expression this can read.' };
  }
  if (Math.abs(value - puzzle.target) > 1e-9) {
    return { solved: false, message: `That comes to ${Math.round(value * 100) / 100}.` };
  }
  return { solved: true };
}
