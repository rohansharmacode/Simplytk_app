import { useFocusEffect } from 'expo-router';

import { Principles, Questions, ToolList, type HubTool } from '@/components/hub';
import { FoodSupport } from '@/components/tool-kit';
import { Screen, Title, type Icon } from '@/components/ui';
import { FITNESS_FAQS, FITNESS_TOOLS, type FitnessTool } from '@/lib/fitness/tools';
import { hideSplash } from '@/lib/splash';

const ICONS: Record<FitnessTool['icon'], Icon> = {
  flame: { ios: 'flame', android: 'local_fire_department' },
  dumbbell: { ios: 'dumbbell', android: 'fitness_center' },
  ruler: { ios: 'ruler', android: 'straighten' },
  layers: { ios: 'square.stack.3d.up', android: 'layers' },
  trending: { ios: 'chart.line.uptrend.xyaxis', android: 'trending_up' },
  heart: { ios: 'heart.text.square', android: 'monitor_heart' },
  medal: { ios: 'medal', android: 'military_tech' },
  notebook: { ios: 'book.closed', android: 'edit_note' },
  trophy: { ios: 'trophy', android: 'emoji_events' },
  clipboard: { ios: 'list.clipboard', android: 'assignment' },
};

const TOOLS: HubTool[] = FITNESS_TOOLS.map((tool) => ({
  to: tool.to,
  name: tool.name,
  summary: tool.summary,
  icon: ICONS[tool.icon],
}));

const PRINCIPLES = [
  { title: 'Shows the working', body: 'Each page names its equation and what a different one would give.' },
  { title: 'Gives a range', body: 'A band and who it tends to be wrong for, not a number to the calorie.' },
  {
    title: 'Safety in the maths',
    body: 'NHS calorie floors and rate caps sit inside the calculation. Nothing outputs an ideal weight or target body fat.',
  },
];

/** simplytk.com/health-fitness: the training and nutrition tools. */
export default function HealthFitnessScreen() {
  useFocusEffect(hideSplash);
  return (
    <Screen>
      <Title
        eyebrow="Build the physique around the degree"
        title="Health & Fitness"
        subtitle="Training and nutrition calculators that explain their maths."
      />
      <ToolList title="Tools" tools={TOOLS} />
      <Principles items={PRINCIPLES} />
      <Questions items={FITNESS_FAQS} />
      <FoodSupport />
    </Screen>
  );
}
