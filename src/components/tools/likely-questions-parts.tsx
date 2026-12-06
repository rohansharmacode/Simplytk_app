import { SymbolView } from 'expo-symbols';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Group, IconTile, Kicker, type Icon } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { savedDetail } from '@/lib/likely-questions';
import type { SavedLikelyQuestions } from '@/lib/likely-questions-api';

/** One line of "How it works": a small blue symbol and a sentence. */
function Step({ icon, text }: { icon: Icon; text: string }) {
  const palette = usePalette();
  return (
    <View style={styles.step}>
      <SymbolView name={{ ...icon, web: icon.android }} tintColor={palette.tint} size={17} style={styles.stepIcon} />
      <Text style={[styles.stepText, { color: palette.text }]}>{text}</Text>
    </View>
  );
}

/** What a run does, in three lines, as on the site. */
export function HowItWorks({ research }: { research: boolean }) {
  return (
    <View style={styles.steps}>
      <Kicker>How it works</Kicker>
      <Step
        icon={{ ios: 'magnifyingglass', android: 'search' }}
        text={
          research
            ? 'It searches the web for this interview: the questions past candidates report, the format, what they look for and the recent news.'
            : 'Web search is off just now, so the list comes from the role and your documents.'
        }
      />
      <Step
        icon={{ ios: 'bubble.left.and.bubble.right', android: 'forum' }}
        text="It writes the questions you are most likely to face from that and your documents, each with why it is likely and how to answer it."
      />
      <Step
        icon={{ ios: 'globe', android: 'public' }}
        text="Everything taken from the web links to the page it came from."
      />
    </View>
  );
}

/** The run's steps while it works: done ones ticked, the current one spinning. */
export function RunProgress({ steps, current }: { steps: string[]; current: number }) {
  const palette = usePalette();
  return (
    <View style={styles.steps} accessibilityLiveRegion="polite">
      <Kicker>Finding your likely questions</Kicker>
      {steps.map((label, i) => {
        const state = i < current ? 'done' : i === current ? 'now' : 'next';
        return (
          <View
            key={label}
            accessible
            accessibilityLabel={`${state === 'done' ? 'Done' : state === 'now' ? 'Working on it' : 'Next'}: ${label}`}
            style={styles.step}>
            <View style={styles.stepIcon}>
              {state === 'done' ? (
                <SymbolView
                  name={{ ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }}
                  tintColor={palette.success}
                  size={17}
                />
              ) : state === 'now' ? (
                <ActivityIndicator size="small" color={palette.tint} />
              ) : (
                <SymbolView name={{ ios: 'circle', android: 'circle', web: 'circle' }} tintColor={palette.faint} size={17} />
              )}
            </View>
            <Text style={[styles.stepText, { color: state === 'next' ? palette.textSecondary : palette.text }]}>{label}</Text>
          </View>
        );
      })}
    </View>
  );
}

/** A saved list: tap to open it, or delete it. */
function SavedRow({
  saved,
  onOpen,
  onDelete,
  deleting,
  locked,
}: {
  saved: SavedLikelyQuestions;
  onOpen: () => void;
  onDelete: () => void;
  /** This list is being deleted. */
  deleting: boolean;
  /** A list is being deleted, so no other can be yet. */
  locked: boolean;
}) {
  const palette = usePalette();
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${saved.title}, ${savedDetail(saved)}`}
        accessibilityHint="Opens the list"
        onPress={onOpen}
        style={({ pressed }) => [styles.rowMain, pressed && { backgroundColor: palette.muted }]}>
        <IconTile icon={{ ios: 'list.bullet.rectangle', android: 'list_alt' }} />
        <View style={styles.rowText}>
          <Text numberOfLines={2} style={[styles.rowTitle, { color: palette.text }]}>
            {saved.title}
          </Text>
          <Text style={[styles.rowSubtitle, { color: palette.textSecondary }]}>{savedDetail(saved)}</Text>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Delete ${saved.title}`}
        accessibilityState={{ disabled: locked, busy: deleting }}
        disabled={locked}
        hitSlop={6}
        onPress={onDelete}
        style={({ pressed }) => [styles.delete, pressed && { opacity: 0.5 }]}>
        {deleting ? (
          <ActivityIndicator size="small" color={palette.textSecondary} />
        ) : (
          <SymbolView name={{ ios: 'trash', android: 'delete', web: 'delete' }} tintColor={palette.textSecondary} size={19} />
        )}
      </Pressable>
    </View>
  );
}

/** The lists kept on the account, newest first. */
export function SavedLists({
  saved,
  onOpen,
  onDelete,
  deleting,
}: {
  saved: SavedLikelyQuestions[];
  onOpen: (saved: SavedLikelyQuestions) => void;
  onDelete: (saved: SavedLikelyQuestions) => void;
  /** The id of the list being deleted. */
  deleting: string | null;
}) {
  return (
    <Group>
      {saved.map((item) => (
        <SavedRow
          key={item.id}
          saved={item}
          onOpen={() => onOpen(item)}
          onDelete={() => onDelete(item)}
          deleting={deleting === item.id}
          locked={deleting !== null}
        />
      ))}
    </Group>
  );
}

const styles = StyleSheet.create({
  steps: {
    gap: Spacing.three,
  },
  step: {
    flexDirection: 'row',
    gap: Spacing.three,
    alignItems: 'flex-start',
  },
  stepIcon: {
    width: 20,
    alignItems: 'center',
    marginTop: 2,
  },
  stepText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 21,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  rowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingLeft: Spacing.four,
    paddingRight: Spacing.two,
    paddingVertical: Spacing.three,
    minHeight: 60,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  rowTitle: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  rowSubtitle: {
    fontSize: 13,
  },
  delete: {
    width: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
