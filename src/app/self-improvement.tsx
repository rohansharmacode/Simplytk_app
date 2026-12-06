import { useFocusEffect } from 'expo-router';

import { Principles, Questions, ToolList, type HubTool } from '@/components/hub';
import { TalkSupport } from '@/components/tool-kit';
import { Screen, Title, type Icon } from '@/components/ui';
import { SELF_IMPROVEMENT_FAQS, SELF_IMPROVEMENT_TOOLS, type SelfImprovementTool } from '@/lib/self-improvement/tools';
import { hideSplash } from '@/lib/splash';

const ICONS: Record<SelfImprovementTool['icon'], Icon> = {
  check: { ios: 'checkmark.circle', android: 'check_circle' },
  notebook: { ios: 'book.closed', android: 'edit_note' },
  layers: { ios: 'square.stack.3d.up', android: 'layers' },
};

const TOOLS: HubTool[] = [
  ...SELF_IMPROVEMENT_TOOLS.map((tool) => ({ to: tool.to, name: tool.name, summary: tool.summary, icon: ICONS[tool.icon] })),
  // simplytk.com lists the focus timer under study tools; in the app it lives here.
  {
    to: '/focus',
    name: 'Focus timer',
    summary: 'A 10, 25 or 45 minute session, a daily goal, and your study time by day and by subject.',
    icon: { ios: 'timer', android: 'timer' },
  },
];

const PRINCIPLES = [
  {
    title: 'Consistency over streaks',
    body: 'The big number is how many of the last 30 days you kept it. One missed day changes nothing.',
  },
  { title: 'Private by construction', body: 'Kept on this phone for your account. No AI reads any of it.' },
  {
    title: 'Built for a bad week',
    body: 'Weekly targets instead of pass or fail, a fortnight of backfill, and a diary prompt.',
  },
  {
    title: 'Decide before the result',
    body: 'The stack tracker asks what you expect first, and waits a fair trial before a verdict.',
  },
];

/** simplytk.com/self-improvement: the habit tracker, the diary, stacks and the focus timer. */
export default function SelfImprovementScreen() {
  useFocusEffect(hideSplash);
  return (
    <Screen>
      <Title
        eyebrow="Self-improvement"
        title="Self-improvement"
        subtitle="Habits, a diary, a stack tracker and a focus timer, private to your account."
      />
      <ToolList title="Tools" tools={TOOLS} />
      <Principles title="How it works" items={PRINCIPLES} />
      <Questions items={SELF_IMPROVEMENT_FAQS} />
      <TalkSupport />
    </Screen>
  );
}
