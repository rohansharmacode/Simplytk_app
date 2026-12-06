import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Card, Kicker, SectionHeader } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  EMAIL_MAX_WORDS,
  OUTREACH_INTENT_LABELS,
  OUTREACH_INTENTS,
  SUBJECT_IDEAL_MAX_CHARS,
  type OutreachIntent,
} from '@/lib/outreach';

/**
 * The outreach guide under the site's tool: the evidence every rule comes from, the shape of
 * an email that gets a reply, the ask for each intent, follow-ups, finding the address and
 * the questions students ask. Shown in full, as on the site.
 */

const EVIDENCE: { stat: string; detail: string }[] = [
  {
    stat: '83.7% vs 69.5%',
    detail: `Open rate for subject lines under ${SUBJECT_IDEAL_MAX_CHARS} characters against ones over 70, across 6,337 student emails.`,
  },
  {
    stat: '11.9% vs 1.9%',
    detail: `Reply rate for emails under ${EMAIL_MAX_WORDS} words against 100 to 200 words. Over 200 words, 0.3%.`,
  },
  {
    stat: '+60%',
    detail: 'The lift in replies from one follow-up in a 16.5 million email benchmark. A third email was the peak; a fourth lost replies.',
  },
  {
    stat: '4%',
    detail: 'The share of contacts students wrote to who were recruiters. Directors, managers and founders got the rest, and replied.',
  },
  {
    stat: 'Tue, Wed',
    detail: 'The best days for opens, with midday and late afternoon the best hours. Monday morning and Friday the worst.',
  },
];

const SHAPE: { lead: string; detail: string }[] = [
  {
    lead: `Subject under ${SUBJECT_IDEAL_MAX_CHARS} characters, specific to them.`,
    detail: '“Your Q3 note on gilts”, “Imperial student, quick question”, “Interested in the FX desk”. Never “Internship opportunity” and never your own name.',
  },
  {
    lead: 'Open on something they did.',
    detail:
      'A post, a deal, a talk, a paper, a team move. One sentence on what it was and why it caught you. This is the line that proves the email was written for them, and it is the one thing the model cannot invent, which is why the tool asks you to paste what you found.',
  },
  {
    lead: 'One line on you.',
    detail: 'The strongest single credential from your CV, with a number where there is one. Not your life story.',
  },
  {
    lead: 'One small, specific ask.',
    detail: 'Fifteen minutes on a named topic, with two windows offered. Never a job, never a CV review, never “any advice you have”.',
  },
  {
    lead: 'Your first name, and stop.',
    detail: 'No “I look forward to hearing from you”, no attachment, no links beyond your LinkedIn if you must.',
  },
];

/** What the email asks for, per intent, as the site's guide lists it. */
const INTENT_ASKS: Record<OutreachIntent, string> = {
  coffee_chat:
    'The ask is fifteen minutes on a call about one named topic drawn from their work. Never ask for a job, a referral or a CV review. Offer two concrete windows and say you will fit around them.',
  spring_week:
    'The ask is fifteen minutes to hear how they would approach the firm’s spring week application, or whether they would be willing to flag the application to the recruiting team. Mention the programme by name and that the application is open or opening, never that it has already closed.',
  summer_internship:
    'The ask is fifteen minutes to hear about the team and how they would approach the summer internship application. If the person is senior, ask who on the team would be the right person to speak to about the programme.',
  off_cycle:
    'The ask is whether the team takes off-cycle interns or has unadvertised openings this year, and if so who runs that process. Off-cycle roles are rarely posted, so the email can be more direct about availability (name the months the applicant is free, if the CV or notes give them).',
  graduate_role:
    'The ask is fifteen minutes to hear what the team looks for at graduate level and whether the applicant’s background is a fit, plus the name of the right person for the graduate process. Never ask for a job outright.',
  apprenticeship:
    'The ask is fifteen minutes to hear about the apprenticeship or school leaver route into their team and how applications are read. Keep it plain and unpretentious: the reader may be the first person from the firm the applicant has ever written to.',
  networking:
    'They have already met or spoken. The ask is to keep the thread alive: a thank you that names one specific thing from the conversation, one line on what the applicant did with it, and a light question that invites a reply. No request for a call unless they offered one.',
};

const PARAGRAPHS: { title: string; body: string }[] = [
  {
    title: 'Follow-ups: two, then stop',
    body: 'Most replies to a cold email come from the follow-up, not the first message, because the first one arrived in a busy hour and was never a no. The first follow-up goes three days later as a reply in the same thread, assumes the email was missed rather than ignored, and restates the ask in one line. The second goes a week after the first email, adds one new specific thing (a question about something they did since, a result you have had), and says plainly it is the last. A third follow-up costs replies and goodwill, and the people who ran the numbers say so. Weekends are skipped: a nudge that lands on Saturday is read on Monday under forty others.',
  },
  {
    title: 'Finding the address',
    body: 'Almost every large firm uses one format for everyone and the formats are public: first.last at the banks, first_last at McKinsey, surname first at BCG, initial plus surname at Deloitte UK. The tool keeps the reported formats for the firms students write to most and builds the likely addresses from the person’s name. Treat each one as a guess: search it in quotes, send to one, and if it bounces try the next. The LinkedIn connect note (300 characters, no subject line) is the fallback for anyone you cannot reach by email, and the same rules apply to it.',
  },
  {
    title: 'What this tool deliberately does not do',
    body: 'It does not connect to your inbox, send on your behalf, or run a sequence while you sleep. Sending from your own Gmail or Outlook means the firm sees a real student’s address, the reply lands where you will see it, and nobody has read or send access to your email. It also means you press send on every message, which is the step that stops a placeholder going out. The follow-up queue tells you what is due; you send it.',
  },
];

const FAQS: { q: string; a: string }[] = [
  {
    q: 'Does cold emailing actually work for internships and spring weeks?',
    a: 'Yes, and better than most students expect. Firms fill a large share of early-career places through referrals and direct contact before or alongside the portal, and a student who has had a fifteen-minute call with someone on the team walks into the application with a name on the inside. In Whali’s published study of 6,337 student cold emails, roughly three quarters were opened and the realistic reply rate after follow-ups sat in the mid single digits, which means ten well-aimed emails usually produce a conversation.',
  },
  {
    q: 'Who should I write to?',
    a: 'Not recruiters, who get the most mail and can do the least. For a coffee chat, an analyst or associate one to three years in, ideally from your university: they remember applying and reply most. For a referral or a flag to the recruiting team, a VP or director on the team you want. Founders and partners reply more than people expect because few students write to them.',
  },
  {
    q: 'How do I find their email address?',
    a: 'Most large firms use one format for everyone, and the formats are public. The tool guesses the address from the firm’s reported format and the person’s name; check it by searching the exact address in quotes, and send to one guess rather than several. If it bounces, try the next pattern. LinkedIn’s connect note is the fallback for anyone whose address you cannot find.',
  },
  {
    q: 'Do I attach my CV?',
    a: 'Not to the first email. An attachment from a stranger is the one thing that gets a short email ignored or filtered. Offer it in one line if they reply, and have the version the CV rater scored ready to send.',
  },
  {
    q: 'When should I send it?',
    a: 'Tuesday or Wednesday, around midday or late afternoon UK time. In the student study those days and hours were opened most; Monday mornings and Friday afternoons were opened least. Send the follow-up three days later and the last one a week after the first, both as replies in the original thread.',
  },
  {
    q: 'Does this send the email for me?',
    a: 'No, deliberately. The email opens in your own Gmail, Outlook or mail app with everything filled in, and you press send. The firm sees your address, the reply lands in your inbox, and no mailbox is ever connected to us. Tools that send on your behalf need read and send access to your email; this one needs neither.',
  },
  {
    q: 'How many should I send?',
    a: 'Five to ten a week, each one researched, beats fifty from a template. The study found the single strongest predictor of a reply was length under 100 words with one specific opener, and that is only possible when you have actually looked the person up.',
  },
];

export function OutreachGuide() {
  const palette = usePalette();
  const body = [styles.body, { color: palette.textSecondary }];
  return (
    <>
      <SectionHeader title="The outreach guide" />
      <Text style={body}>
        Every rule the tool holds a draft to comes from published data on student cold emails, not from a template somebody
        liked. The two sources are Whali’s study of 6,337 emails sent by over 200 students between November 2025 and May 2026,
        and Instantly’s benchmark of 16.5 million cold emails. Opens are inflated by mail apps that preload images, so the
        comparisons matter more than the absolute figures.
      </Text>

      <Card style={styles.card}>
        {EVIDENCE.map((item) => (
          <View key={item.stat} style={styles.evidence}>
            <Text style={[styles.stat, Tabular, { color: palette.text }]}>{item.stat}</Text>
            <Text style={[styles.small, { color: palette.textSecondary }]}>{item.detail}</Text>
          </View>
        ))}
      </Card>

      <SectionHeader title="The shape of an email that gets a reply" />
      <Card style={styles.card}>
        {SHAPE.map((step, index) => (
          <View key={step.lead} style={styles.step}>
            <Text style={[styles.number, Tabular, { color: palette.tint }]}>{index + 1}</Text>
            <Text style={[styles.small, styles.flex, { color: palette.textSecondary }]}>
              <Text style={[styles.lead, { color: palette.text }]}>{step.lead}</Text> {step.detail}
            </Text>
          </View>
        ))}
      </Card>

      <SectionHeader title="What to ask for, by intent" />
      {OUTREACH_INTENTS.map((intent) => (
        <Card key={intent} style={styles.card}>
          <Kicker>{OUTREACH_INTENT_LABELS[intent]}</Kicker>
          <Text style={[styles.small, { color: palette.text }]}>{INTENT_ASKS[intent]}</Text>
        </Card>
      ))}

      {PARAGRAPHS.map((paragraph) => (
        <View key={paragraph.title} style={styles.section}>
          <SectionHeader title={paragraph.title} />
          <Text style={body}>{paragraph.body}</Text>
        </View>
      ))}

      <SectionHeader title="Questions students ask" />
      {FAQS.map((faq) => (
        <Card key={faq.q} style={styles.card}>
          <Text accessibilityRole="header" style={[styles.lead, { color: palette.text }]}>
            {faq.q}
          </Text>
          <Text style={[styles.small, { color: palette.textSecondary }]}>{faq.a}</Text>
        </Card>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  card: {
    gap: Spacing.three,
  },
  section: {
    gap: Spacing.three,
  },
  evidence: {
    gap: 2,
  },
  stat: {
    fontSize: 17,
    fontWeight: '800',
  },
  small: {
    fontSize: 14,
    lineHeight: 20,
  },
  step: {
    flexDirection: 'row',
    gap: Spacing.three,
    alignItems: 'flex-start',
  },
  number: {
    fontSize: 15,
    fontWeight: '800',
    minWidth: 14,
  },
  flex: {
    flex: 1,
  },
  lead: {
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 21,
  },
});
