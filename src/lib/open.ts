import * as Clipboard from 'expo-clipboard';
import * as WebBrowser from 'expo-web-browser';
import { Linking, Platform, Share, type ShareContent } from 'react-native';

import { hapticCorrect } from './haptics';
import type { LinkAction } from './site';
import { iosInAppSitePath, openWebPage } from './web-pages';

const BRAND_BLUE = '#2B54E8';

// iOS can report a target="_blank" click both as a navigation and as a new window;
// don't open the same link twice.
let lastOpened = { url: '', at: 0 };

/**
 * Open a link that left simplytk.com: in the in-app browser sheet, or in its own app.
 * On iOS a simplytk.com link opens in the app's web view instead, never in Safari.
 */
export async function openOutside(
  url: string,
  action: Extract<LinkAction, 'browser' | 'system'>,
  { download = false }: { download?: boolean } = {},
) {
  const now = Date.now();
  if (lastOpened.url === url && now - lastOpened.at < 1000) return;
  lastOpened = { url, at: now };

  // A Safari sheet would show the site with checkout one tap away; see iosInAppSitePath.
  // A download goes to the browser sheet: a web view would only start the same download again.
  const sitePath = download ? null : iosInAppSitePath(url, Platform.OS);
  if (sitePath) {
    openWebPage(sitePath, '');
    return;
  }

  const isWeb = /^https?:/i.test(url);
  try {
    if (action === 'browser') {
      await WebBrowser.openBrowserAsync(url, { dismissButtonStyle: 'close', controlsColor: BRAND_BLUE });
      return;
    }
    await Linking.openURL(url);
  } catch {
    // No app claimed it (e.g. WhatsApp not installed): fall back to the browser sheet.
    if (action === 'system' && isWeb) {
      await WebBrowser.openBrowserAsync(url).catch(() => {});
    }
  }
}

/**
 * Open a simplytk.com redirect that leads to another app, such as the WhatsApp group link.
 * On iOS a simplytk.com link would open in the app's web view, which loaded, handed the
 * group to WhatsApp and was left spinning. So follow the redirect here and hand its
 * target straight to the OS; if that fails, the browser sheet opens the redirect.
 */
export async function openRedirect(url: string) {
  try {
    const response = await fetch(url, { method: 'GET' });
    const target = response.url;
    if (target && target !== url && /^https:/i.test(target)) {
      await Linking.openURL(target);
      return;
    }
  } catch {
    // Offline or refused: the browser sheet below says so.
  }
  await WebBrowser.openBrowserAsync(url, { dismissButtonStyle: 'close', controlsColor: BRAND_BLUE }).catch(() => {});
}

/** Native share sheet. Android has no separate URL field, so it goes in the message. */
export async function shareLink({ title, text, url }: { title?: string; text?: string; url?: string }) {
  const content: ShareContent =
    Platform.OS === 'ios' && url
      ? { title, url, message: text }
      : { title, message: [text, url].filter(Boolean).join('\n') };
  try {
    await Share.share(content, { subject: title, dialogTitle: title });
  } catch {
    // Dismissed or unavailable; nothing to do.
  }
}

/** Copy text the student will paste elsewhere, with a tap of feedback. */
export async function copyText(text: string) {
  await Clipboard.setStringAsync(text);
  hapticCorrect();
}
