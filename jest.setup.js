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
