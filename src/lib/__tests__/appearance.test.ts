import { parseAppearance } from '@/lib/appearance';

describe('parseAppearance', () => {
  it('keeps light and dark', () => {
    expect(parseAppearance('light')).toBe('light');
    expect(parseAppearance('dark')).toBe('dark');
  });
  it('falls back to auto for anything else', () => {
    expect(parseAppearance(null)).toBe('auto');
    expect(parseAppearance(undefined)).toBe('auto');
    expect(parseAppearance('auto')).toBe('auto');
    expect(parseAppearance('purple')).toBe('auto');
  });
});
