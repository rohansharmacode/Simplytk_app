import { useFocusEffect } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';

import { openDocLink } from '@/components/doc-view';
import { Text } from '@/components/text';
import { Button, Card, Chip, Kicker, Screen, SectionHeader, Title } from '@/components/ui';
import { MonoFont, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { copyText, openOutside } from '@/lib/open';
import {
  DEFAULT_EMBED,
  EMBED_LIMITS,
  EMBED_PROGRAMMES,
  embedSnippet,
  embedUrl,
  feedUrl,
  regionLabel,
  SECTOR_LABELS,
  type EmbedOptions,
} from '@/lib/pages/societies';
import { hideSplash } from '@/lib/splash';
import { REGIONS } from '@/lib/tracker/openings';

/** A row of chips that scrolls sideways, edge to edge. */
function ChipLine({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.line}>
      <Kicker>{label}</Kicker>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll} contentContainerStyle={styles.chips}>
        {children}
      </ScrollView>
    </View>
  );
}

function Code({ children }: { children: string }) {
  const palette = usePalette();
  return (
    <View style={[styles.code, { backgroundColor: palette.raised }]}>
      <Text selectable style={[styles.codeText, { color: palette.text }]}>
        {children}
      </Text>
    </View>
  );
}

/** simplytk.com/societies: the embed, the bots, the JSON feed and the members' page. */
export default function SocietiesScreen() {
  const palette = usePalette();
  useFocusEffect(hideSplash);
  const [options, setOptions] = useState<EmbedOptions>(DEFAULT_EMBED);
  const set = (patch: Partial<EmbedOptions>) => setOptions((current) => ({ ...current, ...patch }));
  const body = [styles.body, { color: palette.textSecondary }];

  return (
    <Screen>
      <Title eyebrow="For societies" title="simplytk for student societies" subtitle="Four ways in. All free." />

      <SectionHeader title="Embed the live tracker" />
      <Card>
        <ChipLine label="Market">
          {REGIONS.map((region) => (
            <Chip key={region} label={regionLabel(region)} selected={options.region === region} onPress={() => set({ region })} />
          ))}
        </ChipLine>
        <ChipLine label="Sector">
          <Chip label="All sectors" selected={!options.sector} onPress={() => set({ sector: '' })} />
          {Object.entries(SECTOR_LABELS).map(([value, label]) => (
            <Chip key={value} label={label} selected={options.sector === value} onPress={() => set({ sector: value })} />
          ))}
        </ChipLine>
        <ChipLine label="Programme">
          <Chip label="All programmes" selected={!options.programme} onPress={() => set({ programme: '' })} />
          {Object.entries(EMBED_PROGRAMMES).map(([value, label]) => (
            <Chip key={value} label={label} selected={options.programme === value} onPress={() => set({ programme: value })} />
          ))}
        </ChipLine>
        <ChipLine label="Openings shown">
          {EMBED_LIMITS.map((limit) => (
            <Chip key={limit} label={String(limit)} selected={options.limit === limit} onPress={() => set({ limit })} />
          ))}
        </ChipLine>
        <Code>{embedSnippet(options)}</Code>
        <View style={styles.actions}>
          <Button label="Copy the code" icon={{ ios: 'doc.on.doc', android: 'content_copy' }} onPress={() => void copyText(embedSnippet(options))} />
          <Button variant="secondary" label="Open the embed" onPress={() => void openOutside(embedUrl(options), 'browser')} />
        </View>
      </Card>

      <SectionHeader title="Post openings into your Discord or Telegram" />
      <Card>
        <Text style={body}>
          New openings that match your filters, posted as they are detected: firm, programme, deadline and process.
        </Text>
        <Text style={body}>Send a Discord webhook URL, or add our Telegram bot and tell us the chat.</Text>
        <Button variant="secondary" label="Message us" onPress={() => openDocLink('/contact', 'Contact')} />
      </Card>

      <SectionHeader title="Build on the feed" />
      <Card>
        <Text style={body}>Read-only JSON of live openings, no key. The one condition is a link back to simplytk.</Text>
        <Code>{`GET ${feedUrl(options)}`}</Code>
        <Text style={[styles.small, { color: palette.textSecondary }]}>
          Fields: firm, title, programme, division, location, deadline, apply_url, page_url, first_seen_at,
          last_confirmed_at, process, rolling. Up to 100 openings per call.
        </Text>
        <Button variant="secondary" label="Copy the feed address" onPress={() => void copyText(feedUrl(options))} />
      </Card>

      <SectionHeader title="A page and a code for your members" />
      <Card>
        <Text style={body}>
          {Platform.OS === 'ios'
            ? 'simplytk.com/s/your-society with your openings and one join button. The committee gets the numbers. Up the same day.'
            : 'simplytk.com/s/your-society with your openings and one join button. New accounts get a month of the pass; the committee gets the numbers. Up the same day.'}
        </Text>
        {Platform.OS === 'ios' ? null : (
          <Text style={body}>Committees that run any of these get season passes.</Text>
        )}
        <Button variant="secondary" label="Message us" onPress={() => openDocLink('/contact', 'Contact')} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  line: {
    gap: Spacing.two,
  },
  chipScroll: {
    marginHorizontal: -Spacing.four,
  },
  chips: {
    paddingHorizontal: Spacing.four,
    gap: Spacing.two,
  },
  code: {
    borderRadius: 12,
    padding: Spacing.three,
  },
  codeText: {
    fontFamily: MonoFont,
    fontSize: 12,
    lineHeight: 17,
  },
  actions: {
    gap: Spacing.two,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  small: {
    fontSize: 13,
    lineHeight: 18,
  },
});
