import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { SymbolView, type AndroidSymbol, type SFSymbol } from 'expo-symbols';
import { useEffect, useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View, type KeyboardTypeOptions } from 'react-native';

import { AnswerBox, Choice, FigureTable, Prose, ReviewCard, ReviewList, Status, TextAction } from '@/components/sitting/parts';
import { SittingRunner, type SittingControls } from '@/components/sitting/runner';
import { Text } from '@/components/text';
import { Button, Card, Kicker } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { readRecentRuns, rememberRun } from '@/lib/assessments/bank-rotation';
import { mobileShape } from '@/lib/assessments/sig-figures';
import {
  sigAnswerCorrect,
  sigAnswerDisplay,
  sigInstruction,
  sigPlainText,
  sigUnreducedFraction,
  type SigFigure,
  type SigItem,
  type SigMobileNode,
  type SigSkyscraperFigure,
} from '@/lib/assessments/sig-items';
import { SIG_PAPER_KEYS, SIG_PAPERS, sigSectionOf, type SigPaperKey } from '@/lib/assessments/sig-papers';
import { generateSigPaper } from '@/lib/assessments/sig-style';
import { joinSigAnswer, markSigPaper, sigPaperFromParam } from '@/lib/sig-sitting';
import { clockText, durationWords } from '@/lib/sitting';

type Paper = {
  key: SigPaperKey;
  items: SigItem[];
  drafts: Record<number, string[]>;
  flags: Set<number>;
  index: number;
};

/** The intro line for each paper, from its page on simplytk.com. */
const INTROS: Record<SigPaperKey, string> = {
  'equity-macro': 'Ten sections of probability, logic and problem solving on one 23 minute clock, harder than the real one.',
  quant: 'Seventeen problems with exact typed answers on one 60 minute clock, a step harder than the real Problem Solving Assessment.',
  'equity-research':
    'Twenty-four fair value, corporate finance and judgement questions on one 24 minute clock, harder than the real equity research screen.',
};

/**
 * The SIG-style papers (simplytk.com/sig-style-assessment and its three papers). Without a
 * paper in the link it lists the three; with one (`?paper=quant`) it runs that paper.
 */
export function SigStyleDrill() {
  const params = useLocalSearchParams<{ paper?: string }>();
  const paper = sigPaperFromParam(params.paper);
  const navigation = useNavigation();
  // After the play screen's own title (a layout effect), so the paper's name wins.
  useEffect(() => {
    if (paper) navigation.setOptions({ title: SIG_PAPERS[paper].short });
  }, [navigation, paper]);
  if (!paper) return <SigHub />;
  return <SigPaper key={paper} paper={paper} />;
}

function SigHub() {
  const palette = usePalette();
  return (
    <ScrollView style={{ backgroundColor: palette.background }} contentContainerStyle={styles.hub} contentInsetAdjustmentBehavior="automatic">
      <Prose>
        Three practice papers in the shape of the online assessments Susquehanna (SIG) sends, each one harder than the real thing.
      </Prose>
      {SIG_PAPER_KEYS.map((key) => {
        const spec = SIG_PAPERS[key];
        return (
          <Card key={key}>
            <Text accessibilityRole="header" style={[styles.hubTitle, { color: palette.text }]}>
              {spec.title}
            </Text>
            <Prose muted size="small">
              {spec.sections > 1
                ? `${spec.sections} sections, one ${clockText(spec.seconds)} clock`
                : `${spec.count} questions, one ${clockText(spec.seconds)} clock`}
            </Prose>
            <HubLine label="The real one" text={spec.reported} />
            <HubLine label="Harder here" text={spec.harder} />
            <HubLine label="Covers" text={spec.covers} />
            <Button
              label={`Sit the ${spec.short} paper`}
              variant="secondary"
              onPress={() => router.push({ pathname: '/play/[slug]', params: { slug: 'sig-style-assessment', paper: key } })}
            />
          </Card>
        );
      })}
      <Prose muted size="small">
        Practice formats written by simplytk. They are not real assessment questions, and simplytk is not affiliated with SIG,
        HackerRank or Mercer | Mettl.
      </Prose>
    </ScrollView>
  );
}

function HubLine({ label, text }: { label: string; text: string }) {
  return (
    <View style={styles.hubLine}>
      <Kicker>{label}</Kicker>
      <Prose muted size="small">
        {text}
      </Prose>
    </View>
  );
}

function SigPaper({ paper }: { paper: SigPaperKey }) {
  const spec = SIG_PAPERS[paper];
  return (
    <SittingRunner<Paper>
      slug="sig-style-assessment"
      variant={paper}
      intro={INTROS[paper]}
      parts={[
        { label: spec.sections > 1 ? 'Sections' : 'Questions', detail: String(spec.sections > 1 ? spec.sections : spec.count) },
        { label: 'One clock for the paper', detail: clockText(spec.seconds) },
      ]}
      rules={[
        `One clock for the whole paper (${durationWords(spec.seconds)}). It hands the paper in when it runs out.`,
        spec.sections > 1
          ? 'Move freely between sections, and change any answer until you hand in.'
          : 'Move freely between questions, and change any answer until you hand in.',
        'Flag a question to come back to it. The numbers along the top show what is answered and flagged.',
        'A calculator, pen and paper are allowed, as on the real paper.',
        `A point for each right answer, ${spec.count} in all. Nothing is deducted, and you need not finish.`,
        'Fractions in lowest terms (2/4 for 1/2 is wrong), dollars to the cent and percentages to the nearest whole, rounding half up. Times on the 24-hour clock.',
        'Nothing is marked until the end, when every question comes back with its working.',
      ]}
      plan={{ sections: [{ key: paper, label: spec.short, seconds: spec.seconds }] }}
      build={() => {
        // Only the Equity Research paper has hand-written questions to rotate.
        const rotates = paper === 'equity-research';
        const items = generateSigPaper(paper, Math.random, rotates ? readRecentRuns(spec.game) : []);
        if (rotates) rememberRun(spec.game, items);
        return { key: paper, items, drafts: {}, flags: new Set(), index: 0 };
      }}
      board={(state, controls) => <Board paper={state} controls={controls} />}
      result={(state) => {
        const { correct, attempted } = markSigPaper(state.items, state.drafts);
        return {
          score: correct,
          max: state.items.length,
          detail: `${attempted} answered, ${correct} right, ${attempted - correct} wrong, ${state.items.length - attempted} left blank.`,
        };
      }}
      review={(state) => {
        const { answers } = markSigPaper(state.items, state.drafts);
        return (
          <ReviewList title="Every question">
            {state.items.map((item, at) => (
              <ReviewEntry key={at} item={item} number={at + 1} answer={answers.get(at)} />
            ))}
          </ReviewList>
        );
      }}
    />
  );
}

/* -------------------------------------------------------------------------
 * The board: free movement, flags and handing in.
 * ---------------------------------------------------------------------- */

function Board({ paper, controls }: { paper: Paper; controls: SittingControls<Paper> }) {
  const palette = usePalette();
  const spec = SIG_PAPERS[paper.key];
  const [index, setIndex] = useState(paper.index);
  const [drafts, setDrafts] = useState(paper.drafts);
  const [flags, setFlags] = useState(paper.flags);
  const [confirming, setConfirming] = useState(false);
  const item = paper.items[index];
  if (!item) return null;
  const total = paper.items.length;
  const sectioned = spec.sections > 1;
  const answered = paper.items.filter((entry, at) => joinSigAnswer(entry, drafts[at]) !== '').length;
  const parts = drafts[index] ?? [];

  const goTo = (next: number) => {
    if (next < 0 || next >= total) return;
    controls.update((p) => {
      p.index = next;
    });
    setIndex(next);
    setConfirming(false);
  };
  const saveDrafts = (next: Record<number, string[]>) => {
    controls.update((p) => {
      p.drafts = next;
    });
    setDrafts(next);
  };
  const setPart = (part: number, value: string) => {
    const nextParts = [...(drafts[index] ?? [])];
    nextParts[part] = value;
    saveDrafts({ ...drafts, [index]: nextParts });
  };
  const clear = () => saveDrafts({ ...drafts, [index]: [] });
  const toggleFlag = () => {
    const next = new Set(flags);
    if (next.has(index)) next.delete(index);
    else next.add(index);
    controls.update((p) => {
      p.flags = next;
    });
    setFlags(next);
  };
  const unit = sectioned ? 'Section' : 'Question';

  return (
    <View style={styles.board}>
      <View style={styles.boardHead}>
        <Status>
          Answered {answered}/{total}
        </Status>
        <Status>{clockText(controls.secondsLeft)} left</Status>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
        {paper.items.map((entry, at) => {
          const isAnswered = joinSigAnswer(entry, drafts[at]) !== '';
          const current = at === index;
          const flagged = flags.has(at);
          const number = sectioned ? sigSectionOf(paper.key, at) + 1 : at + 1;
          return (
            <Pressable
              key={at}
              accessibilityRole="button"
              accessibilityState={{ selected: current }}
              accessibilityLabel={`${unit} ${number}, ${isAnswered ? 'answered' : 'not answered'}${flagged ? ', flagged' : ''}`}
              onPress={() => goTo(at)}
              style={({ pressed }) => [
                styles.number,
                {
                  backgroundColor: current ? palette.tint : isAnswered ? palette.tintSoft : palette.surface,
                  borderColor: current ? palette.tint : palette.hair,
                },
                pressed && { transform: [{ scale: 0.97 }] },
              ]}>
              <Text style={[styles.numberText, Tabular, { color: current ? palette.onTint : palette.text }]}>{number}</Text>
              {flagged ? <View style={[styles.flagDot, { backgroundColor: palette.warning }]} /> : null}
            </Pressable>
          );
        })}
      </ScrollView>

      <Card>
        <View style={styles.questionHead}>
          <Kicker>
            {unit} {sectioned ? sigSectionOf(paper.key, index) + 1 : index + 1} of {sectioned ? spec.sections : total}
          </Kicker>
          <TextAction
            label={flags.has(index) ? 'Flagged' : 'Flag'}
            tone={flags.has(index) ? 'tint' : 'muted'}
            accessibilityLabel={flags.has(index) ? 'Flagged to revisit. Tap to remove the flag.' : 'Flag to revisit'}
            onPress={toggleFlag}
          />
        </View>
        <QuestionBody item={item} />
        {item.figure ? <FigureView figure={item.figure} /> : null}
        <AnswerBoxes item={item} parts={parts} onChange={setPart} onClear={clear} onSubmit={() => goTo(index + 1)} />
      </Card>

      {confirming ? (
        <Card>
          <Prose>
            Hand in with {answered} of {total} answered{flags.size > 0 ? ` and ${flags.size} flagged` : ''}? You cannot change
            anything after this.
          </Prose>
          <Button label="Hand in now" onPress={controls.finish} />
          <Button label="Keep going" variant="secondary" onPress={() => setConfirming(false)} />
        </Card>
      ) : (
        <>
          <View style={styles.nav}>
            <View style={styles.flex}>
              <Button label="Previous" variant="secondary" disabled={index === 0} onPress={() => goTo(index - 1)} />
            </View>
            <View style={styles.flex}>
              <Button label="Next" disabled={index === total - 1} onPress={() => goTo(index + 1)} />
            </View>
          </View>
          <View style={styles.handIn}>
            <TextAction label="Hand in" onPress={() => setConfirming(true)} accessibilityLabel="Hand in the paper" />
          </View>
        </>
      )}
    </View>
  );
}

/* -------------------------------------------------------------------------
 * The question and its boxes.
 * ---------------------------------------------------------------------- */

function QuestionBody({ item }: { item: SigItem }) {
  return (
    <View style={styles.body}>
      {item.body.map((block, i) =>
        typeof block === 'string' ? (
          <Prose key={i}>{sigPlainText(block)}</Prose>
        ) : (
          <View key={i} style={styles.list}>
            {block.list.map((line, j) => (
              <View key={j} style={styles.listLine}>
                <Prose muted>{`${toRoman(j + 1)}.`}</Prose>
                <View style={styles.flex}>
                  <Prose>{sigPlainText(line)}</Prose>
                </View>
              </View>
            ))}
          </View>
        ),
      )}
    </View>
  );
}

function toRoman(n: number): string {
  return ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][n - 1] ?? String(n);
}

/** A whole number box can need a minus sign, which the iOS number pad lacks. */
const WHOLE: KeyboardTypeOptions = Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'numeric';
const DECIMAL: KeyboardTypeOptions = Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'decimal-pad';

function AnswerBoxes({
  item,
  parts,
  onChange,
  onClear,
  onSubmit,
}: {
  item: SigItem;
  parts: readonly string[];
  onChange: (part: number, value: string) => void;
  onClear: () => void;
  onSubmit: () => void;
}) {
  const palette = usePalette();
  const box = (part: number, label: string, keyboard: KeyboardTypeOptions, extra: { prefix?: string; suffix?: string; width?: number } = {}) => (
    <AnswerBox
      value={parts[part] ?? ''}
      onChangeText={(text) => onChange(part, text)}
      label={label}
      keyboardType={keyboard}
      onSubmit={onSubmit}
      width={extra.width ?? 120}
      prefix={extra.prefix}
      suffix={extra.suffix}
    />
  );
  let boxes: ReactNode;
  switch (item.format) {
    case 'fraction':
      boxes = (
        <View style={styles.boxes}>
          {box(0, 'Numerator', WHOLE, { width: 100 })}
          <Text style={[styles.separator, { color: palette.text }]}>/</Text>
          {box(1, 'Denominator', WHOLE, { width: 100 })}
        </View>
      );
      break;
    case 'money':
      boxes = box(0, 'Dollars', DECIMAL, { prefix: '$', width: 150 });
      break;
    case 'percent':
      boxes = box(0, 'Percent', DECIMAL, { suffix: '%' });
      break;
    case 'time':
      boxes = (
        <View style={styles.boxes}>
          {box(0, 'Hours', 'number-pad', { width: 72 })}
          <Text style={[styles.separator, { color: palette.text }]}>:</Text>
          {box(1, 'Minutes', 'number-pad', { width: 72 })}
        </View>
      );
      break;
    case 'choice':
      boxes = (
        <View style={styles.choices}>
          {(item.options ?? []).map((option) => (
            <Choice key={option} label={sigPlainText(option)} selected={parts[0] === option} onPress={() => onChange(0, option)} />
          ))}
          <View style={styles.row}>
            <TextAction label="Clear answer" onPress={onClear} disabled={!parts[0]} />
          </View>
        </View>
      );
      break;
    default:
      boxes = box(0, 'Answer', item.format === 'decimal' ? DECIMAL : WHOLE, { width: 160 });
  }
  return (
    <View style={styles.answer}>
      {boxes}
      {item.format !== 'choice' ? (
        <Prose muted size="small">
          {sigInstruction(item)}
        </Prose>
      ) : null}
    </View>
  );
}

/* -------------------------------------------------------------------------
 * Figures.
 * ---------------------------------------------------------------------- */

function FigureView({ figure }: { figure: SigFigure }) {
  if (figure.kind === 'table' && Array.isArray(figure.rows) && Array.isArray(figure.columns)) {
    return (
      <FigureTable
        head={[figure.corner, ...figure.columns]}
        rows={figure.rows.map((row) => ({
          label: row.label,
          cells: row.cells.map((cell) => (cell === null ? null : cell.toLocaleString('en-US'))),
        }))}
      />
    );
  }
  if (figure.kind === 'skyscraper' && figure.size > 0 && figure.size <= 9) return <Skyscraper figure={figure} />;
  if (figure.kind === 'mobile' && figure.root) return <Mobile root={figure.root} />;
  return null;
}

const SKY_CELL = 38;

function Skyscraper({ figure }: { figure: SigSkyscraperFigure }) {
  const palette = usePalette();
  const { size } = figure;
  const clue = (value: number | undefined) => (value && value > 0 ? String(value) : '');
  const clueCell = (text: string, key: string) => (
    <View key={key} style={styles.skyCell}>
      <Text style={[styles.skyClue, Tabular, { color: palette.textSecondary }]}>{text}</Text>
    </View>
  );
  const describe = `A ${size} by ${size} skyscraper grid. Clues from the top: ${figure.top.map((v) => v || 'none').join(', ')}. From the bottom: ${figure.bottom
    .map((v) => v || 'none')
    .join(', ')}. From the left: ${figure.left.map((v) => v || 'none').join(', ')}. From the right: ${figure.right
    .map((v) => v || 'none')
    .join(', ')}.`;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.skyWrap}>
      <View accessible accessibilityLabel={describe}>
        <View style={styles.skyRow}>
          {clueCell('', 'tl')}
          {Array.from({ length: size }, (_, c) => clueCell(clue(figure.top[c]), `t${c}`))}
          {clueCell('', 'tr')}
        </View>
        {Array.from({ length: size }, (_, r) => (
          <View key={r} style={styles.skyRow}>
            {clueCell(clue(figure.left[r]), `l${r}`)}
            {Array.from({ length: size }, (_, c) => {
              const at = r * size + c;
              const given = figure.givens[at];
              const label = figure.labels[at];
              return (
                <View key={c} style={[styles.skyCell, styles.skyBox, { borderColor: palette.textSecondary, backgroundColor: palette.surface }]}>
                  <Text style={[given && given > 0 ? styles.skyGiven : styles.skyLabel, { color: given && given > 0 ? palette.text : palette.tint }]}>
                    {given && given > 0 ? String(given) : (label ?? '')}
                  </Text>
                </View>
              );
            })}
            {clueCell(clue(figure.right[r]), `r${r}`)}
          </View>
        ))}
        <View style={styles.skyRow}>
          {clueCell('', 'bl')}
          {Array.from({ length: size }, (_, c) => clueCell(clue(figure.bottom[c]), `b${c}`))}
          {clueCell('', 'br')}
        </View>
      </View>
    </ScrollView>
  );
}

/* A mobile is drawn from its top: each node is a column of shapes, then a bar hung from its
 * midpoint with a node at each end. Arms are equal, so a bar's half-length is set by
 * whichever side needs more room. Measured as the site measures it. */
const SHAPE = 28;
const LINK = 10;
const GAP = 16;
const MIN_ARM = 28;
const MAX_DEPTH = 6;

type MobileBox = { left: number; right: number; height: number; arm: number };

function measureNode(node: SigMobileNode, depth = 0): MobileBox {
  const shapes = Array.isArray(node.shapes) ? node.shapes.length : 0;
  const own = shapes * (LINK + SHAPE);
  let left = SHAPE / 2;
  let right = SHAPE / 2;
  let height = own;
  let arm = 0;
  if (node.bar && depth < MAX_DEPTH) {
    const a = measureNode(node.bar[0], depth + 1);
    const b = measureNode(node.bar[1], depth + 1);
    arm = Math.max(MIN_ARM, (a.right + b.left + GAP) / 2);
    left = Math.max(left, arm + a.left);
    right = Math.max(right, arm + b.right);
    height = own + LINK + Math.max(a.height, b.height);
  }
  return { left, right, height, arm };
}

const SHAPE_SYMBOLS: Record<string, { ios: SFSymbol; android: AndroidSymbol }> = {
  triangle: { ios: 'triangle.fill', android: 'change_history' },
  square: { ios: 'square.fill', android: 'square' },
  pentagon: { ios: 'pentagon.fill', android: 'pentagon' },
  hexagon: { ios: 'hexagon.fill', android: 'hexagon' },
  octagon: { ios: 'octagon.fill', android: 'report' },
  circle: { ios: 'circle.fill', android: 'circle' },
  star: { ios: 'star.fill', android: 'star' },
  diamond: { ios: 'diamond.fill', android: 'diamond' },
};

function drawNode(node: SigMobileNode, x: number, y: number, key: string, line: string, depth = 0): ReactNode[] {
  const out: ReactNode[] = [];
  let top = y;
  (Array.isArray(node.shapes) ? node.shapes : []).forEach((shape, k) => {
    out.push(<View key={`${key}s${k}`} style={[styles.abs, { left: x - 0.5, top, width: 1, height: LINK, backgroundColor: line }]} />);
    const symbol = SHAPE_SYMBOLS[shape] ?? SHAPE_SYMBOLS.circle;
    out.push(
      <View key={`${key}m${k}`} style={[styles.abs, { left: x - SHAPE / 2, top: top + LINK, width: SHAPE, height: SHAPE }]}>
        <SymbolView name={{ ...symbol, web: symbol.android }} tintColor={mobileShape(shape)?.colour ?? '#999999'} size={SHAPE} />
      </View>,
    );
    top += LINK + SHAPE;
  });
  if (node.bar && depth < MAX_DEPTH) {
    const { arm } = measureNode(node, depth);
    const barY = top + LINK;
    out.push(<View key={`${key}h`} style={[styles.abs, { left: x - 0.5, top, width: 1, height: LINK, backgroundColor: line }]} />);
    out.push(<View key={`${key}b`} style={[styles.abs, styles.bar, { left: x - arm, top: barY - 1.5, width: arm * 2, backgroundColor: line }]} />);
    out.push(...drawNode(node.bar[0], x - arm, barY, `${key}L`, line, depth + 1));
    out.push(...drawNode(node.bar[1], x + arm, barY, `${key}R`, line, depth + 1));
  }
  return out;
}

function shapeName(shape: string): string {
  return mobileShape(shape)?.name ?? shape;
}

/** The mobile in words, for a screen reader. */
function describeNode(node: SigMobileNode, depth = 0): string {
  const parts: string[] = [];
  const shapes = Array.isArray(node.shapes) ? node.shapes : [];
  if (shapes.length > 0) parts.push(shapes.map((shape) => `a ${shapeName(shape)}`).join(', then '));
  if (node.bar && depth < MAX_DEPTH) {
    parts.push(
      `a bar holding, on the left, ${describeNode(node.bar[0], depth + 1)}, and on the right, ${describeNode(node.bar[1], depth + 1)}`,
    );
  }
  return parts.join(', then ') || 'nothing';
}

function Mobile({ root }: { root: SigMobileNode }) {
  const palette = usePalette();
  const box = measureNode(root);
  const pad = 8;
  const width = box.left + box.right + pad * 2;
  const height = box.height + LINK + pad * 2;
  const x = box.left + pad;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.mobileWrap}>
      <View accessible accessibilityLabel={`A mobile hanging from the top: ${describeNode(root)}.`} style={{ width, height }}>
        <View style={[styles.abs, { left: x - 0.5, top: 0, width: 1, height: pad, backgroundColor: palette.textSecondary }]} />
        {drawNode(root, x, pad, 'n', palette.textSecondary)}
      </View>
    </ScrollView>
  );
}

/* -------------------------------------------------------------------------
 * The review.
 * ---------------------------------------------------------------------- */

function ReviewEntry({ item, number, answer }: { item: SigItem; number: number; answer: string | undefined }) {
  const right = answer !== undefined && sigAnswerCorrect(item, answer);
  return (
    <ReviewCard
      kicker={`Question ${number}`}
      status={answer === undefined ? 'Left blank' : right ? 'Right' : 'Wrong'}
      tone={answer === undefined ? 'blank' : right ? 'right' : 'wrong'}>
      <QuestionBody item={item} />
      {item.figure ? <FigureView figure={item.figure} /> : null}
      <Prose>
        Answer: {item.format === 'choice' ? sigPlainText(item.answer) : sigAnswerDisplay(item)}
        {answer !== undefined && !right
          ? ` (you gave ${item.format === 'choice' ? sigPlainText(answer) : sigAnswerDisplay(item, answer)}${
              sigUnreducedFraction(item, answer) ? ', the right value but not in lowest terms' : ''
            })`
          : ''}
      </Prose>
      <Prose muted size="small">
        {sigPlainText(item.working)}
      </Prose>
    </ReviewCard>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hub: { padding: Spacing.four, paddingBottom: Spacing.six * 2, gap: Spacing.four },
  hubTitle: { fontSize: 19, fontWeight: '700', letterSpacing: -0.3 },
  hubLine: { gap: 2 },
  board: { gap: Spacing.four },
  boardHead: { flexDirection: 'row', justifyContent: 'space-between' },
  strip: { gap: Spacing.two, paddingVertical: 2 },
  number: {
    width: 44,
    height: 44,
    borderRadius: Radius.small,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: { fontSize: 15, fontWeight: '600' },
  flagDot: { position: 'absolute', top: 5, right: 5, width: 7, height: 7, borderRadius: 4 },
  questionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  body: { gap: Spacing.three },
  list: { gap: Spacing.two },
  listLine: { flexDirection: 'row', gap: Spacing.two },
  answer: { gap: Spacing.two },
  boxes: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  separator: { fontSize: 24, fontWeight: '600' },
  choices: { gap: Spacing.two },
  row: { flexDirection: 'row' },
  nav: { flexDirection: 'row', gap: Spacing.three },
  handIn: { alignItems: 'center' },
  skyWrap: { paddingVertical: Spacing.two },
  skyRow: { flexDirection: 'row' },
  skyCell: { width: SKY_CELL, height: SKY_CELL, alignItems: 'center', justifyContent: 'center' },
  skyBox: { borderWidth: StyleSheet.hairlineWidth },
  skyClue: { fontSize: 14, fontWeight: '700' },
  skyGiven: { fontSize: 17, fontWeight: '700' },
  skyLabel: { fontSize: 15, fontWeight: '600' },
  mobileWrap: { flexGrow: 1, justifyContent: 'center', paddingVertical: Spacing.two },
  abs: { position: 'absolute' },
  bar: { height: 3, borderRadius: 1.5 },
});
