# simplytk app design system

The incumbent system, recorded from the code (`src/constants/theme.ts`,
`src/components/ui.tsx`), plus the rules new work follows. Hold new screens to it. Product facts are in `PRODUCT.md`.

## Direction

Apple's own apps (Music, App Store, Mail) in simplytk.com's colours. Calm grey ground,
white hairline cards, one blue. The game layer (crests, tiers, points) shows in content
and motion, never in custom controls.

## Navigation

- System `NativeTabs` bar, five tabs: Home, Tracker, Community, Progress, More. Liquid
  Glass on iOS 26, minimizes on scroll down.
- Each tab is a stack with a large title (`TabStack`). Pushed screens set `title: ''` and
  draw their own `Title`.
- Nothing under the notch or the home indicator.

## Colour

Tokens in `Colors` (light and dark). `tint` #2B54E8 (dark #7492FF) is the only accent for
interactive things. `success`, `warning`, `danger` only for urgency and results. Hero cards
use the logo blue (`heroFrom` to `heroTo`). Never a raw hex in a screen.

Contrast is WCAG AA in both schemes: 4.5:1 for text, 3:1 for large text and icons. Every
text token passes on `background`, `surface` and `raised`, and each accent passes on its own
`*Soft` fill (each `*Soft` is its base colour at low alpha; recompute it when the base
changes). Text or an icon on a solid `tint`, `success`, `warning` or `danger` fill is
`onTint` (white in light mode, near black in dark mode), never a hard-coded white. On the hero
card, use `onHero.text` and `onHero.secondary` (92% white). Leaderboard medals are
`Medals.fills` with `Medals.ink` digits.

## Type

Inter (400 to 800) through `Text`. Numbers that change use `Tabular`. Timers only use
`MonoFont`.

## Space and depth

- Spacing scale 4, 8, 12, 16, 24, 32 (`Spacing.one` to `Spacing.six`).
- Radius: cards 20, inner 12, pills full.
- Depth: 1px `hair` edge plus the site's soft shadow in light mode; edge only in dark.

## Components (reuse, do not reinvent)

- `Title` (eyebrow over large title), `SectionHeader` (tile, title, count). Under a native
  navigation bar the system draws the large title and nothing can sit above it, so the
  eyebrow loses its small caps and leads the subtitle as a plain secondary line under the
  title. Give a tab no brand-only eyebrow ("simplytk"): it would read as noise there.
- `Hero` + `HeroStats`: one blue card per screen at most.
- `Group` of `Row`s: inset grouped list with a coloured `IconTile`, title, subtitle, and a
  chevron when it pushes or opens a page. No chevron when it leaves the app.
- `Card`, `Button`, `Chip`, `Segmented`, `Pill`, `Stat`, `Empty`, `Loading`.
- Text boxes: `Field` (`src/components/field.tsx`), the only one. A label above a 44 pt box
  on the `raised` fill and an optional hint under it; `variant="bare"` is the box alone with
  its label as the placeholder, for short forms in a card. Number fields pass
  `keyboardType="decimal-pad"` or `"number-pad"`. Two side by side go in `FieldRow`.
- Clocks: `useCountdown` (`src/hooks/use-countdown.ts`), the only countdown. It reads the
  wall clock, restarts on a new `resetKey`, can run to an `endsAt` time or `resume` where it
  paused, rounds with `stepMs` and calls its `onEnd` once. A per-question clock started from
  event handlers is `useQuestionClock` in the same file.
- A pressable `Card` with buttons inside (Star, Apply, Like) lists them in `actions` too: a
  screen reader reads the card as one element and can't reach a nested button otherwise.
- Large text: `useLargeText()` (`src/components/ui.tsx`) is true from a font scale of 1.3
  (Android "Largest", iOS xxxLarge and every accessibility size). Then numbers that sit side
  by side (`HeroStats`, the applications funnel, the home glance cards, a summary's stats)
  stack one per line, value then label, and labels wrap instead of cutting off; a `Row`'s
  title and subtitle wrap and its pill moves under them. The default size is unchanged.
- Tap targets are 44 pt or more. A smaller control keeps its look and makes up the rest with
  `hitSlop` (Chip 34 pt + 5 above and below, Pill 32 pt + 6).
- A screen that isn't a scroll view (a drill's play bar, the deck) starts below the iOS
  navigation bar with `useHeaderInset()` and clears the home indicator with the bottom inset.
- Community (`src/components/community.tsx`): `PostCard` (byline, title, body, likes and
  comments as small text `Action`s), `CommentItem` (replies indent under a hairline),
  `Field variant="bare"`, `ToggleRow` (a settings switch in a card) and
  `ReportForm`. Pushed screens' forms are a `Card` with a `Kicker`, `Field`s and a `Button`.
- Case exhibits: `ExhibitTable` (`src/components/tools/case-exhibit.tsx`), a titled table
  on the `raised` fill, each column as wide as its widest cell, numbers right-aligned, read
  out row by row; used by the case interview and the case exhibits drill.
- Interviews (`src/components/interviews.tsx`): `OptionButton` (a multiple choice answer that turns
  green or red once revealed), `SiteLink` (tint text that opens a site path natively where it
  can), `WebNote` (a `tintSoft` note saying a part stays on the website, and why), and
  `Para`, `Heading`, `Bullets`, `Fact`, `Faqs` for content pages. A per-question clock is
  `useQuestionClock`.
- Universities (`src/components/universities.tsx`): `ToolCard` (a tool's name in blue with a
  chevron and a line on what it does, for links to tools), `Article` (heading and paragraphs
  for guides), `OfficialLink` (an outside source, opened in the browser sheet, with an
  arrow), and the ESAT and TMUA `OptionList` (lettered tiles; green and red only once marked).
- Text pages (`src/components/doc-view.tsx`): `DocBody` draws a website page kept as data
  (`src/lib/pages/doc.ts`): intro in secondary text, each section a `Card` with a `DocHeading`
  (numbered on legal pages), `RichText` paragraphs with bold words and tint-coloured links.
  Links to simplytk.com open the native screen when there is one (`openDocLink`).
- Progress (`src/components/progress-panels.tsx`): `Bar` (a 6 pt rounded meter, tint by
  default, success or danger for results), `StatTiles` (numbers in a two-column grid of
  small cards), `ReadinessCard`, `BadgeWall`, `QuestCard` and `CvScoreCard`. A dashboard list
  of dated items is a `Group` of `Row`s under an uppercase bucket label, with the days left
  in a `Pill` coloured by urgency; its actions open in a native alert.
- Icons: SF Symbols on iOS, Material Symbols on Android.
- Drills: `DrillShell` for a score against the clock, `LevelShell` (+ `LevelStatus`) for a
  game that runs until you miss, `TileGrid` for the memory games' squares (lit tiles blue
  and read as selected). Result card: caption, 64 pt tabular number, one detail line.
- Tools (calculators, logs, trackers): `src/components/tool-kit.tsx`. `StepCard` numbers
  the inputs, `Field`/`Choice`/`Stepper`/`DayPicker` take them, `BigStat`, `Facts` and
  `Table` give the answer, `Notice` holds a caution, `PrivacyLine` says where a log is kept,
  `RelatedTools` ends the page. Hubs list their tools with `ToolList` (`src/components/hub.tsx`).

## Motion

Interface-design timings: under 300 ms, ease-out, press scale 0.97, stagger 30 to 80 ms,
reduce motion respected.

Press feedback is one component, `PressableScale` (`src/components/pressable-scale.tsx`),
values in `Press` (`src/constants/theme.ts`): Reanimated on the UI thread, ease-out cubic,
120 ms in and 180 ms out, and Reduce Motion jumps to the end state. Never a `pressed &&`
style swap.

- Buttons, chips, pills, round and glass buttons: scale 0.97.
- A whole pressable `Card`: scale 0.985, Apple's value for big surfaces (0.97 of a full
  width card moves its edges too far).
- `Row`s in a `Group`: no scale, the `muted` fill eases in, as Settings highlights a row.
- Text links (a `SectionHeader` with "See all", Undo) and unselected segments: opacity 0.6.
- Selection haptic (`haptic`, or `hapticSelection()`): a `Chip`, a `Segmented` change and
  the star. Answers, finishes and commits keep their own haptics in `src/lib/haptics.ts`. Gestures (swipe deck, sheets) track the finger 1:1 on the UI
thread with Reanimated and Gesture Handler, fling by velocity, haptic on commit.
