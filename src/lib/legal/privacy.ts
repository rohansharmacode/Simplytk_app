import type { Block, Span } from '@/lib/article';

/**
 * The website's Privacy Policy (simplytk.com/privacy), word for word and in the site's order.
 * Keep it in step with src/routes/privacy.tsx on the site when that page changes.
 */

const EMAIL: Span = { text: 'simplytk.business@gmail.com', url: 'mailto:simplytk.business@gmail.com' };

function lead(label: string, rest: string): Span[] {
  return [{ text: label, bold: true }, ` ${rest}`];
}

export const privacy: { title: string; updated: string; blocks: Block[] } = {
  title: 'Privacy Policy',
  updated: '5 December 2026',
  blocks: [
    {
      type: 'p',
      text: [
        'simplytk helps students prepare for internship and graduate applications: OA practice games, CV tools, application tracking and coaching. This policy explains what personal data we collect, why, and the choices you have. It is written to be read, not skimmed past, so it is short and in plain English. What you and we have agreed to is a separate page: the ',
        { text: 'Terms of Service', path: '/terms' },
        '.',
      ],
    },

    { type: 'h2', text: 'Who we are', id: 'who-we-are' },
    {
      type: 'p',
      text: [
        'simplytk ("we", "us") operates this website at simplytk.com and is the data controller for the personal data described here. For anything privacy related, including questions, complaints or requests about your data, email ',
        EMAIL,
        '.',
      ],
    },

    { type: 'h2', text: 'What we collect', id: 'what-we-collect' },
    {
      type: 'p',
      text: lead(
        'Account details.',
        'Your email address and password (stored by our authentication provider, never readable by us) when you create an account. If you verify a university affiliation, the university email address you verify with and the inferred university name.',
      ),
    },
    {
      type: 'p',
      text: lead(
        'Leaderboard profile.',
        'The username you choose and your game scores. Usernames and scores appear on public leaderboards; your email address never does.',
      ),
    },
    {
      type: 'p',
      text: lead(
        'Documents you upload.',
        'CVs you upload for the CV tools and personal statements you draft or submit for review. These usually contain significant personal information, and we treat them accordingly: they are stored privately, never shown to other users, and only processed to provide the feature you used them with.',
      ),
    },
    {
      type: 'p',
      text: lead(
        'AI tool inputs.',
        'What you send to the AI features (CV rater, personal statement builder, interview prep, practice, study coach, health coach) and the responses, so the tools work and you can revisit results. Questions to the site assistant at /ask are the exception: they are sent to the AI provider to produce the answer and are not saved to your account. We keep only a count of how many you asked, to stop abuse.',
      ),
    },
    {
      type: 'p',
      text: lead(
        'Health coach conversations.',
        'If you use the health coach, the messages you exchange with it. Health information is sensitive, so this feature is opt-in by nature: nothing is collected unless you choose to use it, and you can ask us to delete its history at any time.',
      ),
    },
    {
      type: 'p',
      text: lead(
        'Training log.',
        'If you use the training log, the sets you record: exercise, weight, reps, how hard it felt and the date. This is health data, so it gets the strictest handling we apply to anything: stored against your account alone, never shown to another user, never put on a leaderboard, and deletable in full from the log page itself without asking us.',
      ),
    },
    {
      type: 'p',
      text: lead(
        'Strength board entries.',
        'If you choose to publish to the strength board, the six numbers you enter there plus your username and, when verified, your university. This one is public by design and that is the point of it, so it is deliberately kept apart from your training log: nothing you log is ever read to build the board, publishing is its own decision, and withdrawing removes the entry outright.',
      ),
    },
    {
      type: 'p',
      text: lead(
        'Public profile.',
        'Off unless you turn it on in settings, and available only to students aged 18 and over. When it is on, a page at simplytk.com/u/your-username shows your username, your verified university, the month you joined, the headline you write, and whichever of these you leave switched on: your ranking in the aptitude drills, the band your best CV rating falls in (never the score) and your daily challenge streak. It also shows any links to other accounts you add there, and your LinkedIn if you show it on the leaderboards. It carries a noindex tag, so search engines are asked not to list it. Switching it off takes the page down immediately.',
      ),
    },
    {
      type: 'p',
      text: lead(
        'Date of birth.',
        'Asked once, only if you go to publish a profile, and not stored. We check whether the date puts you at 18 or over and keep only that answer, not the date you entered.',
      ),
    },
    {
      type: 'p',
      text: lead(
        'Application tracking.',
        'The internships you save, application stages you record, study marks you log and deadline alerts you sign up for.',
      ),
    },
    {
      type: 'p',
      text: lead(
        'Flashcards and study time.',
        "The flashcard decks you make and when each card is next due, and, if you are signed in, the focus timer sessions you finish (what you called it, how many minutes, which day) and your daily goal. These are private to your account. A deck becomes readable by anybody with its link only if you turn on its share link, which shows the deck's name and cards and nothing about you, and turning it off ends the link. Notes you paste to draft cards are sent to our AI provider to write the drafts and are not stored.",
      ),
    },
    {
      type: 'p',
      text: lead(
        'WhatsApp coach.',
        'If you connect it, we use your WhatsApp identifier, messages, consent and notification preferences to provide coaching and the alerts you choose. Relevant application and practice data may be included in a coach request. Meta delivers the messages and our AI providers process the context needed to generate replies. You can reply STOP or disconnect in account settings to stop messages.',
      ),
    },
    {
      type: 'p',
      text: lead(
        'Reviews you leave.',
        'If you leave a review, the words you write, the name and context you sign it with, and optionally an email address. The review, the name and the context are public by design and go on the home page; your email address is only so we can reply, and never appears on the site. Ask us and we will take a review down.',
      ),
    },
    {
      type: 'p',
      text: lead(
        'Openings you submit.',
        'If you send us an internship or opening for the tracker, the details of the role and, if you give one, an email address so we can come back to you about it. The role goes on the tracker; you are not named next to it.',
      ),
    },
    {
      type: 'p',
      text: lead(
        'Free editions and downloads.',
        'Some resources, such as the free edition of the Spring Week Playbook, are unlocked with an email address and, if you give one, a first name. We keep them so we can send you the link back to what you unlocked, and so we can tell you once about the full version. Every such email carries a one-click unsubscribe.',
      ),
    },
    {
      type: 'p',
      text: lead(
        'Payments.',
        'Payments are handled by Stripe. Your card details go directly to Stripe and never touch our servers; we receive confirmation of the payment and what it was for. We keep a record of what was bought and when, because tax law requires us to hold sales records for six years. That record survives deleting your account, and it is the one thing here we cannot erase on request.',
      ),
    },
    {
      type: 'p',
      text: lead(
        'Usage analytics.',
        'First party product events such as pages viewed, games played and tools used, stored in our own database. We do not use third party advertising or tracking networks.',
      ),
    },

    { type: 'h2', text: 'Why we collect it', id: 'why-we-collect-it' },
    {
      type: 'p',
      text: 'To provide the features you use (contract), to keep the service secure, rate limited and cheat free on the leaderboards, and to understand which features are worth improving (legitimate interests), and to send you emails you asked for such as deadline alerts and verification codes (consent, withdrawable any time via the unsubscribe link in every email). We do not sell your data, and we do not use it for advertising.',
    },

    { type: 'h2', text: 'Who we share it with', id: 'who-we-share-it-with' },
    {
      type: 'p',
      text: "Only the processors needed to run the service: Supabase (database, authentication and file storage), Stripe (payments), our email delivery provider (transactional emails and alerts, sent from notify.simplytk.com), Meta (WhatsApp delivery, if you use the WhatsApp coach), and AI model providers (currently Google and OpenAI models) that process the text you submit to AI features in order to generate a response. If you choose a live spoken interview, your voice goes to OpenAI for the length of the call so it can run the interviewer's voice and write out your answers; OpenAI does not train on it and keeps it for up to 30 days for abuse checks, and we keep the written-out answers, never the audio. Likely Questions sends the kind of interview, the organisation and the role you type to OpenAI, which searches the web for them; the documents and notes you add are never searched for, only used to write your questions.",
    },
    {
      type: 'p',
      text: "We never post your data publicly except the leaderboard username and scores you chose to compete with, your university's name in aggregated university rankings, and, if you switch one on, the public profile described above.",
    },
    {
      type: 'p',
      text: lead(
        'Where it goes.',
        'Some of those providers are based outside the UK, mainly in the US and the EU, so your data is transferred there when they process it. Where a country has no UK adequacy decision, the transfer runs on the UK approved standard contractual clauses in our contract with that provider. Ask us and we will tell you which provider handles what.',
      ),
    },
    {
      type: 'p',
      text: 'We do not use anything you send to the AI features to train AI models, and we reach those providers through their APIs, whose terms say they do not train on what is sent through them either.',
    },

    { type: 'h2', text: 'Cookies and local storage', id: 'cookies-and-local-storage' },
    {
      type: 'p',
      text: "We use browser local storage to keep you signed in and remember preferences. These are strictly necessary for the site to function. With your OK we also keep a random browser id so our own analytics can count visits; we never share it, and we do not use third party advertising cookies or cross site trackers. The notice in the corner asks once: choose Essential only and no analytics are sent at all. To change your answer, clear this site's data in your browser and the notice comes back.",
    },

    { type: 'h2', text: 'Keeping it safe', id: 'keeping-it-safe' },
    {
      type: 'p',
      text: 'Data is held in Supabase with row level security, so a signed in account can only read its own rows. Documents live in private storage buckets reached through short lived signed links, traffic is encrypted in transit, and access to the production database is limited to the people who run the site. No system is perfect, so if a breach ever puts your data at risk we will report it to the ICO within 72 hours of finding out, and tell you directly if it is likely to be a high risk to you.',
    },

    { type: 'h2', text: 'How long we keep it', id: 'how-long-we-keep-it' },
    {
      type: 'p',
      text: 'For as long as you have an account, so your scores, documents and tracking history stay available to you. Delete your account, or email us asking us to, and we delete the personal data associated with it. Some records outlast that: aggregated statistics that identify nobody (like total games played), sales records tax law makes us keep for six years, and the minimum WhatsApp opt-out record needed to honour a STOP request.',
    },
    {
      type: 'p',
      text: 'WhatsApp coach conversation history is normally removed after 30 days. Message queue content is normally removed after seven days and delivery records after 30 days. Disconnecting removes linked conversation history and queued messages; an opt-out record is retained to honour your choice. Routine cleanup runs on the service schedule.',
    },

    { type: 'h2', text: 'Your rights', id: 'your-rights' },
    {
      type: 'p',
      text: [
        'Under UK GDPR you can ask us for a copy of your data, ask us to correct it, delete it, restrict or object to how we use it, or export it in a portable format. Email ',
        EMAIL,
        ' and we will respond within a month. The steps to delete your whole account, and what is kept afterwards, are on the ',
        { text: 'delete your account', path: '/delete-account' },
        " page. Some data you can delete yourself without waiting on us: the training log has a delete-everything button on its own page, and the strength board has a withdraw button next to your entry. If you are unhappy with how we handle your data, you can complain to the Information Commissioner's Office at ico.org.uk.",
      ],
    },

    { type: 'h2', text: 'Age', id: 'age' },
    {
      type: 'p',
      text: 'simplytk is designed for students aged 16 and over preparing for university and early careers. We do not knowingly collect data from anyone under 16.',
    },

    { type: 'h2', text: 'Changes', id: 'changes' },
    {
      type: 'p',
      text: 'If this policy changes in a way that matters, we will update this page and the date at the top. Significant changes will be flagged on the site.',
    },

    {
      type: 'p',
      text: [
        'Questions about any of this? Email ',
        EMAIL,
        ', read the ',
        { text: 'Terms of Service', path: '/terms' },
        ' or head back to the ',
        { text: 'homepage', path: '/' },
        '.',
      ],
    },
  ],
};
