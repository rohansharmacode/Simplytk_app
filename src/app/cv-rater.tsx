import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { Note, Picker } from '@/components/ai-tool';
import { Field } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { Text } from '@/components/text';
import { ScoreBoards, type ScoreBoardData } from '@/components/tools/cv-rater-board';
import { CvProgressCard } from '@/components/tools/cv-rater-progress';
import { Button, Card, Empty, Hero, Kicker, Pill, Screen, SectionHeader, Title } from '@/components/ui';
import { Spacing, Tabular, toneColors } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { useRun } from '@/hooks/use-run';
import { quotaLine } from '@/lib/ai-tools';
import { shareDownload } from '@/lib/cv-files';
import {
  canRate,
  CV_RATER_DISCLAIMER,
  cvMimeType,
  cvScoreTone,
  deleteQuestion,
  holdRating,
  isUsername,
  JOB_ADVERT_NOTE,
  SLOW_RATING_NOTE,
  SLOW_RATING_SECONDS,
} from '@/lib/cv-rater';
import { pickCv } from '@/lib/pick-cv';
import {
  deleteCvRating,
  getCvBoards,
  getCvFileUrl,
  getCvRater,
  rateCv,
  type BoardPeriod,
  type CvLockerEntry,
  type UploadedFile,
} from '@/lib/site-api';
import { hideSplash } from '@/lib/splash';

/** The players and universities boards, as the shared board draws them. */
async function loadBoards(period: BoardPeriod): Promise<ScoreBoardData> {
  const { board, universities } = await getCvBoards(period);
  return { entries: board.entries, near: board.near, you: board.you, caption: null, universities };
}

/**
 * The CV rater: upload a CV and say what it's for, get a mark out of 100 with recruiter checks,
 * a breakdown, rewritten bullets and what to fix first. The locker keeps every rated CV, the
 * progress card compares ratings, and the boards rank students and universities.
 */
export default function CvRaterScreen() {
  const palette = usePalette();
  const { data, error, missing, refreshing, refresh, reload } = useLoad(getCvRater);
  const [file, setFile] = useState<UploadedFile | null>(null);
  const [targetRole, setTargetRole] = useState('');
  const [targetCompany, setTargetCompany] = useState('');
  const [sector, setSector] = useState('investment_banking');
  const [jobDescription, setJobDescription] = useState('');
  const [username, setUsername] = useState('');
  const [slow, setSlow] = useState(false);
  const [boardKey, setBoardKey] = useState(0);
  const [actingOn, setActingOn] = useState<string | null>(null);
  const picking = useRun();
  const rating = useRun();
  const fileAction = useRun();
  const shown = useRef(false);

  useFocusEffect(hideSplash);

  // Back from a result or a saved rating: the locker, the history and the allowance may have
  // moved (a delete, a new score), so read them again. Not on the first focus, which loads anyway.
  useFocusEffect(
    useCallback(() => {
      if (shown.current) void reload();
      shown.current = true;
    }, [reload]),
  );

  // A rating that earned a top mark is read twice, so it can run past the first few seconds.
  useEffect(() => {
    if (!rating.busy) return;
    const timer = setTimeout(() => setSlow(true), SLOW_RATING_SECONDS * 1000);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [rating.busy]);

  async function choose() {
    const picked = await picking.run(pickCv);
    if (picked) setFile(picked);
  }

  async function rate() {
    if (!file) return;
    const role = targetRole.trim();
    const company = targetCompany.trim();
    const result = await rating.run(() =>
      rateCv({ ...file, targetRole: role, targetCompany: company, sector, jobDescription, username: username.trim() }),
    );
    // A refused rating may still have used the day's allowance, so the allowance is read again either way.
    void reload();
    if (!result) return;
    setBoardKey((key) => key + 1);
    const key = holdRating({ rating: result, targetRole: role, targetCompany: company });
    router.push({ pathname: '/cv-rating', params: { id: key } });
  }

  async function download(entry: CvLockerEntry) {
    setActingOn(entry.id);
    await fileAction.run(async () => {
      const { url } = await getCvFileUrl(entry.id);
      await shareDownload(url, entry.fileName, cvMimeType(entry.fileName));
    });
    setActingOn(null);
  }

  function confirmDelete(entry: CvLockerEntry) {
    Alert.alert(deleteQuestion(entry.fileName), undefined, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          setActingOn(entry.id);
          void fileAction
            .run(() => deleteCvRating(entry.id))
            .then((done) => {
              setActingOn(null);
              if (!done) return;
              // The score went with the file, so the history and the boards move too.
              void reload();
              setBoardKey((key) => key + 1);
            });
        },
      },
    ]);
  }

  async function pullToRefresh() {
    setBoardKey((key) => key + 1);
    await refresh();
  }

  const needsUsername = data ? data.username === null : false;
  const ready = canRate({ hasFile: !!file, targetRole, needsUsername, username });
  const locker = data?.locker;

  return (
    <Screen refreshing={refreshing} onRefresh={() => void pullToRefresh()}>
      <Title eyebrow="AI CV feedback" title="CV Rater" subtitle="A score out of 100 with specific fixes." />

      <LoadState loaded={!!data} error={error} missing={missing} retry={refresh} web={{ path: '/cv-rater', title: 'CV Rater' }} />

      {data ? (
        <>
          <Hero>
            <Kicker color={palette.tint}>Marked like a recruiter would</Kicker>
            <Text style={[styles.heroBody, { color: palette.textSecondary }]}>
              Upload your CV and say what you’re applying for. You get a mark out of 100, recruiter checks, what’s
              working, what to fix first and stronger versions of your weakest bullets.
            </Text>
          </Hero>

          <Card style={styles.card}>
            <Button
              variant={file ? 'secondary' : 'primary'}
              label={file ? file.fileName : 'Choose your CV'}
              icon={file ? { ios: 'checkmark.circle.fill', android: 'check_circle' } : { ios: 'doc.badge.plus', android: 'upload_file' }}
              busy={picking.busy}
              onPress={() => void choose()}
            />
            <Note text={picking.error ?? (file ? 'Tap to choose a different file.' : 'PDF, DOCX or TXT, up to 5 MB.')} tone={picking.error ? 'error' : undefined} />
            <Field label="Role" placeholder="e.g. Spring week, Markets" value={targetRole} onChangeText={(text) => setTargetRole(text.slice(0, 120))} />
            <Picker label="Sector" options={data.sectors} value={sector} onChange={setSector} />
            <Field
              label="Firm (optional)"
              placeholder="e.g. Goldman Sachs"
              value={targetCompany}
              onChangeText={(text) => setTargetCompany(text.slice(0, 80))}
            />
            <Field
              label="Job advert (optional)"
              multiline
              minHeight={90}
              placeholder="Paste it to score against it"
              value={jobDescription}
              onChangeText={(text) => setJobDescription(text.slice(0, 12000))}
              hint={JOB_ADVERT_NOTE}
            />
            {needsUsername ? (
              <Field
                label="Leaderboard username"
                placeholder="e.g. quant_hopeful"
                value={username}
                onChangeText={(text) => setUsername(text.slice(0, 20))}
                hint={
                  username.trim() && !isUsername(username)
                    ? '3 to 20 letters, numbers or underscores.'
                    : '3 to 20 letters, numbers or underscores. Shown next to your score on the leaderboard; you only pick it once.'
                }
              />
            ) : null}
            <Note text={rating.error} tone="error" />
            <Button
              label={rating.busy ? 'Scoring your CV…' : 'Rate my CV'}
              icon={{ ios: 'sparkles', android: 'auto_awesome' }}
              busy={rating.busy}
              disabled={!ready}
              onPress={() => void rate()}
            />
            {slow ? <Note text={SLOW_RATING_NOTE} /> : null}
            <Note text={quotaLine(data.quota, 'rating')} />
          </Card>

          <CvProgressCard points={data.history} rubricVersion={data.rubricVersion} />

          {locker ? (
            <>
              <SectionHeader title="Your CVs" icon={{ ios: 'folder.fill', android: 'folder' }} count={locker.length} />
              {locker.length === 0 ? (
                <Empty mascot={false} title="No CVs saved yet" body="Rated CVs are saved here." />
              ) : (
                <>
                  <Note text={fileAction.error} tone="error" />
                  {locker.map((entry) => (
                    <LockerCard
                      key={entry.id}
                      entry={entry}
                      busy={actingOn === entry.id && fileAction.busy}
                      onOpen={() => router.push({ pathname: '/cv-rating', params: { id: entry.id } })}
                      onDownload={() => void download(entry)}
                      onDelete={() => confirmDelete(entry)}
                    />
                  ))}
                </>
              )}
            </>
          ) : null}

          <ScoreBoards
            load={loadBoards}
            tone={cvScoreTone}
            uniCaption="Each uni’s five best scores."
            emptyBody="Rate your CV to take the first place."
            refreshKey={boardKey}
          />

          <View style={styles.disclaimer} accessibilityLabel={`How to read this score. ${CV_RATER_DISCLAIMER.join(' ')}`}>
            {CV_RATER_DISCLAIMER.map((paragraph) => (
              <Text key={paragraph} style={[styles.small, { color: palette.textSecondary }]}>
                {paragraph}
              </Text>
            ))}
          </View>
        </>
      ) : null}
    </Screen>
  );
}

/** One rated CV in the locker: its score, and its feedback, file and delete. */
function LockerCard({
  entry,
  busy,
  onOpen,
  onDownload,
  onDelete,
}: {
  entry: CvLockerEntry;
  busy: boolean;
  onOpen: () => void;
  onDownload: () => void;
  onDelete: () => void;
}) {
  const palette = usePalette();
  const date = new Date(entry.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const colors = toneColors(palette, cvScoreTone(entry.score));
  return (
    <Card style={styles.lockerCard}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${entry.fileName}, scored ${entry.score}. Open its feedback.`}
        onPress={onOpen}
        style={({ pressed }) => [styles.lockerHead, pressed && { opacity: 0.6 }]}>
        <View style={styles.lockerText}>
          <Text style={[styles.lockerName, { color: palette.text }]} numberOfLines={1}>
            {entry.fileName}
          </Text>
          <Text style={[styles.small, { color: palette.textSecondary }]} numberOfLines={1}>
            {[entry.targetRole, date, entry.earlierScale ? 'earlier scale' : ''].filter(Boolean).join(' · ')}
          </Text>
        </View>
        <Text style={[styles.lockerScore, Tabular, { color: colors.fg }]}>{entry.score}</Text>
      </Pressable>
      <View style={styles.lockerActions}>
        <Pill label="Feedback" onPress={onOpen} />
        {entry.hasFile ? <Pill label={busy ? 'Opening…' : 'Download'} onPress={busy ? undefined : onDownload} /> : null}
        <Pill label="Delete" tone="red" onPress={busy ? undefined : onDelete} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  heroBody: {
    fontSize: 15,
    lineHeight: 21,
  },
  card: {
    gap: Spacing.three,
  },
  small: {
    fontSize: 13,
    lineHeight: 19,
  },
  disclaimer: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.one,
  },
  lockerCard: {
    gap: Spacing.three,
  },
  lockerHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  lockerText: {
    flex: 1,
    gap: 2,
  },
  lockerName: {
    fontSize: 15,
    fontWeight: '600',
  },
  lockerScore: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  lockerActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
});
