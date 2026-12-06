import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { Button, Empty, Loading, Screen, Title } from '@/components/ui';
import { fetchApplicationForJob, setStage, trackOpening } from '@/lib/applications/queries';
import { resolveJobId } from '@/lib/dashboard/queries';
import { trackTarget } from '@/lib/dashboard/track';
import { hapticFinished } from '@/lib/haptics';
import { hideSplash } from '@/lib/splash';

/**
 * simplytk.com/track: the "Add to tracker" button in an alert email. It saves the opening
 * (or marks it applied) and lands on My applications, as the website's page does.
 */
export default function TrackScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ job?: string; company?: string; key?: string; applied?: string }>();
  const target = trackTarget(params);
  const [failure, setFailure] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    hideSplash();
    if (!target || started.current) return;
    started.current = true;
    void (async () => {
      try {
        const jobId = target.kind === 'job' ? target.jobId : await resolveJobId(target.companyId, target.key);
        if (!jobId) throw new Error('That opening is not on the tracker any more.');
        const stage = target.applied ? 'applied' : 'not_started';
        const existing = await fetchApplicationForJob(jobId);
        if (existing) {
          if (target.applied) await setStage(existing, stage);
        } else {
          await trackOpening(jobId, stage);
        }
        hapticFinished();
        router.replace('/applications');
      } catch (error) {
        setFailure(error instanceof Error ? error.message : 'Try again from the tracker.');
      }
    })();
  }, [router, target]);

  return (
    <Screen>
      <Title eyebrow="My tracker" title="Add to my tracker" />
      {!target ? (
        <Empty
          title="Nothing to add"
          body="This link carries no opening."
          action={<Button variant="secondary" label="Open the tracker" onPress={() => router.navigate('/tracker')} />}
        />
      ) : failure ? (
        <Empty
          title="Couldn’t add that"
          body={failure}
          action={<Button variant="secondary" label="Open my tracker" onPress={() => router.replace('/applications')} />}
        />
      ) : (
        <Loading />
      )}
    </Screen>
  );
}
