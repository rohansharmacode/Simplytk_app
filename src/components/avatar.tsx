import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { useInHeader } from '@/components/ui';
import { AvatarGradients, AvatarInk } from '@/constants/theme';
import type { AvatarChoice } from '@/lib/profile';
import { useProfile } from '@/lib/profile-store';

/**
 * A profile picture as the website draws it (AvatarCircle there): the chosen colour's
 * gradient with the initials or an emoji in white, or the uploaded photo over it. A photo that
 * fails to load falls back to the initials. Decorative: whatever it sits in names the person.
 */
export function Avatar({ choice, initials, size }: { choice: AvatarChoice; initials: string; size: number }) {
  // Kept per address, so a new photo is tried afresh.
  const [failed, setFailed] = useState<string | null>(null);
  const photo = choice.image && failed !== choice.image ? choice.image : null;
  const round = { width: size, height: size, borderRadius: size / 2 };
  const letters = choice.glyph ?? initials;

  return (
    <View
      testID={photo ? 'avatar-photo' : 'avatar-initials'}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.circle, round]}>
      <LinearGradient colors={AvatarGradients[choice.color]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      {photo ? (
        <Image
          testID="avatar-image"
          source={{ uri: photo }}
          style={round}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
          onError={() => setFailed(photo)}
        />
      ) : (
        <Text
          style={[
            styles.letters,
            { color: AvatarInk, fontSize: Math.round(size * (choice.glyph ? 0.5 : 0.38)), lineHeight: Math.round(size * 0.6) },
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit>
          {letters}
        </Text>
      )}
    </View>
  );
}

/** The signed-in student's own picture, as saved on their account. */
export function MyAvatar({ size }: { size: number }) {
  const { avatar, initials } = useProfile();
  return <Avatar choice={avatar} initials={initials} size={size} />;
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  letters: {
    fontWeight: '600',
    textAlign: 'center',
  },
  headerButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

/**
 * The account button at the top right of Home: the student's own picture in place of the
 * person glyph, the size of the glass buttons beside it.
 */
export function AccountButton({ onPress }: { onPress: () => void }) {
  const inHeader = useInHeader();
  const size = inHeader ? 30 : 42;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel="Account"
      hitSlop={inHeader ? 8 : 6}
      onPress={onPress}
      style={inHeader ? styles.headerButton : undefined}>
      <MyAvatar size={size} />
    </PressableScale>
  );
}
