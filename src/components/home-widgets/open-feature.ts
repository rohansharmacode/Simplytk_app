import { router } from 'expo-router';
import { Alert } from 'react-native';

import type { Feature, FeatureAction } from '@/lib/home-widgets/catalogue';
import { featureTarget } from '@/lib/home-widgets/layout';
import { openOutside, shareLink } from '@/lib/open';
import { signOut } from '@/lib/session';
import { DISCORD_INVITE_URL, SITE_ORIGIN } from '@/lib/site';

/** Runs a feature that acts in place instead of opening a screen. */
function act(action: FeatureAction) {
  if (action === 'discord') {
    void openOutside(DISCORD_INVITE_URL, 'system');
  } else if (action === 'share') {
    void shareLink({ title: 'simplytk', url: SITE_ORIGIN });
  } else if (action === 'browser') {
    void openOutside(SITE_ORIGIN, 'browser');
  } else {
    Alert.alert('Sign out?', 'Alerts stop on this phone until you sign in again.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => void signOut() },
    ]);
  }
}

/**
 * Opens a feature from the More tab or its Home card: its screen, its page on the site in a
 * web view, or its action.
 */
export function openFeature(feature: Feature) {
  const target = featureTarget(feature);
  if ('href' in target) router.navigate(target.href);
  else if ('page' in target) router.push({ pathname: '/page', params: target.page });
  else act(target.action as FeatureAction);
}
