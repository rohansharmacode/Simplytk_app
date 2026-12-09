import { Alert } from 'react-native';

import { getStarred, loadStars, rollBack, toggleStar } from '../stars';
import { star, unstar } from '../tracker/queries';
import type { Opening } from '../tracker/queries';

jest.mock('../supabase', () => ({ supabase: {} }));
jest.mock('../push', () => ({ syncPushToken: jest.fn() }));
jest.mock('../applications/queries', () => ({ fetchApplicationForJob: jest.fn(async () => ({ id: 'row' })) }));
jest.mock('../applications/stages', () => ({ stageOf: () => 'interview', untrackQuestion: () => 'Remove it?' }));
jest.mock('../tracker/queries', () => ({
  fetchStarred: jest.fn(async () => [{ id: 'a' }]),
  star: jest.fn(async () => undefined),
  unstar: jest.fn(async () => undefined),
}));

const opening = (id: string) => ({ id }) as Opening;

describe('rollBack', () => {
  const a = opening('a');
  const b = opening('b');
  const c = opening('c');

  it('restores the list as it was when nothing else changed', () => {
    const before = [b];
    const optimistic = [a, b];
    expect(rollBack(optimistic, optimistic, before, a, false)).toBe(before);
  });

  it('goes back to not loaded, not empty, when the list was never loaded', () => {
    const optimistic = [a];
    expect(rollBack(optimistic, optimistic, null, a, false)).toBeNull();
  });

  it('keeps a star made meanwhile when a failed star is taken back', () => {
    expect(rollBack([c, a, b], [a, b], [b], a, false)).toEqual([c, b]);
  });

  it('puts back a failed unstar without undoing a star made meanwhile', () => {
    expect(rollBack([c, b], [b], [a, b], a, true)).toEqual([a, c, b]);
  });

  it('leaves a signed-out list empty', () => {
    expect(rollBack(null, [a], [], a, false)).toBeNull();
  });
});

describe('toggleStar', () => {
  it('asks once when a filled star is tapped twice', async () => {
    await loadStars();
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    void toggleStar(opening('a'));
    void toggleStar(opening('a'));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(alert).toHaveBeenCalledTimes(1);
    alert.mockRestore();
  });

  it('ignores a second tap while a star is saving, so the screen ends as the server does', async () => {
    await loadStars();
    let land: () => void = () => {};
    jest.mocked(star).mockImplementationOnce(() => new Promise<void>((resolve) => (land = resolve)));
    const first = toggleStar(opening('b'));
    await toggleStar(opening('b'));
    land();
    await first;
    expect(star).toHaveBeenCalledTimes(1);
    expect(unstar).not.toHaveBeenCalled();
    expect(getStarred()?.some((o) => o.id === 'b')).toBe(true);
  });
});
