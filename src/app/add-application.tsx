import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { Field } from '@/components/field';
import { openStageSheet, useSheetHandoff } from '@/components/stage-sheet';
import { Text } from '@/components/text';
import { Button, Card, Chip, Group, Kicker, Row, Screen, Title } from '@/components/ui';
import { Spacing, Type } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  manualCopy,
  manualProblem,
  REMINDER_DATE_PROBLEM_COPY,
  reminderDateProblem,
  reminderQuickPicks,
} from '@/lib/applications/edit';
import { addManualApplication } from '@/lib/applications/queries';
import { localDay, STAGE_LABELS, STAGE_TONES, type ApplicationStage } from '@/lib/applications/stages';
import { hideSplash } from '@/lib/splash';

/**
 * Add an application the tracker doesn't list, as the site's "Add an application" dialog:
 * a company and role (or an organiser and event with `?kind=event`), an optional link, the
 * stage, and before applying an optional day to be reminded.
 */
export default function AddApplicationScreen() {
  const palette = usePalette();
  const router = useRouter();
  const kind = useLocalSearchParams<{ kind?: string }>().kind === 'event' ? 'event' : 'internship';
  const copy = manualCopy(kind);
  const sheet = useSheetHandoff();
  const [company, setCompany] = useState('');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [stage, setStage] = useState<ApplicationStage>('applied');
  const [remindOn, setRemindOn] = useState('');
  const [busy, setBusy] = useState(false);

  useFocusEffect(hideSplash);

  const today = localDay(new Date());
  const reminderProblem = stage === 'not_started' && remindOn ? reminderDateProblem(remindOn.trim(), today, null) : null;
  const problem = manualProblem({ company, title, url });

  async function add() {
    if (problem || reminderProblem) {
      Alert.alert('Can’t add that yet', problem ?? REMINDER_DATE_PROBLEM_COPY[reminderProblem!]);
      return;
    }
    setBusy(true);
    try {
      await addManualApplication({
        kind,
        company,
        title,
        url,
        stage,
        remindOn: stage === 'not_started' && remindOn.trim() ? remindOn.trim() : null,
      });
      if (router.canGoBack()) router.back();
    } catch (failure) {
      Alert.alert('Couldn’t add it', failure instanceof Error ? failure.message : String(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Title eyebrow="My applications" title={kind === 'event' ? 'Add an event' : 'Add an application'} />
      <Text style={[styles.note, { color: palette.textSecondary }]}>{`${copy.title}. It shows here and on simplytk.com.`}</Text>

      <Card style={styles.card}>
        <Field label={copy.company} placeholder={copy.companyPlaceholder} value={company} onChangeText={setCompany} autoCapitalize="words" maxLength={120} />
        <Field label={copy.role} placeholder={copy.rolePlaceholder} value={title} onChangeText={setTitle} autoCapitalize="words" maxLength={160} />
        <Field label="Link (optional)" placeholder="https://" value={url} onChangeText={setUrl} autoCapitalize="none" keyboardType="url" />
      </Card>

      <Group>
        <Row
          icon={{ ios: 'checklist.checked', android: 'checklist' }}
          tone={STAGE_TONES[stage]}
          title="Status"
          pill={{ label: STAGE_LABELS[stage], tone: STAGE_TONES[stage] }}
          chevron
          actions={[]}
          onPress={() =>
            openStageSheet(router, {
              title: company.trim() || copy.company,
              subtitle: title.trim() || undefined,
              current: stage,
              onPick: (next) => {
                sheet.closing();
                setStage(next);
              },
            })
          }
        />
      </Group>

      {stage === 'not_started' ? (
        <Card style={styles.card}>
          <Kicker>Remind me to apply on (optional)</Kicker>
          <View style={styles.chips}>
            {reminderQuickPicks(today, null).map((pick) => (
              <Chip key={pick.day} label={pick.label} selected={remindOn === pick.day} onPress={() => setRemindOn(pick.day)} />
            ))}
          </View>
          <Field
            variant="bare"
            label="Reminder day"
            placeholder="YYYY-MM-DD"
            value={remindOn}
            onChangeText={setRemindOn}
            autoCapitalize="none"
            keyboardType="numbers-and-punctuation"
            maxLength={10}
          />
          <Text style={[styles.note, { color: reminderProblem ? palette.danger : palette.textSecondary }]}>
            {reminderProblem ? REMINDER_DATE_PROBLEM_COPY[reminderProblem] : 'An email that morning, and a push on this phone.'}
          </Text>
        </Card>
      ) : null}

      <Button label="Add to tracker" busy={busy} disabled={!company.trim() || !title.trim() || !!reminderProblem} onPress={() => void add()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.three,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  note: {
    ...Type.footnote,
  },
});
