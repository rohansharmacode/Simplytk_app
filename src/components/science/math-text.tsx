import { memo, type ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type TextStyle } from 'react-native';

import { Text } from '@/components/text';
import { layoutMath, RELATIONS, trimSpaces, type MathNode } from '@/lib/science/math-text';

/**
 * An equation written as plain text, set the way a textbook sets it, as simplytk.com's
 * MathText does: single-letter quantities in italic, words, numbers and operators upright,
 * a / turned into a stacked fraction, √ given its bar, and sub and superscripts drawn small
 * and raised. The parsing is in src/lib/science/math-text.ts; this only draws the tree.
 *
 * Runs of plain symbols share one Text with nested spans; only fractions, roots and
 * scripts need a View. The whole thing is one accessible element that reads the plain text.
 * `inline` sets it on one line with no stacked fractions, for a symbol in a table.
 */

/** A serif face with a true italic on both platforms, like the site's Computer Modern. */
export const MATH_FONT = Platform.select({ ios: 'Times New Roman', default: 'serif' });

const SCRIPT_SCALE = 0.68;
const FRACTION_SCALE = 0.88;

type Ctx = { size: number; color: string; inline: boolean };

export const MathText = memo(function MathText({
  text,
  size = 26,
  color,
  inline = false,
  style,
}: {
  text: string;
  size?: number;
  color: string;
  inline?: boolean;
  style?: StyleProp<TextStyle>;
}) {
  const nodes = layoutMath(text, inline);
  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={text}
      style={[styles.row, style]}>
      {renderRow(nodes, { size, color, inline }, 'm')}
    </View>
  );
});

/** Whether a node can sit in a run of nested Text (no View needed). */
function isFlat(node: MathNode): boolean {
  if (node.k === 'group') return node.body.every(isFlat);
  if (node.k === 'frac') return false;
  return node.k !== 'sqrt' && node.k !== 'script';
}

function spaceBetween(prev: MathNode | undefined, next: MathNode | undefined): string {
  if (!prev || !next || prev.k === 'op' || next.k === 'op') return '';
  // A word (sin, ln) needs a clear gap; a product of letters (m v) a slight one.
  return prev.k === 'word' || next.k === 'word' ? ' ' : ' ';
}

/** The operator with its spacing, as the site's margins set it. */
function opText(nodes: MathNode[], index: number, inline: boolean): string {
  const node = nodes[index] as { k: 'op'; v: string };
  let before = index - 1;
  while (before >= 0 && nodes[before].k === 'space') before--;
  const unary = (node.v === '−' || node.v === '±') && (before < 0 || nodes[before].k === 'op');
  if (unary) return node.v;
  if (RELATIONS.has(node.v)) return inline ? ` ${node.v} ` : ` ${node.v} `;
  if (['+', '−', '×', '±'].includes(node.v)) return ` ${node.v} `;
  if (node.v === ',') return inline ? ', ' : ', ';
  return node.v;
}

/** Plain nodes as nested Text spans (italic for a variable). */
function flatSpans(nodes: MathNode[], ctx: Ctx, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  nodes.forEach((node, index) => {
    const k = `${key}${index}`;
    switch (node.k) {
      case 'space':
        out.push(spaceBetween(nodes[index - 1], nodes[index + 1]));
        break;
      case 'op':
        out.push(opText(nodes, index, ctx.inline));
        break;
      case 'id':
        out.push(
          node.upright ? (
            node.v
          ) : (
            <Text key={k} style={styles.italic}>
              {node.v}
            </Text>
          ),
        );
        break;
      case 'word':
      case 'num':
      case 'text':
        out.push(node.v);
        break;
      case 'group':
        out.push('(', ...flatSpans(node.body, ctx, `${k}g`), ')');
        break;
      case 'frac':
        // Only reached inline, where a fraction is written on the line.
        out.push(node.inlineText ?? '/');
        break;
      default:
        break;
    }
  });
  return out;
}

function textStyle(ctx: Ctx): TextStyle {
  return { fontFamily: MATH_FONT, fontSize: ctx.size, lineHeight: Math.round(ctx.size * 1.3), color: ctx.color };
}

/**
 * The items of one flex row: runs of flat nodes become one Text, the rest Views. A group
 * that holds a fraction is drawn as its brackets around the row's items.
 */
function renderRow(nodes: MathNode[], ctx: Ctx, key: string): ReactNode[] {
  const items: ReactNode[] = [];
  let run: MathNode[] = [];
  let runStart = 0;
  const flush = (end: number) => {
    if (run.length === 0) return;
    // Spaces at the edges of a run are decided by their real neighbours.
    const spans = flatSpans(run, ctx, `${key}t${runStart}`);
    const first = run[0];
    const last = run[run.length - 1];
    if (first.k === 'space') spans[0] = spaceBetween(nodes[runStart - 1], nodes[runStart + 1]);
    if (last.k === 'space' && run.length > 1) spans[spans.length - 1] = spaceBetween(nodes[end - 2], nodes[end]);
    items.push(
      <Text key={`${key}t${runStart}`} style={[textStyle(ctx), styles.shrink]}>
        {spans}
      </Text>,
    );
    run = [];
  };
  nodes.forEach((node, index) => {
    if (isFlat(node) || (ctx.inline && node.k === 'frac')) {
      if (run.length === 0) runStart = index;
      run.push(node);
      return;
    }
    flush(index);
    items.push(...renderComplex(node, ctx, `${key}c${index}`));
  });
  flush(nodes.length);
  return items;
}

function renderComplex(node: MathNode, ctx: Ctx, key: string): ReactNode[] {
  switch (node.k) {
    case 'group':
      return [
        <Text key={`${key}o`} style={textStyle(ctx)}>
          (
        </Text>,
        ...renderRow(node.body, ctx, `${key}g`),
        <Text key={`${key}c`} style={textStyle(ctx)}>
          )
        </Text>,
      ];
    case 'frac': {
      const inner = { ...ctx, size: ctx.size * FRACTION_SCALE };
      return [
        <View key={key} style={styles.fraction}>
          <View style={styles.row}>{renderRow(node.num, inner, `${key}n`)}</View>
          <View style={[styles.bar, { backgroundColor: ctx.color }]} />
          <View style={styles.row}>{renderRow(node.den, inner, `${key}d`)}</View>
        </View>,
      ];
    }
    case 'sqrt': {
      const body = trimSpaces(node.body);
      const tall = body.some((child) => child.k === 'frac');
      return [
        <View key={key} style={styles.sqrt}>
          <Text style={[textStyle(ctx), tall && { fontSize: ctx.size * 1.7, lineHeight: Math.round(ctx.size * 2.2) }]}>
            √
          </Text>
          <View style={[styles.radicand, { borderTopColor: ctx.color }]}>{renderRow(body, ctx, `${key}r`)}</View>
        </View>,
      ];
    }
    case 'script': {
      const small = { ...ctx, size: ctx.size * SCRIPT_SCALE, inline: true };
      const lineHeight = Math.round(ctx.size * 1.3);
      const base = isFlat(node.base) ? (
        <Text style={textStyle(ctx)}>{flatSpans([node.base], ctx, `${key}b`)}</Text>
      ) : (
        <View style={styles.row}>{renderComplex(node.base, ctx, `${key}b`)}</View>
      );
      const subStyle = [textStyle(small), node.subItalic && styles.italic];
      return [
        <View key={key} style={styles.script}>
          {base}
          <View
            style={[
              styles.scripts,
              { height: lineHeight + ctx.size * 0.2 },
              node.sup && node.sub === undefined && { justifyContent: 'flex-start' },
              !node.sup && { justifyContent: 'flex-end' },
            ]}>
            {node.sup ? <View style={styles.row}>{renderRow(node.sup, small, `${key}p`)}</View> : null}
            {node.sub !== undefined ? <Text style={subStyle}>{node.sub}</Text> : null}
          </View>
        </View>,
      ];
    }
    default:
      return [];
  }
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  shrink: {
    flexShrink: 1,
  },
  // Nested spans name the face too, or the app's Text would set them in Inter.
  italic: {
    fontFamily: MATH_FONT,
    fontStyle: 'italic',
  },
  fraction: {
    alignItems: 'center',
    marginHorizontal: 2,
  },
  bar: {
    alignSelf: 'stretch',
    height: 1,
    marginVertical: 1,
  },
  sqrt: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  radicand: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingLeft: 1,
    paddingRight: 1,
    marginLeft: -1,
  },
  script: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  scripts: {
    justifyContent: 'space-between',
    marginLeft: 1,
  },
});
