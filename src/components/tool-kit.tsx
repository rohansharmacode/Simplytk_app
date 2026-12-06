import { SymbolView } from 'expo-symbols';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text, TextInput } from '@/components/text';
import { Card, Chip, Group, Kicker, Row, type Icon } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { BEAT_HELPLINE } from '@/lib/fitness/safeguarding';
import { openOutside } from '@/lib/open';
import { SUPPORT_LINES } from '@/lib/self-improvement/diary';
import { openSitePath } from '@/lib/web-pages';

/**
 * The pieces the Health & Fitness calculators and the Self-improvement trackers share, the
 * native versions of the website's fitness-ui.tsx and self-improvement-page.tsx: numbered
 * input cards, labelled number fields, headline figures with their error band, quiet notes,
 * the safety notice and the support signposts every page that touches food, bodies or a
 * person's day carries.
 */

/** A numbered input card: small blue numeral, short title, then the fields. */
export function StepCard({
  step,
  title,
  action,
  children,
}: {
  step: number;
  title: string;
  action?: { label: string; onPress: () => void };
  children: ReactNode;
}) {
  const palette = usePalette();
  return (
    <Card>
      <View style={styles.stepHead}>
        <Text accessibilityRole="header" style={[styles.stepTitle, { color: palette.text }]}>
          <Text style={[styles.stepNumber, Tabular, { color: palette.tint }]}>{`${step}  `}</Text>
          {title}
        </Text>
        {action ? (
          <Pressable accessibilityRole="button" hitSlop={10} onPress={action.onPress}>
            <Text style={[styles.link, { color: palette.tint }]}>{action.label}</Text>
          </Pressable>
        ) : null}
      </View>
      {children}
    </Card>
  );
}

/** A labelled text box. Number fields bring up the decimal keypad. */
export function Field({
  label,
  value,
  onChangeText,
  hint,
  placeholder,
  keyboardType = 'decimal-pad',
  multiline,
  maxLength,
  autoCapitalize = 'none',
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  hint?: string;
  placeholder?: string;
  keyboardType?: 'decimal-pad' | 'number-pad' | 'numbers-and-punctuation' | 'default';
  multiline?: boolean;
  maxLength?: number;
  autoCapitalize?: 'none' | 'sentences';
}) {
  const palette = usePalette();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: palette.text }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={hint}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={palette.faint}
        keyboardType={keyboardType}
        multiline={multiline}
        maxLength={maxLength}
        autoCapitalize={autoCapitalize}
        autoCorrect={autoCapitalize === 'sentences'}
        returnKeyType={multiline ? 'default' : 'done'}
        style={[
          styles.input,
          multiline && styles.inputTall,
          { backgroundColor: palette.raised, color: palette.text },
        ]}
      />
      {hint ? <Text style={[styles.hint, { color: palette.textSecondary }]}>{hint}</Text> : null}
    </View>
  );
}

/** Fields side by side, two to a row. */
export function FieldRow({ children }: { children: ReactNode }) {
  return <View style={styles.fieldRow}>{children}</View>;
}

/** A labelled set of options, one chosen: the website's select boxes. */
export function Choice<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const palette = usePalette();
  return (
    <View style={styles.field} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Text style={[styles.label, { color: palette.text }]}>{label}</Text>
      <View style={styles.chips}>
        {options.map((option) => (
          <Chip
            key={String(option.value)}
            label={option.label}
            selected={option.value === value}
            onPress={() => onChange(option.value)}
          />
        ))}
      </View>
    </View>
  );
}

/** A number nudged up and down by a fixed step, for the website's sliders. */
export function Stepper({
  label,
  value,
  display,
  onChange,
  min,
  max,
  step,
}: {
  label: string;
  value: number;
  display: string;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step: number;
}) {
  const palette = usePalette();
  const clamp = (next: number) => Math.min(max, Math.max(min, Math.round(next / step) * step));
  const button = (glyph: string, next: number, disabled: boolean, name: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name} ${label.toLowerCase()}`}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => onChange(clamp(next))}
      style={({ pressed }) => [
        styles.stepButton,
        { backgroundColor: palette.raised },
        disabled && { opacity: 0.4 },
        pressed && { transform: [{ scale: 0.97 }] },
      ]}>
      <Text style={[styles.stepGlyph, { color: palette.tint }]}>{glyph}</Text>
    </Pressable>
  );
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: palette.text }]}>{label}</Text>
      <View
        style={styles.stepper}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ text: display }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(event) =>
          onChange(clamp(event.nativeEvent.actionName === 'increment' ? value + step : value - step))
        }>
        {button('−', value - step, value <= min + 1e-9, 'Lower')}
        <Text style={[styles.stepValue, Tabular, { color: palette.text }]}>{display}</Text>
        {button('+', value + step, value >= max - 1e-9, 'Raise')}
      </View>
    </View>
  );
}

/** "Thursday 21 August" for a YYYY-MM-DD day, read as a calendar day. */
export function longDate(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });
}

function shiftKey(day: string, offset: number) {
  return new Date(Date.parse(`${day}T00:00:00Z`) + offset * 86_400_000).toISOString().slice(0, 10);
}

/** A calendar day moved a day at a time between `min` and `max`, for backfilling a log. */
export function DayPicker({
  label,
  day,
  onChange,
  min,
  max,
  today,
}: {
  label: string;
  day: string;
  onChange: (day: string) => void;
  min: string;
  max: string;
  today: string;
}) {
  const palette = usePalette();
  const words = day === today ? 'Today' : day === shiftKey(today, -1) ? 'Yesterday' : longDate(day);
  const button = (glyph: string, offset: number, name: string) => {
    const next = shiftKey(day, offset);
    const disabled = next < min || next > max;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={name}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => onChange(next)}
        style={({ pressed }) => [
          styles.stepButton,
          { backgroundColor: palette.raised },
          disabled && { opacity: 0.4 },
          pressed && { transform: [{ scale: 0.97 }] },
        ]}>
        <Text style={[styles.stepGlyph, { color: palette.tint }]}>{glyph}</Text>
      </Pressable>
    );
  };
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: palette.text }]}>{label}</Text>
      <View style={styles.stepper}>
        {button('‹', -1, 'Day before')}
        <Text accessibilityLiveRegion="polite" style={[styles.dayValue, { color: palette.text }]} numberOfLines={1}>
          {words}
        </Text>
        {button('›', 1, 'Day after')}
      </View>
    </View>
  );
}

/** One big number with a small label, a unit and the range it carries. */
export function BigStat({
  label,
  value,
  unit,
  detail,
  emphasis,
}: {
  label: string;
  value: string;
  unit?: string;
  detail?: string;
  emphasis?: boolean;
}) {
  const palette = usePalette();
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value}${unit ? ` ${unit}` : ''}${detail ? `, ${detail}` : ''}`}
      style={[styles.bigStat, { backgroundColor: emphasis ? palette.tintSoft : palette.raised }]}>
      <Text style={[styles.bigLabel, { color: palette.textSecondary }]}>{label}</Text>
      <Text style={[styles.bigValue, Tabular, { color: palette.text }]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
        {unit ? <Text style={[styles.bigUnit, { color: palette.textSecondary }]}>{` ${unit}`}</Text> : null}
      </Text>
      {detail ? <Text style={[styles.bigDetail, Tabular, { color: palette.textSecondary }]}>{detail}</Text> : null}
    </View>
  );
}

/** Big stats in a row that wraps on a narrow phone. */
export function StatGrid({ children }: { children: ReactNode }) {
  return <View style={styles.statGrid}>{children}</View>;
}

/** Label and value pairs under a result. */
export function Facts({ rows }: { rows: { label: string; value: string }[] }) {
  const palette = usePalette();
  return (
    <View style={styles.facts}>
      {rows.map((row) => (
        <View key={row.label} style={styles.fact}>
          <Text style={[styles.hint, { color: palette.textSecondary }]}>{row.label}</Text>
          <Text style={[styles.factValue, Tabular, { color: palette.text }]}>{row.value}</Text>
        </View>
      ))}
    </View>
  );
}

/** A limitation of the maths, said once and quietly beside the number. */
export function MathNote({ children }: { children: ReactNode }) {
  const palette = usePalette();
  return (
    <View style={styles.note}>
      <SymbolView name={{ ios: 'info.circle', android: 'info', web: 'info' }} tintColor={palette.textSecondary} size={15} />
      <Text style={[styles.noteText, { color: palette.textSecondary }]}>{children}</Text>
    </View>
  );
}

/** A safety notice, in amber so it is read rather than skimmed. */
export function Notice({ title, children }: { title?: string; children: ReactNode }) {
  const palette = usePalette();
  return (
    <View accessibilityRole="alert" style={[styles.notice, { backgroundColor: palette.warningSoft }]}>
      {title ? <Text style={[styles.noticeTitle, { color: palette.text }]}>{title}</Text> : null}
      <Text style={[styles.noteText, { color: palette.text }]}>{children}</Text>
    </View>
  );
}

/** Muted text for an empty state or a prompt to fill in the inputs. */
export function Prompt({ children }: { children: ReactNode }) {
  const palette = usePalette();
  return (
    <View style={[styles.notice, { backgroundColor: palette.raised }]}>
      <Text style={[styles.noteText, { color: palette.textSecondary }]}>{children}</Text>
    </View>
  );
}

/** A horizontal meter for shares of a whole (daily living and training, macros). */
export function SplitBar({ parts }: { parts: { label: string; value: number; color: string }[] }) {
  const palette = usePalette();
  const total = parts.reduce((sum, part) => sum + Math.max(0, part.value), 0);
  if (total <= 0) return null;
  return (
    <View style={styles.legendBlock}>
      <View style={[styles.split, { backgroundColor: palette.raised }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {parts.map((part) => (
          <View key={part.label} style={{ flex: Math.max(0, part.value), backgroundColor: part.color }} />
        ))}
      </View>
    </View>
  );
}

/** The key under a SplitBar. */
export function Legend({ items }: { items: { label: string; value: string; color: string }[] }) {
  const palette = usePalette();
  return (
    <View style={styles.legend}>
      {items.map((item) => (
        <View key={item.label} style={styles.legendItem}>
          <View style={[styles.swatch, { backgroundColor: item.color }]} />
          <Text style={[styles.hint, { color: palette.textSecondary }]}>
            {item.label} <Text style={[styles.legendValue, Tabular, { color: palette.text }]}>{item.value}</Text>
          </Text>
        </View>
      ))}
    </View>
  );
}

/** One labelled bar, for the curves and progression charts the website draws as bars. */
export function BarRow({
  label,
  value,
  share,
  strong,
  accessibilityLabel,
}: {
  label: string;
  value: string;
  /** 0 to 1. */
  share: number;
  strong?: boolean;
  accessibilityLabel?: string;
}) {
  const palette = usePalette();
  return (
    <View style={styles.barRow} accessible accessibilityLabel={accessibilityLabel ?? `${label}: ${value}`}>
      <Text style={[styles.barLabel, Tabular, { color: palette.textSecondary }]} numberOfLines={1}>
        {label}
      </Text>
      <View style={[styles.barTrack, { backgroundColor: palette.raised }]}>
        <View
          style={[
            styles.barFill,
            { width: `${Math.max(2, Math.min(100, share * 100))}%`, backgroundColor: palette.tint, opacity: strong ? 1 : 0.45 },
          ]}
        />
      </View>
      <Text style={[styles.barValue, Tabular, { color: palette.text }]} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

/** A plain table: a header row and right-aligned numbers. */
export function Table({
  title,
  columns,
  rows,
  highlight,
}: {
  title?: string;
  columns: string[];
  rows: string[][];
  /** Index of a row to tint, e.g. your own. */
  highlight?: number;
}) {
  const palette = usePalette();
  return (
    <Card>
      {title ? <Text accessibilityRole="header" style={[styles.cardTitle, { color: palette.text }]}>{title}</Text> : null}
      <View>
        <View style={[styles.tr, { borderBottomColor: palette.hair }]}>
          {columns.map((column, index) => (
            <Text key={column} style={[styles.th, index > 0 && styles.right, { color: palette.textSecondary }]} numberOfLines={1}>
              {column}
            </Text>
          ))}
        </View>
        {rows.map((row, rowIndex) => (
          <View
            key={rowIndex}
            accessible
            accessibilityLabel={row.map((cell, index) => `${columns[index]} ${cell}`).join(', ')}
            style={[
              styles.tr,
              { borderBottomColor: palette.hair },
              rowIndex === rows.length - 1 && { borderBottomWidth: 0 },
              rowIndex === highlight && { backgroundColor: palette.tintSoft },
            ]}>
            {row.map((cell, index) => (
              <Text key={index} style={[styles.td, Tabular, index > 0 && styles.right, { color: palette.text }]}>
                {cell}
              </Text>
            ))}
          </View>
        ))}
      </View>
    </Card>
  );
}

export type RelatedTool = { to: string; title: string; body: string };

/** The tools that feed each other, opened natively where the app has them. */
export function RelatedTools({ tools, title = 'Next' }: { tools: RelatedTool[]; title?: string }) {
  const palette = usePalette();
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: palette.textSecondary }]}>{title.toUpperCase()}</Text>
      <Group>
        {tools.map((tool) => (
          <Row key={tool.to} title={tool.title} subtitle={tool.body} chevron onPress={() => openSitePath(tool.to, tool.title)} />
        ))}
      </Group>
    </View>
  );
}

/** A small uppercase heading over a Group, as in the More tab. */
export function GroupTitle({ children }: { children: string }) {
  const palette = usePalette();
  return <Text style={[styles.sectionTitle, { color: palette.textSecondary }]}>{children.toUpperCase()}</Text>;
}

/**
 * Beat's line, on every page that touches bodyweight, calories or body composition, always
 * visible rather than folded away.
 */
export function FoodSupport() {
  const palette = usePalette();
  return (
    <Card>
      <Kicker>Support</Kicker>
      <Text accessibilityRole="header" style={[styles.cardTitle, { color: palette.text }]}>
        If food or your body is taking up too much space
      </Text>
      <Text style={[styles.body, { color: palette.textSecondary }]}>
        If counting is making you anxious, or you think about food most of the day, talk to someone.{' '}
        {BEAT_HELPLINE.name} is {BEAT_HELPLINE.description}, free and confidential on{' '}
        <Text style={{ color: palette.text, fontWeight: '600' }}>{BEAT_HELPLINE.phone}</Text>.
      </Text>
      <Group>
        <Row
          icon={{ ios: 'phone', android: 'call' }}
          title={`Call ${BEAT_HELPLINE.name}`}
          subtitle={BEAT_HELPLINE.phone}
          onPress={() => void openOutside(`tel:${BEAT_HELPLINE.phone.replace(/\s+/g, '')}`, 'system')}
        />
        <Row
          icon={{ ios: 'lifepreserver', android: 'support' }}
          title="Get support"
          subtitle="beateatingdisorders.org.uk"
          onPress={() => void openOutside(BEAT_HELPLINE.url, 'browser')}
        />
      </Group>
    </Card>
  );
}

/** Samaritans and Shout, permanent on any page that invites somebody to write about their day. */
export function TalkSupport() {
  const palette = usePalette();
  return (
    <Card>
      <Kicker>Support</Kicker>
      <Text accessibilityRole="header" style={[styles.cardTitle, { color: palette.text }]}>
        If you need to talk to someone
      </Text>
      <Text style={[styles.body, { color: palette.textSecondary }]}>These lines are free, confidential and open now.</Text>
      <Group>
        {SUPPORT_LINES.map((line, index) => (
          <Row
            key={line.name}
            icon={index === 0 ? { ios: 'phone', android: 'call' } : { ios: 'message', android: 'sms' }}
            title={`${line.name}: ${line.contact}`}
            subtitle={line.detail.charAt(0).toUpperCase() + line.detail.slice(1)}
            onPress={() =>
              void (index === 0
                ? openOutside(`tel:${line.contact.replace(/\s+/g, '')}`, 'system')
                : openOutside('sms:85258&body=SHOUT', 'system'))
            }
          />
        ))}
      </Group>
      <Text style={[styles.hint, { color: palette.textSecondary }]}>If someone is in immediate danger, call 999.</Text>
    </Card>
  );
}

/** Where a log is kept, said plainly next to it. */
export function PrivacyLine({ children }: { children: ReactNode }) {
  const palette = usePalette();
  return (
    <View style={styles.note}>
      <SymbolView name={{ ios: 'lock', android: 'lock', web: 'lock' }} tintColor={palette.textSecondary} size={14} />
      <Text style={[styles.noteText, { color: palette.textSecondary }]}>{children}</Text>
    </View>
  );
}

/** A quiet text button, e.g. "Delete my whole log". */
export function TextButton({
  label,
  onPress,
  tone = 'tint',
  disabled,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  tone?: 'tint' | 'danger' | 'muted';
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  const palette = usePalette();
  const color = tone === 'danger' ? palette.danger : tone === 'muted' ? palette.textSecondary : palette.tint;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      hitSlop={10}
      onPress={onPress}
      style={({ pressed }) => [styles.textButton, (pressed || disabled) && { opacity: 0.5 }]}>
      <Text style={[styles.link, { color }]}>{label}</Text>
    </Pressable>
  );
}

/** A tool on a hub: icon tile, name and one line. */
export function ToolRow({
  icon,
  title,
  subtitle,
  onPress,
  web,
}: {
  icon: Icon;
  title: string;
  subtitle: string;
  onPress: () => void;
  /** Still a simplytk.com page in the app. */
  web?: boolean;
}) {
  return <Row icon={icon} title={title} subtitle={subtitle} chevron pill={web ? { label: 'Web', tone: 'blue' } : undefined} onPress={onPress} />;
}

export const kitStyles = StyleSheet.create({
  body: { fontSize: 15, lineHeight: 21 },
  small: { fontSize: 13, lineHeight: 18 },
  heading: { fontSize: 17, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});

const styles = StyleSheet.create({
  stepHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.three },
  stepTitle: { fontSize: 17, fontWeight: '600', flexShrink: 1 },
  stepNumber: { fontSize: 15, fontWeight: '700' },
  link: { fontSize: 15, fontWeight: '600' },
  field: { gap: 6, flex: 1, minWidth: 140 },
  fieldRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  label: { fontSize: 14, fontWeight: '600' },
  input: {
    borderRadius: Radius.small,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    minHeight: 44,
    fontSize: 16,
  },
  inputTall: { minHeight: 180, textAlignVertical: 'top' },
  hint: { fontSize: 13, lineHeight: 18 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  stepButton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  stepGlyph: { fontSize: 22, fontWeight: '600', lineHeight: 26 },
  dayValue: { fontSize: 16, fontWeight: '600', flex: 1, textAlign: 'center' },
  stepValue: { fontSize: 20, fontWeight: '700', minWidth: 96, textAlign: 'center' },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  bigStat: { flexGrow: 1, flexBasis: 140, borderRadius: Radius.small + 4, padding: Spacing.three, gap: 4 },
  bigLabel: { fontSize: 13, fontWeight: '500' },
  bigValue: { fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: -0.8 },
  bigUnit: { fontSize: 15, fontWeight: '500', letterSpacing: 0 },
  bigDetail: { fontSize: 12 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', rowGap: Spacing.three, columnGap: Spacing.four },
  fact: { minWidth: 130, flexGrow: 1, gap: 2 },
  factValue: { fontSize: 15, fontWeight: '600' },
  note: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
  noteText: { fontSize: 14, lineHeight: 20, flex: 1 },
  notice: { borderRadius: Radius.small, padding: Spacing.three, gap: 4 },
  noticeTitle: { fontSize: 15, fontWeight: '600' },
  legendBlock: { gap: Spacing.two },
  split: { height: 10, borderRadius: 4, overflow: 'hidden', flexDirection: 'row' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendValue: { fontWeight: '600' },
  swatch: { width: 10, height: 10, borderRadius: 3 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: 24 },
  barLabel: { width: 64, fontSize: 13 },
  barTrack: { flex: 1, height: 12, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4 },
  barValue: { width: 72, fontSize: 13, fontWeight: '600', textAlign: 'right' },
  cardTitle: { fontSize: 17, fontWeight: '600' },
  tr: { flexDirection: 'row', borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: Spacing.two, gap: Spacing.two },
  th: { flex: 1, fontSize: 12, fontWeight: '600' },
  td: { flex: 1, fontSize: 14 },
  right: { textAlign: 'right' },
  section: { gap: Spacing.two },
  sectionTitle: { fontSize: 12, fontWeight: '600', letterSpacing: 0.6, marginLeft: Spacing.four },
  body: { fontSize: 15, lineHeight: 21 },
  textButton: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
});
