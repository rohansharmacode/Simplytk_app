import Constants from 'expo-constants';
import { router, useFocusEffect, type Href } from 'expo-router';
import { SymbolView, type AndroidSymbol, type SFSymbol } from 'expo-symbols';
import { Alert, Platform, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Card, Group, Kicker, Row, Screen, Title, Wordmark } from '@/components/ui';
import { Spacing, type Tone, Type } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { openOutside, shareLink } from '@/lib/open';
import { signOut, useSession } from '@/lib/session';
import { DISCORD_INVITE_URL, SITE_ORIGIN } from '@/lib/site';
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
      { label: 'Pre-uni tracker', href: '/pre-uni-tracker', icon: { ios: 'graduationcap', android: 'school' } },
      { label: 'Submit an opening', href: '/submit-opening', icon: { ios: 'plus.circle', android: 'add_circle' } },
      // The dashboard's tabs.
      { label: 'Deadlines', href: '/deadlines', icon: { ios: 'calendar.badge.clock', android: 'event' } },
      { label: 'Startups & events', href: '/applications?kind=event', icon: { ios: 'flag', android: 'flag' } },
      { label: 'Stats', href: '/my-stats', icon: { ios: 'chart.bar.xaxis', android: 'insights' } },
      { label: 'Documents', href: '/documents', icon: { ios: 'doc.on.doc', android: 'folder' } },
      { label: 'Alerts', href: '/alerts', icon: { ios: 'bell.badge', android: 'notifications_active' } },
      { label: 'Outreach queue', href: '/outreach?view=queue', icon: { ios: 'tray.full', android: 'outbox' } },
      { label: 'Season report', href: '/season', icon: { ios: 'chart.pie', android: 'pie_chart' } },
    ],
  },
  {
    title: 'CV and applications',
    tone: 'blue',
    items: [
      { label: 'CV Rater', href: '/cv-rater', icon: { ios: 'doc.text.magnifyingglass', android: 'description' } },
      { label: 'CV Template', href: '/cv-template', icon: { ios: 'doc.richtext', android: 'article' } },
      { label: 'Cover Letter AI', href: '/cover-letter', icon: { ios: 'envelope.open', android: 'drafts' } },
      { label: 'Written Answers', href: '/written-answers', icon: { ios: 'text.badge.checkmark', android: 'rate_review' } },
      { label: 'Cold Email AI', href: '/outreach', icon: { ios: 'paperplane', android: 'send' } },
    ],
  },
  {
    title: 'Interviews',
    tone: 'blue',
    items: [
      // Every interview page, university interviews and the case drills included (src/app/interviews).
      { label: 'All interview prep', href: '/interviews', icon: { ios: 'square.grid.2x2', android: 'apps' } },
      { label: 'Learn Technicals', href: '/learn', icon: { ios: 'graduationcap.fill', android: 'school' } },
      { label: 'Interview Course', href: '/course', icon: { ios: 'list.bullet.rectangle', android: 'quiz' } },
      { label: 'Firm Prep', href: '/interview-prep', icon: { ios: 'building.columns', android: 'account_balance' } },
      { label: 'HireVue Prep', href: '/mock-interview', icon: { ios: 'video', android: 'videocam' } },
      { label: 'AI Interviewer', href: '/ai-interviewer', icon: { ios: 'bubble.left.and.bubble.right', android: 'forum' } },
      { label: 'Quant Interviewer', href: '/quant-interview', icon: { ios: 'function', android: 'functions' } },
      { label: 'Likely Questions', href: '/likely-questions', icon: { ios: 'questionmark.bubble', android: 'question_answer' } },
      { label: 'Case Prep', href: '/case-prep', icon: { ios: 'briefcase', android: 'work' } },
      { label: 'Case Interview', href: '/case-interview', icon: { ios: 'person.2.wave.2', android: 'record_voice_over' } },
      { label: 'Case Structure', href: '/case-structure', icon: { ios: 'list.bullet.indent', android: 'account_tree' } },
    ],
  },
  {
    title: 'Practice',
    tone: 'blue',
    items: [
      { label: 'Drills', onPress: () => router.push('/drills'), icon: { ios: 'stopwatch', android: 'timer' } },
      { label: '1v1 challenge', href: '/duels', icon: { ios: 'person.2.wave.2', android: 'sports_kabaddi' } },
      { label: 'Online assessment prep', href: '/oa-prep', icon: { ios: 'puzzlepiece', android: 'extension' } },
      { label: 'Practice questions', href: '/practice', icon: { ios: 'text.bubble', android: 'forum' } },
      { label: 'Rewards', href: '/rewards', icon: { ios: 'rosette', android: 'military_tech' } },
    ],
  },
  {
    title: 'Universities and study',
    tone: 'blue',
    items: [
      {
        label: 'University applications',
        href: '/universities',
        icon: { ios: 'building.columns', android: 'account_balance' },
      },
      { label: 'Academics', href: '/academics', icon: { ios: 'graduationcap', android: 'school' } },
      { label: 'Personal statement builder', href: '/ps-builder', icon: { ios: 'pencil.line', android: 'edit_note' } },
      { label: 'Study coach', href: '/study-coach', icon: { ios: 'book', android: 'menu_book' } },
    ],
  },
  {
    title: 'Mentoring and guides',
    tone: 'blue',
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
    title: 'Health and self-improvement',
    tone: 'blue',
    items: [
      { label: 'Health & Fitness', href: '/health-fitness', icon: { ios: 'figure.run', android: 'directions_run' } },
      { label: 'Self-improvement', href: '/self-improvement', icon: { ios: 'sparkles', android: 'auto_awesome' } },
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
        // The community's server; opens in the Discord app, or the browser without it.
        label: 'Join our Discord',
        onPress: () => void openOutside(DISCORD_INVITE_URL, 'system'),
        icon: { ios: 'bubble.left.and.bubble.right', android: 'forum' },
      },
      {
        label: 'Share simplytk',
        onPress: () => void shareLink({ title: 'simplytk', url: SITE_ORIGIN }),
        icon: { ios: 'square.and.arrow.up', android: 'share' },
      },
      {
        label: 'Open simplytk.com in browser',
        onPress: () => void openOutside(SITE_ORIGIN, 'browser'),
        // Safari shows the whole site, checkout included, so iOS leaves this out.
        sells: true,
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

      {SECTIONS.map((section) => (
        <View key={section.title} style={styles.section}>
          <View style={styles.sectionTitle}>
            <Kicker>{section.title}</Kicker>
          </View>
          <Group>
            {section.items
              .filter((item) => !(item.sells && Platform.OS === 'ios'))
              .map((item) => (
                <Row
                  key={item.label}
                  icon={item.icon}
                  tone={item.label === 'Sign out' ? 'red' : section.tone}
                  title={item.label}
                  chevron={!('onPress' in item)}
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
