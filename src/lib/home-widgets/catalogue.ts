import type { Href } from 'expo-router';
import type { AndroidSymbol, SFSymbol } from 'expo-symbols';

/**
 * Every feature the More tab lists, in its order and sections. It is the one list: More draws
 * its rows from it and the Home widget picker offers each feature as a card, so a feature added
 * here shows in both. Pure data, so the layout logic and its tests can use it.
 */

export type FeatureIcon = { ios: SFSymbol; android: AndroidSymbol };

/** Things a row does in place rather than open a screen. The More tab wires them up. */
export type FeatureAction = 'discord' | 'share' | 'browser' | 'sign-out';

export type Feature = {
  /** Stable id, saved in a Home layout. Never rename one: a saved layout would lose the card. */
  id: string;
  label: string;
  /** The one line a shortcut card on Home shows under the label. */
  line: string;
  icon: FeatureIcon;
  /** Pages that sell something. The iOS app sells nothing (App Store billing rules). */
  sells?: boolean;
  /** False for things that make no sense as a Home card (Sign out). */
  pinnable?: boolean;
} & ({ path: string } | { href: Href } | { action: FeatureAction });

export type FeatureSection = { title: string; items: Feature[] };

export const FEATURE_SECTIONS: FeatureSection[] = [
  {
    title: 'Applications',
    items: [
      {
        id: 'applications',
        label: 'My applications',
        line: 'Every application by stage',
        href: '/applications',
        icon: { ios: 'checklist', android: 'checklist' },
      },
      {
        id: 'opening-soon',
        label: 'Opening soon',
        line: 'When each programme should open',
        href: '/opening-soon',
        icon: { ios: 'calendar.badge.clock', android: 'event_upcoming' },
      },
      {
        id: 'live-feed',
        label: 'Live feed',
        line: 'Openings as they are listed',
        href: '/live',
        icon: { ios: 'dot.radiowaves.left.and.right', android: 'sensors' },
      },
      {
        id: 'opportunities',
        label: 'Startup opportunities',
        line: 'Roles and programmes at startups',
        href: '/opportunities',
        icon: { ios: 'lightbulb', android: 'lightbulb' },
      },
      {
        id: 'pre-uni-tracker',
        label: 'Pre-uni tracker',
        line: 'Work experience and summer schools',
        href: '/pre-uni-tracker',
        icon: { ios: 'graduationcap', android: 'school' },
      },
      {
        id: 'submit-opening',
        label: 'Submit an opening',
        line: 'Tell us about a role we missed',
        href: '/submit-opening',
        icon: { ios: 'plus.circle', android: 'add_circle' },
      },
      // The dashboard's tabs.
      {
        id: 'deadlines',
        label: 'Deadlines',
        line: 'Your dates in one list',
        href: '/deadlines',
        icon: { ios: 'calendar.badge.clock', android: 'event' },
      },
      {
        id: 'events',
        label: 'Startups & events',
        line: 'Events you are tracking',
        href: '/applications?kind=event',
        icon: { ios: 'flag', android: 'flag' },
      },
      {
        id: 'my-stats',
        label: 'Stats',
        line: 'How your season is going',
        href: '/my-stats',
        icon: { ios: 'chart.bar.xaxis', android: 'insights' },
      },
      {
        id: 'documents',
        label: 'Documents',
        line: 'CVs and letters in one place',
        href: '/documents',
        icon: { ios: 'doc.on.doc', android: 'folder' },
      },
      {
        id: 'alerts',
        label: 'Alerts',
        line: 'What you get told about',
        href: '/alerts',
        icon: { ios: 'bell.badge', android: 'notifications_active' },
      },
      {
        id: 'outreach-queue',
        label: 'Outreach queue',
        line: 'Emails waiting to go out',
        href: '/outreach?view=queue',
        icon: { ios: 'tray.full', android: 'outbox' },
      },
      {
        id: 'season',
        label: 'Season report',
        line: 'Your year in numbers',
        href: '/season',
        icon: { ios: 'chart.pie', android: 'pie_chart' },
      },
    ],
  },
  {
    title: 'CV and applications',
    items: [
      {
        id: 'cv-rater',
        label: 'CV Rater',
        line: 'A score and fixes for your CV',
        href: '/cv-rater',
        icon: { ios: 'doc.text.magnifyingglass', android: 'description' },
      },
      {
        id: 'cv-template',
        label: 'CV Template',
        line: 'The layout firms expect',
        href: '/cv-template',
        icon: { ios: 'doc.richtext', android: 'article' },
      },
      {
        id: 'cover-letter',
        label: 'Cover Letter AI',
        line: 'Draft and review a letter',
        href: '/cover-letter',
        icon: { ios: 'envelope.open', android: 'drafts' },
      },
      {
        id: 'written-answers',
        label: 'Written Answers',
        line: 'Sharpen application answers',
        href: '/written-answers',
        icon: { ios: 'text.badge.checkmark', android: 'rate_review' },
      },
      {
        id: 'cold-email',
        label: 'Cold Email AI',
        line: 'Write to people at firms',
        href: '/outreach',
        icon: { ios: 'paperplane', android: 'send' },
      },
    ],
  },
  {
    title: 'Interviews',
    items: [
      // Every interview page, university interviews and the case drills included (src/app/interviews).
      {
        id: 'interviews',
        label: 'All interview prep',
        line: 'Every interview page',
        href: '/interviews',
        icon: { ios: 'square.grid.2x2', android: 'apps' },
      },
      {
        id: 'learn',
        label: 'Learn Technicals',
        line: 'Finance and markets basics',
        href: '/learn',
        icon: { ios: 'graduationcap.fill', android: 'school' },
      },
      {
        id: 'course',
        label: 'Interview Course',
        line: 'Module by module',
        href: '/course',
        icon: { ios: 'list.bullet.rectangle', android: 'quiz' },
      },
      {
        id: 'interview-prep',
        label: 'Firm Prep',
        line: 'Questions firm by firm',
        href: '/interview-prep',
        icon: { ios: 'building.columns', android: 'account_balance' },
      },
      {
        id: 'mock-interview',
        label: 'HireVue Prep',
        line: 'Practise a video interview',
        href: '/mock-interview',
        icon: { ios: 'video', android: 'videocam' },
      },
      {
        id: 'ai-interviewer',
        label: 'AI Interviewer',
        line: 'A mock interview that answers back',
        href: '/ai-interviewer',
        icon: { ios: 'bubble.left.and.bubble.right', android: 'forum' },
      },
      {
        id: 'quant-interview',
        label: 'Quant Interviewer',
        line: 'Maths and brainteasers',
        href: '/quant-interview',
        icon: { ios: 'function', android: 'functions' },
      },
      {
        id: 'likely-questions',
        label: 'Likely Questions',
        line: 'What each firm tends to ask',
        href: '/likely-questions',
        icon: { ios: 'questionmark.bubble', android: 'question_answer' },
      },
      {
        id: 'case-prep',
        label: 'Case Prep',
        line: 'Cases step by step',
        href: '/case-prep',
        icon: { ios: 'briefcase', android: 'work' },
      },
      {
        id: 'case-interview',
        label: 'Case Interview',
        line: 'A full case, out loud',
        href: '/case-interview',
        icon: { ios: 'person.2.wave.2', android: 'record_voice_over' },
      },
      {
        id: 'case-structure',
        label: 'Case Structure',
        line: 'Frameworks that hold up',
        href: '/case-structure',
        icon: { ios: 'list.bullet.indent', android: 'account_tree' },
      },
    ],
  },
  {
    title: 'Practice',
    items: [
      {
        id: 'drills',
        label: 'Drills',
        line: 'Online test practice against the clock',
        href: '/drills',
        icon: { ios: 'stopwatch', android: 'timer' },
      },
      {
        id: 'duels',
        label: '1v1 challenge',
        line: 'Race a friend on the same set',
        href: '/duels',
        icon: { ios: 'person.2.wave.2', android: 'sports_kabaddi' },
      },
      {
        id: 'oa-prep',
        label: 'Online assessment prep',
        line: 'Tests firm by firm',
        href: '/oa-prep',
        icon: { ios: 'puzzlepiece', android: 'extension' },
      },
      {
        id: 'practice',
        label: 'Practice questions',
        line: 'Questions with worked answers',
        href: '/practice',
        icon: { ios: 'text.bubble', android: 'forum' },
      },
      {
        id: 'rewards',
        label: 'Rewards',
        line: 'What your points unlock',
        href: '/rewards',
        icon: { ios: 'rosette', android: 'military_tech' },
      },
    ],
  },
  {
    title: 'Universities and study',
    items: [
      {
        id: 'universities',
        label: 'University applications',
        line: 'Courses, tests and interviews',
        href: '/universities',
        icon: { ios: 'building.columns', android: 'account_balance' },
      },
      {
        id: 'academics',
        label: 'Academics',
        line: 'Grades and revision tools',
        href: '/academics',
        icon: { ios: 'graduationcap', android: 'school' },
      },
      {
        id: 'tmua-logic',
        label: 'TMUA Logic and Proof',
        line: 'The logic questions TMUA sets',
        href: '/tmua-logic',
        icon: { ios: 'sum', android: 'calculate' },
      },
      {
        id: 'ps-builder',
        label: 'Personal statement builder',
        line: 'Plan, write and review',
        href: '/ps-builder',
        icon: { ios: 'pencil.line', android: 'edit_note' },
      },
      {
        id: 'study',
        label: 'Study time',
        line: 'Time your study, race friends',
        href: '/study',
        icon: { ios: 'timer', android: 'timer' },
      },
      {
        id: 'study-coach',
        label: 'Study coach',
        line: 'Ask about any topic',
        href: '/study-coach',
        icon: { ios: 'book', android: 'menu_book' },
      },
    ],
  },
  {
    title: 'Mentoring and guides',
    items: [
      {
        id: 'mentoring',
        label: '1:1 mentoring',
        line: 'Time with someone who got in',
        path: '/',
        icon: { ios: 'person.2', android: 'group' },
      },
      {
        id: 'playbook',
        label: 'Spring Week Playbook',
        line: 'The spring week guide',
        href: '/playbook-free',
        icon: { ios: 'book.closed', android: 'auto_stories' },
      },
      {
        id: 'guides',
        label: 'Guides',
        line: 'How each step works',
        href: '/guides',
        icon: { ios: 'book', android: 'menu_book' },
      },
      {
        id: 'resources',
        label: 'Resources',
        line: 'Templates and downloads',
        href: '/resources',
        icon: { ios: 'tray.and.arrow.down', android: 'download' },
      },
      { id: 'pricing', label: 'Pricing', line: 'Plans', path: '/pricing', sells: true, icon: { ios: 'tag', android: 'sell' } },
    ],
  },
  {
    title: 'Health and self-improvement',
    items: [
      {
        id: 'health-fitness',
        label: 'Health & Fitness',
        line: 'Training, food and calculators',
        href: '/health-fitness',
        icon: { ios: 'figure.run', android: 'directions_run' },
      },
      {
        id: 'self-improvement',
        label: 'Self-improvement',
        line: 'Habits, diary and focus',
        href: '/self-improvement',
        icon: { ios: 'sparkles', android: 'auto_awesome' },
      },
    ],
  },
  {
    title: 'App',
    items: [
      // Also where the account can be deleted, which App Review checks for.
      {
        id: 'account',
        label: 'Account settings',
        line: 'Profile, alerts and privacy',
        href: '/account',
        icon: { ios: 'person.crop.circle', android: 'account_circle' },
      },
      {
        // Opens the first-launch questions again, with the last answers ticked.
        id: 'personalise',
        label: 'Personalise your app',
        line: 'Your aims, sectors and Home',
        href: '/welcome',
        pinnable: false,
        icon: { ios: 'slider.horizontal.3', android: 'tune' },
      },
      {
        id: 'explore',
        label: 'Explore everything',
        line: 'Every tool on simplytk',
        href: '/explore',
        icon: { ios: 'square.grid.2x2', android: 'apps' },
      },
      { id: 'contact', label: 'Contact us', line: 'Ask us anything', href: '/contact', icon: { ios: 'envelope', android: 'mail' } },
      {
        id: 'feedback',
        label: 'Report a bug or send feedback',
        line: 'With a screenshot if it helps',
        href: '/feedback',
        icon: { ios: 'ladybug', android: 'bug_report' },
      },
      {
        // The community's server; opens in the Discord app, or the browser without it.
        id: 'discord',
        label: 'Join our Discord',
        line: 'Chat with the community',
        action: 'discord',
        icon: { ios: 'bubble.left.and.bubble.right', android: 'forum' },
      },
      {
        id: 'share',
        label: 'Share simplytk',
        line: 'Send it to a friend',
        action: 'share',
        icon: { ios: 'square.and.arrow.up', android: 'share' },
      },
      {
        id: 'browser',
        label: 'Open simplytk.com in browser',
        line: 'The full website',
        action: 'browser',
        // Safari shows the whole site, checkout included, so iOS leaves this out.
        sells: true,
        icon: { ios: 'safari', android: 'open_in_browser' },
      },
      {
        id: 'leave-a-review',
        label: 'Leave a review',
        line: 'Tell others what you think',
        href: '/leave-a-review',
        icon: { ios: 'star', android: 'star' },
      },
      { id: 'privacy', label: 'Privacy', line: 'How we use your data', href: '/privacy', icon: { ios: 'hand.raised', android: 'privacy_tip' } },
      { id: 'terms', label: 'Terms', line: 'The terms of use', href: '/terms', icon: { ios: 'doc.plaintext', android: 'gavel' } },
      {
        id: 'sign-out',
        label: 'Sign out',
        line: 'Sign out on this phone',
        action: 'sign-out',
        pinnable: false,
        icon: { ios: 'rectangle.portrait.and.arrow.right', android: 'logout' },
      },
    ],
  },
];

/** Whether a feature shows on this platform: the iOS app sells nothing. */
export function featureShown(feature: Pick<Feature, 'sells'>, os: string): boolean {
  return !(feature.sells && os === 'ios');
}
