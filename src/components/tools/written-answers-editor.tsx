import { SymbolView } from 'expo-symbols';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Note } from '@/components/ai-tool';
import { Field } from '@/components/field';
import { Text } from '@/components/text';
import type { Icon } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { useRun } from '@/hooks/use-run';
import { copyText } from '@/lib/open';
import {
  findAnswerCliches,
  limitStatus,
  otherEmployersNamed,
  WRITTEN_ANSWER_MAX_CHARS,
  type AnswerLimit,
} from '@/lib/written-answers';
import { bankWrittenAnswer, type BankAnswer } from '@/lib/written-answers-api';

/** A quiet tinted action in a line of text: "Pick a question", "Copy", "Delete". */
export function TextAction({
  label,
  onPress,
  icon,
  disabled,
  destructive,
}: {
  label: string;
  onPress: () => void;
  icon?: Icon;
  disabled?: boolean;
  destructive?: boolean;
}) {
  const palette = usePalette();
  const color = destructive ? palette.danger : palette.tint;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      hitSlop={10}
      onPress={onPress}
      style={({ pressed }) => [styles.action, (pressed || disabled) && { opacity: 0.5 }]}>
      {icon ? <SymbolView name={{ ...icon, web: icon.android }} tintColor={color} size={15} /> : null}
      <Text style={[styles.actionLabel, { color }]}>{label}</Text>
    </Pressable>
  );
}

/** The count against the form's limit, in the limit's own unit, coloured when it's a problem. */
export function LimitCount({ text, limit }: { text: string; limit: AnswerLimit }) {
  const palette = usePalette();
  const status = limitStatus(text, limit);
  const color = status.tone === 'over' ? palette.danger : status.tone === 'warn' ? palette.warning : palette.textSecondary;
  return <Text style={[styles.count, { color }, status.tone === 'over' && styles.strong]}>{status.note}</Text>;
}

/** The answer box, with its count against the form's limit under it. */
export function AnswerBox({
  label,
  value,
  onChange,
  limit,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (text: string) => void;
  limit: AnswerLimit;
  placeholder?: string;
}) {
  return (
    <View style={styles.box}>
      <Field
        label={label}
        multiline
        minHeight={220}
        placeholder={placeholder}
        value={value}
        onChangeText={(text) => onChange(text.slice(0, WRITTEN_ANSWER_MAX_CHARS))}
      />
      <LimitCount text={value} limit={limit} />
    </View>
  );
}

/** Instant warnings as they type, counted from the answer before any model has seen it. */
export function LiveWarnings({ text, company }: { text: string; company: string }) {
  const palette = usePalette();
  const cliches = findAnswerCliches(text);
  const others = otherEmployersNamed(text, company);
  if (!cliches.length && !others.length) return null;
  return (
    <View style={[styles.warnings, { backgroundColor: palette.warningSoft }]}>
      {others.length ? (
        <Text style={[styles.body, { color: palette.text }]}>
          <Text style={styles.strong}>{`This answer names ${others.join(', ')}. `}</Text>
          <Text style={{ color: palette.textSecondary }}>
            Fine if that is your own experience there. If it is left over from another application, change it before anything
            else.
          </Text>
        </Text>
      ) : null}
      {cliches.length ? (
        <View style={styles.cliches}>
          <View style={styles.clicheHead}>
            <SymbolView
              name={{ ios: 'exclamationmark.triangle.fill', android: 'warning', web: 'warning' }}
              tintColor={palette.warning}
              size={15}
            />
            <Text accessibilityRole="header" style={[styles.body, styles.strong, { color: palette.text }]}>
              {`${cliches.length} stock ${cliches.length === 1 ? 'phrase' : 'phrases'} to cut`}
            </Text>
          </View>
          {cliches.map((cliche) => (
            <Text key={cliche.phrase} style={[styles.body, { color: palette.textSecondary }]}>
              <Text style={[styles.strong, { color: palette.text }]}>{`“${cliche.phrase}” `}</Text>
              {cliche.fix}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/**
 * Copy, and keep in the answer bank. The bank is the one Autofill types into employers'
 * forms, so an answer saved here is ready the day the form opens.
 */
export function AnswerActions({
  question,
  answer,
  bankId,
  onBanked,
}: {
  question: string;
  answer: string;
  /** The bank entry this answer came from, if it was opened from the bank. */
  bankId: string | null;
  onBanked: (saved: BankAnswer) => void;
}) {
  const banking = useRun();
  // What was last saved, so the note goes once the answer changes.
  const [savedText, setSavedText] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  if (!answer.trim()) return null;

  async function bank() {
    const result = await banking.run(() => bankWrittenAnswer({ id: bankId, question, answer }));
    if (result) {
      setSavedText(`${question}\n${answer}`);
      onBanked(result);
    }
  }

  async function copy() {
    await copyText(answer);
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  }

  return (
    <View style={styles.box}>
      <View style={styles.actions}>
        <TextAction
          label={banking.busy ? 'Saving…' : bankId ? 'Update in answer bank' : 'Save to answer bank'}
          icon={{ ios: 'tray.and.arrow.down', android: 'bookmark_add' }}
          disabled={banking.busy || question.trim().length < 5}
          onPress={() => void bank()}
        />
        <TextAction
          label={copied ? 'Copied' : 'Copy'}
          icon={copied ? { ios: 'checkmark', android: 'check' } : { ios: 'doc.on.doc', android: 'content_copy' }}
          onPress={() => void copy()}
        />
      </View>
      {question.trim().length < 5 ? <Note text="Add the question to save this to your answer bank." /> : null}
      <Note text={banking.error} tone="error" />
      {savedText === `${question}\n${answer}` && !banking.error ? <Note text="Saved to your answer bank. Autofill types it when a form asks this." /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 32,
  },
  actionLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: Spacing.five,
    rowGap: Spacing.two,
  },
  count: {
    fontSize: 13,
    lineHeight: 18,
  },
  box: {
    gap: 6,
  },
  warnings: {
    borderRadius: Radius.small,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  cliches: {
    gap: Spacing.two,
  },
  clicheHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
  },
  strong: {
    fontWeight: '600',
  },
});
