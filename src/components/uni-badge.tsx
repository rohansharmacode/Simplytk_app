import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { LogoTileFill, Type } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { universityLogoUrl, universityMonogram } from '@/lib/universities/logos';

/**
 * A university's mark beside its name on a board, as the website's UniBadge: its own site
 * icon from simplytk.com/uni-logos/ on a small white tile, or its monogram on the blue tint
 * where there is no icon or it fails to load. The name is always written beside it, so the
 * badge is hidden from screen readers.
 */
export function UniBadge({ university, size = 24 }: { university: string; size?: number }) {
  const palette = usePalette();
  const url = universityLogoUrl(university);
  // Kept per address, so a row that is reused for another university tries its logo afresh.
  const [failed, setFailed] = useState<string | null>(null);
  const showLogo = url !== null && failed !== url;
  const box = { width: size, height: size, borderRadius: Math.round(size * 0.22) };

  return (
    <View
      testID={showLogo ? `uni-logo:${university}` : `uni-monogram:${university}`}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.badge,
        box,
        showLogo
          ? { backgroundColor: LogoTileFill, borderColor: palette.hair, borderWidth: StyleSheet.hairlineWidth }
          : { backgroundColor: palette.tintSoft },
      ]}>
      {showLogo ? (
        <Image
          testID={`uni-logo-image:${university}`}
          source={{ uri: url }}
          style={{ width: size - 4, height: size - 4 }}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
          onError={() => setFailed(url)}
        />
      ) : (
        <Text style={[styles.monogram, { color: palette.tint }]} numberOfLines={1} adjustsFontSizeToFit>
          {universityMonogram(university)}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  monogram: {
    ...Type.caption2,
    fontWeight: '600',
    paddingHorizontal: 1,
  },
});
