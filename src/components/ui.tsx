import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { useNavigation } from 'expo-router';
import { HeaderHeightContext, HeaderShownContext } from 'expo-router/react-navigation';
import { LinearGradient } from 'expo-linear-gradient';
import { SymbolView, type AndroidSymbol, type SFSymbol } from 'expo-symbols';
import { Children, createContext, type ComponentProps, type ComponentType, Fragment, useContext, useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Animated,
  ScrollView,
  Platform,
  RefreshControl,
  StyleSheet,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Reanimated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { KeyboardRoom } from '@/components/keyboard-room';
import { Rep } from '@/components/mascot/rep';
import { PressableScale } from '@/components/pressable-scale';
import { CenteredText, Text } from '@/components/text';
import { cardShadow, Press, Radius, Readable, Spacing, Tabular, type Tone, toneColors, Type } from '@/constants/theme';
import { usePalette, useScheme } from '@/hooks/use-palette';
import { isWide } from '@/lib/adaptive';
import { hapticSelect } from '@/lib/haptics';
import { emptyCue, emptyKindFor, RepSize, type EmptyKind } from '@/lib/mascot';

/**
 * The pieces every native screen is built from: Apple's navigation (native tabs, large titles,
 * round Liquid Glass buttons) around simplytk.com's own look, so the app and the site read as
 * one product. Flat white cards with the site's 14 pt corner and no outline or shadow, buttons
 * with its 10 pt corner, text tabs with a blue line, labels as plain coloured text, and one
 * blue (the logo's) that means "act here". Numbers are tabular so counters don't jitter.
 */

export type Icon = { ios: SFSymbol; android: AndroidSymbol };

/**
 * The text size from which numbers that sit side by side stack instead. React Native reports
 * iOS's largest standard Dynamic Type size (xxxLarge) as 1.35 and Android's "Largest" as 1.3;
 * every accessibility size is above both. Below it, iOS's xxLarge (1.24) still fits "Freezes
 * left" in a third of the hero and "Interviews" in a quarter of a card on a 375 pt phone; at
 * 1.3 they no longer do.
 */
export const LARGE_TEXT_SCALE = 1.3;

/** True when the reader's text size is large enough that stat columns stack. */
export function useLargeText() {
  return useWindowDimensions().fontScale >= LARGE_TEXT_SCALE;
}

/** True on a wide window (an iPad in full screen); follows Split View and rotation as they happen. */
export function useWideWindow() {
  return isWide(useWindowDimensions().width);
}

/** Room under the content for the floating tab bar. */
const BOTTOM_ROOM = Platform.OS === 'web' ? 112 : Spacing.six;

/** Lets a screen's large `Title` tell its `Screen` what to show in the small bar on scroll. */
const ScreenTitleContext = createContext<(title: string) => void>(() => {});

/** How far the large title scrolls before the small one takes over, as in Mail and Music. */
const TITLE_SWAP = 44;

export function Screen({
  children,
  refreshing,
  onRefresh,
  footer,
  scrollEnabled = true,
  scrollView: ScrollComponent = Animated.ScrollView,
}: {
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Off while something on the page is being dragged (Home's cards in edit mode). */
  scrollEnabled?: boolean;
  /** Stands in for the plain scroll view, e.g. `GestureScrollView` when drags on the page hold the scroll back. */
  scrollView?: ComponentType<ComponentProps<typeof Animated.ScrollView>>;
  /** Pinned under the scrolling content, e.g. your own leaderboard row. */
  footer?: ReactNode;
}) {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const headerShown = useContext(HeaderShownContext);
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  // Under a navigation bar the system does the large title and the frosting (header-options.ts);
  // a screen without one (a full-screen modal) gets the same look from TopBar.
  const underHeader = headerShown && headerHeight > 0;
  const [title, setTitle] = useState('');
  const [scrollY] = useState(() => new Animated.Value(0));

  // iOS starts the scroll view pulled down by the top inset it adds, so 0 is not the top.
  const top = Platform.OS === 'ios' ? -insets.top : 0;
  // Android doesn't inset content under the status bar itself.
  const topPad = Platform.OS === 'android' && !underHeader ? insets.top : 0;

  const onScroll = Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true });

  const scroll = (
    <KeyboardRoom>
      <ScrollComponent
        style={{ flex: 1, backgroundColor: palette.background }}
        contentContainerStyle={[styles.content, Readable, { paddingTop: topPad + Spacing.three, paddingBottom: BOTTOM_ROOM }]}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        scrollEnabled={scrollEnabled}
        // The AI tools' answer boxes stay above the keyboard on iOS (KeyboardRoom does Android).
        automaticallyAdjustKeyboardInsets
        onScroll={underHeader ? undefined : onScroll}
        scrollEventThrottle={16}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={!!refreshing}
              onRefresh={onRefresh}
              tintColor={palette.textSecondary}
              progressViewOffset={topPad}
            />
          ) : undefined
        }>
        {children}
      </ScrollComponent>
    </KeyboardRoom>
  );

  // The navigation bar only follows a scroll view that is the screen's own root view: wrapped
  // in another view, the large title stays put and the bar never frosts.
  if (underHeader && !footer) {
    return <ScreenTitleContext.Provider value={setTitle}>{scroll}</ScreenTitleContext.Provider>;
  }

  return (
    <ScreenTitleContext.Provider value={setTitle}>
      <View style={{ flex: 1, backgroundColor: palette.background }}>
        {scroll}
        {underHeader ? null : <TopBar title={title} scrollY={scrollY} top={top} height={insets.top} />}
        {footer ? (
          // A pushed screen has no tab bar under the footer, so it keeps clear of the home indicator.
          <View style={{ paddingBottom: Platform.OS === 'web' ? 96 : insets.bottom, backgroundColor: palette.surface }}>
            <View style={Readable}>{footer}</View>
          </View>
        ) : null}
      </View>
    </ScreenTitleContext.Provider>
  );
}

/**
 * The frosted bar over a tab's status bar area. It is clear at the top of the page, frosts
 * as content slides under it, and shows the page's title small once the large one is gone,
 * so nothing scrolls hard into the notch.
 */
function TopBar({
  title,
  scrollY,
  top,
  height,
}: {
  title: string;
  scrollY: Animated.Value;
  top: number;
  height: number;
}) {
  const palette = usePalette();
  const scheme = useScheme();
  const frost = scrollY.interpolate({
    inputRange: [top, top + 16],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  const label = scrollY.interpolate({
    inputRange: [top + TITLE_SWAP - 8, top + TITLE_SWAP + 12],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  return (
    <View pointerEvents="none" style={[styles.topBar, { height: height + 44 }]}>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: frost }]}>
        {Platform.OS === 'ios' ? (
          <BlurView
            tint={scheme === 'dark' ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight'}
            intensity={100}
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: palette.surface }]} />
        )}
        <View style={[styles.topBarEdge, { backgroundColor: palette.hair }]} />
      </Animated.View>
      <Animated.View style={[styles.topBarTitle, { top: height, opacity: label }]}>
        <Text numberOfLines={1} style={[styles.topBarText, { color: palette.text }]}>
          {title}
        </Text>
      </Animated.View>
    </View>
  );
}

/**
 * A short label over a figure or a group of things, as the site's `type-label` and
 * `type-eyebrow`: sentence case, medium weight, secondary grey by default or blue for an
 * eyebrow. The site dropped small caps, so this did too.
 */
export function Kicker({ children, color }: { children: ReactNode; color?: string }) {
  const palette = usePalette();
  return <Text style={[styles.kicker, { color: color ?? palette.textSecondary }]}>{children}</Text>;
}

/**
 * An iOS large title. `eyebrow` is the small line above it (Orbit puts the date there),
 * `actions` the round glass buttons on its right. Under a navigation bar the system draws the
 * large title and nothing can sit above it, so there the eyebrow leads the subtitle as a
 * plain secondary line under the title (as the App Store puts an app's category), keeping
 * what it says (the date, a firm's sector) without a stray label.
 */
export function Title({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  const palette = usePalette();
  const navigation = useNavigation();
  const headerShown = useContext(HeaderShownContext);
  const setScreenTitle = useContext(ScreenTitleContext);
  useEffect(() => setScreenTitle(title), [setScreenTitle, title]);

  // Under a navigation bar the title is the system's large title and the buttons sit in the
  // bar, as in Music and Mail; only the small lines stay in the page.
  useLayoutEffect(() => {
    if (!headerShown) return;
    navigation.setOptions({
      title,
      headerLargeTitleEnabled: true,
      headerRight: actions
        ? () => (
            <InHeaderContext.Provider value>
              <View style={styles.headerActions}>{actions}</View>
            </InHeaderContext.Provider>
          )
        : undefined,
    });
  }, [navigation, headerShown, title, actions]);

  if (headerShown) {
    if (!eyebrow && !subtitle) return null;
    return (
      <View style={styles.titleBlock}>
        {eyebrow ? <Text style={[styles.subtitle, styles.eyebrowLine, { color: palette.textSecondary }]}>{eyebrow}</Text> : null}
        {subtitle ? <Text style={[styles.subtitle, { color: palette.textSecondary }]}>{subtitle}</Text> : null}
      </View>
    );
  }

  return (
    <View style={styles.titleRow}>
      <View style={styles.titleBlock}>
        {eyebrow ? <Kicker>{eyebrow}</Kicker> : null}
        <Text accessibilityRole="header" style={[styles.title, { color: palette.text }]}>
          {title}
        </Text>
        {subtitle ? <Text style={[styles.subtitle, { color: palette.textSecondary }]}>{subtitle}</Text> : null}
      </View>
      {actions ? <View style={styles.titleActions}>{actions}</View> : null}
    </View>
  );
}

/** Tells a GlassButton it sits in the navigation bar, which draws its own glass on iOS 26. */
const InHeaderContext = createContext(false);

/** True inside a `Title`'s actions when they sit in the navigation bar. */
export function useInHeader(): boolean {
  return useContext(InHeaderContext);
}

/**
 * A round toolbar button. On iOS 26 it is real Liquid Glass; elsewhere a frosted circle
 * with a soft shadow.
 */
export function GlassButton({ icon, label, onPress }: { icon: Icon; label: string; onPress: () => void }) {
  const palette = usePalette();
  const inHeader = useContext(InHeaderContext);
  const glyph = <SymbolView name={{ ...icon, web: icon.android }} tintColor={palette.tint} size={inHeader ? 22 : 19} />;
  if (inHeader) {
    return (
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={label}
        hitSlop={8}
        onPress={onPress}
        style={styles.headerButton}>
        {glyph}
      </PressableScale>
    );
  }
  return (
    <PressableScale accessibilityRole="button" accessibilityLabel={label} hitSlop={6} onPress={onPress}>
      {isLiquidGlassAvailable() ? (
        <GlassView glassEffectStyle="regular" isInteractive style={styles.glassButton}>
          {glyph}
        </GlassView>
      ) : (
        <View
          style={[
            styles.glassButton,
            {
              backgroundColor: palette.glass,
              borderColor: palette.hair,
              borderWidth: 1,
            },
            cardShadow(palette.shadow),
          ]}>
          {glyph}
        </View>
      )}
    </PressableScale>
  );
}

/**
 * Colours for text on the blue hero card (`<Hero blue>`). `secondary` is 92% white, which keeps
 * 4.5:1 across the gradient and its glow. A plain hero is a card: use the palette there.
 */
export const onHero = {
  text: '#FFFFFF',
  secondary: 'rgba(255,255,255,0.92)',
  line: 'rgba(255,255,255,0.12)',
  fill: 'rgba(255,255,255,0.12)',
};

/** Whether the pieces inside a Hero sit on the blue card or on the plain one. */
const HeroBlueContext = createContext(false);

/**
 * The card at the top of a screen. By default it is simplytk.com's "next step" card: a plain
 * card with a wash of blue in its top corner that fades out by the middle, the page's own text
 * colours on it. `blue` is the solid card in the logo's colour, kept for one place in the app
 * (Home's daily challenge) so it still means something; every other screen uses the plain one.
 */
export function Hero({ children, style, blue }: { children: ReactNode; style?: StyleProp<ViewStyle>; blue?: boolean }) {
  const palette = usePalette();
  if (blue) {
    return (
      <HeroBlueContext.Provider value>
        <LinearGradient
          colors={[palette.heroFrom, palette.heroTo]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.hero, style]}>
          <View pointerEvents="none" style={styles.heroGlow} />
          <CenteredText.Provider value>{children}</CenteredText.Provider>
        </LinearGradient>
      </HeroBlueContext.Provider>
    );
  }
  return (
    <View style={[styles.hero, { backgroundColor: palette.surface }, style]}>
      <LinearGradient
        pointerEvents="none"
        colors={[palette.heroWash, palette.heroWashEnd]}
        locations={[0, 0.55]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <CenteredText.Provider value>{children}</CenteredText.Provider>
    </View>
  );
}

/** A row of numbers along the bottom of the hero card. */
export function HeroStats({
  stats,
  divider = true,
}: {
  stats: { value: string; label: string; color?: string }[];
  /** The faint line above the numbers on the blue card; off when they are all the card holds. */
  divider?: boolean;
}) {
  const palette = usePalette();
  const blue = useContext(HeroBlueContext);
  // At a large text size the columns can't hold their labels, so each number takes a line of
  // its own with its label beside it, wrapping if it must.
  const large = useLargeText();
  const ink = blue ? onHero.text : palette.text;
  const label = blue ? onHero.secondary : palette.textSecondary;
  return (
    // The site separates by space, not rules: only the blue card keeps its faint line.
    <View
      style={[
        styles.heroStats,
        blue && divider && [styles.heroStatsRule, { borderTopColor: onHero.line }],
        !divider && { paddingTop: 0 },
        large && styles.heroStatsStacked,
      ]}>
      {stats.map((stat) => (
        <View key={stat.label} style={large ? styles.heroStatStacked : styles.heroStat}>
          <Text style={[styles.heroStatValue, Tabular, { color: stat.color ?? ink }]}>{stat.value}</Text>
          <Text style={[styles.heroStatLabel, large && styles.stackedLabel, { color: label }]} numberOfLines={large ? undefined : 1}>
            {stat.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** A section title with a small coloured tile, a count and a "See all" link, as in Orbit. */
export function SectionHeader({
  title,
  icon,
  tone = 'blue',
  count,
  action,
}: {
  title: string;
  icon?: Icon;
  tone?: Tone;
  count?: number;
  action?: { label: string; onPress: () => void };
}) {
  const palette = usePalette();
  // Music and the App Store: a bold title, and when there's more to see, a chevron after it
  // and the whole header tappable. The icon and tone are kept for callers but not drawn.
  void icon;
  void tone;
  const head = (
    <View style={styles.sectionHeader}>
      <Text accessibilityRole="header" style={[styles.sectionTitle, { color: palette.text }]} numberOfLines={1}>
        {title}
      </Text>
      {count != null && count > 0 ? (
        <Text style={[styles.sectionCount, Tabular, { color: palette.textSecondary }]}>{count}</Text>
      ) : null}
      {action ? <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} tintColor={palette.textSecondary} size={15} weight="bold" /> : null}
    </View>
  );
  if (!action) return head;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${action.label}`}
      onPress={action.onPress}
      scaleTo={1}
      opacityTo={Press.dim}>
      {head}
    </PressableScale>
  );
}

/**
 * A row of cards you swipe sideways, as in Music and the App Store. It runs to the screen's
 * edges and snaps to each card.
 */
export function Carousel({ children, itemWidth }: { children: ReactNode; itemWidth: number }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      decelerationRate="fast"
      snapToInterval={itemWidth + Spacing.three}
      snapToAlignment="start"
      style={styles.carousel}
      contentContainerStyle={styles.carouselContent}>
      {children}
    </ScrollView>
  );
}

/** A button inside a pressable card, offered to VoiceOver and TalkBack as one of the card's actions. */
export type CardAction = { name: string; label: string; onPress: () => void };

export function Card({
  children,
  onPress,
  onLongPress,
  style,
  accessibilityLabel,
  actions,
}: {
  children: ReactNode;
  onPress?: () => void;
  /** A hold on a pressable card (Home's cards: edit Home). */
  onLongPress?: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  /**
   * The buttons inside a pressable card (Star, Apply, Like). A screen reader reads the card as
   * one element and cannot reach buttons nested in it, so they are listed as its actions too.
   */
  actions?: CardAction[];
}) {
  const palette = usePalette();
  // The site's card: its own fill on the page, no outline and no shadow.
  const base = [styles.card, { backgroundColor: palette.surface }, style];
  if (!onPress) return <View style={base}>{children}</View>;
  // A phone has no hover, so a card you can tap also gets the site's 1 px border-border edge,
  // the one its standalone tappable cards wear, to show where the target ends.
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityActions={actions?.map(({ name, label }) => ({ name, label }))}
      onAccessibilityAction={(event) => actions?.find((action) => action.name === event.nativeEvent.actionName)?.onPress()}
      onPress={onPress}
      onLongPress={onLongPress}
      scaleTo={Press.cardScale}
      style={[base, styles.cardEdge, { borderColor: palette.hair }]}>
      {children}
    </PressableScale>
  );
}

/**
 * An inset grouped list, like Settings, on the site's flat card: rows in one card with a hairline
 * between them, inset past the icon tile by default so the tiles read as one column.
 */
export function Group({
  children,
  inset = Spacing.four + 36 + Spacing.three,
}: {
  children: ReactNode;
  /** Where the hairline between rows starts: past the icon tile by default, at the text for rows without one. */
  inset?: number;
}) {
  const palette = usePalette();
  const rows = Children.toArray(children).filter(Boolean);
  return (
    <View style={[styles.group, { backgroundColor: palette.surface }]}>
      {rows.map((row, index) => (
        <Fragment key={index}>
          {index > 0 ? <View style={[styles.separator, { marginLeft: inset, backgroundColor: palette.border }]} /> : null}
          {row}
        </Fragment>
      ))}
    </View>
  );
}

/**
 * One row of a Group: a coloured tile, a title and subtitle, and a pill or a chevron.
 * A pill with its own `onPress` (Add, Accept, Withdraw) is also one of the row's
 * accessibility actions: a screen reader reads the row as one element and can't reach the
 * pill otherwise. `actions` replaces that list (pass [] when the pill does nothing).
 */
export function Row({
  icon,
  leading,
  tone = 'blue',
  title,
  subtitle,
  pill,
  chevron,
  trailing,
  onPress,
  actions,
  accessibilityLabel,
}: {
  icon?: Icon;
  /** Shown in place of the icon tile, e.g. a firm's logo. */
  leading?: ReactNode;
  tone?: Tone;
  title: string;
  subtitle?: string;
  pill?: { label: string; tone?: Tone; onPress?: () => void };
  chevron?: boolean;
  /** Drawn at the row's end in place of a chevron, e.g. the widget picker's add button. */
  trailing?: ReactNode;
  onPress?: () => void;
  /** The row's buttons for VoiceOver and TalkBack. Defaults to the pill's, when it has its own. */
  actions?: CardAction[];
  accessibilityLabel?: string;
}) {
  const palette = usePalette();
  // At a large text size the title and subtitle wrap instead of cutting off, and the pill moves
  // under them so it can't squeeze them.
  const large = useLargeText();
  const pillView = pill ? <Pill label={pill.label} tone={pill.tone ?? tone} onPress={pill.onPress ?? onPress} /> : null;
  const rowActions = actions ?? (pill?.onPress ? [{ name: 'pill', label: pill.label, onPress: pill.onPress }] : undefined);
  // A list row highlights rather than shrinks, as in Settings; the fill eases in and out.
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityActions={rowActions?.length ? rowActions.map(({ name, label }) => ({ name, label })) : undefined}
      onAccessibilityAction={(event) => rowActions?.find((action) => action.name === event.nativeEvent.actionName)?.onPress()}
      disabled={!onPress && !rowActions?.length}
      onPress={onPress}
      scaleTo={1}
      highlight={onPress ? palette.muted : undefined}
      style={styles.row}>
      {leading ?? (icon ? <IconTile icon={icon} tone={tone} /> : null)}
      <View style={styles.rowText}>
        <Text style={[styles.rowTitle, { color: palette.text }]} numberOfLines={large ? undefined : 1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.rowSubtitle, { color: palette.textSecondary }]} numberOfLines={large ? undefined : 1}>
            {subtitle}
          </Text>
        ) : null}
        {large && pillView ? <View style={styles.rowPillStacked}>{pillView}</View> : null}
      </View>
      {pill && !large ? (
        // Capped, so a long stage ("Online test done") at a large text size can't squeeze the
        // title and subtitle down to nothing.
        <View style={styles.rowPill}>{pillView}</View>
      ) : null}
      {chevron ? (
        <SymbolView
          name={{
            ios: 'chevron.right',
            android: 'chevron_right',
            web: 'chevron_right',
          }}
          tintColor={palette.faint}
          size={13}
        />
      ) : null}
      {trailing}
    </PressableScale>
  );
}

/**
 * A row's action or status, as the site's `Badge`: plain text in its colour, never in a pill or
 * a box. "Apply", "Play" in blue; "2 days left" in amber or red. A pressable one dims like a link.
 */
export function Pill({ label, tone = 'blue', onPress }: { label: string; tone?: Tone; onPress?: () => void }) {
  const palette = usePalette();
  const colors = toneColors(palette, tone);
  return (
    <PressableScale
      accessibilityRole="button"
      disabled={!onPress}
      onPress={onPress}
      hitSlop={6}
      scaleTo={1}
      opacityTo={onPress ? Press.dim : 1}
      style={styles.pill}>
      <Text style={[styles.pillLabel, { color: colors.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </PressableScale>
  );
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
  busy,
  icon,
}: {
  label: string;
  onPress: () => void;
  /**
   * `primary` is the site's filled blue button, one per screen. `secondary` is its outline
   * button for a second action. `onHero` is the white button on the blue hero card.
   * `destructive` is the filled red button for the last step of an action that can't be
   * undone (deleting the account), never a page's everyday action.
   */
  variant?: 'primary' | 'secondary' | 'onHero' | 'destructive';
  disabled?: boolean;
  busy?: boolean;
  icon?: Icon;
}) {
  const palette = usePalette();
  const color = variant === 'primary' || variant === 'destructive' ? palette.onTint : variant === 'onHero' ? '#2B54E8' : palette.text;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled || !!busy, busy: !!busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={[
        styles.button,
        variant === 'primary' && { backgroundColor: palette.tint },
        variant === 'secondary' && { borderWidth: 1, borderColor: palette.border },
        variant === 'onHero' && { backgroundColor: '#FFFFFF' },
        variant === 'destructive' && { backgroundColor: palette.danger },
        (disabled || busy) && { opacity: 0.5 },
      ]}>
      {busy ? (
        <ActivityIndicator color={color} />
      ) : (
        <>
          {icon ? <SymbolView name={{ ...icon, web: icon.android }} tintColor={color} size={17} /> : null}
          <Text style={[styles.buttonLabel, { color }]}>{label}</Text>
        </>
      )}
    </PressableScale>
  );
}

/**
 * A filter: a flat card-coloured box when off, filled blue when on, with the site's button
 * corner. `icon` leads the label; `trailing` is a small glyph after it (a clear cross).
 */
export function Chip({
  label,
  selected,
  onPress,
  icon,
  trailing,
  accessibilityLabel,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: Icon;
  trailing?: Icon;
  accessibilityLabel?: string;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected }}
      onPress={onPress}
      haptic
      // 34 pt box with 10 pt corners, 44 pt touch area.
      hitSlop={{ top: 5, bottom: 5 }}>
      <ChipFace label={label} selected={selected} icon={icon} trailing={trailing} />
    </PressableScale>
  );
}

/** A chip's look without its press, for a chip that opens a menu (the menu takes the tap). */
export function ChipFace({ label, selected, icon, trailing }: { label: string; selected: boolean; icon?: Icon; trailing?: Icon }) {
  const palette = usePalette();
  const ink = selected ? palette.onTint : palette.text;
  const glyph = (name: Icon) => <SymbolView name={{ ...name, web: name.android }} tintColor={selected ? palette.onTint : palette.textSecondary} size={14} weight="semibold" />;
  return (
    <View
      style={[
        styles.chip,
        { backgroundColor: selected ? palette.tint : palette.surface },
      ]}>
      {icon ? glyph(icon) : null}
      <Text style={[styles.chipLabel, { color: ink }]}>{label}</Text>
      {trailing ? glyph(trailing) : null}
    </View>
  );
}

/**
 * The one switch for views, periods and single-choice filters, as the site's `TextTabs`: text
 * choices, the chosen one in the text colour and a heavier weight with a blue line under it.
 * The line slides to a new choice in 200 ms, ease-out, on the UI thread (Reduce Motion jumps),
 * and the change ticks. Two or three short choices share the width equally; a longer row
 * scrolls sideways, with a fade at the trailing edge while more choices are off screen.
 * `bleed` (on by default, for the screen column) lets a scrolling row run to the screen's
 * edges; pass `bleed={false}` inside a card, a sheet or any narrower container.
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  bleed = true,
}: {
  options: readonly (readonly [T, string])[];
  value: T;
  onChange: (value: T) => void;
  bleed?: boolean;
}) {
  const palette = usePalette();
  const fill = segmentsFit(options);
  const [layouts, setLayouts] = useState<Partial<Record<T, { x: number; width: number }>>>({});
  const [overflow, setOverflow] = useState({ view: 0, content: 0, x: 0 });
  const lineX = useSharedValue(0);
  const lineWidth = useSharedValue(0);
  const target = layouts[value];
  const targetX = target?.x;
  const targetWidth = target?.width;
  useEffect(() => {
    if (targetX == null || targetWidth == null) return;
    // The first placement doesn't slide in from nowhere.
    if (lineWidth.get() === 0) {
      lineX.set(targetX);
      lineWidth.set(targetWidth);
      return;
    }
    lineX.set(withTiming(targetX, TAB_SLIDE));
    lineWidth.set(withTiming(targetWidth, TAB_SLIDE));
  }, [targetX, targetWidth, lineX, lineWidth]);
  // A 100 pt bar moved and stretched with transforms, so the slide never touches layout.
  const line = useAnimatedStyle(() => ({
    opacity: lineWidth.get() > 0 ? 1 : 0,
    transform: [{ translateX: lineX.get() + lineWidth.get() / 2 - 50 }, { scaleX: lineWidth.get() / 100 }],
  }));
  const row = (
    <View accessibilityRole="tablist" style={[styles.tabsRow, fill && styles.tabsRowFill]}>
      {options.map(([option, label]) => {
        const selected = option === value;
        return (
          <PressableScale
            key={option}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onLayout={(event) => {
              const { x, width } = event.nativeEvent.layout;
              setLayouts((current) =>
                current[option]?.x === x && current[option]?.width === width ? current : { ...current, [option]: { x, width } },
              );
            }}
            // The chosen tab does nothing on a tap, so it gives no feedback; the others dim
            // like a link and tick as the selection moves.
            onPress={() => {
              if (selected) return;
              hapticSelect();
              onChange(option);
            }}
            scaleTo={1}
            opacityTo={selected ? 1 : Press.dim}
            style={[styles.tab, fill && styles.tabFill]}>
            <Text
              numberOfLines={1}
              style={[
                styles.tabLabel,
                fill && styles.tabLabelFill,
                selected && styles.tabLabelSelected,
                { color: selected ? palette.text : palette.textSecondary },
              ]}>
              {label}
            </Text>
          </PressableScale>
        );
      })}
      <Reanimated.View pointerEvents="none" style={[styles.tabLine, { backgroundColor: palette.tint }, line]} />
    </View>
  );
  if (fill) return <View style={styles.tabsFill}>{row}</View>;
  // The fade blends into whatever the row sits on: the screen in the column, a card's fill inside one.
  const fadeColor = bleed ? palette.background : palette.surface;
  const more = overflow.content - (overflow.x + overflow.view) > 1;
  return (
    <View style={[styles.tabsScroll, bleed && styles.tabsBleed]}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={bleed && styles.tabsBleedContent}
        scrollEventThrottle={32}
        onLayout={(event) => {
          const view = event.nativeEvent.layout.width;
          setOverflow((current) => (current.view === view ? current : { ...current, view }));
        }}
        onContentSizeChange={(content) => setOverflow((current) => (current.content === content ? current : { ...current, content }))}
        onScroll={(event) => {
          const x = event.nativeEvent.contentOffset.x;
          // Only a change in whether more is off screen re-renders.
          setOverflow((current) =>
            current.content - (current.x + current.view) > 1 === current.content - (x + current.view) > 1 ? current : { ...current, x },
          );
        }}>
        {row}
      </ScrollView>
      {more ? (
        <LinearGradient
          pointerEvents="none"
          colors={[`${fadeColor}00`, fadeColor]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.tabsFade}
        />
      ) : null}
    </View>
  );
}

/** Two or three short choices share the row equally; anything longer scrolls. */
function segmentsFit(options: readonly (readonly [string, string])[]) {
  return options.length <= 3 && options.reduce((sum, [, label]) => sum + label.length, 0) <= 32;
}

const TAB_SLIDE = { duration: 200, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System };

/** A big number with a small caption, e.g. the streak. */
export function Stat({ value, label, color }: { value: string; label: string; color?: string }) {
  const palette = usePalette();
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, Tabular, { color: color ?? palette.text }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: palette.textSecondary }]}>{label}</Text>
    </View>
  );
}

/**
 * A screen or list with nothing in it yet. Rep points the way above the title on a main empty
 * state; a failed load or a page that isn't there stays plain (see `emptyCue`). Pass
 * `mascot={false}` for an empty state inside a section or a small card, where Rep would crowd it.
 */
export function Empty({
  title,
  body,
  action,
  kind,
  mascot = true,
}: {
  title: string;
  body?: string;
  action?: ReactNode;
  /** What the empty state is about; read from the title when left out. */
  kind?: EmptyKind;
  mascot?: boolean;
}) {
  const palette = usePalette();
  const cue = emptyCue(kind ?? emptyKindFor(title));
  const text = body ?? cue?.line;
  return (
    <Card style={styles.empty}>
      {mascot && cue ? <Rep pose={cue.pose} size={RepSize.empty} style={styles.emptyRep} /> : null}
      <Text style={[styles.emptyTitle, { color: palette.text }]}>{title}</Text>
      {text ? <Text style={[styles.body, { color: palette.textSecondary }]}>{text}</Text> : null}
      {action}
    </Card>
  );
}

export function Loading() {
  const palette = usePalette();
  return (
    <View style={styles.loading}>
      <ActivityIndicator color={palette.textSecondary} />
    </View>
  );
}

/**
 * simplytk.com's header logo: the dumbbell mark (public/favicon.svg on the site, drawn here
 * at its proportions) and the wordmark with "tk" in blue.
 */
export function Wordmark({ size = 22 }: { size?: number }) {
  const palette = usePalette();
  const u = size / 22; // the mark is 32 × 18 at size 22
  return (
    <View accessible accessibilityLabel="simplytk" style={styles.wordmark}>
      <View style={{ width: 32 * u, height: 18 * u, justifyContent: 'center' }}>
        <View
          style={{
            position: 'absolute',
            left: 4 * u,
            right: 4 * u,
            height: 7.6 * u,
            borderRadius: 3.8 * u,
            backgroundColor: palette.tint,
          }}
        />
        <View
          style={{
            position: 'absolute',
            left: 0,
            width: 10.2 * u,
            height: 17.8 * u,
            borderRadius: 3.8 * u,
            backgroundColor: palette.tint,
          }}
        />
        <View
          style={{
            position: 'absolute',
            right: 0,
            width: 10.2 * u,
            height: 17.8 * u,
            borderRadius: 3.8 * u,
            backgroundColor: palette.tint,
          }}
        />
      </View>
      <Text style={[styles.wordmarkText, { fontSize: size, color: palette.text }]}>
        simply<Text style={[styles.wordmarkText, { color: palette.tint }]}>tk</Text>
      </Text>
    </View>
  );
}

/**
 * A round tile with a line icon on a soft tint of its colour, as the site draws its Lucide icons
 * (`rounded-xl bg-primary/10`). iOS takes the outline form of a `.fill` symbol to match.
 */
export function IconTile({ icon, tone = 'blue', size = 36 }: { icon: Icon; tone?: Tone; size?: number }) {
  const palette = usePalette();
  const colors = toneColors(palette, tone);
  const line = { ...icon, ios: outline(icon.ios) };
  return (
    <View
      style={[
        styles.iconTile,
        {
          width: size,
          height: size,
          borderRadius: size * 0.45,
          backgroundColor: colors.bg,
        },
      ]}>
      <SymbolView name={{ ...line, web: icon.android }} tintColor={colors.fg} size={size * 0.5} />
    </View>
  );
}

/** The line form of a filled SF Symbol (`flame.fill` to `flame`); every one the app uses has one. */
function outline(name: SFSymbol): SFSymbol {
  return (name.endsWith('.fill') ? name.slice(0, -'.fill'.length) : name) as SFSymbol;
}

const styles = StyleSheet.create({
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  headerButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  topBarEdge: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
  },
  topBarTitle: {
    position: 'absolute',
    left: Spacing.six * 2,
    right: Spacing.six * 2,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarText: {
    ...Type.headline,
  },
  content: {
    paddingHorizontal: Spacing.four,
    gap: Spacing.five,
  },
  kicker: {
    ...Type.footnote,
    fontWeight: '500',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.three,
  },
  titleBlock: {
    flex: 1,
    gap: 4,
  },
  titleActions: {
    flexDirection: 'row',
    gap: Spacing.two,
    paddingBottom: 2,
  },
  title: {
    ...Type.largeTitle,
  },
  subtitle: {
    ...Type.subhead,
  },
  eyebrowLine: {
    fontWeight: '600',
  },
  glassButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  hero: {
    borderRadius: Radius.card,
    padding: Spacing.five,
    gap: Spacing.four,
    overflow: 'hidden',
  },
  heroGlow: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    top: -60,
    right: -70,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  heroStats: {
    flexDirection: 'row',
    gap: Spacing.three,
    paddingTop: Spacing.one,
  },
  heroStatsRule: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: Spacing.three,
  },
  heroStat: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 1,
  },
  heroStatValue: {
    ...Type.title2,
  },
  heroStatLabel: {
    ...Type.caption,
    fontWeight: '500',
  },
  heroStatsStacked: {
    flexDirection: 'column',
    gap: Spacing.two,
  },
  heroStatStacked: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.two,
  },
  /** A label beside its number in a stacked stat: takes the rest of the line and wraps. */
  stackedLabel: {
    flex: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginBottom: -Spacing.two,
  },
  sectionIcon: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    ...Type.title2,
    flexShrink: 1,
  },
  sectionCount: {
    ...Type.headline,
  },
  carousel: {
    marginHorizontal: -Spacing.four,
  },
  carouselContent: {
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
  },
  count: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: {
    ...Type.caption,
    fontWeight: '700',
  },
  sectionAction: {
    ...Type.subhead,
    fontWeight: '600',
  },
  card: {
    borderRadius: Radius.card,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  cardEdge: {
    borderWidth: 1,
  },
  group: {
    borderRadius: Radius.card,
    overflow: 'hidden',
  },
  separator: {
    height: StyleSheet.hairlineWidth,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    minHeight: 60,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    ...Type.callout,
    fontWeight: '500',
  },
  rowSubtitle: {
    ...Type.footnote,
  },
  rowPill: {
    maxWidth: '45%',
    flexShrink: 1,
  },
  rowPillStacked: {
    alignSelf: 'flex-start',
    marginTop: Spacing.one,
  },
  pill: {
    minHeight: 32,
    justifyContent: 'center',
  },
  pillLabel: {
    ...Type.footnote,
    fontWeight: '600',
  },
  button: {
    minHeight: 48,
    borderRadius: Radius.button,
    paddingHorizontal: Spacing.five,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  buttonLabel: {
    ...Type.headline,
    fontWeight: '500',
  },
  chip: {
    minHeight: 34,
    borderRadius: Radius.button,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  chipLabel: {
    ...Type.subhead,
    fontWeight: '500',
  },
  tabsScroll: {
    flexGrow: 0,
  },
  // Runs the scrolling row out to the screen's edges, its first tab still on the column's edge.
  tabsBleed: {
    marginHorizontal: -Spacing.four,
  },
  tabsBleedContent: {
    paddingHorizontal: Spacing.four,
  },
  tabsFade: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    width: 32,
  },
  tabsFill: {
    alignSelf: 'stretch',
  },
  tabsRow: {
    flexDirection: 'row',
    gap: Spacing.five,
  },
  tabsRowFill: {
    gap: Spacing.three,
  },
  // 44 pt tall: the minimum tap target, with the line along its bottom edge.
  tab: {
    minHeight: 44,
    justifyContent: 'center',
  },
  tabFill: {
    flex: 1,
    alignItems: 'center',
  },
  tabLabel: {
    ...Type.subhead,
    fontWeight: '500',
  },
  tabLabelFill: {
    textAlign: 'center',
  },
  tabLabelSelected: {
    fontWeight: '600',
  },
  tabLine: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    width: 100,
    height: 2,
    borderRadius: 1,
  },
  stat: {
    gap: 2,
  },
  statValue: {
    ...Type.title1,
  },
  statLabel: {
    ...Type.footnote,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: Spacing.five,
  },
  emptyRep: {
    alignSelf: 'center',
    marginTop: -Spacing.two,
  },
  emptyTitle: {
    ...Type.headline,
    textAlign: 'center',
  },
  body: {
    ...Type.subhead,
    textAlign: 'center',
  },
  loading: {
    paddingVertical: Spacing.six,
    alignItems: 'center',
  },
  wordmark: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  wordmarkText: {
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  iconTile: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
