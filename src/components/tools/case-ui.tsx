import { router, type Href } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { IconTile, type Icon } from '@/components/ui';
import { Radius, Spacing, Tabular, toneColors } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import type { CaseDifficulty, CaseStage } from '@/lib/case-api';
import { bandTone, caseLinkTarget, type CaseLink } from '@/lib/case';
import { openSitePath, openWebPage } from '@/lib/web-pages';

/** The pieces the Case Prep hub, the case interview and the structuring drill share. */

/** Opens a link from the case pages: the app's own screen where it has one, else the site. */
export function openCaseLink(link: CaseLink) {
  const target = caseLinkTarget(link.path);
  if (target.kind === 'app') router.push(target.href as Href);
  else if (target.kind === 'web') openWebPage(target.path, link.label);
  else openSitePath(target.path, link.label);
}

/** Counts down from `total` while `running`, from the top each time `key` changes; stops at 0. */
export function useCountdown(total: number, key: string, running: boolean): number {
  const [state, setState] = useState({ key, left: total });
  if (state.key !== key) setState({ key, left: total });
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setState((s) => (s.left <= 0 ? s : { ...s, left: s.left - 1 })), 1000);
    return () => clearInterval(timer);
  }, [running, key]);
  return state.key === key ? state.left : total;
}

/** One icon per case type, as the site's case pages give each type its own. */
const TYPE_ICONS: Record<string, Icon> = {
  profitability: { ios: 'chart.line.downtrend.xyaxis', android: 'trending_down' },
  market_entry: { ios: 'globe', android: 'public' },
  market_sizing: { ios: 'ruler', android: 'straighten' },
  growth: { ios: 'chart.line.uptrend.xyaxis', android: 'trending_up' },
  pricing: { ios: 'tag', android: 'sell' },
  new_product: { ios: 'shippingbox', android: 'inventory_2' },
  ma: { ios: 'arrow.triangle.merge', android: 'merge' },
  pe_due_diligence: { ios: 'building.columns', android: 'account_balance' },
  operations: { ios: 'gearshape', android: 'settings' },
  competitive_response: { ios: 'shield.lefthalf.filled', android: 'swords' },
  public_sector: { ios: 'building.2', android: 'domain' },
};

const ANY_TYPE: Icon = { ios: 'square.grid.2x2', android: 'grid_view' };
const OTHER_TYPE: Icon = { ios: 'briefcase', android: 'work' };

export function caseTypeIcon(type: string | null): Icon {
  if (type === null) return ANY_TYPE;
  return TYPE_ICONS[type] ?? OTHER_TYPE;
}

/** The tinted square with the case type's icon. Its name is read out, not shown. */
export function CaseTypeTile({ type, label, size = 40 }: { type: string; label: string; size?: number }) {
  return (
    <View accessible accessibilityLabel={label} accessibilityRole="image">
      <IconTile icon={caseTypeIcon(type)} size={size} />
    </View>
  );
}

export const STAGE_ICONS: Record<CaseStage, Icon> = {
  clarify: { ios: 'questionmark.bubble', android: 'contact_support' },
  structure: { ios: 'list.bullet.indent', android: 'account_tree' },
  exhibit: { ios: 'chart.bar', android: 'bar_chart' },
  maths: { ios: 'function', android: 'calculate' },
  brainstorm: { ios: 'lightbulb', android: 'lightbulb' },
  recommend: { ios: 'person.wave.2', android: 'present_to_all' },
};

const DIFFICULTY_LEVEL: Record<CaseDifficulty, number> = { easy: 1, medium: 2, hard: 3 };

/** Three rising bars, one to three filled. */
export function DifficultyMeter({ difficulty }: { difficulty: CaseDifficulty }) {
  const palette = usePalette();
  const level = DIFFICULTY_LEVEL[difficulty] ?? 2;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Difficulty: ${difficulty}`} style={styles.meter}>
      {[1, 2, 3].map((bar) => (
        <View
          key={bar}
          style={[styles.bar, { height: 6 + bar * 3, backgroundColor: bar <= level ? palette.text : palette.hair }]}
        />
      ))}
    </View>
  );
}

/** A tinted line of text that opens a page, as the site's blue links. */
export function TextLink({ label, onPress }: { label: string; onPress: () => void }) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={label}
      hitSlop={{ top: 8, bottom: 8 }}
      onPress={onPress}
      style={({ pressed }) => [styles.link, pressed && { opacity: 0.5 }]}>
      <Text style={[styles.linkLabel, { color: palette.tint }]}>{label}</Text>
      <SymbolView
        name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
        tintColor={palette.tint}
        size={11}
        weight="bold"
      />
    </Pressable>
  );
}

/** A mark out of 5 in its colour, e.g. "4/5", with the band's name after it when given. */
export function BandText({ band, name, size = 15 }: { band: number; name?: string; size?: number }) {
  const palette = usePalette();
  const color = toneColors(palette, bandTone(band)).fg;
  return (
    <Text style={[styles.band, Tabular, { color, fontSize: size }]}>
      {`${band}/5`}
      {name ? <Text style={[styles.bandName, { color, fontSize: size }]}>{` · ${name}`}</Text> : null}
    </Text>
  );
}

/** A short list with a dot before each line. */
export function Bullets({ items, muted }: { items: string[]; muted?: boolean }) {
  const palette = usePalette();
  if (!items.length) return null;
  return (
    <View style={styles.bullets}>
      {items.map((item, index) => (
        <View key={`${index}-${item.slice(0, 24)}`} style={styles.bullet}>
          <View style={[styles.dot, { backgroundColor: palette.faint }]} />
          <Text style={[styles.body, styles.fill, { color: muted ? palette.textSecondary : palette.text }]}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

/** A tinted box with a bold lead-in: "Fix this first: ...". */
export function Callout({ lead, text, tone = 'amber' }: { lead: string; text: string; tone?: 'amber' | 'blue' }) {
  const palette = usePalette();
  const colors = toneColors(palette, tone);
  return (
    <View style={[styles.callout, { backgroundColor: colors.bg }]}>
      <Text style={[styles.body, styles.fill, { color: palette.text }]}>
        <Text style={styles.strong}>{`${lead} `}</Text>
        {text}
      </Text>
    </View>
  );
}

/** A small uppercase label over a paragraph, as the site's definition lists. */
export function Labelled({ label, text }: { label: string; text: string }) {
  const palette = usePalette();
  return (
    <View style={styles.labelled}>
      <Text style={[styles.labelledLabel, { color: palette.text }]}>{label}</Text>
      <Text style={[styles.body, { color: palette.textSecondary }]}>{text}</Text>
    </View>
  );
}

/** Numbered steps with an icon each: how a drill runs. */
export function Steps({ steps }: { steps: { icon: Icon; text: string }[] }) {
  const palette = usePalette();
  return (
    <View style={styles.steps}>
      {steps.map((step, index) => (
        <View key={step.text} style={styles.step}>
          <IconTile icon={step.icon} size={34} />
          <Text style={[styles.body, styles.fill, { color: palette.text }]}>
            <Text style={[styles.strong, Tabular, { color: palette.tint }]}>{`${index + 1}  `}</Text>
            {step.text}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  meter: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
  },
  bar: {
    width: 5,
    borderRadius: 1.5,
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    minHeight: 28,
  },
  linkLabel: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
    flexShrink: 1,
  },
  band: {
    fontWeight: '700',
  },
  bandName: {
    fontWeight: '600',
  },
  bullets: {
    gap: Spacing.two,
  },
  bullet: {
    flexDirection: 'row',
    gap: Spacing.two + 2,
    alignItems: 'flex-start',
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 9,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  /** Text beside an icon or a dot takes the rest of the row and wraps. */
  fill: {
    flex: 1,
  },
  strong: {
    fontWeight: '700',
  },
  callout: {
    borderRadius: Radius.small,
    padding: Spacing.three,
    flexDirection: 'row',
  },
  labelled: {
    gap: 2,
  },
  labelledLabel: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '600',
  },
  steps: {
    gap: Spacing.three,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
});
