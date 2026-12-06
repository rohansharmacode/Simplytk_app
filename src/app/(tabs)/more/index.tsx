import Constants from 'expo-constants';
import { router, useFocusEffect, type Href } from 'expo-router';
import { type AndroidSymbol, type SFSymbol } from 'expo-symbols';
import { Alert, Platform, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Group, Hero, onHero, Row, Screen, Title, Wordmark } from '@/components/ui';
import { Spacing, type Tone } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { openOutside, shareLink } from '@/lib/open';
import { signOut, useSession } from '@/lib/session';
import { SITE_ORIGIN } from '@/lib/site';
import { hideSplash } from '@/lib/splash';

type Item = {
  label: string;
  icon: { ios: SFSymbol; android: AndroidSymbol };
  /** Pages that sell something. The iOS app sells nothing (App Store billing rules). */
  sells?: boolean;
} & ({ path: string } | { href: Href } | { onPress: () => void });

type Section = { title: string; tone: Tone; items: Item[] };

const SECTIONS: Section[] = [
  {
    title: 'Applications',
    tone: 'blue',
    items: [
      { label: 'My applications', href: '/applications', icon: { ios: 'checklist', android: 'checklist' } },
      {
        label: 'Opening soon',
        href: '/opening-soon',
        icon: { ios: 'calendar.badge.clock', android: 'event_upcoming' },
      },
      { label: 'Live feed', href: '/live', icon: { ios: 'dot.radiowaves.left.and.right', android: 'sensors' } },
      { label: 'Startup opportunities', href: '/opportunities', icon: { ios: 'lightbulb', android: 'lightbulb' } },
      { label: 'Pre-uni tracker', href: '/tracker?stage=preuni', icon: { ios: 'graduationcap', android: 'school' } },
      { label: 'Submit an opening', href: '/submit-opening', icon: { ios: 'plus.circle', android: 'add_circle' } },
      // The dashboard's tabs.
      { label: 'Deadlines', href: '/deadlines', icon: { ios: 'calendar.badge.clock', android: 'event' } },
      { label: 'Startups & events', href: '/applications?kind=event', icon: { ios: 'flag', android: 'flag' } },
      { label: 'Stats', href: '/my-stats', icon: { ios: 'chart.bar.xaxis', android: 'insights' } },
      { label: 'Documents', href: '/documents', icon: { ios: 'doc.on.doc', android: 'folder' } },
      { label: 'Alerts', href: '/alerts', icon: { ios: 'bell.badge', android: 'notifications_active' } },
      { label: 'Outreach', path: '/dashboard/outreach', icon: { ios: 'paperplane', android: 'send' } },
      { label: 'Season report', href: '/season', icon: { ios: 'chart.pie', android: 'pie_chart' } },
    ],
  },
  {
    title: 'AI tools',
    tone: 'blue',
    items: [
      { label: 'CV rater', href: '/cv-rater', icon: { ios: 'doc.text.magnifyingglass', android: 'description' } },
      { label: 'Cover letter', href: '/cover-letter', icon: { ios: 'envelope.open', android: 'drafts' } },
      { label: 'Firm prep', href: '/interview-prep', icon: { ios: 'building.columns', android: 'account_balance' } },
      { label: 'Mock interview', href: '/mock-interview', icon: { ios: 'video', android: 'videocam' } },
      { label: 'Personal statement builder', href: '/ps-builder', icon: { ios: 'pencil.line', android: 'edit_note' } },
      { label: 'Study coach', href: '/study-coach', icon: { ios: 'book', android: 'menu_book' } },
    ],
  },
  {
    title: 'Practice',
    tone: 'green',
    items: [
      { label: 'Drills', onPress: () => router.push('/drills'), icon: { ios: 'stopwatch', android: 'timer' } },
      { label: '1v1 challenge', href: '/duels', icon: { ios: 'person.2.wave.2', android: 'sports_kabaddi' } },
      { label: 'Online assessment prep', href: '/oa-prep', icon: { ios: 'puzzlepiece', android: 'extension' } },
      // Cases, the interview course and university interviews (src/app/interviews).
      { label: 'Interviews', href: '/interviews', icon: { ios: 'bubble.left.and.bubble.right', android: 'forum' } },
    ],
  },
  {
    title: 'Universities',
    tone: 'blue',
    items: [
      {
        label: 'University applications',
        href: '/universities',
        icon: { ios: 'building.columns', android: 'account_balance' },
      },
      { label: 'Academics', href: '/academics', icon: { ios: 'graduationcap', android: 'school' } },
      { label: 'Practice questions', href: '/practice', icon: { ios: 'text.bubble', android: 'forum' } },
      { label: 'Rewards', href: '/rewards', icon: { ios: 'rosette', android: 'military_tech' } },
    ],
  },
  {
    title: 'Mentoring and guides',
    tone: 'amber',
    items: [
      { label: '1:1 mentoring', path: '/', icon: { ios: 'person.2', android: 'group' } },
      {
        label: 'Spring Week Playbook',
        href: '/playbook-free',
        icon: { ios: 'book.closed', android: 'auto_stories' },
      },
      { label: 'Guides', href: '/guides', icon: { ios: 'book', android: 'menu_book' } },
      { label: 'Resources', href: '/resources', icon: { ios: 'tray.and.arrow.down', android: 'download' } },
      { label: 'Pricing', path: '/pricing', sells: true, icon: { ios: 'tag', android: 'sell' } },
    ],
  },
  {
    title: 'App',
    tone: 'blue',
    items: [
      // Also where the account can be deleted, which App Review checks for.
      {
        label: 'Account settings',
        href: '/account',
        icon: { ios: 'person.crop.circle', android: 'account_circle' },
      },
      { label: 'Explore everything', href: '/explore', icon: { ios: 'square.grid.2x2', android: 'apps' } },
      { label: 'Contact us', href: '/contact', icon: { ios: 'envelope', android: 'mail' } },
      {
        label: 'Share simplytk',
        onPress: () => void shareLink({ title: 'simplytk', url: SITE_ORIGIN }),
        icon: { ios: 'square.and.arrow.up', android: 'share' },
      },
      {
        label: 'Open simplytk.com in browser',
        onPress: () => void openOutside(SITE_ORIGIN, 'browser'),
        icon: { ios: 'safari', android: 'open_in_browser' },
      },
      { label: 'Leave a review', href: '/leave-a-review', icon: { ios: 'star', android: 'star' } },
      { label: 'Privacy', href: '/privacy', icon: { ios: 'hand.raised', android: 'privacy_tip' } },
      { label: 'Terms', href: '/terms', icon: { ios: 'doc.plaintext', android: 'gavel' } },
      {
        label: 'Sign out',
        onPress: () =>
          Alert.alert('Sign out?', 'Alerts stop on this phone until you sign in again.', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Sign out', style: 'destructive', onPress: () => void signOut() },
          ]),
        icon: { ios: 'rectangle.portrait.and.arrow.right', android: 'logout' },
      },
    ],
  },
  // Health & Fitness and Self-improvement: native, except the strength board and the AI coach.
  {
    title: 'Health & Fitness',
    tone: 'green',
    items: [
      { label: 'All health and fitness tools', href: '/health-fitness', icon: { ios: 'figure.run', android: 'directions_run' } },
      { label: 'Calorie and TDEE calculator', href: '/tdee-calculator', icon: { ios: 'flame', android: 'local_fire_department' } },
      { label: 'One rep max', href: '/one-rep-max', icon: { ios: 'dumbbell', android: 'fitness_center' } },
      { label: 'Lift log', href: '/lift-log', icon: { ios: 'book.closed', android: 'edit_note' } },
      { label: 'Strength score', href: '/strength-score', icon: { ios: 'medal', android: 'military_tech' } },
      { label: 'Strength board', path: '/strength-board', icon: { ios: 'trophy', android: 'emoji_events' } },
      { label: 'AI health coach', path: '/health-coach', icon: { ios: 'heart.text.square', android: 'monitor_heart' } },
    ],
  },
  {
    title: 'Self-improvement',
    tone: 'amber',
    items: [
      { label: 'All self-improvement tools', href: '/self-improvement', icon: { ios: 'sparkles', android: 'auto_awesome' } },
      { label: 'Habit tracker', href: '/habit-tracker', icon: { ios: 'checkmark.circle', android: 'task_alt' } },
      { label: 'Daily diary', href: '/diary', icon: { ios: 'book', android: 'menu_book' } },
      { label: 'Stacks', href: '/stacks', icon: { ios: 'square.stack.3d.up', android: 'layers' } },
      { label: 'Focus timer', href: '/focus', icon: { ios: 'timer', android: 'timer' } },
    ],
  },
];

function open(item: Item) {
  if ('onPress' in item) {
    item.onPress();
  } else if ('href' in item) {
    router.navigate(item.href);
  } else {
    router.push({ pathname: '/page', params: { path: item.path, title: item.label } });
  }
}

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
      <Title eyebrow="simplytk" title="More" />

      <Hero style={styles.profile}>
        <View style={styles.profileRow}>
          <View style={[styles.avatar, { borderColor: onHero.line }]}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View style={styles.profileText}>
            <Text style={styles.profileName} numberOfLines={1}>
              {name}
            </Text>
            {contact ? (
              <Text style={styles.profileContact} numberOfLines={1}>
                {contact}
              </Text>
            ) : null}
          </View>
        </View>
        <Text style={styles.profileNote}>Same account as simplytk.com. Stars, scores and streaks stay in sync.</Text>
      </Hero>

      {SECTIONS.map((section) => (
        <View key={section.title} style={styles.section}>
          <Text style={[styles.sectionTitle, { color: palette.textSecondary }]}>{section.title.toUpperCase()}</Text>
          <Group>
            {section.items
              .filter((item) => !(item.sells && Platform.OS === 'ios'))
              .map((item) => (
                <Row
                  key={item.label}
                  icon={item.icon}
                  tone={item.label === 'Sign out' ? 'red' : section.tone}
                  title={item.label}
                  chevron={'path' in item}
                  onPress={() => open(item)}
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
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    backgroundColor: onHero.fill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: onHero.text,
    fontSize: 19,
    fontWeight: '700',
  },
  profileText: {
    flex: 1,
    gap: 2,
  },
  profileName: {
    color: onHero.text,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  profileContact: {
    color: onHero.secondary,
    fontSize: 14,
  },
  profileNote: {
    color: onHero.secondary,
    fontSize: 13,
    lineHeight: 18,
  },
  section: {
    gap: Spacing.two,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.6,
    marginLeft: Spacing.four,
  },
  footer: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingTop: Spacing.two,
  },
  footerText: {
    fontSize: 12,
  },
});
