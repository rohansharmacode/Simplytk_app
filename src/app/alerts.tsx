import * as Notifications from 'expo-notifications';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, View } from 'react-native';

import { ToggleRow } from '@/components/community';
import { LOAD_ERROR_BODY } from '@/components/load-state';
import { Text } from '@/components/text';
import { Button, Card, Chip, Empty, Kicker, Loading, Screen, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { formFrom, hiddenCount, isDirty, rowFrom, shownOptions, toggleOption, type AlertForm, type AlertSubscription } from '@/lib/dashboard/alerts';
import { PROGRAMME_TYPE_LABELS, SECTOR_LABELS } from '@/lib/dashboard/labels';
import { fetchAlertSubscription, saveAlertSubscription } from '@/lib/dashboard/queries';
import { hapticFinished } from '@/lib/haptics';
import { KIND_LABELS } from '@/lib/openings/opportunities';
import { syncPushToken } from '@/lib/push';
import { useSession } from '@/lib/session';
import { hideSplash } from '@/lib/splash';
import { REGION_LABELS, REGIONS } from '@/lib/tracker/openings';

const SECTORS = Object.keys(SECTOR_LABELS);
const PROGRAMMES = Object.keys(PROGRAMME_TYPE_LABELS);
const KINDS = Object.keys(KIND_LABELS);

type Loaded = { subscription: AlertSubscription | null };

/**
 * simplytk.com/dashboard/alerts: the email alerts for new openings (markets, sectors and
 * programme types), opportunity alerts, the Sunday digest, and push on this phone with the
 * streak reminder. The saved filters are the same row the website edits.
 */
export default function AlertsScreen() {
  const palette = usePalette();
  const session = useSession();
  const { data, error, refreshing, refresh, setData } = useLoad<Loaded>(async () => ({
    subscription: await fetchAlertSubscription(),
  }));
  const [form, setForm] = useState<AlertForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [push, setPush] = useState<'granted' | 'denied' | 'undetermined' | null>(null);

  // The form starts from the saved row once it arrives, and keeps unsaved edits after that.
  if (data && !form) setForm(formFrom(data.subscription));

  const checkPush = useCallback(() => {
    Notifications.getPermissionsAsync()
      .then(({ status }) => setPush(status === 'granted' ? 'granted' : status === 'denied' ? 'denied' : 'undetermined'))
      .catch(() => setPush(null));
  }, []);

  useFocusEffect(
    useCallback(() => {
      hideSplash();
      checkPush();
    }, [checkPush]),
  );

  const subscription = data?.subscription ?? null;
  const dirty = form ? isDirty(form, subscription) : false;
  const email = session?.user.email ?? null;

  function update(patch: Partial<AlertForm>) {
    setSaved(false);
    setForm((current) => (current ? { ...current, ...patch } : current));
  }

  async function save() {
    if (!form) return;
    setSaving(true);
    // A promise chain, not try/finally: the React Compiler skips any function with a finally.
    await (async () => {
      const row = rowFrom(form, subscription);
      await saveAlertSubscription(row);
      setData({ subscription: { ...subscription, ...row } });
      setSaved(true);
      hapticFinished();
    })()
      .catch((failure: unknown) => {
        Alert.alert('Couldn’t save', failure instanceof Error ? failure.message : String(failure));
      })
      .finally(() => setSaving(false));
  }

  async function turnOnPush() {
    if (push === 'denied') {
      void Linking.openSettings();
      return;
    }
    const result = await syncPushToken({ ask: true });
    if (result.status === 'unavailable') Alert.alert('Push isn’t available', 'Notifications need the app on a phone.');
    checkPush();
  }

  async function setStreakReminders(on: boolean) {
    const before = subscription;
    setData({ subscription: { ...subscription, streak_reminders: on } });
    try {
      await saveAlertSubscription({ streak_reminders: on });
    } catch (failure) {
      setData({ subscription: before });
      Alert.alert('Couldn’t save', failure instanceof Error ? failure.message : String(failure));
    }
  }

  const streakOn = subscription?.streak_reminders !== false;

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Title eyebrow="My tracker" title="Alerts" subtitle="An email or a push the moment a matching opening goes live." />

      {error && !data ? (
        <Empty title="Couldn’t load your alerts" body={LOAD_ERROR_BODY} action={<Button variant="secondary" label="Try again" onPress={refresh} />} />
      ) : !form ? (
        <Loading />
      ) : (
        <>
          <Card style={styles.card}>
            <Kicker color={palette.tint}>Push on this phone</Kicker>
            <Text style={[styles.note, { color: palette.textSecondary }]}>
              {push === 'granted'
                ? 'On. Starred openings, deadlines and new matches reach this phone.'
                : push === 'denied'
                  ? 'Off in your phone’s settings. Turn notifications on there for simplytk.'
                  : 'Off. Turn it on to hear about openings the moment they go live.'}
            </Text>
            {push !== 'granted' ? (
              <Button label={push === 'denied' ? 'Open settings' : 'Turn on push'} onPress={() => void turnOnPush()} />
            ) : null}
            <ToggleRow
              title="Streak reminder"
              subtitle={push === 'granted' ? 'One push when your Daily Challenge streak is about to end.' : 'Needs push.'}
              value={streakOn}
              onChange={(on) => void setStreakReminders(on)}
            />
          </Card>

          <Card style={styles.card}>
            <ToggleRow
              title="Email alerts"
              subtitle={email ? `To ${email}` : 'Your account has no email address.'}
              value={form.isActive}
              onChange={(isActive) => update({ isActive })}
            />
            <View style={[styles.filters, !form.isActive && { opacity: 0.6 }]}>
              <ChipFilter
                label="Markets"
                everything="Every market"
                options={[...REGIONS]}
                labels={REGION_LABELS}
                selected={form.regions}
                onChange={(regions) => update({ regions: regions.length > 0 ? regions : [...REGIONS] })}
              />
              <ChipFilter
                label="Sectors"
                everything="Every sector"
                options={SECTORS}
                labels={SECTOR_LABELS}
                selected={form.sectors}
                onChange={(sectors) => update({ sectors })}
              />
              <ChipFilter
                label="Programme types"
                everything="Every type"
                options={PROGRAMMES}
                labels={PROGRAMME_TYPE_LABELS}
                selected={form.programmes}
                onChange={(programmes) => update({ programmes })}
              />
            </View>
            <ToggleRow
              title="Also send opportunities"
              subtitle="Hackathons, fellowships and events."
              value={form.opportunityAlerts}
              onChange={(opportunityAlerts) => update({ opportunityAlerts })}
            />
            {form.opportunityAlerts ? (
              <ChipFilter
                label="Opportunity types"
                everything="Every type"
                options={KINDS}
                labels={KIND_LABELS}
                selected={form.opportunityKinds}
                onChange={(opportunityKinds) => update({ opportunityKinds })}
              />
            ) : null}
            <ToggleRow
              title="Sunday digest"
              subtitle="Next week’s deadlines and new matches."
              value={form.weeklyDigest}
              onChange={(weeklyDigest) => update({ weeklyDigest })}
            />
          </Card>

          <Button label={saved && !dirty ? 'Saved' : 'Save changes'} busy={saving} disabled={!dirty} onPress={() => void save()} />
        </>
      )}
    </Screen>
  );
}

/** An "everything" chip and then each option; the rest fold behind "more" after five. */
function ChipFilter({
  label,
  everything,
  options,
  labels,
  selected,
  onChange,
}: {
  label: string;
  everything: string;
  options: readonly string[];
  labels: Record<string, string>;
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  const palette = usePalette();
  const [expanded, setExpanded] = useState(false);
  const hidden = hiddenCount(options, selected);
  return (
    <View style={styles.filter} accessibilityLabel={label}>
      <Text style={[styles.filterLabel, { color: palette.textSecondary }]}>{label}</Text>
      <View style={styles.chips}>
        <Chip label={everything} selected={selected.length === 0} onPress={() => onChange([])} />
        {shownOptions(options, selected, expanded).map((value) => (
          <Chip
            key={value}
            label={labels[value] ?? value}
            selected={selected.includes(value)}
            onPress={() => onChange(toggleOption(selected, value, options))}
          />
        ))}
        {expanded || hidden > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded }}
            hitSlop={8}
            onPress={() => setExpanded((open) => !open)}
            style={styles.more}>
            <Text style={[styles.moreLabel, { color: palette.tint }]}>{expanded ? 'Fewer' : `${hidden} more`}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.three,
  },
  note: {
    fontSize: 14,
    lineHeight: 19,
  },
  filters: {
    gap: Spacing.four,
  },
  filter: {
    gap: Spacing.two,
  },
  filterLabel: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  more: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: Spacing.two,
  },
  moreLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
});
