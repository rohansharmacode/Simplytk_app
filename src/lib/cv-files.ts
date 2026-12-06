import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { safeFilename } from '@/lib/files';

/**
 * Files the CV tools hand to the share sheet: the CV template, a CV from the locker and an
 * exported cover letter. From the sheet the student saves it to Files, opens it in Word or
 * Pages, or sends it on.
 */

function downloads(): Directory {
  const directory = new Directory(Paths.cache, 'downloads');
  if (!directory.exists) directory.create({ intermediates: true, idempotent: true });
  return directory;
}

async function share(file: File, mimeType: string, title: string) {
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing isn’t available on this phone.');
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: title });
}

/** Downloads `url` into the cache under `name` and opens the share sheet. Throws a message to show. */
export async function shareDownload(url: string, name: string, mimeType: string) {
  const fileName = safeFilename(name, mimeType);
  let file: File;
  try {
    file = await File.downloadFileAsync(url, new File(downloads(), fileName), { idempotent: true });
  } catch {
    throw new Error('Couldn’t download the file. Check your connection and try again.');
  }
  await share(file, mimeType, fileName);
}

/** Writes `text` to a .txt file and opens the share sheet. */
export async function shareTextFile(name: string, text: string) {
  const fileName = safeFilename(name, 'text/plain');
  const file = new File(downloads(), fileName);
  file.create({ overwrite: true });
  file.write(text);
  await share(file, 'text/plain', fileName);
}
