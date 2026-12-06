import { SymbolView } from 'expo-symbols';
import { StyleSheet, View } from 'react-native';

import { TierColors } from '@/constants/theme';
import { useScheme } from '@/hooks/use-palette';
import { LEAGUE_TIERS, tierLabel } from '@/lib/leaderboard';
import type { LeagueTier } from '@/lib/site-api';

/** `#RRGGBB` at an alpha, for a crest's soft fill and ring. */
function withAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

/** A tier's colour in the current scheme, as the website's TierBadge colours it. */
export function useTierColor(tier: LeagueTier): string {
  return TierColors[useScheme()][tier];
}

/**
 * The weekly league's tier as a crest: the website's medal in the tier's colour on a soft
 * disc of it, ringed at 44 pt and up. Read out as "Gold league, tier 3 of 5".
 */
export function TierCrest({ tier, size = 36 }: { tier: LeagueTier; size?: number }) {
  const color = useTierColor(tier);
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={tierLabel(tier)}
      style={[
        styles.crest,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: withAlpha(color, 0.14),
          borderColor: withAlpha(color, 0.4),
          borderWidth: size >= 44 ? 1.5 : 0,
        },
      ]}>
      <SymbolView
        name={{ ios: 'medal.fill', android: 'military_tech', web: 'military_tech' }}
        tintColor={color}
        size={size * 0.54}
      />
    </View>
  );
}

/**
 * The five tiers as a short ladder, Bronze to Diamond: each step reached is filled in its own
 * tier's colour, the rest are the track's grey. Decoration; the crest says the tier aloud.
 */
export function TierLadder({ tier, track }: { tier: LeagueTier; track: string }) {
  const scheme = useScheme();
  const reached = LEAGUE_TIERS.indexOf(tier);
  return (
    <View style={styles.ladder} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {LEAGUE_TIERS.map((step, i) => (
        <View key={step} style={[styles.step, { backgroundColor: i <= reached ? TierColors[scheme][step] : track }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  crest: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ladder: {
    flexDirection: 'row',
    gap: 4,
  },
  step: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
});
