import { useSyncExternalStore } from 'react';

import { SUPABASE_URL } from '@/lib/config';
import {
  AVATAR_BUCKET,
  avatarPath,
  avatarPublicPrefix,
  cleanDisplayName,
  DEFAULT_AVATAR,
  displayNameFrom,
  oldAvatarPaths,
  parseAvatarChoice,
  profileInitials,
  sameAvatar,
  type AvatarChoice,
} from '@/lib/profile';
import { getSession, useSession } from '@/lib/session';
import { supabase } from '@/lib/supabase';

/**
 * The student's picture and name, read from and written to the account's metadata in
 * Lovable Cloud auth, the record the website's account page writes too (its EditableAvatar
 * calls `auth.updateUser({ data: { avatar } })`). A change shows at once everywhere it is
 * drawn (Home's corner, More, Account settings) and is put back if the save fails.
 */

const PREFIX = avatarPublicPrefix(SUPABASE_URL);

type Metadata = { avatar?: unknown; full_name?: unknown; name?: unknown };

type State = {
  /** A change on its way to the server, drawn until it is saved or fails. */
  pending: Metadata | null;
  /** The freshest copy read from the server for this sign-in, newer than the session's. */
  fetched: { token: string; metadata: Metadata } | null;
};

let state: State = { pending: null, fetched: null };
const listeners = new Set<() => void>();

function update(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export type Profile = {
  avatar: AvatarChoice;
  /** The name on the account, or null when it has none. */
  displayName: string | null;
  /** The letters drawn when the picture has no glyph or photo. */
  initials: string;
  /** True while a change is being saved. */
  saving: boolean;
};

/** What the account's metadata says now, with any change still on its way laid over it. */
export function useProfile(): Profile {
  const session = useSession();
  const { pending, fetched } = useSyncExternalStore(subscribe, () => state);
  const fresh = fetched && session && fetched.token === session.access_token ? fetched.metadata : null;
  const metadata: Metadata = { ...(session?.user.user_metadata ?? {}), ...(fresh ?? {}), ...(pending ?? {}) };
  const displayName = displayNameFrom(metadata as Record<string, unknown>);
  return {
    avatar: parseAvatarChoice(metadata.avatar, PREFIX) ?? DEFAULT_AVATAR,
    displayName,
    initials: profileInitials(displayName, session?.user.email ?? null),
    saving: pending !== null,
  };
}

/** The saved choice right now, outside React. */
function currentAvatar(): AvatarChoice {
  const session = getSession();
  const fresh = state.fetched && session && state.fetched.token === session.access_token ? state.fetched.metadata : null;
  const raw = state.pending?.avatar ?? fresh?.avatar ?? session?.user.user_metadata?.avatar;
  return parseAvatarChoice(raw, PREFIX) ?? DEFAULT_AVATAR;
}

/**
 * Reads the account again, so a picture or name changed on the website since this sign-in
 * shows here too. Quietly keeps what it has when the phone is offline.
 */
export async function refreshProfile(): Promise<void> {
  const session = getSession();
  if (!session) return;
  const { data, error } = await Promise.resolve()
    .then(() => supabase.auth.getUser())
    .catch(() => ({ data: { user: null }, error: true }));
  // Signed out or in as someone else meanwhile, or a change being saved: keep what is drawn.
  if (error || !data.user || data.user.id !== getSession()?.user.id || state.pending) return;
  update({ fetched: { token: session.access_token, metadata: data.user.user_metadata ?? {} } });
}

const REFRESH_EVERY_MS = 5 * 60_000;
let lastRefresh = 0;

/** refreshProfile at most every five minutes, for screens that come into view often (Home). */
export function refreshProfileSometimes(now = Date.now()): void {
  if (now - lastRefresh < REFRESH_EVERY_MS) return;
  lastRefresh = now;
  void refreshProfile();
}

/** A save that failed, with words to show as they are. */
export class ProfileSaveError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ProfileSaveError';
  }
}

/**
 * Writes `patch` to the account's metadata. It shows at once; a failure puts the old values
 * back and throws a ProfileSaveError with `failure` as its message. Saving what is already
 * saved is the same as saving it once.
 */
let saves = 0;

async function saveMetadata(patch: Metadata, failure: string): Promise<void> {
  const session = getSession();
  if (!session) throw new ProfileSaveError('You’re signed out. Sign in again to change your profile.');
  // Two quick taps: only the newest save decides what is drawn once they have both answered.
  const id = ++saves;
  update({ pending: { ...(state.pending ?? {}), ...patch } });
  const result = await Promise.resolve()
    .then(() => supabase.auth.updateUser({ data: patch }))
    .catch(() => ({ data: { user: null }, error: true }));
  const newest = id === saves;
  if (result.error || !result.data.user) {
    if (newest) update({ pending: null });
    throw new ProfileSaveError(failure);
  }
  const latest = getSession();
  update({
    pending: newest ? null : state.pending,
    fetched: { token: latest?.access_token ?? session.access_token, metadata: result.data.user.user_metadata ?? {} },
  });
}

/** Saves a new colour, glyph or photo (or none). Does nothing when it is the same as now. */
export async function saveAvatar(next: AvatarChoice): Promise<void> {
  if (sameAvatar(next, currentAvatar()) && state.pending === null) return;
  await saveMetadata({ avatar: next }, 'Couldn’t save your picture. Check your connection and try again.');
}

/** Saves the name on the account. Does nothing when it is the same as now. */
export async function saveDisplayName(raw: string): Promise<void> {
  const name = cleanDisplayName(raw);
  const session = getSession();
  const fresh = state.fetched && session && state.fetched.token === session.access_token ? state.fetched.metadata : null;
  const now = displayNameFrom({ ...(session?.user.user_metadata ?? {}), ...(fresh ?? {}) } as Record<string, unknown>);
  if (name === now) return;
  await saveMetadata({ full_name: name }, 'Couldn’t save your name. Check your connection and try again.');
}

/**
 * Uploads a prepared picture (a 256 pt square JPEG, see src/lib/profile-photo.ts) to the
 * student's own folder, saves it as the picture and then clears their earlier uploads, as
 * the site does. A failed upload changes nothing.
 */
export async function savePhoto(bytes: ArrayBuffer): Promise<void> {
  const userId = getSession()?.user.id;
  if (!userId) throw new ProfileSaveError('You’re signed out. Sign in again to change your profile.');
  const path = avatarPath(userId, Date.now());
  const bucket = supabase.storage.from(AVATAR_BUCKET);
  const { error } = await Promise.resolve()
    .then(() => bucket.upload(path, bytes, { contentType: 'image/jpeg' }))
    .catch(() => ({ error: true }));
  if (error) throw new ProfileSaveError('Couldn’t upload that picture. Check your connection and try again.');
  const url = bucket.getPublicUrl(path).data.publicUrl;
  try {
    await saveAvatar({ ...currentAvatar(), image: url });
  } catch (failure) {
    // The account still points at the old picture, so the new file goes.
    await bucket.remove([path]).catch(() => undefined);
    throw failure;
  }
  await clearOldPictures(userId, path);
}

/** Removes the student's earlier uploads once the new one is saved. Best effort, as on the site. */
async function clearOldPictures(userId: string, keep: string) {
  try {
    const bucket = supabase.storage.from(AVATAR_BUCKET);
    const { data } = await bucket.list(userId);
    const old = oldAvatarPaths(
      userId,
      (data ?? []).map((file) => file.name),
      keep,
    );
    if (old.length > 0) await bucket.remove(old);
  } catch {
    // A stale file in the student's own folder harms nothing.
  }
}

/** For tests: forget changes and fetched copies. */
export function resetProfileForTests() {
  state = { pending: null, fetched: null };
  lastRefresh = 0;
  saves = 0;
}
