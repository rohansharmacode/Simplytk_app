import { Platform } from 'react-native';

/**
 * simplytk.com's own palette in both schemes (its CSS tokens, converted from oklch to sRGB),
 * so the app and the website look like one product. The hero card is the logo's blue.
 *
 * `hair` is the 1px card edge, `raised` the track behind segmented controls and the fill of
 * unselected chips, `tintSoft` a tinted fill, `faint` timestamps and captions only.
 *
 * Every text colour passes WCAG AA (4.5:1) on `background`, `surface` and `raised`, and each
 * of `tint`, `success`, `danger` and `warning` passes on its own `*Soft` fill over the page.
 * Each `*Soft` is its base colour at low alpha. `onTint` is the ink on a solid `tint`,
 * `success`, `warning` or `danger` fill: white in light mode, near black in dark mode.
 */
export const Colors = {
  light: {
    background: '#F6F7FA',
    surface: '#FFFFFF',
    raised: '#ECEEF4',
    text: '#16181D',
    textSecondary: '#545A66',
    faint: '#656C79',
    muted: '#ECEEF4',
    border: '#E2E5EC',
    hair: '#E2E5EC',
    tint: '#2B54E8',
    tintSoft: 'rgba(43,84,232,0.10)',
    onTint: '#FFFFFF',
    success: '#057450',
    successSoft: 'rgba(5,116,80,0.10)',
    danger: '#B42318',
    dangerSoft: 'rgba(180,35,24,0.10)',
    warning: '#A9470A',
    warningSoft: 'rgba(169,71,10,0.12)',
    shadow: 'rgba(16,24,40,0.06)',
    glass: 'rgba(255,255,255,0.72)',
    heroFrom: '#2B54E8',
    heroTo: '#2848D2',
  },
  dark: {
    background: '#12141A',
    surface: '#1B1E26',
    raised: '#242833',
    text: '#F6F7FA',
    textSecondary: '#A2A9B8',
    faint: '#8A91A1',
    muted: '#242833',
    border: '#2C3140',
    hair: '#2C3140',
    tint: '#7492FF',
    tintSoft: 'rgba(116,146,255,0.14)',
    onTint: '#12141A',
    success: '#3DD598',
    successSoft: 'rgba(61,213,152,0.14)',
    danger: '#FF7B6B',
    dangerSoft: 'rgba(255,123,107,0.14)',
    warning: '#F7B05B',
    warningSoft: 'rgba(247,176,91,0.15)',
    shadow: 'rgba(0,0,0,0)',
    glass: 'rgba(36,40,51,0.7)',
    heroFrom: '#2446C9',
    heroTo: '#2B54E8',
  },
} as const;

export type Scheme = keyof typeof Colors;
export type Palette = (typeof Colors)[Scheme];

export const Spacing = {
  one: 4,
  two: 8,
  three: 12,
  four: 16,
  five: 24,
  six: 32,
} as const;

/** iOS-style continuous corners: 20 for cards, 12 inside them. */
export const Radius = {
  small: 12,
  card: 20,
  pill: 999,
} as const;

/** The coloured icon tiles and tinted action pills, as in Apple's own apps. */
export type Tone = 'blue' | 'green' | 'amber' | 'red';

export function toneColors(palette: Palette, tone: Tone): { fg: string; bg: string } {
  switch (tone) {
    case 'green':
      return { fg: palette.success, bg: palette.successSoft };
    case 'amber':
      return { fg: palette.warning, bg: palette.warningSoft };
    case 'red':
      return { fg: palette.danger, bg: palette.dangerSoft };
    default:
      return { fg: palette.tint, bg: palette.tintSoft };
  }
}

/**
 * Gold, silver and bronze, as the website's podium, the same in both schemes. The digit on a
 * medal is dark ink: white on gold is under 2:1.
 */
export const Medals = {
  fills: ['#F5B323', '#A7B0BE', '#CD8A55'],
  ink: '#16181D',
} as const;

/**
 * The weekly league's tier colours, as the website's TierBadge (src/components/league-card.tsx):
 * Tailwind's amber-800, slate-600, the site's gold-deep, sky-700 and violet-700 in light mode,
 * their 300 tints (and the dark gold-deep) in dark mode. For crests and the tier ladder; a
 * crest's label stays in `text`, since light gold is 4.4:1 on white.
 */
export const TierColors = {
  light: { bronze: '#973C00', silver: '#45556C', gold: '#A9692E', platinum: '#0069A8', diamond: '#7008E7' },
  dark: { bronze: '#FFD230', silver: '#CAD5E2', gold: '#CD995C', platinum: '#74D4FF', diamond: '#C4B4FF' },
} as const;

/**
 * Game moments (`src/components/motion.tsx`): a pop on a star or like (to 1.2 and back), a
 * result's count-up, the new-best badge, the Daily Challenge's progress fill. Each is under
 * 300 ms and ease-out; Reduce Motion shows the end state.
 */
export const Moment = {
  popScale: 1.2,
  popUpMs: 110,
  popDownMs: 150,
  badgeDelayMs: 160,
  badgeMs: 220,
  progressMs: 200,
  shake: 6,
} as const;

/** For timers only. */
export const MonoFont = Platform.select({ ios: 'Menlo', default: 'monospace' });

/** The site's soft card shadow; nothing in dark mode, where the edge does the work. */
export function cardShadow(color: string) {
  return {
    shadowColor: '#101828',
    shadowOpacity: color === 'rgba(0,0,0,0)' ? 0 : 0.07,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: color === 'rgba(0,0,0,0)' ? 0 : 1,
  };
}

/** Counters, timers, scores and ranks never jitter as their digits change. */
export const Tabular = { fontVariant: ['tabular-nums' as const] };

/**
 * Press feedback (`PressableScale`): ease-out, 120 ms in and 180 ms out. Buttons, chips and
 * pills shrink to 0.97; a whole card to 0.985, Apple's value for big surfaces, since 0.97 of a
 * full-width card moves its edges too far; text links dim to 0.6.
 */
export const Press = {
  scale: 0.97,
  cardScale: 0.985,
  dim: 0.6,
  inMs: 120,
  outMs: 180,
} as const;
