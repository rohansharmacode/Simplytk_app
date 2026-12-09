import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { Field } from '@/components/field';
import { LOAD_ERROR_BODY, REFRESH_ERROR_TEXT } from '@/components/load-state';
import { Text } from '@/components/text';
import { Button, Card, Empty, Group, Loading, Row, Screen, Title } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { documentLabel, relativeTime, wordCount, type LibraryDocument } from '@/lib/dashboard/documents';
import { fetchDocumentLibrary, saveDocument } from '@/lib/dashboard/queries';
import { hapticFinished } from '@/lib/haptics';
import { shareLink } from '@/lib/open';
import { hideSplash } from '@/lib/splash';

/**
 * simplytk.com/dashboard/documents: the cover letters and HireVue plans written against
 * each application. Open one to read or edit it; a save is its next version, as on the site.
 */
export default function DocumentsScreen() {
  const palette = usePalette();
  const router = useRouter();
  const { data, error, refreshing, refresh, reload, setData } = useLoad(fetchDocumentLibrary);
  const [open, setOpen] = useState<LibraryDocument | null>(null);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);

  useFocusEffect(
    useCallback(() => {
      hideSplash();
      void reload();
    }, [reload]),
  );

  function show(document: LibraryDocument) {
    setOpen(document);
    setDraft(document.content);
  }

  async function save(document: LibraryDocument) {
    setSaving(true);
    // A promise chain, not try/finally: the React Compiler skips any function with a finally.
    await (async () => {
      const saved = await saveDocument(document, draft);
      const next = { ...document, content: draft, ...saved };
      setData((rows) => rows?.map((row) => (row.id === document.id ? next : row)));
      setOpen(next);
      hapticFinished();
    })()
      .catch((failure: unknown) => {
        Alert.alert('Couldn’t save', failure instanceof Error ? failure.message : String(failure));
      })
      .finally(() => setSaving(false));
  }

  if (open) {
    const changed = draft !== open.content;
    return (
      <Screen>
        <Title eyebrow={`${documentLabel(open.kind)} · v${open.version}`} title={open.company_name ?? 'Document'} />
        {open.job_title ? <Text style={[styles.note, { color: palette.textSecondary }]}>{open.job_title}</Text> : null}
        <Card style={styles.card}>
          <Field
            variant="bare"
            label={documentLabel(open.kind)}
            value={draft}
            onChangeText={setDraft}
            placeholder="Write it here"
            multiline
          />
          <Text style={[styles.note, Tabular, { color: palette.faint }]}>{wordCount(draft)} words</Text>
          <Button label="Save" busy={saving} disabled={!changed} onPress={() => void save(open)} />
          <Button
            variant="secondary"
            label="Share as text"
            disabled={!draft.trim()}
            onPress={() => void shareLink({ title: documentLabel(open.kind), text: draft })}
          />
        </Card>
        <Button
          variant="secondary"
          label="Back to documents"
          onPress={() => {
            if (!changed) return setOpen(null);
            Alert.alert('Leave without saving?', 'Your changes to this document will be lost.', [
              { text: 'Keep editing', style: 'cancel' },
              { text: 'Leave', style: 'destructive', onPress: () => setOpen(null) },
            ]);
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Title eyebrow="My tracker" title="Documents" subtitle="Cover letters and plans, across all your applications." />

      {error && !data ? (
        <Empty title="Couldn’t load your documents" body={LOAD_ERROR_BODY} action={<Button variant="secondary" label="Try again" onPress={refresh} />} />
      ) : !data ? (
        <Loading />
      ) : data.length === 0 ? (
        <Empty
          title="No documents yet"
          body="Draft a cover letter for an application and it shows here."
          action={<Button variant="secondary" label="Write a cover letter" onPress={() => router.push('/cover-letter')} />}
        />
      ) : (
        <View style={styles.list}>
          <Group>
            {data.map((document) => (
              <Row
                key={document.id}
                icon={{ ios: 'doc.text.fill', android: 'description' }}
                title={`${documentLabel(document.kind)} · ${document.company_name ?? 'Unknown'}`}
                subtitle={[document.job_title ?? 'Opening', `v${document.version}`, relativeTime(document.updated_at)].join(' · ')}
                chevron
                onPress={() => show(document)}
              />
            ))}
          </Group>
        </View>
      )}
      {error && data ? <Text style={[styles.note, { color: palette.danger }]}>{REFRESH_ERROR_TEXT}</Text> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.three,
  },
  list: {
    gap: Spacing.two,
  },
  note: {
    fontSize: 14,
    lineHeight: 19,
  },
});
