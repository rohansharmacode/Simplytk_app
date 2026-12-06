import { SymbolView } from 'expo-symbols';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Card, Kicker } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { emailChecks } from '@/lib/outreach';

/**
 * "The first ten seconds": the site's eight checks on the subject and the email, run on the
 * text itself as the student edits, so they read the same every time.
 */
export function OutreachChecks({
  subject,
  body,
  company,
  recipientName,
}: {
  subject: string;
  body: string;
  company: string;
  recipientName: string;
}) {
  const palette = usePalette();
  const checks = useMemo(
    () => emailChecks({ subject, body, company, recipientName }),
    [subject, body, company, recipientName],
  );
  const passed = checks.filter((check) => check.passed).length;
  return (
    <Card style={styles.card}>
      <View style={styles.head}>
        <Kicker>The first ten seconds</Kicker>
        <Text
          accessibilityLabel={`${passed} of ${checks.length} passed`}
          style={[styles.count, Tabular, { color: palette.textSecondary }]}>
          {`${passed}/${checks.length}`}
        </Text>
      </View>
      <Text style={[styles.hint, { color: palette.textSecondary }]}>
        Checked from the text itself as you edit, not by the model, so they are the same every time.
      </Text>
      {checks.map((check) => (
        <View
          key={check.name}
          accessible
          accessibilityLabel={`${check.name}: ${check.passed ? 'passed' : 'needs work'}. ${check.detail}`}
          style={styles.check}>
          <SymbolView
            name={
              check.passed
                ? { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }
                : { ios: 'exclamationmark.circle.fill', android: 'error', web: 'error' }
            }
            tintColor={check.passed ? palette.success : palette.warning}
            size={18}
            style={styles.icon}
          />
          <View style={styles.text}>
            <Text style={[styles.name, { color: palette.text }]}>{check.name}</Text>
            <Text style={[styles.detail, { color: palette.textSecondary }]}>{check.detail}</Text>
          </View>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.three,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  count: {
    fontSize: 14,
    fontWeight: '700',
  },
  hint: {
    fontSize: 13,
    lineHeight: 18,
  },
  check: {
    flexDirection: 'row',
    gap: Spacing.two,
    alignItems: 'flex-start',
  },
  icon: {
    marginTop: 1,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 20,
  },
  detail: {
    fontSize: 14,
    lineHeight: 19,
  },
});
