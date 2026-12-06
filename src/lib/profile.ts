/**
 * The profile a student edits in Account settings, kept where the website keeps it so the
 * two stay in step: the picture and the name are on the account's own metadata in Lovable
 * Cloud auth (`user_metadata.avatar`, `user_metadata.full_name`), the picture's file in the
 * public `avatars` bucket under the student's own folder. The rules and wording are the
 * site's (src/components/profile-avatar.tsx and src/lib/username-moderation.ts there).
 * Pure, so it is tested without a phone; src/lib/profile-store.ts does the saving.
 */

export const AVATAR_BUCKET = 'avatars';
/** Longest side of a stored picture, as on the site; it never shows larger than 96 pt. */
export const AVATAR_PIXELS = 256;
/** The largest photo the site accepts before it shrinks it. */
export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

/** The colours a picture can be, in the site's order (`AvatarGradients` holds their stops). */
export const AVATAR_COLORS = ['blue', 'violet', 'rose', 'amber', 'emerald', 'sky', 'slate', 'lime'] as const;
export type AvatarColor = (typeof AVATAR_COLORS)[number];

/** What can sit in the circle instead of the initial, as on the site. */
export const AVATAR_GLYPHS = ['🦊', '🐼', '🦉', '🐯', '🐙', '🚀', '📈', '🎯', '⚡', '🧠', '🎲'] as const;

export type AvatarChoice = {
  color: AvatarColor;
  /** Null means the initial. */
  glyph: string | null;
  /** An uploaded photo, which wins over the colour and glyph while set. */
  image: string | null;
};

export const DEFAULT_AVATAR: AvatarChoice = { color: 'blue', glyph: null, image: null };

/** Where the bucket's public files start: `<project>/storage/v1/object/public/avatars/`. */
export function avatarPublicPrefix(supabaseUrl: string): string {
  return `${supabaseUrl.replace(/\/+$/, '')}/storage/v1/object/public/${AVATAR_BUCKET}/`;
}

/**
 * Only the bucket's own public files are drawn, so a hand-edited metadata field cannot point
 * the app at some other host.
 */
export function isOwnAvatarUrl(url: string, prefix: string): boolean {
  return url.startsWith(prefix) && url.length > prefix.length && !url.slice(prefix.length).includes('..');
}

/** The account's saved choice, or null when it has none or it is malformed (the site's parseChoice). */
export function parseAvatarChoice(raw: unknown, prefix: string): AvatarChoice | null {
  if (!raw || typeof raw !== 'object') return null;
  const { color, glyph, image } = raw as { color?: unknown; glyph?: unknown; image?: unknown };
  if (typeof color !== 'string' || !(AVATAR_COLORS as readonly string[]).includes(color)) return null;
  const safeGlyph = typeof glyph === 'string' && (AVATAR_GLYPHS as readonly string[]).includes(glyph) ? glyph : null;
  const safeImage = typeof image === 'string' && isOwnAvatarUrl(image, prefix) ? image : null;
  return { color: color as AvatarColor, glyph: safeGlyph, image: safeImage };
}

/** Two choices that draw the same, so saving one over the other changes nothing. */
export function sameAvatar(a: AvatarChoice, b: AvatarChoice): boolean {
  return a.color === b.color && a.glyph === b.glyph && a.image === b.image;
}

/**
 * Where a new upload goes: the student's own folder (the only one the bucket's rules let them
 * write), under a new name each time so no cache anywhere holds on to the old picture.
 */
export function avatarPath(userId: string, now: number): string {
  return `${userId}/${now}.jpg`;
}

/** The upload time an avatar file's name carries (`<ms>.<ext>`), or null when it has none. */
function uploadStamp(name: string): number | null {
  const match = /^(\d+)\.[a-z0-9]+$/i.exec(name);
  return match ? Number(match[1]) : null;
}

/**
 * The student's uploads from before `keep`, to clear once it is saved. Only files named with
 * an earlier time go: a later one may belong to a save still on its way (another device, or a
 * second pick), and a file named some other way is left alone.
 */
export function oldAvatarPaths(userId: string, names: string[], keep: string): string[] {
  const keepStamp = uploadStamp(keep.slice(keep.lastIndexOf('/') + 1));
  if (keepStamp === null) return [];
  return names
    .filter((name) => name && !name.includes('/') && !name.startsWith('.'))
    .filter((name) => {
      const stamp = uploadStamp(name);
      return stamp !== null && stamp < keepStamp;
    })
    .map((name) => `${userId}/${name}`);
}

/**
 * Whether a failed account save may still have reached the server: no answer at all (offline,
 * timed out, a thrown error), or a gateway or server error. Only a clear refusal means the
 * account still points at the old picture.
 */
export function saveMayHaveLanded(error: unknown): boolean {
  if (error === true || error == null || typeof error !== 'object') return true;
  const { name, status } = error as { name?: unknown; status?: unknown };
  if (name === 'AuthRetryableFetchError') return true;
  if (typeof status !== 'number' || status === 0) return true;
  return status >= 500 || status === 408;
}

/** Why a picked file can't be a picture, in the site's words, or null when it can. */
export function pickedImageProblem(asset: { mimeType?: string | null; fileSize?: number | null; type?: string | null }): string | null {
  const mime = asset.mimeType ?? '';
  const isImage = mime ? mime.startsWith('image/') : asset.type === 'image' || asset.type == null;
  if (!isImage) return 'That is not an image.';
  if (asset.fileSize != null && asset.fileSize > MAX_UPLOAD_BYTES) return 'That image is over 15 MB.';
  return null;
}

/** The centred square of a picture, which the site crops to before it scales it down. */
export function centredSquare(width: number, height: number): { originX: number; originY: number; width: number; height: number } {
  const side = Math.min(width, height);
  return { originX: Math.floor((width - side) / 2), originY: Math.floor((height - side) / 2), width: side, height: side };
}

// ---- The name ------------------------------------------------------------------------------

/**
 * The name on the account (`full_name`), which the site greets you by on its dashboard and in
 * its emails. Only you see it; the boards and the community show your username.
 */
export const DISPLAY_NAME_MAX = 50;

/** The name as it is saved: trimmed, runs of spaces made one. */
export function cleanDisplayName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

// Control characters and the invisible ones that change direction or hide text.
const HIDDEN_CHARACTERS = /[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩﻿]/;

/** Null when the name may be saved, otherwise why not. */
export function displayNameProblem(raw: string): string | null {
  const name = cleanDisplayName(raw);
  if (!name) return 'Enter your name.';
  if (Array.from(name).length > DISPLAY_NAME_MAX) return `Keep your name to ${DISPLAY_NAME_MAX} characters or fewer.`;
  if (HIDDEN_CHARACTERS.test(raw)) return 'Your name has a character that can’t be shown. Type it again.';
  return null;
}

/** The saved name from the account's metadata, as the site reads it (`full_name`, then `name`). */
export function displayNameFrom(metadata: Record<string, unknown> | null | undefined): string | null {
  const raw = metadata?.full_name ?? metadata?.name;
  if (typeof raw !== 'string') return null;
  const name = cleanDisplayName(raw);
  return name || null;
}

/**
 * The letters in the circle when there is no glyph or photo: the name's first two initials,
 * else the first letter of the username or the email, else "?".
 */
export function profileInitials(name: string | null | undefined, fallback?: string | null): string {
  const words = cleanDisplayName(name ?? '').split(' ').filter(Boolean);
  if (words.length > 0) {
    return words
      .slice(0, 2)
      .map((word) => Array.from(word)[0])
      .join('')
      .toUpperCase();
  }
  const first = Array.from((fallback ?? '').trim())[0];
  return first && /[\p{L}\p{N}]/u.test(first) ? first.toUpperCase() : '?';
}
