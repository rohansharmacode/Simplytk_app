import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Note, Picker } from '@/components/ai-tool';
import { Field } from '@/components/field';
import { Text } from '@/components/text';
import { Button, Card } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  documentDetail,
  documentPhrase,
  DOCUMENT_KIND_OPTIONS,
  LQ_DOCUMENT_MAX_CHARS,
  LQ_DOCUMENT_MIN_CHARS,
  LQ_MAX_DOCUMENTS,
  pastedDocument,
  type HeldDocument,
} from '@/lib/likely-questions';
import type { DocumentKind } from '@/lib/likely-questions-api';

/** One document the student added, with a way to take it out again. */
function DocumentItem({ document, onRemove }: { document: HeldDocument; onRemove: () => void }) {
  const palette = usePalette();
  return (
    <View style={[styles.item, { backgroundColor: palette.raised }]}>
      <SymbolView
        name={{ ios: 'doc.text', android: 'description', web: 'description' }}
        tintColor={palette.textSecondary}
        size={18}
      />
      <View style={styles.itemText}>
        <Text numberOfLines={1} style={[styles.itemName, { color: palette.text }]}>
          {document.name}
        </Text>
        <Text style={[styles.itemDetail, { color: palette.textSecondary }]}>{documentDetail(document)}</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Remove ${document.name}`}
        hitSlop={10}
        onPress={onRemove}
        style={({ pressed }) => [styles.remove, pressed && { opacity: 0.5 }]}>
        <SymbolView
          name={{ ios: 'xmark.circle.fill', android: 'cancel', web: 'cancel' }}
          tintColor={palette.faint}
          size={22}
        />
      </Pressable>
    </View>
  );
}

/**
 * "What you applied with": the documents a list is written from, each uploaded (the site
 * reads its text) or pasted, up to five.
 */
export function DocumentsCard({
  documents,
  onRemove,
  onAdd,
  kind,
  onKind,
  uploading,
  onUpload,
  error,
  onError,
}: {
  documents: HeldDocument[];
  onRemove: (id: string) => void;
  onAdd: (document: Omit<HeldDocument, 'id'>) => void;
  /** The kind the next document is added as. */
  kind: DocumentKind;
  onKind: (kind: DocumentKind) => void;
  uploading: boolean;
  onUpload: () => void;
  error: string | null;
  onError: (message: string | null) => void;
}) {
  const palette = usePalette();
  const [pasting, setPasting] = useState(false);
  const [pasteText, setPasteText] = useState('');

  function addPasted() {
    const pasted = pastedDocument(kind, pasteText);
    if (!pasted.ok) {
      onError(pasted.error);
      return;
    }
    onAdd(pasted.document);
    setPasteText('');
    setPasting(false);
    onError(null);
  }

  return (
    <Card style={styles.card}>
      <View style={styles.head}>
        <Text accessibilityRole="header" style={[styles.heading, { color: palette.text }]}>
          What you applied with
        </Text>
        <Text style={[styles.optional, { color: palette.textSecondary }]}>{`Optional, up to ${LQ_MAX_DOCUMENTS}`}</Text>
      </View>
      <Text style={[styles.body, { color: palette.textSecondary }]}>
        Your CV, personal statement, cover letter, pitch deck or the job description. With them the questions get as
        specific as a real interviewer who has read them.
      </Text>

      {documents.length ? (
        <View style={styles.items}>
          {documents.map((document) => (
            <DocumentItem key={document.id} document={document} onRemove={() => onRemove(document.id)} />
          ))}
        </View>
      ) : null}

      {documents.length < LQ_MAX_DOCUMENTS ? (
        <>
          <Picker label="Add a document" options={DOCUMENT_KIND_OPTIONS} value={kind} onChange={onKind} />
          <View style={styles.buttons}>
            <Button
              variant="secondary"
              label="Upload a file"
              icon={{ ios: 'doc.badge.plus', android: 'upload_file' }}
              busy={uploading}
              onPress={onUpload}
            />
            {pasting ? null : (
              <Button
                variant="secondary"
                label="Paste the text"
                icon={{ ios: 'doc.on.clipboard', android: 'content_paste' }}
                onPress={() => {
                  setPasting(true);
                  onError(null);
                }}
              />
            )}
          </View>
          <Note
            text={
              uploading
                ? 'Reading it.'
                : 'PDF, Word, PowerPoint or plain text, up to 5 MB. A scanned image has no text to read: paste it instead.'
            }
          />
          {pasting ? (
            <View style={styles.paste}>
              <Field
                label={`Paste ${documentPhrase(kind)}`}
                multiline
                minHeight={160}
                value={pasteText}
                onChangeText={(text) => setPasteText(text.slice(0, LQ_DOCUMENT_MAX_CHARS))}
              />
              <View style={styles.buttons}>
                <Button
                  variant="secondary"
                  label="Add it"
                  disabled={pasteText.trim().length < LQ_DOCUMENT_MIN_CHARS}
                  onPress={addPasted}
                />
                <Pressable
                  accessibilityRole="button"
                  hitSlop={8}
                  onPress={() => {
                    setPasting(false);
                    setPasteText('');
                  }}
                  style={({ pressed }) => [styles.cancel, pressed && { opacity: 0.5 }]}>
                  <Text style={[styles.cancelLabel, { color: palette.tint }]}>Cancel</Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </>
      ) : null}
      <Note text={error} tone="error" />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.three,
  },
  head: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    columnGap: Spacing.two,
  },
  heading: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  optional: {
    fontSize: 13,
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
  },
  items: {
    gap: Spacing.two,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderRadius: Radius.small,
    paddingLeft: Spacing.three,
    paddingRight: Spacing.two,
    paddingVertical: Spacing.two,
    minHeight: 52,
  },
  itemText: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  itemName: {
    fontSize: 15,
    fontWeight: '600',
  },
  itemDetail: {
    fontSize: 13,
  },
  remove: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttons: {
    gap: Spacing.two,
  },
  paste: {
    gap: Spacing.three,
  },
  cancel: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
});
