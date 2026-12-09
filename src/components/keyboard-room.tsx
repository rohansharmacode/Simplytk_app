import type { ReactNode } from "react";
import { useContext } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet } from "react-native";
import { HeaderHeightContext } from "expo-router/react-navigation";

/**
 * Keeps inputs above the keyboard on Android. Android apps are edge to edge, so the window no
 * longer resizes for the keyboard and `automaticallyAdjustKeyboardInsets` is iOS only. On iOS
 * this renders the children as they are, so a scroll view stays the screen's root view and the
 * large title still follows it.
 */
export function KeyboardRoom({ children }: { children: ReactNode }) {
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  if (Platform.OS !== "android") return children;
  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior="padding"
      keyboardVerticalOffset={headerHeight}
    >
      {children}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({ flex: { flex: 1 } });
