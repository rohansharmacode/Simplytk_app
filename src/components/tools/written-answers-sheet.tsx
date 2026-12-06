import type { ReactNode } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/text';
import { Radius, Readable, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

/**
 * A sheet over Written Answers, for the question list and a past run: a page sheet on iOS,
 * a bottom sheet elsewhere, with a title and Done, as the application stage sheet is.
 */
export function WrittenAnswersSheet({
  visible,
  title,
  subtitle,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const ios = Platform.OS === 'ios';
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle={ios ? 'pageSheet' : 'overFullScreen'}
      transparent={!ios}
      onRequestClose={onClose}>
      <View style={[styles.backdrop, !ios && { backgroundColor: 'rgba(0,0,0,0.35)' }]}>
        {!ios ? <Pressable accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={onClose} /> : null}
        <View
          style={[
            styles.sheet,
            { backgroundColor: palette.background, paddingBottom: insets.bottom + Spacing.four },
            ios ? styles.fill : styles.bottom,
          ]}>
          <View style={styles.head}>
            <View style={styles.headText}>
              <Text accessibilityRole="header" style={[styles.title, { color: palette.text }]} numberOfLines={2}>
                {title}
              </Text>
              {subtitle ? (
                <Text style={[styles.subtitle, { color: palette.textSecondary }]} numberOfLines={2}>
                  {subtitle}
                </Text>
              ) : null}
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Done" hitSlop={10} onPress={onClose}>
              <Text style={[styles.done, { color: palette.tint }]}>Done</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={[styles.body, Readable]} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    paddingTop: Spacing.four,
  },
  fill: {
    flex: 1,
  },
  bottom: {
    maxHeight: '88%',
    borderTopLeftRadius: Radius.card,
    borderTopRightRadius: Radius.card,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.three,
  },
  headText: {
    flex: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 14,
    marginTop: 2,
  },
  done: {
    fontSize: 17,
    fontWeight: '600',
  },
  body: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.four,
    gap: Spacing.three,
  },
});
