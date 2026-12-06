import { router, useFocusEffect, useLocalSearchParams, type Href } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { openDocLink } from '@/components/doc-view';
import { LoadState } from '@/components/load-state';
import { FirmLogo, OpeningCard } from '@/components/opening-card';
import { Text } from '@/components/text';
import { Button, Card, Empty, Group, Row, Screen, SectionHeader, Stat, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { cycleYear, fetchCompanyPage } from '@/lib/companies';
import { openOutside } from '@/lib/open';
import { SECTOR_LABELS } from '@/lib/pages/societies';
import { hideSplash } from '@/lib/splash';
import { formatDate, typeLabel } from '@/lib/tracker/openings';

/** A firm's page, as simplytk.com/companies/<slug>: what is live, what just closed, where to apply. */
export default function CompanyScreen() {
  const palette = usePalette();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const load = useCallback(() => fetchCompanyPage(String(slug).toLowerCase()), [slug]);
  const { data, error, missing, refreshing, refresh } = useLoad(load, String(slug));
  const now = useMemo(() => new Date(), [data]); // eslint-disable-line react-hooks/exhaustive-deps
  useFocusEffect(hideSplash);

  if (data === null) {
    return (
      <Screen>
        <Title eyebrow="Firm" title="Firm not found" />
        <Empty
          title="We don’t track this firm yet"
          body="Spotted one of its openings? Send us the link."
          action={<Button label="Submit an opening" onPress={() => router.push('/submit-opening')} />}
        />
      </Screen>
    );
  }

  const company = data?.company;
  const title = company ? `${company.name} spring week & internships ${cycleYear(now)}` : 'Firm';

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Title eyebrow={company?.sector ? (SECTOR_LABELS[company.sector] ?? company.sector) : 'Firm'} title={title} />
      <LoadState
        loaded={!!data}
        error={error}
        missing={missing}
        retry={refresh}
        web={{ path: `/companies/${slug}`, title: 'Firm' }}
      />
      {data && company ? (
        <>
          <Card>
            <View style={styles.head}>
              <FirmLogo opening={{ companies: { name: company.name, logo_url: company.logo_url } }} size={52} />
              <View style={styles.stats}>
                <Stat
                  value={String(data.open.length)}
                  label={data.open.length === 1 ? 'Live opening' : 'Live openings'}
                  color={data.open.length > 0 ? palette.success : palette.textSecondary}
                />
                <Stat value={String(data.recentlyClosed.length)} label="Recently closed" color={palette.textSecondary} />
              </View>
            </View>
            {company.careers_page_url ? (
              <Button
                variant="secondary"
                label="Careers page"
                icon={{ ios: 'arrow.up.right.square', android: 'open_in_new' }}
                onPress={() => void openOutside(company.careers_page_url!, 'browser')}
              />
            ) : null}
          </Card>

          <SectionHeader title="Live openings" count={data.open.length} />
          {data.open.length === 0 ? (
            <Empty
              title="Nothing live right now"
              body="Star this firm’s openings in the tracker when they appear, or send us a link we’re missing."
              action={<Button variant="secondary" label="Submit an opening" onPress={() => router.push('/submit-opening')} />}
            />
          ) : (
            data.open.map((opening) => <OpeningCard key={opening.id} opening={opening} now={now} />)
          )}

          {data.recentlyClosed.length > 0 ? (
            <>
              <SectionHeader title="Recently closed" count={data.recentlyClosed.length} />
              <Group>
                {data.recentlyClosed.map((job) => (
                  <Row
                    key={job.id}
                    title={job.title}
                    subtitle={[typeLabel(job.programme_type), job.closed_at ? `Closed ${formatDate(job.closed_at)}` : '']
                      .filter(Boolean)
                      .join(' · ')}
                    chevron
                    onPress={() => router.push({ pathname: '/opening/[id]', params: { id: job.id } })}
                  />
                ))}
              </Group>
            </>
          ) : null}

          {company.sponsor_rating ? (
            <Card>
              <Text style={[styles.factLabel, { color: palette.textSecondary }]}>Visa sponsorship</Text>
              <Text style={[styles.factValue, { color: palette.text }]}>
                {`Licensed Skilled Worker sponsor${
                  company.sponsor_rating === 'A' || company.sponsor_rating === 'B' ? ` (${company.sponsor_rating} rating)` : ''
                }`}
              </Text>
            </Card>
          ) : null}

          <Group>
            <Row
              icon={{ ios: 'list.bullet.rectangle', android: 'list' }}
              title={`${company.name} in the tracker`}
              chevron
              onPress={() => router.navigate(`/tracker?firm=${encodeURIComponent(company.name)}` as Href)}
            />
            <Row
              icon={{ ios: 'calendar.badge.clock', android: 'event_upcoming' }}
              title="When firms usually open"
              chevron
              onPress={() => openDocLink('/expected-openings', 'Opening soon')}
            />
          </Group>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.four,
  },
  stats: {
    flex: 1,
    flexDirection: 'row',
    gap: Spacing.five,
  },
  factLabel: {
    fontSize: 13,
  },
  factValue: {
    fontSize: 16,
    fontWeight: '600',
  },
});
