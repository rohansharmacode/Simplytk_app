import Constants from 'expo-constants';
import { router, useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Platform, StyleSheet, View } from 'react-native';

import { openFeature } from '@/components/home-widgets/open-feature';
import { Text } from '@/components/text';
import { Card, Group, Kicker, Row, Screen, Title, Wordmark } from '@/components/ui';
import { Spacing, Type } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { useSession } from '@/lib/session';
import { FEATURE_SECTIONS, featureShown } from '@/lib/home-widgets/catalogue';
import { hideSplash } from '@/lib/splash';

export default function MoreScreen() {
  const palette = usePalette();
  const session = useSession();
  const version = Constants.expoConfig?.version ?? '';

  // Opened straight from a simplytk://more link there's no page load to wait for. (Tabs
  // mount eagerly, so this has to wait for focus rather than mount.)
  useFocusEffect(hideSplash);

  const name = (session?.user.user_metadata?.full_name as string | undefined) ?? 'Your account';
  const contact = session?.user.email ?? session?.user.phone ?? '';
  const initials = name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <Screen>
      <Title title="More" />

      <Card style={styles.profile} onPress={() => router.push('/account')} accessibilityLabel={`${name}, account settings`}>
        <View style={styles.profileRow}>
          <View style={[styles.avatar, { backgroundColor: palette.tintSoft }]}>
            <Text style={[styles.avatarText, { color: palette.tint }]}>{initials}</Text>
          </View>
          <View style={styles.profileText}>
            <Text style={[styles.profileName, { color: palette.text }]} numberOfLines={1}>
              {name}
            </Text>
            {contact ? (
              <Text style={[styles.profileContact, { color: palette.textSecondary }]} numberOfLines={1}>
                {contact}
              </Text>
            ) : null}
          </View>
          <SymbolView
            name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
            tintColor={palette.faint}
            size={13}
          />
        </View>
        <Text style={[styles.profileNote, { color: palette.textSecondary }]}>
          Same account as simplytk.com. Stars, scores and streaks stay in sync.
        </Text>
      </Card>

      {FEATURE_SECTIONS.map((section) => (
        <View key={section.title} style={styles.section}>
          <View style={styles.sectionTitle}>
            <Kicker>{section.title}</Kicker>
          </View>
          <Group>
            {section.items
              .filter((item) => featureShown(item, Platform.OS))
              .map((item) => (
                <Row
                  key={item.id}
                  icon={item.icon}
                  tone={item.id === 'sign-out' ? 'red' : 'blue'}
                  title={item.label}
                  chevron={!('action' in item)}
                  onPress={() => openFeature(item)}
                />
              ))}
          </Group>
        </View>
      ))}

      <View style={styles.footer}>
        <Wordmark size={18} />
        <Text style={[styles.footerText, { color: palette.faint }]}>
          Find the role. Win the offer. · {Platform.OS === 'ios' ? 'iOS' : 'Android'} {version}
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  profile: {
    gap: Spacing.three,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    ...Type.headline,
  },
  profileText: {
    flex: 1,
    gap: 2,
  },
  profileName: {
    ...Type.headline,
  },
  profileContact: {
    ...Type.subhead,
  },
  profileNote: {
    ...Type.footnote,
  },
  section: {
    gap: Spacing.two,
  },
  sectionTitle: {
    marginLeft: Spacing.four,
  },
  footer: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingTop: Spacing.two,
  },
  footerText: {
    ...Type.caption,
  },
});
