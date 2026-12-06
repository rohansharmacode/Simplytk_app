import { StyleSheet } from 'react-native';

import { Text } from '@/components/text';
import { Card, Kicker } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { LAUNCH_PASS_KICKER, launchPassLine } from '@/lib/launch-pass';
import type { LaunchPass } from '@/lib/site-api';

/**
 * Home's note while the launch week runs: who it is for and the day it ends. Not a button and
 * no link anywhere: the week is a gift, and the iOS app sells nothing (guideline 3.1.1).
 */
export function LaunchPassCard({ pass, now }: { pass: LaunchPass | null; now: Date }) {
  const palette = usePalette();
  const line = launchPassLine(pass, now);
  if (!line) return null;
  return (
    <Card style={styles.card}>
      <Kicker color={palette.tint}>{LAUNCH_PASS_KICKER}</Kicker>
      <Text type="body" style={{ color: palette.text }}>
        {line}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.one,
  },
});
