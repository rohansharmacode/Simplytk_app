import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { GroupTitle } from '@/components/tool-kit';
import { Card, Group, Row, type Icon } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { hrefForSitePath } from '@/lib/routes';
import { openSitePath } from '@/lib/web-pages';

/**
 * The Health & Fitness and Self-improvement hubs: the tool list (each opens its native
 * screen, or its simplytk.com page where the app has none), then the questions, always open.
 */

export type HubTool = { to: string; name: string; summary: string; icon: Icon };

export function ToolList({ title, tools }: { title: string; tools: HubTool[] }) {
  return (
    <View style={styles.section}>
      <GroupTitle>{title}</GroupTitle>
      <Group>
        {tools.map((tool) => {
          const web = hrefForSitePath(tool.to).startsWith('/page?');
          return (
            <Row
              key={tool.to}
              icon={tool.icon}
              title={tool.name}
              subtitle={web ? `On simplytk.com. ${tool.summary}` : tool.summary}
              chevron
              onPress={() => openSitePath(tool.to, tool.name)}
            />
          );
        })}
      </Group>
    </View>
  );
}

export function Principles({ items, title = 'How they differ' }: { items: { title: string; body: string }[]; title?: string }) {
  const palette = usePalette();
  return (
    <View style={styles.section}>
      <GroupTitle>{title}</GroupTitle>
      {items.map((item) => (
        <Card key={item.title}>
          <Text style={[styles.title, { color: palette.text }]}>{item.title}</Text>
          <Text style={[styles.body, { color: palette.textSecondary }]}>{item.body}</Text>
        </Card>
      ))}
    </View>
  );
}

export function Questions({ items }: { items: { q: string; a: string }[] }) {
  const palette = usePalette();
  return (
    <View style={styles.section}>
      <GroupTitle>Questions</GroupTitle>
      <Card>
        {items.map((item, index) => (
          <View key={item.q} style={[styles.faq, index > 0 && { borderTopColor: palette.hair, borderTopWidth: StyleSheet.hairlineWidth }]}>
            <Text accessibilityRole="header" style={[styles.title, { color: palette.text }]}>
              {item.q}
            </Text>
            <Text style={[styles.body, { color: palette.textSecondary }]}>{item.a}</Text>
          </View>
        ))}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.two },
  title: { fontSize: 16, fontWeight: '600' },
  body: { fontSize: 15, lineHeight: 21 },
  faq: { gap: 4, paddingTop: Spacing.three },
});
