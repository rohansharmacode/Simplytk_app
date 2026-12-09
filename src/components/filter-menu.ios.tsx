import { Button, Host, Menu, RNHostView, Section, Toggle } from '@expo/ui/swift-ui';
import { disabled, menuActionDismissBehavior } from '@expo/ui/swift-ui/modifiers';
import { useState } from 'react';
import { View } from 'react-native';

import type { FilterMenuAction, FilterMenuProps } from './filter-menu';

export type { FilterMenuAction } from './filter-menu';

type SFSymbol = NonNullable<React.ComponentProps<typeof Toggle>['systemImage']>;

/**
 * The tracker's filter menu on iOS: @expo/ui's MenuView with two changes testers asked for.
 * A multi-choice filter (`keepOpen`) leaves the menu up, so seven filters are seven taps, not
 * seven menus. And the trigger is sized from its own measured layout: in a horizontal row the
 * host had no width of its own, and the chips after it were drawn over it.
 */
export function FilterMenu({ actions, onPressAction, children }: FilterMenuProps) {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const render = (action: FilterMenuAction): React.ReactNode => {
    if (action.attributes?.hidden) return null;
    const id = action.id ?? action.title;
    const systemImage = typeof action.image === 'string' ? (action.image as SFSymbol) : undefined;
    if (action.subactions?.length) {
      const children = action.subactions.map(render);
      return action.displayInline ? (
        <Section key={id} title={action.title}>
          {children}
        </Section>
      ) : (
        <Menu key={id} label={action.title} systemImage={systemImage}>
          {children}
        </Menu>
      );
    }
    const modifiers = [
      ...(action.attributes?.disabled ? [disabled(true)] : []),
      ...(action.keepOpen ? [menuActionDismissBehavior('disabled')] : []),
    ];
    if (action.state === 'on' || action.state === 'off') {
      return (
        <Toggle
          key={id}
          label={action.title}
          systemImage={systemImage}
          isOn={action.state === 'on'}
          onIsOnChange={() => onPressAction(id)}
          modifiers={modifiers.length ? modifiers : undefined}
        />
      );
    }
    return (
      <Button
        key={id}
        label={action.title}
        systemImage={systemImage}
        role={action.attributes?.destructive ? 'destructive' : undefined}
        modifiers={modifiers.length ? modifiers : undefined}
        onPress={() => onPressAction(id)}
      />
    );
  };
  return (
    <Host style={size ?? undefined} ignoreSafeArea="all">
      <Menu
        label={
          <RNHostView matchContents>
            <View
              onLayout={({ nativeEvent: { layout } }) => {
                if (!size || size.width !== layout.width || size.height !== layout.height) {
                  setSize({ width: layout.width, height: layout.height });
                }
              }}>
              {children}
            </View>
          </RNHostView>
        }>
        {actions.map(render)}
      </Menu>
    </Host>
  );
}
