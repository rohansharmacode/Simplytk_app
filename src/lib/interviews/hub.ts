import type { AndroidSymbol, SFSymbol } from 'expo-symbols';

/**
 * The Interviews hub (More > Interviews): every simplytk.com interview page in one list.
 * Most are native screens. The ones the website marks with an AI, or reads from data the
 * app has no route to, open on the website until the site serves the app an endpoint;
 * `web` says why, so the reason is written down once.
 */
export type HubItem = {
  title: string;
  blurb: string;
  /** The page on simplytk.com. */
  path: string;
  icon: { ios: SFSymbol; android: AndroidSymbol };
  /** Why the page stays on the website, when it does. */
  web?: string;
};

export type HubSection = { title: string; items: HubItem[] };

const AI_ROUTE = 'Marked by the website’s AI, which has no app route yet.';

export const INTERVIEW_HUB: HubSection[] = [
  {
    title: 'Consulting cases',
    items: [
      { title: 'Case prep', blurb: 'The six stages, what each firm does and when they open.', path: '/case-prep', icon: { ios: 'briefcase', android: 'work' } },
      { title: 'Case maths', blurb: 'The arithmetic a case asks for out loud, against the clock.', path: '/case-maths', icon: { ios: 'function', android: 'calculate' } },
      { title: 'Case exhibits', blurb: 'A table lands on the desk. Name the so-what.', path: '/case-exhibits', icon: { ios: 'tablecells', android: 'table_chart' } },
      { title: 'Case structure', blurb: 'A case prompt, two minutes, your framework.', path: '/case-structure', icon: { ios: 'list.bullet.indent', android: 'account_tree' } },
      { title: 'Full case interview', blurb: 'Six stages with an AI interviewer and a debrief.', path: '/case-interview', icon: { ios: 'person.wave.2', android: 'record_voice_over' } },
    ],
  },
  {
    title: 'Interview practice',
    items: [
      { title: 'Interview course', blurb: 'Real interview questions, marked by an AI tutor.', path: '/interview-course', icon: { ios: 'list.bullet.rectangle', android: 'quiz' } },
      { title: 'Learn technicals', blurb: 'IB, asset management, FICC and quant technicals in short lessons.', path: '/learn', icon: { ios: 'graduationcap', android: 'school' } },
      { title: 'Firm prep', blurb: 'The questions a firm asks, answered and marked.', path: '/interview-prep', icon: { ios: 'building.columns', android: 'account_balance' } },
      { title: 'HireVue prep', blurb: 'A timed HireVue-style round, one question at a time.', path: '/mock-interview', icon: { ios: 'video', android: 'videocam' } },
      { title: 'Likely questions', blurb: 'The questions you are most likely to face, from your CV and the web.', path: '/likely-questions', icon: { ios: 'questionmark.bubble', android: 'contact_support' } },
      { title: 'AI interviewer', blurb: 'A mock interview built around your CV and the role.', path: '/ai-interviewer', icon: { ios: 'waveform', android: 'graphic_eq' } },
      { title: 'Quant interview', blurb: 'A full quant round: maths, markets and brainteasers.', path: '/quant-interview', icon: { ios: 'chart.line.uptrend.xyaxis', android: 'show_chart' } },
      { title: 'Written answers', blurb: 'Application form answers, scored against what the question tests.', path: '/written-answers', icon: { ios: 'text.alignleft', android: 'notes' } },
      { title: 'Past questions', blurb: 'What students were asked last cycle, by firm and round.', path: '/past-questions', icon: { ios: 'clock.arrow.circlepath', android: 'history' }, web: 'Read from insider reviews, which only the website can read.' },
    ],
  },
  {
    title: 'University interviews',
    items: [
      { title: 'Interview method', blurb: 'Seven steps for a problem you have never seen.', path: '/interview-method', icon: { ios: 'lightbulb', android: 'lightbulb' } },
      { title: 'Engineering practice', blurb: 'Imperial EEE, Aeronautics and Mechanical, marked on reasoning.', path: '/engineering-interview', icon: { ios: 'gearshape.2', android: 'engineering' } },
      { title: 'EFDS practice', blurb: 'Imperial Economics, Finance and Data Science.', path: '/efds-interview', icon: { ios: 'chart.bar', android: 'bar_chart' } },
      { title: 'EFDS mock interview', blurb: 'The whole conversation, spoken or typed, then a report.', path: '/efds-mock', icon: { ios: 'mic', android: 'mic' }, web: AI_ROUTE },
    ],
  },
];
