import { Link, useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, Pressable, StyleSheet, View } from 'react-native';

import { LOAD_ERROR_BODY } from '@/components/load-state';
import { Text, TextInput } from '@/components/text';
import { Figure, SmallPrint } from '@/components/universities';
import { Button, Card, Chip, Empty, Kicker, Loading, Screen, Title, type Icon } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import {
  assessmentWeightProblem,
  bandRange,
  CLASSIFICATION_FLOORS,
  CLASSIFICATION_LABELS,
  clampMark,
  moduleAverage,
  newAssessment,
  newModule,
  overallSummary,
  presetFor,
  removeLastYear,
  targetStatus,
  WEIGHT_TEMPLATES,
  weightsProblem,
  yearSummaries,
  type Assessment,
  type GradeBook,
  type Module,
  type YearSummary,
} from '@/lib/grades';
import { createBookSaves, loadBook } from '@/lib/grades-save';
import { getSession } from '@/lib/session';
import { fetchGradeBook, saveGradeBook, type StoredBook } from '@/lib/universities/queries';
import { hideSplash } from '@/lib/splash';

const SAVE_DELAY_MS = 900;

const percent = (value: number | null) => (value === null ? '' : value.toFixed(1));

/** Whose book it is: the signed-in account, or this phone. */
const ownerOf = (stored: StoredBook) => (stored.where === 'device' ? 'device' : (getSession()?.user.id ?? null));

/** The queue key for a book loaded while signed out: it saves into whoever signs in. */
const SIGNED_OUT = 'signed-out';

/**
 * Every grades screen's saves, one queue per owner. They outlive the screen, so a screen
 * opened again at once loads after the last one's save lands, and a book that failed to
 * save is still there for it.
 */
const saves = createBookSaves<StoredBook>((owner, next) => {
  // A book loaded for one account is never saved into another that signed in since.
  if (next.where === 'account' && owner !== SIGNED_OUT && getSession()?.user.id !== owner) {
    throw new Error('Sign in to save your grades.');
  }
  return saveGradeBook(next.book, next.where);
});

type Loaded = StoredBook & { owner: string; stranded: boolean };

/** The stored book, unless a change failed to save when the student last left: that one is newer. */
async function loadGradeBook(): Promise<Loaded> {
  const { value, owner, unsaved } = await loadBook(saves, fetchGradeBook, ownerOf);
  return { ...value, owner: owner ?? SIGNED_OUT, stranded: unsaved };
}

/** simplytk.com/grades: module marks, weighted the way the student's university counts them. */
export default function GradesScreen() {
  useFocusEffect(hideSplash);
  const palette = usePalette();
  const { data, error, refresh } = useLoad(loadGradeBook);
  const [book, setBook] = useState<GradeBook | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const where = useRef<StoredBook['where']>('account');
  const owner = useRef(SIGNED_OUT);
  // The newest book this screen queued, to tell whether it is still the one left unsaved.
  const lastSet = useRef<StoredBook | null>(null);
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Saves go one at a time, in order, and only the newest book is ever retried, so a slow or
  // failed earlier save can't land after a later one and put back marks since changed.
  useEffect(
    () =>
      saves.listen((who, ok) => {
        if (who === owner.current) setSaveError(ok ? null : 'Could not save your grades. Try again.');
      }),
    [],
  );

  const flush = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    saves.queue(owner.current).flush();
  }, []);

  useEffect(() => {
    if (data && !dirty.current) {
      where.current = data.where;
      owner.current = data.owner;
      setBook(data.book);
      if (data.stranded) {
        dirty.current = true;
        const next = { book: data.book, where: data.where };
        lastSet.current = next;
        saves.queue(data.owner).set(next);
        flush();
      }
    }
  }, [data, flush]);

  // Anything typed in the last moment is saved on the way out, and before the app goes to
  // the background, where it may be closed before the timer fires.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') flush();
    });
    return () => {
      subscription.remove();
      const queue = saves.queue(owner.current);
      const signedIn = owner.current !== SIGNED_OUT;
      const mine = lastSet.current;
      flush();
      // The screen is gone, so a failure here can't show under the editor: say so. The queue
      // keeps the book for the next time the screen opens. A newer book, from a screen opened
      // since, carries every change and that screen reports on it.
      void queue.idle().then(() => {
        if (!mine || queue.unsaved() !== mine) return;
        Alert.alert(
          'Your grades did not save',
          signedIn ? 'Your last change is kept. Open the grades tracker again to save it.' : 'Sign in to save your grades.',
        );
      });
    };
  }, [flush]);

  const update = (next: GradeBook) => {
    dirty.current = true;
    setBook(next);
    const entry = { book: next, where: where.current };
    lastSet.current = entry;
    saves.queue(owner.current).set(entry);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, SAVE_DELAY_MS);
  };

  return (
    <Screen>
      <Title eyebrow="Academics" title="Grades tracker" subtitle="Your marks, weighted the way your university counts them." />

      {!book ? (
        error ? (
          <Empty title="Couldn’t load your grades" body={LOAD_ERROR_BODY} action={<Button variant="secondary" label="Try again" onPress={refresh} />} />
        ) : (
          <Loading />
        )
      ) : (
        <Editor book={book} onChange={update} />
      )}
      {saveError ? (
        <View style={styles.saveError}>
          <Text accessibilityRole="alert" style={[styles.error, styles.flex, { color: palette.danger }]}>
            {saveError}
          </Text>
          <Button variant="secondary" label="Try again" onPress={flush} />
        </View>
      ) : null}
      {data?.where === 'device' ? <SmallPrint>Saved on this phone until your account can keep it.</SmallPrint> : null}

      <View style={styles.bandsHead}>
        <Text accessibilityRole="header" style={[styles.heading, { color: palette.text }]}>
          The bands
        </Text>
        <Link href="/cv-template" asChild>
          <Pressable accessibilityRole="link" hitSlop={8} style={({ pressed }) => [styles.link, pressed && { opacity: 0.6 }]}>
            <Text style={[styles.addLabel, { color: palette.tint }]}>Put it on your CV</Text>
          </Pressable>
        </Link>
      </View>
      <View style={styles.bands} accessibilityHint="Many universities round up a point or two under each floor.">
        {CLASSIFICATION_FLOORS.map((band, index) => (
          <Card key={band.key} style={styles.band}>
            <Kicker>{CLASSIFICATION_LABELS[band.key]}</Kicker>
            <Text style={[styles.bandRange, Tabular, { color: palette.text }]}>{bandRange(index)}</Text>
          </Card>
        ))}
      </View>
    </Screen>
  );
}

function Editor({ book, onChange }: { book: GradeBook; onChange: (next: GradeBook) => void }) {
  const summary = overallSummary(book);
  const years = yearSummaries(book);
  const [focusId, setFocusId] = useState<string | null>(null);

  const addModule = (year: number) => {
    const module = newModule(year);
    setFocusId(module.id);
    onChange({ ...book, modules: [...book.modules, module] });
  };

  return (
    <>
      <ResultCard book={book} years={years} onTarget={(target) => onChange({ ...book, target })} onStart={() => addModule(years.find((y) => y.weight > 0)?.year ?? 1)} summary={summary} />
      <WeightingCard book={book} onChange={onChange} />
      {years.map((year) => (
        <YearCard
          key={year.year}
          year={year}
          modules={book.modules.filter((m) => m.year === year.year)}
          focusId={focusId}
          onAdd={() => addModule(year.year)}
          onChange={(next) => onChange({ ...book, modules: book.modules.map((m) => (m.id === next.id ? next : m)) })}
          onRemove={(id) => onChange({ ...book, modules: book.modules.filter((m) => m.id !== id) })}
        />
      ))}
    </>
  );
}

function ResultCard({
  book,
  summary,
  years,
  onTarget,
  onStart,
}: {
  book: GradeBook;
  summary: ReturnType<typeof overallSummary>;
  years: YearSummary[];
  onTarget: (target: GradeBook['target']) => void;
  onStart: () => void;
}) {
  const palette = usePalette();
  const status = targetStatus(book, summary);
  const counted = years.filter((y) => y.weight > 0);
  return (
    <Card>
      <Kicker>Predicted</Kicker>
      {summary.average === null ? (
        <>
          <Text style={[styles.big, { color: palette.text }]}>No marks yet</Text>
          <Button label="Add your first module" icon={{ ios: 'plus', android: 'add' }} onPress={onStart} />
        </>
      ) : (
        <>
          <Text style={[styles.huge, Tabular, { color: palette.text }]}>{CLASSIFICATION_LABELS[summary.classification ?? 'below']}</Text>
          <View style={styles.figures}>
            <Figure value={`${percent(summary.average)}%`} label="Average" />
            <Figure value={status.value} label={status.label} />
          </View>
        </>
      )}
      <Kicker>Aiming for</Kicker>
      <View style={styles.chips}>
        {CLASSIFICATION_FLOORS.map((band) => (
          <Chip key={band.key} label={CLASSIFICATION_LABELS[band.key]} selected={book.target === band.key} onPress={() => onTarget(band.key as GradeBook['target'])} />
        ))}
      </View>
      {counted.length > 0 ? (
        <View style={styles.yearBars} accessibilityLabel="Each year's share of the degree">
          {counted.map((year) => (
            <View
              key={year.year}
              accessible
              accessibilityLabel={`Year ${year.year} is ${year.weight}% of the degree${year.average !== null ? `, average ${percent(year.average)}` : ''}`}
              style={[styles.yearBar, { flex: year.weight }]}>
              <View style={[styles.yearBarLine, { backgroundColor: year.average !== null ? palette.tint : palette.raised }]} />
              <Text style={[styles.yearBarLabel, Tabular, { color: palette.textSecondary }]}>{`Y${year.year} ${year.weight}%`}</Text>
              {year.average !== null ? <Text style={[styles.yearBarValue, Tabular, { color: palette.text }]}>{percent(year.average)}</Text> : null}
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );
}

function WeightingCard({ book, onChange }: { book: GradeBook; onChange: (next: GradeBook) => void }) {
  const palette = usePalette();
  const preset = presetFor(book.weights);
  const problem = weightsProblem(book.weights);
  return (
    <Card>
      <Text accessibilityRole="header" style={[styles.heading, { color: palette.text }]}>
        Weighting
      </Text>
      <View style={styles.chips}>
        {WEIGHT_TEMPLATES.map((template) => (
          <Chip key={template.key} label={template.label} selected={preset === template.key} onPress={() => onChange({ ...book, weights: [...template.weights] })} />
        ))}
        {preset === 'custom' ? <Chip label="Custom" selected onPress={() => {}} /> : null}
      </View>
      <View style={styles.weights}>
        {book.weights.map((weight, index) => (
          <View key={index} style={styles.weight}>
            <Kicker>{`Year ${index + 1}`}</Kicker>
            <NumberCell
              label={`Year ${index + 1} weight, percent`}
              value={weight}
              suffix="%"
              invalid={!!problem}
              onChange={(value) => {
                const next = [...book.weights];
                next[index] = value ?? 0;
                onChange({ ...book, weights: next });
              }}
            />
          </View>
        ))}
        <View style={styles.yearButtons}>
          <IconButton icon={{ ios: 'plus', android: 'add' }} label="Add a year" disabled={book.weights.length >= 6} onPress={() => onChange({ ...book, weights: [...book.weights, 0] })} />
          <IconButton icon={{ ios: 'minus', android: 'remove' }} label="Remove the last year" disabled={book.weights.length <= 1} onPress={() => onChange(removeLastYear(book))} />
        </View>
      </View>
      {problem ? (
        <Text accessibilityRole="alert" style={[styles.error, { color: palette.danger }]}>
          {problem}
        </Text>
      ) : null}
    </Card>
  );
}

function YearCard({
  year,
  modules,
  focusId,
  onAdd,
  onChange,
  onRemove,
}: {
  year: YearSummary;
  modules: Module[];
  focusId: string | null;
  onAdd: () => void;
  onChange: (next: Module) => void;
  onRemove: (id: string) => void;
}) {
  const palette = usePalette();
  return (
    <Card>
      <View style={styles.yearHead}>
        <Text accessibilityRole="header" style={[styles.heading, { color: palette.text }]}>{`Year ${year.year}`}</Text>
        <Text style={[styles.share, Tabular, { color: palette.textSecondary }]}>{`${year.weight}%`}</Text>
        <View style={styles.flex} />
        {year.average !== null ? <Text style={[styles.yearAverage, Tabular, { color: palette.text }]}>{percent(year.average)}</Text> : null}
      </View>
      {modules.length > 0 ? (
        <View style={styles.columns}>
          <Text style={[styles.columnLabel, styles.flex, { color: palette.textSecondary }]}>MODULE</Text>
          <Text style={[styles.columnLabel, styles.cellWidth, { color: palette.textSecondary }]}>CREDITS</Text>
          <Text style={[styles.columnLabel, styles.cellWidth, { color: palette.textSecondary }]}>MARK</Text>
          <View style={styles.iconSpace} />
        </View>
      ) : null}
      {modules.map((module) => (
        <ModuleRow key={module.id} module={module} autoFocus={module.id === focusId} onChange={onChange} onRemove={() => onRemove(module.id)} />
      ))}
      <Pressable accessibilityRole="button" onPress={onAdd} style={({ pressed }) => [styles.addRow, pressed && { opacity: 0.6 }]}>
        <SymbolView name={{ ios: 'plus', android: 'add', web: 'add' }} tintColor={palette.tint} size={15} />
        <Text style={[styles.addLabel, { color: palette.tint }]}>Add module</Text>
      </Pressable>
    </Card>
  );
}

function ModuleRow({ module, autoFocus, onChange, onRemove }: { module: Module; autoFocus: boolean; onChange: (next: Module) => void; onRemove: () => void }) {
  const palette = usePalette();
  const [open, setOpen] = useState(false);
  const single = module.assessments.length <= 1;
  const average = moduleAverage(module);
  const label = module.name || 'module';

  const confirmRemove = () =>
    Alert.alert(module.name ? `Remove ${module.name}?` : 'Remove this module?', 'Its credits, marks and assessments go too.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: onRemove },
    ]);

  const setAssessment = (id: string, patch: Partial<Assessment>) =>
    onChange({ ...module, assessments: module.assessments.map((a) => (a.id === id ? { ...a, ...patch } : a)) });

  const setSingleMark = (mark: number | null) => {
    const first = module.assessments[0];
    if (first) setAssessment(first.id, { mark });
    else onChange({ ...module, assessments: [{ ...newAssessment('Exam', 100), mark }] });
  };

  return (
    <View style={styles.module}>
      <View style={styles.moduleRow}>
        <TextInput
          accessibilityLabel="Module name"
          placeholder="Module name"
          placeholderTextColor={palette.faint}
          autoFocus={autoFocus}
          maxLength={80}
          value={module.name}
          onChangeText={(name) => onChange({ ...module, name })}
          style={[styles.cell, styles.flex, { backgroundColor: palette.raised, color: palette.text }]}
        />
        <View style={styles.cellWidth}>
          <NumberCell label={`Credits for ${label}`} value={module.credits} onChange={(value) => onChange({ ...module, credits: value ?? 0 })} />
        </View>
        <View style={styles.cellWidth}>
          {single ? (
            <NumberCell label={`Mark for ${label}`} placeholder="Mark" allowEmpty clamp value={module.assessments[0]?.mark ?? null} onChange={setSingleMark} />
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Mark for ${label}, ${average === null ? 'none yet' : percent(average)}, weighted across the assessments`}
              onPress={() => setOpen((v) => !v)}
              style={[styles.cell, styles.cellButton, { backgroundColor: palette.raised }]}>
              <Text style={[styles.cellText, Tabular, { color: average === null ? palette.faint : palette.text }]}>{average === null ? 'Mark' : percent(average)}</Text>
            </Pressable>
          )}
        </View>
        <IconButton icon={{ ios: 'list.bullet.indent', android: 'account_tree' }} label={`Assessments for ${label}`} selected={open} onPress={() => setOpen((v) => !v)} />
        <IconButton icon={{ ios: 'trash', android: 'delete' }} label={`Remove ${label}`} danger onPress={confirmRemove} />
      </View>
      {open ? <Assessments module={module} onChange={onChange} setAssessment={setAssessment} /> : null}
    </View>
  );
}

function Assessments({
  module,
  onChange,
  setAssessment,
}: {
  module: Module;
  onChange: (next: Module) => void;
  setAssessment: (id: string, patch: Partial<Assessment>) => void;
}) {
  const palette = usePalette();
  const weightTotal = module.assessments.reduce((sum, a) => sum + Math.max(0, a.weight), 0);
  const problem = assessmentWeightProblem(module);
  const semester = module.semester === null ? 'year' : String(module.semester);
  return (
    <View style={[styles.assessments, { borderLeftColor: palette.hair }]}>
      <View style={styles.chips} accessibilityLabel="Semester">
        {(
          [
            ['1', 'S1'],
            ['2', 'S2'],
            ['year', 'All year'],
          ] as const
        ).map(([value, text]) => (
          <Chip key={value} label={text} selected={semester === value} onPress={() => onChange({ ...module, semester: value === 'year' ? null : Number(value) })} />
        ))}
      </View>
      {module.assessments.length > 0 ? (
        <View style={styles.columns}>
          <Text style={[styles.columnLabel, styles.flex, { color: palette.textSecondary }]}>ASSESSMENT</Text>
          <Text style={[styles.columnLabel, styles.cellWidth, { color: palette.textSecondary }]}>WEIGHT</Text>
          <Text style={[styles.columnLabel, styles.cellWidth, { color: palette.textSecondary }]}>MARK</Text>
          <View style={styles.iconSpaceOne} />
        </View>
      ) : null}
      {module.assessments.map((assessment) => (
        <View key={assessment.id} style={styles.moduleRow}>
          <TextInput
            accessibilityLabel="Assessment name"
            placeholder="Assessment"
            placeholderTextColor={palette.faint}
            maxLength={60}
            value={assessment.name}
            onChangeText={(name) => setAssessment(assessment.id, { name })}
            style={[styles.cell, styles.flex, { backgroundColor: palette.raised, color: palette.text }]}
          />
          <View style={styles.cellWidth}>
            <NumberCell label="Weight" value={assessment.weight} invalid={!!problem} onChange={(value) => setAssessment(assessment.id, { weight: value ?? 0 })} />
          </View>
          <View style={styles.cellWidth}>
            <NumberCell label="Mark" placeholder="Mark" allowEmpty clamp value={assessment.mark} onChange={(mark) => setAssessment(assessment.id, { mark })} />
          </View>
          <IconButton
            icon={{ ios: 'trash', android: 'delete' }}
            label="Remove assessment"
            danger
            onPress={() => onChange({ ...module, assessments: module.assessments.filter((a) => a.id !== assessment.id) })}
          />
        </View>
      ))}
      <View style={styles.assessmentFoot}>
        <Pressable
          accessibilityRole="button"
          onPress={() => onChange({ ...module, assessments: [...module.assessments, newAssessment('', Math.max(0, 100 - weightTotal))] })}
          style={({ pressed }) => [styles.addRow, pressed && { opacity: 0.6 }]}>
          <SymbolView name={{ ios: 'plus', android: 'add', web: 'add' }} tintColor={palette.tint} size={14} />
          <Text style={[styles.addLabel, { color: palette.tint }]}>Add assessment</Text>
        </Pressable>
        {problem ? (
          <Text accessibilityRole="alert" style={[styles.smallError, Tabular, { color: palette.danger }]}>
            {problem}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

/**
 * A number box that keeps what is typed ("6." or an empty box) while handing the parent a
 * number, so a mark can be typed digit by digit.
 */
function NumberCell({
  label,
  value,
  onChange,
  placeholder,
  allowEmpty,
  clamp,
  suffix,
  invalid,
}: {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  placeholder?: string;
  allowEmpty?: boolean;
  clamp?: boolean;
  suffix?: string;
  invalid?: boolean;
}) {
  const palette = usePalette();
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState(false);
  const parse = (text: string): number | null => {
    if (clamp) return clampMark(text);
    if (text.trim() === '') return null;
    const n = Number(text);
    return Number.isFinite(n) ? n : null;
  };
  const stored = value === null ? '' : String(value);
  // While typing the box shows what is typed, an empty box included; otherwise it shows the
  // stored number, so a change from outside (a preset, a removed year) and a clamped mark show.
  const shown = editing ? draft : stored;
  return (
    <View style={styles.numberWrap}>
      <TextInput
        accessibilityLabel={label}
        placeholder={placeholder}
        placeholderTextColor={palette.faint}
        keyboardType="decimal-pad"
        value={shown}
        onFocus={() => {
          setDraft(stored);
          setEditing(true);
        }}
        onBlur={() => setEditing(false)}
        onChangeText={(text) => {
          setDraft(text);
          const parsed = parse(text);
          if (parsed !== null || allowEmpty) onChange(parsed);
        }}
        style={[
          styles.cell,
          styles.numberCell,
          Tabular,
          { backgroundColor: palette.raised, color: invalid ? palette.danger : palette.text },
          suffix ? styles.withSuffix : null,
        ]}
      />
      {suffix ? <Text style={[styles.suffix, { color: palette.textSecondary }]}>{suffix}</Text> : null}
    </View>
  );
}

function IconButton({
  icon,
  label,
  onPress,
  disabled,
  selected,
  danger,
}: {
  icon: Icon;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  selected?: boolean;
  danger?: boolean;
}) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled, selected: !!selected }}
      disabled={disabled}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconButton,
        selected && { backgroundColor: palette.tintSoft },
        (pressed || disabled) && { opacity: 0.4 },
      ]}>
      <SymbolView name={{ ...icon, web: icon.android }} tintColor={danger ? palette.danger : selected ? palette.tint : palette.textSecondary} size={16} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  heading: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  error: {
    fontSize: 14,
  },
  saveError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  bandsHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  link: {
    minHeight: 44,
    justifyContent: 'center',
  },
  smallError: {
    fontSize: 12,
  },
  big: {
    fontSize: 32,
    fontWeight: '700',
    letterSpacing: -0.8,
  },
  huge: {
    fontSize: 56,
    lineHeight: 62,
    fontWeight: '700',
    letterSpacing: -1.5,
  },
  figures: {
    flexDirection: 'row',
    gap: Spacing.four,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  yearBars: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  yearBar: {
    minWidth: 52,
    gap: 4,
  },
  yearBarLine: {
    height: 6,
    borderRadius: 3,
  },
  yearBarLabel: {
    fontSize: 12,
  },
  yearBarValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  weights: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    gap: Spacing.three,
  },
  weight: {
    width: 72,
    gap: 4,
  },
  yearButtons: {
    flexDirection: 'row',
    gap: 4,
  },
  yearHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.two,
  },
  share: {
    fontSize: 14,
  },
  flex: {
    flex: 1,
  },
  yearAverage: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.8,
  },
  columns: {
    flexDirection: 'row',
    gap: 6,
  },
  columnLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  cellWidth: {
    width: 64,
  },
  // Two 36 point icon buttons and the 6 point gap between them, so the labels sit over their cells.
  iconSpace: {
    width: 78,
  },
  iconSpaceOne: {
    width: 36,
  },
  module: {
    gap: Spacing.two,
  },
  moduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cell: {
    minHeight: 44,
    borderRadius: Radius.small,
    paddingHorizontal: Spacing.two,
    fontSize: 15,
  },
  cellButton: {
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  cellText: {
    fontSize: 15,
    fontWeight: '600',
  },
  numberWrap: {
    justifyContent: 'center',
  },
  numberCell: {
    textAlign: 'right',
    fontWeight: '600',
  },
  withSuffix: {
    paddingRight: 22,
  },
  suffix: {
    position: 'absolute',
    right: 8,
    fontSize: 13,
  },
  iconButton: {
    width: 36,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    alignSelf: 'flex-start',
  },
  addLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  assessments: {
    marginLeft: Spacing.two,
    paddingLeft: Spacing.three,
    borderLeftWidth: 1,
    gap: Spacing.two,
  },
  assessmentFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bands: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.three,
  },
  band: {
    flexBasis: '46%',
    flexGrow: 1,
    gap: 4,
  },
  bandRange: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
});
