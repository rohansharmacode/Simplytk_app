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

## Type

Inter (400 to 800) through `Text`. Numbers that change use `Tabular`. Timers only use
`MonoFont`.

## Space and depth

- Spacing scale 4, 8, 12, 16, 24, 32 (`Spacing.one` to `Spacing.six`).
- Radius: cards 20, inner 12, pills full.
- Depth: 1px `hair` edge plus the site's soft shadow in light mode; edge only in dark.

## Components (reuse, do not reinvent)

- `Title` (eyebrow over large title), `SectionHeader` (tile, title, count).
- `Hero` + `HeroStats`: one blue card per screen at most.
- `Group` of `Row`s: inset grouped list with a coloured `IconTile`, title, subtitle, and a
  chevron when it pushes or opens a page. No chevron when it leaves the app.
- `Card`, `Button`, `Chip`, `Segmented`, `Pill`, `Stat`, `Empty`, `Loading`.
- Community (`src/components/community.tsx`): `PostCard` (byline, title, body, likes and
  comments as small text `Action`s), `CommentItem` (replies indent under a hairline),
  `Field` (a text box on the `raised` fill), `ToggleRow` (a settings switch in a card) and
  `ReportForm`. Pushed screens' forms are a `Card` with a `Kicker`, `Field`s and a `Button`.
- Icons: SF Symbols on iOS, Material Symbols on Android.
- Drills: `DrillShell` for a score against the clock, `LevelShell` (+ `LevelStatus`) for a
  game that runs until you miss, `TileGrid` for the memory games' squares (lit tiles blue
  and read as selected). Result card: caption, 64 pt tabular number, one detail line.
- The website's OA drills (`oa-kit.tsx`): `Lobby` (heading, rules, best, Start), `RunHeader`
  (where you are, the clock, a 3 pt progress line), `OptionButton` (52 pt, number at left;
  picked is filled blue, right and wrong use the soft success and danger fills), `ResultCard`
  (with an optional /total) and `ReviewCard`s under a `ReviewHeading`. Tables of figures
  are `DataGrid` (scrolls sideways). A paper with free movement is `PaperShell`: Previous
  and Next, a 44 pt numbered grid (answered tint, skipped amber) and a submit summary.

## Motion

Interface-design timings: under 300 ms, ease-out, press scale 0.97, stagger 30 to 80 ms,
reduce motion respected. Gestures (swipe deck, sheets) track the finger 1:1 on the UI
thread with Reanimated and Gesture Handler, fling by velocity, haptic on commit.
