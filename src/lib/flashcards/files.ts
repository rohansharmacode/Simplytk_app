import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { MAX_IMPORT_CHARS } from './schedule';

/**
 * Reading a deck from Files and handing one to the share sheet: the app's side of the
 * site's "Import a Markdown deck" and "Export as Markdown".
 */

/** The text of a file the student picks, or null when they back out. */
export async function pickTextFile(): Promise<{ name: string; text: string } | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['text/markdown', 'text/plain', 'text/csv', 'text/tab-separated-values', 'text/*'],
    copyToCacheDirectory: true,
  });
  if (result.canceled || !result.assets?.length) return null;
  const asset = result.assets[0];
  if (asset.size != null && asset.size > MAX_IMPORT_CHARS * 4) throw new Error('That file is too large to import.');
  const text = await new File(asset.uri).text();
  return { name: asset.name, text: text.slice(0, MAX_IMPORT_CHARS) };
}

/** Saves text to the cache and opens the share sheet, from which it can go to Files. */
export async function shareTextFile(fileName: string, text: string, mimeType = 'text/markdown') {
  if (!(await Sharing.isAvailableAsync())) return;
  const directory = new Directory(Paths.cache, 'flashcards');
  if (!directory.exists) directory.create({ intermediates: true });
  const file = new File(directory, fileName);
  file.create({ overwrite: true });
  await file.write(text);
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: fileName });
}
