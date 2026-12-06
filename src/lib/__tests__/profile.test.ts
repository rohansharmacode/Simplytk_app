import { sameUsername, USERNAME_FORMAT_MESSAGE, usernameProblem } from '@/lib/community/account';
import {
  avatarPath,
  avatarPublicPrefix,
  centredSquare,
  cleanDisplayName,
  displayNameFrom,
  displayNameProblem,
  isOwnAvatarUrl,
  MAX_UPLOAD_BYTES,
  oldAvatarPaths,
  parseAvatarChoice,
  pickedImageProblem,
  profileInitials,
  sameAvatar,
  saveMayHaveLanded,
} from '@/lib/profile';

const PREFIX = avatarPublicPrefix('https://project.supabase.co/');
const PHOTO = `${PREFIX}user-1/1700000000000.jpg`;

describe('usernameProblem', () => {
  it('takes what the site takes', () => {
    expect(usernameProblem('rohan_k')).toBeNull();
    expect(usernameProblem('  Quant_in_training ')).toBeNull();
    expect(usernameProblem('abc')).toBeNull();
    expect(usernameProblem('a'.repeat(20))).toBeNull();
  });

  it('refuses a malformed name in the site’s words', () => {
    for (const bad of ['ro', 'a'.repeat(21), 'rohan k', 'rohan-k', 'rohan.k', 'röhan', '']) {
      expect(usernameProblem(bad)).toBe(USERNAME_FORMAT_MESSAGE);
    }
  });

  it('refuses names that pass for the site or its staff, also spelled with digits', () => {
    expect(usernameProblem('simplytk_fan')).toBe('That username is reserved. Pick another one.');
    expect(usernameProblem('S1mplyTK')).toBe('That username is reserved. Pick another one.');
    expect(usernameProblem('the_admin')).toBe('That username is reserved. Pick another one.');
    expect(usernameProblem('st4ff')).toBe('That username is reserved. Pick another one.');
    // A reserved word inside a longer word is fine, as on the site.
    expect(usernameProblem('supportive')).toBeNull();
  });

  it('knows when a typed name is the saved one', () => {
    expect(sameUsername('rohan', ' rohan ')).toBe(true);
    expect(sameUsername('rohan', 'Rohan')).toBe(false);
    expect(sameUsername(null, 'rohan')).toBe(false);
  });
});

describe('avatar choice', () => {
  it('reads a saved choice as the site wrote it', () => {
    expect(parseAvatarChoice({ color: 'rose', glyph: '🦊', image: PHOTO }, PREFIX)).toEqual({ color: 'rose', glyph: '🦊', image: PHOTO });
    expect(parseAvatarChoice({ color: 'blue', glyph: null, image: null }, PREFIX)).toEqual({ color: 'blue', glyph: null, image: null });
  });

  it('drops anything the site would not draw', () => {
    expect(parseAvatarChoice(null, PREFIX)).toBeNull();
    expect(parseAvatarChoice('blue', PREFIX)).toBeNull();
    expect(parseAvatarChoice({ color: 'gold' }, PREFIX)).toBeNull();
    expect(parseAvatarChoice({ color: 'sky', glyph: '💩', image: 'https://evil.example/x.jpg' }, PREFIX)).toEqual({
      color: 'sky',
      glyph: null,
      image: null,
    });
  });

  it('draws only the avatars bucket’s own files', () => {
    expect(PREFIX).toBe('https://project.supabase.co/storage/v1/object/public/avatars/');
    expect(isOwnAvatarUrl(PHOTO, PREFIX)).toBe(true);
    expect(isOwnAvatarUrl(`${PREFIX}../cv/secret.pdf`, PREFIX)).toBe(false);
    expect(isOwnAvatarUrl(PREFIX, PREFIX)).toBe(false);
    expect(isOwnAvatarUrl('https://project.supabase.co.evil.example/storage/v1/object/public/avatars/x.jpg', PREFIX)).toBe(false);
  });

  it('compares choices by what they draw', () => {
    expect(sameAvatar({ color: 'blue', glyph: null, image: null }, { color: 'blue', glyph: null, image: null })).toBe(true);
    expect(sameAvatar({ color: 'blue', glyph: null, image: null }, { color: 'blue', glyph: '🦊', image: null })).toBe(false);
  });
});

describe('photo upload', () => {
  it('names each upload anew in the student’s own folder', () => {
    expect(avatarPath('user-1', 1700000000000)).toBe('user-1/1700000000000.jpg');
  });

  it('clears every earlier upload but the new one, and nothing outside the folder', () => {
    expect(oldAvatarPaths('user-1', ['1.jpg', '2.webp', '3.jpg', '', '.emptyFolderPlaceholder', '../x'], 'user-1/3.jpg')).toEqual([
      'user-1/1.jpg',
      'user-1/2.webp',
    ]);
  });

  it('leaves uploads newer than the one saved, and files named some other way', () => {
    expect(oldAvatarPaths('user-1', ['10.jpg', '20.jpg', '30.webp', 'photo.jpg'], 'user-1/20.jpg')).toEqual(['user-1/10.jpg']);
    expect(oldAvatarPaths('user-1', ['10.jpg'], 'user-1/photo.jpg')).toEqual([]);
  });

  it('treats a save with no clear answer as one that may have landed', () => {
    expect(saveMayHaveLanded(true)).toBe(true);
    expect(saveMayHaveLanded(new Error('Network request failed'))).toBe(true);
    expect(saveMayHaveLanded({ name: 'AuthRetryableFetchError', status: 0 })).toBe(true);
    expect(saveMayHaveLanded({ name: 'AuthApiError', status: 504 })).toBe(true);
    expect(saveMayHaveLanded({ name: 'AuthApiError', status: 408 })).toBe(true);
    expect(saveMayHaveLanded({ name: 'AuthApiError', status: 422 })).toBe(false);
    expect(saveMayHaveLanded({ name: 'AuthApiError', status: 401 })).toBe(false);
  });

  it('turns away a file that is not an image or is over 15 MB, as the site does', () => {
    expect(pickedImageProblem({ mimeType: 'image/heic', fileSize: 3_000_000 })).toBeNull();
    expect(pickedImageProblem({ mimeType: null, type: 'image' })).toBeNull();
    expect(pickedImageProblem({ mimeType: 'video/mp4' })).toBe('That is not an image.');
    expect(pickedImageProblem({ type: 'video' })).toBe('That is not an image.');
    expect(pickedImageProblem({ mimeType: 'image/jpeg', fileSize: MAX_UPLOAD_BYTES + 1 })).toBe('That image is over 15 MB.');
  });

  it('crops to the centred square', () => {
    expect(centredSquare(400, 300)).toEqual({ originX: 50, originY: 0, width: 300, height: 300 });
    expect(centredSquare(300, 401)).toEqual({ originX: 0, originY: 50, width: 300, height: 300 });
    expect(centredSquare(256, 256)).toEqual({ originX: 0, originY: 0, width: 256, height: 256 });
  });
});

describe('the name', () => {
  it('saves it tidied', () => {
    expect(cleanDisplayName('  Ada   Lovelace ')).toBe('Ada Lovelace');
  });

  it('says what is wrong with it', () => {
    expect(displayNameProblem('Ada Lovelace')).toBeNull();
    expect(displayNameProblem('   ')).toBe('Enter your name.');
    expect(displayNameProblem('a'.repeat(51))).toBe('Keep your name to 50 characters or fewer.');
    expect(displayNameProblem('😀'.repeat(50))).toBeNull();
    expect(displayNameProblem('Ada‮ecalovoL')).toBe('Your name has a character that can’t be shown. Type it again.');
  });

  it('reads it as the site does, full_name first', () => {
    expect(displayNameFrom({ full_name: ' Ada  Lovelace ', name: 'Other' })).toBe('Ada Lovelace');
    expect(displayNameFrom({ name: 'Grace Hopper' })).toBe('Grace Hopper');
    expect(displayNameFrom({ full_name: '  ' })).toBeNull();
    expect(displayNameFrom({ full_name: 42 })).toBeNull();
    expect(displayNameFrom(null)).toBeNull();
  });

  it('gives initials from the name, else the email, else a question mark', () => {
    expect(profileInitials('Ada Lovelace')).toBe('AL');
    expect(profileInitials('ada byron lovelace')).toBe('AB');
    expect(profileInitials('Émile')).toBe('É');
    expect(profileInitials(null, 'grace@example.com')).toBe('G');
    expect(profileInitials('', '+447700900000')).toBe('?');
    expect(profileInitials(undefined, null)).toBe('?');
  });
});
