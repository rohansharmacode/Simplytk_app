// Reanimated and Worklets run their web implementation under Jest (their testing guides).
require('react-native-reanimated').setUpTests();
// Gesture Handler's own mocks for its native module.
require('react-native-gesture-handler/jestSetup');
