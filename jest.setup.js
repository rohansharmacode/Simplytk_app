// Reanimated and Worklets run their web implementation under Jest (their testing guides).
require('react-native-reanimated').setUpTests();
// Gesture Handler's own mocks for its native module.
require('react-native-gesture-handler/jestSetup');
// Expo Router's link menus are native views it only loads in a bridgeless iOS app, so under
// Jest a Link with a Link.Menu draws nothing. Stand in plain views: the link renders its
// trigger, and each menu action is a button labelled "Menu: <title>".
jest.mock('expo-router/build/link/preview/native', () => {
  const { createElement, Fragment } = require('react');
  const { Pressable, Text, View } = require('react-native');
  const passThrough = ({ children }) => createElement(Fragment, null, children);
  return {
    NativeLinkPreview: passThrough,
    NativeLinkPreviewContent: () => null,
    LinkZoomTransitionEnabler: () => null,
    LinkZoomTransitionSource: passThrough,
    LinkZoomTransitionAlignmentRectDetector: passThrough,
    NativeLinkPreviewAction: ({ title, onSelected, children }) =>
      createElement(
        View,
        null,
        title
          ? createElement(Pressable, { accessibilityLabel: `Menu: ${title}`, onPress: onSelected }, createElement(Text, null, title))
          : null,
        children,
      ),
  };
});
// @expo/ui's menu is a SwiftUI and Compose view, which Jest can't draw. Stand in plain views:
// each menu action is a button with its title.
jest.mock('@expo/ui/community/menu', () => {
  const { createElement } = require('react');
  const { Pressable, Text, View } = require('react-native');
  const flat = (actions) => actions.flatMap((action) => (action.subactions ? flat(action.subactions) : [action]));
  function MenuView({ actions = [], onPressAction, children }) {
    return createElement(
      View,
      null,
      children,
      flat(actions).map((action) =>
        createElement(
          Pressable,
          {
            key: action.id,
            accessibilityRole: 'menuitem',
            accessibilityLabel: `Menu: ${action.title}`,
            accessibilityState: { checked: action.state === 'on' },
            onPress: () => onPressAction?.({ nativeEvent: { event: action.id } }),
          },
          createElement(Text, null, action.title),
        ),
      ),
    );
  }
  return { __esModule: true, MenuView };
});
// The tracker's filter menu draws SwiftUI on iOS; in Jest it is the stand-in menu above.
jest.mock('@/components/filter-menu', () => {
  const { createElement } = require('react');
  const { MenuView } = require('@expo/ui/community/menu');
  function FilterMenu({ actions, onPressAction, children }) {
    return createElement(MenuView, { actions, onPressAction: (event) => onPressAction(event.nativeEvent.event) }, children);
  }
  return { __esModule: true, FilterMenu };
});
