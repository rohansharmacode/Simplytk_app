// From the website (simplytk-mentor-hub src/lib/ey-style.ts), kept in step with it so the app
// and the site draw and mark the same way.
/**
 * EY-Style Assessment: one sitting in the reported shape of the online
 * assessment EY sends for Discover EY, its first-year insight programme
 * (the one students call the EY spring week), and for its summer
 * internships and placements.
 *
 * What is reported. EY does not publish the assessment. Its UK careers
 * pages say the online stage is skills-led, time-limited, best done in one
 * sitting on a laptop, and made of questions where you choose from options,
 * interpret a table, chart or graph, drag items into position, spot a
 * pattern or apply a set of rules, and record a video response. Candidates
 * who sat it in the cycles up to the April 2026 intake describe a
 * Cappfinity-built strengths assessment and job simulation: workplace
 * scenarios ranked from the thing you would most likely do to the thing you
 * would least likely do, or answered as a single pick; sliders between two
 * statements about how you work; chart and table questions with a
 * calculator allowed and the time recorded; and, in the job simulation,
 * short written replies to a client or manager email and two or three
 * recorded video answers. EY's early careers privacy notice, updated in
 * September 2026, names SHL as the platform for the cycle now open and says
 * each assessment produces a score mapped against set criteria, with video
 * answers scored by people. No first-hand account of that version exists
 * yet, so the shape here is the reported one, and the page says so.
 *
 * What is ours. The firm, the day, every scenario and every slider pair are
 * written by simplytk and copy no published question. The key for the
 * situational items is our judgement, grounded in the eight skills EY says
 * it hires on (we are proactive, we do the right thing, we are curious, we
 * build relationships, we show agility, we think critically, we embrace
 * technology, we are motivated), and it is explained item by item. The
 * sliders have no key anywhere and none here. The numerical block, the
 * scoring, the shape checks and the drill are the Capp-Style Assessment's:
 * this module supplies the banks and the words. See
 * docs/ey-style-assessment.md for the sources and the choices.
 */

import {
  generateCappSession,
  toMostLeastItem,
  toRankItem,
  toSliderItems,
  type CappBanks,
  type CappItem,
  type CappMostLeastItem,
  type CappRankItem,
  type CappScenarioEntry,
  type CappSection,
  type CappSliderItem,
  type CappTrait,
  type CappVariant,
} from "./capp-style";

/** The ranked game key, as the session, the board and the readout know it. */
export const EY_GAME_KEY = "ey_style";

/** The fictional firm the day is set at. Never a real one. */
export const EY_FIRM = "Aldery Nash";

/**
 * The skills EY names on its UK key skills page, in its words. The keys of
 * the situational items are argued from these and nothing else.
 */
export const EY_SKILLS: readonly string[] = [
  "we are proactive",
  "we do the right thing",
  "we are curious",
  "we build relationships",
  "we show agility",
  "we think critically",
  "we embrace technology",
  "we are motivated",
];

/* -------------------------------------------------------------------------
 * The situational bank.
 *
 * A week at Aldery Nash, a professional services firm (audit, tax,
 * consulting), seen by a first year on an insight programme who has been
 * put with an audit team. Nothing needs accounting to answer:
 * the real scenarios are about how you work with people, deadlines and
 * information, not about the work itself. Authored order is scrambled
 * relative to the key on purpose, so an unshuffled item gives nothing away.
 * Every rationale says why the top answer beats the runner up and why the
 * bottom one is last, because those are the comparisons people get wrong.
 * ---------------------------------------------------------------------- */

const RANK_BANK: readonly CappScenarioEntry[] = [
  {
    id: "pulled-onto-the-proposal",
    time: "09:10",
    scenario:
      "The senior on your audit team asks you to drop the stock count preparation you were given for Friday and help on a client proposal that has to go out on Thursday. The count preparation is half done and nobody else has been told.",
    responses: [
      "Say yes, and quietly do both by staying late on Thursday so neither slips.",
      "Say yes, and ask in the same breath what happens to the Friday preparation and who picks it up.",
      "Say you would rather stay on the count preparation, since that is what you were brought in to do.",
      "Say yes, then message the audit manager yourself to say you have been moved so the count preparation is covered.",
      "Ask whether the proposal could use someone else, as you are halfway through a task.",
    ],
    key: ["b", "d", "e", "a", "c"],
    rationale:
      "Saying yes and asking about the handover in one question is agility with the collision made visible, and it leaves the decision with the person who moved you. Telling the audit manager yourself is nearly as good and shows ownership; it just settles the handover on your own before the senior has. Asking for someone else is a fair question that reads as reluctance. Doing both by staying late hides the clash until something slips. Refusing a senior's priority on day one is the one answer that shows none of the skills EY names.",
  },
  {
    id: "the-other-intern-is-behind",
    time: "10:30",
    scenario:
      "You and another intern were given half each of a piece of market research due to the manager on Thursday. It is Tuesday, your half is done, and from what you can see theirs is nowhere near, though they have not said so.",
    responses: [
      "Quietly do their half as well, so the whole piece is ready on Thursday.",
      "Ask them how it is going and offer to take a defined piece of their half.",
      "Tell the manager they are behind, so there are no surprises on Thursday.",
      "Leave it; it is their half and their problem.",
      "Ask them how it is going, offer to take a defined piece, and agree together what to tell the manager about Thursday.",
    ],
    key: ["e", "b", "c", "a", "d"],
    rationale:
      "Asking, offering something specific and agreeing what the manager hears is building a relationship and keeping the right person informed at once. The same offer without the conversation about the manager is nearly as good; it just leaves Thursday to chance. Going to the manager first is honest and goes over a teammate's head before you have spoken to them. Redoing their half in silence hides the problem and costs you Tuesday and Wednesday. Treating a shared deadline as their problem is the one answer that guarantees the miss.",
  },
  {
    id: "first-meeting-half-an-idea",
    time: "11:00",
    scenario:
      "In your first team meeting the manager goes round the table for ideas on cutting the time a client spends on its monthly reporting. You have one half-formed idea from something you read last term.",
    responses: [
      "Say it, labelled as half-formed, and ask what the team thinks.",
      "Stay quiet and listen; it is your first day and the others know the client.",
      "Say it confidently, as if it were a finished proposal.",
      "Ask a question about how the client does the reporting now, then offer the idea if it still holds.",
      "Write it down and email it to the manager after the meeting.",
    ],
    key: ["d", "a", "e", "b", "c"],
    rationale:
      "A question first is curiosity in the open, and the idea lands better once you know whether it fits. Offering it labelled as half-formed is a close second and exactly what a first-day contribution should sound like. Emailing it afterwards is proactive and misses the room. Staying quiet is safe and the manager asked. Presenting a guess as a finished proposal is the one that costs trust when someone asks a second question.",
  },
  {
    id: "three-messages-one-hour",
    time: "14:00",
    scenario:
      "You are compiling a summary your manager needs in an hour. Three messages arrive together: a client asks for a document you could send in two minutes, a colleague at the next desk asks for help with a spreadsheet, and a reminder about a firmwide survey.",
    responses: [
      "Do all three as they come in; you can work fast enough to catch up.",
      "Send the client the document, tell the colleague you will help after the hour, and get back to the summary.",
      "Ignore all three until the summary is sent.",
      "Help the colleague first, since they asked in person.",
      "Message the manager that the summary will be late because of the messages.",
    ],
    key: ["b", "c", "d", "e", "a"],
    rationale:
      "Two minutes for the client, a time for the colleague, and the deadline kept is the whole of good prioritising. Ignoring everything until the summary is sent keeps the deadline and leaves a client waiting an hour over a two-minute task. Helping the colleague first puts their spreadsheet ahead of your own deadline. Telling the manager you will be late over three messages is honest and not a reason. Doing everything as it comes risks the one thing with a deadline and tells nobody.",
  },
  {
    id: "total-does-not-match-appendix",
    time: "14:40",
    scenario:
      "Reading through a slide deck the manager built before it goes to the client at four, you notice the total on one slide does not match the appendix table it is meant to come from. The manager is at their desk.",
    responses: [
      "Fix the slide and say nothing; it is a typo.",
      "Tell the manager now, with the two figures and where each one comes from.",
      "Mention it to another intern first, to check you are right.",
      "Fix the slide and tell the manager you did.",
      "Wait until the manager asks for feedback on the deck.",
    ],
    key: ["b", "d", "c", "a", "e"],
    rationale:
      "The manager owns the deck and knows which figure is right; telling them now with the specifics is thinking critically and doing the right thing in one message. Fixing it and saying so is nearly as good and guesses which figure was wrong. Checking with another intern is caution that spends time the four o'clock deadline does not have. A silent fix changes someone else's work on a guess. Waiting to be asked lets a known break go to a client.",
  },
  {
    id: "friend-asks-about-client",
    time: "19:30",
    scenario:
      "Over dinner a friend from another university, who is applying for a job at a company your team is advising, asks what the firm's work for them involves.",
    responses: [
      "Tell them a little; they are a friend and will not repeat it.",
      "Say you cannot talk about client work, and change the subject.",
      "Point them to a news article about the company and say the firm's view is similar.",
      "Say you cannot say anything, and mention to your manager in the morning that you were asked.",
      "Share the general bits, since most of it is public anyway.",
    ],
    key: ["b", "d", "e", "a", "c"],
    rationale:
      "Refusing cleanly and moving on is the whole answer; doing the right thing here is easy to say and the point is to say it. Refusing and telling your manager is a close second: it is never wrong to mention and turns a dinner into a report. Sharing what you think is public is a guess about what is public. Telling a friend a little is a breach with a reason attached. Hinting at the firm's view through an article is the breach dressed up as discretion.",
  },
  {
    id: "tool-you-have-never-used",
    time: "11:40",
    scenario:
      "The senior asks you to build a pivot table in a data tool you have never opened, for the end of the day. Everyone else on the team uses it daily.",
    responses: [
      "Say you have not used it, ask someone for ten minutes to get started, then do it.",
      "Ask a colleague who knows the tool to build it for you.",
      "Ask the senior to give it to someone who knows the tool.",
      "Say nothing, try, and hand in whatever you have at five.",
      "Spend the afternoon on the tool's tutorials and deliver what you can.",
    ],
    key: ["a", "e", "c", "b", "d"],
    rationale:
      "Ten minutes from someone who knows the tool is the fastest route to a good table and the honest one. Working it out from the tutorials is embracing the technology the slow way and may still deliver. Handing the task back refuses to learn something everyone else uses. Having a colleague build it is their afternoon for your task. Saying nothing and handing in whatever you have at five hides that you were out of your depth until it is too late to help.",
  },
  {
    id: "client-blames-wrong-file",
    time: "15:15",
    scenario:
      "On a call with the client's finance manager, your senior listening, the finance manager says your team sent them the wrong file last week. You know the file was right and that they opened an older version.",
    responses: [
      "Say the file was right and they opened an old version.",
      "Apologise and say you will resend it.",
      "Say you will check and come back within the hour, then confirm the versions with your senior.",
      "Say nothing on the call and tell your senior afterwards.",
      "Ask which file they opened, then walk through the versions with them.",
    ],
    key: ["e", "c", "d", "a", "b"],
    rationale:
      "A question lets the client find the older version themselves, which keeps the relationship and the facts. Checking and coming back is safe, slower, and fine. Saying nothing passes it up without responding to a client who is on the call. Contradicting them flatly is right and lands as blame. Apologising for a mistake the team did not make creates a record the team then has to live with.",
  },
  {
    id: "partner-asks-about-the-portal",
    time: "13:00",
    scenario:
      "At lunch a partner asks the interns what they make of the firm's new client portal app. You tried it yesterday and found two screens slow and the navigation confusing.",
    responses: [
      "Say it is great.",
      "Say it is slow and confusing.",
      "Say what you found, with the two specifics, and ask whether others have seen the same.",
      "Say you have not formed a view yet.",
      "Say nothing and let another intern answer.",
    ],
    key: ["c", "b", "d", "e", "a"],
    rationale:
      "Two specifics and a question is what a partner wants from an intern who tried it: a critical view, offered as a view. The blunt version has the honesty without the specifics. Having no view yet is true of a lot of people and not of you. Letting someone else answer wastes the question. Saying it is great when you found it slow is the one answer that is simply untrue.",
  },
  {
    id: "labels-wrong-at-half-five",
    time: "17:30",
    scenario:
      "It is half past five on your last day with the team. The analysis you promised the manager for tomorrow morning is done, but the chart labels are wrong and fixing them properly will take an hour. You have a train at six for a family event.",
    responses: [
      "Fix the labels now and catch a later train.",
      "Send it as it is; nobody reads chart labels.",
      "Send it now with a note saying exactly what is wrong with the labels and that you will fix them first thing.",
      "Leave it until the morning and fix it then.",
      "Send it now and fix the labels on the train if the connection holds.",
    ],
    key: ["c", "a", "e", "d", "b"],
    rationale:
      "Sending the work with the flaw named and a time for the fix keeps the promise, keeps the manager informed and keeps the train. Staying is motivation at a cost nobody asked you to pay, and a fair second. Fixing it on the train depends on a connection. Leaving it until the morning keeps the fix and loses the night the manager could have used it. Sending known-wrong work in silence is the one choice that spends the trust the week built.",
  },
  // Added November 2026 to double the bank, so a sitting is not a repeat by the second run.
  {
    id: "delivery-centre-wrong-year",
    time: "08:50",
    scenario:
      "Yesterday you asked the firm's delivery centre overseas to extract a client's sales data for the senior. It has come back for the wrong year end, and rereading your request, you see you never said which. The senior needs it by two.",
    responses: [
      "Ask the delivery centre to redo it, since their extract is for the wrong year.",
      "Extract the right year yourself from the client's files, even though it will take most of the morning.",
      "Tell the senior the data will be late because the delivery centre sent the wrong year.",
      "Send the delivery centre a corrected request with an apology, and ask whether two is still possible.",
      "Send a corrected request, say the gap was yours, and tell the senior now when to expect the data.",
    ],
    key: ["e", "d", "b", "a", "c"],
    rationale:
      "Owning the gap in your request, fixing it at once and telling the senior early is what proactive looks like when the mistake is yours. The same request without a word to the senior is nearly as good; she finds out at two if it slips. Doing the extract yourself costs a morning; asking them to redo it blames them for your request. Telling the senior the delivery centre made the mistake is the one answer that is untrue and unfair.",
  },
  {
    id: "help-with-the-reconciliation",
    time: "10:15",
    scenario:
      "At the client's offices, their assistant accountant, friendly all week, asks whether you could help finish the bank reconciliation the audit team is due to test on Thursday. They are short-staffed, and it is spreadsheet work you could do.",
    responses: [
      "Say kindly that you cannot help prepare something the team will test, and tell the senior.",
      "Help; it is only spreadsheet work and it will get the audit moving sooner.",
      "Say you will check with the senior first whether you can help.",
      "Decline without giving a reason, so as not to make it awkward.",
      "Help with the formatting only, and leave the figures to them.",
    ],
    key: ["a", "c", "d", "e", "b"],
    rationale:
      "An auditor cannot test work it helped to prepare, and saying so kindly while telling the senior keeps the relationship and the audit intact. Checking with the senior first reaches the same answer and is a close second; it leaves the accountant hoping for a yes. Declining without a reason is right and cold; formatting only is a smaller version of the same problem. Doing the work to move things along is the one that undermines the test it was meant to speed up.",
  },
  {
    id: "two-sources-disagree",
    time: "11:30",
    scenario:
      "On the day you spend with the tax team, a manager asks you to find out when a new reporting rule for small employers takes effect. The government's guidance page gives one date, and a well-known accounting blog gives a date three months later.",
    responses: [
      "Give the manager the government's date, since it is the official source.",
      "Give the manager the blog's date; it is more recent and the writer is an expert.",
      "Give both dates with their sources, and say which you would rely on and why.",
      "Keep looking until you can explain the difference, however long it takes.",
      "Give the manager whichever date is earlier, to be on the safe side.",
    ],
    key: ["c", "a", "d", "e", "b"],
    rationale:
      "Two sources that disagree is the finding, and setting out both with a view on which to trust is thinking critically in a form the manager can check. The official date alone is probably right and a close second; it hides a conflict the manager may need to know about. Searching on trades a useful answer for a perfect one; the earlier date sounds prudent and hides the conflict too. Taking a blog over the government's guidance is the one that gets the weighting backwards.",
  },
  {
    id: "names-in-the-survey",
    time: "12:40",
    scenario:
      "Shadowing the consulting team, you helped compile a client staff survey that promised respondents anonymity. The client's HR director stops you in the corridor and asks you to email her the raw responses, with names, so she can 'follow up with a few people'.",
    responses: [
      "Send her the responses with the names taken out.",
      "Say you need to check with your manager, then tell the manager what was asked.",
      "Tell her the survey was anonymous, so you cannot send names.",
      "Send them; she is the client and it is her company's survey.",
      "Say you do not have access to the raw responses, to avoid an awkward moment.",
    ],
    key: ["b", "c", "a", "e", "d"],
    rationale:
      "Anonymity promised to staff is the firm's promise, and taking the request to your manager protects the respondents and the relationship. Telling her directly is right on the substance and close behind; it is a refusal to a senior client that your manager should give. Responses without names can still identify people in a small team; claiming no access is a small lie. Sending the names is the one that breaks the promise the whole survey rested on.",
  },
  {
    id: "two-versions-of-the-process",
    time: "13:45",
    scenario:
      "Mapping a client's payments process with the consulting team, you are told by two members of the client's finance team, each quite sure, two different things about who signs off large payments.",
    responses: [
      "Write down the account of the more senior of the two, since she should know.",
      "Record both versions and leave the manager to work out which is right.",
      "Ask one of them which is right, mentioning what the other said.",
      "Record both, ask each for an example that shows it in practice, and flag the gap to the manager.",
      "Ask the manager to raise it with the client's finance director straight away.",
    ],
    key: ["d", "b", "c", "e", "a"],
    rationale:
      "Two confident accounts of one control is a finding, and asking each for an example while flagging the gap is thinking critically without taking sides. Recording both for the manager is honest and close behind; it passes on the puzzle without the evidence that would settle it. Asking one to rule on the other puts a colleague on the spot; going to the finance director escalates a question nobody has checked. Writing down the senior person's version is the one that settles a fact by rank.",
  },
  {
    id: "copied-by-hand-every-monday",
    time: "14:20",
    scenario:
      "Every Monday someone on the audit team copies figures from about forty client statements into a tracker by hand, which takes most of the morning. You think the client's system could export the same figures and a simple lookup could fill most of the tracker.",
    responses: [
      "Build it on a copy, test it against last Monday's figures, and show the senior.",
      "Suggest the idea at the next team meeting and offer to try it.",
      "Swap it into the live tracker this Monday; you are confident it works.",
      "Keep copying by hand like everyone else; the team must have its reasons.",
      "Build it in your own time and send it round the whole team as the new way of doing things.",
    ],
    key: ["a", "b", "e", "d", "c"],
    rationale:
      "Building it on a copy, testing it against known figures and letting the senior decide is embracing technology in a way an audit team can trust. Raising it at the team meeting is a close second, with nothing to show yet. Sending it round the team skips the senior who decides how the work is done; copying by hand keeps losing a morning a week. Swapping it in untested is the one that puts audit evidence at the mercy of a first attempt.",
  },
  {
    id: "training-on-the-client-code",
    time: "15:35",
    scenario:
      "Filling in your first timesheet, you ask the senior where to book the two days of programme training. She says to put the whole week on the audit client's code, since 'the budget has room and it all comes out in the wash'.",
    responses: [
      "Tell the manager that the senior is asking interns to book training to the client.",
      "Book the training to the client's code, with a note on each entry saying what it was.",
      "Ask the programme team which code training goes to, and book it there quietly.",
      "Book it as she says; she knows the budget and how things are done.",
      "Ask the senior whether training belongs on the programme's code, and book it to the right one either way.",
    ],
    key: ["e", "c", "a", "b", "d"],
    rationale:
      "Hours on a client's code are hours the client may pay for, so a plain question and the right code either way does the right thing without a fuss. Asking the programme team gets the code right and is a close second; the senior never learns the advice was wrong. Going to the manager over one remark is a big step; a note on a wrong entry is still a wrong entry. Following the senior because the budget has room is the one that makes her shortcut your record.",
  },
  {
    id: "the-wrong-sam",
    time: "16:45",
    scenario:
      "On the tax team, the senior asks you to email a client's draft tax return to Sam, the client's finance manager. A minute after sending it, you see that autocomplete picked a different Sam, at another company the firm works with.",
    responses: [
      "Ask the wrong Sam to delete it, and leave it there; the mistake is fixed.",
      "Tell the senior now who received it and what was attached, and follow the firm's process.",
      "Try to recall the email and, if that seems to work, carry on.",
      "Recall the email, ask the wrong Sam to delete it, then tell the senior.",
      "Say nothing; the other Sam works with the firm too and is hardly going to misuse a draft return.",
    ],
    key: ["b", "d", "c", "a", "e"],
    rationale:
      "Client data sent to the wrong person is an incident the firm has a process for, and telling the senior at once with the specifics is honest and gets it handled properly. Recalling it and asking for deletion first is well meant and close behind; it acts alone on something the firm may need to record. A recall that seems to work often has not; a quiet deletion request leaves your mistake unrecorded. Saying nothing is the one that decides for the client that their return was safe to share.",
  },
  {
    id: "the-team-is-staying-late",
    time: "17:50",
    scenario:
      "You are shadowing the transactions team in the week a deal is due to sign. At ten to six the manager tells the interns they can go home, though the whole team is staying late.",
    responses: [
      "Stay and read up on the deal, in case someone needs you.",
      "Ask the manager whether you could sit in on the evening's work to see how a deal comes together.",
      "Stay at your desk until the team leaves, so you do not look less committed than they are.",
      "Ask the senior whether there is one specific thing you could take on tonight, and go home if not.",
      "Go home; the manager said you could, and it is their deal.",
    ],
    key: ["d", "e", "a", "b", "c"],
    rationale:
      "One specific offer, and going home if there is nothing, shows motivation without adding to a stretched team's load. Going home because the manager said so is fine and close behind; it misses a chance to be useful on a heavy night. Staying to read is harmless and slides into being seen to stay; asking to sit in for your own learning asks a busy team for attention. Staying only so as not to look less committed is the one that confuses being present with being useful.",
  },
  {
    id: "market-with-no-number",
    time: "18:40",
    scenario:
      "While you are shadowing the strategy team, a manager asks you for a rough estimate, by tomorrow morning, of how many electric bikes are serviced in the UK each year. There is no published figure.",
    responses: [
      "Use the closest published figure, total electric bike sales, as your answer.",
      "Tell the manager that with no published figure there is no reliable answer.",
      "Build it from a few stated assumptions, give a range, and say which assumption matters most.",
      "Ask the manager tonight how they would like you to approach it.",
      "Build it from your own assumptions and give the manager a single number, to keep it simple.",
    ],
    key: ["c", "e", "d", "b", "a"],
    rationale:
      "An estimate from stated assumptions, with a range and the assumption that matters most, is thinking critically in a form the manager can test. A single number from the same assumptions is a close second; it hides how uncertain it is. Asking how to approach it hands the thinking back; saying there is no reliable answer is true of every estimate. Passing off bike sales as servicing is the one answer that looks like a figure and measures something else.",
  },
];

const MOST_LEAST_BANK: readonly CappScenarioEntry[] = [
  {
    id: "buddy-in-meetings",
    time: "09:40",
    scenario:
      "Day two of the programme. Your buddy is in meetings until lunch, you have finished the reading you were given, and nobody has told you what to do next.",
    responses: [
      "Wait at your desk until your buddy is free.",
      "Message your buddy to ask what would be useful, and read the client's latest annual report while you wait.",
      "Go for a long coffee; it is a quiet morning.",
      "Ask the people around you whether anyone needs a hand with something.",
    ],
    key: ["b", "d", "a", "c"],
    rationale:
      "One message and something useful in the meantime is what proactive looks like on day two. Asking the desk is nearly as good and a little more interruption. Waiting is harmless and wastes a morning. A long coffee on a quiet morning is the one that gets noticed.",
  },
  {
    id: "same-name-twice-on-invoice",
    time: "10:50",
    scenario:
      "Going through a client's supplier invoices for the audit file, you notice one approved by the same person who raised it, which the training on Monday said the client's own policy does not allow.",
    responses: [
      "Note the invoice number and raise it with your senior now.",
      "Assume it is fine; the client's controls are the client's business.",
      "Email the client's finance team to ask about it.",
      "Put it in your end-of-week summary for the senior.",
    ],
    key: ["a", "d", "c", "b"],
    rationale:
      "A specific flag to your senior now is the whole job of looking through invoices. The end-of-week summary is the same flag three days late. Writing to the client yourself is the right question through the wrong person. Deciding a control failure is not your business is the one answer an auditor cannot give.",
  },
  {
    id: "managers-figure-is-last-years",
    time: "15:00",
    scenario:
      "In a client meeting your manager quotes the client's revenue as a figure you are fairly sure is last year's; you saw this year's in the file that morning.",
    responses: [
      "Correct them in front of the client.",
      "Pass them a note or a message with the figure you saw and where.",
      "Tell them after the meeting.",
      "Leave it; they probably know better than you.",
    ],
    key: ["b", "c", "a", "d"],
    rationale:
      "A quiet note lets the manager correct it themselves in the room, which is the best outcome for the client and for them. Telling them afterwards is right and lets the client leave with the wrong number. Correcting them out loud fixes the figure and embarrasses the person who has to run the relationship. Leaving a figure you believe is wrong because of who said it is the one answer that is not thinking at all.",
  },
  {
    id: "two-have-not-spoken",
    time: "16:00",
    scenario:
      "In the group exercise, one person has talked for most of the first ten minutes and two of the group have not spoken at all. You have had your say.",
    responses: [
      "Ask the two who have not spoken, by name, what they think.",
      "Talk more yourself to balance things out.",
      "Let it run; the assessors will see what is happening.",
      "Tell the person talking to let the others speak.",
    ],
    key: ["a", "d", "c", "b"],
    rationale:
      "Inviting the quiet two by name brings them in without anyone losing face, which is building a team in a room where that is being watched. Telling the talker to stop is direct and fair and makes it about them. Letting it run leaves the group worse for your having noticed. Adding your own voice to the noise is the one response that makes the problem bigger.",
  },
  {
    id: "forty-pages-by-lunch",
    time: "10:00",
    scenario:
      "The senior asks you to summarise a forty page industry report by lunch. The firm has an approved AI assistant on your laptop, and you know a public chatbot that writes better summaries.",
    responses: [
      "Use the approved assistant for a first pass, then check every claim in the summary against the report.",
      "Read all forty pages and write it yourself, to be safe.",
      "Paste the report into the public chatbot, since the summary will be better.",
      "Use the approved assistant and send its summary as it comes out.",
    ],
    key: ["a", "b", "d", "c"],
    rationale:
      "The approved tool for speed and your own reading for the check is what embracing technology means at a firm with client confidentiality. Reading it all yourself is slower and safe. Sending the tool's output unread puts your name on claims you have not checked. Pasting a client-sensitive report into a public chatbot is a breach, however good the summary.",
  },
  {
    id: "blunt-feedback",
    time: "12:15",
    scenario:
      "Your senior's feedback on your first draft is blunt: twice as long as it needs to be and the emphasis in the wrong place. You spent most of yesterday on it.",
    responses: [
      "Ask which two changes would matter most, and redo it this afternoon.",
      "Start again from a blank page.",
      "Explain why you wrote it the way you did.",
      "Make the changes, and privately decide the senior is harsh.",
    ],
    key: ["a", "b", "d", "c"],
    rationale:
      "One question to turn blunt feedback into two changes, then the work: that is agility, and it is the version seniors remember. Starting from blank is motivated and throws away yesterday. Making the changes with a private verdict on the senior still makes the changes. Explaining why you wrote it that way is the one response that argues instead of fixing.",
  },
  {
    id: "overheard-in-the-lift",
    time: "17:00",
    scenario:
      "In the lift you overhear two seniors discussing possible redundancies at a client. Later a friend on the programme, who is on that client's team, asks what you heard.",
    responses: [
      "Say it is not yours to pass on.",
      "Tell them; they are on the team anyway.",
      "Tell them and ask them to keep it to themselves.",
      "Say you did not hear anything.",
    ],
    key: ["a", "d", "c", "b"],
    rationale:
      "Not yours to pass on is true, kind and complete. Saying you heard nothing keeps the confidence with a small lie. Passing it on with a request for silence is the breach with a bow on it. Passing it on because they are on the team decides on the client's behalf who should know about their redundancies.",
  },
  {
    id: "wrong-year-already-sent",
    time: "16:30",
    scenario:
      "An hour after sending the senior a spreadsheet, you realise one column is pulling last year's figures instead of this year's.",
    responses: [
      "Send a corrected version now, saying which column changed and why.",
      "Wait and see whether they notice.",
      "Fix the file in the shared drive and say nothing.",
      "Mention it in tomorrow's catch-up.",
    ],
    key: ["a", "d", "c", "b"],
    rationale:
      "A corrected file with the change named costs you a minute of embarrassment and the senior nothing. Tomorrow's catch-up is the same honesty a day late, with the senior possibly working from the wrong figures meanwhile. A silent fix in the shared drive leaves whoever downloaded it with the wrong version. Waiting to see if they notice is the one that turns a mistake into a decision.",
  },
  {
    id: "new-tool-mid-week",
    time: "09:00",
    scenario:
      "On Wednesday the team moves its task tracking to a new tool. Half the team grumbles about it over coffee and keeps using the old spreadsheet where they can.",
    responses: [
      "Learn the new tool and share two shortcuts you found with the team.",
      "Keep using the old spreadsheet where you can, like the others.",
      "Join in the grumbling; it is a good way to fit in.",
      "Learn the new tool and keep your head down.",
    ],
    key: ["a", "d", "c", "b"],
    rationale:
      "Learning it and handing on what helped is adaptable and useful to the people grumbling. Learning it quietly is adaptable and keeps it to yourself. Grumbling to fit in is noise and not a choice about the tool. Keeping the old spreadsheet going is the one that makes the change fail for everyone.",
  },
  {
    id: "when-will-the-report-arrive",
    time: "11:20",
    scenario:
      "The client's accountant calls while your manager is out and asks when the final report will arrive. You think it is next Tuesday but you are not certain.",
    responses: [
      "Say you will confirm with the manager and call back today.",
      "Say next Tuesday.",
      "Say you do not know.",
      "Say it will be soon.",
    ],
    key: ["a", "c", "d", "b"],
    rationale:
      "A promise to confirm today is the one thing an intern can commit the firm to. Not knowing is honest and leaves the client with nothing. Soon is a non-answer that sounds like one. Tuesday on a guess commits the firm to a date, and the firm finds out when the client does.",
  },
  // Added November 2026 to double the bank, so a sitting is not a repeat by the second run.
  {
    id: "joined-a-day-late",
    time: "08:30",
    scenario:
      "Another intern, who joined a day late, has been put at the desk next to you and looks lost. Your senior is out until eleven, and you have a task due to her at ten.",
    responses: [
      "Get on with your task; the programme team will look after them.",
      "Spend the hour showing them round, and tell your senior your task will be late.",
      "Give them ten minutes on the basics now, and more once your task is in.",
      "Introduce them to someone nearby with more time, and get back to your task.",
    ],
    key: ["c", "d", "b", "a"],
    rationale:
      "Ten minutes now and more later helps a colleague when it matters and keeps your ten o'clock promise. Introducing them to someone else is kind and close behind; it hands on a welcome you were well placed to give. The whole hour spends a deadline that did not need spending. Leaving them to the programme team is the one that tells a new colleague nobody noticed.",
  },
  {
    id: "a-day-of-ticking",
    time: "09:20",
    scenario:
      "The senior gives you a full day of checking three hundred lines of a lease schedule against the signed leases. The other interns have gone to a client meeting.",
    responses: [
      "Rush through it so you can ask the senior for something more interesting this afternoon.",
      "Ask the senior whether you could join the client meeting instead.",
      "Do it carefully and say nothing; it needs doing.",
      "Ask what the check is for and which mismatches matter, then do it carefully.",
    ],
    key: ["d", "c", "b", "a"],
    rationale:
      "Asking what the check is for turns a dull job into one you can do well; that is curiosity and motivation in one question. Doing it carefully without asking is a close second. Asking to swap reads as the task being beneath you. Rushing it to earn something more interesting is the one that spends the care the task exists for.",
  },
  {
    id: "three-terms-in-the-briefing",
    time: "10:40",
    scenario:
      "In the briefing on a new audit, the manager uses three terms you have never heard and moves on quickly. Everyone else nods.",
    responses: [
      "Ask about each term as it comes up.",
      "Note them, look them up afterwards, and ask the senior about any still unclear.",
      "Nod along; everyone else seems to know them, and you will pick them up over the week.",
      "Ask the manager at the end to explain all three.",
    ],
    key: ["b", "d", "a", "c"],
    rationale:
      "Noting the terms, looking them up and asking the senior about the rest closes the gap the same day without stopping the briefing. Asking the manager at the end is close behind; it spends a manager's time on what a search would answer. Interrupting three times is keen and breaks up the briefing. Nodding along is the one that leaves you working all week on words you never understood.",
  },
  {
    id: "how-long-will-it-take",
    time: "11:50",
    scenario:
      "The senior asks how long you need to check a client's bank accounts against the banks' letters, so she can tell the manager. You have never done it, and it could take two hours or six.",
    responses: [
      "Say you do not know, since you have never done it.",
      "Say two hours, to sound capable, and stay late if it runs over.",
      "Give a range of two to six hours, say what decides it, and firm it up after an hour.",
      "Ask for ten minutes to look at the list, then give her one figure.",
    ],
    key: ["c", "d", "a", "b"],
    rationale:
      "An honest range, what drives it and a promise to firm it up gives the manager something to plan with today. Looking first for ten minutes is sensible and close behind; one figure still hides how unsure it is. Saying you do not know is true and gives the senior nothing to pass on. Promising two hours to sound capable is the one that makes the plan wrong from the start.",
  },
  {
    id: "client-says-your-manager-never-replies",
    time: "12:45",
    scenario:
      "Over a sandwich at the client's offices, their financial controller says, half joking, that your manager 'never replies to emails' and that it is slowing them down.",
    responses: [
      "Say you will mention it to your manager, and do so later.",
      "Defend your manager and explain how busy the team has been with year end this month.",
      "Mention it to the partner next time you see them.",
      "Thank them, ask what they are waiting on, and tell your manager privately.",
    ],
    key: ["d", "a", "b", "c"],
    rationale:
      "Taking the comment seriously, finding out what is stuck and passing it on privately builds relationships on both sides. Promising to mention it is close behind; without specifics your manager hears a complaint, not a list. Defending the manager answers frustration with an excuse. Taking it to the partner is the one that turns a half joke into a complaint behind your manager's back.",
  },
  {
    id: "eating-alone-all-week",
    time: "12:05",
    scenario:
      "As the interns head out to lunch on Wednesday, you notice that one intern on a different stream has eaten alone at their desk every day this week, and nobody has asked them along.",
    responses: [
      "Ask them to come along with you all today.",
      "Leave it; they may well prefer to eat alone.",
      "Suggest to the group that you all ask them tomorrow.",
      "Mention it to the programme team so they can look out for them.",
    ],
    key: ["a", "c", "d", "b"],
    rationale:
      "Asking them yourself, today, is the simplest way to include someone and waits on nobody; that is building relationships in its plainest form. Suggesting the group ask is kind and close behind; it turns a small invitation into a group decision and a day's delay. Going to the programme team makes a lunch into an issue. Assuming they prefer to be alone is the one that lets a week of being left out carry on.",
  },
  {
    id: "bank-statements-still-missing",
    time: "14:50",
    scenario:
      "The client's assistant accountant has missed two dates for sending bank statements the team needs by Friday, apologising each time. The senior has asked you to keep chasing.",
    responses: [
      "Send another polite reminder and wait for the new date.",
      "Send a firmer email and copy in the client's finance director.",
      "Call them, ask what is holding it up, and tell the senior Friday is at risk.",
      "Tell the senior it is still missing and leave the next step to her.",
    ],
    key: ["c", "d", "a", "b"],
    rationale:
      "A call finds out what is in the way, often unlocks part of it, and warns the senior early that Friday is at risk. Handing it back is honest and second; she asked you to own the chase. A third polite reminder repeats what has failed twice. Copying the finance director on your own judgement is the one that goes over someone's head before asking what is wrong.",
  },
  {
    id: "the-recommendation-you-argued-against",
    time: "15:40",
    scenario:
      "The team decides to give the client one recommendation rather than the two options you argued for. The manager asks you to draft the slide setting it out for tomorrow.",
    responses: [
      "Draft it, and add a slide with your two options just in case.",
      "Ask the manager to reopen the decision before you start.",
      "Draft it well and keep your view to yourself from now on.",
      "Draft it as well as you can, and raise any new evidence with the manager.",
    ],
    key: ["d", "c", "b", "a"],
    rationale:
      "Once the team has decided, doing the agreed version well while staying open to new evidence is agility and teamwork in one. Drafting it well and dropping your view is close behind; it gives up the one thing that should reopen a decision, a new fact. Asking to reopen it replays an argument already had. An extra slide with your options is the one that reopens the decision through the back door.",
  },
  {
    id: "by-region-not-by-product",
    time: "16:15",
    scenario:
      "At a quarter past four the manager says the client now wants tomorrow's analysis by region, not by product line as you have built it. The meeting is at ten.",
    responses: [
      "Rebuild everything by region tonight, however late it runs.",
      "Ask which parts matter most for tomorrow, rebuild those first, and say what will be ready.",
      "Point out that the product line version is already finished and suits the client's question better.",
      "Add a regional total to each existing product table, the quickest change.",
    ],
    key: ["b", "a", "d", "c"],
    rationale:
      "Asking what matters most for ten o'clock lets you rebuild the right parts first and promise only what you can deliver; that is agility. Rebuilding everything tonight is motivated and second; it may spend the night on slides nobody needs. A regional total answers a question the client did not ask. Arguing for the version you built is the one that treats the client's change as the problem.",
  },
  {
    id: "photo-for-your-post",
    time: "18:15",
    scenario:
      "On the last evening you want to post about your week on social media. Your favourite photo shows the team at their desks, with a client's name and some figures just readable on a screen behind them.",
    responses: [
      "Use a photo with no screens in it, and check the programme's guidance on posting first.",
      "Post it; the figures are too small for anyone to read properly.",
      "Blur the screen so nothing on it can be read, and post it.",
      "Ask the people in the photo whether they mind, and post it if they agree.",
    ],
    key: ["a", "c", "d", "b"],
    rationale:
      "A client's name on a screen is client information, and another photo plus a check of the guidance does the right thing without losing the post. Blurring the screen is close behind; it skips the guidance and invites the question of what was there. Asking the team deals with their faces, not the client's name. Posting because the figures are hard to read is the one that bets a client's confidentiality on a phone camera.",
  },
];

/* -------------------------------------------------------------------------
 * The behavioural bank.
 *
 * Ten traits in the territory EY's own framework and the candidate
 * accounts describe: change, setbacks, curiosity, initiative, teaming,
 * learning, technology, structure, speaking up and follow-through. Two
 * phrasings each, with the first pole on opposite ends, so agreeing with
 * both is not the same as leaving the slider where it was. Nothing here is
 * scored; the readout says where the two answers on each trait sat.
 * ---------------------------------------------------------------------- */

export const EY_TRAITS: readonly CappTrait[] = [
  {
    key: "change",
    poleA: "Energised by change",
    poleB: "Settled by routine",
    phrasings: [
      {
        left: "A week where the plan changes twice is a good week.",
        right: "A week where the plan holds is a good week.",
        poleSide: "left",
      },
      {
        left: "I do my best work when I know what each day will look like.",
        right: "I do my best work when each day is different from the last.",
        poleSide: "right",
      },
    ],
  },
  {
    key: "setbacks",
    poleA: "Bounces back quickly",
    poleB: "Takes setbacks to heart",
    phrasings: [
      {
        left: "When a piece of work goes badly I have moved on by the next morning.",
        right: "When a piece of work goes badly it stays with me for a while.",
        poleSide: "left",
      },
      {
        left: "A poor result makes me doubt myself for a bit.",
        right: "A poor result tells me what to do differently and not much else.",
        poleSide: "right",
      },
    ],
  },
  {
    key: "curiosity",
    poleA: "Asks why",
    poleB: "Gets on with it",
    phrasings: [
      {
        left: "I want to know why a task is being done before I start it.",
        right: "I would rather start the task and understand the why as I go.",
        poleSide: "left",
      },
      {
        left: "Once I know what is wanted, the reasons behind it can wait.",
        right: "I find it hard to do a task well without knowing what it is for.",
        poleSide: "right",
      },
    ],
  },
  {
    key: "initiative",
    poleA: "Starts without being asked",
    poleB: "Waits for a clear ask",
    phrasings: [
      {
        left: "If I can see something needs doing, I start on it.",
        right: "If I can see something needs doing, I check it is mine to do first.",
        poleSide: "left",
      },
      {
        left: "I prefer to be given a task than to find one.",
        right: "I prefer to find the next task than to be given it.",
        poleSide: "right",
      },
    ],
  },
  {
    key: "teaming",
    poleA: "Works best with others",
    poleB: "Works best alone",
    phrasings: [
      {
        left: "I think better out loud with other people.",
        right: "I think better on my own and bring the result to other people.",
        poleSide: "left",
      },
      {
        left: "Group work usually slows me down.",
        right: "Group work usually gets me further than I would get alone.",
        poleSide: "right",
      },
    ],
  },
  {
    key: "learning",
    poleA: "Learns by asking",
    poleB: "Learns by working it out",
    phrasings: [
      {
        left: "When I am stuck, I ask someone early.",
        right: "When I am stuck, I try for a good while before I ask.",
        poleSide: "left",
      },
      {
        left: "I would rather work something out myself than be shown.",
        right: "I would rather be shown than spend an hour working it out.",
        poleSide: "right",
      },
    ],
  },
  {
    key: "technology",
    poleA: "First to try a new tool",
    poleB: "Sticks with what works",
    phrasings: [
      {
        left: "When a new tool arrives I am the one who tries it first.",
        right: "When a new tool arrives I wait to see whether it sticks.",
        poleSide: "left",
      },
      {
        left: "I keep using the method I know until I have to change.",
        right: "I change to a better method as soon as I find one.",
        poleSide: "right",
      },
    ],
  },
  {
    key: "structure",
    poleA: "Plans first",
    poleB: "Improvises",
    phrasings: [
      {
        left: "I write out the steps before I start a task.",
        right: "I start a task and let the steps emerge.",
        poleSide: "left",
      },
      {
        left: "Too much planning gets in the way of starting.",
        right: "Starting without a plan is how work gets redone.",
        poleSide: "right",
      },
    ],
  },
  {
    key: "voice",
    poleA: "Says it in the room",
    poleB: "Thinks it over first",
    phrasings: [
      {
        left: "If I disagree in a meeting, I say so in the meeting.",
        right: "If I disagree in a meeting, I think about it and raise it afterwards.",
        poleSide: "left",
      },
      {
        left: "I like to have thought a view through before I share it.",
        right: "I share a view as it forms and refine it as I talk.",
        poleSide: "right",
      },
    ],
  },
  {
    key: "finishing",
    poleA: "Finishes what is started",
    poleB: "Moves on when the value is gone",
    phrasings: [
      {
        left: "I finish a task once I have started it, even if its usefulness has faded.",
        right: "I stop a task once it has stopped being useful, even if it is unfinished.",
        poleSide: "left",
      },
      {
        left: "Unfinished work does not bother me if the reason for it has gone.",
        right: "Unfinished work bothers me whatever the reason.",
        poleSide: "right",
      },
    ],
  },
];

/* -------------------------------------------------------------------------
 * Issued banks, the variant, and sessions.
 * ---------------------------------------------------------------------- */

/** The ranked scenarios as issued items, authored order, nothing shuffled. */
export const EY_RANK_BANK: readonly CappRankItem[] = RANK_BANK.map(toRankItem);

/** The most-and-least scenarios as issued items. */
export const EY_MOST_LEAST_BANK: readonly CappMostLeastItem[] =
  MOST_LEAST_BANK.map(toMostLeastItem);

/** Every slider phrasing as an issued item, trait by trait. */
export const EY_SLIDER_BANK: readonly CappSliderItem[] = toSliderItems(EY_TRAITS);

export const EY_BANKS: CappBanks = {
  rank: EY_RANK_BANK,
  mostLeast: EY_MOST_LEAST_BANK,
  traits: EY_TRAITS,
  sliders: EY_SLIDER_BANK,
};

export const EY_VARIANT: CappVariant = {
  game: "ey_style",
  event: "ey_style_game",
  title: "EY-Style Assessment",
  path: "/ey-style-assessment",
  firm: EY_FIRM,
  firmDescription: "a fictional professional services firm",
  span: "over a week",
  modelledOn: "the Discover EY online assessment",
  looksFor: `EY says it hires on eight skills (${EY_SKILLS.join(", ")}), and nobody publishes how a profile is matched to them.`,
  banks: EY_BANKS,
};

/**
 * A full run in the reported order: situational judgement, then the
 * behavioural sliders, then the numerical questions, drawn from the EY
 * banks and the shared numerical generator. A focused run is that section
 * alone at double the count, as for the Capp-Style Assessment.
 */
export function generateEySession(
  rand: () => number = Math.random,
  focus: CappSection | null = null,
  /** The item ids of the player's recent runs, most recent first (see bank-rotation.ts). */
  recent: readonly (readonly string[])[] = [],
): CappItem[] {
  return generateCappSession(rand, focus, EY_BANKS, recent);
}
