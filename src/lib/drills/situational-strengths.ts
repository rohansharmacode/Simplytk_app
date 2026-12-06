/**
 * Situational Strengths: rank four responses to a workplace scenario.
 *
 * This is the format of Cappfinity's Situational Strengths Test (SST) and of
 * the strengths-based situational judgement that sits inside its immersive
 * assessments (reported at HSBC and Deloitte, with Lloyds and NatWest
 * reported as Cappfinity or SHL), and it is close to the situational
 * judgement in SHL's behavioural sections (PwC, KPMG, Standard Chartered)
 * and to the test SHL runs for Deutsche Bank. A short scenario in a work
 * setting is followed by four or five responses, and the candidate ranks
 * them from most to least effective (some versions ask "most like you" or
 * "most and least enjoyable" instead). The scoring keys are never published.
 *
 * What is reported and what is published. Cappfinity describes its
 * behavioural assessments as untimed, and candidate accounts agree that the
 * time taken per question is recorded and feeds the result, so "untimed" does
 * not mean "unhurried". HSBC's immersive assessment blends this kind of item
 * with numerical, verbal and inductive ones; Deutsche Bank's SJT is by SHL.
 * No provider publishes its key or its scoring, which is why the key here is
 * ours and is explained item by item.
 *
 * The bank is hand written by simplytk. Every scenario is somewhere a first
 * year on a spring week or an intern would actually be, and every item has
 * exactly four responses, none of them cartoonish. The intended skill is the
 * ranking between the two plausible answers, not spotting the silly one. The
 * key follows the strengths and values these assessments describe in their
 * own material: ownership, judgement, asking early, honesty, escalating well,
 * working with others, resilience, and doing the right thing when nobody is
 * watching. Where two responses are close the rationale says so.
 *
 * Pure, and rand is injectable, so the server and the page draw the same
 * session from the same seed and a test can reproduce any run. See
 * docs/situational-strengths.md for the sources and the choices.
 */

import { freshestFirst } from "./bank-rotation";

/**
 * Seconds per run. The real test is untimed, so this is a soft cap of our
 * own: one minute a scenario, which is longer than most people take and short
 * enough that the run cannot be left open. The run ends early once every
 * scenario has been ranked or skipped.
 */
export const SITUATIONAL_DURATION = 900;

/** Scenarios drawn from the bank per run. */
export const SITUATIONAL_SESSION_COUNT = 15;

/** Responses per scenario. Every item in the bank has exactly this many. */
export const SITUATIONAL_RESPONSE_COUNT = 4;

/** Points for a ranking that matches the key exactly. */
export const SITUATIONAL_POINTS_PER_ITEM = 10;

/**
 * The most a run can be worth: every scenario ranked exactly as the key.
 * A plausibility cap for the leaderboard rather than a target.
 */
export const SITUATIONAL_MAX_SCORE = SITUATIONAL_SESSION_COUNT * SITUATIONAL_POINTS_PER_ITEM;

/**
 * The largest sum of absolute rank differences a permutation of four items
 * can have against another: the reversed order, 3 + 1 + 1 + 3.
 */
export const SITUATIONAL_MAX_DISTANCE = 8;

/** Separator between response ids in a submitted ranking: "c,a,d,b". */
export const RANKING_SEPARATOR = ",";

/** Response ids, assigned in authored order and fixed before any shuffle. */
export const RESPONSE_IDS: readonly string[] = ["a", "b", "c", "d"];

export interface SituationalResponse {
  /** "a" to "d". Stable across shuffles; the key and the answer use these. */
  id: string;
  text: string;
}

/**
 * One scenario as the server issues it and the page shows it.
 *
 * `responses` is in the order the page displays them, which is shuffled per
 * session. `key` is the ids from most to least effective. `answer` is the
 * same key joined with RANKING_SEPARATOR, the form the client submits, kept
 * so the problem carries its answer as a string like every other drill's.
 */
export interface SituationalItem {
  id: string;
  scenario: string;
  responses: SituationalResponse[];
  key: string[];
  answer: string;
  rationale: string;
}

/** What a bank entry looks like before ids and the answer string are attached. */
interface BankEntry {
  id: string;
  scenario: string;
  /** Authored order, which is deliberately not the key's order. */
  responses: string[];
  /** Most to least effective, as ids into the authored order. */
  key: string[];
  rationale: string;
}

/* -------------------------------------------------------------------------
 * The bank.
 *
 * Authored order is scrambled relative to the key on purpose, so that even
 * an unshuffled item gives nothing away. The rationale is one or two
 * sentences on why the top answer beats the runner up and why the bottom one
 * is last, because those are the two comparisons people get wrong.
 * ---------------------------------------------------------------------- */

const BANK: readonly BankEntry[] = [
  {
    id: "comps-by-five",
    scenario:
      "It is three o'clock on the Wednesday of your spring week. An analyst asked you this morning for a comparables sheet covering twelve companies by five, in time for a call with the associate. You have done five so far and, at this rate, the rest will take you until about seven.",
    responses: [
      "Keep going as fast as you can and send whatever you have at five, with a note saying the rest will follow.",
      "Go to the analyst now, say where you are and how long the rest will take, and ask which companies matter most for the call so those are done first.",
      "Ask another intern to take half of the companies so the sheet is complete by five, and mention the help when you send it.",
      "Say nothing until the sheet is finished, since sending half a piece of work will look worse than sending a complete one at seven.",
    ],
    key: ["b", "a", "c", "d"],
    rationale:
      "Telling the analyst at three, with a number and a question, lets them decide what the call actually needs. Sending what you have at five keeps them informed but decides for them; roping in another intern trades their work for yours without anyone asking; finishing at seven in silence means the call happens without the sheet.",
  },
  {
    id: "tuesday-pack",
    scenario:
      "An analyst messages you: 'Can you pull the usual numbers for the Tuesday pack? Need it by lunch.' You have never seen a Tuesday pack, and the analyst has gone into a meeting for the next hour.",
    responses: [
      "Reply straight away asking what the Tuesday pack is and which numbers go in it, so the answer is waiting when they come out.",
      "Search the shared drive for last week's Tuesday pack, work out from it which numbers are meant, start on those, and confirm your reading with the analyst when they are out.",
      "Wait for the analyst to come out of the meeting and ask them then, using the hour on your other work.",
      "Ask the intern next to you what they think it means and go with their reading.",
    ],
    key: ["b", "a", "c", "d"],
    rationale:
      "Finding last week's pack answers most of the question yourself and still checks the rest, which is asking early without asking everything. A message sent now costs nothing but leaves the hour idle; waiting loses the hour outright; a guess from another intern is still a guess.",
  },
  {
    id: "wrong-year-revenue",
    scenario:
      "Twenty minutes ago you sent an associate the valuation summary they asked for. Rereading your working, you see that one input pulled the wrong year's revenue, which moves the headline figure by around eight per cent. The associate may already have forwarded it.",
    responses: [
      "Fix the input, send a corrected version with a short note saying what changed and why, and ask whether it has gone anywhere it needs recalling from.",
      "Fix the input and send the corrected file with the same subject line and no comment, so the newer version is simply the one they use.",
      "Check whether the associate has forwarded it before saying anything; if they have not, quietly replace it, and if they have, own up.",
      "Go to the associate's desk, explain the error and what the right figure is, and say a corrected file is on its way.",
    ],
    key: ["a", "d", "c", "b"],
    rationale:
      "Both honest answers work. The corrected file with a note that says what changed gives the associate everything in one place, and going to their desk first is nearly as good, slower only in that the fix is not yet in their hands. Making the confession conditional on whether anyone saw the error is hiding it half the time; a silent replacement is hiding it all the time.",
  },
  {
    id: "phone-in-group",
    scenario:
      "In a group case study on your spring week, four of you have forty minutes to prepare a recommendation. One member has spent the first fifteen minutes on their phone and has not started the section they agreed to take. The group is being observed.",
    responses: [
      "Say to them, in front of the group, that their section is not started and ask when it will be done.",
      "Quietly do their section as well as your own so the group's output is complete, and mention it to the observer afterwards.",
      "Ask them directly and without fuss whether they are all right with the section, and offer to split it if they are stuck; move on if they take it up.",
      "Leave it; the observers will see who did what, and your job is your own section.",
    ],
    key: ["c", "a", "b", "d"],
    rationale:
      "The observers are watching how you work with others, not whether the output is complete. A direct, unfussy question gives the person a way back in; calling it out in front of everyone puts the same fact on the table with less grace; doing it for them fixes the output and reports it as a complaint; leaving it assumes the observers will do your job for you.",
  },
  {
    id: "drinks-md",
    scenario:
      "At the evening drinks on the second day you spot a managing director from the team you most want to join. She is in conversation with two other spring week students, and has been for a few minutes.",
    responses: [
      "Join the group, listen for a moment, and add to the conversation when there is a natural opening, with a question about her work rather than about the programme.",
      "Wait until she is on her own and then introduce yourself, so you get a proper conversation instead of a shared one.",
      "Walk up, introduce yourself with your name and university, and ask whether she has any advice for getting a place in her team.",
      "Talk to the analysts and associates nearby instead; a managing director will not remember a spring week student anyway.",
    ],
    key: ["a", "c", "b", "d"],
    rationale:
      "Joining a conversation and adding something is what these evenings are for; the students already talking to her are not competition. An introduction that goes straight to 'how do I get in' is fine and forgettable. Waiting for her to be alone often means waiting all evening. Analysts are worth talking to, but avoiding a senior person because she might not remember you is the wrong reason.",
  },
  {
    id: "printer-term-sheet",
    scenario:
      "Collecting your own printout, you find a term sheet on the printer for a live transaction from a team on another floor. It is marked confidential and has a partner's name on the cover. Nobody is around.",
    responses: [
      "Leave it where it is; it is not yours, and whoever printed it will come back for it.",
      "Pick it up without reading it, take it to the named partner's assistant or the team's floor, and say where you found it.",
      "Read enough of it to see which team it belongs to, then email them to say it is on the printer.",
      "Take it to your own analyst and ask what you should do with it.",
    ],
    key: ["b", "d", "a", "c"],
    rationale:
      "A confidential document on a shared printer is the risk, and getting it back to its owner without reading it removes the risk. Asking your analyst is a reasonable second, though it takes the document through another pair of hands. Leaving it there leaves the risk exactly where it was. Reading it to find the owner is the one thing the cover tells you not to do.",
  },
  {
    id: "skip-the-signoff",
    scenario:
      "An associate asks you to email a draft pitch book to a client this afternoon. The process guide says drafts to clients need sign-off from a supervising VP first. The associate says the VP is travelling and to 'just send it, we will log the approval later'.",
    responses: [
      "Send it as asked; the associate is senior to you and has taken responsibility for the decision.",
      "Say you are not comfortable sending it without the sign-off, and offer to email the VP now for a quick approval, or for the associate to send it from their own account.",
      "Send it, but copy the VP so there is a record that they were informed.",
      "Decline, and report the associate to compliance.",
    ],
    key: ["b", "d", "c", "a"],
    rationale:
      "Not sending it is the point; how you decline is the skill. Offering the VP route, or letting the associate send it themselves, solves their problem without breaking the process. Going straight to compliance keeps you clean but skips the conversation that usually fixes it. Copying the VP after the fact does not make an unapproved email approved. Sending because you were told to is what the process guide exists to prevent.",
  },
  {
    id: "client-quick-one",
    scenario:
      "A client has replied to an email thread you were copied on, asking a factual question about a figure in the pack your analyst sent. Your analyst is in a meeting for two hours, and the client's message says 'quick one, whoever is around'.",
    responses: [
      "Reply with the answer, since you know the figure and the client asked whoever is around.",
      "Reply to the client to say the analyst is in a meeting and will come back to them this afternoon, and message the analyst so they know.",
      "Message the analyst with the question and a suggested answer, so they can reply the moment they are out.",
      "Do nothing; you were only copied.",
    ],
    key: ["c", "b", "a", "d"],
    rationale:
      "You were copied in, not asked to speak for the team, so the analyst answers the client; your job is to make that fast by having the answer ready. A holding reply is polite but commits the analyst to a time you did not check. Answering yourself may well be right, and is still a client communication nobody approved. Doing nothing leaves a client waiting two hours when a minute of your time would have prepared the answer.",
  },
  {
    id: "two-end-of-days",
    scenario:
      "Your analyst asked you this morning for a set of charts by end of day. At two o'clock an associate from the same team asks you to update a data table, also by end of day. Doing both properly will take you until about eight.",
    responses: [
      "Do the associate's task first, since they are more senior, and tell the analyst the charts will be late.",
      "Tell the associate you have the charts due for the analyst today, ask which of the two should come first, and let them sort it out between them if needed.",
      "Do both and stay until eight; a spring week is meant to be demanding.",
      "Do the analyst's task first because it was asked first, and start the table when the charts are done.",
    ],
    key: ["b", "a", "d", "c"],
    rationale:
      "Two people who sit ten feet apart can resolve this in a minute if they know about it, and only you know. Choosing by seniority and telling the loser is at least honest about the conflict. First come first served in silence leaves the associate finding out at six. Staying until eight solves it with your evening, and nobody learns that the desk gave one intern more than a day's work.",
  },
  {
    id: "presenter-ill",
    scenario:
      "Your group's presenter has gone home ill an hour before you present your recommendation to a panel. The others look at you. You know the analysis well but have not rehearsed the presentation and have never seen the final slides.",
    responses: [
      "Say you will do it, spend the hour going through the slides with the group so you know the story, and agree who takes questions on which section.",
      "Suggest the group asks the panel to postpone until the presenter is back, since the panel will want the best version.",
      "Say you will do it, and use the hour on your own reading the slides so you can deliver them fluently.",
      "Suggest that everyone presents a section, so nobody has to carry slides they have not seen.",
    ],
    key: ["a", "d", "c", "b"],
    rationale:
      "Stepping up and using the hour with the group beats stepping up and using it alone: the people who built the slides are the fastest way into them. Splitting the sections is a fair alternative, and weaker only because it hands back a decision the group has already made by looking at you. Asking to postpone treats a normal setback as a reason not to deliver.",
  },
  {
    id: "free-at-half-two",
    scenario:
      "It is half past two and you have finished everything you were given for the day. Your analyst is heads-down on a model and has not looked up in an hour.",
    responses: [
      "Send the analyst a short message saying you are free and asking whether there is anything they would like taken off their plate, then read up on the deal while you wait.",
      "Interrupt the analyst at their desk to ask for more work.",
      "Use the afternoon to go through the training materials on your own; the analyst will ask when they need you.",
      "Ask around the desk, in person, whether anyone has something you could pick up.",
    ],
    key: ["a", "d", "c", "b"],
    rationale:
      "Saying you are free without breaking someone's concentration is the whole trick: a message they read when they surface, and something useful in the meantime. Asking the wider desk is good too, though your analyst would usually rather know first. Studying on your own is fine, but nobody knows you had capacity. Interrupting the model to ask for work costs the analyst more than the work is worth.",
  },
  {
    id: "sloppy-in-huddle",
    scenario:
      "In the team's morning huddle the associate says, in front of the desk, that the slides you produced yesterday were 'sloppy' and had to be redone. You had checked them, and you think two of the changes were matters of taste rather than errors.",
    responses: [
      "Say nothing in the huddle, then ask the associate afterwards to walk you through what they changed so you get it right next time.",
      "Say in the huddle that you checked the slides and that some of the changes were preferences, not errors.",
      "Say nothing and resolve to be more careful; the huddle is not the place, and arguing will not help.",
      "Say nothing in the huddle, and mention to your analyst later that you felt the comment was unfair.",
    ],
    key: ["a", "c", "d", "b"],
    rationale:
      "Feedback in public is uncomfortable and still feedback; asking for the detail afterwards turns it into something you can use, and the taste-versus-error question answers itself once you see the changes. Keeping your head down is not wrong, just passive. Taking it to the analyst as a grievance skips the person who could actually explain. Pushing back in the huddle wins nothing even if you are right.",
  },
  {
    id: "compliance-quiz",
    scenario:
      "Every spring week student has to pass an online compliance module by Friday. Another student, who is behind, asks you to send them your answers so they can get through it quickly.",
    responses: [
      "Send the answers; it is a formality, and everyone is expected to pass.",
      "Say no, and offer to sit with them for twenty minutes at lunch so they get through it themselves.",
      "Say no, and tell the programme coordinator that they asked.",
      "Say you would rather not, and leave it at that.",
    ],
    key: ["b", "d", "c", "a"],
    rationale:
      "The module is a test of whether you do the right thing when nobody is checking, which is the point of compliance training. Refusing and helping is the best version of no; refusing plainly is fine. Reporting a friend for asking, before they have done anything, is out of proportion. Sending the answers is the one option that would end a spring week if it came out.",
  },
  {
    id: "last-years-inputs",
    scenario:
      "You are populating charts from an analyst's model and notice that the input sheet uses last year's market data, not this year's, which the deck's headline figure depends on. The analyst built the model and is preparing for a client meeting in the morning.",
    responses: [
      "Update the input yourself with this year's data so the charts are right, and mention it when you send them.",
      "Tell the analyst now, with the cell reference and where you found this year's figure, and ask whether they want you to update it.",
      "Use the figures as they are; the analyst knows the model and presumably chose the data deliberately.",
      "Make a note to mention it after the client meeting, when the analyst is less busy.",
    ],
    key: ["b", "a", "d", "c"],
    rationale:
      "Raising it now, with the specific cell and the source, costs the analyst ten seconds and might save the meeting. Changing their model on your own initiative gets the right number in but alters someone else's work without telling them first. Waiting until after the meeting is the one time the information is useless. Assuming they meant it is the assumption that ends up in a client deck.",
  },
  {
    id: "accent-at-lunch",
    scenario:
      "At lunch with a few analysts and interns, one analyst does an impression of a colleague's accent and the table laughs. The colleague is not there. You thought it was unkind.",
    responses: [
      "Laugh along; it was a joke among colleagues, and you are the most junior person at the table.",
      "Do not laugh, and let it pass or change the subject; if it happens again, mention it to your buddy or the programme team.",
      "Say at the table, calmly, that you did not think that was fair.",
      "Report the analyst to HR that afternoon.",
    ],
    key: ["c", "b", "d", "a"],
    rationale:
      "Saying calmly that it was not fair is what firms say they want and what most people find hardest, so it ranks first, and not laughing plus raising it if it recurs is a close second rather than a failure. Going to HR over one joke, before anyone has said anything to the analyst, skips the proportionate steps. Laughing along because you are junior is the answer the culture questions are designed to catch.",
  },
  {
    id: "margin-in-meeting",
    scenario:
      "In a team meeting the VP turns to you and asks what the sector's average EBITDA margin is, because you built the comparables sheet. You do not remember the figure.",
    responses: [
      "Give your best estimate confidently and correct it later if needed.",
      "Say you do not have it to hand, that it is in the sheet, and that you will send it round straight after the meeting.",
      "Say you are not sure, and leave it there.",
      "Open the sheet on your laptop and take a minute to find it while the meeting waits.",
    ],
    key: ["b", "d", "c", "a"],
    rationale:
      "Not knowing a number is fine; inventing one is not. Saying where it is and when they will have it keeps the meeting moving and keeps you reliable. Looking it up on the spot is acceptable if it takes seconds and a problem if it takes a minute. 'Not sure' with nothing after it leaves the VP with a gap. A confident guess is worst because it might reach a client before you correct it.",
  },
  {
    id: "unfamiliar-terminal",
    scenario:
      "An analyst asks you to pull five years of share price data for a list of companies from a data terminal you have never used. They are busy and it is due in an hour.",
    responses: [
      "Ask the analyst to show you the export, which will take them five minutes and save you forty.",
      "Find the firm's quick-start guide, try the export yourself, and go to the analyst only if you are still stuck after fifteen minutes.",
      "Ask another intern who used the terminal yesterday to show you.",
      "Pull the prices from a free website instead, since the numbers are public anyway.",
    ],
    key: ["b", "c", "a", "d"],
    rationale:
      "Trying first with a time limit, then asking, shows you can learn a tool without making your problem someone else's, and another intern who used it yesterday is nearly as good and cheaper than the analyst's time. Asking the analyst straight away is not wrong, just the option that spends the scarcest resource first. Prices from a different source may not match what the desk uses, and the analyst did not ask for them.",
  },
  {
    id: "friend-at-rival",
    scenario:
      "A friend from university, interning at another bank, asks over dinner what deal you have been working on this week. It is not public, and you have signed a confidentiality agreement.",
    responses: [
      "Tell them; they are a friend and are bound by the same kind of agreement at their own firm.",
      "Say you cannot talk about specifics, and talk about the kind of work instead.",
      "Describe the deal without naming the companies, which keeps the confidential part confidential.",
      "Change the subject without explaining why.",
    ],
    key: ["b", "d", "c", "a"],
    rationale:
      "The agreement is not about names, it is about the information, and a description without names is often enough to identify a deal. Saying you cannot discuss it is normal and no friend will mind. Changing the subject works but leaves them guessing. Telling a friend at a competitor is the same disclosure whatever their own agreement says.",
  },
  {
    id: "train-cancelled",
    scenario:
      "Your train is cancelled and you will be around forty minutes late for the first session of the day, which the programme coordinator is running.",
    responses: [
      "Message the coordinator now with the reason and your expected arrival, then join quietly when you get there.",
      "Get there as fast as you can and apologise in person; a message now will not change your arrival time.",
      "Message a fellow spring week student and ask them to let the coordinator know.",
      "Message the coordinator when you arrive at the office station, so the time you give is accurate.",
    ],
    key: ["a", "d", "c", "b"],
    rationale:
      "The coordinator wants to know now, not accurately later: an estimate they can plan around beats a precise time that arrives after the session has started. Passing the message through another student is second-hand but better than nothing. Turning up late with an apology, when a message was possible, reads as not thinking about the people waiting.",
  },
  {
    id: "misdirected-salaries",
    scenario:
      "An email lands in your inbox from HR with an attachment listing the salaries of the analysts on your floor. It was clearly meant for someone with a similar name.",
    responses: [
      "Delete it and say nothing, so that nobody is embarrassed.",
      "Reply to the sender to say it reached you by mistake, delete it without opening the attachment, and mention it to nobody else.",
      "Open the attachment to confirm what it is before deciding what to do.",
      "Forward it to the person you think it was meant for.",
    ],
    key: ["b", "a", "d", "c"],
    rationale:
      "The sender needs to know their email went astray, because you may not be the only wrong recipient. Deleting it quietly protects the data but leaves HR unaware of the leak. Forwarding it sends salary data to someone on the strength of a guess. Opening it to check is the one action that turns a misdirected email into you having read the salaries.",
  },
  {
    id: "appendix-or-research",
    scenario:
      "You have two things on your list: reformatting a forty page appendix to the house style, which the associate needs by tomorrow morning, and a piece of research on a sector you find fascinating, which your analyst wants by Friday. It is Wednesday afternoon, and you can only get one done today.",
    responses: [
      "Do the research first while you are fresh, and do the formatting tomorrow morning before the associate needs it.",
      "Do the formatting today, and stay late to make a start on the research as well.",
      "Do the formatting today, and tell the analyst you will have the research on Friday as agreed.",
      "Ask the associate whether the formatting can wait until Friday so you can do the research properly.",
    ],
    key: ["c", "b", "d", "a"],
    rationale:
      "The one due first is the one to do first, and saying so to the analyst costs nothing and stops them wondering. Staying late to start both is not wrong, just unnecessary when the research is not due until Friday. Asking the associate to move their deadline so you can do the more interesting job puts your preference ahead of their need. Leaving the formatting for the morning it is due is how a morning deadline becomes a missed one.",
  },
  {
    id: "buddy-cancelled",
    scenario:
      "You were assigned a buddy for the spring week who was meant to check in with you daily. They have cancelled twice, saying they are busy, and it is Wednesday. You have questions about the team that nobody else has answered.",
    responses: [
      "Email the programme coordinator to say your buddy has not been available and ask to be reassigned.",
      "Message the buddy to say you understand they are busy, and ask for fifteen minutes at a time that suits them, with your two or three questions written down.",
      "Stop chasing; they clearly do not have time, and the questions can wait until you are back at university.",
      "Ask an analyst on the desk your questions instead.",
    ],
    key: ["b", "d", "a", "c"],
    rationale:
      "A busy buddy is more likely to say yes to a short, specific ask than to a standing daily check-in. Taking the questions to someone else on the desk is resourceful and ranks lower only because the buddy was assigned for a reason. Asking to be reassigned after two cancellations escalates before you have made it easy for them. Giving up on the questions is giving up on the reason you are there.",
  },
  {
    id: "talked-over",
    scenario:
      "In a group exercise one member has taken charge and is pushing the group towards a recommendation that you think misreads the case data. When you raised a point earlier they talked over it. Twelve minutes remain.",
    responses: [
      "Let it go; the group has a direction, and changing it now will look disruptive to the observers.",
      "Say clearly, once, that you think the data points the other way, with the figure that shows it, and ask the group which way they want to go.",
      "Raise it with the observer after the exercise so they know you disagreed.",
      "Keep repeating your point until the group listens.",
    ],
    key: ["b", "a", "c", "d"],
    rationale:
      "Making the point once, with the number, and putting the choice to the group is what the observers are looking for: disagreeing without folding or fighting. Letting it go is a real choice when time is short, though it leaves a misreading in the recommendation. Telling the observer afterwards is about your assessment, not the group's answer. Repeating yourself until the group gives in is the behaviour you disliked in the other person.",
  },
  {
    id: "client-stock-tip",
    scenario:
      "At a client coffee morning your desk is hosting, a client asks you, as 'someone young who probably has views', whether they should buy shares in a well-known technology company.",
    responses: [
      "Give your honest view; it is a coffee morning, and the client wants a conversation, not advice.",
      "Say with a smile that you are a spring week student and not allowed to give investment views, and ask what they make of the company.",
      "Say you do not follow the company.",
      "Ask your analyst, who is nearby, to answer for you.",
    ],
    key: ["b", "d", "c", "a"],
    rationale:
      "Investment views to clients are regulated, and a spring week student giving one, however casually, puts the firm at risk. Declining lightly and turning the question round keeps the conversation going. Bringing in the analyst is safe and a little clumsy. Saying you do not follow the company avoids the question but reads as a dodge. An honest view is the one answer that could become a complaint.",
  },
  {
    id: "last-years-profile",
    scenario:
      "You have been asked to write a one page profile of a company for a pitch. You find last year's profile of the same company on the shared drive, written by an analyst who has since left. About two thirds of it is still accurate.",
    responses: [
      "Reuse it, updating the figures and anything that has changed, and tell the analyst you started from last year's version.",
      "Write it from scratch so the work is your own.",
      "Reuse it with the figures updated and present it as your own work; that is what the drive is for.",
      "Ask the analyst whether they want it started from the old version or written fresh.",
    ],
    key: ["a", "d", "b", "c"],
    rationale:
      "The drive exists so work is not redone, and telling the analyst where you started is what makes reuse honest rather than passing off. Asking first is fine and a little slow for a question with an obvious answer. Starting from scratch spends a day proving a point nobody asked you to prove. Presenting a previous analyst's writing as your own is the one option that would matter if anyone checked.",
  },
  {
    id: "acquisition-growth",
    scenario:
      "Your analyst asked you to compare two companies on revenue growth over three years. You have done it, and you think the comparison is misleading, because one company made a large acquisition in year two that accounts for most of its growth.",
    responses: [
      "Send the comparison as asked, since the analyst decides what goes in the deck.",
      "Send the comparison as asked, with a line noting the acquisition and an offer to build an organic growth version if they want it.",
      "Replace the comparison with an organic growth version, since that is the fair one.",
      "Build both versions and send them, and let the analyst choose.",
    ],
    key: ["b", "d", "a", "c"],
    rationale:
      "Doing what was asked and flagging what you saw, with an offer, respects the analyst's ownership of the deck and gives them the judgement you formed. Sending both versions unasked is generous with your time and makes the analyst do the sorting. Sending only what was asked withholds something they would want to know. Replacing their request with your version, however fair it is, is deciding for them.",
  },
  {
    id: "md-in-the-lift",
    scenario:
      "A managing director you have not met gets into the lift with you and asks how the week is going and what you have learned so far.",
    responses: [
      "Give a short, specific answer about something you worked on and what surprised you, and ask her one question about her team.",
      "Say it is going well and thank her for the opportunity.",
      "Give a full account of everything you have done so far.",
      "Say the week is going well, and that you are hoping to be converted to a summer internship.",
    ],
    key: ["a", "b", "d", "c"],
    rationale:
      "One specific thing and a question back is the whole answer; the lift ride is short, and she will remember the person who said something concrete. Polite and brief is fine and forgettable. Mentioning the summer internship is not wrong but makes the exchange about what you want from her. A full account is the one thing a lift conversation cannot hold.",
  },
  {
    id: "the-intern-sent-it",
    scenario:
      "You overhear an associate telling your analyst that the wrong version of a document went to a client 'because the intern sent it'. You did not send it; another intern on the desk did, and you think it was an honest slip.",
    responses: [
      "Say nothing; the other intern should own up, and getting involved will look like shifting blame.",
      "Tell your analyst, privately, that you did not send the document and that you think it was a slip by someone else on the desk, without naming them.",
      "Tell your analyst, privately, that it was not you and that you believe it was the other intern, and suggest they talk to them.",
      "Go to the other intern, tell them what you heard, and ask them to clear it up with the analyst today.",
    ],
    key: ["d", "c", "b", "a"],
    rationale:
      "Giving the person who made the slip the chance to own it, today, fixes the record without you becoming the accuser, and you can go to the analyst yourself if they do not. Correcting the record yourself and naming them is honest and a little quick. Correcting it without saying who leaves the analyst with a mystery. Letting a wrong account stand because correcting it might look bad is how it becomes your reputation.",
  },
  {
    id: "laptop-froze",
    scenario:
      "Half an hour before your deadline your laptop freezes, and you lose forty minutes of unsaved work on a spreadsheet. The analyst who asked for it is at their desk.",
    responses: [
      "Tell the analyst now what has happened and what you can have ready by the deadline, then rebuild the most important part first.",
      "Rebuild it as fast as you can and say nothing unless you miss the deadline.",
      "Tell the analyst it will be late because of an IT problem and ask for an extension.",
      "Ask IT to recover the file and wait to hear back before doing anything else.",
    ],
    key: ["a", "c", "b", "d"],
    rationale:
      "The analyst can only plan around what they know, and half an hour is enough to save the part that matters if you start now. Asking for an extension is honest but hands the problem over instead of offering what you can still deliver. Rebuilding in silence gambles the deadline on your speed. Waiting for IT to recover a file is the most likely way to arrive at the deadline with nothing.",
  },
  {
    id: "rating-a-friend",
    scenario:
      "At the end of the spring week you are asked to give confidential feedback on the people you worked with in your group exercise. One of them, who you have become friends with, contributed little and left early twice.",
    responses: [
      "Give honest, specific feedback, describing what they did and did not do rather than what you think of them.",
      "Give them a good rating; feedback like this can affect whether they get an offer, and a friend should not be the reason they miss out.",
      "Leave their section blank so you neither help nor harm them.",
      "Give honest feedback, and tell them beforehand what you are going to say.",
    ],
    key: ["a", "d", "c", "b"],
    rationale:
      "The feedback is confidential because the firm wants it honest, and specific description is the fair version of honest. Telling a friend what you are going to say is transparent but makes a confidential process the subject of a conversation. Leaving it blank withholds what you were asked for. Inflating a rating out of loyalty is a small dishonesty the firm is directly relying on you not to commit.",
  },
  // Added November 2026, beyond banking spring weeks: consulting, law, the
  // Big Four, tech, a research lab, assessment centres, remote work and an
  // insurer, so a player who has met the first thirty is not on a repeat.
  {
    id: "expert-price-rises",
    scenario:
      "Your manager is running late and asks you to start an expert call and take notes until she joins. Ten minutes in, the expert, who works at one of the client's competitors, starts describing his company's price rises for next year, which are not yet public.",
    responses: [
      "Let him finish without comment, and tell your manager what was said when she joins so that she can decide what to do.",
      "Keep taking notes; the expert network is responsible for what its experts say, and this is exactly what the client is paying to learn.",
      "Stop taking notes for that part and leave it out of the write-up, so that nothing confidential reaches the client.",
      "Politely stop him, say you cannot go into his company's confidential plans, steer back to the wider market, and tell your manager when she joins.",
    ],
    key: ["d", "a", "c", "b"],
    rationale:
      "A competitor's unannounced prices are information nobody on the call should be receiving, so the job is to stop it now and tell your manager. Waiting for her is right about who decides, but lets the disclosure run on until she arrives. Leaving it out of the notes hides it from her as well as from the client. Writing it up for the client is the one option that puts the firm in possession of it on purpose.",
  },
  {
    id: "shares-in-the-client",
    scenario:
      "Two weeks into an audit internship you join a new client's team and realise you own about three hundred pounds of its shares through an investing app. You forgot about the app when you filled in the independence declaration on your first day.",
    responses: [
      "Sell the shares tonight so the conflict is gone before anyone needs to know, and carry on with the work.",
      "Tell your manager today that you hold the shares and missed them on the declaration, and ask what you need to do.",
      "Carry on; three hundred pounds is far too small to affect your judgement on an audit.",
      "Ask to be moved to a different client, saying you would like to see another sector, and leave the declaration as it is.",
    ],
    key: ["b", "d", "a", "c"],
    rationale:
      "Only telling your manager fixes both what you hold and what you declared, at the cost of one awkward conversation. Asking to move and selling the shares are close: each removes the conflict quietly and leaves the declaration wrong, and selling also means trading a client's shares while you are on its audit. Carrying on decides for yourself the question the declaration exists for the firm to decide.",
  },
  {
    id: "fourth-failed-pcr",
    scenario:
      "Five weeks into an eight week summer studentship, your PCR has failed for the fourth time. You have been troubleshooting on your own because your supervisor is busy, and the poster session at the end of the placement is in three weeks.",
    responses: [
      "Ask the PhD student at the next bench, who runs the same reaction every week, to go through your protocol with you.",
      "Keep troubleshooting alone and work late if you need to; three weeks is enough, and solving it yourself will say more than asking.",
      "Ask your supervisor for fifteen minutes, bring what you have tried, and ask whether to persist or switch to a backup question.",
      "Start planning a poster on the method and what went wrong, since a failed experiment is still a result.",
    ],
    key: ["c", "a", "d", "b"],
    rationale:
      "Three weeks is enough to change course only if someone with authority knows now, and a short meeting with specifics is the opposite of not coping. The PhD student next door may fix it faster and is a close second, but your supervisor still does not know the poster is at risk. Planning around the failure is resilient but decides the project alone. Working late in silence often ends with nothing to show in week eight.",
  },
  {
    id: "eight-minutes-left",
    scenario:
      "In a thirty minute group exercise at an assessment centre, your group is still debating three options with eight minutes left, and nobody has started the written recommendation. The candidate who offered to keep time has lost track.",
    responses: [
      "Say the time out loud, propose two minutes to settle on the option most people favour, and offer to write it up while the others finish.",
      "Start drafting the recommendation yourself on the option you think is winning, so there is something to hand in.",
      "Quietly tell the timekeeper that eight minutes remain, so that they can steer the group back on track in their own way.",
      "Keep contributing to the debate; the observers are marking the quality of the discussion, not the paperwork.",
    ],
    key: ["a", "c", "b", "d"],
    rationale:
      "A group that runs out of time has failed the task, and saying so with a plan for the next two minutes is what the observers want to see. Telling the timekeeper respects the role they took on, and is second only because it adds a step the group has no time for. Drafting alone produces a page but decides for the group. Carrying on the debate leaves the clock to someone who has already lost track of it.",
  },
  {
    id: "her-region-too",
    scenario:
      "On a consulting internship, a client manager stops you at the coffee machine and asks if you could 'quickly' run your customer analysis for her region too, by Friday. Her region is outside the agreed scope, and your own piece is due on Thursday.",
    responses: [
      "Tell her politely that it is outside the scope of the project and that she would need to raise it with the partner.",
      "Say it sounds useful, explain that work outside the agreed scope is your engagement manager's call, and promise her an answer today.",
      "Run a rough version for her quietly, without mentioning it to the team, so that she has something by Friday.",
      "Say yes; keeping the client happy matters, the analysis is already built, and you can fit her region in over a couple of evenings.",
    ],
    key: ["b", "a", "d", "c"],
    rationale:
      "Extra scope is the engagement manager's to agree, and saying so warmly, with a time you will come back, keeps the client and your team on side. Pointing her to the partner is correct and a little closed, turning a friendly ask into a procedure. Saying yes commits the firm to work nobody has agreed or priced. Doing it quietly is the same commitment kept from your team, and it will surface on Friday anyway.",
  },
  {
    id: "uncles-company",
    scenario:
      "On the second day of a law vacation scheme you are given a file to read on a contract dispute. Halfway through the first document you realise the other side is a small manufacturing company owned by your uncle.",
    responses: [
      "Carry on; a vacation scheme student has no influence on the outcome, and you will not mention the case to your uncle.",
      "Ask your supervisor for a different matter, saying you would like to see another area, without explaining why.",
      "Stop reading, tell your supervising associate straight away, and let them decide whether you should be on the matter.",
      "Finish today's reading, then tell the graduate recruitment team at the end of the day so they can decide whether the team needs to know.",
    ],
    key: ["c", "d", "b", "a"],
    rationale:
      "A conflict is for the firm to judge, and the associate running the matter can judge it fastest, before you read any further. Graduate recruitment is a reasonable route and a slower one, and finishing the reading first makes it worse. Asking to move without a reason takes you off the matter but leaves the firm unaware it had a problem. Carrying on because you are junior is the reasoning conflict checks exist to override.",
  },
  {
    id: "on-call-shadow",
    scenario:
      "Shadowing the on-call engineer on a software internship, you see an alert fire for the payments service at six in the evening. Ten minutes on, nobody has acknowledged it, and the runbook names a secondary engineer to page if the primary does not respond.",
    responses: [
      "Restart the service yourself with the runbook command, since you have the access and every minute counts, and post in the channel afterwards.",
      "Keep calling the on-call engineer; they may only be away from their desk for a few minutes.",
      "Leave it; you are only shadowing, and the paging system will escalate on its own if nobody acknowledges.",
      "Follow the runbook: page the secondary engineer, and post in the incident channel that the primary has not acknowledged the alert.",
    ],
    key: ["d", "b", "c", "a"],
    rationale:
      "The runbook exists so nobody has to improvise, and its escalation step is both the fastest route and the one everybody expects. Calling the primary again is reasonable for a minute, the slower version of the same instinct. Leaving it to automatic escalation is not wrong, since that is its job, but you can get it there sooner. Restarting a payments service yourself as a shadowing intern can turn one incident into two.",
  },
  {
    id: "wrong-channel",
    scenario:
      "On a virtual internship you mean to message a fellow intern, 'does anyone actually read these weekly reports?', and post it by mistake in the team channel, where your manager and six colleagues can see it. Two minutes later nobody has replied.",
    responses: [
      "Delete it, post 'sorry, wrong chat' so nobody wonders what vanished, and later ask your manager how the weekly reports are used.",
      "Delete it straight away and say nothing; with luck, nobody has read it yet.",
      "Leave it up and follow it with a joke, so it reads as banter rather than a complaint.",
      "Delete it and message your manager privately to apologise, explaining it was a throwaway comment between interns.",
    ],
    key: ["a", "d", "c", "b"],
    rationale:
      "Owning a slip briefly, where it happened, is enough, and the honest question underneath it, what the reports are for, is worth asking properly. A private apology is honest too and a close second; it just makes more of a comment nobody has raised. A joke might land, or might look like doubling down. Deleting in silence relies on nobody having seen a message that most chat tools have already sent out as a notification.",
  },
  {
    id: "mock-up-invoice",
    scenario:
      "On an audit internship you are testing a sample of twenty-five purchase invoices at the client's office. One cannot be found, and the client's accounts assistant, trying to help, offers to 'mock one up' from the order details so your file is complete.",
    responses: [
      "Swap in another invoice from the list that you can find, so the sample is still twenty-five and the testing finishes today.",
      "Tell your senior that the client has offered to mock one up, and leave it to them to deal with the client and the sample.",
      "Thank her, explain you can only use the supplier's original or a system copy, and tell your senior the invoice is missing.",
      "Accept it; she is only trying to help, and the amount matches the ledger.",
    ],
    key: ["c", "b", "a", "d"],
    rationale:
      "A document made for the auditor is evidence of nothing, and saying so kindly while getting the gap to your senior deals with the client and the file. Going straight to your senior is right about who decides, but leaves her offer hanging and reports a helpful person as the problem. Swapping the item quietly changes the sample without telling whoever designed it. Accepting a mocked-up invoice puts a made-up document on an audit file.",
  },
  {
    id: "buying-the-stock",
    scenario:
      "On an asset management internship you have spent a week researching a company the fund may buy. You think it is undervalued and want to put two hundred pounds into it through your own investing app. You only skimmed the handbook's section on personal dealing.",
    responses: [
      "Buy it; two hundred pounds is trivial, and the research that convinced you is your own.",
      "Reread the personal dealing section and ask compliance whether interns need clearance, buying nothing until they reply.",
      "Ask your manager whether it would be all right, since they know the fund's plans and the firm's rules better than anyone.",
      "Hold off until the internship ends and buy then, without asking anyone, so there is no overlap with your work.",
    ],
    key: ["b", "c", "d", "a"],
    rationale:
      "Personal dealing rules are run by compliance, and asking them is quick and settles it. Your manager is a sensible person to ask and will probably send you to compliance anyway; the risk is an informal yes the rules do not support. Waiting until you leave feels safe, but you may still know what the fund intends. Buying now is trading on the fund's own research while it decides, whatever the amount.",
  },
  {
    id: "suspect-well",
    scenario:
      "In week six of a research placement, your plate shows a difference between treatments just short of significant. You think you mis-pipetted the one well that is pulling the result down, but noted nothing at the time. You present at lab meeting on Tuesday.",
    responses: [
      "Repeat the plate over the weekend, and present whichever of the two runs gives the clearer result.",
      "Present the result as it stands without mentioning the well; you cannot prove anything went wrong, and the data is the data.",
      "Exclude the well from the analysis, and say in your methods that you suspect a pipetting error in it.",
      "Note in your lab book what you think happened, show your supervisor the result with and without the well, and ask about repeating the plate.",
    ],
    key: ["d", "c", "b", "a"],
    rationale:
      "A suspicion recorded after the result is still worth recording, and the decision about the well belongs to your supervisor, who should see both versions. Excluding it with a note is transparent and second, but it is a choice made once you knew which way it helps. Presenting it as it stands keeps the data honest and your doubt to yourself. Rerunning and keeping the better run turns a pipetting slip into a result you chose.",
  },
  {
    id: "job-cuts-question",
    scenario:
      "On a consulting internship you are interviewing a member of a client's finance team for a process review. Halfway through, she asks you directly whether the project is about cutting jobs. You do not know the project's full scope.",
    responses: [
      "Say honestly that you do not know and are not the right person to ask, suggest she asks her manager, and tell your engagement manager afterwards.",
      "Say that you are not able to comment on the project's aims, and move on to the next question.",
      "Tell her what you have picked up informally from the team, since she deserves to know where things stand.",
      "Reassure her that the review is about processes, not people; it is probably true, and she will relax and give you better answers.",
    ],
    key: ["a", "b", "d", "c"],
    rationale:
      "You cannot answer, but you can say so honestly, point her to someone who can, and make sure your team knows the question is being asked. 'No comment' is not wrong and is second; it is colder than it needs to be and tells your team nothing. Reassurance you cannot stand behind is a promise made on the client's behalf. Passing on what you have overheard is worse still: it may be wrong, and it was never yours to share.",
  },
  {
    id: "attendance-note-gap",
    scenario:
      "On a vacation scheme you take the attendance note for an hour long client call with an associate. For ten minutes they discussed a tax point you did not follow, and your notes for that part are thin. The associate wants the note by five.",
    responses: [
      "Reconstruct the missing part as well as you can from memory and the client's documents, so the note reads as complete.",
      "Write up what you have, mark the tax section clearly as incomplete, and ask the associate to check or fill in that part.",
      "Leave the tax section out, since you cannot be sure what was said, and send the note on time.",
      "Read up on the tax point, write the section from your notes and what you now know, and flag it for the associate to check.",
    ],
    key: ["b", "d", "c", "a"],
    rationale:
      "An attendance note is relied on as a record, so the honest version marks where yours runs out and asks the one other person who was there. Reading up and flagging it is a close second; the risk is a section that describes the law rather than what was said. Leaving it out silently means the gap is found later, if at all. A reconstructed section that reads as complete could mislead someone months from now.",
  },
  {
    id: "case-in-the-chat",
    scenario:
      "The night before an assessment centre, a candidate from last week's centre posts a detailed summary of the case study in an applicants' group chat you are in. You have read most of it before you realise what it is.",
    responses: [
      "Ask the chat not to share case details, leave the group, and do the case as normal tomorrow without mentioning it.",
      "Say nothing, and do the case without preparing anything further from what you read.",
      "Tell the recruiter at registration that you may have seen the case in a group chat, and let them decide what to do.",
      "Use the summary to prepare tonight; everyone in the chat has seen it, so it is a level playing field.",
    ],
    key: ["c", "a", "b", "d"],
    rationale:
      "You did not go looking for it, but you now know something the assessors assume you do not, and only telling them puts that right. Asking the chat to stop helps the next candidates and is a fair second, though your own head start goes unmentioned. Saying nothing and not preparing is honest in intent and still sits on the advantage. A level field among one chat's members is not the field the assessors set.",
  },
  {
    id: "approve-before-cutoff",
    scenario:
      "Another intern asks you to approve their pull request before the five o'clock cut-off for tomorrow's release. You notice it does not handle an empty input, which you think would crash the page. Their mentor is on leave, and they are anxious not to miss it.",
    responses: [
      "Tell the engineer covering for their mentor that the pull request has a bug, so that someone senior can decide whether it ships.",
      "Approve it with a comment about the empty input, so they can fix it in a follow-up after the release.",
      "Approve it; it is their code and their deadline, and holding it up will only make them more anxious.",
      "Request changes, explain the empty input case in a comment, and offer to pair with them for ten minutes to fix it before five.",
    ],
    key: ["d", "a", "b", "c"],
    rationale:
      "A review exists to stop a crash reaching users, and stopping it while helping to fix it in time is both honest and kind. Going to the covering engineer stops the bug too, and is second because it goes over a colleague's head when a comment to them would do. Approving with a note is transparent and still ships a crash you found. Approving in silence to spare their nerves makes your review mean nothing.",
  },
  {
    id: "borrowed-login",
    scenario:
      "On an advisory internship you need three reports from a client's finance system, and your access request has been stuck for two days. The client's finance manager, trying to help, writes her login on a sticky note and says to use it for the afternoon.",
    responses: [
      "Thank her, decline, ask whether she could run the three reports with you beside her, and tell your senior the request is stuck.",
      "Use it; she offered, she knows her own company's rules better than you do, and the reports are for her company's benefit anyway.",
      "Decline politely, wait for your own access to come through, and use the time on other work in the meantime.",
      "Use it for the afternoon only, since the reports are urgent, and tell your senior straight afterwards that you did.",
    ],
    key: ["a", "c", "d", "b"],
    rationale:
      "Her login carries her permissions and her name, so declining is the easy part; getting the reports another way and unsticking the request is what solves the problem. Waiting is correct and a fair second, but leaves the work and the request where they were. Telling your senior afterwards makes using it honest, not acceptable. Using it because she offered is how the system's records end up saying she did what you did.",
  },
  {
    id: "nine-pm-request",
    scenario:
      "On a remote internship your manager messages at nine in the evening asking for a short summary of a report 'for the morning'. You are out at a friend's birthday and will not be home until after midnight.",
    responses: [
      "Leave the birthday early and do it tonight, so that it is waiting whenever she logs on.",
      "Leave the message until you start work tomorrow; nobody should expect a reply after hours, and she can say if it was urgent.",
      "Reply now to say you are out, that you can have it to her by nine tomorrow, and ask whether that is early enough.",
      "Set an alarm for six and have it in her inbox by eight, without replying tonight.",
    ],
    key: ["c", "d", "a", "b"],
    rationale:
      "'For the morning' could mean eight or eleven, and one short reply tonight finds out which and tells her when to expect it. Getting up early delivers and is second, though she spends the evening not knowing; leaving the party delivers too, and spends an evening on a deadline that may not need it. Waiting until you start work is a fair principle, and the one option that can leave her without the summary when she needs it.",
  },
  {
    id: "thank-you-voucher",
    scenario:
      "On the last day of a consulting project, the client's head of finance hands each of the team a thank-you card. Yours contains a voucher for a hundred and fifty pounds. Your manager has already left for the station.",
    responses: [
      "Politely decline on the spot, saying you are not able to accept gifts from clients, and thank her for the card.",
      "Thank her warmly, check the gifts policy before using it, and tell your manager on Monday, handing it in if the policy says so.",
      "Accept it, and give it to the office charity collection on Monday so that you do not benefit from it personally.",
      "Keep it; it is a thank-you at the end of the project rather than an attempt to influence anything, and the work is finished.",
    ],
    key: ["b", "a", "c", "d"],
    rationale:
      "Most firms allow small gifts if they are declared, so the policy and your manager decide, not you on the doorstep. Declining is safe and a fair second, though it may embarrass someone who meant well and refuse something you might have been allowed to keep. Giving it to charity feels principled but skips the declaration that is the point of the policy. Keeping it quietly looks worst if anyone asks later, whatever the intent.",
  },
  {
    id: "solvent-spill",
    scenario:
      "On a summer lab placement you knock over a small bottle of a solvent you have been trained to use, and it spreads across the bench and onto the floor. Your PhD student is at a seminar, and the spill kit your induction covered is by the door.",
    responses: [
      "Email the department safety officer with what happened, and wait for their reply before doing anything.",
      "Leave the lab, close the door behind you, and go and find the lab manager so that someone more experienced deals with it.",
      "Mop it up quickly with paper towels, put them in the bin, and carry on; it was only a small amount.",
      "Check the safety sheet, clear it up with the spill kit as you were shown, and tell the lab manager what happened.",
    ],
    key: ["d", "b", "a", "c"],
    rationale:
      "You have the training and the kit, so dealing with it properly and then reporting it is both safe and owned. Fetching the lab manager is a sound second, and would be right if you were unsure of the hazard; here it hands on a job you were trained to do. Emailing and waiting leaves the spill evaporating in an empty lab. Paper towels in the general bin is the quiet version, and moves the hazard to whoever empties it.",
  },
  {
    id: "case-you-cannot-find",
    scenario:
      "On a vacation scheme you use the firm's approved AI research tool to help with a note for a trainee. Checking the citations before you send it, you cannot find one of the cases anywhere, though the tool quotes from it confidently.",
    responses: [
      "Leave it in; the tool is approved by the firm, and the case may simply be unreported.",
      "Leave it in with a note saying you could not verify it, and let the trainee decide.",
      "Check every other citation, take the case out, and tell the trainee the tool produced a case you could not find.",
      "Take the case out and send the note; the argument stands perfectly well without it.",
    ],
    key: ["c", "b", "d", "a"],
    rationale:
      "If one case may not exist, others may not either, so checking them all and telling the trainee protects this note and the next one. Flagging it and leaving it in is honest and second, though it hands the trainee a check you could have finished. Removing it quietly tidies this note and leaves everyone else trusting the tool. Keeping it because the tool is approved is how an invented case ends up in front of a court.",
  },
  {
    id: "twenty-pounds-short",
    scenario:
      "At the end of a fundraising day on your charity placement, you and another volunteer count the cake stall's cash box. It is twenty pounds short of the sales written on the stall's sheet, and the events manager is waiting to bank it.",
    responses: [
      "Count it again together, record the figure you both agree on, and tell the events manager about the difference.",
      "Record the figure as counted and hand it over, leaving the difference for the finance team to spot when they reconcile.",
      "Put in twenty pounds of your own so the totals match; it was probably wrong change, and not worth a fuss.",
      "Ask the stall volunteers whether they gave change from the box or took any out for a float, before you record anything.",
    ],
    key: ["a", "d", "b", "c"],
    rationale:
      "A recount with a witness and an honest record is how cash should be handled, and the events manager can decide if twenty pounds matters. Asking the stall volunteers is sensible and a close second, but starts an inquiry that is not yours to run. Recording it and saying nothing is right on the figure and silent on the problem. Topping it up yourself is kind and makes the record false, hiding the very gap the count exists to find.",
  },
  {
    id: "forum-snippet",
    scenario:
      "On a software internship you are stuck on a parsing function and find a forum answer with forty lines of code that does exactly what you need. No licence is stated, and your onboarding included rules on third-party code that you did not read closely.",
    responses: [
      "Paste it in as it is; it is on a public forum, and everyone takes code from there.",
      "Reread the rules on third-party code and ask your mentor how the team handles snippets like this before using it.",
      "Use it, with a comment linking to the forum answer, so that anyone reviewing the code can see exactly where it came from.",
      "Rework it enough to stop it being a straight copy, renaming the variables and reordering the steps, and use that.",
    ],
    key: ["b", "c", "a", "d"],
    rationale:
      "Code with no stated licence is a question for the people who own the rules, and asking costs a few minutes. A link in a comment is honest and lets the reviewer catch a problem, which makes it a reasonable second. Pasting it in unmarked leaves nobody able to check. Disguising it is worst because it is the same copy, now hidden from the people whose job is to spot it.",
  },
  {
    id: "macro-already-does-it",
    scenario:
      "Five weeks into a ten week software internship, you are building an internal tool for the customer support team. Talking to one of them, you learn that a spreadsheet macro they built last year already does most of what your tool will do.",
    responses: [
      "Finish the tool as planned, and mention the macro in your final presentation.",
      "Carry on as planned; the project was assigned to you, and the support team can choose which to use.",
      "Refocus the project yourself on what the macro cannot do, and explain the change at your weekly check-in on Friday.",
      "Tell your manager what you have learned, show them the macro, and ask whether the project should change.",
    ],
    key: ["d", "c", "a", "b"],
    rationale:
      "Finding out halfway that your project may be redundant is useful, and the person who set the project decides what to do about it. Refocusing it yourself gets somewhere sensible and explains it within the week, so it is second, but it changes someone else's plan before asking. Mentioning the macro at the end is honest too late to help. Carrying on in silence spends five more weeks on a tool you suspect nobody needs.",
  },
  {
    id: "co-led-not-led",
    scenario:
      "In the interview at an assessment centre, the interviewer asks you to talk about 'leading your society's fundraising campaign', as it says on your CV. In fact you co-led it with two other students, and you wrote the CV line in a hurry.",
    responses: [
      "Correct the wording, apologise for the CV at some length, and then talk about the campaign.",
      "Answer as it is written; co-leading is a form of leading, and correcting your own CV in the interview would only draw attention to it.",
      "Say at the start that you co-led it with two others, then talk about the part you drove yourself and what came of it.",
      "Talk about the campaign in terms of 'we' throughout, without saying what your own part was.",
    ],
    key: ["c", "a", "d", "b"],
    rationale:
      "One sentence corrects the record, and the interviewer cares more about what you did than about the title. A long apology is just as honest and spends the answer on the CV rather than the campaign, so it is second. Saying 'we' throughout avoids the claim and avoids telling them anything about you. Letting the overstatement stand turns the CV line from a slip into a choice.",
  },
  {
    id: "quiet-breakout-table",
    scenario:
      "At a client workshop you are facilitating a breakout table of six on speeding up invoice approvals. For fifteen minutes two senior managers have done all the talking, and the four people who process invoices daily have barely spoken. Fifteen minutes remain.",
    responses: [
      "Thank the managers for the context, then ask each of the other four by name what slows them down most.",
      "Tell the two managers, politely, that you would like to hear from the people who have not had a chance to speak yet.",
      "Hand out sticky notes, ask everyone to write three ideas in silence for five minutes, then go round the table.",
      "Let it run; the managers are senior, and their views will carry the most weight with the client anyway.",
    ],
    key: ["a", "c", "b", "d"],
    rationale:
      "The people doing the work usually know where it slows down, and a direct, specific question gets them talking without anyone losing face. Silent writing is a good technique and a close second, though it spends a third of the time left before anyone speaks. Telling senior client managers to make room is right in substance and risky coming from an intern. Letting it run fills the flipchart with the view the client already had.",
  },
  {
    id: "public-chatbot",
    scenario:
      "On a tax internship you are asked to summarise forty pages of a client's correspondence with HMRC by tomorrow morning. Another intern says a public AI chatbot would do it in minutes if you paste the letters in.",
    responses: [
      "Remove the client's name and reference numbers first, then paste the letters in.",
      "Ask your senior whether the firm has an approved tool for this; if not, do it by hand and say when it will be ready.",
      "Paste them in; it saves hours, and the chatbot does not publish what you give it.",
      "Do it by hand tonight without asking anyone, so that no client data goes anywhere it should not and the summary is ready.",
    ],
    key: ["b", "d", "a", "c"],
    rationale:
      "Many firms have an approved tool for exactly this, and asking finds out in a minute; if not, your senior at least knows the timing. Doing it by hand is safe and a fair second, just slower than it may need to be. Removing the name feels careful, but the details of a tax dispute can identify a client on their own. Pasting the letters in as they are sends a client's tax affairs to a third party nobody has approved.",
  },
  {
    id: "acknowledged-not-author",
    scenario:
      "Near the end of a summer studentship, your PhD student shares a draft conference abstract built partly on the assay you optimised, with a figure you made. You are in the acknowledgements, not the author list, and nobody ever said which it would be.",
    responses: [
      "Tell the PhD student you think you should be an author, given that the figure is yours.",
      "Email the supervisor to say your work has been used without credit.",
      "Say nothing; acknowledgements are normal for a summer student, and raising it now might sour the reference you will need later.",
      "Ask the PhD student, without making it a complaint, how authorship is decided in the lab and whether your part might count.",
    ],
    key: ["d", "a", "c", "b"],
    rationale:
      "Authorship conventions vary between labs, and asking how they work here gets you an answer and keeps the relationship. Saying plainly that you should be an author is fair and a close second, but assumes a convention you have not checked. Saying nothing is not wrong, only a missed chance to find out. Complaining over the student's head, when you are acknowledged and nobody has refused you anything, is out of proportion.",
  },
  {
    id: "undeclared-fire",
    scenario:
      "On an insurance internship, an underwriter asks you for background on a restaurant chain seeking property cover. You find a news story about a kitchen fire at one of its sites two years ago; the application declares no previous fires. The quote goes out this afternoon.",
    responses: [
      "Leave it out; you cannot be sure it is the same business, and you were asked for background, not an investigation.",
      "Email the broker who submitted the application to ask about the fire, so the underwriter has the answer when they quote.",
      "Send the underwriter the article now, with the date and site, saying you have not confirmed it is the same business.",
      "Put it in your background note as one line among the others, which the underwriter will read before quoting.",
    ],
    key: ["c", "d", "b", "a"],
    rationale:
      "An undeclared fire matters to the price, and the underwriter needs it before this afternoon, flagged as unconfirmed. Putting it in the note gets it there, and is second because one line among many is easy to miss. Emailing the broker gets an answer but puts a question about the applicant's honesty to a third party in the underwriter's name. Leaving it out is the one option that lets the quote go out without it.",
  },
  {
    id: "broadband-drops",
    scenario:
      "In the first week of a remote internship your home broadband keeps dropping, and you have fallen off two team calls mid-sentence. The nearest reliable wifi is in a busy café, and much of the work involves client documents.",
    responses: [
      "Use the café for work that involves no client documents, stay at home for the rest, and say nothing.",
      "Tell your manager about the connection and what you have tried, ask what the firm can offer, and join calls by phone meanwhile.",
      "Work from the café, sitting with your back to the wall and the screen dimmed, and join calls with headphones so nobody overhears.",
      "Stay at home and keep going, rejoining calls as quickly as you can when you drop.",
    ],
    key: ["b", "a", "d", "c"],
    rationale:
      "Firms that run remote internships usually have an answer to a bad connection, from a dongle to an office desk, but only if someone tells them. Splitting work between home and café is sensible and second, though your manager still wonders why you vanish from calls. Struggling on at home is not harmful, just avoidable. The café is the one option that puts client documents on a screen in public, however carefully you sit.",
  },
  {
    id: "partner-asks-honestly",
    scenario:
      "On a vacation scheme you sit in on a client meeting with a partner. Walking back, she asks for your honest impression. You thought the client looked uneasy when she moved quickly past a question about fees; otherwise it seemed to go well.",
    responses: [
      "Say it seemed to go well, and that the client looked uneasy when the fees question was passed over, so it may be worth returning to.",
      "Say it went well; it broadly did, and it is not your place to critique a partner on her own client.",
      "Say you do not have the experience to judge how a client meeting went.",
      "Mention the fees moment, then add two or three other things you would have done differently, since she asked for honesty.",
    ],
    key: ["a", "d", "c", "b"],
    rationale:
      "She asked for an honest impression, and one specific observation offered as something useful is what that means. Adding a list of what you would have done differently is honest too and second; it answers more than was asked and buries the point that matters. Declining to judge wastes the question. Saying only that it went well is the one answer that leaves out the thing she might need to know.",
  },
];

/**
 * The bank as issued items, in authored order with ids attached and nothing
 * shuffled. The session draws from this; the tests check it.
 */
export const SITUATIONAL_BANK: readonly SituationalItem[] = BANK.map((entry) => ({
  id: entry.id,
  scenario: entry.scenario,
  responses: entry.responses.map((text, index) => ({ id: RESPONSE_IDS[index], text })),
  key: [...entry.key],
  answer: entry.key.join(RANKING_SEPARATOR),
  rationale: entry.rationale,
}));

/* -------------------------------------------------------------------------
 * Scoring.
 * ---------------------------------------------------------------------- */

/**
 * A submitted ranking as a list of ids, or null when it is not a permutation
 * of the item's response ids: the wrong length, an unknown id, a repeat, or
 * anything that is not a string. Stray whitespace round an id is forgiven
 * because nothing rides on it; a wrong count or a duplicate is not.
 */
export function parseRanking(item: SituationalItem, answer: unknown): string[] | null {
  if (typeof answer !== "string") return null;
  // Bounded before it is split, so a submission cannot make the verifier
  // build a large array: four ids and three separators, plus slack.
  if (answer.length > 64) return null;
  const ids = answer.split(RANKING_SEPARATOR).map((id) => id.trim());
  const expected = item.responses.map((response) => response.id);
  if (ids.length !== expected.length) return null;
  const seen = new Set<string>();
  for (const id of ids) {
    if (!expected.includes(id) || seen.has(id)) return null;
    seen.add(id);
  }
  return ids;
}

/**
 * The sum of absolute rank differences between two orderings of the same
 * ids: zero when they agree, SITUATIONAL_MAX_DISTANCE when one is the other
 * reversed. Both must be permutations of the same set; the caller checks.
 */
export function rankingDistance(key: readonly string[], order: readonly string[]): number {
  let total = 0;
  key.forEach((id, rank) => {
    total += Math.abs(order.indexOf(id) - rank);
  });
  return total;
}

/**
 * What one scenario is worth: ten for the key's order, nothing for its
 * reverse, and a straight line between, rounded to the nearest point. The
 * distance over four items is always even, so the ladder is 10, 8, 5, 3, 0:
 * one adjacent swap costs two points, and swapping the top and bottom
 * answers with the middle two right costs seven.
 *
 * This is our scale, not any provider's, and the page says so. It rewards a
 * near miss because the ranking between two plausible answers is the skill,
 * and a scale that paid only for a perfect order would teach nothing about
 * which of your four choices was the wrong one.
 *
 * The answer is the ids in the player's order joined by RANKING_SEPARATOR,
 * "c,a,d,b". Anything that is not a permutation of the item's ids scores
 * zero rather than throwing, because the server calls this on submissions.
 * Pure: the server verifier and the page both call it.
 */
export function scoreSituationalAnswer(item: SituationalItem, answer: string): number {
  const order = parseRanking(item, answer);
  if (!order) return 0;
  const distance = rankingDistance(item.key, order);
  const fraction = 1 - distance / SITUATIONAL_MAX_DISTANCE;
  return Math.round(SITUATIONAL_POINTS_PER_ITEM * Math.max(0, Math.min(1, fraction)));
}

/* -------------------------------------------------------------------------
 * Sessions.
 * ---------------------------------------------------------------------- */

function shuffle<T>(items: readonly T[], rand: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * A run's worth of scenarios: SITUATIONAL_SESSION_COUNT distinct items from
 * the bank in a random order, each with its responses in a random order.
 *
 * The ids travel with the responses, so the shuffle changes only where a
 * response sits on the page and never what the key means. A player who saw
 * the same scenario in an earlier run still has to read the responses,
 * because the position they remember is not the position they get.
 */
export function generateSituationalSession(
  rand: () => number = Math.random,
  /** The item ids of the player's recent runs, most recent first (see bank-rotation.ts). */
  recent: readonly (readonly string[])[] = [],
): SituationalItem[] {
  const count = Math.min(SITUATIONAL_SESSION_COUNT, SITUATIONAL_BANK.length);
  // The scenarios met longest ago (or never) are drawn, then shown in a
  // random order so the draw's order gives nothing away.
  const drawn = freshestFirst(SITUATIONAL_BANK, recent, rand).slice(0, count);
  return shuffle(drawn, rand).map((item) => ({
    ...item,
    key: [...item.key],
    responses: shuffle(item.responses, rand).map((response) => ({ ...response })),
  }));
}

/**
 * Whether a stored problem is an item this module can score. Sessions are
 * written by the server, so this is a shape check rather than a proof, but a
 * verifier that read a malformed row would score garbage rather than zero.
 */
export function isSituationalItem(value: unknown): value is SituationalItem {
  const item = value as SituationalItem | null;
  if (!item || typeof item !== "object") return false;
  if (typeof item.id !== "string" || typeof item.scenario !== "string") return false;
  if (!Array.isArray(item.responses) || item.responses.length !== SITUATIONAL_RESPONSE_COUNT) {
    return false;
  }
  if (
    !item.responses.every(
      (response) =>
        !!response &&
        typeof response === "object" &&
        typeof response.id === "string" &&
        typeof response.text === "string",
    )
  ) {
    return false;
  }
  const ids = item.responses.map((response) => response.id);
  if (new Set(ids).size !== ids.length) return false;
  if (!Array.isArray(item.key) || item.key.length !== ids.length) return false;
  if (!item.key.every((id) => typeof id === "string" && ids.includes(id))) return false;
  if (new Set(item.key).size !== item.key.length) return false;
  return typeof item.rationale === "string";
}

/* -------------------------------------------------------------------------
 * Words, for the page and the review.
 * ---------------------------------------------------------------------- */

const RANK_WORDS: readonly string[] = ["Most effective", "Second", "Third", "Least effective"];

/** "Most effective" for rank 0, down to "Least effective" for rank 3. */
export function describeRank(rank: number): string {
  return RANK_WORDS[rank] ?? `Rank ${rank + 1}`;
}

/** The text of a response by id, for the review. */
export function responseText(item: SituationalItem, id: string): string {
  return item.responses.find((response) => response.id === id)?.text ?? "";
}
