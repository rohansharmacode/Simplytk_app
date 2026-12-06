import { HStack, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, foregroundStyle, lineLimit, padding, widgetURL } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import { PlatformColor } from 'react-native';

import type { DeadlineWidgetProps } from '@/lib/widgets/snapshot';

/**
 * Home screen widget: the soonest deadline among the student's starred openings. The app
 * writes its props (src/lib/widgets). Everything the widget uses is declared inside the
 * function, because only the function's body reaches the widget's runtime.
 */
const NextDeadline = (props: DeadlineWidgetProps, environment: WidgetEnvironment) => {
  'widget';
  const dark = environment.colorScheme === 'dark';
  const tint = dark ? '#7492FF' : '#2B54E8';
  const urgent = dark ? '#FF7B6B' : '#B42318';
  const secondary = { type: 'hierarchical', style: 'secondary' } as const;
  const medium = environment.widgetFamily === 'systemMedium';
  const root = [
    containerBackground(PlatformColor('systemBackground'), 'widget'),
    widgetURL(props.url),
  ];

  if (props.state !== 'deadline') {
    return (
      <VStack alignment="leading" spacing={4} modifiers={root}>
        <Text modifiers={[font({ textStyle: 'footnote', weight: 'medium' }), foregroundStyle(tint)]}>Next deadline</Text>
        <Spacer />
        <Text modifiers={[font({ textStyle: 'headline', weight: 'semibold' }), lineLimit(2)]}>
          {props.state === 'signedOut' ? 'Sign in to simplytk' : 'No starred deadlines'}
        </Text>
        <Text modifiers={[font({ textStyle: 'footnote' }), foregroundStyle(secondary), lineLimit(2)]}>
          {props.state === 'signedOut' ? 'Your deadlines show here.' : 'Star an opening to count down to it.'}
        </Text>
      </VStack>
    );
  }

  return (
    <VStack alignment="leading" spacing={2} modifiers={root}>
      <HStack>
        <Text modifiers={[font({ textStyle: 'footnote', weight: 'medium' }), foregroundStyle(tint)]}>Next deadline</Text>
        <Spacer />
        {medium ? (
          <Text modifiers={[font({ textStyle: 'footnote' }), foregroundStyle(secondary)]}>{props.date}</Text>
        ) : null}
      </HStack>
      <Spacer />
      <Text modifiers={[font({ textStyle: 'headline', weight: 'semibold' }), lineLimit(1)]}>{props.firm}</Text>
      <Text modifiers={[font({ textStyle: 'subheadline' }), foregroundStyle(secondary), lineLimit(medium ? 1 : 2)]}>
        {props.role}
      </Text>
      <HStack modifiers={[padding({ top: 4 })]}>
        <Text
          modifiers={[
            font({ textStyle: 'footnote', weight: 'semibold' }),
            foregroundStyle(props.urgent ? urgent : tint),
          ]}>
          {props.countdown}
        </Text>
        <Spacer />
        {medium && props.more ? (
          <Text modifiers={[font({ textStyle: 'footnote' }), foregroundStyle(secondary)]}>{props.more}</Text>
        ) : null}
      </HStack>
    </VStack>
  );
};

export default createWidget('NextDeadline', NextDeadline, {
  state: 'signedOut',
  firm: '',
  role: '',
  countdown: '',
  date: '',
  urgent: false,
  more: '',
  url: 'simplytk://tracker',
});
