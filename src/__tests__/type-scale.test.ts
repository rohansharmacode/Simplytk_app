import { readFileSync } from 'fs';
import { join } from 'path';

import { Type } from '@/constants/theme';

// The screens and shared pieces on the type scale. A size written by hand there drifts from
// the same role on the next tab; pick a style from `Type` instead.
const ON_THE_SCALE = [
  'src/app/(tabs)/(home)/index.tsx',
  'src/app/(tabs)/tracker/index.tsx',
  'src/app/(tabs)/community/index.tsx',
  'src/app/(tabs)/progress/index.tsx',
  'src/app/(tabs)/more/index.tsx',
  'src/app/opening/[id].tsx',
  'src/app/deck.tsx',
  'src/app/post/[id].tsx',
  'src/app/clans.tsx',
  'src/components/drills/drill-shell.tsx',
  'src/components/drills/level-shell.tsx',
  'src/components/drills/result-card.tsx',
  'src/components/ui.tsx',
  'src/components/opening-card.tsx',
  'src/components/community.tsx',
  'src/components/stage-sheet.tsx',
  'src/components/tier-crest.tsx',
  'src/app/ranks.tsx',
  'src/app/home-widgets.tsx',
  'src/components/home-widgets/widgets.tsx',
  'src/components/home-widgets/edit-grid.tsx',
  'src/app/quest.tsx',
  'src/components/kingdoms/quest-islands.tsx',
  'src/components/kingdoms/kingdom-unlock.tsx',
  'src/components/uni-badge.tsx',
  'src/components/avatar.tsx',
  'src/app/account.tsx',
  'src/app/oa-leaderboard.tsx',
  'src/components/home-widgets/card.tsx',
  'src/components/home-widgets/live.tsx',
  'src/components/mascot/rep.tsx',
  'src/components/onboarding.tsx',
];

describe('type scale', () => {
  it.each(ON_THE_SCALE)('%s writes no font size of its own', (file) => {
    const source = readFileSync(join(__dirname, '..', '..', file), 'utf8');
    expect(source.match(/fontSize:\s*\d[^,\n]*/g) ?? []).toEqual([]);
  });

  it('steps down in size from score to caption2', () => {
    const sizes = Object.values(Type).map((style) => style.fontSize);
    expect(sizes).toEqual([...sizes].sort((a, b) => b - a));
    // Every line is at least as tall as its text.
    for (const style of Object.values(Type)) expect(style.lineHeight).toBeGreaterThanOrEqual(style.fontSize);
  });
});
