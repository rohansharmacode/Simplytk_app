import { useFocusEffect } from 'expo-router';
import { type ComponentRef, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type TextInput as NativeTextInput } from 'react-native';

import { Field } from '@/components/field';
import { Text, TextInput } from '@/components/text';
import { Button, Card, Chip, Kicker, Screen, Segmented, Title } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette, useScheme } from '@/hooks/use-palette';
import { hapticCorrect, hapticFinished, hapticWrong } from '@/lib/haptics';
import { elementTint } from '@/lib/periodic-colors';
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  checkAnswer,
  elementByNumber,
  ELEMENTS,
  EMPTY_TALLY,
  formatMass,
  groupLabel,
  matchesElementQuery,
  pickQuestions,
  QUIZ_SCOPES,
  quizPool,
  quizPrompt,
  recordAnswer,
  shuffled,
  STATE_LABELS,
  type ChemicalElement,
  type ElementCategory,
  type QuizDirection,
  type QuizScope,
  type QuizTally,
} from '@/lib/periodic-table';
import { hideSplash } from '@/lib/splash';

const CELL = 44;
const GAP = 3;
const GROUPS = Array.from({ length: 18 }, (_, index) => index + 1);
const PERIODS = [1, 2, 3, 4, 5, 6, 7];

/**
 * The periodic table as a revision tool, as simplytk.com/periodic-table: the 18 column grid
 * with a panel for the element in hand, search and category filters, and a symbol quiz.
 */
export default function PeriodicTableScreen() {
  const [tab, setTab] = useState<'table' | 'learn'>('table');
  useFocusEffect(hideSplash);
  return (
    <Screen>
      <Title eyebrow="Free revision tool" title="Periodic table" subtitle="All 118 elements. Pick one for its details, or switch to Learn to test yourself." />
      <Segmented
        options={[
          ['table', 'Table'],
          ['learn', 'Learn'],
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'table' ? <TableTab /> : <ElementQuiz />}
    </Screen>
  );
}

function TableTab() {
  const palette = usePalette();
  const scheme = useScheme();
  const [selected, setSelected] = useState(1);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ElementCategory | null>(null);
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);

  const lit = useMemo(
    () =>
      new Set(
        ELEMENTS.filter((element) => matchesElementQuery(element, query) && (category === null || element.category === category)).map(
          (element) => element.number,
        ),
      ),
    [query, category],
  );
  const filtering = query.trim() !== '' || category !== null;
  const element = elementByNumber(selected) ?? ELEMENTS[0];

  const select = (number: number) => {
    setSelected(number);
    const target = elementByNumber(number);
    if (target) scroller.current?.scrollTo({ x: Math.max(0, (target.gridColumn - 4) * (CELL + GAP)), animated: true });
  };

  const search = (value: string) => {
    setQuery(value);
    if (value.trim() === '') return;
    const matches = ELEMENTS.filter((entry) => matchesElementQuery(entry, value) && (category === null || entry.category === category));
    if (matches.length > 0 && !matches.some((entry) => entry.number === selected)) select(matches[0].number);
  };

  return (
    <>
      <View style={styles.gap}>
        <Field variant="bare" label="Search by name, symbol or atomic number" placeholder="Name, symbol or number" value={query} onChangeText={search} autoCapitalize="none" />
        {filtering ? (
          <View style={styles.statusRow}>
            <Text accessibilityLiveRegion="polite" style={[styles.note, { color: palette.textSecondary }]}>
              {lit.size === 0 ? 'No element matches that' : `${lit.size} of 118 highlighted`}
            </Text>
            <Pressable
              accessibilityRole="button"
              hitSlop={10}
              onPress={() => {
                setQuery('');
                setCategory(null);
              }}>
              <Text style={[styles.link, { color: palette.tint }]}>Clear</Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.chips}>
        {CATEGORY_ORDER.map((option) => {
          const tint = elementTint(option, scheme);
          const on = category === option;
          return (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${CATEGORY_LABELS[option]}${on ? ', showing only these' : ''}`}
              onPress={() => setCategory(on ? null : option)}
              // 36 pt capsule, 44 pt touch area.
              hitSlop={{ top: 4, bottom: 4 }}
              style={({ pressed }) => [
                styles.category,
                { backgroundColor: on ? palette.tintSoft : palette.surface, borderColor: palette.hair },
                category !== null && !on && { opacity: 0.6 },
                pressed && { transform: [{ scale: 0.97 }] },
              ]}>
              <View style={[styles.swatch, { backgroundColor: tint.fill, borderColor: tint.edge }]} />
              <Text style={[styles.categoryLabel, { color: on ? palette.tint : palette.text }]}>{CATEGORY_LABELS[option]}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ElementPanel element={element} />

      <ScrollView ref={scroller} horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.gridPad}>
        <View style={{ width: 18 * (CELL + GAP) + 20, height: 10 * (CELL + GAP) + 20 }}>
          {GROUPS.map((group) => (
            <Text key={`g${group}`} style={[styles.axis, Tabular, { color: palette.faint, left: 20 + (group - 1) * (CELL + GAP), top: 0, width: CELL }]}>
              {group}
            </Text>
          ))}
          {PERIODS.map((period) => (
            <Text
              key={`p${period}`}
              style={[styles.axis, Tabular, { color: palette.faint, left: 0, width: 16, top: 18 + (period - 1) * (CELL + GAP) + CELL / 2 - 7 }]}>
              {period}
            </Text>
          ))}
          {ELEMENTS.map((entry) => {
            const tint = elementTint(entry.category, scheme);
            const isSelected = entry.number === selected;
            const row = entry.gridRow - 1 - (entry.gridRow >= 9 ? 0.6 : 0);
            return (
              <Pressable
                key={entry.number}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={`${entry.name}, symbol ${entry.symbol}, atomic number ${entry.number}, ${
                  entry.massNumberOnly ? 'mass number of its longest-lived isotope' : 'relative atomic mass'
                } ${entry.mass}, ${CATEGORY_LABELS[entry.category].toLowerCase()}`}
                onPress={() => select(entry.number)}
                style={[
                  styles.cell,
                  {
                    left: 20 + (entry.gridColumn - 1) * (CELL + GAP),
                    top: 18 + row * (CELL + GAP),
                    backgroundColor: tint.fill,
                    borderColor: isSelected ? palette.tint : tint.edge,
                    borderWidth: isSelected ? 2 : 1,
                  },
                  filtering && !lit.has(entry.number) && { opacity: 0.25 },
                ]}>
                <Text style={[styles.cellNumber, Tabular, { color: tint.ink }]}>{entry.number}</Text>
                <Text style={[styles.cellSymbol, { color: tint.ink }]}>{entry.symbol}</Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
      <Text style={[styles.note, { color: palette.textSecondary }]}>Swipe the table sideways to see every group.</Text>

      <Card>
        <Kicker>About the masses</Kicker>
        <Text style={[styles.body, { color: palette.textSecondary }]}>
          Each mass is the element’s standard relative atomic mass, to five significant figures where it is known that well. A
          figure in square brackets is not a measured average: the element has no stable isotope, so the table gives the mass
          number of its longest-lived known isotope. Printed tables sometimes choose a different isotope for these, so a
          bracketed figure can differ by a few units from one table to the next.
        </Text>
        <Text style={[styles.body, { color: palette.textSecondary }]}>
          The data sheet in your exam rounds these values (chlorine is usually 35.5 and copper 63.5). In a calculation, use the
          figures on the sheet you are given.
        </Text>
      </Card>
      <Card>
        <Kicker>Groups, and where the table had to choose</Kicker>
        <Text style={[styles.body, { color: palette.textSecondary }]}>
          Groups are numbered 1 to 18 across the top. GCSE tables call groups 13 to 17 Groups 3 to 7, and group 18 Group 0; the
          panel gives both.
        </Text>
        <Text style={[styles.body, { color: palette.textSecondary }]}>
          Hydrogen sits above group 1 but is not an alkali metal. Lanthanum to lutetium and actinium to lawrencium are drawn as
          two rows of fifteen below the table and given no group, which is one of two common ways to draw them. Polonium and
          astatine are sorted by where they sit; some tables call them metalloids.
        </Text>
        <Text style={[styles.body, { color: palette.textSecondary }]}>
          Elements 104 to 118 have only ever been made a few atoms at a time. Their categories here follow their position, and
          their state at room temperature is not known.
        </Text>
      </Card>
    </>
  );
}

function ElementPanel({ element }: { element: ChemicalElement }) {
  const palette = usePalette();
  const tint = elementTint(element.category, useScheme());
  const facts: [string, string][] = [
    ['Atomic number', String(element.number)],
    [element.massNumberOnly ? 'Mass number' : 'Atomic mass', formatMass(element)],
    ['Group', groupLabel(element)],
    ['Period', String(element.period)],
    ['Category', CATEGORY_LABELS[element.category]],
    ['State', STATE_LABELS[element.state]],
  ];
  return (
    <Card style={styles.panel}>
      <View style={styles.panelHead}>
        <View style={[styles.bigTile, { backgroundColor: tint.fill, borderColor: tint.edge }]}>
          <Text style={[styles.tileSmall, Tabular, { color: tint.ink }]}>{element.number}</Text>
          <Text style={[styles.tileSymbol, { color: tint.ink }]}>{element.symbol}</Text>
          <Text style={[styles.tileSmall, Tabular, { color: tint.ink }]}>{formatMass(element)}</Text>
        </View>
        <Text accessibilityRole="header" style={[styles.elementName, { color: palette.text }]}>
          {element.name}
        </Text>
      </View>
      <View style={styles.facts}>
        {facts.map(([label, value]) => (
          <View key={label} style={styles.fact}>
            <Text style={[styles.factLabel, { color: palette.textSecondary }]}>{label}</Text>
            <Text style={[styles.factValue, { color: palette.text }]}>{value}</Text>
          </View>
        ))}
      </View>
    </Card>
  );
}

const DIRECTIONS: { id: QuizDirection; label: string }[] = [
  { id: 'symbol-to-name', label: 'Symbol, name it' },
  { id: 'name-to-symbol', label: 'Name, give the symbol' },
];
const LENGTHS = [10, 20, Infinity];

type Round = {
  questions: ChemicalElement[];
  index: number;
  tally: QuizTally;
  marked: { correct: boolean } | null;
};

/** The symbol quiz: typed, not multiple choice, because the exam asks for the name cold. */
function ElementQuiz() {
  const palette = usePalette();
  const [scope, setScope] = useState<QuizScope>('first-20');
  const [direction, setDirection] = useState<QuizDirection>('symbol-to-name');
  const [length, setLength] = useState(10);
  const [round, setRound] = useState<Round | null>(null);
  const [answer, setAnswer] = useState('');
  const input = useRef<ComponentRef<typeof NativeTextInput>>(null);

  const finished = round !== null && round.index >= round.questions.length;
  const current = round && !finished ? round.questions[round.index] : null;

  const begin = (questions: ChemicalElement[]) => {
    setAnswer('');
    setRound({ questions, index: 0, tally: EMPTY_TALLY, marked: null });
  };

  const submit = () => {
    if (!round || !current || round.marked || answer.trim() === '') return;
    const correct = checkAnswer(current, direction, answer);
    if (correct) hapticCorrect();
    else hapticWrong();
    setRound({ ...round, tally: recordAnswer(round.tally, current, correct), marked: { correct } });
  };

  const advance = () => {
    if (!round) return;
    setAnswer('');
    if (round.index + 1 >= round.questions.length) hapticFinished();
    setRound({ ...round, index: round.index + 1, marked: null });
    setTimeout(() => input.current?.focus(), 50);
  };

  if (!round) {
    const poolSize = quizPool(scope).length;
    return (
      <Card>
        <Text accessibilityRole="header" style={[styles.quizTitle, { color: palette.text }]}>
          Learn the symbols
        </Text>
        <Text style={[styles.body, { color: palette.textSecondary }]}>
          Type each answer. Either spelling is accepted where two are in use (aluminium or aluminum, sulfur or sulphur), and
          capitals do not matter.
        </Text>
        <Kicker>Which elements</Kicker>
        <View style={styles.choiceRow}>
          {QUIZ_SCOPES.map((option) => (
            <Chip key={option.id} label={option.label} selected={scope === option.id} onPress={() => setScope(option.id)} />
          ))}
        </View>
        <Kicker>You are shown</Kicker>
        <View style={styles.choiceRow}>
          {DIRECTIONS.map((option) => (
            <Chip key={option.id} label={option.label} selected={direction === option.id} onPress={() => setDirection(option.id)} />
          ))}
        </View>
        <Kicker>How many</Kicker>
        <View style={styles.choiceRow}>
          {LENGTHS.map((option) => (
            <Chip
              key={String(option)}
              label={Number.isFinite(option) ? `${option} questions` : `All ${poolSize}`}
              selected={length === option}
              onPress={() => setLength(option)}
            />
          ))}
        </View>
        <Button label="Start" onPress={() => begin(pickQuestions(scope, length))} />
      </Card>
    );
  }

  if (finished) {
    const { tally } = round;
    const missed = tally.missed.map((number) => elementByNumber(number)).filter((element): element is ChemicalElement => !!element);
    return (
      <Card>
        <Text accessibilityRole="header" style={[styles.quizTitle, Tabular, { color: palette.text }]}>
          {`${tally.correct} out of ${tally.asked}`}
        </Text>
        <Text style={[styles.body, { color: palette.textSecondary }]}>
          {`Longest run of right answers: ${tally.bestStreak}.${missed.length === 0 ? ' Nothing missed.' : ''}`}
        </Text>
        {missed.length > 0 ? (
          <>
            <Kicker>Missed</Kicker>
            {missed.map((element) => (
              <View key={element.number} style={styles.missedRow}>
                <Text style={[styles.missedNumber, Tabular, { color: palette.textSecondary }]}>{element.number}</Text>
                <Text style={[styles.missedSymbol, { color: palette.text }]}>{element.symbol}</Text>
                <Text style={[styles.body, { color: palette.text }]}>{element.name}</Text>
              </View>
            ))}
            <Button label="Try the missed ones again" onPress={() => begin(shuffled(missed))} />
          </>
        ) : null}
        <Button variant={missed.length > 0 ? 'secondary' : 'primary'} label="New round" onPress={() => begin(pickQuestions(scope, length))} />
        <Pressable accessibilityRole="button" onPress={() => setRound(null)} style={styles.textButton}>
          <Text style={[styles.link, { color: palette.tint }]}>Change the settings</Text>
        </Pressable>
      </Card>
    );
  }

  if (!current) return null;
  const { tally } = round;
  const wantsName = direction === 'symbol-to-name';
  const last = round.index === round.questions.length - 1;
  return (
    <Card>
      <View style={styles.statusRow}>
        <Text style={[styles.note, { color: palette.textSecondary }]}>{`Question ${round.index + 1} of ${round.questions.length}`}</Text>
        <Text style={[styles.note, Tabular, { color: palette.textSecondary }]}>{`Score ${tally.correct}/${tally.asked} · Streak ${tally.streak}`}</Text>
      </View>
      <View style={styles.prompt}>
        <Kicker>{wantsName ? 'Which element is this?' : 'What is the symbol for'}</Kicker>
        <Text style={[wantsName ? styles.promptBig : styles.promptName, { color: palette.text }]}>{quizPrompt(current, direction)}</Text>
      </View>
      <TextInput
        ref={input}
        accessibilityLabel={wantsName ? 'Element name' : 'Element symbol'}
        autoFocus
        value={answer}
        onChangeText={setAnswer}
        editable={round.marked === null}
        autoComplete="off"
        autoCorrect={false}
        autoCapitalize={wantsName ? 'none' : 'words'}
        spellCheck={false}
        returnKeyType="done"
        placeholder={wantsName ? 'Name' : 'Symbol'}
        placeholderTextColor={palette.faint}
        onSubmitEditing={round.marked ? advance : submit}
        style={[styles.answer, { backgroundColor: palette.raised, color: palette.text }]}
      />
      {round.marked ? (
        <View accessibilityLiveRegion="polite" style={[styles.verdict, { backgroundColor: round.marked.correct ? palette.successSoft : palette.dangerSoft }]}>
          <Text style={[styles.body, { color: palette.text }]}>
            <Text style={{ fontWeight: '700', color: round.marked.correct ? palette.success : palette.danger }}>
              {round.marked.correct ? 'Correct. ' : 'Not this time. '}
            </Text>
            {`${current.symbol} is ${current.name.toLowerCase()}.`}
          </Text>
        </View>
      ) : null}
      {round.marked ? (
        <Button label={last ? 'See the result' : 'Next'} onPress={advance} />
      ) : (
        <Button label="Check" disabled={answer.trim() === ''} onPress={submit} />
      )}
      <Pressable accessibilityRole="button" onPress={() => setRound(null)} style={styles.textButton}>
        <Text style={[styles.link, { color: palette.tint }]}>End the round</Text>
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  gap: { gap: Spacing.two },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.three, flexWrap: 'wrap' },
  note: { fontSize: 13, lineHeight: 18 },
  body: { fontSize: 14, lineHeight: 21 },
  link: { fontSize: 15, fontWeight: '600' },
  bleed: { marginHorizontal: -Spacing.four },
  chips: { paddingHorizontal: Spacing.four, gap: Spacing.two },
  category: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 36,
    borderRadius: Radius.pill,
    borderWidth: 1,
    paddingLeft: 10,
    paddingRight: 14,
  },
  swatch: { width: 12, height: 12, borderRadius: 4, borderWidth: 1 },
  categoryLabel: { fontSize: 13, fontWeight: '500' },
  gridPad: { paddingHorizontal: Spacing.four },
  axis: { position: 'absolute', fontSize: 10, textAlign: 'center' },
  cell: {
    position: 'absolute',
    width: CELL,
    height: CELL,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellNumber: { fontSize: 8, opacity: 0.75 },
  cellSymbol: { fontSize: 15, fontWeight: '700' },
  panel: { gap: Spacing.three },
  panelHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.four },
  bigTile: { width: 80, height: 80, borderRadius: Radius.small, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  tileSmall: { fontSize: 11 },
  tileSymbol: { fontSize: 28, fontWeight: '700' },
  elementName: { flex: 1, fontSize: 22, fontWeight: '700', letterSpacing: -0.4 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', rowGap: Spacing.three },
  fact: { width: '50%', paddingRight: Spacing.two, gap: 2 },
  factLabel: { fontSize: 12 },
  factValue: { fontSize: 14, fontWeight: '600' },
  quizTitle: { fontSize: 22, fontWeight: '700', letterSpacing: -0.4 },
  choiceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  missedRow: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.three },
  missedNumber: { width: 32, textAlign: 'right', fontSize: 13 },
  missedSymbol: { width: 36, fontSize: 15, fontWeight: '700' },
  textButton: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  prompt: { alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.three },
  promptBig: { fontSize: 56, fontWeight: '700', letterSpacing: -1 },
  promptName: { fontSize: 34, fontWeight: '700', letterSpacing: -0.6, textAlign: 'center' },
  answer: { minHeight: 48, borderRadius: Radius.small, paddingHorizontal: Spacing.four, fontSize: 18 },
  verdict: { borderRadius: Radius.small, padding: Spacing.three },
});
