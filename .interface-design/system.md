# simplytk app design system

The incumbent system, recorded from the code (`src/constants/theme.ts`,
`src/components/ui.tsx`), plus the rules new work follows. Hold new screens to it. Product facts are in `PRODUCT.md`.

## Direction

Apple's navigation (native tabs, large titles, Liquid Glass buttons) around simplytk.com's own
look, so the app and the site read as one product. Calm grey ground, flat white cards with no
outline or shadow, one blue that means "act here". Where the site has a mobile pattern (text
tabs, stat cards, plain coloured labels, its buttons) the app uses it; where it has none (tab
bar, large titles, grouped lists, filter menus, form sheets, a type scale on Apple's text
styles, one primary action per page with the rest in the bar) the app keeps Apple's. The game
layer (crests, tiers, points) shows in content and motion, never in custom controls.

## Navigation

- System `NativeTabs` bar, five tabs: Home, Tracker, Community, Progress, More. Liquid
  Glass on iOS 26, minimizes on scroll down.
- Each tab is a stack with a large title (`TabStack`). Pushed screens set `title: ''` and
  draw their own `Title`.
- Nothing under the notch or the home indicator.

## Colour

Tokens in `Colors` (light and dark). `tint` #2B54E8 (dark #7492FF) is the only accent for
interactive things. `success`, `warning`, `danger` only for urgency and results;
amber also marks the streak, as on the site. Icon tiles are blue unless they say something is
urgent. Never a raw hex in a screen.

Contrast is WCAG AA in both schemes: 4.5:1 for text, 3:1 for large text and icons. Every
text token passes on `background`, `surface` and `raised`, and each accent passes on its own
`*Soft` fill (each `*Soft` is its base colour at low alpha; recompute it when the base
changes). Text or an icon on a solid `tint`, `success`, `warning` or `danger` fill is
`onTint` (white in light mode, near black in dark mode), never a hard-coded white. On the blue
hero card (Home only), use `onHero.text` and `onHero.secondary` (92% white). The plain hero's
`heroWash` is 14% tint, the most at which every text token except `faint` keeps 4.5:1 in its
corner. Leaderboard medals are
`Medals.fills` with `Medals.ink` digits.

## Type

Inter through `Text`. Sizes come from one scale and weights from the site: `Type` in
`src/constants/theme.ts` is Apple's text styles in Inter with simplytk.com's tight heading
tracking, and every title, section title, card title and figure is 600 (the site's
`font-semibold`, never 700). Row titles, buttons, chips, unselected text tabs and labels are
500 (the style plus `fontWeight: '500'`), body 400. Labels (`Kicker`) are `footnote` at 500 in
sentence case, grey, or blue when they lead a card (the site's `type-eyebrow`); no small caps
anywhere. Numbers that change use `Tabular`. Timers only use `MonoFont`.

Pick by role, never by eye: `<Text type="headline">`, or `...Type.headline` in a style sheet
with only a colour or a lighter weight added.

| Style | Size / line | Weight | Role |
| --- | --- | --- | --- |
| `score` | 64 / 70 | 600 | a drill's result number (`ResultCard`) |
| `display` | 40 / 46 | 600 | the hero's big number (streak, league points) |
| `largeTitle` | 34 / 41 | 600 | a title the app draws itself (no navigation bar) |
| `title1` | 28 / 34 | 600 | a hero's title, a card's big number, a stat tile's figure |
| `title2` | 22 / 28 | 600 | a section header, a detail page's headline, a hero stat |
| `title3` | 20 / 25 | 600 | a sheet's title, the league card's title |
| `headline` | 17 / 22 | 600 | a card's title, a profile name, an empty state's title; a button at 500 |
| `body` | 17 / 24 | 400 | reading text, a sheet's rows |
| `callout` | 16 / 21 | 400 | a list row's title (at 500), a drill's rules, a field |
| `subhead` | 15 / 20 | 400 | secondary lines, facts, chips and text tabs (500, the chosen tab 600), the Apply link |
| `footnote` | 13 / 18 | 400 | captions under rows, notes, `Kicker` (500), a `Pill` or deadline (600) |
| `caption` | 12 / 16 | 400 | stat labels (500), small print |
| `caption2` | 11 / 13 | 400 | the smallest badge |

Section titles are `title2` (22/600), a step above the site's 20 pt `type-heading`, because the
app's scale follows Apple's text styles.

The tab screens, the opening page, the deck, the drill shells and `ResultCard`, a post, clans,
Ranks, the tier crest and the shared components are on the scale; `src/__tests__/type-scale.test.ts` fails when one of them writes
its own `fontSize`. Move other screens across when you touch them and add them to that list. A
text field takes the size only (`fontSize: Type.callout.fontSize`): a line height shifts its
text on iOS.

## Space and depth

- Spacing scale 4, 8, 12, 16, 24, 32 (`Spacing.one` to `Spacing.six`).
- Radius (`Radius`): cards and hero 14 (the site's `--radius`), buttons and chips 10, inner
  boxes 12, full circles only for avatars, icon tiles (45% of their size) and counts.
- Depth: none on the page. Cards and groups are their `surface` fill on `background`, as the
  site's cards ("no outline, no shadow"). `cardShadow` is only for things that float: the swipe
  deck's card and round buttons.
- Rules: no grey line between sections or around cards. The only hairlines are between rows of
  a `Group` or a ranking table (`border`, `hairlineWidth`; a `Group` starts them past the icon
  tile, or at the text with `inset`), an Apple pattern the site has no phone version of, and
  the 1 pt `hair` edge on a `Card` with `onPress`: a phone has no hover to show where a tappable
  card ends, so it wears the site's `border-border`, as the site's standalone tappable cards do.

## Components (reuse, do not reinvent)

- `Title` (eyebrow over large title), `SectionHeader` (tile, title, count). Under a native
  navigation bar the system draws the large title and nothing can sit above it, so the
  eyebrow loses its small caps and leads the subtitle as a plain secondary line under the
  title. Give a tab no brand-only eyebrow ("simplytk"): it would read as noise there.
- `Hero` + `HeroStats`: the site's next-step card, a plain card with a blue wash in its top
  corner, page colours on it, a blue `Kicker` and a primary `Button`. `Hero blue` (the solid
  logo-blue card, `onHero` colours, `Button variant="onHero"`) is Home's daily challenge only.
- `StatTiles` (`src/components/progress-panels.tsx`): the site's tracker stat row, label over
  figure in small flat cards, two or three across. `tint` is the highlighted card (blue wash,
  blue figure), `bad` a red figure for something closing.
- `Button`: filled blue for the one main action, `secondary` is the site's outline button.
  `destructive` is filled `danger` with `onTint` text, only for the last step of something that
  can't be undone (deleting the account), behind a typed word and a final alert.
- `Pill`: the site's `Badge`, plain coloured text with no fill. A pressable one dims like a link.
- `Segmented`: the site's `TextTabs`, the one switch for views, periods and single-choice
  filters (a region, a category, a deadline window). Text choices, the chosen one heavier with a
  2 pt blue line that slides (200 ms, ease-out). Chips are only for filters where several can be
  on (programme types).
  Two or three short choices (labels up to 32 characters in all) share the width equally; a
  longer row scrolls, with a fade at the trailing edge while choices are off screen. A
  scrolling row bleeds to the screen's edges by default; pass `bleed={false}` inside a card, a
  sheet or a narrow row. It is drawn the same on iOS, Android and the web (no system segmented
  control: its grey track and white thumb are not the site's look), and a change ticks
  (`hapticSelect`).
- `Group` of `Row`s: inset grouped list with a coloured `IconTile`, title, subtitle, and a
  chevron when it pushes or opens a page. No chevron when it leaves the app.
- `Card`, `Button`, `Chip`, `Segmented`, `Pill`, `Stat`, `Empty`, `Loading`.
- A filter row on iOS and Android is one horizontal `Chip` row. The few filters everybody
  uses are chips; the rest sit behind one menu chip at its start (`ChipFace` inside @expo/ui's
  `MenuView`), which names what is set ("UK +1 · Closing soonest · 2 filters"), turns blue when it differs from the
  default and ends with a chevron. The menu holds inline sections with ticks, a submenu for a
  long list and "Clear filters". A chip that clears a filter has `trailing`
  `xmark.circle.fill`. `MenuView` never fires on the web, so there every filter stays in view:
  the single-choice ones as text tabs, the multi-choice ones as chips, then "Clear filters".
- The Tracker's header: the large title with "What's opening soon" as a glass button in the
  bar, three `StatTiles` (Starred, Closing in 7 days, Shown), the 44 pt firm search, the
  All or Starred text tabs, then the filter row, so the first opening shows on a 375 by 667
  phone.
- Item pickers with a handful of choices (the application stage) open as a system form sheet,
  a route with `presentation: 'formSheet'`, `sheetAllowedDetents: 'fitToContents'` and the
  grabber (`openStageSheet` in `src/components/stage-sheet.tsx`; any other short single
  choice, such as an application's division or a round's type or test provider, uses the
  same sheet through `openChoiceSheet`). Its rows are a `Group` of
  44 pt rows, a tick on the current one, the row's other actions in a second `Group`. Work
  after a choice that shows an Alert or pushes waits for the slide (`useSheetHandoff`).
- Detail pages (an opening): the logo (`FirmLogo` 64) beside the firm, a `title2` headline and
  the deadline, then one primary `Button`. Secondary actions go in the bar (Share, star) or in
  a `Group` row with a chevron (Track application, its stage as a `Pill`, plain tinted text),
  never as a second full-width button. The bar's title stays empty: the page says what it is.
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
  of dated items is a `Group` of `Row`s under a `Kicker` bucket label, with the days left
  in a `Pill` coloured by urgency; its actions open in a native alert.
- Icons: SF Symbols on iOS, Material Symbols on Android, in line form to match the site's
  Lucide icons (`IconTile` drops a symbol's `.fill`).
- Drills: `DrillShell` for a score against the clock, `LevelShell` (+ `LevelStatus`) for a
  game that runs until you miss, `TileGrid` for the memory games' squares (lit tiles blue
  and read as selected). A finished run is `ResultCard` (`src/components/drills/result-card.tsx`),
  the only one, on a flat `Card`: a sentence case `Kicker` caption, the `score` number
  counting up, the detail lines, then the best, or a trophy and "New personal best" in green
  text (a label, not a pill), with Rep cheering above the caption and one line under the
  badge. Never draw a result card by hand.
- Profile pictures (`src/components/avatar.tsx`): `Avatar` is the website's AvatarCircle, the
  chosen colour's gradient (`AvatarGradients`, the site's fixed stops, the same in both
  schemes) with the initials or an emoji in white, or the uploaded photo over it, which falls
  back to the initials if it fails to load. `MyAvatar` is the student's own; `AccountButton`
  puts it in Home's bar in place of the person glyph (30 pt in the bar, 42 pt off it). More's
  account card shows it at 48 pt and Account settings at 72 pt, beside Choose a photo and
  Remove photo (secondary buttons), over two rows of 40 pt round choices: the colours (a
  2 pt `tint` ring on the chosen one) and the initials and emoji (`tintSoft` fill on the
  chosen one).
- University badges (`src/components/uni-badge.tsx`): `UniBadge` is the site's badge, the
  university's own icon on a white tile (`LogoTileFill`, hairline `hair` edge, corners 22% of
  its size) or its monogram in `tint` on `tintSoft` where there is none or it fails to load.
  28 pt before the name on a university board's row, 16 pt before a player's university line.
  Hidden from screen readers, as the name is written beside it.
- The Google button on sign-in follows Google's branding, not the app's: the multicolour "G"
  (`assets/images/google-g.png`) beside "Continue with Google" on `GoogleButtonColors` (white
  with a grey edge, or Google's dark fill in dark mode), the Apple button's height and corners.
- League tiers (`src/components/tier-crest.tsx`): `TierCrest` is the site's medal as a line
  icon in the tier's colour on a round tile of its 14% tint, shaped like an `IconTile`, no ring
  (`TierColors` in theme.ts, the website's TierBadge colours), read out as "Gold league, tier 3
  of 5"; `TierLadder` the five tiers as steps. Use the crest wherever the league's tier shows
  (Ranks' League card, Progress's league row, whose tile stays blue elsewhere); its label stays
  in `text`, never in the tier colour.
- Ranks: the League card (crest, tier, your place and time left, the ladder) over the table;
  each board is a flat card with hairlines between rows and your row in `tintSoft`.
  The overall OA leaderboard (`src/app/oa-leaderboard.tsx`) draws its rows the same way:
  rank (medals for the top three), name over a `caption` line, points in blue, your own row
  pinned in the footer. Those rows are `BoardTable` and `BoardRow`
  (`src/components/board-table.tsx`), shared with the friends study board; a new ranking
  table uses them.
- Study time (`/study`): one timer `Card` (the stopwatch in `MonoFont` at the `score` size,
  the subject under it, Start, then Pause or Resume beside a secondary "Stop and save", and
  Discard as a red text link), three `StatTiles` (Today in `tint`, This week, Total), a card
  with the study streak's number in amber and 14 thin day bars (today in `tint`, other days
  at half strength, the weekday's initial under each), then the friends board: a sharing
  `ToggleRow`, `Segmented` week or all time, one `headline` line naming who to catch, and a
  `BoardTable`.
- Quest islands (`/quest`, `src/components/kingdoms/quest-islands.tsx`, logic in
  `src/lib/dashboard/quest-islands.ts`): simplytk.com's quest panel 1:1. One card: your points
  (`display`), your university's name in its colour (`headline`), a bar in that colour and
  "1,500 points to Koxbridge" (`subhead`, grey); then `QuestIslands`, a 14 pt rounded box in
  the site's quest sky (`questSky`: pastel dusk by day, starry night in the dark, lit by your
  university's colour). In it one island per university in a horizontal row that snaps one at
  a time (islands 58% of the box apart, so the next peeks in at the edge, sides feathered into
  the sky), opening on yours. The islands are 600 px pictures rendered from the site's three.js
  scene (`assets/images/quest/<id>.webp`, `<id>-locked.webp` in stone for the ones ahead,
  `<id>-beacon.webp` the glowing diamond over yours). Yours floats (3 pt, as the site's bob)
  with the diamond bobbing over it; Reduce Motion holds both still. Thin dotted arcs join the
  rims: the next university's colour up to yours, `#5a5566` at half strength ahead. Under the
  row, the name of the island in view (in its colour once reached, as the site; the one place a
  university's colour is used for words) and its points ("4,000 points" or "3,000 points to
  go"), then the site's eight dots (8 pt, open ones in their colour at 60%, ahead grey, the shown
  one 10 pt with a 30% ring and a glow). Tapping an island or a dot brings it into view.
- `KingdomCrest` (`src/components/kingdoms/kingdom-crest.tsx`): the site's university crest in
  react-native-svg, silver to gold, laurels, crown, jewels and rays up the road; `locked` greys
  every colour through `lockedTone` and adds the padlock. It sits beside the university's name
  wherever the quest shows (Progress's `QuestCard`, the road's summary card) at 44 pt.
- The unlock moment (`KingdomUnlock`): a centred card over a 45% veil, its top lit by the
  university's colour, the crest in a still burst of rays with a glow and ten sparks, a blue
  `Kicker` "You got in", the name, "You are now a Scholar." with the tagline, the points it took
  and one primary "Continue the climb". One success haptic. Played once, for a university
  reached since the road was last opened on this phone, never on a first visit.
- Home widgets (`src/components/home-widgets/`, logic in `src/lib/home-widgets/`): Home is an
  ordered list of cards, small (two to a row, at a large text size one per row) or large (the
  full width). A summary card is a centred `Card` (`WidgetCard`): a blue `Kicker`, a `title1`
  figure with a `subhead` unit, a `footnote` note; a shortcut card is an `IconTile`, the name
  in `headline` and its one line. Any More feature can be a card (the catalogue is one list
  for both). A feature with stored state is a live card (`SummaryCard`,
  `src/components/home-widgets/card.tsx`, wording in `src/lib/home-widgets/summaries.ts`): the
  card's name as the blue `Kicker`, then the student's own figure (the last CV score, lessons
  done) or a `headline` in its place (the next firm, the quest world), and one `footnote`
  line; a large card adds up to three more `footnote` facts. A figure or headline takes
  `danger`, `warning` or `success` only for a date about to pass or a result (a day's habits
  done). Before anything is stored it says so in words ("Not rated yet") with what to do
  first, never a zero dressed as a score; while loading a dash; when the data can't be read
  the feature's own line. Cards share their sources (`src/lib/home-widgets/cache.ts`) and
  reload on a return to Home when older than a minute. Edit Home (a glass button in the bar, or a hold on a card) shows every card as
  a tile of one height on the `surface` fill with the `hair` edge, a red remove button at its
  top left and a blue size toggle at its top right; the bar's checkmark is Done, then a
  primary Add widget and a secondary Reset to default. The Add widget sheet is a page sheet
  of `Group`s titled as in More, each row ending in a blue plus or a green tick.
- First-launch setup (`src/app/welcome.tsx`, pieces in `src/components/onboarding.tsx`, logic
  in `src/lib/onboarding/`), after the site's /welcome: a full-screen modal with a 160 pt
  `StepProgress` line at the top and Skip (Close on a redo) as a text link, a centred blue
  `Kicker`, `title1` question and `subhead` line, answers as `OptionCard`s (52 pt rows, a
  check circle, `tintSoft` fill and a 1.5 pt `tint` edge when picked, two to a row for short
  labels unless the text is large), then Back as a text link beside a primary Continue that
  stays disabled until the step has an answer. Steps slide in 220 ms ease-out from the side
  they come from. Above each step's heading Rep says one line in a speech bubble (`RepSays`). The last step shows `HomePreview`, Home in miniature, over the cards as
  `OptionCard`s with their icon tile.
- Tools (calculators, logs, trackers): `src/components/tool-kit.tsx`. `StepCard` numbers
  the inputs, `Field`/`Choice`/`Stepper`/`DayPicker` take them, `BigStat`, `Facts` and
  `Table` give the answer, `Notice` holds a caution, `PrivacyLine` says where a log is kept,
  `RelatedTools` ends the page. Hubs list their tools with `ToolList` (`src/components/hub.tsx`).
- iPhone home screen widgets (`src/widgets/`, SwiftUI through `@expo/ui`): the system
  font (Inter is not in the widget extension) on Apple's text styles, `systemBackground`
  behind. A `footnote` 500 label in `tint` at the top left (the `Kicker`), the subject in
  `headline` 600 or the figure at 40/600 with `monospacedDigit`, a `subheadline` secondary
  line, and one `footnote` 600 status line in an accent (`tint`; `danger` when a deadline is
  today or tomorrow, `success` when today's challenge is done, amber for the streak's
  flame). Hex values are the theme's, light and dark by `environment.colorScheme`. Medium
  adds one secondary fact at the top right. Signed out: the label, "Sign in to simplytk" and
  what will show there. The whole widget is one tap target to its screen.

## iPad and wide windows

- iPad runs the iPhone layout, widened by the window's width (`useWindowDimensions`), never by
  device type, so Split View, Slide Over, Stage Manager and rotation reshape a page live. The
  widths are in `src/lib/adaptive.ts`: `isWide` from 700 pt, `READABLE_WIDTH` 720 pt.
- Content sits in one readable column, as Apple's readable content guide: `Readable` from
  `src/constants/theme.ts` on a scroll view's `contentContainerStyle` (`Screen` and the Tracker
  list already have it, and so does every drill's scroll view). The background, the large
  title, the tab bar and pinned bars stay full width. On a phone `Readable` changes nothing.
- Home's grid has four columns on a wide window (`gridColumns`): a small card takes one and a
  large one two, so four small or two large to a row. The edit grid's drag uses the same
  columns, so a card lands where Home draws it.
- Full-screen flows keep a phone's reach: the daily challenge and the first-launch questions
  are a 560 pt column, so the keypad and Continue never stretch across an iPad. Form sheets
  and page sheets keep the system's iPad sizes.
- Boards, cards and the swipe deck have their own caps (the deck's card is 420 pt at most and
  its swipe thresholds are a share of the card's width), so nothing grows on a 13 inch screen.

## Motion

Interface-design timings: under 300 ms, ease-out, press scale 0.97, stagger 30 to 80 ms,
reduce motion respected.

Press feedback is one component, `PressableScale` (`src/components/pressable-scale.tsx`),
values in `Press` (`src/constants/theme.ts`): Reanimated on the UI thread, ease-out cubic,
120 ms in and 180 ms out, and Reduce Motion jumps to the end state. Never a `pressed &&`
style swap.

- Buttons, chips, round and glass buttons: scale 0.97.
- A whole pressable `Card`: scale 0.985, Apple's value for big surfaces (0.97 of a full
  width card moves its edges too far).
- `Row`s in a `Group`: no scale, the `muted` fill eases in, as Settings highlights a row.
- Text links (a `SectionHeader` with "See all", Undo, a `Pill` with an action, the opening
  card's Apply) and unselected text tabs: opacity 0.6.
- Selection haptic (`haptic` on `PressableScale`, or `hapticSelect()` from
  `src/lib/haptics.ts`): a `Chip`, a `Segmented` change, the star, Like, a stage picked
  in the sheet, and the deck's drag crossing the line a release files at. Answers, finishes
  and commits keep their own haptics in `src/lib/haptics.ts`.
- Gestures (swipe deck, sheets) track the finger 1:1 on the UI thread with Reanimated and
  Gesture Handler, fling by velocity, haptic on commit.
- Drag to reorder (Edit Home): a 250 ms hold lifts the tile (scale 1.03, `cardShadow`, a
  medium impact), it tracks the finger 1:1 on the UI thread, the others glide to make room
  (200 ms, ease-out) with a selection tick each time the drop place changes, and on release it
  settles with a spring seeded by the finger's speed (300 ms, damping 0.85) and a light
  impact. The page stops scrolling while a tile is held. Every tile also has screen reader
  actions (move up, move down, remove, make small or large), so reordering never needs a drag.
- Text tabs: the 2 pt line slides and stretches to the new choice (200 ms, ease-out,
  `translateX` and `scaleX` only); its first placement does not slide.

Game moments (`src/components/motion.tsx`, values in `Moment`), each under 300 ms, ease-out,
and still (end state at once) under Reduce Motion:

- `Pop`: a toggle turning on (star, like) scales its icon to 1.2 and back in 260 ms. It fires
  from the press that turns it on (a `pulse` count), never from data loading in or on turning
  off, so a list of starred cards stays still.
- `CountUpText`: a result's whole number counts up from 0 in 280 ms. The real value stays
  underneath, sized and labelled, so nothing shifts and a screen reader hears the final score.
- `SettleIn`: fades a new-best line or a mark up from 0.9 (220 ms), after a delay; the
  new-best line waits 160 ms for the count, the Daily Challenge's result marks land 20 ms apart.
- Answers (Daily Challenge): each option is an outline button (10 pt corner, `border` edge).
  Once answered, the right option green with a tick on `successSoft`, a wrong pick red with a
  cross on `dangerSoft`, the rest at 0.5 opacity, as on simplytk.com. A wrong number shakes 6 pt
  (210 ms). The flash stays short (280 ms) because the clock runs through it.
- Progress fills that step (the Daily Challenge bar) ease with `scaleX` from the left (200 ms),
  never by animating width.
- Unlock moment: the card rises 16 pt and grows from 0.92 (280 ms), its glow from 0.4, the crest
  from 0.3 and -12 degrees with a small overshoot (220 ms, 60 ms in) and the sparks fly 86 pt
  out and fade (180 ms, 100 ms in). The site spins its rays slowly; here they stay still.
  Reduce Motion shows the finished card with no sparks.
- Deck: the stamp fades to half strength on the way to the threshold and snaps on (1.15 to 1,
  120 ms) with one selection tick when it crosses; the card behind grows 0.95 to 1 with the
  drag; a short release springs home with the finger's velocity (200 ms perceptual spring,
  damping 0.85).

## Mascot

Rep (`src/components/mascot/rep.tsx`, logic in `src/lib/mascot.ts`) is the app's guide: the
logo's dumbbell stood on end, the top plate its head, a gold sweatband its one accent. It is
for moments, never chrome, so the calm system above stays intact. Colours are `MascotColors`
in theme.ts (the logo blue and its shades, `Medals` gold, ink for the face), the same drawing
on both grounds; the dark one drops the floor shadow. Rep is decorative and hidden from
screen readers: the line beside it carries the message.

- Poses: `wave` (hello), `point` (this way), `celebrate` (a win), `sad` (a missed streak, kind,
  with a small brave smile). `src/lib/mascot.ts` picks the pose and the line for each moment;
  screens never choose their own.
- Where it appears: the first-launch questions (`RepSays`, 88 pt, a line per step in a
  `surface` bubble), a main `Empty` state (`point`, 96 pt, above the title), a drill's new
  personal best (`ResultCard`, 112 pt), the daily challenge's result (112 pt beside the score,
  `wave` on a tough day), the streak card on Daily and the Progress hero when a streak was
  missed (`RepNote`, 56 pt, `sad`), Daily's week when the streak was kept, the first
  application in the tracker, and Home's Needs attention when nothing does and today is
  played (48 pt).
- Where it never appears: tab bars, navigation bars, buttons, list rows, chips, toasts, a
  failed load or a page that isn't there (`Empty` reads the title: "Couldn't load", "not
  found", "Coming to the app soon" stay plain), and an `Empty` inside a section or a small card
  (`mascot={false}`). One Rep per screen.
- Sizes: 48 to 240 pt (`repSize` clamps), in steps by place (`RepSize`): 48 to 56 beside a
  line, 88 on onboarding, 96 in an empty state, 112 on a result. Below 48 the face stops
  reading.
- Copy: one short sentence or two, plain UK English, encouraging, never guilt ("Missed a day?
  It happens. Play today and start a fresh streak."). No exclamation marks, no em dashes.
- Motion (`REP_MOTION`), transforms and opacity only on the UI thread, each move under 300 ms
  and ease-out: a 180 ms pop from 0.92 on the feet as Rep appears; `wave` swings its arm about
  the shoulder (three 240 ms moves); `point` nudges its arm (240 ms) and twinkles its sparkles
  (280 ms); `celebrate` hops 10 units (260 ms) with the floor shadow narrowing and the
  sparkles and confetti twinkling; `sad` tilts its head 5 degrees once (220 ms); open eyes
  blink (120 ms). A loop rests 2.6 s between moves (blinks 3.4 s) and stops after four
  rounds, and while its screen is hidden or the app is in the background. Under Reduce Motion
  Rep shows the finished pose and nothing moves. Haptics stay with the event (a finish, a
  best), never with Rep.
