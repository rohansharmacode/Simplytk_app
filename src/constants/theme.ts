import { Platform, type TextStyle } from 'react-native';

import { READABLE_WIDTH } from '@/lib/adaptive';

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
    heroWash: 'rgba(43,84,232,0.14)',
    heroWashEnd: 'rgba(43,84,232,0)',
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
    heroWash: 'rgba(116,146,255,0.14)',
    heroWashEnd: 'rgba(116,146,255,0)',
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

/**
 * simplytk.com's corners (its `--radius` is 14 px): 14 for a card, 10 for a button and a filter,
 * 12 for a box inside a card. Pills are only for counts and avatars.
 */
export const Radius = {
  small: 12,
  button: 10,
  card: 14,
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

/** The white tile a firm or university logo sits on, in both schemes: logos are drawn for white. */
export const LogoTileFill = '#FFFFFF';

/**
 * The "Continue with Google" button's colours, from Google's sign-in branding guidelines:
 * the light theme (white fill, grey edge, near black text) and the dark one. The multicolour
 * "G" (assets/images/google-g.png) is the same on both and is never recoloured.
 */
export const GoogleButtonColors = {
  light: { fill: '#FFFFFF', edge: '#747775', text: '#1F1F1F' },
  dark: { fill: '#131314', edge: '#8E918F', text: '#E3E3E3' },
} as const;

/**
 * The colours a profile picture can be, as the website's AVATAR_COLORS
 * (src/components/profile-avatar.tsx): fixed two-stop gradients, the same in both schemes,
 * with the initial or emoji in white on top.
 */
export const AvatarGradients = {
  blue: ['#3b82f6', '#4f46e5'],
  violet: ['#8b5cf6', '#c026d3'],
  rose: ['#f43f5e', '#db2777'],
  amber: ['#fbbf24', '#f97316'],
  emerald: ['#34d399', '#0d9488'],
  sky: ['#38bdf8', '#0891b2'],
  slate: ['#64748b', '#334155'],
  lime: ['#a3e635', '#16a34a'],
} as const;

/** White on an avatar's gradient, as the site draws it. */
export const AvatarInk = '#FFFFFF';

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
 * Rep, the mascot (`src/components/mascot/rep.tsx`): the logo's blue and its shades, the
 * medal gold of the sweatband, ink for the face. The same drawing on both grounds; the dark
 * one drops the soft floor shadow, which would read as a smudge on the dark page.
 */
export const MascotColors = {
  light: {
    body: '#2B54E8',
    shade: '#1C3AB0',
    highlight: '#6F8DF7',
    ink: '#16181D',
    white: '#FFFFFF',
    gold: '#F5B323',
    goldShade: '#D18A0B',
    cheek: '#9DB2FF',
    tear: '#8FD3FF',
    tongue: '#FF8FA0',
    floor: 'rgba(18,32,92,0.16)',
  },
  dark: {
    body: '#2B54E8',
    shade: '#1C3AB0',
    highlight: '#6F8DF7',
    ink: '#16181D',
    white: '#FFFFFF',
    gold: '#F5B323',
    goldShade: '#D18A0B',
    cheek: '#9DB2FF',
    tear: '#8FD3FF',
    tongue: '#FF8FA0',
    floor: 'rgba(0,0,0,0)',
  },
} as const;

export type MascotPalette = (typeof MascotColors)[Scheme];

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

/**
 * The lift under something that floats over the page: a swipe deck card and its round buttons.
 * Cards and lists on the page have none, as on simplytk.com ("no outline, no shadow"); dark mode
 * never has one.
 */
export function cardShadow(color: string) {
  return {
    shadowColor: '#101828',
    shadowOpacity: color === 'rgba(0,0,0,0)' ? 0 : 0.07,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: color === 'rgba(0,0,0,0)' ? 0 : 1,
  };
}

/**
 * A page's content column (a scroll view's `contentContainerStyle`, a sheet's body): the full
 * width on a phone, centred at up to `READABLE_WIDTH` on a wide window, while the page's
 * background, its large title and its bars stay full width. Width-free, so it also fits a sheet.
 */
export const Readable = { width: '100%', maxWidth: READABLE_WIDTH, alignSelf: 'center' } as const;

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

/**
 * The type scale: Apple's text styles, set in Inter with simplytk.com's tight tracking on
 * headings and its semibold (600) for titles and figures, never bold. Every screen picks a
 * style by its role instead of writing its own size, so a hero title or a card number is the
 * same size on every tab. `Text`'s `type` prop applies one; a style sheet can spread one
 * (`...Type.headline`) and add only a colour or a lighter weight (500 for buttons and rows).
 *
 * - `score`: a drill's result number. `display`: the hero's big number (the streak).
 * - `largeTitle`: a title the app draws itself (sheets, screens without a bar).
 * - `title1`: a detail page's headline. `title2`: a section header. `title3`: a card's title.
 * - `headline`: a row's or a card's title, a button. `body`: reading text and fields.
 * - `callout`: a list row's title. `subhead`: secondary lines and facts.
 * - `footnote`: captions under rows, notes. `caption`: labels, pills and chips.
 * - `caption2`: the smallest label (a badge's count).
 */
export const Type = {
  score: { fontSize: 64, lineHeight: 70, fontWeight: '600', letterSpacing: -2 },
  display: { fontSize: 40, lineHeight: 46, fontWeight: '600', letterSpacing: -1.2 },
  largeTitle: { fontSize: 34, lineHeight: 41, fontWeight: '600', letterSpacing: -0.9 },
  title1: { fontSize: 28, lineHeight: 34, fontWeight: '600', letterSpacing: -0.7 },
  title2: { fontSize: 22, lineHeight: 28, fontWeight: '600', letterSpacing: -0.5 },
  title3: { fontSize: 20, lineHeight: 25, fontWeight: '600', letterSpacing: -0.4 },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600', letterSpacing: -0.3 },
  body: { fontSize: 17, lineHeight: 24, fontWeight: '400', letterSpacing: -0.2 },
  callout: { fontSize: 16, lineHeight: 21, fontWeight: '400', letterSpacing: -0.2 },
  subhead: { fontSize: 15, lineHeight: 20, fontWeight: '400', letterSpacing: -0.1 },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400', letterSpacing: 0 },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400', letterSpacing: 0 },
  caption2: { fontSize: 11, lineHeight: 13, fontWeight: '400', letterSpacing: 0.1 },
} as const satisfies Record<string, { fontSize: number; lineHeight: number; fontWeight: TextStyle['fontWeight']; letterSpacing: number }>;

export type TypeStyle = keyof typeof Type;
