import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Image, Platform, StyleSheet, View } from 'react-native';

import { openDocLink } from '@/components/doc-view';
import { Field } from '@/components/field';
import { Text } from '@/components/text';
import { TextButton } from '@/components/tool-kit';
import { Button, Card, Chip, Kicker, Screen, Title } from '@/components/ui';
import { Radius, Spacing, Type } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  base64Bytes,
  canSendFeedback,
  deviceLine,
  FEEDBACK_KINDS,
  FEEDBACK_MESSAGE_MAX,
  feedbackBody,
  feedbackFailure,
  feedbackMailto,
  SCREENSHOT_MAX_BYTES,
  SCREENSHOT_PASSES,
  screenshotResize,
  type FeedbackKind,
} from '@/lib/feedback';
import { useSession } from '@/lib/session';
import { sendFeedback } from '@/lib/site-api';
import { hideSplash } from '@/lib/splash';

type Screenshot = { uri: string; base64: string; width: number; height: number };
type State = 'form' | 'sent' | 'missing';

/**
 * Report a bug or send feedback: a kind, what happened, and a screenshot from the photo
 * library if it helps. The app version and the phone are filled in. It goes to the team
 * through POST /api/app/feedback; while that route is missing, or signed out, the same
 * report opens as an email instead. `from` names the screen it was opened from.
 */
export default function FeedbackScreen() {
  const palette = usePalette();
  useFocusEffect(hideSplash);
  const session = useSession();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const [kind, setKind] = useState<FeedbackKind>('bug');
  const [message, setMessage] = useState('');
  const [screenshot, setScreenshot] = useState<Screenshot | null>(null);
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<State>('form');

  const appVersion = Constants.expoConfig?.version ?? '';
  const device = useMemo(
    () => deviceLine({ brand: Device.brand, modelName: Device.modelName, osName: Device.osName ?? Platform.OS, osVersion: Device.osVersion }),
    [],
  );
  const screen = typeof from === 'string' && from ? from : 'More';
  const current = FEEDBACK_KINDS.find((entry) => entry.kind === kind) ?? FEEDBACK_KINDS[0];
  const mailto = () => feedbackMailto({ kind, message, screen, appVersion, device, hasScreenshot: screenshot !== null });

  const pickScreenshot = async () => {
    if (picking) return;
    setPicking(true);
    setError(null);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      // Screenshots are PNGs of several MB: scale and re-encode as a JPEG until it fits.
      for (const pass of SCREENSHOT_PASSES) {
        const context = ImageManipulator.manipulate(asset.uri);
        const size = screenshotResize(asset.width, asset.height, pass.edge);
        if (size) context.resize(size);
        const image = await context.renderAsync();
        const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: pass.compress, base64: true });
        if (saved.base64 && base64Bytes(saved.base64) <= SCREENSHOT_MAX_BYTES) {
          setScreenshot({ uri: saved.uri, base64: saved.base64, width: saved.width, height: saved.height });
          return;
        }
      }
      setError('That image is too large to attach. Try a screenshot instead.');
    } catch {
      setError('Could not open that image. Try another one.');
    } finally {
      setPicking(false);
    }
  };

  const submit = async () => {
    if (busy || !canSendFeedback(message)) return;
    if (!session) {
      setState('missing');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await sendFeedback(feedbackBody({ kind, message, screen, appVersion, device, screenshot: screenshot?.base64 }));
      setState('sent');
    } catch (failure) {
      const outcome = feedbackFailure(failure);
      if (outcome.kind === 'missing') setState('missing');
      else setError(outcome.text);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Title eyebrow="Support" title="Report a bug or send feedback" subtitle="A person reads every report." />

      {state === 'sent' ? (
        <Card style={styles.card}>
          <Kicker color={palette.success}>Sent</Kicker>
          <Text accessibilityLiveRegion="polite" style={[styles.heading, { color: palette.text }]}>
            Thanks, the team has it
          </Text>
          <Text style={[styles.body, { color: palette.textSecondary }]}>
            If we need more, we will email the address on your account.
          </Text>
          <Button label="Done" onPress={() => (router.canGoBack() ? router.back() : router.navigate('/more'))} />
          <TextButton
            label="Send another"
            onPress={() => {
              setMessage('');
              setScreenshot(null);
              setState('form');
            }}
          />
        </Card>
      ) : state === 'missing' ? (
        <Card style={styles.card}>
          <Kicker>{session ? 'Coming to the app soon' : 'Signed out'}</Kicker>
          <Text style={[styles.body, { color: palette.textSecondary }]}>
            {session
              ? 'The app can’t send this yet. Email it to us instead: your message and the details are filled in.'
              : 'Sign in to send this from the app, or email it to us: your message and the details are filled in.'}
            {screenshot ? ' Attach the screenshot to the email.' : ''}
          </Text>
          <Button label="Email it to us" icon={{ ios: 'envelope', android: 'mail' }} onPress={() => openDocLink(mailto(), 'Email simplytk')} />
          <TextButton label="Back to the form" onPress={() => setState('form')} />
        </Card>
      ) : (
        <Card style={styles.card}>
          <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel="What is it?">
            {FEEDBACK_KINDS.map((entry) => (
              <Chip key={entry.kind} label={entry.label} selected={entry.kind === kind} onPress={() => setKind(entry.kind)} />
            ))}
          </View>
          <Field
            variant="bare"
            label={kind === 'bug' ? 'What happened' : 'Your feedback'}
            placeholder={current.placeholder}
            value={message}
            onChangeText={setMessage}
            multiline
            minHeight={140}
            maxLength={FEEDBACK_MESSAGE_MAX}
          />

          {screenshot ? (
            <View style={styles.shot}>
              <Image
                source={{ uri: screenshot.uri }}
                accessibilityLabel="Attached screenshot"
                style={[styles.thumb, { aspectRatio: screenshot.width / screenshot.height, backgroundColor: palette.background }]}
              />
              <TextButton label="Remove screenshot" onPress={() => setScreenshot(null)} />
            </View>
          ) : (
            <Button
              variant="secondary"
              label={picking ? 'Preparing screenshot…' : 'Attach screenshot'}
              icon={{ ios: 'photo', android: 'image' }}
              busy={picking}
              onPress={() => void pickScreenshot()}
            />
          )}

          {error ? (
            <Text accessibilityRole="alert" style={[styles.error, { backgroundColor: palette.dangerSoft, color: palette.text }]}>
              {error}
            </Text>
          ) : null}
          <Button label="Send" disabled={!canSendFeedback(message) || picking} busy={busy} onPress={() => void submit()} />
          <Text style={[styles.small, { color: palette.textSecondary }]}>
            {`Sent with your account, the app version${appVersion ? ` (${appVersion})` : ''} and your phone${device ? ` (${device})` : ''}.`}
          </Text>
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.four },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  heading: { ...Type.title3 },
  body: { ...Type.subhead },
  small: { ...Type.footnote },
  shot: { gap: Spacing.two, alignItems: 'flex-start' },
  thumb: { width: 120, maxHeight: 240, borderRadius: Radius.small },
  error: { ...Type.footnote, borderRadius: Radius.small, padding: Spacing.three, overflow: 'hidden' },
});
