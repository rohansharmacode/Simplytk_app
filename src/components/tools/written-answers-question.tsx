import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Picker } from '@/components/ai-tool';
import { Field } from '@/components/field';
import { Text } from '@/components/text';
import { TextAction } from '@/components/tools/written-answers-editor';
import { WrittenAnswersSheet } from '@/components/tools/written-answers-sheet';
import { Card, Chip, Segmented } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import type { Option } from '@/lib/site-api';
import {
  COMPANY_MAX_CHARS,
  LIMIT_UNITS,
  limitLabel,
  limitNote,
  needsEmployerNamed,
  parseLimitAmount,
  pickedQuestionPatch,
  QUESTION_TYPE_HINTS,
  QUESTION_TYPE_LABELS,
  QUESTION_TYPES,
  reportedSectors,
  ROLE_MAX_CHARS,
  typeOf,
  WRITTEN_QUESTION_MAX_CHARS,
  type LimitUnit,
  type QuestionType,
  type WorkingState,
} from '@/lib/written-answers';
import type { PracticeQuestion, ReportedQuestion } from '@/lib/written-answers-api';

/** One numbered step of the form: a small number, a title, then its fields. */
export function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  const palette = usePalette();
  return (
    <Card style={styles.step}>
      <View style={styles.stepHead} accessible accessibilityRole="header" accessibilityLabel={`Step ${n}, ${title}`}>
        <Text style={[styles.stepNumber, Tabular, { color: palette.tint }]}>{n}</Text>
        <Text style={[styles.stepTitle, { color: palette.text }]}>{title}</Text>
      </View>
      {children}
    </Card>
  );
}

const TYPE_OPTIONS = QUESTION_TYPES.map((key) => ({ key, label: QUESTION_TYPE_LABELS[key] }));

/**
 * The question, its limit and who it is for. Shared by Score and Draft, so a question set up
 * to score is already set up to draft.
 */
export function QuestionFields({
  state,
  onChange,
  sectors,
  levels,
  questions,
}: {
  state: WorkingState;
  onChange: (next: Partial<WorkingState>) => void;
  sectors: Option[];
  levels: Option[];
  questions: { practice: PracticeQuestion[]; reported: ReportedQuestion[] };
}) {
  const palette = usePalette();
  const [picking, setPicking] = useState(false);
  const type = typeOf(state);
  return (
    <>
      <Field
        label="The question, as the form asks it"
        multiline
        minHeight={90}
        placeholder="Why do you want to work at this firm?"
        value={state.question}
        onChangeText={(question) => onChange({ question: question.slice(0, WRITTEN_QUESTION_MAX_CHARS) })}
      />
      <TextAction label="Pick a question" icon={{ ios: 'list.bullet.rectangle', android: 'list_alt' }} onPress={() => setPicking(true)} />

      <View style={styles.group}>
        <Picker<QuestionType> label="Kind of question" options={TYPE_OPTIONS} value={type} onChange={(questionType) => onChange({ questionType })} />
        <Text style={[styles.hint, { color: palette.textSecondary }]}>{QUESTION_TYPE_HINTS[type]}</Text>
      </View>

      <View style={styles.group}>
        <View style={styles.limitRow}>
          <View style={styles.limitAmount}>
            <Field
              label="The form’s limit"
              keyboardType="number-pad"
              value={state.limitAmount > 0 ? String(state.limitAmount) : ''}
              onChangeText={(typed) => onChange({ limitAmount: parseLimitAmount(typed) })}
            />
          </View>
          <View style={styles.limitUnit}>
            <Segmented<LimitUnit>
              bleed={false}
              options={LIMIT_UNITS.map((unit) => [unit, unit === 'words' ? 'Words' : 'Characters'] as const)}
              value={state.limitUnit}
              onChange={(limitUnit) => onChange({ limitUnit })}
            />
          </View>
        </View>
        <Text style={[styles.hint, { color: palette.textSecondary }]}>{limitNote(state)}</Text>
      </View>

      <Field
        label={needsEmployerNamed(type) ? 'Employer' : 'Employer (optional)'}
        placeholder="Morgan Stanley"
        value={state.company}
        onChangeText={(company) => onChange({ company: company.slice(0, COMPANY_MAX_CHARS) })}
      />
      <Field
        label="Role (optional)"
        placeholder="Investment Banking Spring Week 2027"
        value={state.role}
        onChangeText={(role) => onChange({ role: role.slice(0, ROLE_MAX_CHARS) })}
      />
      <Picker label="Field" options={sectors} value={state.sector} onChange={(sector) => onChange({ sector })} />
      <Picker label="Stage" options={levels} value={state.level} onChange={(level) => onChange({ level })} />

      <QuestionList
        visible={picking}
        questions={questions}
        sectors={sectors}
        onClose={() => setPicking(false)}
        onPick={(patch) => {
          onChange(patch);
          setPicking(false);
        }}
      />
    </>
  );
}

/**
 * Questions to start from: the standard wording of each kind, and what named employers were
 * reported to ask in a recent cycle. Picking one fills in the question, its kind and its
 * limit. The reported ones say where and when, because employers reword them every year.
 */
function QuestionList({
  visible,
  questions,
  sectors,
  onClose,
  onPick,
}: {
  visible: boolean;
  questions: { practice: PracticeQuestion[]; reported: ReportedQuestion[] };
  sectors: Option[];
  onClose: () => void;
  onPick: (patch: Partial<WorkingState>) => void;
}) {
  const palette = usePalette();
  const [tab, setTab] = useState('standard');
  const fields = reportedSectors(questions.reported);
  const sectorLabel = (key: string) => sectors.find((option) => option.key === key)?.label ?? key;
  const reported = questions.reported.filter((entry) => entry.sector === tab);

  return (
    <WrittenAnswersSheet visible={visible} title="Pick a question" subtitle="It fills in the question, its kind and its limit." onClose={onClose}>
      {fields.length ? (
        <View style={styles.tabs}>
          <Chip label="Standard questions" selected={tab === 'standard'} onPress={() => setTab('standard')} />
          {fields.map((field) => (
            <Chip key={field} label={sectorLabel(field)} selected={tab === field} onPress={() => setTab(field)} />
          ))}
        </View>
      ) : null}

      {tab === 'standard' ? (
        <View style={[styles.list, { backgroundColor: palette.surface, borderColor: palette.hair }]}>
          {questions.practice.map((entry, index) => (
            <QuestionRow
              key={entry.question}
              first={index === 0}
              question={entry.question}
              detail={`${QUESTION_TYPE_LABELS[entry.type]} · practise at ${limitLabel(entry.limit)}`}
              onPress={() => onPick(pickedQuestionPatch({ question: entry.question, type: entry.type, limit: entry.limit }))}
            />
          ))}
        </View>
      ) : (
        <>
          <Text style={[styles.hint, { color: palette.textSecondary }]}>
            Reported for the cycle shown, by the source named. Employers reword and re-limit these each year: copy the question
            from the live form before you finish an answer.
          </Text>
          <View style={[styles.list, { backgroundColor: palette.surface, borderColor: palette.hair }]}>
            {reported.map((entry, index) => (
              <QuestionRow
                key={`${entry.employer}-${entry.question}`}
                first={index === 0}
                question={entry.question}
                detail={[entry.employer, entry.programme, entry.limit ? limitLabel(entry.limit) : null, `${entry.cycle}, ${entry.source}`]
                  .filter(Boolean)
                  .join(' · ')}
                onPress={() =>
                  onPick(
                    pickedQuestionPatch({
                      question: entry.question,
                      type: entry.type,
                      limit: entry.limit,
                      employer: entry.employer,
                      sector: entry.sector,
                    }),
                  )
                }
              />
            ))}
          </View>
        </>
      )}
    </WrittenAnswersSheet>
  );
}

function QuestionRow({ question, detail, first, onPress }: { question: string; detail: string; first: boolean; onPress: () => void }) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${question}. ${detail}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        !first && { borderTopColor: palette.hair, borderTopWidth: StyleSheet.hairlineWidth },
        pressed && { backgroundColor: palette.muted },
      ]}>
      <Text style={[styles.rowTitle, { color: palette.text }]}>{question}</Text>
      <Text style={[styles.hint, { color: palette.textSecondary }]}>{detail}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  step: {
    gap: Spacing.three,
  },
  stepHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.three,
  },
  stepNumber: {
    fontSize: 15,
    fontWeight: '700',
  },
  stepTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '700',
  },
  group: {
    gap: 6,
  },
  hint: {
    fontSize: 13,
    lineHeight: 18,
  },
  limitRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.three,
  },
  limitAmount: {
    width: 110,
  },
  limitUnit: {
    flex: 1,
    // Centred on the 46 pt box beside it.
    marginBottom: 3,
  },
  tabs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  list: {
    borderRadius: Radius.card,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    gap: 2,
  },
  rowTitle: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
  },
});
