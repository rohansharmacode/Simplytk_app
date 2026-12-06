import { useFocusEffect } from 'expo-router';
import { Platform } from 'react-native';

import { Group, Row, Screen, Title } from '@/components/ui';
import { openOutside } from '@/lib/open';
import { SITE_ORIGIN } from '@/lib/site';
import { hideSplash } from '@/lib/splash';
import { openWebPage } from '@/lib/web-pages';

/**
 * The website's Community destination: the forum, the weekly workshops and the WhatsApp
 * group. The forum and workshops open as simplytk.com pages until the forum has its
 * /api/app route. The WhatsApp link goes through the site's redirect, which keeps the
 * invite out of the app, and opens outside.
 * Workshops are part of simplytk+, and the iOS app sells nothing, so iOS leaves them out.
 */
export default function CommunityScreen() {
  // Tabs mount eagerly, so the splash waits for focus rather than mount.
  useFocusEffect(hideSplash);

  return (
    <Screen>
      <Title eyebrow="simplytk" title="Community" />
      <Group>
        {[
          <Row
            key="forum"
            icon={{ ios: 'bubble.left.and.bubble.right.fill', android: 'forum' }}
            tone="blue"
            title="Forum"
            subtitle="Ask questions and share wins with other students"
            chevron
            onPress={() => openWebPage('/community', 'Community')}
          />,
          Platform.OS === 'ios' ? null : (
            <Row
              key="workshops"
              icon={{ ios: 'calendar', android: 'event' }}
              tone="green"
              title="Weekly workshops"
              subtitle="A live online workshop every week"
              chevron
              onPress={() => openWebPage('/workshops', 'Weekly workshops')}
            />
          ),
          <Row
            key="whatsapp"
            icon={{ ios: 'phone.bubble.fill', android: 'chat' }}
            tone="green"
            title="WhatsApp community"
            subtitle="The simplytk group chat"
            onPress={() => void openOutside(`${SITE_ORIGIN}/api/public/whatsapp`, 'browser')}
          />,
        ]}
      </Group>
    </Screen>
  );
}
