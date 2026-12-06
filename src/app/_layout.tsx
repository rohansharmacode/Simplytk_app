// One import per weight: the package's index requires all 18 Inter files, which would
// all ship in the app. These five are the weights the screens use.
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Inter_800ExtraBold } from '@expo-google-fonts/inter/800ExtraBold';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, type Theme } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { headerOptions } from '@/components/header-options';
import { Loading, Wordmark } from '@/components/ui';
import { Colors, type Scheme } from '@/constants/theme';
import { useNotificationRouting } from '@/hooks/use-notification-routing';
import { useScheme } from '@/hooks/use-palette';
import { forgetPushToken, syncPushToken } from '@/lib/push';
import { useSession } from '@/lib/session';
import { clearStars, loadStars } from '@/lib/stars';
import { clearDaily } from '@/lib/daily/store';
// Importing this keeps the splash up until the first page has loaded.
import { hideSplash } from '@/lib/splash';
import { loadAppearance } from '@/lib/appearance';
import { useWidgetSync } from '@/lib/widgets/sync';

// The saved Light, Dark or Auto choice, before the first screen draws.
loadAppearance();

/** How long the splash may wait for the stored session and the fonts before it goes. */
const SPLASH_LIMIT_MS = 4000;

export const unstable_settings = {
  // A deep link straight to a page still has the tabs underneath to go back to.
  anchor: '(tabs)',
};

function navigationTheme(scheme: Scheme): Theme {
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const palette = Colors[scheme];
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: palette.tint,
      background: palette.background,
      card: palette.surface,
      text: palette.text,
      border: palette.border,
    },
  };
}

export default function RootLayout() {
  const scheme = useScheme();
  const palette = Colors[scheme];

  const session = useSession();
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });
  const userId = session?.user.id ?? null;
  // Set when the splash has been up long enough (SPLASH_LIMIT_MS) on a slow start.
  const [waited, setWaited] = useState(false);
  // Inter is worth waiting for, but not forever: after the limit, text starts in the
  // system face and moves to Inter when it lands.
  const ready = session !== undefined && (fontsLoaded || !!fontError || waited);

  useNotificationRouting(ready);
  // The home screen widgets follow the signed-in student (iOS builds with widgets only).
  useWidgetSync(session === undefined ? undefined : userId);

  // A new student: their stars, and this device's token on their account if they allowed
  // notifications before. Signed out: nothing of the last student's stays on the device.
  useEffect(() => {
    if (userId) {
      void loadStars();
      void syncPushToken({ ask: false });
    } else {
      clearStars();
      clearDaily();
      void forgetPushToken();
    }
  }, [userId]);

  useEffect(() => {
    // Never leave the splash up if the network is slow; the page shows its own progress.
    const timer = setTimeout(() => {
      setWaited(true);
      hideSplash();
    }, SPLASH_LIMIT_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(palette.background).catch(() => {});
  }, [palette.background]);

  // The stored session is read before anything shows, so a signed-in student never sees
  // the sign-in screen flash. The splash stays up meanwhile.
  // Inter is waited for too, so text never jumps from the system face.
  if (!ready) {
    // Still reading the session after the splash went: the wordmark and a spinner on the
    // splash's colour, never a blank screen.
    if (waited) {
      return (
        <View
          accessibilityLabel="Loading"
          style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.background }}>
          <Wordmark size={28} />
          <Loading />
        </View>
      );
    }
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
    <ThemeProvider value={navigationTheme(scheme)}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={headerOptions(palette, false)}>
        <Stack.Protected guard={session === null} redirectTo="/">
          <Stack.Screen name="sign-in" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={!!session} redirectTo="/sign-in">
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="opening/[id]" options={{ title: '' }} />
          <Stack.Screen
            name="stage-sheet"
            options={{
              headerShown: false,
              presentation: 'formSheet',
              // As tall as its seven stages, with a grabber: a medium sheet, as Apple's pickers are.
              sheetAllowedDetents: 'fitToContents',
              sheetGrabberVisible: true,
              contentStyle: { backgroundColor: palette.background },
            }}
          />
          <Stack.Screen
            name="home-widgets"
            options={{
              // A page sheet on iOS: the whole list scrolls, and a swipe down closes it.
              presentation: 'modal',
              title: 'Add widget',
              contentStyle: { backgroundColor: palette.background },
            }}
          />
          <Stack.Screen
            name="welcome"
            options={{
              // The first-launch setup: its own Skip and Back, so no swipe closes it by accident.
              headerShown: false,
              presentation: 'fullScreenModal',
              gestureEnabled: false,
              contentStyle: { backgroundColor: palette.background },
            }}
          />
          <Stack.Screen
            name="challenge"
            options={{
              headerShown: false,
              presentation: 'fullScreenModal',
              gestureEnabled: false,
            }}
          />
          <Stack.Screen name="drills" options={{ title: 'Drills' }} />
          <Stack.Screen name="play/[slug]" options={{ title: '' }} />
          <Stack.Screen name="applications" options={{ title: '' }} />
          <Stack.Screen name="application/[id]" options={{ title: '' }} />
          <Stack.Screen name="application/round" options={{ title: '' }} />
          <Stack.Screen name="add-application" options={{ title: '' }} />
          <Stack.Screen name="opening-soon" options={{ title: '' }} />
          <Stack.Screen name="live" options={{ title: '' }} />
          <Stack.Screen name="pre-uni-tracker" options={{ title: '' }} />
          <Stack.Screen name="opportunities" options={{ title: '' }} />
          <Stack.Screen name="deck" options={{ title: 'New openings' }} />
          <Stack.Screen name="daily" options={{ title: '' }} />
          <Stack.Screen name="ranks" options={{ title: '' }} />
          <Stack.Screen name="oa-prep" options={{ title: '' }} />
          <Stack.Screen name="duels/index" options={{ title: '' }} />
          <Stack.Screen name="duels/[code]" options={{ title: '' }} />
          <Stack.Screen name="course/index" options={{ title: '' }} />
          <Stack.Screen name="course/[module]" options={{ title: '' }} />
          <Stack.Screen name="interview-prep" options={{ title: '' }} />
          <Stack.Screen name="mock-interview" options={{ title: '' }} />
          <Stack.Screen name="cv-rater" options={{ title: '' }} />
          <Stack.Screen name="cover-letter" options={{ title: '' }} />
          <Stack.Screen name="ps-builder" options={{ title: '' }} />
          <Stack.Screen name="study-coach" options={{ title: '' }} />
          <Stack.Screen name="post/[id]" options={{ title: '' }} />
          <Stack.Screen name="new-post" options={{ title: '' }} />
          <Stack.Screen name="clans" options={{ title: '' }} />
          <Stack.Screen name="oa-leaderboard" options={{ title: '' }} />
          <Stack.Screen name="friends" options={{ title: '' }} />
          <Stack.Screen name="profile/[username]" options={{ title: '' }} />
          <Stack.Screen name="account" options={{ title: '' }} />
          <Stack.Screen name="delete-account" options={{ title: '' }} />
          {/* Interview and CV tools */}
          <Stack.Screen name="written-answers" options={{ title: '' }} />
          <Stack.Screen name="outreach" options={{ title: '' }} />
          <Stack.Screen name="likely-questions/index" options={{ title: '' }} />
          <Stack.Screen name="likely-questions/[id]" options={{ title: '' }} />
          <Stack.Screen name="ai-interviewer" options={{ title: '' }} />
          <Stack.Screen name="quant-interview" options={{ title: '' }} />
          <Stack.Screen name="case-prep" options={{ title: '' }} />
          <Stack.Screen name="case-interview" options={{ title: '' }} />
          <Stack.Screen name="case-structure" options={{ title: '' }} />
          <Stack.Screen name="cv-template" options={{ title: '' }} />
          <Stack.Screen name="cv-rating" options={{ title: '' }} />
          {/* Interviews hub and its native pages */}
          <Stack.Screen name="interviews/index" options={{ title: '' }} />
          <Stack.Screen name="interviews/case-maths" options={{ title: '' }} />
          <Stack.Screen name="interviews/case-exhibits" options={{ title: '' }} />
          <Stack.Screen name="interviews/method" options={{ title: '' }} />
          <Stack.Screen name="interviews/engineering" options={{ title: '' }} />
          <Stack.Screen name="interviews/efds" options={{ title: '' }} />
          {/* Universities: the hub and the site's university pages. */}
          <Stack.Screen name="universities/index" options={{ title: '' }} />
          <Stack.Screen name="universities/imperial" options={{ title: '' }} />
          <Stack.Screen name="universities/tests" options={{ title: '' }} />
          <Stack.Screen name="universities/questions" options={{ title: '' }} />
          <Stack.Screen name="universities/timed" options={{ title: '' }} />
          <Stack.Screen name="universities/plan" options={{ title: '' }} />
          <Stack.Screen name="universities/grades" options={{ title: '' }} />
          <Stack.Screen name="universities/ps-guide" options={{ title: '' }} />
          <Stack.Screen name="universities/ps-review" options={{ title: '' }} />
          <Stack.Screen name="universities/programme" options={{ title: '' }} />
          <Stack.Screen name="universities/parents" options={{ title: '' }} />
          <Stack.Screen name="universities/apprenticeships" options={{ title: '' }} />
          {/* Academics: the technicals path and the revision tools. */}
          <Stack.Screen name="academics" options={{ title: '' }} />
          <Stack.Screen name="learn/index" options={{ title: '' }} />
          <Stack.Screen
            name="learn/lesson/[lessonId]"
            options={{ headerShown: false, presentation: 'fullScreenModal', gestureEnabled: false }}
          />
          <Stack.Screen
            name="learn/review/[trackId]"
            options={{ headerShown: false, presentation: 'fullScreenModal', gestureEnabled: false }}
          />
          <Stack.Screen name="flashcards/index" options={{ title: '' }} />
          <Stack.Screen name="flashcards/[deckId]" options={{ title: '' }} />
          <Stack.Screen name="a-level-computer-science-flashcards" options={{ title: '' }} />
          <Stack.Screen name="periodic-table" options={{ title: '' }} />
          <Stack.Screen name="physics-equations" options={{ title: '' }} />
          {/* Guides, resources, legal and info pages, firm pages */}
          <Stack.Screen name="guides/index" options={{ title: '' }} />
          <Stack.Screen name="guides/[slug]" options={{ title: '' }} />
          <Stack.Screen name="resources" options={{ title: '' }} />
          <Stack.Screen name="playbook-free" options={{ title: '' }} />
          <Stack.Screen name="societies" options={{ title: '' }} />
          <Stack.Screen name="submit-opening" options={{ title: '' }} />
          <Stack.Screen name="leave-a-review" options={{ title: '' }} />
          <Stack.Screen name="explore" options={{ title: '' }} />
          <Stack.Screen name="company/[slug]" options={{ title: '' }} />
          <Stack.Screen name="research-internships" options={{ title: '' }} />
          {/* The dashboard's tabs and the pages around Progress. */}
          <Stack.Screen name="deadlines" options={{ title: '' }} />
          <Stack.Screen name="alerts" options={{ title: '' }} />
          <Stack.Screen name="documents" options={{ title: '' }} />
          <Stack.Screen name="my-stats" options={{ title: '' }} />
          <Stack.Screen name="season" options={{ title: '' }} />
          <Stack.Screen name="detection" options={{ title: '' }} />
          <Stack.Screen name="rewards" options={{ title: '' }} />
          <Stack.Screen name="quest" options={{ title: '' }} />
          <Stack.Screen name="practice" options={{ title: '' }} />
          <Stack.Screen name="track" options={{ title: '' }} />
          {/* Health & Fitness and Self-improvement */}
          <Stack.Screen name="health-fitness" options={{ title: '' }} />
          <Stack.Screen name="body-fat-calculator" options={{ title: '' }} />
          <Stack.Screen name="tdee-calculator" options={{ title: '' }} />
          <Stack.Screen name="one-rep-max" options={{ title: '' }} />
          <Stack.Screen name="plate-calculator" options={{ title: '' }} />
          <Stack.Screen name="cut-or-bulk" options={{ title: '' }} />
          <Stack.Screen name="lift-log" options={{ title: '' }} />
          <Stack.Screen name="strength-score" options={{ title: '' }} />
          <Stack.Screen name="self-improvement" options={{ title: '' }} />
          <Stack.Screen name="habit-tracker" options={{ title: '' }} />
          <Stack.Screen name="diary" options={{ title: '' }} />
          <Stack.Screen name="stacks" options={{ title: '' }} />
          <Stack.Screen name="focus" options={{ title: '' }} />
          <Stack.Screen name="study" options={{ title: '' }} />
          <Stack.Screen name="tmua-logic" options={{ title: '' }} />
        </Stack.Protected>
        {/* Legal and info pages open signed out too. */}
        <Stack.Screen name="privacy" options={{ title: '' }} />
        <Stack.Screen name="terms" options={{ title: '' }} />
        <Stack.Screen name="how-we-list" options={{ title: '' }} />
        <Stack.Screen name="why-simplytk" options={{ title: '' }} />
        <Stack.Screen name="contact" options={{ title: '' }} />
        {/* Signed out it offers the same report as an email. */}
        <Stack.Screen name="feedback" options={{ title: '' }} />
        <Stack.Screen name="page" options={{ title: '' }} />
      </Stack>
    </ThemeProvider>
    </GestureHandlerRootView>
  );
}
