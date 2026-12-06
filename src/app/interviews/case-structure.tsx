import * as Clipboard from 'expo-clipboard';
import { useFocusEffect } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Bullets, SiteLink, WebNote } from '@/components/interviews';
import { Text, TextInput } from '@/components/text';
import { Button, Card, Chip, Kicker, Screen, Title } from '@/components/ui';
import { MonoFont, Radius, Spacing, Tabular } from '@/constants/theme';
import { useCountdown } from '@/hooks/use-countdown';
import { usePalette } from '@/hooks/use-palette';
import { hapticCorrect } from '@/lib/haptics';
import {
  CASE_REGION_LABELS,
  CASE_TYPE_LABELS,
  CASE_TYPES,
  drawStructurePrompt,
  filterStructurePrompts,
  selfCheckBand,
  STRUCTURE_CHECK_KEYS,
  STRUCTURE_CHECKS,
  STRUCTURE_MIN_CHARS,
  STRUCTURE_SCORE_LABELS,
  STRUCTURE_SECONDS,
  type CaseRegion,
  type CaseType,
  type StructurePrompt,
  type StructureScores,
} from '@/lib/interviews/case-structure';
import { hideSplash } from '@/lib/splash';

type Phase = 'pick' | 'writing' | 'checking';

const PLACEHOLDER =
  '1. Bucket one: what it covers\n   - sub-point\n2. Bucket two: ...\n3. Bucket three: ...\nI would start with bucket two because ... My hypothesis is ...';

const REGIONS = Object.keys(CASE_REGION_LABELS) as CaseRegion[];

/**
 * simplytk.com/case-structure: a case prompt, two minutes, your framework. The website's
 * AI marker has no app route yet, so the app checks the structure against the same four
 * marks with the student, and the AI marking stays on the website.
 */
export default function CaseStructureScreen() {
  const palette = usePalette();
  useFocusEffect(hideSplash);

  const [type, setType] = useState<CaseType | 'any'>('any');
  const [region, setRegion] = useState<CaseRegion | 'any'>('any');
  const [prompt, setPrompt] = useState<StructurePrompt | null>(null);
  const [phase, setPhase] = useState<Phase>('pick');
  const [structure, setStructure] = useState('');
  const [showClarifications, setShowClarifications] = useState(false);
  const [done, setDone] = useState<Set<string>>(() => new Set());
  const [checks, setChecks] = useState<Set<keyof StructureScores>>(() => new Set());
  const [copied, setCopied] = useState(false);
  const clock = useCountdown();

  const pool = useMemo(() => filterStructurePrompts(type, region), [type, region]);

  const draw = () => {
    const next = drawStructurePrompt(pool, done);
    if (!next) return;
    setPrompt(next);
    setStructure('');
    setShowClarifications(false);
    setChecks(new Set());
    setCopied(false);
    setPhase('writing');
    clock.start(STRUCTURE_SECONDS);
  };

  const finish = () => {
    if (!prompt) return;
    clock.stop();
    setDone((prev) => new Set(prev).add(prompt.id));
    setPhase('checking');
  };

  const toggle = (key: keyof StructureScores) => {
    hapticCorrect();
    setChecks((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const copy = async () => {
    if (!prompt) return;
    await Clipboard.setStringAsync(`${prompt.prompt}\n\n${structure}`);
    setCopied(true);
  };

  const band = selfCheckBand(checks.size);

  return (
    <Screen>
      <Title eyebrow="Case prep" title="Case Structure" />

      {phase === 'pick' ? (
        <>
          <Bullets mark="number" items={['Draw a case prompt', 'Structure it in 2 minutes', 'Check it the way an MBB interviewer marks it']} />
          <Card style={styles.card}>
            <Kicker>Case type</Kicker>
            <View style={styles.chips}>
              <Chip label="Any type" selected={type === 'any'} onPress={() => setType('any')} />
              {CASE_TYPES.map((option) => (
                <Chip key={option} label={CASE_TYPE_LABELS[option]} selected={type === option} onPress={() => setType(option)} />
              ))}
            </View>
            <Kicker>Market</Kicker>
            <View style={styles.chips}>
              <Chip label="Any market" selected={region === 'any'} onPress={() => setRegion('any')} />
              {REGIONS.map((option) => (
                <Chip key={option} label={CASE_REGION_LABELS[option]} selected={region === option} onPress={() => setRegion(option)} />
              ))}
            </View>
            <Button label={`Draw a prompt · ${pool.length} available`} disabled={pool.length === 0} onPress={draw} />
          </Card>
          <SiteLink label="Learn the method in the consulting course" to="/interview-course?track=consulting" />
        </>
      ) : null}

      {prompt && phase !== 'pick' ? (
        <Card style={styles.card}>
          <View style={styles.status}>
            <Kicker>{`${CASE_TYPE_LABELS[prompt.type]} · ${CASE_REGION_LABELS[prompt.region]}`}</Kicker>
            {phase === 'writing' ? (
              <Text
                accessibilityLabel="Time left"
                style={[styles.small, Tabular, { color: clock.left === 0 ? palette.danger : palette.textSecondary }]}>
                {clock.left === 0 ? 'Over time: finish the thought' : `${clock.left}s`}
              </Text>
            ) : null}
          </View>
          <Text style={[styles.prompt, { color: palette.text }]}>{prompt.prompt}</Text>

          {phase === 'writing' ? (
            <>
              {showClarifications ? (
                <View style={[styles.inset, { backgroundColor: palette.raised }]}>
                  <Bullets items={prompt.clarifications} />
                </View>
              ) : (
                <SiteLinkButton label="Ask the usual clarifying questions" onPress={() => setShowClarifications(true)} />
              )}
              <TextInput
                value={structure}
                onChangeText={setStructure}
                multiline
                autoFocus
                textAlignVertical="top"
                accessibilityLabel="Your structure"
                placeholder={PLACEHOLDER}
                placeholderTextColor={palette.faint}
                selectionColor={palette.tint}
                style={[styles.editor, { color: palette.text, backgroundColor: palette.raised, fontFamily: MonoFont }]}
              />
              <Button label="Check my structure" disabled={structure.trim().length < STRUCTURE_MIN_CHARS} onPress={finish} />
              <Button variant="secondary" label="Different prompt" onPress={() => { clock.stop(); setPhase('pick'); }} />
            </>
          ) : null}

          {phase === 'checking' ? (
            <>
              <Kicker>Your structure</Kicker>
              <Text style={[styles.mono, { color: palette.textSecondary, fontFamily: MonoFont }]}>{structure}</Text>
              <Kicker>Check it as the interviewer would</Kicker>
              {STRUCTURE_CHECK_KEYS.map((key) => {
                const on = checks.has(key);
                return (
                  <Pressable
                    key={key}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                    accessibilityLabel={`${STRUCTURE_SCORE_LABELS[key]}. ${STRUCTURE_CHECKS[key]}`}
                    onPress={() => toggle(key)}
                    style={({ pressed }) => [
                      styles.check,
                      { backgroundColor: on ? palette.successSoft : palette.raised },
                      pressed && { transform: [{ scale: 0.97 }] },
                    ]}>
                    <Text style={[styles.tick, { color: on ? palette.success : palette.faint }]}>{on ? '✓' : '○'}</Text>
                    <View style={styles.flex}>
                      <Text style={[styles.checkTitle, { color: palette.text }]}>{STRUCTURE_SCORE_LABELS[key]}</Text>
                      <Text style={[styles.small, { color: palette.textSecondary }]}>{STRUCTURE_CHECKS[key]}</Text>
                    </View>
                  </Pressable>
                );
              })}
              <Text accessibilityLabel={`Self-check ${band} out of 5`} style={[styles.band, Tabular, { color: palette.text }]}>
                {band}
                <Text style={[styles.small, { color: palette.textSecondary }]}> /5 on your own check</Text>
              </Text>
              <WebNote
                text="The website's AI marks the same four things, quotes your own branches back and shows two valid ways in. Copy your structure, then paste it there."
                path="/case-structure"
                label="Get it marked on simplytk.com"
              />
              <Button variant="secondary" label={copied ? 'Copied' : 'Copy my structure'} onPress={() => void copy()} />
              <Button label="Next prompt" onPress={draw} />
              <SiteLink label="Run a full case" to="/case-interview" />
            </>
          ) : null}
        </Card>
      ) : null}
    </Screen>
  );
}

function SiteLinkButton({ label, onPress }: { label: string; onPress: () => void }) {
  const palette = usePalette();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={8} style={({ pressed }) => [styles.linkButton, pressed && { opacity: 0.6 }]}>
      <Text style={[styles.linkText, { color: palette.tint }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { gap: Spacing.three },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  status: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two },
  small: { fontSize: 13, lineHeight: 18 },
  prompt: { fontSize: 16, lineHeight: 23, fontWeight: '500' },
  inset: { borderRadius: Radius.small, padding: Spacing.three },
  editor: { minHeight: 220, borderRadius: Radius.small, padding: Spacing.three, fontSize: 14, lineHeight: 20 },
  mono: { fontSize: 13, lineHeight: 19 },
  check: { flexDirection: 'row', gap: Spacing.three, borderRadius: Radius.small, padding: Spacing.three, minHeight: 44 },
  tick: { fontSize: 18, fontWeight: '700', width: 20, textAlign: 'center' },
  checkTitle: { fontSize: 15, fontWeight: '700' },
  band: { fontSize: 40, fontWeight: '700' },
  linkButton: { minHeight: 32, justifyContent: 'center', alignSelf: 'flex-start' },
  linkText: { fontSize: 15, fontWeight: '600' },
});
