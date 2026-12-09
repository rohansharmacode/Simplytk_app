import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet } from 'react-native';

import { Text } from '@/components/text';
import { courseDrillIcon } from '@/components/tools/course-icons';
import { usePalette } from '@/hooks/use-palette';
import { coursePathFor, drillChipLabel } from '@/lib/course';
import type { CourseDrill } from '@/lib/site-api';
import { openSitePath } from '@/lib/web-pages';

/**
 * A module's drill as a small link: the drill's icon and its name without the word "drill",
 * as on the site's module map. It opens the drill's native screen where there is one.
 */
export function CourseDrillLink({ drill }: { drill: CourseDrill }) {
  const palette = usePalette();
  const icon = courseDrillIcon(drill.to);
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={drill.label}
      hitSlop={8}
      onPress={() => openSitePath(coursePathFor(drill), drill.label)}
      style={({ pressed }) => [styles.link, { backgroundColor: palette.tintSoft }, pressed && { opacity: 0.6 }]}>
      <SymbolView name={{ ...icon, web: icon.android }} tintColor={palette.tint} size={13} />
      <Text style={[styles.label, { color: palette.tint }]} numberOfLines={1}>
        {drillChipLabel(drill.label)}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '100%',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  label: {
    flexShrink: 1,
    fontSize: 13,
    fontWeight: '600',
  },
});
