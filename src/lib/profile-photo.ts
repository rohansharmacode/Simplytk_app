import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { launchImageLibraryAsync } from 'expo-image-picker';

import { AVATAR_PIXELS, centredSquare, pickedImageProblem } from '@/lib/profile';
import { ProfileSaveError } from '@/lib/profile-store';

/**
 * Lets the student pick a photo and prepares it as the site does before it uploads one: the
 * centred square, scaled to 256 pt and saved again as a JPEG, which also drops its metadata
 * (location included). Null when they cancel. No permission is asked: the system's photo
 * picker only hands over the one photo chosen.
 */
export async function pickProfilePhoto(): Promise<ArrayBuffer | null> {
  const result = await launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 1 });
  const asset = result.canceled ? null : result.assets[0];
  if (!asset) return null;
  const problem = pickedImageProblem(asset);
  if (problem) throw new ProfileSaveError(problem);
  try {
    const context = ImageManipulator.manipulate(asset.uri);
    if (asset.width > 0 && asset.height > 0 && asset.width !== asset.height) context.crop(centredSquare(asset.width, asset.height));
    context.resize({ width: AVATAR_PIXELS, height: AVATAR_PIXELS });
    const image = await context.renderAsync();
    const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.85 });
    return await new File(saved.uri).arrayBuffer();
  } catch {
    throw new ProfileSaveError('Couldn’t read that picture. Try another one.');
  }
}
