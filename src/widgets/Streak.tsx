import { HStack, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, foregroundStyle, lineLimit, monospacedDigit, widgetURL } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import { PlatformColor } from 'react-native';

import type { StreakWidgetProps } from '@/lib/widgets/snapshot';

/**
 * Home screen widget: the daily challenge streak and whether today's challenge is done.
 * The app writes its props (src/lib/widgets). Everything the widget uses is declared
 * inside the function, because only the function's body reaches the widget's runtime.
 */
const Streak = (props: StreakWidgetProps, environment: WidgetEnvironment) => {
  'widget';
  const dark = environment.colorScheme === 'dark';
  const tint = dark ? '#7492FF' : '#2B54E8';
  const amber = dark ? '#F7B05B' : '#A9470A';
  const success = dark ? '#3DD598' : '#057450';
  const secondary = { type: 'hierarchical', style: 'secondary' } as const;
  const medium = environment.widgetFamily === 'systemMedium';
  const root = [
    containerBackground(PlatformColor('systemBackground'), 'widget'),
    widgetURL(props.url),
  ];

  if (props.state !== 'streak') {
    return (
      <VStack alignment="leading" spacing={4} modifiers={root}>
        <Text modifiers={[font({ textStyle: 'footnote', weight: 'medium' }), foregroundStyle(tint)]}>Daily challenge</Text>
        <Spacer />
        <Text modifiers={[font({ textStyle: 'headline', weight: 'semibold' }), lineLimit(2)]}>Sign in to simplytk</Text>
        <Text modifiers={[font({ textStyle: 'footnote' }), foregroundStyle(secondary), lineLimit(2)]}>
          Your streak shows here.
        </Text>
      </VStack>
    );
  }

  return (
    <VStack alignment="leading" spacing={2} modifiers={root}>
      <HStack>
        <Text modifiers={[font({ textStyle: 'footnote', weight: 'medium' }), foregroundStyle(tint)]}>Daily challenge</Text>
        <Spacer />
        {medium ? <Text modifiers={[font({ textStyle: 'footnote' }), foregroundStyle(secondary)]}>{props.best}</Text> : null}
      </HStack>
      <Spacer />
      <HStack alignment="firstTextBaseline" spacing={4}>
        <Image systemName="flame.fill" color={amber} size={22} />
        <Text modifiers={[font({ size: 40, weight: 'semibold' }), monospacedDigit()]}>{String(props.streak)}</Text>
        <Text modifiers={[font({ textStyle: 'subheadline' }), foregroundStyle(secondary)]}>{props.streakLabel}</Text>
      </HStack>
      <HStack spacing={4}>
        <Image
          systemName={props.done ? 'checkmark.circle.fill' : 'circle'}
          color={props.done ? success : tint}
          size={13}
        />
        <Text
          modifiers={[
            font({ textStyle: 'footnote', weight: 'semibold' }),
            foregroundStyle(props.done ? success : tint),
            lineLimit(1),
          ]}>
          {props.status}
        </Text>
      </HStack>
    </VStack>
  );
};

export default createWidget('Streak', Streak, {
  state: 'signedOut',
  streak: 0,
  streakLabel: '',
  done: false,
  status: '',
  best: '',
  url: 'simplytk://daily',
});
