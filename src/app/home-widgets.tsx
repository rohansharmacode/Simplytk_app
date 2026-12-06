import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { GlassButton, Group, Kicker, Row, Screen, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { featureShown } from '@/lib/home-widgets/catalogue';
import { addWidget, hasWidget, WIDGET_GROUPS } from '@/lib/home-widgets/layout';
import { editLayout, startEditing, useHomeLayout } from '@/lib/home-widgets/store';

/**
 * The "Add widget" sheet from Edit Home: every card Home can hold, grouped as in More, with a
 * plus on each one not on Home yet. Adding puts the card at the end of Home.
 */
export default function HomeWidgetsScreen() {
  const palette = usePalette();
  const { draft, saved } = useHomeLayout();
  const layout = draft ?? saved;
  // Opened without Edit Home (a link straight here): start an edit so adding a card works.
  useEffect(() => {
    startEditing();
  }, []);

  return (
    <Screen>
      <Title
        title="Add widget"
        subtitle="Cards with numbers show your own. The rest open the feature in one tap."
        actions={<GlassButton icon={{ ios: 'checkmark', android: 'check' }} label="Done" onPress={() => router.back()} />}
      />
      {WIDGET_GROUPS.map((group) => {
        const widgets = group.widgets.filter((widget) => featureShown(widget, Platform.OS));
        if (widgets.length === 0) return null;
        return (
          <View key={group.title} style={styles.section}>
            <View style={styles.sectionTitle}>
              <Kicker>{group.title}</Kicker>
            </View>
            <Group>
              {widgets.map((widget) => {
                const added = hasWidget(layout, widget.id);
                return (
                  <Row
                    key={widget.id}
                    icon={widget.icon}
                    title={widget.title}
                    subtitle={widget.live ? `Live · ${widget.line}` : widget.line}
                    accessibilityLabel={`${widget.title}, ${added ? 'on Home' : 'add to Home'}`}
                    onPress={added ? undefined : () => editLayout((current) => addWidget(current, widget.id))}
                    trailing={
                      <SymbolView
                        name={
                          added
                            ? { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }
                            : { ios: 'plus.circle.fill', android: 'add_circle', web: 'add_circle' }
                        }
                        tintColor={added ? palette.success : palette.tint}
                        size={24}
                      />
                    }
                  />
                );
              })}
            </Group>
          </View>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.two,
  },
  sectionTitle: {
    marginLeft: Spacing.four,
  },
});
