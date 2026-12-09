import { useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { type ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { DocHeading, RichText } from '@/components/doc-view';
import { Text } from '@/components/text';
import { Button, Card, Hero, Kicker, Screen, Title } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  CALENDAR,
  CHECKLISTS,
  CONTENTS,
  FREE_VS_FULL,
  FUNNEL,
  KILL_LIST,
  PLAYBOOK_AUTHOR,
  PLAYBOOK_TITLE,
  RULES,
  STAGES,
} from '@/lib/pages/playbook-free';
import { hideSplash } from '@/lib/splash';
import { openWebPage } from '@/lib/web-pages';

function Part({ kicker, title, children }: { kicker?: string; title: string; children: ReactNode }) {
  return (
    <Card>
      {kicker ? <Kicker>{kicker}</Kicker> : null}
      <DocHeading title={title} />
      {children}
    </Card>
  );
}

function Body({ children }: { children: ReactNode }) {
  const palette = usePalette();
  return <Text style={[styles.body, { color: palette.textSecondary }]}>{children}</Text>;
}

function PartTag({ parts }: { parts: string }) {
  const palette = usePalette();
  return <Text style={[styles.tag, { color: palette.faint }]}>{`Expanded in ${parts} of the full playbook`}</Text>;
}

function Quote({ children }: { children: string }) {
  const palette = usePalette();
  return (
    <View style={[styles.quote, { borderLeftColor: palette.tint }]}>
      <Text style={[styles.quoteText, { color: palette.text }]}>{children}</Text>
    </View>
  );
}

function Numbered({ items }: { items: string[] }) {
  const palette = usePalette();
  return (
    <View style={styles.list}>
      {items.map((item, index) => (
        <View key={item} style={styles.listRow}>
          <Text style={[styles.listMark, Tabular, { color: palette.tint }]}>{index + 1}</Text>
          <Text style={[styles.listText, { color: palette.text }]}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

/** simplytk.com/spring-week-playbook/free: the free edition, as one page to scroll. */
export default function PlaybookFreeScreen() {
  const palette = usePalette();
  useFocusEffect(hideSplash);
  // The iOS app sells nothing (App Store rules): no comparison with the paid edition, no buying.
  const sells = Platform.OS !== 'ios';

  return (
    <Screen>
      <Title eyebrow={`${PLAYBOOK_TITLE} · Free edition`} title="The whole system, compressed" />

      <Hero>
        <Kicker color={palette.tint}>simplytk · Free edition</Kicker>
        <Text style={[styles.heroTitle, { color: palette.text }]}>{PLAYBOOK_TITLE}</Text>
        <Text style={[styles.heroSub, { color: palette.textSecondary }]}>6 offers. One system.</Text>
        <Text style={[styles.heroSmall, { color: palette.textSecondary }]}>One first year’s cycle</Text>
        <View style={styles.funnel}>
          {FUNNEL.map((step) => (
            <View key={step.label} style={styles.funnelStep}>
              <Text style={[styles.funnelValue, { color: palette.text }, Tabular]}>{step.value}</Text>
              <Text style={[styles.heroSmall, { color: palette.textSecondary }]}>{step.label}</Text>
            </View>
          ))}
        </View>
        <Text style={[styles.heroSmall, { color: palette.textSecondary }]}>{PLAYBOOK_AUTHOR}</Text>
      </Hero>

      <Part kicker="Contents" title="In this free edition">
        <Numbered items={CONTENTS} />
        <Body>
          Seven pieces of a 47 page playbook. The rules are the compression; the parts they point to are what make
          them work, and those are in the full edition.
        </Body>
      </Part>

      <Part kicker="If you only read five pages" title="The whole system in eight rules">
        <Body>
          Everything below is expanded in the part referenced. The rules are the compression; the parts are what
          make them work.
        </Body>
        {RULES.map((rule, index) => (
          <View key={rule.title} style={styles.listRow}>
            <Text style={[styles.listMark, Tabular, { color: palette.tint }]}>{index + 1}</Text>
            <View style={styles.ruleText}>
              <Text style={[styles.ruleTitle, { color: palette.text }]}>{rule.title}</Text>
              <Body>{rule.body}</Body>
              <PartTag parts={rule.parts} />
            </View>
          </View>
        ))}
      </Part>

      <Part kicker="Part one" title="The six stages every firm builds from">
        <Body>
          No spring week uses all six; most use three or four. But across 15-25 applications you will hit every one
          of them, so you prepare for all six.
        </Body>
        <Numbered items={STAGES} />
        <Body>
          Many firms will not look at any part of your application until you have completed the HireVue or online
          test. “Apply early” really means “complete every gated stage early”.
        </Body>
        <PartTag parts="Part 1, and per firm in the appendix," />
      </Part>

      <Part kicker="Part four" title="The shape of the year">
        <Body>Dates shift every year and tracker alerts handle the exact ones for you. The shape does not change.</Body>
        {CALENDAR.map((block) => (
          <View key={block.when} style={styles.ruleText}>
            <Text style={[styles.ruleTitle, { color: palette.text }]}>{block.when}</Text>
            <Body>{block.body}</Body>
          </View>
        ))}
        <Body>
          A rushed application in the first hour is worse than an excellent one on day five. The people who send 100
          sloppy applications and get nothing are not evidence that volume fails; they are evidence that quality times
          volume is a product, and zero times anything is zero. The way you get both is preparing your materials before
          portals open.
        </Body>
        <PartTag parts="Part 4" />
      </Part>

      <Part kicker="Part five" title="The CV kill-list">
        <Body>
          Your CV does most of the rejecting. Firms know you are 18 or 19; they expect evidence of ability, drive and
          interestingness, presented flawlessly. At a firm skimming thousands of CVs, sloppiness is the cheapest
          possible reason to say no.
        </Body>
        <View style={styles.list}>
          {KILL_LIST.map((item) => (
            <View key={item} style={styles.listRow}>
              <Text style={[styles.listMark, { color: palette.danger }]} accessibilityLabel="Avoid">
                ×
              </Text>
              <Text style={[styles.listText, { color: palette.text }]}>{item}</Text>
            </View>
          ))}
        </View>
        <Text style={[styles.ruleTitle, { color: palette.text }]}>The rule for every bullet</Text>
        <Body>Context, then action, then result, opening with a strong active verb and ending with a number.</Body>
        <Quote>“Member of school investment club and helped organise events”</Quote>
        <Text style={[styles.tag, { color: palette.faint }]}>becomes</Text>
        <Quote>
          “Co-ran school investment society (60 members); built a six-stock mock portfolio that returned 14% over two
          terms and presented weekly market updates to 40+ students”
        </Quote>
        <PartTag parts="Part 5, with the formatting rules and the template," />
        <RichText
          muted
          parts={[
            'Want it checked against a real target first? The ',
            { text: 'CV rater', to: '/cv-rater' },
            ' is free and scores it the way a screener at your firm would.',
          ]}
        />
      </Part>

      <Part kicker="Part six" title="The competitor-swap test">
        <Body>
          Most banks ask one to three written questions of 150-300 words instead of, or alongside, a cover letter: why
          this role, why this firm, and a wildcard. This is the quality check for the second one.
        </Body>
        <Quote>
          Read your “why this firm” answer and mentally replace the firm’s name with its closest competitor. If the
          answer still works, it has failed.
        </Quote>
        <Body>
          Specificity comes from named recent deals, programme names, awards, annual report details, regions and sector
          strengths, campaigns, and, with permission, named employees you have spoken to. This takes effort, which is
          exactly why it works: most applicants recycle one letter across ten firms and it is obvious.
        </Body>
        <PartTag parts="Part 6, with the five stories and a real annotated cover letter," />
      </Part>

      <Part kicker="Part seven" title="One script that works">
        <Body>
          Networking will not rescue a bad application, but it multiplies a good one. The connection request, inside
          LinkedIn’s 300-character limit, on the mutual-ground pattern:
        </Body>
        <Quote>
          “Hi [Name], I hope you’re well! I went to [same school / grew up in the same area / same society] and I’m a
          first year at [uni] exploring [division]. Your path to [firm] stood out to me, so I thought I’d reach out.
          Would you be open to a quick chat? [You]”
        </Quote>
        <Body>
          Genuine mutual ground, a light and honest compliment about their path, one clear and small ask. Start two or
          more weeks before a firm’s applications open.
        </Body>
        <PartTag parts="Part 7, with the follow-up and interview-invite scripts," />
      </Part>

      <Part kicker="Part fifteen" title="The pre-flight checklists">
        <Body>Run before every stage. A checklist you actually run beats a thorough one you do not.</Body>
        {CHECKLISTS.map((list) => (
          <View key={list.title} style={styles.ruleText}>
            <Text style={[styles.ruleTitle, { color: palette.text }]}>{list.title}</Text>
            {list.items.map((item) => (
              <Body key={item}>{`• ${item}`}</Body>
            ))}
          </View>
        ))}
        <RichText
          muted
          parts={[
            'The loop all of this runs on is free: alerts on at the ',
            { text: 'live tracker', to: '/internship-tracker' },
            ', apply the same day, drill at ',
            { text: 'OA prep', to: '/oa-prep' },
            ' before the wave hits, rehearse in the ',
            { text: 'interview course', to: '/interview-course' },
            '.',
          ]}
        />
      </Part>

      {sells ? (
        <Card>
          <DocHeading title="Free edition and full playbook" />
          <Body>47 pages, fifteen parts and a firm-by-firm appendix.</Body>
          {FREE_VS_FULL.map((row) => (
            <View
              key={row.label}
              style={styles.compare}
              accessible
              accessibilityLabel={`${row.label}. Free: ${row.free === false ? 'Not included' : row.free}. Full: ${row.full}`}>
              <Text style={[styles.listText, { color: palette.text }]}>{row.label}</Text>
              <SymbolView
                name={
                  row.free === false
                    ? { ios: 'lock', android: 'lock', web: 'lock' }
                    : { ios: 'checkmark', android: 'check', web: 'check' }
                }
                tintColor={row.free === false ? palette.faint : palette.tint}
                size={16}
              />
            </View>
          ))}
          <Button label="See the full playbook" onPress={() => openWebPage('/spring-week-playbook', 'Spring Week Playbook')} />
        </Card>
      ) : (
        <Text style={[styles.tag, { color: palette.faint }]}>That is the end of the free edition.</Text>
      )}
      <Text style={[styles.tag, { color: palette.faint }]}>
        Written by Tanuj Kakumani. Not affiliated with any firm named on this page.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroTitle: {
    fontSize: 26,
    lineHeight: 31,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  heroSub: {
    fontSize: 17,
  },
  heroSmall: {
    fontSize: 13,
    lineHeight: 18,
  },
  funnel: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: Spacing.three,
  },
  funnelStep: {
    width: '50%',
    gap: 2,
  },
  funnelValue: {
    fontSize: 28,
    lineHeight: 32,
    fontWeight: '700',
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  tag: {
    fontSize: 13,
    lineHeight: 18,
    fontStyle: 'italic',
  },
  quote: {
    borderLeftWidth: 3,
    paddingLeft: Spacing.three,
  },
  quoteText: {
    fontSize: 16,
    lineHeight: 24,
    fontStyle: 'italic',
  },
  list: {
    gap: Spacing.two,
  },
  listRow: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  listMark: {
    width: 18,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '700',
  },
  listText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
  },
  ruleText: {
    flex: 1,
    gap: 4,
  },
  ruleTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
  },
  compare: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 32,
  },
});
