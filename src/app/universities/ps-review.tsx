import { useFocusEffect } from 'expo-router';
import { Platform } from 'react-native';

import { Article, Body, Bullets, ToolCard } from '@/components/universities';
import { Button, Card, Screen, Title } from '@/components/ui';
import { notInAppMessage, PS_REVIEW_INCLUDED, PS_REVIEW_TURNAROUND, REVIEW_FAST_TRACK_TURNAROUND } from '@/lib/universities/ps-review';
import { openSitePath, openWebPage } from '@/lib/web-pages';
import { hideSplash } from '@/lib/splash';

/**
 * simplytk.com/personal-statement-review. The service is paid, so the order form and the
 * checkout stay on the website: Android opens it there, and iOS, which sells nothing,
 * says so without pointing anywhere else.
 */
export default function PersonalStatementReviewScreen() {
  useFocusEffect(hideSplash);
  const ios = Platform.OS === 'ios';
  return (
    <Screen>
      <Title eyebrow="One-off service" title="Personal statement review" subtitle="A human read of your UCAS statement, annotated line by line." />

      {ios ? (
        <Card>
          <Body secondary>{notInAppMessage('Personal statement reviews')}</Body>
        </Card>
      ) : (
        <Card>
          <Body secondary>{`${PS_REVIEW_TURNAROUND}, or ${REVIEW_FAST_TRACK_TURNAROUND.toLowerCase()} on the fast track. You order and pay on simplytk.com, then send your statement.`}</Body>
          <Button label="Order on simplytk.com" onPress={() => openWebPage('/personal-statement-review', 'Personal statement review')} />
        </Card>
      )}

      <Article title="What you get">
        <Bullets mark="check" items={ios ? PS_REVIEW_INCLUDED.filter((line) => !line.includes('payment')) : PS_REVIEW_INCLUDED} />
      </Article>

      <Article title="Why not the free AI review?">
        <Body secondary>
          The PS Builder scores each answer, catches repetition and flags phrasing any applicant could have written. It
          cannot judge voice, or spot that your best material is buried in the third answer.
        </Body>
        <ToolCard label="Try the PS Builder first" note="Draft the three answers and get them marked against a rubric." onPress={() => openSitePath('/ps-builder', 'PS Builder')} />
      </Article>
    </Screen>
  );
}
