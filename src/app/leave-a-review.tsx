import { useFocusEffect } from 'expo-router';
import { StyleSheet } from 'react-native';

import { Text } from '@/components/text';
import { Button, Card, Kicker, Screen, Title } from '@/components/ui';
import { usePalette } from '@/hooks/use-palette';
import { openOutside } from '@/lib/open';
import { TRUSTPILOT_REVIEW_URL } from '@/lib/pages/contact';
import { hideSplash } from '@/lib/splash';
import { openWebPage } from '@/lib/web-pages';

/**
 * simplytk.com/leave-a-review. Reviews for the wall of love are read and moderated on the
 * site's server, which the app has no route to yet, so the form itself opens on simplytk.com.
 */
export default function LeaveAReviewScreen() {
  const palette = usePalette();
  useFocusEffect(hideSplash);
  const body = [styles.body, { color: palette.textSecondary }];
  return (
    <Screen>
      <Title eyebrow="Wall of love" title="Leave a review" subtitle="Did simplytk help you get somewhere? Tell the next student." />
      <Card>
        <Kicker>On the wall</Kicker>
        <Text style={body}>
          What did you use, and what happened? Offers, interviews and near misses all count. Sign it with a first name
          and, if you like, where you are (Imperial, first year).
        </Text>
        <Text style={body}>Tanuj reads every review before it goes on the home page. Ask and it comes down any time.</Text>
        <Button label="Write a review" onPress={() => openWebPage('/leave-a-review', 'Leave a review')} />
      </Card>
      <Card>
        <Kicker>Trustpilot</Kicker>
        <Text style={body}>The same words on a site a stranger trusts more. It helps students who have never heard of simplytk.</Text>
        <Button variant="secondary" label="Post it on Trustpilot" onPress={() => void openOutside(TRUSTPILOT_REVIEW_URL, 'browser')} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
});
