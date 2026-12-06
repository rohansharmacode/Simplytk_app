import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

// Android's own haptics need no VIBRATE permission, unlike impactAsync there.
const ignore = () => {};

export function hapticCorrect() {
  if (Platform.OS === 'android') {
    Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm).catch(ignore);
  } else {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(ignore);
  }
}

export function hapticWrong() {
  if (Platform.OS === 'android') {
    Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Reject).catch(ignore);
  } else {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(ignore);
  }
}

export function hapticFinished() {
  if (Platform.OS === 'android') {
    Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm).catch(ignore);
  } else {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(ignore);
  }
}

/** Android's long-press tick, for a menu opened by holding (iOS menus make their own). */
export function hapticLongPress() {
  if (Platform.OS === 'android') {
    Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Long_Press).catch(ignore);
  }
}

/**
 * The light tick of a picker wheel: a star, a like, a chip, a segment or a stage picked. A
 * haptic never stops the tap it rides on, so a missing or failing module is ignored.
 */
export function hapticSelect() {
  try {
    if (Platform.OS === 'android') {
      Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Segment_Tick).catch(ignore);
    } else if (Platform.OS === 'ios') {
      Haptics.selectionAsync().catch(ignore);
    }
  } catch {
    // No haptics here (a test double or an old Android build).
  }
}

/** A card lifted to be dragged (Home in edit mode): a firm tap, as a held icon lifts on iOS. */
export function hapticPickUp() {
  try {
    if (Platform.OS === 'android') {
      Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Long_Press).catch(ignore);
    } else if (Platform.OS === 'ios') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(ignore);
    }
  } catch {
    // No haptics here.
  }
}

/** A dragged card let go into its place. */
export function hapticDrop() {
  try {
    if (Platform.OS === 'android') {
      Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Gesture_End).catch(ignore);
    } else if (Platform.OS === 'ios') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(ignore);
    }
  } catch {
    // No haptics here.
  }
}
