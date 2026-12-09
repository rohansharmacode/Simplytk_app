import { SymbolView } from 'expo-symbols';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Rep } from '@/components/mascot/rep';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { IconTile, type Icon } from '@/components/ui';
import { Moment, Press, Radius, Spacing, Type } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { packRows, WIDGETS, type HomeLayout } from '@/lib/home-widgets/layout';
import type { RepCue } from '@/lib/mascot';

/**
 * The pieces of the first-launch setup (src/app/welcome.tsx), after the website's /welcome:
 * answers as large rows, blue with a tick when picked, a short progress line, and a small
 * picture of the Home the answers build.
 */

const ease = Easing.out(Easing.cubic);

/**
 * One answer. A full-width row of at least 52 pt: the label, an optional hint under it and a
 * tick on the right. Picked, it takes the soft blue fill and a blue edge. A selection tick
 * plays on each tap.
 */
export function OptionCard({
  label,
  hint,
  selected,
  onPress,
  multi,
  icon,
}: {
  label: string;
  hint?: string;
  selected: boolean;
  onPress: () => void;
  /** Several can be picked (a checkbox) rather than one (a radio button). */
  multi: boolean;
  icon?: Icon;
}) {
  const palette = usePalette();
  return (
    <PressableScale
      accessibilityRole={multi ? 'checkbox' : 'radio'}
      accessibilityState={{ checked: selected }}
      accessibilityLabel={hint ? `${label}, ${hint}` : label}
      onPress={onPress}
      haptic
      scaleTo={Press.cardScale}
      style={[
        styles.option,
        {
          backgroundColor: selected ? palette.tintSoft : palette.surface,
          borderColor: selected ? palette.tint : palette.hair,
        },
      ]}>
      {icon ? <IconTile icon={icon} size={32} /> : null}
      <View style={styles.optionText}>
        <Text style={[styles.optionLabel, { color: palette.text }]}>{label}</Text>
        {hint ? <Text style={[styles.optionHint, { color: palette.textSecondary }]}>{hint}</Text> : null}
      </View>
      <SymbolView
        name={
          selected
            ? { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }
            : { ios: 'circle', android: 'radio_button_unchecked', web: 'radio_button_unchecked' }
        }
        tintColor={selected ? palette.tint : palette.faint}
        size={22}
      />
    </PressableScale>
  );
}

/**
 * Rep with a friendly line for the step, in a speech bubble on the card fill. Rep is decorative;
 * the bubble's text is read out. Kept small, so the question stays the page's headline.
 */
export function RepSays({ cue, size = 88 }: { cue: RepCue; size?: number }) {
  const palette = usePalette();
  return (
    <View style={styles.says}>
      <Rep pose={cue.pose} size={size} />
      <View style={[styles.bubble, { backgroundColor: palette.surface }]}>
        {/* The bubble's tail, pointing back at Rep. */}
        <View style={[styles.tail, { backgroundColor: palette.surface }]} />
        <Text style={[styles.bubbleText, { color: palette.text }]}>{cue.line}</Text>
      </View>
    </View>
  );
}

/** How far through the questions: a 4 pt line that eases to each step (200 ms, Reduce Motion jumps). */
export function StepProgress({ index, count }: { index: number; count: number }) {
  const palette = usePalette();
  const fill = useSharedValue((index + 1) / count);
  useEffect(() => {
    fill.set(withTiming((index + 1) / count, { duration: Moment.progressMs, easing: ease, reduceMotion: ReduceMotion.System }));
  }, [index, count, fill]);
  const fillStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: fill.get() }] }));
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Step ${index + 1} of ${count}`}
      accessibilityValue={{ min: 1, max: count, now: index + 1 }}
      style={[styles.track, { backgroundColor: palette.raised }]}>
      <Animated.View style={[styles.fill, { backgroundColor: palette.tint }, fillStyle]} />
    </View>
  );
}

/**
 * Home in miniature: each card as a tile in its place, small ones two to a row, so the
 * student sees the shape of their Home before they finish.
 */
export function HomePreview({ layout }: { layout: HomeLayout }) {
  const palette = usePalette();
  const items = layout.items.filter((item) => WIDGETS.has(item.id));
  const names = items.map((item) => WIDGETS.get(item.id)!.title);
  return (
    <View
      accessible
      accessibilityLabel={items.length ? `Your Home: ${names.join(', ')}` : 'Your Home is empty'}
      style={[styles.preview, { backgroundColor: palette.raised }]}>
      {items.length === 0 ? (
        <Text style={[styles.previewEmpty, { color: palette.textSecondary }]}>Pick at least one card for your Home.</Text>
      ) : (
        packRows(items).map((row) => (
          <View key={row.map((index) => items[index].id).join('+')} style={styles.previewRow}>
            {row.map((index) => {
              const widget = WIDGETS.get(items[index].id)!;
              const lead = items[index].id === 'daily';
              return (
                <View
                  key={widget.id}
                  style={[
                    styles.previewTile,
                    items[index].size === 'small' ? styles.previewHalf : null,
                    { backgroundColor: lead ? palette.tint : palette.surface },
                  ]}>
                  <SymbolView
                    name={{ ...widget.icon, web: widget.icon.android }}
                    tintColor={lead ? palette.onTint : palette.tint}
                    size={14}
                  />
                  <Text numberOfLines={1} style={[styles.previewLabel, { color: lead ? palette.onTint : palette.text }]}>
                    {widget.title}
                  </Text>
                </View>
              );
            })}
            {row.length === 1 && items[row[0]].size === 'small' ? <View style={styles.previewHalf} /> : null}
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  says: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  bubble: {
    flex: 1,
    minWidth: 0,
    borderRadius: Radius.card,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
  },
  tail: {
    position: 'absolute',
    left: -5,
    top: '50%',
    marginTop: -6,
    width: 12,
    height: 12,
    borderRadius: 2,
    transform: [{ rotate: '45deg' }],
  },
  bubbleText: {
    ...Type.subhead,
    fontWeight: '500',
  },
  option: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderRadius: Radius.card,
    borderWidth: 1.5,
  },
  optionText: {
    flex: 1,
    gap: 2,
  },
  optionLabel: {
    ...Type.callout,
    fontWeight: '500',
  },
  optionHint: {
    ...Type.footnote,
  },
  track: {
    width: 160,
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  fill: {
    height: 4,
    width: '100%',
    transformOrigin: 'left',
  },
  preview: {
    borderRadius: Radius.card,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  previewEmpty: {
    ...Type.footnote,
    textAlign: 'center',
    paddingVertical: Spacing.four,
  },
  previewRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  previewTile: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    height: 36,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.small,
  },
  previewHalf: {
    flex: 1,
    minWidth: 0,
  },
  previewLabel: {
    ...Type.caption,
    fontWeight: '500',
    flexShrink: 1,
  },
});
