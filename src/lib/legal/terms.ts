import type { Block, Span } from '@/lib/article';

/**
 * The website's Terms of Service (simplytk.com/terms), word for word and in the site's order,
 * with the site's constants written out. The iOS app shows no prices, so each product price
 * reads as "the price shown at checkout on simplytk.com" and the liability cap is written in
 * words. Keep it in step with src/routes/terms.tsx on the site when that page changes.
 */

const EMAIL: Span = { text: 'simplytk.business@gmail.com', url: 'mailto:simplytk.business@gmail.com' };
const AT_CHECKOUT = 'the price shown at checkout on simplytk.com';

function lead(label: string, rest: string): Span[] {
  return [{ text: label, bold: true }, ` ${rest}`];
}

export const terms: { title: string; updated: string; blocks: Block[] } = {
  title: 'Terms of Service',
  updated: '31 August 2026',
  blocks: [
    {
      type: 'p',
      text: [
        'These terms are the agreement between you and simplytk. They apply when you use the site, whether or not you have an account, and they apply when you buy anything from us. They are short and in plain English on purpose. If you do not agree with them, please do not use the site. How we handle your data is a separate page: the ',
        { text: 'Privacy Policy', path: '/privacy' },
        '.',
      ],
    },

    { type: 'h2', text: 'Who we are', id: 'who-we-are' },
    {
      type: 'p',
      text: [
        'simplytk ("we", "us") operates this website at simplytk.com and provides the tools, content and services on it. Contact us about anything on this page at ',
        EMAIL,
        '.',
      ],
    },

    { type: 'h2', text: 'Your account', id: 'your-account' },
    {
      type: 'p',
      text: 'simplytk is for students aged 16 and over. Give accurate details when you sign up, keep your password to yourself, and tell us if you think someone else is using your account. You are responsible for what happens under it.',
    },
    {
      type: 'p',
      text: 'One account per person. Creating extra accounts to get around daily free allowances, to reappear after a ban, or to enter a leaderboard more than once is not allowed, and we can remove the accounts and any scores that came from them.',
    },

    { type: 'h2', text: 'What the tools are, and what they are not', id: 'what-the-tools-are-and-what-they-are-not' },
    {
      type: 'p',
      text: 'The AI features (CV rater, personal statement builder, cover letters, interview prep, practice, study coach) produce guidance, not professional advice, and not a prediction of what any employer or university will do. Models get things wrong, including confidently. Read what they produce, check anything factual, and never send an application you have not read yourself.',
    },
    {
      type: 'p',
      text: 'Nothing on simplytk is a guarantee of an interview, an offer, a place or a job. We do not act for any of the firms or universities named on the site, and none of them endorse us.',
    },
    {
      type: 'p',
      text: "Deadlines, application windows and firm details in the internship tracker and company pages are gathered from public sources and can be out of date or wrong. Always check the employer's own site before you rely on a date.",
    },
    {
      type: 'p',
      text: 'The health and fitness tools (calculators, training log, health coach) are general information about training and nutrition. They are not medical advice, they are not a diagnosis, and they are not a substitute for a doctor. If you have a health condition, are injured, or are unsure whether an exercise is safe for you, speak to a qualified professional. Never ignore medical advice because of something you read here.',
    },

    { type: 'h2', text: 'Paying us', id: 'paying-us' },
    {
      type: 'p',
      text: 'Some things on simplytk are free and some are paid. Prices are shown on the page before you buy, and any tax that applies is worked out at checkout and shown to you before you confirm. Payments are taken by Stripe; we never see your card details. What we sell today:',
    },
    {
      type: 'p',
      text: lead(
        `CV review (${AT_CHECKOUT}) and personal statement review (${AT_CHECKOUT}).`,
        'A written review by a person, returned to the email address you gave us, on a 72-hour turnaround for CVs and a 72-hour turnaround for personal statements. One review per purchase, on the document you submitted.',
      ),
    },
    {
      type: 'p',
      text: lead(
        `The Spring Week Application Playbook (${AT_CHECKOUT}) and The EFDS Playbook (${AT_CHECKOUT}).`,
        'One-off digital downloads. Your download link is available as soon as the payment clears. Each copy is licensed to you for personal use: you may not share, resell or redistribute it. The free edition of the Spring Week Playbook is read on the site in exchange for an email address and costs nothing.',
      ),
    },
    {
      type: 'p',
      text: lead(
        'The pass (Pass Weekly, Pass Monthly and Pass Yearly).',
        'A subscription to the paid layer of the site: unlimited full-depth runs of the AI tools, unlimited ranked runs and progress analytics on the drills, saved mock interviews and the past paper flashcard decks in full. The playbooks are not part of any plan; a yearly plan started before 15 December 2026 keeps both playbook PDFs for as long as it renews. It renews at the interval and price shown at checkout until you cancel, which you can do at any time from your account page; access then runs to the end of the period already paid for and nothing more is charged. Access starts the moment the first payment clears. A plan is for your own account, is not transferable and has no cash value. Where a first period is discounted (the price of a single run bought in the week before, or a welcome-back discount for a returning subscriber), the discount applies to that period only and the plan renews at the ordinary price shown beside it at checkout.',
      ),
    },
    {
      type: 'p',
      text: lead(
        'A pass paid for by someone else.',
        'An account holder can make a link for another person to pay for their pass. That is a single payment for one period of the plan (7 days of Pass Weekly, 30 days of Pass Monthly or 365 days of Pass Yearly), added to the account the link was made from. It does not renew and nothing further is charged to the payer.',
      ),
    },
    {
      type: 'p',
      text: lead(
        `Single AI credits (${AT_CHECKOUT} for a CV rating or tailoring run, a personal statement review or a cover letter run).`,
        'One extra full-depth run of the CV rater or CV tailor, the personal statement builder or the cover letter tool, added to your account straight away and spent before any quick runs. The CV rater, the personal statement builder and the cover letter tool each give one free run a day (for the cover letter tool, one draft and one review) and have no quick runs: a further rating, review or draft that day needs a credit or a plan. CV ratings are also sold as a pack of 5 for ' +
          AT_CHECKOUT +
          ': each is spent like a single credit and none of them expires. Credits are for your own use, are not transferable and have no cash value.',
      ),
    },
    {
      type: 'p',
      text: lead(
        `Extra ranked runs (${AT_CHECKOUT}, each).`,
        'A free account gets 1 ranked run a day on each drill. One extra ranked run lets one more run that day post to a leaderboard. It is added to your account straight away, is good on any drill, does not expire and is spent only by a run that would otherwise be kept as practice. It is for your own use, is not transferable and has no cash value.',
      ),
    },
    {
      type: 'p',
      text: lead(
        '1:1 coaching and sprints.',
        'Booked and paid through our Calendly booking pages. Sessions run over video at the time you book. You can reschedule or cancel free of charge up to 24 hours before a session using the links in your booking confirmation. Inside 24 hours, and for sessions you do not attend, the session counts as delivered. Unused sessions in a package expire six months after purchase.',
      ),
    },
    {
      type: 'p',
      text: 'If a payment fails, is reversed or is charged back, we can withhold or withdraw whatever it paid for until it is settled.',
    },

    { type: 'h2', text: 'Cancelling and refunds', id: 'cancelling-and-refunds' },
    {
      type: 'p',
      text: 'As a consumer you normally have 14 days to change your mind about something bought online. Because our products are digital and you get them immediately, you are asked to agree at checkout that we can start straight away, and you accept that you lose that 14 day right once we have. That is why the playbooks and AI credits cannot be refunded once the download link or the credit has been issued.',
    },
    {
      type: 'p',
      text: 'For CV and personal statement reviews, email us before we start work and we will refund you in full. After that, if we miss the turnaround we quoted, or the review is not what was described on the page, tell us and we will put it right or refund you.',
    },
    {
      type: 'p',
      text: 'None of this affects your legal rights if what we sold you is faulty, not as described, or not provided with reasonable care and skill.',
    },

    { type: 'h2', text: 'What you upload and post', id: 'what-you-upload-and-post' },
    {
      type: 'p',
      text: 'Your CVs, personal statements, drafts, logs and messages stay yours. You give us permission to store and process them only to run the feature you used them with, which includes sending the text to the AI providers listed in the Privacy Policy. Nothing you upload privately is published, shown to other users or used to advertise us.',
    },
    {
      type: 'p',
      text: 'Some things are public because you chose to make them public: leaderboard usernames and scores, strength board entries, reviews you leave and openings you submit. By posting those you let us display, keep and share them on the site, and you confirm they are yours to post.',
    },
    {
      type: 'p',
      text: "Do not upload or post anything unlawful, abusive, hateful, harassing, obscene, deliberately misleading, or belonging to someone else, and do not upload another person's personal details without their say so. We can remove anything that breaks this, and we do not have to explain a removal in advance.",
    },

    { type: 'h2', text: 'Using the site fairly', id: 'using-the-site-fairly' },
    {
      type: 'p',
      text: "Do not cheat, script, automate or otherwise fake leaderboard or strength board scores. Do not scrape, bulk download or republish our content, tracker data or company pages. Do not resell or share access to anything you bought, try to break, overload or get around the limits, paywalls and rate limits on the site, or probe our security or other people's accounts. Do not use the AI tools to generate anything illegal, harmful or designed to deceive an employer.",
    },
    {
      type: 'p',
      text: 'The community and the chat rooms are part of the service and these rules apply there too, along with the community rules shown beside the feed. Posts and comments are visible to every member, any member can report one, a post reported by several members is hidden until we have read it, and we can remove posts, comments or members without notice. Be decent to other members.',
    },

    { type: 'h2', text: 'Our content', id: 'our-content' },
    {
      type: 'p',
      text: 'The site, its design, copy, games, question banks, frameworks and the Playbook belong to us and are protected by copyright. Use them for your own preparation. Do not copy, republish, sell or use them to build a competing product, and do not use our name or logo to suggest we are involved in something we are not.',
    },

    { type: 'h2', text: 'Availability and changes', id: 'availability-and-changes' },
    {
      type: 'p',
      text: 'We work on simplytk constantly, so features get added, changed and occasionally retired, and the site can go down for maintenance or for reasons outside our control. We do not promise uninterrupted access. If we retire something you have paid for and not yet received, we will refund the part you have not had.',
    },
    {
      type: 'p',
      text: 'We may update these terms. The date at the top changes when we do, and if a change matters we will flag it on the site. Carrying on using simplytk after a change means you accept the updated terms. Anything you have already bought is governed by the terms that were in place when you bought it.',
    },

    { type: 'h2', text: 'Ending it', id: 'ending-it' },
    {
      type: 'p',
      text: 'You can stop using simplytk and delete your account whenever you like. We can suspend or close an account that breaks these terms, that is being used to abuse the tools or other users, or where we are required to. If we close your account for a reason that is not your fault, we will refund anything you have paid for and not received.',
    },

    { type: 'h2', text: 'What we are responsible for', id: 'what-we-are-responsible-for' },
    {
      type: 'p',
      text: "We provide simplytk with reasonable care and skill, and we are responsible for loss we cause you that is a foreseeable result of us breaking these terms. We are not responsible for application outcomes, for decisions you make on the back of our guidance, for deadlines you miss because a third party's information changed, or for loss of profit, opportunity or data where that was not foreseeable.",
    },
    {
      type: 'p',
      text: 'Where the law allows us to limit what we owe you, our total liability to you is capped at the amount you paid us in the 12 months before the problem arose, or 100 pounds sterling if you have not paid us anything.',
    },
    {
      type: 'p',
      text: 'Nothing here limits our liability for death or personal injury caused by our negligence, for fraud, or for anything else the law does not let us limit. If you use simplytk for business rather than as a consumer, the consumer protections above do not apply to you and our liability to you is capped as set out in this section.',
    },

    { type: 'h2', text: 'Law', id: 'law' },
    {
      type: 'p',
      text: 'These terms are governed by the law of England and Wales, and the courts of England and Wales have jurisdiction. If you live elsewhere in the UK you can also bring a claim in your own local courts. If any part of these terms turns out to be unenforceable, the rest still stands.',
    },

    {
      type: 'p',
      text: [
        'Questions about any of this? Email ',
        EMAIL,
        ', read the ',
        { text: 'Privacy Policy', path: '/privacy' },
        ' or head back to the ',
        { text: 'homepage', path: '/' },
        '.',
      ],
    },
  ],
};
