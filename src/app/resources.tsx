import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';

import { LoadState } from '@/components/load-state';
import { Text } from '@/components/text';
import { Button, Card, Chip, Empty, Group, IconTile, Kicker, Row, Screen, Segmented, Title, type Icon } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { openOutside } from '@/lib/open';
import {
  boardsOf,
  filterResources,
  FITNESS_TAGS,
  getResourceDownload,
  getResources,
  RESOURCE_TABS,
  resourceMeta,
  subjectsOf,
  toggleTag,
  type Resource,
  type ResourceCategory,
} from '@/lib/resources';
import { SiteApiMissing } from '@/lib/site-api';
import { hideSplash } from '@/lib/splash';
import { openSitePath, openWebPage } from '@/lib/web-pages';

const WEB = { path: '/resources', title: 'Resources' };

const DOC: Icon = { ios: 'doc.text', android: 'description' };
const DECK: Icon = { ios: 'rectangle.stack', android: 'layers' };
const DOWNLOAD: Icon = { ios: 'arrow.down.circle', android: 'download' };
const BOOK: Icon = { ios: 'book', android: 'menu_book' };
const BRIEFCASE: Icon = { ios: 'briefcase', android: 'work' };
const ROCKET: Icon = { ios: 'paperplane', android: 'rocket_launch' };

const message = (failure: unknown) => (failure instanceof Error ? failure.message : String(failure));

/**
 * Free downloads (simplytk.com/resources): career guides, A-Level notes and Anki decks,
 * health and fitness guides. Only free and email-gated files are here; nothing is for sale
 * in the app, so the site's paid playbooks and paid files never show.
 */
export default function ResourcesScreen() {
  const palette = usePalette();
  const { data, error, missing, refreshing, refresh, reload } = useLoad(getResources);
  const [tab, setTab] = useState<ResourceCategory>('careers');
  const [subject, setSubject] = useState<string | null>(null);
  const [board, setBoard] = useState<string | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  useFocusEffect(useCallback(() => hideSplash(), []));

  const all = data ?? [];
  const inTab = filterResources(all, { category: tab });
  const shown = filterResources(all, { category: tab, subject, board, tags });
  const heading = RESOURCE_TABS.find(([key]) => key === tab)?.[2] ?? '';

  async function download(resource: Resource) {
    setBusy(resource.id);
    try {
      const { url } = await getResourceDownload(resource.id);
      await openOutside(url, 'browser');
    } catch (failure) {
      if (failure instanceof SiteApiMissing) {
        Alert.alert('Download it on simplytk.com', 'Downloads are coming to the app soon.', [
          { text: 'Not now', style: 'cancel' },
          { text: 'Open', onPress: () => openWebPage(WEB.path, WEB.title) },
        ]);
      } else {
        Alert.alert('Couldn’t get that file', message(failure));
      }
    } finally {
      setBusy(null);
    }
  }

  return (
    <Screen refreshing={refreshing} onRefresh={() => void refresh()}>
      <Title eyebrow="Free downloads" title="Resources" />
      <Segmented
        options={RESOURCE_TABS.map(([key, label]) => [key, label] as const)}
        value={tab}
        onChange={setTab}
      />

      <View style={styles.section}>
        <Text accessibilityRole="header" style={[styles.heading, { color: palette.text }]}>
          {heading}
        </Text>

        {tab === 'careers' ? <PlaybookCard /> : null}

        {tab === 'alevel' && inTab.length > 0 ? (
          <View style={styles.filters}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              <Chip label="All subjects" selected={subject === null} onPress={() => setSubject(null)} />
              {subjectsOf(inTab).map((option) => (
                <Chip key={option} label={option} selected={subject === option} onPress={() => setSubject(subject === option ? null : option)} />
              ))}
            </ScrollView>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              <Chip label="All boards" selected={board === null} onPress={() => setBoard(null)} />
              {boardsOf(inTab).map((option) => (
                <Chip key={option} label={option} selected={board === option} onPress={() => setBoard(board === option ? null : option)} />
              ))}
            </ScrollView>
          </View>
        ) : null}

        {tab === 'fitness' && inTab.length > 0 ? (
          <View style={styles.filters}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              <Chip label="All" selected={tags.length === 0} onPress={() => setTags([])} />
              {FITNESS_TAGS.map((tag) => (
                <Chip key={tag} label={tag[0].toUpperCase() + tag.slice(1)} selected={tags.includes(tag)} onPress={() => setTags(toggleTag(tags, tag))} />
              ))}
            </ScrollView>
          </View>
        ) : null}

        <LoadState loaded={data !== undefined} error={error} missing={missing} retry={() => void reload()} web={WEB} />

        {data === undefined ? null : shown.length === 0 ? (
          tab === 'careers' ? null : (
            <Empty
              title={inTab.length === 0 ? 'Coming soon' : 'Nothing for that filter yet'}
              body={inTab.length === 0 ? 'New downloads are added here as they’re written.' : 'Try another subject or board.'}
            />
          )
        ) : (
          shown.map((resource) => (
            <ResourceCard
              key={resource.id}
              resource={resource}
              busy={busy === resource.id}
              disabled={busy !== null && busy !== resource.id}
              onDownload={() => void download(resource)}
            />
          ))
        )}

        {tab === 'careers' ? <CareerLinks /> : null}
      </View>
    </Screen>
  );
}

/** The Spring Week Playbook's free edition, read in the app. */
function PlaybookCard() {
  const palette = usePalette();
  const router = useRouter();
  return (
    <Card style={styles.card}>
      <View style={styles.cardHead}>
        <IconTile icon={BOOK} />
        <View style={styles.cardHeadText}>
          <Kicker>Free edition</Kicker>
          <Text style={[styles.title, { color: palette.text }]}>The Spring Week Application Playbook</Text>
        </View>
      </View>
      <Text style={[styles.body, { color: palette.textSecondary }]}>
        The system behind 6 spring week offers, with 40+ firms mapped stage by stage.
      </Text>
      <Button label="Read the free edition" onPress={() => router.push('/playbook')} />
    </Card>
  );
}

function ResourceCard({
  resource,
  busy,
  disabled,
  onDownload,
}: {
  resource: Resource;
  busy: boolean;
  disabled: boolean;
  onDownload: () => void;
}) {
  const palette = usePalette();
  return (
    <Card style={styles.card}>
      <View style={styles.cardHead}>
        <IconTile icon={resource.fileType === 'apkg' ? DECK : DOC} />
        <Text style={[styles.meta, { color: palette.textSecondary }]} numberOfLines={2}>
          {resourceMeta(resource)}
        </Text>
      </View>
      <View style={styles.cardText}>
        <Text style={[styles.title, { color: palette.text }]}>{resource.title}</Text>
        {resource.description ? (
          <Text style={[styles.body, { color: palette.textSecondary }]}>{resource.description}</Text>
        ) : null}
      </View>
      <Button
        variant="secondary"
        icon={DOWNLOAD}
        label="Download"
        busy={busy}
        disabled={disabled}
        onPress={onDownload}
      />
      {resource.access === 'email' ? (
        <Text style={[styles.note, { color: palette.textSecondary }]}>
          Unlocked with your account email: downloading shares it with simplytk.
        </Text>
      ) : null}
    </Card>
  );
}

/** Where the site's Careers tab points next: the tracker, and the startup guides. */
function CareerLinks() {
  const router = useRouter();
  return (
    <Group>
      <Row icon={BRIEFCASE} title="Live internship tracker" chevron onPress={() => router.navigate('/tracker')} />
      <Row icon={ROCKET} tone="green" title="Startup resources" chevron onPress={() => openSitePath('/startups', 'Startup resources')} />
    </Group>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.three,
  },
  heading: {
    fontSize: 20,
    lineHeight: 25,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  filters: {
    gap: Spacing.two,
    marginHorizontal: -Spacing.four,
  },
  chipRow: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: 2,
  },
  card: {
    gap: Spacing.three,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  cardHeadText: {
    flex: 1,
    gap: 2,
  },
  cardText: {
    gap: Spacing.one,
  },
  meta: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  title: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  body: {
    fontSize: 15,
    lineHeight: 21,
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
  },
});
