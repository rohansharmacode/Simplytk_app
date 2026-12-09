import { router, useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { StyleSheet, View } from 'react-native';

import { Note } from '@/components/ai-tool';
import { Text } from '@/components/text';
import { Button, Card, Group, Row, Screen, SectionHeader, Title } from '@/components/ui';
import { Radius, Spacing, Tabular, toneColors } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { useRun } from '@/hooks/use-run';
import { shareDownload } from '@/lib/cv-files';
import { CV_TEMPLATE_FILE_NAME, CV_TEMPLATE_SECTIONS, CV_TEMPLATE_TIPS, cvTemplateUrl, DOCX_MIME_TYPE, type TemplateSection } from '@/lib/cv-template';
import { hideSplash } from '@/lib/splash';
import { openSitePath } from '@/lib/web-pages';

/**
 * The free CV template, as simplytk.com/cv-template has it: the one-page Word file, handed to the
 * share sheet so it opens in Word, Pages or Google Docs or saves to Files, and how a recruiter
 * reads each part of it.
 */
export default function CvTemplateScreen() {
  const palette = usePalette();
  const download = useRun();

  useFocusEffect(hideSplash);

  return (
    <Screen>
      <Title
        eyebrow="Free download"
        title="CV template"
        subtitle="One page, plain styles, no columns. Opens in Word, Google Docs and Pages."
      />
      <Button
        label="Download the template (.docx)"
        icon={{ ios: 'arrow.down.doc', android: 'download' }}
        busy={download.busy}
        onPress={() => void download.run(() => shareDownload(cvTemplateUrl(), CV_TEMPLATE_FILE_NAME, DOCX_MIME_TYPE))}
      />
      <Note text={download.error} tone="error" />
      <Button
        variant="secondary"
        label="Rate a CV you already have"
        icon={{ ios: 'gauge.with.needle', android: 'speed' }}
        onPress={() => router.push('/cv-rater')}
      />

      <SectionHeader title="How to fill it in" />
      {CV_TEMPLATE_SECTIONS.map((section, index) => (
        <SectionCard key={section.title} section={section} n={index + 1} />
      ))}

      <SectionHeader title="Keep track of every version" />
      <Card style={styles.card}>
        {CV_TEMPLATE_TIPS.map((tip) => (
          <View key={tip.title} style={styles.tip}>
            <View style={styles.tipHead}>
              <SymbolView name={{ ios: 'doc.text', android: 'description', web: 'description' }} tintColor={palette.tint} size={16} />
              <Text accessibilityRole="header" style={[styles.tipTitle, { color: palette.text }]}>
                {tip.title}
              </Text>
            </View>
            <Text style={[styles.body, { color: palette.textSecondary }]}>{tip.body}</Text>
          </View>
        ))}
      </Card>
      <Group>
        <Row
          icon={{ ios: 'folder', android: 'folder_open' }}
          title="Manage your CVs"
          chevron
          onPress={() => openSitePath('/dashboard/documents', 'Documents')}
        />
        <Row
          icon={{ ios: 'wand.and.stars', android: 'auto_fix_high' }}
          title="Tailor a CV to a posting"
          chevron
          onPress={() => openSitePath('/cv-tailor', 'CV Tailor')}
        />
      </Group>
    </Screen>
  );
}

/** One part of the CV: what goes in it and, where the site gives one, a weak and a strong line. */
function SectionCard({ section, n }: { section: TemplateSection; n: number }) {
  const palette = usePalette();
  return (
    <Card style={styles.card}>
      <View style={styles.sectionHead}>
        <Text style={[styles.number, Tabular, { color: palette.tint }]}>{n}</Text>
        <Text accessibilityRole="header" style={[styles.sectionTitle, { color: palette.text }]}>
          {section.title}
        </Text>
      </View>
      {section.points.map((point) => (
        <View key={point} style={styles.point}>
          <Text style={[styles.body, { color: palette.textSecondary }]}>{'•'}</Text>
          <Text style={[styles.body, styles.pointText, { color: palette.textSecondary }]}>{point}</Text>
        </View>
      ))}
      {section.weak && section.strong ? (
        <View style={styles.examples}>
          <Example label="Weak" line={section.weak} strong={false} />
          <Example label="Strong" line={section.strong} strong />
        </View>
      ) : null}
    </Card>
  );
}

function Example({ label, line, strong }: { label: string; line: string; strong: boolean }) {
  const palette = usePalette();
  const colors = toneColors(palette, strong ? 'green' : 'red');
  return (
    <View accessible accessibilityLabel={`${label}: ${line}`} style={[styles.example, { backgroundColor: colors.bg }]}>
      <View style={styles.exampleHead}>
        <SymbolView
          name={strong ? { ios: 'checkmark', android: 'check', web: 'check' } : { ios: 'xmark', android: 'close', web: 'close' }}
          tintColor={colors.fg}
          size={13}
          weight="bold"
        />
        <Text style={[styles.exampleLabel, { color: colors.fg }]}>{label}</Text>
      </View>
      <Text style={[styles.body, { color: strong ? palette.text : palette.textSecondary }]}>{line}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.three,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.two,
  },
  number: {
    fontSize: 15,
    fontWeight: '700',
  },
  sectionTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '700',
  },
  point: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  pointText: {
    flex: 1,
  },
  examples: {
    gap: Spacing.two,
  },
  example: {
    borderRadius: Radius.small,
    padding: Spacing.three,
    gap: Spacing.one,
  },
  exampleHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  exampleLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  tip: {
    gap: Spacing.one,
  },
  tipHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  tipTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
  },
});
