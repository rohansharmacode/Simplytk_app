import * as Clipboard from 'expo-clipboard';
import Constants from 'expo-constants';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type ComponentRef, type Ref } from 'react';
import { ActivityIndicator, AppState, BackHandler, Platform, StyleSheet, View, type HostInstance } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import type {
  ShouldStartLoadRequest,
  WebViewErrorEvent,
  WebViewMessageEvent,
  WebViewNavigation,
  WebViewOpenWindowEvent,
} from 'react-native-webview/lib/WebViewTypes';

import { LoadError } from '@/components/load-error';
import { useKeyboardOverlap } from '@/hooks/use-keyboard-overlap';
import { usePalette } from '@/hooks/use-palette';
import { getSiteState, markFirstPageLoaded, updateSiteState } from '@/lib/app-state';
import { bridgeScript, navigateScript, parseBridgeMessage, replyScript, scrollToTopOrGoScript } from '@/lib/bridge';
import { shareFile } from '@/lib/files';
import { openOutside, shareLink } from '@/lib/open';
import { requestPushToken } from '@/lib/push';
import { useSession } from '@/lib/session';
import { signInScript, webSessionFor } from '@/lib/web-session';
import { classifyUrl, cleanTitle, isIgnorableLoadError, isSiteUrl, SITE_HOSTS, siteUrl } from '@/lib/site';
import { hideSplash } from '@/lib/splash';

const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';

/** The bridge for the signed-in student: it wipes a web sign-in kept for anyone else. */
const bridgeFor = (userId: string | null | undefined) =>
  bridgeScript({
    platform: Platform.OS,
    appVersion: APP_VERSION,
    siteHosts: SITE_HOSTS,
    userId,
  });

/**
 * Appended to the web view's user agent. On iOS it also carries the token the site already
 * uses for its Capacitor app, so simplytk.com hides every purchase, as the App Store requires.
 */
const USER_AGENT =
  Platform.OS === 'ios' ? `simplytk-app/${APP_VERSION} simplytk-ios-app` : `simplytk-app/${APP_VERSION}`;

export type SiteWebViewHandle = {
  /** Show a site path, e.g. from a deep link or notification. */
  navigate: (path: string) => void;
  /** Tab tapped again: scroll to the top, or if already there, go to `path`. */
  scrollToTopOrGo: (path: string) => void;
};

type Props = {
  /** Site path loaded first, e.g. `/internship-tracker`. */
  initialPath: string;
  /** Pad for the status bar; screens with a native header don't need it. */
  insetTop?: boolean;
  onTitleChange?: (title: string) => void;
  onUrlChange?: (url: string) => void;
  ref?: Ref<SiteWebViewHandle>;
};

/**
 * One simplytk.com WebView with the app's navigation policy: simplytk pages stay inside,
 * other sites open in the in-app browser, mail/WhatsApp/store links go to their apps.
 */
export function SiteWebView({ initialPath, insetTop, onTitleChange, onUrlChange, ref }: Props) {
  const palette = usePalette();
  const webRef = useRef<ComponentRef<typeof WebView>>(null);
  const containerRef = useRef<HostInstance>(null);
  const keyboardOverlap = useKeyboardOverlap(containerRef);
  const session = useSession();
  // undefined while the stored session is still being read, so nothing is wiped by mistake.
  const userId = session === undefined ? undefined : (session?.user.id ?? null);
  const bridge = useMemo(() => bridgeFor(userId), [userId]);

  const [source, setSource] = useState(() => ({ uri: siteUrl(initialPath) }));
  // Bumped to remount the WebView after a failed load or a crashed web process.
  const [instance, setInstance] = useState(0);
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState(false);
  // Until the first page has drawn, a spinner instead of a blank white screen.
  const [painted, setPainted] = useState(false);

  const currentUrl = useRef(source.uri);
  const failedUrl = useRef<string | null>(null);
  const canGoBack = useRef(false);
  const hasLoaded = useRef(false);
  // What this WebView last reported, to spot changes made in another tab.
  const reported = useRef<{ dark: boolean; signedIn: boolean } | null>(null);
  // The student this web view was last signed in for, so it tries once per student.
  const signInTried = useRef<string | null>(null);

  const remount = useCallback((uri: string) => {
    hasLoaded.current = false;
    failedUrl.current = null;
    setSource({ uri });
    setInstance((value) => value + 1);
    setFailed(false);
    setProgress(0);
    setPainted(false);
  }, []);

  // Another student (or nobody) now: start again from the first page, so the bridge wipes the
  // previous student's simplytk.com sign-in before the site reads it.
  const shownFor = useRef(userId);
  useEffect(() => {
    if (shownFor.current === userId) return;
    shownFor.current = userId;
    remount(siteUrl(initialPath));
  }, [userId, initialPath, remount]);

  useImperativeHandle(
    ref,
    () => ({
      navigate(path: string) {
        const url = siteUrl(path);
        if (hasLoaded.current && !failedUrl.current) {
          webRef.current?.injectJavaScript(navigateScript(url));
        } else {
          remount(url);
        }
      },
      scrollToTopOrGo(path: string) {
        if (failedUrl.current) return;
        webRef.current?.injectJavaScript(scrollToTopOrGoScript(siteUrl(path)));
      },
    }),
    [remount],
  );

  useFocusEffect(
    useCallback(() => {
      // Signed in, out, or switched theme in another tab while this one was hidden.
      const shared = getSiteState();
      const mine = reported.current;
      if (
        mine &&
        shared.signedIn !== null &&
        shared.dark !== null &&
        (mine.signedIn !== shared.signedIn || mine.dark !== shared.dark)
      ) {
        webRef.current?.reload();
      }

      if (Platform.OS !== 'android') return;
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        if (!canGoBack.current) return false;
        webRef.current?.goBack();
        return true;
      });
      return () => subscription.remove();
    }, []),
  );

  const onShouldStartLoadWithRequest = useCallback((request: ShouldStartLoadRequest) => {
    // iOS: iframes (Stripe, embeds) load freely. Android reports every frame as top.
    if (!request.isTopFrame) return true;
    const action = classifyUrl(request.url);
    if (action === 'webview') return true;
    if (action !== 'block') void openOutside(request.url, action);
    return false;
  }, []);

  const onOpenWindow = useCallback(({ nativeEvent }: WebViewOpenWindowEvent) => {
    const url = nativeEvent.targetUrl;
    const action = classifyUrl(url);
    if (action === 'webview') {
      webRef.current?.injectJavaScript(navigateScript(url));
    } else if (action !== 'block') {
      void openOutside(url, action);
    }
  }, []);

  const onMessage = useCallback(
    ({ nativeEvent }: WebViewMessageEvent) => {
      const message = parseBridgeMessage(nativeEvent.data);
      if (!message) return;
      const fromSite = isSiteUrl(nativeEvent.url);

      switch (message.type) {
        case 'state':
          if (!fromSite) return;
          reported.current = { dark: message.dark, signedIn: message.signedIn };
          updateSiteState({ dark: message.dark, signedIn: message.signedIn });
          // Signed in to the app but not on the page: sign the page in as the same student,
          // once (testers met a 1v1 and the live tracker asking them to sign in again).
          if (!message.signedIn && userId && signInTried.current !== userId) {
            signInTried.current = userId;
            void webSessionFor(userId).then((session) => {
              if (session) webRef.current?.injectJavaScript(signInScript(session, SITE_HOSTS));
            });
          }
          onTitleChange?.(cleanTitle(message.title));
          return;
        case 'share':
          void shareLink(message);
          return;
        case 'copy':
          if (!fromSite) return;
          void Clipboard.setStringAsync(message.text);
          return;
        case 'file':
          if (!fromSite) return;
          void shareFile(message);
          return;
        case 'push:request':
          if (!fromSite) return;
          void requestPushToken().then((result) => {
            webRef.current?.injectJavaScript(replyScript(message.id, result));
          });
          return;
      }
    },
    [onTitleChange, userId],
  );

  const onNavigationStateChange = useCallback(
    (navigation: WebViewNavigation) => {
      canGoBack.current = navigation.canGoBack;
      if (navigation.url) {
        currentUrl.current = navigation.url;
        onUrlChange?.(navigation.url);
      }
    },
    [onUrlChange],
  );

  const onError = useCallback(({ nativeEvent }: WebViewErrorEvent) => {
    if (isIgnorableLoadError(nativeEvent)) return;
    failedUrl.current = nativeEvent.url || currentUrl.current;
    setFailed(true);
  }, []);

  const onLoadEnd = useCallback(() => {
    setPainted(true);
    hideSplash();
    markFirstPageLoaded();
  }, []);

  const retry = useCallback(() => {
    remount(failedUrl.current ?? currentUrl.current);
  }, [remount]);

  // Coming back to the app (often after reconnecting) retries a page that failed to load.
  useEffect(() => {
    if (!failed) return;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') retry();
    });
    return () => subscription.remove();
  }, [failed, retry]);

  const edges: Edge[] = insetTop ? ['top', 'bottom'] : ['bottom'];
  const loading = progress > 0 && progress < 1 && !failed;

  return (
    <SafeAreaView edges={edges} style={[styles.fill, { backgroundColor: palette.background }]}>
      <View ref={containerRef} style={[styles.fill, { paddingBottom: keyboardOverlap }]}>
        <WebView
          key={instance}
          ref={webRef}
          source={source}
          style={[styles.fill, { backgroundColor: palette.background }]}
          originWhitelist={['*']}
          onShouldStartLoadWithRequest={onShouldStartLoadWithRequest}
          onOpenWindow={onOpenWindow}
          onFileDownload={({ nativeEvent }) => void openOutside(nativeEvent.downloadUrl, 'browser', { download: true })}
          injectedJavaScriptBeforeContentLoaded={bridge}
          onMessage={onMessage}
          onNavigationStateChange={onNavigationStateChange}
          onLoadProgress={({ nativeEvent }) => setProgress(nativeEvent.progress)}
          onLoad={() => {
            hasLoaded.current = true;
          }}
          onLoadEnd={onLoadEnd}
          onError={onError}
          onContentProcessDidTerminate={() => webRef.current?.reload()}
          onRenderProcessGone={() => remount(currentUrl.current)}
          applicationNameForUserAgent={USER_AGENT}
          domStorageEnabled
          allowsBackForwardNavigationGestures
          pullToRefreshEnabled
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          mediaCapturePermissionGrantType="grantIfSameHostElsePrompt"
          webviewDebuggingEnabled={__DEV__}
        />
        {loading && (
          <View
            pointerEvents="none"
            style={[styles.progress, { width: `${progress * 100}%`, backgroundColor: palette.tint }]}
          />
        )}
        {!painted && !failed && (
          <View pointerEvents="none" style={[styles.cover, { backgroundColor: palette.background }]}>
            <ActivityIndicator color={palette.textSecondary} />
          </View>
        )}
        {failed && <LoadError onRetry={retry} />}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  cover: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progress: {
    position: 'absolute',
    top: 0,
    left: 0,
    height: 2,
  },
});
