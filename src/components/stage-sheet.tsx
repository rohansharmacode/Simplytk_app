import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { Group, Kicker } from '@/components/ui';
import { Press, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { STAGE_LABELS, STAGES, type ApplicationStage } from '@/lib/applications/stages';
import { hapticSelect } from '@/lib/haptics';

/** Longest an iOS sheet takes to slide away; waiting work runs after it. */
const DISMISS_LIMIT_MS = 600;

/**
 * Holds work (an Alert, a push) until the sheet has finished closing. On iOS a sheet still
 * sliding away swallows an Alert or a push started under it, so call `closing()` when the
 * sheet closes and wrap that work in `after()`: it runs once the slide is surely over. On
 * Android the work runs at once.
 */
export function useSheetHandoff() {
  const waiting = useRef<(() => void)[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flush = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const jobs = waiting.current;
    waiting.current = [];
    jobs.forEach((job) => job());
  }, []);

  const closing = useCallback(() => {
    if (Platform.OS !== 'ios') return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, DISMISS_LIMIT_MS);
  }, [flush]);

  const after = useCallback((job: () => void) => {
    if (timer.current) waiting.current.push(job);
    else job();
  }, []);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  return { closing, after };
}

export type StageSheetAction = { label: string; destructive?: boolean; onPress: () => void };

/** What the sheet shows and what its choices do, handed to the `/stage-sheet` route. */
export type StageSheetRequest = {
  title: string;
  subtitle?: string;
  /** The stage it's at, or null for an opening that isn't tracked yet. */
  current: ApplicationStage | null;
  onPick: (stage: ApplicationStage) => void;
  /** The row's other actions, under the stages. */
  actions?: StageSheetAction[];
};

/** Any short list to pick one from (a division, a round's type), in the same sheet. */
export type ChoiceSheetRequest = {
  title: string;
  subtitle?: string;
  /** The label over the choices. */
  kicker: string;
  choices: readonly { key: string; label: string }[];
  current: string | null;
  onPick: (key: string) => void;
  actions?: StageSheetAction[];
};

// The open sheet's request. Functions can't travel in a route's params, so the screen that
// opens the sheet leaves them here and the sheet reads them as it mounts.
let pending: ChoiceSheetRequest | null = null;

/**
 * Opens the stage picker as a system sheet (`presentation: 'formSheet'` in the root layout),
 * sized to its seven stages with a grabber, as Apple's pickers are. A choice closes the sheet
 * and then runs; wrap an Alert or a push that follows it in `useSheetHandoff`'s `after()`.
 */
export function openStageSheet(router: { push: (href: '/stage-sheet') => void }, request: StageSheetRequest) {
  openChoiceSheet(router, {
    ...request,
    kicker: 'Stage',
    choices: STAGES.map((stage) => ({ key: stage, label: STAGE_LABELS[stage] })),
    onPick: (key) => request.onPick(key as ApplicationStage),
  });
}

/** The same sheet for any other single choice, with a tick on the current one. */
export function openChoiceSheet(router: { push: (href: '/stage-sheet') => void }, request: ChoiceSheetRequest) {
  pending = request;
  router.push('/stage-sheet');
}

/**
 * Pick an application's stage, like the stage dropdown on simplytk.com, with the row's
 * other actions under it; or any other short choice opened with openChoiceSheet. Built from a Group of rows, a tick on the current stage.
 */
export function StageSheetScreen() {
  const palette = usePalette();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [request] = useState(() => pending);

  // Opened with nothing to show (a reload or a stray link): leave.
  useEffect(() => {
    if (!request && router.canGoBack()) router.back();
  }, [request, router]);
  // A swipe down closes the sheet without a choice: drop its request then too, so no later
  // visit finds the old callbacks.
  useEffect(
    () => () => {
      if (pending === request) pending = null;
    },
    [request],
  );
  if (!request) return null;

  const choose = (job: () => void) => {
    pending = null;
    if (router.canGoBack()) router.back();
    job();
  };

  return (
    <View style={[styles.sheet, { backgroundColor: palette.background, paddingBottom: insets.bottom + Spacing.four }]}>
      <View style={styles.head}>
        <View style={styles.headText}>
          <Text accessibilityRole="header" type="title3" style={{ color: palette.text }} numberOfLines={1}>
            {request.title}
          </Text>
          {request.subtitle ? (
            <Text type="footnote" style={{ color: palette.textSecondary }} numberOfLines={2}>
              {request.subtitle}
            </Text>
          ) : null}
        </View>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Done"
          hitSlop={10}
          scaleTo={1}
          opacityTo={Press.dim}
          onPress={() => choose(() => {})}>
          <Text type="headline" style={{ color: palette.tint }}>
            Done
          </Text>
        </PressableScale>
      </View>
      <ScrollView bounces={false} style={styles.scroll} contentContainerStyle={styles.body}>
        <View style={styles.kicker}>
          <Kicker>{request.kicker}</Kicker>
        </View>
        <Group inset={Spacing.four}>
          {request.choices.map((choice) => (
            <SheetRow
              key={choice.key}
              label={choice.label}
              selected={choice.key === request.current}
              onPress={() => {
                hapticSelect();
                choose(() => request.onPick(choice.key));
              }}
            />
          ))}
        </Group>
        {request.actions?.length ? (
          <Group inset={Spacing.four}>
            {request.actions.map((action) => (
              <SheetRow
                key={action.label}
                label={action.label}
                color={action.destructive ? palette.danger : palette.tint}
                onPress={() => choose(action.onPress)}
              />
            ))}
          </Group>
        ) : null}
      </ScrollView>
    </View>
  );
}

/** A 44 pt list row: a label, and a tick when it is the current choice. Highlights as Settings does. */
function SheetRow({
  label,
  selected,
  color,
  onPress,
}: {
  label: string;
  selected?: boolean;
  color?: string;
  onPress: () => void;
}) {
  const palette = usePalette();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={selected == null ? undefined : { selected }}
      onPress={onPress}
      scaleTo={1}
      highlight={palette.muted}
      style={styles.option}>
      <Text type="body" style={{ color: color ?? palette.text }}>
        {label}
      </Text>
      {selected ? (
        <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} tintColor={palette.tint} size={17} weight="semibold" />
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  sheet: {
    paddingTop: Spacing.five,
    // At the largest text sizes the rows outgrow the screen: cap the sheet so the body scrolls.
    maxHeight: '100%',
  },
  head: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.four,
  },
  headText: {
    flex: 1,
    gap: 2,
  },
  scroll: {
    flexShrink: 1,
  },
  body: {
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
  },
  kicker: {
    marginLeft: Spacing.four,
    marginBottom: -Spacing.one,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    minHeight: 44,
  },
});
