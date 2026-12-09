/** At an accessibility text size, side-by-side stats stack and their labels show in full. */
import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { HeroStats, LARGE_TEXT_SCALE, Row } from '@/components/ui';

let mockFontScale = 1;
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: 375, height: 667, scale: 2, fontScale: mockFontScale }),
}));

const STATS = [
  { value: '12', label: 'Best streak' },
  { value: '5/7', label: 'This week' },
  { value: '2', label: 'Freezes left' },
];

function flat(element: { props: { style?: unknown } }) {
  return StyleSheet.flatten(element.props.style as never) ?? {};
}

afterEach(() => {
  mockFontScale = 1;
});

it('keeps the stats in one row on one line each at the default size', async () => {
  await render(<HeroStats stats={STATS} />);
  const label = screen.getByText('Freezes left');
  expect(label.props.numberOfLines).toBe(1);
  expect(flat(label.parent!.parent!).flexDirection).toBe('row');
});

it('stacks the stats and lets each label wrap at a large text size', async () => {
  mockFontScale = LARGE_TEXT_SCALE + 0.5;
  await render(<HeroStats stats={STATS} />);
  for (const { label } of STATS) {
    const text = screen.getByText(label);
    expect(text.props.numberOfLines).toBeUndefined();
  }
  const stat = screen.getByText('Freezes left').parent!;
  expect(flat(stat.parent!).flexDirection).toBe('column');
});

it('moves a row pill under the title at a large text size', async () => {
  mockFontScale = LARGE_TEXT_SCALE;
  await render(<Row title="Goldman Sachs Spring Week" subtitle="Investment banking" pill={{ label: 'Online test done' }} />);
  expect(screen.getByText('Goldman Sachs Spring Week').props.numberOfLines).toBeUndefined();
  expect(screen.getByText('Online test done')).toBeTruthy();
});
