import { Link } from 'expo-router';
import { useState } from 'react';
import { SymbolView } from 'expo-symbols';
import { Alert, Image, Platform, StyleSheet, View } from 'react-native';
import { GestureDetector, useLongPressGesture } from 'react-native-gesture-handler';

import { Pop } from '@/components/motion';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { Card } from '@/components/ui';
import { Press, Spacing, Tabular, Type } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { hapticLongPress } from '@/lib/haptics';
import { openOutside, shareLink } from '@/lib/open';
import { toggleStar, useIsStarred } from '@/lib/stars';
import { deadlineLabel, officesLine, openingUrl, typeLabel } from '@/lib/tracker/openings';
import type { Opening } from '@/lib/tracker/queries';

export function StarButton({ opening, size = 22 }: { opening: Opening; size?: number }) {
  const palette = usePalette();
  const starred = useIsStarred(opening.id);
  const [pulse, setPulse] = useState(0);
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={starred ? 'Remove star' : 'Star for alerts'}
      accessibilityState={{ selected: starred }}
      hitSlop={12}
      onPress={() => {
        if (!starred) setPulse((n) => n + 1);
        void toggleStar(opening);
      }}
      haptic
      style={styles.star}>
      {/* Starring pops the star (to 1.2 and back, 260 ms); unstarring is quiet. */}
      <Pop pulse={pulse}>
        <SymbolView
          name={{ ios: starred ? 'star.fill' : 'star', android: 'star', web: 'star' }}
          tintColor={starred ? palette.tint : palette.faint}
          size={size}
          type={starred ? 'monochrome' : undefined}
        />
      </Pop>
    </PressableScale>
  );
}

/**
 * The deadline as the site's closing badge: plain text, red and semibold when it's days away,
 * amber when it's close, grey otherwise. The words say it too, for anyone who can't see colour.
 */
export function DeadlinePill({ deadline, now }: { deadline: string | null; now: Date }) {
  const palette = usePalette();
  const label = deadlineLabel(deadline, now);
  const ink = label.tone === 'urgent' ? palette.danger : label.tone === 'soon' ? palette.warning : palette.textSecondary;
  return (
    <Text
      numberOfLines={1}
      style={[styles.pillLabel, styles.keep, Tabular, label.tone !== 'urgent' && label.tone !== 'soon' && styles.pillQuiet, { color: ink }]}>
      {label.text}
    </Text>
  );
}

/** The firm's logo, or its initial on a tinted tile while there isn't one. */
export function FirmLogo({
  opening,
  size = 44,
}: {
  opening: { companies: { name: string; logo_url: string | null } | null };
  size?: number;
}) {
  const palette = usePalette();
  const firm = opening.companies?.name ?? '';
  const logo = opening.companies?.logo_url;
  const box = { width: size, height: size, borderRadius: size * 0.27 };
  if (logo) {
    return (
      <View style={[box, styles.logoBox, { backgroundColor: '#FFFFFF', borderColor: palette.hair }]}>
        <Image source={{ uri: logo }} style={{ width: size * 0.7, height: size * 0.7 }} resizeMode="contain" />
      </View>
    );
  }
  return (
    <View style={[box, styles.logoBox, { backgroundColor: palette.tintSoft, borderColor: palette.hair }]}>
      <Text style={[styles.initial, { color: palette.tint, fontSize: size * 0.42 }]}>{firm.slice(0, 1).toUpperCase()}</Text>
    </View>
  );
}

/**
 * One opening, laid out like a card in Orbit's Discover feed. Holding it opens a menu with
 * Star, Open apply link and Share: the system context menu on iOS (`Link.Menu`), an alert on
 * Android, where Expo Router draws no menu. A screen reader gets the same three as actions.
 */
export function OpeningCard({
  opening,
  now,
  note,
}: {
  opening: Opening;
  now: Date;
  /** A line over the card, e.g. when the live feed detected it; `fresh` adds a green dot. */
  note?: { text: string; fresh?: boolean };
}) {
  const palette = usePalette();
  const firm = opening.companies?.name ?? '';
  const type = typeLabel(opening.programme_type);
  const starred = useIsStarred(opening.id);
  const star = () => void toggleStar(opening);
  const apply = () => void openOutside(opening.apply_url, 'browser');
  const share = () => void shareLink({ title: `${firm} ${opening.title}`.trim(), url: openingUrl(opening) });
  const showAndroidMenu = () => {
    hapticLongPress();
    // Android alerts hold three buttons; tapping outside closes it.
    Alert.alert(
      opening.title,
      firm || undefined,
      [
        { text: starred ? 'Unstar' : 'Star', onPress: star },
        { text: 'Share', onPress: share },
        { text: 'Open apply link', onPress: apply },
      ],
      { cancelable: true },
    );
  };
  const longPress = useLongPressGesture({
    enabled: Platform.OS === 'android',
    runOnJS: true,
    onActivate: showAndroidMenu,
  });
  const card = (
    <Card
      // The card's label replaces what it shows, so it carries the deadline too.
      accessibilityLabel={`${firm} ${opening.title}, ${deadlineLabel(opening.deadline, now).text}${type ? `, ${type}` : ''}`}
      actions={[
        { name: 'star', label: starred ? 'Remove star' : 'Star for alerts', onPress: star },
        { name: 'apply', label: `Apply to ${firm}`, onPress: apply },
        { name: 'share', label: 'Share', onPress: share },
      ]}
      style={styles.card}>
      {note ? (
        <View style={styles.note}>
          {note.fresh ? <View style={[styles.dot, { backgroundColor: palette.success }]} /> : null}
          <Text style={[styles.noteText, { color: note.fresh ? palette.success : palette.textSecondary }]}>{note.text}</Text>
        </View>
      ) : null}
      <View style={styles.row}>
        <FirmLogo opening={opening} />
        <View style={styles.text}>
          <Text style={[styles.firm, { color: palette.textSecondary }]} numberOfLines={1}>
            {firm}
          </Text>
          <Text style={[styles.title, { color: palette.text }]} numberOfLines={2}>
            {opening.title}
          </Text>
          {officesLine(opening) ? (
            <View style={styles.meta}>
              <SymbolView
                name={{ ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' }}
                tintColor={palette.faint}
                size={12}
              />
              <Text style={[styles.metaText, { color: palette.textSecondary }]} numberOfLines={1}>
                {officesLine(opening)}
              </Text>
            </View>
          ) : null}
        </View>
        <StarButton opening={opening} />
      </View>
      <View style={styles.footer}>
        {/* One line: the deadline keeps its words, the programme type gives way. */}
        <View style={styles.labels}>
          <DeadlinePill deadline={opening.deadline} now={now} />
          {type ? (
            <>
              {/* The dot only separates; a screen reader skips it. */}
              <Text
                accessibilityElementsHidden
                importantForAccessibility="no"
                style={[styles.pillLabel, styles.pillQuiet, styles.keep, { color: palette.textSecondary }]}>
                ·
              </Text>
              <Text style={[styles.pillLabel, styles.pillQuiet, styles.shrink, { color: palette.textSecondary }]} numberOfLines={1}>
                {type}
              </Text>
            </>
          ) : null}
        </View>
        <PressableScale
          accessibilityRole="link"
          accessibilityLabel={`Apply to ${firm}`}
          hitSlop={8}
          onPress={apply}
          scaleTo={1}
          opacityTo={Press.dim}
          style={styles.apply}>
          <Text style={[styles.applyLabel, { color: palette.tint }]}>Apply</Text>
          <SymbolView
            name={{ ios: 'arrow.up.right', android: 'arrow_outward', web: 'arrow_outward' }}
            tintColor={palette.tint}
            size={11}
          />
        </PressableScale>
      </View>
    </Card>
  );
  // Link passes the card its onPress (a push to the opening) through Link.Trigger.
  const link = (
    <Link push href={{ pathname: '/opening/[id]', params: { id: opening.id } }} asChild>
      <Link.Trigger>{card}</Link.Trigger>
      <Link.Menu>
        <Link.MenuAction icon={starred ? 'star.slash' : 'star'} onPress={star}>
          {starred ? 'Unstar' : 'Star'}
        </Link.MenuAction>
        <Link.MenuAction icon="arrow.up.right.square" onPress={apply}>
          Open apply link
        </Link.MenuAction>
        <Link.MenuAction icon="square.and.arrow.up" onPress={share}>
          Share
        </Link.MenuAction>
      </Link.Menu>
    </Link>
  );
  return Platform.OS === 'android' ? <GestureDetector gesture={longPress}>{link}</GestureDetector> : link;
}

const styles = StyleSheet.create({
  shrink: {
    flexShrink: 1,
    minWidth: 0,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: -4,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  noteText: {
    ...Type.caption,
    fontWeight: '600',
  },
  card: {
    gap: 14,
    paddingVertical: 14,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.three,
    alignItems: 'flex-start',
  },
  logoBox: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    overflow: 'hidden',
  },
  initial: {
    fontWeight: '700',
  },
  text: {
    flex: 1,
    gap: 2,
  },
  firm: {
    ...Type.footnote,
    fontWeight: '500',
  },
  title: {
    ...Type.callout,
    fontWeight: '600',
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  metaText: {
    ...Type.footnote,
    flexShrink: 1,
  },
  star: {
    padding: 2,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  pillLabel: {
    ...Type.footnote,
    fontWeight: '600',
  },
  pillQuiet: {
    fontWeight: '500',
  },
  keep: {
    flexShrink: 0,
  },
  labels: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minWidth: 0,
  },
  apply: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingLeft: Spacing.two,
    paddingVertical: 7,
  },
  applyLabel: {
    ...Type.subhead,
    fontWeight: '600',
  },
});
