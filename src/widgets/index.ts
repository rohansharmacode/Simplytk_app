/**
 * The iPhone home screen widgets. Each must match a `widgets[].name` of the expo-widgets
 * plugin in app.json. Load this only through src/lib/widgets/sync.ts, which checks that the
 * native module is in the build first.
 */
export { default as League } from './League';
export { default as NextDeadline } from './NextDeadline';
export { default as Streak } from './Streak';
