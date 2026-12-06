import { router } from 'expo-router';
import { type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Card, Group, Kicker, Row } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { answeredInModule, type PracticeModule } from '@/lib/interviews/university';
import { openOutside } from '@/lib/open';
import { openSitePath } from '@/lib/web-pages';

/** Body copy on an interview page. */
export function Para({ children, secondary }: { children: ReactNode; secondary?: boolean }) {
  const palette = usePalette();
  return <Text style={[styles.para, { color: secondary ? palette.textSecondary : palette.text }]}>{children}</Text>;
}

/** A bold heading for a part of a page, under the large title. */
export function Heading({ children }: { children: string }) {
  const palette = usePalette();
  return (
    <Text accessibilityRole="header" style={[styles.heading, { color: palette.text }]}>
      {children}
    </Text>
  );
}

/** A bulleted list; `marks` swaps the dot for a tick or a cross, or numbers the items. */
export function Bullets({ items, mark = 'dot' }: { items: readonly string[]; mark?: 'dot' | 'tick' | 'cross' | 'number' }) {
  const palette = usePalette();
  const color = mark === 'cross' ? palette.danger : mark === 'tick' ? palette.success : palette.tint;
  return (
    <View style={styles.list}>
      {items.map((item, index) => (
        <View key={item} style={styles.bullet}>
          <Text style={[styles.mark, { color }]}>
            {mark === 'number' ? `${index + 1}` : mark === 'tick' ? '✓' : mark === 'cross' ? '✕' : '•'}
          </Text>
          <Text style={[styles.para, styles.flex, { color: palette.text }]}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

/** A tappable line of tint text that opens a simplytk.com path, natively where it can. */
export function SiteLink({ label, to }: { label: string; to: string }) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => openSitePath(to, label)}
      hitSlop={8}
      style={({ pressed }) => [styles.link, pressed && { opacity: 0.6 }]}>
      <Text style={[styles.linkText, { color: palette.tint }]}>{label}</Text>
    </Pressable>
  );
}

/** A link that leaves the app for an official page, in the in-app browser sheet. */
export function SourceLink({ label, url }: { label: string; url: string }) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityHint="Opens in the browser"
      onPress={() => void openOutside(url, 'browser')}
      hitSlop={8}
      style={({ pressed }) => [styles.link, pressed && { opacity: 0.6 }]}>
      <Text style={[styles.linkText, { color: palette.tint }]}>{`${label} ↗`}</Text>
    </Pressable>
  );
}

/** A label over its text, as the site's definition lists show a fact. */
export function Fact({ label, children }: { label: string; children: ReactNode }) {
  const palette = usePalette();
  return (
    <View style={styles.fact}>
      <Kicker>{label}</Kicker>
      {typeof children === 'string' ? <Text style={[styles.para, { color: palette.text }]}>{children}</Text> : children}
    </View>
  );
}

/** A question with its answer, shown open: the site's FaqList. */
export function Faqs({ items }: { items: readonly { q: string; a: string }[] }) {
  const palette = usePalette();
  return (
    <View style={styles.list}>
      {items.map((item) => (
        <Card key={item.q} style={styles.faq}>
          <Text style={[styles.faqQ, { color: palette.text }]}>{item.q}</Text>
          <Text style={[styles.para, { color: palette.textSecondary }]}>{item.a}</Text>
        </Card>
      ))}
    </View>
  );
}

/** A case exhibit as the interviewer hands it over: a titled table with an optional footnote. */
export function ExhibitTable({
  title,
  columns,
  rows,
  note,
}: {
  title: string;
  columns: string[];
  rows: (string | number)[][];
  note?: string;
}) {
  const palette = usePalette();
  const cell = (value: string | number) =>
    typeof value === 'number' ? new Intl.NumberFormat('en-GB').format(value) : value;
  return (
    <View style={[styles.exhibit, { backgroundColor: palette.raised }]} accessibilityLabel={`Exhibit: ${title}`}>
      <Text style={[styles.exhibitTitle, { color: palette.text }]}>{title}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.exhibitScroll}>
        <View>
          <View style={styles.exhibitRow}>
            {columns.map((column, i) => (
              <Text
                key={`${column}-${i}`}
                style={[styles.exhibitHead, i === 0 ? styles.firstCol : styles.numCol, { color: palette.textSecondary }]}>
                {column}
              </Text>
            ))}
          </View>
          {rows.map((row, r) => (
            <View key={r} style={[styles.exhibitRow, { borderTopColor: palette.border, borderTopWidth: StyleSheet.hairlineWidth }]}>
              {row.map((value, c) => (
                <Text
                  key={c}
                  style={[
                    styles.exhibitCell,
                    c === 0 ? [styles.firstCol, styles.cellLabel] : [styles.numCol, Tabular],
                    { color: palette.text },
                  ]}>
                  {cell(value)}
                </Text>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
      {note ? <Text style={[styles.exhibitNote, { color: palette.textSecondary }]}>{note}</Text> : null}
    </View>
  );
}

/** One answer option of a multiple choice question, coloured once it is revealed. */
export function OptionButton({
  letter,
  label,
  state,
  disabled,
  onPress,
}: {
  letter: string;
  label: string;
  state: 'idle' | 'correct' | 'wrong';
  disabled: boolean;
  onPress: () => void;
}) {
  const palette = usePalette();
  const bg = state === 'correct' ? palette.successSoft : state === 'wrong' ? palette.dangerSoft : palette.surface;
  const fg = state === 'correct' ? palette.success : state === 'wrong' ? palette.danger : palette.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${letter}. ${label}`}
      accessibilityState={{ disabled, selected: state !== 'idle' }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.option,
        { backgroundColor: bg, borderColor: state === 'idle' ? palette.hair : bg },
        pressed && { transform: [{ scale: 0.97 }] },
      ]}>
      <Text style={[styles.optionLetter, { color: state === 'idle' ? palette.tint : fg }]}>{letter}</Text>
      <Text style={[styles.para, styles.flex, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

/** A note that a part of a page stays on the website, and why. */
export function WebNote({ text, path, label }: { text: string; path: string; label: string }) {
  const palette = usePalette();
  return (
    <View style={[styles.webNote, { backgroundColor: palette.tintSoft }]}>
      <Text style={[styles.small, { color: palette.text }]}>{text}</Text>
      <SiteLink label={label} to={path} />
    </View>
  );
}

/**
 * A university track's practice modules. Each opens the interview course's module screen,
 * which asks the AI tutor through the app's course route.
 */
export function PracticeModules({ modules, bands }: { modules: PracticeModule[]; bands: Map<string, number> }) {
  return (
    <Group>
      {modules.map((module, i) => {
        const done = answeredInModule(module.id, bands);
        return (
          <Row
            key={module.id}
            icon={{ ios: 'list.number', android: 'format_list_numbered' }}
            tone="green"
            title={`${i + 1}. ${module.title}`}
            subtitle={done ? `${done} of ${module.questionCount} answered` : `${module.questionCount} questions`}
            chevron
            onPress={() => router.push({ pathname: '/course/[module]', params: { module: module.id } })}
          />
        );
      })}
    </Group>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  para: { fontSize: 15, lineHeight: 22 },
  small: { fontSize: 13, lineHeight: 19 },
  heading: { fontSize: 20, lineHeight: 25, fontWeight: '700', letterSpacing: -0.3, marginTop: Spacing.two },
  list: { gap: Spacing.two },
  bullet: { flexDirection: 'row', gap: Spacing.two },
  mark: { width: 18, fontSize: 15, lineHeight: 22, fontWeight: '700', textAlign: 'center' },
  link: { minHeight: 32, justifyContent: 'center', alignSelf: 'flex-start' },
  linkText: { fontSize: 15, fontWeight: '600' },
  fact: { gap: 4 },
  faq: { gap: Spacing.one },
  faqQ: { fontSize: 16, lineHeight: 21, fontWeight: '700' },
  exhibit: { borderRadius: Radius.small, paddingVertical: Spacing.three, gap: Spacing.two },
  exhibitTitle: { fontSize: 15, fontWeight: '700', paddingHorizontal: Spacing.three },
  exhibitScroll: { paddingHorizontal: Spacing.three },
  exhibitRow: { flexDirection: 'row' },
  exhibitHead: { fontSize: 12, fontWeight: '600', paddingVertical: 6 },
  exhibitCell: { fontSize: 14, paddingVertical: 7 },
  firstCol: { width: 150, paddingRight: Spacing.two },
  numCol: { minWidth: 72, textAlign: 'right', paddingLeft: Spacing.two },
  cellLabel: { fontWeight: '600' },
  exhibitNote: { fontSize: 12, lineHeight: 17, paddingHorizontal: Spacing.three },
  option: {
    flexDirection: 'row',
    gap: Spacing.two,
    borderRadius: Radius.small,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    minHeight: 44,
  },
  optionLetter: { fontSize: 15, lineHeight: 22, fontWeight: '700', width: 18 },
  webNote: { borderRadius: Radius.small, padding: Spacing.three, gap: Spacing.one },
});
