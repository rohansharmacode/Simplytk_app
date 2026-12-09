import { HStack, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, foregroundStyle, lineLimit, monospacedDigit, widgetURL } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import { PlatformColor } from 'react-native';

import type { LeagueWidgetProps } from '@/lib/widgets/snapshot';

/**
 * Home screen widget: the student's weekly league and place in it. The app writes its
 * props (src/lib/widgets). Everything the widget uses is declared inside the function,
 * because only the function's body reaches the widget's runtime.
 */
const League = (props: LeagueWidgetProps, environment: WidgetEnvironment) => {
  'widget';
  const dark = environment.colorScheme === 'dark';
  const tint = dark ? '#7492FF' : '#2B54E8';
  const secondary = { type: 'hierarchical', style: 'secondary' } as const;
  const medium = environment.widgetFamily === 'systemMedium';
  const root = [
    containerBackground(PlatformColor('systemBackground'), 'widget'),
    widgetURL(props.url),
  ];

  if (props.state !== 'league') {
    return (
      <VStack alignment="leading" spacing={4} modifiers={root}>
        <Text modifiers={[font({ textStyle: 'footnote', weight: 'medium' }), foregroundStyle(tint)]}>League</Text>
        <Spacer />
        <Text modifiers={[font({ textStyle: 'headline', weight: 'semibold' }), lineLimit(2)]}>Sign in to simplytk</Text>
        <Text modifiers={[font({ textStyle: 'footnote' }), foregroundStyle(secondary), lineLimit(2)]}>
          Your league shows here.
        </Text>
      </VStack>
    );
  }

  return (
    <VStack alignment="leading" spacing={2} modifiers={root}>
      <HStack>
        <Text modifiers={[font({ textStyle: 'footnote', weight: 'medium' }), foregroundStyle(tint), lineLimit(1)]}>
          {props.league}
        </Text>
        <Spacer />
        {medium ? <Text modifiers={[font({ textStyle: 'footnote' }), foregroundStyle(secondary)]}>{props.points}</Text> : null}
      </HStack>
      <Spacer />
      <HStack alignment="firstTextBaseline" spacing={4}>
        <Text modifiers={[font({ size: 40, weight: 'semibold' }), monospacedDigit()]}>{props.rank}</Text>
        <Text modifiers={[font({ textStyle: 'subheadline' }), foregroundStyle(secondary)]}>{props.of}</Text>
      </HStack>
      <Text modifiers={[font({ textStyle: 'footnote', weight: 'semibold' }), foregroundStyle(tint), lineLimit(1)]}>
        {props.zone}
      </Text>
    </VStack>
  );
};

export default createWidget('League', League, {
  state: 'signedOut',
  league: '',
  rank: '',
  of: '',
  points: '',
  zone: '',
  url: 'simplytk://ranks?board=league',
});
