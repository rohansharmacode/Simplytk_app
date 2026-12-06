// Curated multiple-choice practice bank for finance interview prep.
// Written in-house in the style of the classic prep canon (M&I 400,
// Heard on the Street, the quant green/red books).

export type PracticeTopic =
  | "accounting"
  | "valuation"
  | "ma_lbo"
  | "markets"
  | "brainteasers"
  | "commercial";

export const PRACTICE_TOPIC_LABELS: Record<PracticeTopic, string> = {
  accounting: "Accounting",
  valuation: "Valuation & DCF",
  ma_lbo: "M&A & LBO",
  markets: "Markets & economics",
  brainteasers: "Probability & brainteasers",
  commercial: "Commercial awareness",
};

export interface PracticeQuestion {
  id: string;
  topic: PracticeTopic;
  question: string;
  options: [string, string, string, string];
  correct: number;
  explanation: string;
}

/**
 * Returns the question with its four options in a random order and `correct`
 * remapped to wherever the right answer landed.
 *
 * Without this a student can score well by always clicking the same slot,
 * because a hand-written bank inevitably clusters the right answer in one or
 * two positions. Call it once per quiz so the order stays stable while the
 * question is on screen.
 */
export function withShuffledOptions(
  question: PracticeQuestion,
  random: () => number = Math.random,
): PracticeQuestion {
  const order = [0, 1, 2, 3];
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const options = order.map((source) => question.options[source]) as [
    string,
    string,
    string,
    string,
  ];
  return { ...question, options, correct: order.indexOf(question.correct) };
}

export const PRACTICE_BANK: PracticeQuestion[] = [
  // Accounting
  {
    id: "acc-1",
    topic: "accounting",
    question: "Which statement links net income to the closing cash balance?",
    options: [
      "The cash flow statement",
      "The income statement",
      "The balance sheet",
      "The statement of changes in equity",
    ],
    correct: 0,
    explanation:
      "The cash flow statement starts with net income, adjusts for non-cash items and working capital, and reconciles to the change in cash.",
  },
  {
    id: "acc-2",
    topic: "accounting",
    question:
      "Depreciation rises by 10 with a 25 percent tax rate. What happens to net income and cash flow?",
    options: [
      "Net income falls 10, cash flow falls 10",
      "Net income falls 7.5, cash flow rises 2.5",
      "Net income falls 7.5, cash flow falls 7.5",
      "Net income unchanged, cash flow rises 10",
    ],
    correct: 1,
    explanation:
      "Pre-tax income falls 10, so net income falls 7.5. Adding back the non-cash 10 leaves cash flow up 2.5 from the tax shield.",
  },
  {
    id: "acc-3",
    topic: "accounting",
    question: "Where does an increase in inventory show up on the cash flow statement?",
    options: [
      "Cash inflow in operating activities",
      "Cash outflow in investing activities",
      "Cash outflow in operating activities",
      "It does not affect the cash flow statement",
    ],
    correct: 2,
    explanation:
      "Building inventory ties up cash, so it is a working capital outflow within operating activities.",
  },
  {
    id: "acc-4",
    topic: "accounting",
    question: "A company buys a machine for 100 in cash. What happens immediately?",
    options: [
      "Net income falls 100",
      "Total assets fall 100",
      "Equity falls 100",
      "Cash falls 100 and PP&E rises 100, income unchanged",
    ],
    correct: 3,
    explanation:
      "Capex is capitalised, not expensed: one asset (cash) is swapped for another (PP&E). The income statement is only hit later through depreciation.",
  },
  {
    id: "acc-5",
    topic: "accounting",
    question: "What does negative working capital most often indicate for a supermarket?",
    options: [
      "An efficient model where suppliers fund operations",
      "Imminent insolvency",
      "Poor inventory management",
      "Understated revenue",
    ],
    correct: 0,
    explanation:
      "Supermarkets collect cash from customers before paying suppliers, so negative working capital is a sign of efficiency, not distress.",
  },
  {
    id: "acc-6",
    topic: "accounting",
    question: "Which item is NOT added back to net income in operating cash flow?",
    options: ["Depreciation", "Dividends paid", "Stock-based compensation", "Amortisation"],
    correct: 1,
    explanation:
      "Dividends are a financing outflow, not a non-cash expense. The other three are non-cash charges added back.",
  },
  {
    id: "acc-7",
    topic: "accounting",
    question: "Goodwill on a balance sheet arises when...",
    options: [
      "A brand grows in value organically",
      "Intangible assets are revalued upwards",
      "A company buys another for more than the fair value of its net assets",
      "Retained earnings exceed share capital",
    ],
    correct: 2,
    explanation:
      "Goodwill is the purchase premium over fair value of identifiable net assets, recognised only in acquisitions.",
  },
  {
    id: "acc-8",
    topic: "accounting",
    question: "EBITDA is best described as...",
    options: [
      "Gross profit minus overheads and capex",
      "The company's true cash flow",
      "Net income before dividends",
      "A proxy for operating cash generation before capital structure and tax",
    ],
    correct: 3,
    explanation:
      "EBITDA strips out financing, tax and non-cash D&A, but ignores capex and working capital, so it is a proxy, not true cash flow.",
  },
  // Valuation & DCF
  {
    id: "val-1",
    topic: "valuation",
    question: "In a DCF, unlevered free cash flows should be discounted at...",
    options: ["WACC", "Cost of debt", "Cost of equity", "The risk-free rate"],
    correct: 0,
    explanation:
      "Unlevered cash flows belong to all capital providers, so they are discounted at the blended cost of capital, WACC.",
  },
  {
    id: "val-2",
    topic: "valuation",
    question: "Which change increases a DCF valuation, all else equal?",
    options: [
      "Higher WACC",
      "Lower capex forecasts",
      "Lower terminal growth rate",
      "Higher tax rate",
    ],
    correct: 1,
    explanation:
      "Lower capex means higher free cash flow in every forecast year, raising the valuation. The other three all reduce it.",
  },
  {
    id: "val-3",
    topic: "valuation",
    question: "Enterprise value equals equity value...",
    options: ["Plus cash minus debt", "Minus net debt", "Plus net debt", "Times the P/E multiple"],
    correct: 2,
    explanation:
      "EV = equity value + debt - cash (plus minorities and preferred). Net debt is debt minus cash, so EV = equity + net debt.",
  },
  {
    id: "val-4",
    topic: "valuation",
    question: "Which multiple is capital-structure neutral?",
    options: ["P/E", "Dividend yield", "Price to book", "EV/EBITDA"],
    correct: 3,
    explanation:
      "EV-based multiples compare value across all capital providers, so leverage differences do not distort them the way they distort P/E.",
  },
  {
    id: "val-5",
    topic: "valuation",
    question: "Precedent transactions usually value a company higher than trading comps because...",
    options: [
      "Buyers pay a control premium",
      "They use older data",
      "They ignore synergies",
      "Trading comps include debt",
    ],
    correct: 0,
    explanation:
      "Acquirers pay a premium for control and expected synergies, which is embedded in transaction multiples.",
  },
  {
    id: "val-6",
    topic: "valuation",
    question: "A company's share price is 10, with 100 shares and 200 of net debt. Its EV is...",
    options: ["800", "1200", "1000", "1400"],
    correct: 1,
    explanation: "Equity value is 10 x 100 = 1000; add net debt of 200 to get an EV of 1200.",
  },
  {
    id: "val-7",
    topic: "valuation",
    question: "The terminal value in a DCF typically represents...",
    options: [
      "Less than 20 percent of total value",
      "Exactly the final year's cash flow",
      "Around half to three quarters of total value",
      "The liquidation value of assets",
    ],
    correct: 2,
    explanation:
      "Because forecast horizons are short relative to a business's life, terminal value usually dominates, which is why its assumptions get so much scrutiny.",
  },
  {
    id: "val-8",
    topic: "valuation",
    question: "Beta in the CAPM measures...",
    options: [
      "Total volatility of a stock",
      "Expected dividend growth",
      "The risk of default",
      "A stock's sensitivity to market moves",
    ],
    correct: 3,
    explanation:
      "Beta captures systematic risk: how much the stock tends to move when the market moves. Idiosyncratic volatility is diversified away.",
  },
  // M&A & LBO
  {
    id: "ma-1",
    topic: "ma_lbo",
    question: "An all-stock deal is dilutive to the acquirer's EPS when...",
    options: [
      "The target's P/E is higher than the acquirer's",
      "The target's P/E is lower than the acquirer's",
      "The acquirer pays with cash",
      "Synergies are large",
    ],
    correct: 0,
    explanation:
      "Paying with 'cheaper' earnings for 'more expensive' earnings dilutes EPS: a higher target P/E means you issue more shares per unit of earnings acquired.",
  },
  {
    id: "ma-2",
    topic: "ma_lbo",
    question: "The main driver of returns in an LBO is...",
    options: [
      "Multiple expansion only",
      "Debt paydown, earnings growth and exit multiple",
      "Dividend income",
      "Working capital release",
    ],
    correct: 1,
    explanation:
      "LBO returns decompose into deleveraging, EBITDA growth and any change in the entry-to-exit multiple.",
  },
  {
    id: "ma-3",
    topic: "ma_lbo",
    question: "Which company trait makes the best LBO candidate?",
    options: [
      "Volatile cash flows and high growth capex",
      "Loss-making with strong IP",
      "Stable cash flows and low existing debt",
      "Highly cyclical revenues",
    ],
    correct: 2,
    explanation:
      "Debt service needs predictable cash generation; low existing leverage leaves room for the buyout debt.",
  },
  {
    id: "ma-4",
    topic: "ma_lbo",
    question:
      "In a merger model, synergies of 100 with a 25 percent tax rate add how much to combined net income?",
    options: ["100", "25", "50", "75"],
    correct: 3,
    explanation:
      "Pre-tax synergies of 100 become 75 after tax at 25 percent. Interviewers ask this to check you tax synergies before running them through the accretion maths.",
  },
  {
    id: "ma-5",
    topic: "ma_lbo",
    question:
      "A private equity fund sells a company for 3x its equity investment after 5 years. The approximate IRR is...",
    options: ["25 percent", "15 percent", "35 percent", "45 percent"],
    correct: 0,
    explanation:
      "3x over 5 years is 3^(1/5) - 1, roughly 24-25 percent a year. Knowing the common multiples-to-IRR pairs is a classic interview shortcut.",
  },
  {
    id: "ma-6",
    topic: "ma_lbo",
    question: "Why might an acquirer prefer paying in cash over stock?",
    options: [
      "Cash deals need no financing",
      "It avoids diluting existing shareholders",
      "Cash is always tax-free for the seller",
      "Stock deals close faster",
    ],
    correct: 1,
    explanation:
      "Cash consideration avoids issuing new shares, so existing shareholders keep their ownership percentage (at the cost of balance sheet capacity).",
  },
  // Markets & economics
  {
    id: "mkt-1",
    topic: "markets",
    question: "When interest rates rise, bond prices...",
    options: ["Fall", "Rise", "Stay the same", "Depend only on credit quality"],
    correct: 0,
    explanation:
      "Fixed future cash flows are discounted at a higher rate, so existing bonds are worth less. Longer duration means bigger moves.",
  },
  {
    id: "mkt-2",
    topic: "markets",
    question: "An inverted yield curve is often read as a signal of...",
    options: [
      "Imminent inflation",
      "Expected recession",
      "Currency devaluation",
      "Rising bank profitability",
    ],
    correct: 1,
    explanation:
      "Short rates above long rates imply markets expect cuts ahead, historically a recession signal.",
  },
  {
    id: "mkt-3",
    topic: "markets",
    question: "A call option gives the holder the right to...",
    options: [
      "Sell at the strike price",
      "Receive fixed coupons",
      "Buy at the strike price",
      "Convert debt to equity",
    ],
    correct: 2,
    explanation: "Calls confer the right (not obligation) to buy at the strike; puts, to sell.",
  },
  {
    id: "mkt-4",
    topic: "markets",
    question:
      "If the pound weakens against the dollar, UK exporters selling to the US typically...",
    options: ["Lose competitiveness", "Face higher UK taxes", "Are unaffected", "Benefit"],
    correct: 3,
    explanation:
      "Their goods become cheaper in dollar terms, and dollar revenues convert into more pounds.",
  },
  {
    id: "mkt-5",
    topic: "markets",
    question: "Which asset class typically performs best during unexpected inflation?",
    options: ["Real assets like commodities", "Cash", "Long-dated nominal bonds", "Growth stocks"],
    correct: 0,
    explanation:
      "Real assets reprice with inflation, while fixed nominal cash flows and long-duration assets lose value.",
  },
  {
    id: "mkt-6",
    topic: "markets",
    question: "The bid-offer spread compensates a market maker primarily for...",
    options: [
      "Exchange fees",
      "Inventory risk and adverse selection",
      "Regulatory capital",
      "Settlement costs",
    ],
    correct: 1,
    explanation:
      "Market makers risk holding positions that move against them and trading with better-informed counterparties; the spread is their compensation.",
  },
  // Probability & brainteasers
  {
    id: "bt-1",
    topic: "brainteasers",
    question: "You roll a fair die once and are paid its face value. The fair price to play is...",
    options: ["3.5", "3", "4", "4.25"],
    correct: 0,
    explanation:
      "Expected value is (1+2+3+4+5+6)/6 = 3.5. Pay less than 3.5 and you have an edge; pay more and you are the one giving it away.",
  },
  {
    id: "bt-2",
    topic: "brainteasers",
    question: "With one optional re-roll of a fair die, the expected value of the game becomes...",
    options: ["3.5", "4.25", "4", "4.5"],
    correct: 1,
    explanation: "Keep 4-6 (average 5), re-roll 1-3 (expected 3.5): 0.5 x 5 + 0.5 x 3.5 = 4.25.",
  },
  {
    id: "bt-3",
    topic: "brainteasers",
    question: "Probability of exactly two heads in four fair coin flips?",
    options: ["1/4", "1/2", "3/8", "1/3"],
    correct: 2,
    explanation:
      "There are C(4,2) = 6 favourable orderings out of 16 equally likely sequences, so 6/16 = 3/8. Counting sequences rather than guessing is the habit these questions reward.",
  },
  {
    id: "bt-4",
    topic: "brainteasers",
    question:
      "Two players alternate flipping a fair coin; the first to flip heads wins. The first player wins with probability...",
    options: ["1/2", "3/5", "3/4", "2/3"],
    correct: 3,
    explanation: "p = 1/2 + (1/2)(1/2)p gives p = 2/3: solve the recursion or sum the series.",
  },
  {
    id: "bt-5",
    topic: "brainteasers",
    question:
      "A stock is equally likely to go up 10 percent or down 10 percent each day. After one up and one down day it is...",
    options: ["Down 1 percent", "Back to its start", "Up 1 percent", "Down 2 percent"],
    correct: 0,
    explanation: "1.1 x 0.9 = 0.99: volatility drags compounded returns below the average.",
  },
  {
    id: "bt-6",
    topic: "brainteasers",
    question: "Expected number of fair coin flips to see the first head?",
    options: ["1", "2", "1.5", "e"],
    correct: 1,
    explanation:
      "The count is geometric with p = 1/2, so the expectation is 1/p = 2. The same 1/p shortcut answers any 'how long until the first success' question.",
  },
  // Commercial awareness
  {
    id: "com-1",
    topic: "commercial",
    question: "A central bank raising rates is primarily trying to...",
    options: [
      "Cool inflation by dampening demand",
      "Boost employment",
      "Weaken the currency",
      "Raise government revenue",
    ],
    correct: 0,
    explanation:
      "Higher rates raise borrowing costs, slowing spending and investment to bring inflation back to target.",
  },
  {
    id: "com-2",
    topic: "commercial",
    question: "Which is a typical rationale for a company doing an IPO?",
    options: [
      "To reduce disclosure requirements",
      "To let early investors realise value and raise growth capital",
      "To avoid paying dividends",
      "To eliminate takeover risk",
    ],
    correct: 1,
    explanation:
      "IPOs create liquidity for existing holders and a currency for raising capital, at the cost of heavier disclosure.",
  },
  {
    id: "com-3",
    topic: "commercial",
    question: "Higher oil prices are generally bad news for which sector?",
    options: ["Oil majors", "Oilfield services", "Airlines", "Commodity traders"],
    correct: 2,
    explanation: "Fuel is one of the largest airline costs, squeezing margins when crude rises.",
  },
  {
    id: "com-4",
    topic: "commercial",
    question: "A profit warning is when a company...",
    options: [
      "Reports record profits",
      "Suspends its shares",
      "Warns competitors about pricing",
      "Tells the market earnings will miss expectations",
    ],
    correct: 3,
    explanation:
      "Listed companies must update the market when performance will materially miss guidance; shares usually fall sharply.",
  },
  {
    id: "com-5",
    topic: "commercial",
    question: "Quantitative easing involves a central bank...",
    options: [
      "Buying assets to inject liquidity and lower long-term yields",
      "Raising the base rate",
      "Selling foreign currency reserves",
      "Lending directly to households",
    ],
    correct: 0,
    explanation:
      "QE expands the central bank balance sheet by buying (mostly government) bonds, pushing down long-term rates.",
  },
  // Accounting (extended)
  {
    id: "acc-9",
    topic: "accounting",
    question:
      "A company writes down inventory by 20 with a 25 percent tax rate. Net income falls by...",
    options: ["15", "20", "25", "5"],
    correct: 0,
    explanation: "The 20 write-down is tax deductible, so net income falls by 20 x 0.75 = 15.",
  },
  {
    id: "acc-10",
    topic: "accounting",
    question: "Deferred revenue is best described as...",
    options: [
      "Revenue earned but not yet invoiced",
      "Cash received for goods or services not yet delivered",
      "Revenue recognised early",
      "A contra-asset account",
    ],
    correct: 1,
    explanation:
      "It is a liability: the company owes delivery. As the service is delivered, it converts into recognised revenue.",
  },
  {
    id: "acc-11",
    topic: "accounting",
    question: "Which action increases cash but not net income?",
    options: [
      "Selling goods at a profit",
      "Recognising accrued revenue",
      "Issuing new shares",
      "Reducing depreciation",
    ],
    correct: 2,
    explanation:
      "Share issuance is a financing inflow with no income statement effect. The others affect earnings.",
  },
  {
    id: "acc-12",
    topic: "accounting",
    question: "If accounts receivable rises faster than revenue, it may signal...",
    options: [
      "Stronger cash collection",
      "Higher margins",
      "Falling sales",
      "Customers taking longer to pay, or aggressive revenue recognition",
    ],
    correct: 3,
    explanation:
      "Growing receivables relative to revenue means sales are not converting to cash, a classic quality-of-earnings flag.",
  },
  // Valuation (extended)
  {
    id: "val-9",
    topic: "valuation",
    question: "Which company deserves a higher EV/EBITDA multiple, all else equal?",
    options: [
      "Higher growth, lower capex",
      "Lower growth, higher capex",
      "Higher leverage",
      "More cyclical revenue",
    ],
    correct: 0,
    explanation:
      "Faster growth and better cash conversion (less capex per unit of EBITDA) justify paying more per unit of EBITDA.",
  },
  {
    id: "val-10",
    topic: "valuation",
    question:
      "Using the Gordon growth terminal value, TV = FCF x (1+g) / (WACC - g). If WACC is 9 percent and g is 2 percent, the implied exit multiple of next year's FCF is roughly...",
    options: ["7x", "14x", "11x", "20x"],
    correct: 1,
    explanation: "1 / (0.09 - 0.02) is about 14.3, so roughly 14x forward free cash flow.",
  },
  {
    id: "val-11",
    topic: "valuation",
    question: "Why can two comparable companies trade at very different P/E ratios?",
    options: [
      "P/E is unaffected by growth",
      "Only accounting errors",
      "Different growth, risk and leverage expectations",
      "Market inefficiency alone",
    ],
    correct: 2,
    explanation:
      "P/E embeds expectations: higher growth or lower risk supports a higher multiple, and leverage distorts the E.",
  },
  {
    id: "val-12",
    topic: "valuation",
    question: "In a sum-of-the-parts valuation you would typically...",
    options: [
      "Apply one blended multiple to group EBITDA",
      "Ignore central costs",
      "Only use a DCF",
      "Value each division on its own peers' multiples and add them",
    ],
    correct: 3,
    explanation:
      "Conglomerate divisions have different economics, so each segment gets its own peer multiple, minus central costs and net debt.",
  },
  // M&A & LBO (extended)
  {
    id: "ma-7",
    topic: "ma_lbo",
    question: "In an LBO, higher entry leverage increases equity returns primarily because...",
    options: [
      "Interest is tax free",
      "Debt reduces the purchase price",
      "A smaller equity cheque captures the same absolute value creation",
      "It raises EBITDA",
    ],
    correct: 2,
    explanation:
      "Leverage concentrates value creation on a smaller equity base, amplifying returns (and risk).",
  },
  {
    id: "ma-8",
    topic: "ma_lbo",
    question: "Which is a typical revenue synergy, as opposed to a cost synergy?",
    options: [
      "Combining head offices",
      "Redundancy reductions",
      "Procurement savings",
      "Cross-selling products to the other company's customers",
    ],
    correct: 3,
    explanation:
      "Revenue synergies come from selling more; cost synergies from spending less. Markets discount revenue synergies more heavily.",
  },
  {
    id: "ma-9",
    topic: "ma_lbo",
    question: "A vendor due diligence report is prepared by...",
    options: [
      "The seller's advisers for prospective buyers",
      "The buyer's advisers for the buyer",
      "The regulator",
      "The target's auditors for the exchange",
    ],
    correct: 0,
    explanation:
      "In competitive sale processes the seller commissions VDD so all bidders work from the same information base.",
  },
  // Markets (extended)
  {
    id: "mkt-7",
    topic: "markets",
    question: "Duration of a bond measures...",
    options: [
      "Time to maturity only",
      "Credit risk",
      "Price sensitivity to interest rate changes",
      "Coupon frequency",
    ],
    correct: 2,
    explanation:
      "Duration approximates the percentage price change for a 1 percent move in yields; longer duration means bigger swings.",
  },
  {
    id: "mkt-8",
    topic: "markets",
    question: "If implied volatility rises and everything else stays constant, option prices...",
    options: ["Fall", "Only puts rise", "Stay flat", "Rise"],
    correct: 3,
    explanation:
      "Both calls and puts gain value with higher expected volatility: more chance of finishing deep in the money.",
  },
  {
    id: "mkt-9",
    topic: "markets",
    question: "Carry trade means...",
    options: [
      "Borrowing in a low-yield currency to invest in a higher-yield one",
      "Buying and holding equities",
      "Hedging FX exposure",
      "Trading commodities futures",
    ],
    correct: 0,
    explanation:
      "The trade earns the rate differential but loses badly if the funding currency appreciates sharply.",
  },
  // Brainteasers (extended)
  {
    id: "bt-7",
    topic: "brainteasers",
    question: "What is the probability that two people in a room of 23 share a birthday, roughly?",
    options: ["6 percent", "25 percent", "50 percent", "70 percent"],
    correct: 2,
    explanation:
      "The classic birthday paradox: with 23 people the probability crosses 50 percent, far earlier than intuition suggests.",
  },
  {
    id: "bt-8",
    topic: "brainteasers",
    question:
      "You flip a fair coin 5 times and get 5 heads. The probability the next flip is heads is...",
    options: ["Less than 1/2", "Cannot be determined", "More than 1/2", "1/2"],
    correct: 3,
    explanation:
      "Independent flips have no memory. (If the interviewer hints the coin may be biased, that is a different, Bayesian question.)",
  },
  {
    id: "bt-9",
    topic: "brainteasers",
    question: "Estimate 17 x 24 in your head.",
    options: ["408", "398", "388", "418"],
    correct: 0,
    explanation: "17 x 24 = 17 x 25 - 17 = 425 - 17 = 408. Mental shortcuts beat brute force.",
  },
  {
    id: "bt-10",
    topic: "brainteasers",
    question: "A stock doubles then halves on alternate days forever. Its long-run value...",
    options: [
      "Grows without bound",
      "Returns to its start each cycle",
      "Goes to zero",
      "Oscillates upward",
    ],
    correct: 1,
    explanation: "x2 then x0.5 is exactly x1 per cycle, so it cycles back to the starting price.",
  },
  // Commercial (extended)
  {
    id: "com-7",
    topic: "commercial",
    question: "Rising interest rates typically help which sector's earnings most directly?",
    options: ["Utilities", "Retail banks", "Real estate", "Consumer staples"],
    correct: 1,
    explanation:
      "Banks earn a spread between lending and deposit rates; higher rates usually widen net interest margins.",
  },
  {
    id: "com-8",
    topic: "commercial",
    question: "A share buyback tends to increase EPS because...",
    options: [
      "It raises net income",
      "It cuts costs",
      "It reduces the share count",
      "It defers tax",
    ],
    correct: 2,
    explanation:
      "The same earnings spread over fewer shares lifts EPS, though it does not by itself create operating value.",
  },
  {
    id: "com-9",
    topic: "commercial",
    question: "Why might a private company stay private rather than IPO in a weak market?",
    options: [
      "IPOs are cheaper in weak markets",
      "Private capital is unavailable",
      "Regulation bans IPOs in downturns",
      "Low valuations and volatile pricing make listing unattractive",
    ],
    correct: 3,
    explanation:
      "Weak markets depress IPO valuations and raise pricing risk; with deep private capital pools, companies can wait.",
  },
  {
    id: "com-6",
    topic: "commercial",
    question: "Why do investment banks care about league tables?",
    options: [
      "They are marketing proof of deal credentials used to win mandates",
      "Regulators require them",
      "They set banker pay directly",
      "They determine capital requirements",
    ],
    correct: 0,
    explanation:
      "League table rank is a pitch-book staple: clients pick advisers partly on demonstrated deal flow in their sector.",
  },

  // Accounting, second block
  {
    id: "acc-13",
    topic: "accounting",
    question: "Which single line item links the income statement to the balance sheet?",
    options: [
      "Net income flowing into retained earnings",
      "Gross profit flowing into inventory",
      "Revenue flowing into accounts receivable",
      "Operating income flowing into cash",
    ],
    correct: 0,
    explanation:
      "Net income closes into retained earnings within shareholders' equity. That is the link interviewers want when they ask you to connect the statements.",
  },
  {
    id: "acc-14",
    topic: "accounting",
    question: "A company buys 100 of inventory in cash. What happens across the three statements?",
    options: [
      "Net income falls 100 and cash falls 100",
      "No income statement impact; inventory up 100, cash down 100, operating outflow of 100",
      "An investing outflow of 100 and net income falls 100",
      "Only the balance sheet moves, with no cash flow statement impact",
    ],
    correct: 1,
    explanation:
      "Buying inventory is an asset swap, so nothing hits the income statement until the goods are sold and the cost moves to COGS. The cash leaves through working capital in operating activities.",
  },
  {
    id: "acc-15",
    topic: "accounting",
    question: "A company records a 40 accrued expense it has not yet paid. What is the effect?",
    options: [
      "Net income unchanged, cash down 40",
      "Net income down 40, cash down 40",
      "Net income down 40 pre-tax, cash unchanged, accrued liabilities up 40",
      "Net income up 40, liabilities down 40",
    ],
    correct: 2,
    explanation:
      "Accrual accounting books the expense when it is incurred, not when it is paid. The unpaid amount sits as a liability, so cash is untouched this period.",
  },
  {
    id: "acc-16",
    topic: "accounting",
    question: "In a period of rising input prices, what does LIFO do relative to FIFO?",
    options: [
      "No difference, because both use the same cost pool",
      "Lower COGS, higher net income, higher cash taxes",
      "Higher COGS and higher net income",
      "Higher COGS, lower net income, lower cash taxes",
    ],
    correct: 3,
    explanation:
      "LIFO expenses the newest and therefore most expensive units first, so COGS is higher and reported profit and tax are lower. Ending inventory is left holding older, cheaper costs.",
  },
  {
    id: "acc-17",
    topic: "accounting",
    question: "What does a deferred revenue balance represent?",
    options: [
      "Cash collected before the product or service has been delivered",
      "Revenue earned but not yet billed to the customer",
      "A receivable the company expects to write off",
      "Revenue recognised early to hit a target",
    ],
    correct: 0,
    explanation:
      "The company has the cash but still owes the customer something, so it is a liability. It unwinds into revenue as the obligation is performed, which is why software and subscription models carry large balances.",
  },
  {
    id: "acc-18",
    topic: "accounting",
    question:
      "A company writes down inventory by 100. At a 25 percent tax rate, what happens to cash?",
    options: [
      "Cash falls 100",
      "Cash rises 25",
      "Cash falls 75",
      "Cash is unchanged because write-downs are non-cash",
    ],
    correct: 1,
    explanation:
      "Pre-tax income falls 100 so net income falls 75, but the 100 write-down is non-cash and gets added back. The net effect is the 25 of tax saved.",
  },
  {
    id: "acc-19",
    topic: "accounting",
    question:
      "A company books a 200 goodwill impairment that is not tax deductible. What happens to cash?",
    options: [
      "Cash falls 200",
      "Cash rises 50 from the tax shield",
      "Cash is completely unchanged",
      "Cash falls 150",
    ],
    correct: 2,
    explanation:
      "The charge is non-cash, so it is added straight back on the cash flow statement. Because it is not deductible there is no tax saving either, so cash does not move at all.",
  },
  {
    id: "acc-20",
    topic: "accounting",
    question: "Days sales outstanding rises from 40 to 55. What does that do to cash flow?",
    options: [
      "Improves it, because revenue is growing",
      "Improves it, because receivables are an asset",
      "No effect, because DSO is not a cash metric",
      "Worsens it, because more cash is tied up in receivables",
    ],
    correct: 3,
    explanation:
      "Customers are taking longer to pay, so receivables grow and that increase is a use of cash in working capital. Rising DSO is a classic early warning of stretched collections or channel stuffing.",
  },
  {
    id: "acc-21",
    topic: "accounting",
    question: "What is the cash conversion cycle?",
    options: ["DSO + DIO - DPO", "DSO + DIO + DPO", "DIO - DSO + DPO", "DPO - DSO - DIO"],
    correct: 0,
    explanation:
      "It is how long cash is locked in operations: the time to sell inventory plus the time to collect from customers, less the time you take to pay suppliers. Lower is better, and it can be negative for supermarkets.",
  },
  {
    id: "acc-22",
    topic: "accounting",
    question: "What typically creates a deferred tax liability?",
    options: [
      "Carrying forward net operating losses",
      "Tax depreciation running ahead of book depreciation",
      "Paying tax in advance of the accounting charge",
      "Recognising revenue later for tax than for book",
    ],
    correct: 1,
    explanation:
      "Accelerated capital allowances mean less tax is paid now and more later. The timing difference sits on the balance sheet as a liability until it reverses.",
  },
  {
    id: "acc-23",
    topic: "accounting",
    question: "Under IFRS 16, how does a lessee account for a normal property lease?",
    options: [
      "As an operating expense only, with nothing on the balance sheet",
      "As a contingent liability disclosed in the notes",
      "As a right-of-use asset and a matching lease liability on the balance sheet",
      "As an investing outflow spread over the lease term",
    ],
    correct: 2,
    explanation:
      "IFRS 16 pulled operating leases on balance sheet, so the rent charge splits into depreciation and interest. It inflates reported EBITDA and net debt, which matters when you compare leverage across periods or against US GAAP peers.",
  },
  {
    id: "acc-24",
    topic: "accounting",
    question:
      "A software firm capitalises development costs instead of expensing them. In year one, what happens?",
    options: [
      "EBITDA and net income both fall",
      "EBITDA is unchanged but net income falls",
      "Free cash flow rises sharply",
      "EBITDA and net income both rise, and capex rises",
    ],
    correct: 3,
    explanation:
      "The cost moves out of opex and into capex, flattering EBITDA and near-term profit while amortisation drags on later years. Free cash flow is broadly unchanged, which is why analysts watch capitalisation policy closely.",
  },
  {
    id: "acc-25",
    topic: "accounting",
    question: "Why can EBITDA differ sharply from operating cash flow?",
    options: [
      "EBITDA ignores working capital swings and cash taxes",
      "EBITDA excludes depreciation but operating cash flow includes it",
      "Operating cash flow excludes revenue",
      "They cannot differ once you adjust for interest",
    ],
    correct: 0,
    explanation:
      "EBITDA is a pre-working-capital, pre-tax measure, so a company can grow EBITDA while bleeding cash into receivables and inventory. That gap is where a lot of accounting blow-ups hide.",
  },
  {
    id: "acc-26",
    topic: "accounting",
    question:
      "A parent owns 70 percent of a subsidiary and consolidates it. What does the income statement show?",
    options: [
      "70 percent of the subsidiary's revenue",
      "100 percent of revenue, with a non-controlling interest deduction below net income",
      "Only the dividends received from the subsidiary",
      "The subsidiary's profit as a single equity-method line",
    ],
    correct: 1,
    explanation:
      "Control means full consolidation, so all the revenue comes in and the 30 percent the parent does not own is stripped out near the bottom. Equity-method accounting is for stakes with influence but not control.",
  },
  {
    id: "acc-27",
    topic: "accounting",
    question: "An increase in accounts payable is...",
    options: [
      "A use of cash",
      "An investing outflow",
      "A source of cash",
      "Neutral for the cash flow statement",
    ],
    correct: 2,
    explanation:
      "Paying suppliers more slowly keeps cash in the business, so the increase is added back in working capital. Stretching payables is a real but finite lever.",
  },
  {
    id: "acc-28",
    topic: "accounting",
    question: "Which statement is a snapshot at a point in time rather than a record of a period?",
    options: [
      "The income statement",
      "The cash flow statement",
      "The statement of comprehensive income",
      "The balance sheet",
    ],
    correct: 3,
    explanation:
      "The balance sheet is dated at one instant; the other statements cover a span. That is why balance sheet items are averaged when you build ratios against flow measures.",
  },
  {
    id: "acc-29",
    topic: "accounting",
    question: "A company issues 500 of new shares for cash. What happens?",
    options: [
      "Cash up 500, equity up 500, financing inflow of 500",
      "Net income rises 500",
      "Revenue rises 500",
      "Cash up 500 and liabilities up 500",
    ],
    correct: 0,
    explanation:
      "Raising equity never touches the income statement. Cash and share capital both rise and the inflow sits in financing activities.",
  },
  {
    id: "acc-30",
    topic: "accounting",
    question:
      "Depreciation rises by 10 at a company that pays no tax. What happens to net income and cash flow?",
    options: [
      "Net income falls 10, cash flow falls 10",
      "Net income falls 10, cash flow unchanged",
      "Net income unchanged, cash flow rises 10",
      "Both fall by 10",
    ],
    correct: 1,
    explanation:
      "With no tax there is no shield, so the extra non-cash charge is added straight back and cash is flat. This is the control case that shows the usual cash benefit comes purely from tax.",
  },
  {
    id: "acc-31",
    topic: "accounting",
    question: "In a three-statement model, what tells you the model is actually working?",
    options: [
      "Revenue grows every year",
      "EBITDA margin stays constant",
      "Ending cash on the cash flow statement ties to balance sheet cash and the balance sheet balances",
      "Net income is always positive",
    ],
    correct: 2,
    explanation:
      "The circular link between the statements is self-checking: if the balance sheet balances and cash ties out, the plumbing is right. Modelling tests are usually a hunt for the line that breaks this.",
  },
  {
    id: "acc-32",
    topic: "accounting",
    question: "What is the allowance for doubtful accounts?",
    options: [
      "A liability for disputed supplier invoices",
      "An equity account for prior-year losses",
      "A reserve held in cash against bad debts",
      "A contra-asset that reduces gross receivables to the amount expected to be collected",
    ],
    correct: 3,
    explanation:
      "It sits against receivables rather than as a liability, and topping it up is a non-cash charge to the income statement. A shrinking allowance against rising receivables is worth questioning.",
  },
  {
    id: "acc-33",
    topic: "accounting",
    question: "Where does interest expense appear relative to operating income?",
    options: [
      "Below it, reducing pre-tax income",
      "Above it, inside operating expenses",
      "It never touches the income statement",
      "Inside cost of goods sold",
    ],
    correct: 0,
    explanation:
      "Interest is a financing cost, so it sits below the operating line. That separation is what lets you compare operating performance across companies with different capital structures.",
  },
  {
    id: "acc-34",
    topic: "accounting",
    question: "A company repays 100 of debt principal. What is the effect?",
    options: [
      "Net income falls 100",
      "Financing outflow of 100, no income statement impact",
      "Operating cash flow falls 100",
      "An investing outflow of 100",
    ],
    correct: 1,
    explanation:
      "Principal repayment is a balance sheet transaction between cash and debt, recorded in financing. Only the interest on the debt ever reaches the income statement.",
  },
  {
    id: "acc-35",
    topic: "accounting",
    question:
      "A company recognises revenue it has not yet billed. What does that do to the cash flow statement?",
    options: [
      "Nothing, because revenue is always cash",
      "It creates a financing inflow",
      "Operating cash flow comes in below net income as receivables build",
      "Operating cash flow exceeds net income",
    ],
    correct: 2,
    explanation:
      "Profit is recognised now but the cash arrives later, so the growth in receivables is subtracted in working capital. A persistent gap between net income and operating cash flow is a quality-of-earnings flag.",
  },
  {
    id: "acc-36",
    topic: "accounting",
    question: "A machine with book value 60 is sold for 100. How does that flow through?",
    options: [
      "A 100 gain in net income and a 100 investing inflow",
      "No income statement impact and 60 of investing proceeds",
      "A 40 investing inflow only",
      "A 40 gain in net income, that gain subtracted in operating cash flow, and 100 of investing proceeds",
    ],
    correct: 3,
    explanation:
      "Only the 40 above book value is a gain. It is stripped out of operating cash flow to avoid double counting because the full 100 of proceeds is already shown in investing.",
  },

  // Valuation, second block
  {
    id: "val-13",
    topic: "valuation",
    question: "Which multiple is most useful for a fast-growing company with negative EBITDA?",
    options: ["EV/Revenue", "EV/EBITDA", "P/E", "PEG"],
    correct: 0,
    explanation:
      "Any multiple built on a negative denominator is meaningless, so you move up the income statement to revenue. You then have to argue separately about the margin the business will eventually reach.",
  },
  {
    id: "val-14",
    topic: "valuation",
    question:
      "If you discount levered free cash flow, what discount rate do you use and what do you get?",
    options: [
      "WACC, giving enterprise value",
      "Cost of equity, giving equity value directly",
      "Cost of debt, giving enterprise value",
      "Risk-free rate, giving equity value",
    ],
    correct: 1,
    explanation:
      "Levered cash flow is what is left for shareholders after debt service, so it belongs to equity holders and is discounted at their required return. The output is equity value with no net debt bridge needed.",
  },
  {
    id: "val-15",
    topic: "valuation",
    question: "Which is the correct build for unlevered free cash flow?",
    options: [
      "Net income + D&A - capex - change in working capital",
      "EBITDA - capex - cash taxes - interest",
      "EBIT x (1 - tax rate) + D&A - capex - change in working capital",
      "EBIT + D&A - capex - dividends",
    ],
    correct: 2,
    explanation:
      "You start from EBIT so the figure is before financing, tax it at the marginal rate, then add back non-cash charges and subtract reinvestment. Getting this build wrong is the most common way a DCF question falls apart.",
  },
  {
    id: "val-16",
    topic: "valuation",
    question: "In the WACC formula, how does the cost of debt enter?",
    options: [
      "At its pre-tax yield",
      "At the same rate as equity",
      "At the risk-free rate",
      "On an after-tax basis, multiplied by (1 - tax rate)",
    ],
    correct: 3,
    explanation:
      "Interest is tax deductible, so the true economic cost to the company is lower than the coupon. That deduction is the entire source of the tax shield that makes leverage attractive.",
  },
  {
    id: "val-17",
    topic: "valuation",
    question:
      "A peer has a levered beta of 1.5, D/E of 0.5 and a 25 percent tax rate. Its unlevered beta is roughly...",
    options: ["1.09", "0.75", "1.20", "2.06"],
    correct: 0,
    explanation:
      "Unlevered beta is levered beta divided by (1 + (1 - t) x D/E), so 1.5 / 1.375 is about 1.09. You strip out each peer's capital structure before relevering at your target's own mix.",
  },
  {
    id: "val-18",
    topic: "valuation",
    question:
      "With a risk-free rate of 4 percent, beta of 1.2 and an equity risk premium of 5 percent, CAPM gives a cost of equity of...",
    options: ["9 percent", "10 percent", "11 percent", "6 percent"],
    correct: 1,
    explanation:
      "CAPM is the risk-free rate plus beta times the equity risk premium, so 4 + (1.2 x 5) = 10 percent. Interviewers often follow up by asking what a beta above one implies about the business.",
  },
  {
    id: "val-19",
    topic: "valuation",
    question: "What does the mid-year convention do to a DCF value?",
    options: [
      "Lowers it, because cash arrives later",
      "Leaves it unchanged",
      "Raises it, because cash is assumed to arrive evenly through the year rather than at year end",
      "Only affects the terminal value",
    ],
    correct: 2,
    explanation:
      "Discounting each year at the half-year point shortens the effective discounting period, which lifts every present value slightly. It is the more realistic assumption for a business that collects cash continuously.",
  },
  {
    id: "val-20",
    topic: "valuation",
    question:
      "Why cross-check an exit multiple terminal value against the perpetuity growth method?",
    options: [
      "Regulators require both methods",
      "To calculate the tax rate",
      "Because the exit multiple method is always wrong",
      "To confirm the implied growth rate is not absurd",
    ],
    correct: 3,
    explanation:
      "Backing out the growth rate implied by your exit multiple is a sanity check: if it implies 6 percent forever, the multiple is too high. Good bankers run the two methods against each other rather than picking one.",
  },
  {
    id: "val-21",
    topic: "valuation",
    question: "Why is cost of equity higher than cost of debt for the same company?",
    options: [
      "Equity is a residual claim, ranks last and has no tax shield",
      "Equity holders are paid first in a wind-up",
      "Debt is riskier but cheaper to issue",
      "Regulators cap the cost of debt",
    ],
    correct: 0,
    explanation:
      "Shareholders get whatever is left after lenders are paid, with no contractual coupon and no seniority, so they demand more. The tax deductibility of interest widens the gap further.",
  },
  {
    id: "val-22",
    topic: "valuation",
    question: "All else equal, raising WACC in a DCF...",
    options: [
      "Raises the valuation",
      "Lowers the valuation, and hits the terminal value hardest",
      "Only affects the forecast period",
      "Has no effect once terminal value is included",
    ],
    correct: 1,
    explanation:
      "A higher discount rate shrinks every present value, and the terminal value is the furthest out so it suffers most. This is why small WACC changes swing a DCF so violently.",
  },
  {
    id: "val-23",
    topic: "valuation",
    question: "The treasury stock method is used to...",
    options: [
      "Value a company's treasury holdings",
      "Convert net debt into gross debt",
      "Calculate diluted shares from in-the-money options and warrants",
      "Adjust EBITDA for share-based payments",
    ],
    correct: 2,
    explanation:
      "It assumes options are exercised and the proceeds are used to buy back stock at the market price, leaving a net share increase. You need it to get a correct fully diluted equity value.",
  },
  {
    id: "val-24",
    topic: "valuation",
    question: "Net debt is...",
    options: [
      "Total debt plus cash",
      "Debt minus receivables",
      "Long-term debt only",
      "Total debt minus cash and cash equivalents",
    ],
    correct: 3,
    explanation:
      "Cash could in principle be used to retire debt tomorrow, so only the net position is a claim on the business. That is why an acquirer is really paying enterprise value plus the net debt it takes on.",
  },
  {
    id: "val-25",
    topic: "valuation",
    question: "Why is minority interest added when bridging from equity value to enterprise value?",
    options: [
      "Because the income statement consolidates 100 percent of the subsidiary's EBITDA",
      "Because it is a form of debt",
      "Because minorities have voting control",
      "It is not added; it is subtracted",
    ],
    correct: 0,
    explanation:
      "The denominator of your multiple includes the whole subsidiary, so the numerator has to as well or the ratio is inconsistent. Every EV bridge item exists to match the numerator to the metric underneath.",
  },
  {
    id: "val-26",
    topic: "valuation",
    question:
      "For a growing company, how does the NTM multiple usually compare to the LTM multiple?",
    options: [
      "Higher, because forecasts are optimistic",
      "Lower, because next year's earnings are larger",
      "Identical, since price is the same",
      "It depends entirely on leverage",
    ],
    correct: 1,
    explanation:
      "Same price over a bigger forward number gives a smaller multiple. Always check whether a comps table is on a historical or forward basis before you compare anything.",
  },
  {
    id: "val-27",
    topic: "valuation",
    question: "Why do you calendarise financials in a comps analysis?",
    options: [
      "To convert currencies",
      "To adjust for inflation",
      "To put companies with different fiscal year ends on the same period basis",
      "To restate under a single accounting standard",
    ],
    correct: 2,
    explanation:
      "A March year end and a December year end are not comparable straight off the page, so you rebuild the periods to align. Skipping it quietly corrupts the whole comps set.",
  },
  {
    id: "val-28",
    topic: "valuation",
    question:
      "You are valuing a minority stake in a listed company. Which reference set is most appropriate?",
    options: [
      "Precedent transactions, because they reflect real deals",
      "The company's own historical cost",
      "Liquidation value",
      "Trading comps, because they reflect minority stakes without a control premium",
    ],
    correct: 3,
    explanation:
      "Public market prices are precisely what a non-controlling share is worth. Precedent transactions embed a premium for control that a minority buyer is not getting.",
  },
  {
    id: "val-29",
    topic: "valuation",
    question: "When is a DCF least reliable?",
    options: [
      "For an early-stage company where nearly all value sits in the terminal value",
      "For a mature utility with regulated returns",
      "For a company with stable margins",
      "For a business with predictable capex",
    ],
    correct: 0,
    explanation:
      "If the forecast years contribute almost nothing, the answer is really one guess about the distant future dressed up as arithmetic. The honest response is to widen the sensitivity range rather than defend a single number.",
  },
  {
    id: "val-30",
    topic: "valuation",
    question:
      "A company evaluates a project much riskier than its existing business. What rate should it use?",
    options: [
      "The firm's WACC, for consistency",
      "A discount rate reflecting the project's own risk",
      "The cost of debt, since the project is debt funded",
      "The risk-free rate plus inflation",
    ],
    correct: 1,
    explanation:
      "The discount rate belongs to the risk of the cash flows, not to whoever happens to own them. Using a blended firm WACC systematically overvalues risky projects and starves safe ones.",
  },
  {
    id: "val-31",
    topic: "valuation",
    question: "What is a sensible ceiling on the terminal growth rate?",
    options: [
      "The company's historical growth rate",
      "The WACC",
      "Long-run nominal GDP growth or inflation",
      "The equity risk premium",
    ],
    correct: 2,
    explanation:
      "Anything above the economy's growth means the company eventually becomes the whole economy, which is not a defensible assumption. In practice most models sit somewhere between inflation and nominal GDP.",
  },
  {
    id: "val-32",
    topic: "valuation",
    question: "Which change raises a company's WACC?",
    options: [
      "A fall in the risk-free rate",
      "Refinancing debt at a lower coupon",
      "A rise in the corporate tax rate, all else equal",
      "A rise in equity beta",
    ],
    correct: 3,
    explanation:
      "Higher beta means shareholders demand more, pushing up the equity leg and the blended rate. A higher tax rate actually works the other way by deepening the interest tax shield.",
  },
  {
    id: "val-33",
    topic: "valuation",
    question: "Why might you prefer EV/EBIT to EV/EBITDA when comparing two companies?",
    options: [
      "EBIT is after depreciation, so it reflects differences in capital intensity",
      "EBIT is easier to forecast",
      "EBIT excludes tax distortions",
      "EBITDA is not comparable across countries",
    ],
    correct: 0,
    explanation:
      "EBITDA treats a heavy manufacturer and an asset-light software firm as if their reinvestment needs were the same. Depreciation is a rough proxy for maintenance capex, so leaving it in restores some of that difference.",
  },
  {
    id: "val-34",
    topic: "valuation",
    question: "Which pair of assumptions typically dominates a DCF sensitivity table?",
    options: [
      "Revenue growth and gross margin",
      "WACC and terminal growth rate",
      "Tax rate and working capital",
      "Capex and depreciation",
    ],
    correct: 1,
    explanation:
      "Both feed the terminal value, which is usually the majority of the total, so small moves produce huge swings. That is exactly why the output is presented as a range rather than one number.",
  },
  {
    id: "val-35",
    topic: "valuation",
    question: "Why do you not use enterprise value multiples to value a bank?",
    options: [
      "Banks do not report EBITDA",
      "Banks are always valued on revenue",
      "Debt is raw material for a bank rather than financing, so net debt is not meaningful",
      "Regulators forbid it",
    ],
    correct: 2,
    explanation:
      "Deposits and borrowings are the input to a bank's business, so stripping them out as capital structure makes no sense. Banks are valued on equity metrics such as P/E, price to book and return on tangible equity.",
  },
  {
    id: "val-36",
    topic: "valuation",
    question: "What does a football field chart show?",
    options: [
      "A single point valuation from the preferred method",
      "Sensitivity of EPS to synergies",
      "The share price over the last year",
      "The valuation range produced by each methodology, side by side",
    ],
    correct: 3,
    explanation:
      "Each bar is the low-to-high range from one approach, so the overlap between bars is where the defensible value sits. It is the standard way a bank presents value without pretending to false precision.",
  },

  // M&A and LBO, second block
  {
    id: "ma-10",
    topic: "ma_lbo",
    question:
      "An acquirer funds a deal entirely from cash earning 2 percent after tax. The target trades on a P/E of 20. The deal is...",
    options: [
      "Dilutive, because cash is being spent",
      "Accretive, because the 5 percent earnings yield exceeds the 2 percent forgone",
      "Neutral, because cash and earnings offset",
      "Impossible to tell without the acquirer's P/E",
    ],
    correct: 1,
    explanation:
      "A P/E of 20 is an earnings yield of 5 percent. You are giving up 2 percent of interest to buy 5 percent of earnings, so EPS rises. For a cash deal the acquirer's own P/E is irrelevant.",
  },
  {
    id: "ma-11",
    topic: "ma_lbo",
    question: "How is goodwill calculated in an acquisition?",
    options: [
      "Purchase price minus the target's book equity",
      "The premium over the target's 52-week high",
      "Purchase price minus the fair value of net identifiable assets acquired",
      "The value of expected synergies",
    ],
    correct: 2,
    explanation:
      "You first write identifiable assets and liabilities up or down to fair value, and whatever the price exceeds that by becomes goodwill. It is the accounting plug for brand, workforce and expected synergies.",
  },
  {
    id: "ma-12",
    topic: "ma_lbo",
    question:
      "A sponsor buys a business for 1,000 using 600 of debt. Five years later it sells for 1,400 having repaid 200 of debt. What is the money multiple on equity?",
    options: ["1.4x", "2.0x", "3.0x", "2.5x"],
    correct: 3,
    explanation:
      "Equity in was 400. At exit the debt is 400, so equity out is 1,400 minus 400, or 1,000. That is 2.5x, and note that more than half the gain came from paying down debt rather than from the sale price.",
  },
  {
    id: "ma-13",
    topic: "ma_lbo",
    question: "A fund doubles its money in three years. The approximate IRR is...",
    options: ["26 percent", "20 percent", "33 percent", "40 percent"],
    correct: 0,
    explanation:
      "The cube root of 2 is about 1.26, so roughly 26 percent. Memorising a few of these (2x in 3 years, 2x in 5 years at about 15 percent, 3x in 5 years at about 25 percent) saves you in a live interview.",
  },
  {
    id: "ma-14",
    topic: "ma_lbo",
    question: "In an LBO sources and uses table, what belongs on the sources side?",
    options: [
      "The purchase of target equity",
      "New debt, sponsor equity and any cash on the target's balance sheet used",
      "Refinancing of existing debt",
      "Transaction fees",
    ],
    correct: 1,
    explanation:
      "Sources are where the money comes from and uses are where it goes, and the two must tie exactly. Buying the equity, repaying existing debt and paying fees are all uses.",
  },
  {
    id: "ma-15",
    topic: "ma_lbo",
    question:
      "Why does a private equity firm use debt rather than funding a deal entirely with equity?",
    options: [
      "Debt is risk-free",
      "Lenders take the downside risk",
      "It amplifies equity returns, brings a tax shield and imposes cash discipline",
      "It reduces the purchase price",
    ],
    correct: 2,
    explanation:
      "A smaller equity cheque captures the same absolute value creation, interest is deductible, and mandatory repayments force management to run for cash. The same leverage magnifies losses if the business underperforms.",
  },
  {
    id: "ma-16",
    topic: "ma_lbo",
    question: "What is a dividend recapitalisation?",
    options: [
      "Reinvesting dividends into the business",
      "Paying the management team in shares",
      "Converting preferred shares into ordinary shares",
      "Raising new debt to pay a dividend to the sponsor before exit",
    ],
    correct: 3,
    explanation:
      "It pulls cash out early and de-risks the sponsor's position without selling the company. It also re-levers the business, so it is unpopular with lenders and existing creditors.",
  },
  {
    id: "ma-17",
    topic: "ma_lbo",
    question: "Writing up a target's fixed assets to fair value in a deal typically creates...",
    options: [
      "A deferred tax liability, because book depreciation now exceeds tax depreciation",
      "A deferred tax asset",
      "Additional goodwill",
      "An immediate cash tax refund",
    ],
    correct: 0,
    explanation:
      "The write-up raises depreciation for accounting but usually not for tax, so book profit falls faster than taxable profit. That timing difference is booked as a deferred tax liability, which also increases goodwill.",
  },
  {
    id: "ma-18",
    topic: "ma_lbo",
    question: "Under IFRS and US GAAP, what happens to goodwill after an acquisition?",
    options: [
      "It is amortised over 20 years",
      "It is not amortised but is tested for impairment",
      "It is amortised over the useful life of the assets",
      "It is written off immediately against equity",
    ],
    correct: 1,
    explanation:
      "Goodwill sits on the balance sheet indefinitely and is only written down when the acquired business underperforms. That is why large impairments are read as an admission of overpaying.",
  },
  {
    id: "ma-19",
    topic: "ma_lbo",
    question: "Why might an acquirer prefer to pay in its own stock?",
    options: [
      "Stock deals always close faster",
      "Stock deals avoid regulatory review",
      "It preserves cash, shares deal risk with the target, and is attractive when the acquirer's shares look richly valued",
      "Shareholders cannot vote on stock deals",
    ],
    correct: 2,
    explanation:
      "Issuing paper you believe is expensive is cheap financing, and target holders keep exposure to the combined upside. The cost is permanent dilution and a share price that becomes part of the negotiation.",
  },
  {
    id: "ma-20",
    topic: "ma_lbo",
    question: "What is a reverse break fee?",
    options: [
      "A fee the target pays if it walks away",
      "A penalty for late completion",
      "The adviser's success fee",
      "A fee the buyer pays the target if the deal fails on the buyer's side, such as financing or antitrust",
    ],
    correct: 3,
    explanation:
      "It compensates the target for the disruption of a deal that collapses for reasons within the buyer's control. Size is a live negotiation point in any deal carrying real regulatory risk.",
  },
  {
    id: "ma-21",
    topic: "ma_lbo",
    question: "Which is NOT a normal exit route for a private equity sponsor?",
    options: [
      "Transferring the company to its lenders at par",
      "Secondary buyout to another sponsor",
      "IPO",
      "Trade sale to a strategic buyer",
    ],
    correct: 0,
    explanation:
      "Trade sale, sponsor-to-sponsor sale and IPO are the three standard routes. Handing the keys to lenders is what happens in a restructuring, not an exit.",
  },
  {
    id: "ma-22",
    topic: "ma_lbo",
    question: "In an LBO capital structure, which ranks most senior?",
    options: [
      "Mezzanine debt",
      "Senior secured term loans",
      "Subordinated notes",
      "Sponsor equity",
    ],
    correct: 1,
    explanation:
      "Senior secured lenders have security over the assets and are paid first, so they accept the lowest return. Each step down the stack takes more risk and demands more yield.",
  },
  {
    id: "ma-23",
    topic: "ma_lbo",
    question: "What is the difference between a maintenance covenant and an incurrence covenant?",
    options: [
      "Incurrence covenants are tested quarterly",
      "Maintenance covenants apply to equity holders only",
      "Maintenance covenants are tested periodically; incurrence covenants bite only when the company takes an action",
      "There is no practical difference",
    ],
    correct: 2,
    explanation:
      "A maintenance covenant means the borrower has to keep passing a leverage or coverage test every quarter. Incurrence-only structures, common in covenant-lite loans, only test when new debt is raised or a dividend paid.",
  },
  {
    id: "ma-24",
    topic: "ma_lbo",
    question: "What does a cash sweep do in an LBO model?",
    options: [
      "Pays surplus cash to the sponsor each year",
      "Funds working capital growth",
      "Moves cash between subsidiaries",
      "Uses surplus cash to repay debt ahead of schedule",
    ],
    correct: 3,
    explanation:
      "Excess free cash is automatically applied to the debt balance, which lowers interest and compounds the deleveraging. It is the mechanism that turns steady cash generation into equity value.",
  },
  {
    id: "ma-25",
    topic: "ma_lbo",
    question:
      "A sponsor assumes it exits at the same multiple it paid. Why is that the standard base case?",
    options: [
      "It forces returns to come from operations and deleveraging rather than from a market re-rating",
      "Multiples never change",
      "Lenders require it",
      "It maximises the modelled IRR",
    ],
    correct: 0,
    explanation:
      "Assuming multiple expansion is assuming the market does your work for you, which no investment committee will accept. Flat multiples make the underwriting case rest on things the sponsor can influence.",
  },
  {
    id: "ma-26",
    topic: "ma_lbo",
    question: "What is a management rollover?",
    options: [
      "Replacing the management team at closing",
      "Management reinvesting part of their sale proceeds into the new equity",
      "Deferring management bonuses",
      "Rolling debt into the next maturity",
    ],
    correct: 1,
    explanation:
      "Keeping management invested alongside the sponsor aligns incentives for the next holding period. Buyers usually read a refusal to roll over as a signal about management's own view of the plan.",
  },
  {
    id: "ma-27",
    topic: "ma_lbo",
    question: "An earn-out is used mainly to...",
    options: [
      "Reduce the buyer's tax bill",
      "Guarantee the seller a minimum price",
      "Bridge a valuation gap by making part of the price contingent on future performance",
      "Avoid regulatory approval",
    ],
    correct: 2,
    explanation:
      "When buyer and seller disagree about the forecast, the earn-out lets the business settle the argument. They are common in founder-led deals and a frequent source of later disputes.",
  },
  {
    id: "ma-28",
    topic: "ma_lbo",
    question:
      "Under the UK Takeover Code, acquiring interests in shares carrying what percentage of voting rights triggers a mandatory offer?",
    options: ["10 percent", "25 percent", "50 percent", "30 percent"],
    correct: 3,
    explanation:
      "Rule 9 requires a cash offer for all remaining shares once a party and its concert parties reach 30 percent. It is a UK-specific detail that impresses in interviews for London M&A teams.",
  },
  {
    id: "ma-29",
    topic: "ma_lbo",
    question: "A UK scheme of arrangement requires approval from...",
    options: [
      "75 percent by value of those voting, plus a majority in number",
      "A simple majority of shares voted",
      "90 percent of all shareholders",
      "The board only",
    ],
    correct: 0,
    explanation:
      "The higher bar is the trade-off for a scheme delivering 100 percent of the shares in one step via court sanction. A contractual offer has a lower threshold but can leave a minority behind.",
  },
  {
    id: "ma-30",
    topic: "ma_lbo",
    question: "Why is EPS accretion a poor test of whether a deal creates value?",
    options: [
      "EPS is not audited",
      "A deal can lift EPS while still destroying value if the acquirer overpays or takes on more risk",
      "EPS ignores revenue",
      "Accretion is illegal to disclose",
    ],
    correct: 1,
    explanation:
      "Buying a lower multiple company with cheap debt mechanically lifts EPS regardless of whether the price was sensible. Value comes from paying less than the business is worth to you, which is a different question.",
  },
  {
    id: "ma-31",
    topic: "ma_lbo",
    question: "In an LBO, which return driver is entirely within the sponsor's control?",
    options: [
      "Exit multiple",
      "Credit market conditions at exit",
      "Debt paydown from operating cash flow",
      "Sector sentiment",
    ],
    correct: 2,
    explanation:
      "Multiple expansion depends on the market and is a bonus rather than a plan. Generating cash and using it to retire debt is the one lever the sponsor and management own outright.",
  },
  {
    id: "ma-32",
    topic: "ma_lbo",
    question: "What does a cash-free debt-free transaction mean?",
    options: [
      "The buyer pays no cash",
      "The target has no working capital",
      "There is no financing in the deal",
      "The seller keeps the cash and repays the debt, and the price is effectively enterprise value",
    ],
    correct: 3,
    explanation:
      "It is the standard basis for private company deals, with the equity price then derived by a completion accounts bridge. Disputes usually land on what counts as debt-like and on the normalised working capital target.",
  },
  {
    id: "ma-33",
    topic: "ma_lbo",
    question: "Typical leverage on a mid-market LBO in a normal credit market is roughly...",
    options: [
      "4x to 6x EBITDA",
      "1x to 2x EBITDA",
      "9x to 12x EBITDA",
      "It is set by the equity risk premium",
    ],
    correct: 0,
    explanation:
      "Most sponsors underwrite somewhere in the four to six times range, flexing with the sector's cash conversion and the credit cycle. Highly stable businesses such as software can support more.",
  },
  {
    id: "ma-34",
    topic: "ma_lbo",
    question: "Cost synergies are usually valued more highly than revenue synergies because...",
    options: [
      "They are tax free",
      "They are more within the acquirer's control and easier to evidence",
      "They arrive later",
      "Regulators only allow cost synergies",
    ],
    correct: 1,
    explanation:
      "Closing a site or removing a duplicated function is a decision the buyer can simply make. Cross-selling depends on customers behaving as hoped, so the market discounts it heavily.",
  },
  {
    id: "ma-35",
    topic: "ma_lbo",
    question: "What is a poison pill designed to do?",
    options: [
      "Reward management for accepting a bid",
      "Force a sale of the company",
      "Make a hostile acquisition prohibitively expensive by allowing other shareholders to buy discounted shares",
      "Guarantee a minimum bid price",
    ],
    correct: 2,
    explanation:
      "It dilutes a hostile bidder once it crosses a set stake, pushing it to negotiate with the board instead. UK boards have far less scope for this than US ones because the Takeover Code restricts frustrating actions.",
  },
  {
    id: "ma-36",
    topic: "ma_lbo",
    question: "In a merger model, why does the acquirer's own cost of debt matter?",
    options: [
      "It sets the purchase price",
      "It is used to discount synergies",
      "It determines the exchange ratio",
      "Interest on acquisition debt reduces combined net income and therefore the accretion",
    ],
    correct: 3,
    explanation:
      "Every extra point of financing cost eats into the earnings the deal adds. That is why the same acquisition can be accretive for a highly rated buyer and dilutive for a weaker one.",
  },

  // Markets and economics, second block
  {
    id: "mkt-10",
    topic: "markets",
    question: "A bond trades above par. What does that tell you?",
    options: [
      "Its coupon is below its yield to maturity",
      "Its coupon is above its yield to maturity",
      "It is close to default",
      "It must be a zero-coupon bond",
    ],
    correct: 1,
    explanation:
      "Investors pay a premium for an above-market coupon, and that premium erodes toward par as the bond approaches maturity. A discount bond is the mirror image.",
  },
  {
    id: "mkt-11",
    topic: "markets",
    question: "Positive convexity in a vanilla bond means...",
    options: [
      "Price falls faster than duration predicts when yields drop",
      "Duration is constant across yields",
      "The gain from a yield fall exceeds the loss from an equal yield rise",
      "The bond has no interest rate risk",
    ],
    correct: 2,
    explanation:
      "The price-yield curve bends, so duration alone understates the upside and overstates the downside. Convexity is worth paying for, which is why it is priced into long-dated bonds.",
  },
  {
    id: "mkt-12",
    topic: "markets",
    question: "Which bond has the highest duration?",
    options: [
      "A 2-year bond with a 6 percent coupon",
      "A 10-year bond with an 8 percent coupon",
      "A 5-year bond with a 4 percent coupon",
      "A 10-year zero-coupon bond",
    ],
    correct: 3,
    explanation:
      "A zero pays everything at maturity, so its duration equals its maturity and nothing arrives early to shorten it. Longer maturity and lower coupon both push duration up.",
  },
  {
    id: "mkt-13",
    topic: "markets",
    question: "A company's credit spread widens by 150 basis points. What has happened?",
    options: [
      "The market now demands more compensation for its default risk, so its bonds have fallen",
      "Its bonds have become more valuable",
      "The risk-free rate has risen",
      "Its equity has necessarily risen",
    ],
    correct: 0,
    explanation:
      "The spread is the yield above the government benchmark, so widening means investors are pricing more credit risk. Spreads usually widen while equity falls, since both reflect deteriorating prospects.",
  },
  {
    id: "mkt-14",
    topic: "markets",
    question: "Put-call parity for European options states that...",
    options: [
      "Call + Put = Stock",
      "Call - Put = Stock - present value of the strike",
      "Call + Stock = Put",
      "Call x Put = Strike",
    ],
    correct: 1,
    explanation:
      "Holding a call and shorting a put replicates the stock financed at the risk-free rate. It is the relationship arbitrageurs enforce, and interviewers use it to test whether you understand replication.",
  },
  {
    id: "mkt-15",
    topic: "markets",
    question: "Roughly what is the delta of an at-the-money call option?",
    options: ["0", "0.25", "0.5", "1.0"],
    correct: 2,
    explanation:
      "At the money the option is close to a coin flip on finishing in the money, so it moves about half as much as the underlying. Deep in-the-money calls approach a delta of one.",
  },
  {
    id: "mkt-16",
    topic: "markets",
    question: "Gamma is largest for options that are...",
    options: [
      "Deep in the money and long dated",
      "At the money and long dated",
      "Deep out of the money",
      "At the money and close to expiry",
    ],
    correct: 3,
    explanation:
      "Near expiry an at-the-money option's delta flips between zero and one over a tiny price range, so the rate of change is extreme. This is why traders dread being short gamma into an expiry.",
  },
  {
    id: "mkt-17",
    topic: "markets",
    question: "For someone who is long an option, theta is...",
    options: [
      "Negative, because time value decays toward expiry",
      "Positive, because time adds value",
      "Zero for European options",
      "Positive for calls and negative for puts",
    ],
    correct: 0,
    explanation:
      "Every day that passes with the underlying unchanged, the option is worth slightly less. The option seller collects that decay, which is the trade-off for taking unlimited risk.",
  },
  {
    id: "mkt-18",
    topic: "markets",
    question: "Vega is highest for options that are...",
    options: [
      "Short dated and deep out of the money",
      "At the money with a long time to expiry",
      "Deep in the money and near expiry",
      "Any option, since vega is constant",
    ],
    correct: 1,
    explanation:
      "Volatility only matters if there is time for it to act and the outcome is genuinely uncertain. A long-dated at-the-money option is the purest volatility exposure available.",
  },
  {
    id: "mkt-19",
    topic: "markets",
    question:
      "Interest rates rise sharply. All else equal, what happens to European call and put values?",
    options: ["Calls fall, puts rise", "Both rise", "Calls rise, puts fall", "Both fall"],
    correct: 2,
    explanation:
      "A call holder pays the strike later, so a higher discount rate makes that deferred payment cheaper in present value terms. The put holder receives the strike later, which hurts.",
  },
  {
    id: "mkt-20",
    topic: "markets",
    question:
      "A stock trades at 105 and a call struck at 100 is priced at 8. What is the time value?",
    options: ["8", "5", "0", "3"],
    correct: 3,
    explanation:
      "Intrinsic value is the 5 you would capture by exercising now, so the remaining 3 is what the market pays for the chance of further upside. Time value goes to zero at expiry.",
  },
  {
    id: "mkt-21",
    topic: "markets",
    question: "A commodity futures curve in contango means...",
    options: [
      "Futures prices are above spot",
      "Futures prices are below spot",
      "The curve is flat",
      "Storage costs are zero",
    ],
    correct: 0,
    explanation:
      "Contango typically reflects storage, insurance and financing costs of holding the physical commodity. A long roll position loses money in contango and gains in backwardation.",
  },
  {
    id: "mkt-22",
    topic: "markets",
    question:
      "A market maker has built up a large long position in a stock. How should the quote be adjusted?",
    options: [
      "Widen both sides symmetrically",
      "Shade the whole quote lower to encourage buyers and discourage more sellers",
      "Raise the quote to protect the position",
      "Stop quoting entirely",
    ],
    correct: 1,
    explanation:
      "Skewing the price is how a market maker manages inventory risk while staying in the market. This is the exact instinct trading assessments and market-making games are testing.",
  },
  {
    id: "mkt-23",
    topic: "markets",
    question: "The Sharpe ratio measures...",
    options: [
      "Total return",
      "Return per unit of leverage",
      "Excess return over the risk-free rate per unit of volatility",
      "Downside risk only",
    ],
    correct: 2,
    explanation:
      "It answers whether a return was earned skilfully or simply by taking more risk. The Sortino ratio is the variant that penalises only downside volatility.",
  },
  {
    id: "mkt-24",
    topic: "markets",
    question: "Adding an asset with correlation below 1 to a portfolio...",
    options: [
      "Always raises expected return",
      "Increases volatility",
      "Has no effect unless correlation is negative",
      "Reduces portfolio volatility for a given expected return",
    ],
    correct: 3,
    explanation:
      "Anything short of perfect correlation means the holdings do not fall together, which is the whole basis of diversification. Correlations tend to rise toward one in a crisis, exactly when you need them not to.",
  },
  {
    id: "mkt-25",
    topic: "markets",
    question: "A 1-day 99 percent VaR of 1 million means...",
    options: [
      "On about 1 day in 100 you would expect to lose more than 1 million",
      "The most you can lose in a day is 1 million",
      "You will lose 1 million per year",
      "Your average daily loss is 1 million",
    ],
    correct: 0,
    explanation:
      "VaR is a threshold, not a maximum, and it says nothing about how bad the tail beyond it gets. That blind spot is why desks also run expected shortfall and stress tests.",
  },
  {
    id: "mkt-26",
    topic: "markets",
    question: "A repo is best described as...",
    options: [
      "An unsecured overnight loan",
      "A sale of securities with an agreement to repurchase them, economically a secured loan",
      "A forward contract on interest rates",
      "A type of corporate bond",
    ],
    correct: 1,
    explanation:
      "The securities act as collateral, so repo rates sit below unsecured rates. It is the plumbing of short-term funding, and stress in repo markets is an early warning of wider strain.",
  },
  {
    id: "mkt-27",
    topic: "markets",
    question: "When you short a stock, what is the main structural cost?",
    options: [
      "Stamp duty on the sale",
      "A fixed exchange levy",
      "The borrow fee, plus any dividends you must pay to the lender",
      "There is no cost until you close the position",
    ],
    correct: 2,
    explanation:
      "You must locate and borrow the stock, and hard-to-borrow names can carry punishing fees. You also owe the lender any dividends paid while you are short.",
  },
  {
    id: "mkt-28",
    topic: "markets",
    question:
      "Under covered interest rate parity, a currency with a higher interest rate trades at a forward...",
    options: ["Premium", "Rate set by the central bank", "Parity", "Discount"],
    correct: 3,
    explanation:
      "If it did not, you could borrow in the low-rate currency, invest in the high-rate one and hedge for a riskless profit. The forward discount exactly cancels the interest advantage.",
  },
  {
    id: "mkt-29",
    topic: "markets",
    question: "What is the difference between the primary and secondary market?",
    options: [
      "In the primary market the issuer raises new money; in the secondary market investors trade existing securities with each other",
      "Primary is for equities, secondary is for bonds",
      "Primary is exchange traded, secondary is over the counter",
      "Primary is for institutions, secondary for retail",
    ],
    correct: 0,
    explanation:
      "Only primary issuance puts cash on the company's balance sheet. Every trade after listing moves ownership between investors without touching the issuer.",
  },
  {
    id: "mkt-30",
    topic: "markets",
    question: "The FTSE 100 and the S&P 500 are both...",
    options: [
      "Price weighted",
      "Market capitalisation weighted, adjusted for free float",
      "Equally weighted",
      "Weighted by revenue",
    ],
    correct: 1,
    explanation:
      "Bigger companies move the index more, which is why a handful of mega caps can drive most of a year's return. The Dow is the well-known price-weighted exception.",
  },
  {
    id: "mkt-31",
    topic: "markets",
    question: "What normally happens to a share price on the ex-dividend date?",
    options: [
      "It rises by roughly the dividend",
      "It is unchanged",
      "It falls by roughly the dividend",
      "Trading is suspended",
    ],
    correct: 2,
    explanation:
      "Buyers from that date no longer receive the payment, so the price adjusts down by about the dividend amount. No value is created or destroyed; cash simply moves from the company to shareholders.",
  },
  {
    id: "mkt-32",
    topic: "markets",
    question: "A central bank raises rates unexpectedly. What typically happens to its currency?",
    options: [
      "It weakens, because growth will slow",
      "It weakens, because bonds fall",
      "It is unaffected",
      "It strengthens, as higher yields attract capital",
    ],
    correct: 3,
    explanation:
      "Higher relative yields draw in flows and lift the currency, at least initially. The effect can reverse if the market reads the hike as a policy error that will damage growth.",
  },
  {
    id: "mkt-33",
    topic: "markets",
    question: "The yield curve is described as bull steepening. That means...",
    options: [
      "Short rates fall faster than long rates, so the curve steepens",
      "Long rates rise faster than short rates",
      "The whole curve shifts up in parallel",
      "Short and long rates both fall equally",
    ],
    correct: 0,
    explanation:
      "Bull means yields are falling and steepening means the gap between long and short is widening. It is the classic pattern when the market starts pricing rate cuts.",
  },
  {
    id: "mkt-34",
    topic: "markets",
    question: "The equity risk premium is...",
    options: [
      "The return on equities in excess of inflation",
      "The extra return investors demand for holding equities over the risk-free rate",
      "The dividend yield on the index",
      "The gap between a stock's price and its book value",
    ],
    correct: 1,
    explanation:
      "It is compensation for bearing equity risk, and it feeds directly into CAPM and therefore into every DCF you build. It is unobservable, so practitioners argue endlessly about the right number.",
  },
  {
    id: "mkt-35",
    topic: "markets",
    question:
      "You are shown a market of 99.50 bid / 99.55 offer. If you want to sell, you trade at...",
    options: ["99.55", "99.525", "99.50", "Whichever you negotiate"],
    correct: 2,
    explanation:
      "You always sell on the bid and buy on the offer, so you cross the spread both ways. Trading assessments frequently test whether you can act on a two-way price without hesitating.",
  },
  {
    id: "mkt-36",
    topic: "markets",
    question: "Why does an inverted yield curve usually resolve before a recession begins?",
    options: [
      "Because inversion causes recessions directly",
      "Because inversion is a data error",
      "Because long rates always fall to zero",
      "Because the central bank starts cutting short rates as the economy weakens, steepening the curve again",
    ],
    correct: 3,
    explanation:
      "Inversion signals that the market expects cuts, and once those cuts arrive the short end drops and the curve normalises. The un-inversion has historically been the later and more immediate warning.",
  },

  // Probability and brainteasers, second block
  {
    id: "bt-11",
    topic: "brainteasers",
    question:
      "Three doors hide one prize. You pick one, the host opens a different door showing no prize and offers a switch. You should...",
    options: [
      "Stay, the odds are now 50/50",
      "It makes no difference",
      "Switch, which wins with probability 2/3",
      "Switch, which wins with probability 1/2",
    ],
    correct: 2,
    explanation:
      "Your first pick was right 1/3 of the time, and the host's knowledge concentrates the remaining 2/3 onto the single unopened door. The host never opens the prize door, which is what makes the information asymmetric.",
  },
  {
    id: "bt-12",
    topic: "brainteasers",
    question: "Two fair dice are rolled. What is the probability the total is 7?",
    options: ["1/12", "7/36", "1/8", "1/6"],
    correct: 3,
    explanation:
      "Six of the thirty-six outcomes sum to seven, so 6/36 = 1/6. Seven is the most likely total, which is why it anchors so many dice games.",
  },
  {
    id: "bt-13",
    topic: "brainteasers",
    question:
      "A disease affects 1 percent of people. A test catches 90 percent of cases but gives a 10 percent false positive rate. You test positive. Roughly what is the chance you have it?",
    options: ["8 percent", "50 percent", "90 percent", "1 percent"],
    correct: 0,
    explanation:
      "Of 1,000 people, 9 are true positives and about 99 are false positives, so 9/108 is roughly 8 percent. Base rates dominate when a condition is rare, and ignoring them is the classic error this question is built to expose.",
  },
  {
    id: "bt-14",
    topic: "brainteasers",
    question: "What is the expected number of rolls of a fair die to see your first six?",
    options: ["3", "6", "6.5", "36"],
    correct: 1,
    explanation:
      "For a geometric distribution the expected wait is 1/p, so 1/(1/6) = 6. The same logic gives 2 flips for a first head.",
  },
  {
    id: "bt-15",
    topic: "brainteasers",
    question:
      "You have two ropes, each burning for exactly 60 minutes but not at a uniform rate. What can you measure?",
    options: [
      "Only 30 and 60 minutes",
      "Only 60 and 120 minutes",
      "45 minutes, by lighting one rope at both ends and the other at one end",
      "Nothing precise, since the burn rate varies",
    ],
    correct: 2,
    explanation:
      "Lighting a rope at both ends always consumes it in 30 minutes whatever the rate. When it dies, light the second end of the remaining rope and its final 30 minutes halve to 15, giving 45 in total.",
  },
  {
    id: "bt-16",
    topic: "brainteasers",
    question: "What is the probability of rolling at least one six in four rolls of a fair die?",
    options: ["Exactly 4/6", "About 67 percent", "About 33 percent", "About 52 percent"],
    correct: 3,
    explanation:
      "Work with the complement: (5/6) to the power 4 is about 0.48, so at least one six is about 52 percent. Computing the complement is almost always faster than summing the cases.",
  },
  {
    id: "bt-17",
    topic: "brainteasers",
    question: "A bag holds 3 red and 2 blue balls. You draw two without replacement. P(both red)?",
    options: ["3/10", "9/25", "2/5", "1/2"],
    correct: 0,
    explanation:
      "The first draw is 3/5 and the second is 2/4, giving 6/20 = 3/10. Without replacement the second probability is conditional on the first, which is the trap here.",
  },
  {
    id: "bt-18",
    topic: "brainteasers",
    question: "Two cards are drawn from a standard deck. What is the probability both are red?",
    options: ["1/4", "25/102", "25/51", "1/2"],
    correct: 1,
    explanation:
      "It is (26/52) x (25/51) = 25/102, slightly under a quarter. The naive 1/4 forgets that removing a red card changes the second draw.",
  },
  {
    id: "bt-19",
    topic: "brainteasers",
    question:
      "You roll one fair die. You win 10 if it shows 4 or higher, otherwise nothing. The fair price is...",
    options: ["3.33", "6", "5", "10"],
    correct: 2,
    explanation:
      "Three of six faces win, so the expected payoff is 0.5 x 10 = 5. Anything you pay above 5 hands the edge to the other side.",
  },
  {
    id: "bt-20",
    topic: "brainteasers",
    question:
      "A game pays 1 with probability 1/2, 2 with probability 1/4, 4 with probability 1/8, and so on. Its expected value is...",
    options: ["1", "2", "4", "Infinite"],
    correct: 3,
    explanation:
      "Each term contributes 1/2, and the series never terminates, so the expectation diverges. This is the St Petersburg paradox, and the fact that nobody would pay much to play it is the point about risk aversion.",
  },
  {
    id: "bt-21",
    topic: "brainteasers",
    question:
      "You have 8 balls; one is slightly heavier. What is the minimum number of balance weighings to find it for certain?",
    options: ["2", "1", "3", "4"],
    correct: 0,
    explanation:
      "Weigh 3 against 3: if they balance the odd ball is in the remaining pair, otherwise it is in the heavier three. Either way a second weighing isolates it, since each weighing has three possible outcomes.",
  },
  {
    id: "bt-22",
    topic: "brainteasers",
    question:
      "A drawer holds 10 black and 10 white socks. In the dark, how many must you take to guarantee a matching pair?",
    options: ["2", "3", "11", "20"],
    correct: 1,
    explanation:
      "Two socks might be one of each, but a third must repeat a colour. It is the pigeonhole principle, and interviewers use it to check you answer 'guarantee' rather than 'likely'.",
  },
  {
    id: "bt-23",
    topic: "brainteasers",
    question:
      "A car drives 60 miles at 30 mph, then 60 miles at 60 mph. What is the average speed?",
    options: ["45 mph", "50 mph", "40 mph", "35 mph"],
    correct: 2,
    explanation:
      "The legs take 2 hours and 1 hour, so it is 120 miles in 3 hours. Averaging the two speeds to 45 is wrong because you spend longer at the slower one.",
  },
  {
    id: "bt-24",
    topic: "brainteasers",
    question:
      "A bat and a ball cost 1.10 in total. The bat costs 1.00 more than the ball. How much is the ball?",
    options: ["0.10", "0.11", "0.01", "0.05"],
    correct: 3,
    explanation:
      "If the ball is 0.05 the bat is 1.05 and the total is 1.10. The instinctive 0.10 makes the bat only 0.90 more, not 1.00.",
  },
  {
    id: "bt-25",
    topic: "brainteasers",
    question:
      "If 5 machines make 5 widgets in 5 minutes, how long do 100 machines take to make 100 widgets?",
    options: ["5 minutes", "20 minutes", "100 minutes", "1 minute"],
    correct: 0,
    explanation:
      "Each machine takes 5 minutes per widget, and that rate does not change with the number of machines. Scaling both sides equally leaves the time untouched.",
  },
  {
    id: "bt-26",
    topic: "brainteasers",
    question:
      "Lily pads double in area daily and cover a lake on day 48. On which day is the lake half covered?",
    options: ["Day 24", "Day 47", "Day 46", "Day 12"],
    correct: 1,
    explanation:
      "Doubling backwards once from full gives half, so it is the day before. Exponential growth does nearly all its visible work at the very end, which is the transferable lesson.",
  },
  {
    id: "bt-27",
    topic: "brainteasers",
    question:
      "A family has two children and you are told at least one is a boy. What is the probability both are boys?",
    options: ["1/2", "1/4", "1/3", "2/3"],
    correct: 2,
    explanation:
      "The equally likely cases are BB, BG and GB once GG is excluded, so only one of three gives two boys. The answer changes if you are instead shown a specific child, which is what makes this a favourite.",
  },
  {
    id: "bt-28",
    topic: "brainteasers",
    question: "What is the expected number of fair coin flips to see two heads in a row?",
    options: ["3", "4", "8", "6"],
    correct: 3,
    explanation:
      "Setting up states for 'no heads yet' and 'one head' and solving the two equations gives 6. Two independent heads take 4 flips on average, so the run requirement costs you extra.",
  },
  {
    id: "bt-29",
    topic: "brainteasers",
    question: "A portfolio falls 20 percent. What return is needed to get back to break-even?",
    options: ["25 percent", "20 percent", "22 percent", "40 percent"],
    correct: 0,
    explanation:
      "From 0.8 you need to multiply by 1.25 to return to 1.0. Losses require disproportionately larger gains to recover, which is why drawdown control matters more than headline returns.",
  },
  {
    id: "bt-30",
    topic: "brainteasers",
    question: "At 3:15, what is the angle between the hands of a clock?",
    options: ["0 degrees", "7.5 degrees", "15 degrees", "30 degrees"],
    correct: 1,
    explanation:
      "The minute hand is at 90 degrees but the hour hand has crept a quarter of the way past 3, to 97.5 degrees. Forgetting that the hour hand moves continuously is the standard slip.",
  },
  {
    id: "bt-31",
    topic: "brainteasers",
    question: "Roughly how many minutes are there in a year?",
    options: ["About 50,000", "About 5 million", "About 500,000", "About 50 million"],
    correct: 2,
    explanation:
      "365 x 24 x 60 is 525,600, so about half a million. Estimation questions reward a clean order-of-magnitude route rather than exact arithmetic.",
  },
  {
    id: "bt-32",
    topic: "brainteasers",
    question:
      "Using the rule of 72, roughly how long does money take to double at 7 percent a year?",
    options: ["7 years", "20 years", "14 years", "10 years"],
    correct: 3,
    explanation:
      "72 divided by 7 is a little over 10 years. The rule is accurate enough for mental work anywhere in the mid single digits.",
  },
  {
    id: "bt-33",
    topic: "brainteasers",
    question: "What is 19 x 21?",
    options: ["399", "389", "409", "419"],
    correct: 0,
    explanation:
      "Read it as (20 - 1)(20 + 1) = 400 - 1 = 399. Spotting the difference of two squares turns an awkward multiplication into a one-second answer.",
  },
  {
    id: "bt-34",
    topic: "brainteasers",
    question: "What is 15 percent of 240?",
    options: ["30", "36", "32", "40"],
    correct: 1,
    explanation:
      "Ten percent is 24 and half of that is 12, so 36. Splitting a percentage into 10s and 5s is the fastest mental route under time pressure.",
  },
  {
    id: "bt-35",
    topic: "brainteasers",
    question: "A fair coin is flipped 10 times. Which number of heads is most likely?",
    options: ["4", "6", "5", "All are equally likely"],
    correct: 2,
    explanation:
      "The binomial distribution peaks at the mean of n x p = 5. It is still only about a 25 percent chance, which surprises people who expect the mode to be dominant.",
  },
  {
    id: "bt-36",
    topic: "brainteasers",
    question:
      "You are offered a coin flip: win 110 on heads, lose 100 on tails. Should you take it once?",
    options: [
      "No, the downside is too large",
      "Only if you can play it many times",
      "It is exactly fair",
      "Yes, the expected value is positive at +5",
    ],
    correct: 3,
    explanation:
      "Expected value is 0.5 x 110 minus 0.5 x 100, which is +5. Trading assessments watch whether you take small positive-edge bets without flinching, though real position sizing also depends on your bankroll.",
  },

  // Commercial awareness, second block
  {
    id: "com-10",
    topic: "commercial",
    question: "In private equity, what is dry powder?",
    options: [
      "Cash held by portfolio companies",
      "Capital committed by investors but not yet invested",
      "Debt arranged but not drawn",
      "Profits not yet distributed to investors",
    ],
    correct: 1,
    explanation:
      "It is the committed capital a fund can still call from its investors. Large dry powder balances plus investment periods running out create pressure to deploy, which supports deal activity and prices.",
  },
  {
    id: "com-11",
    topic: "commercial",
    question: "Why has private credit taken share from bank lending?",
    options: [
      "Private credit is cheaper than bank debt",
      "Banks are legally barred from leveraged lending",
      "Post-crisis capital rules made some lending expensive for banks, while borrowers value speed, certainty and flexible terms",
      "Private credit funds are government backed",
    ],
    correct: 2,
    explanation:
      "Direct lenders can commit quickly, hold the whole loan and tailor terms, and borrowers pay a premium for that. The trade-off is less transparency and an untested record through a full default cycle.",
  },
  {
    id: "com-12",
    topic: "commercial",
    question: "Why does the AI capital expenditure boom matter to credit markets?",
    options: [
      "It reduces the need for corporate borrowing",
      "It lowers interest rates",
      "It only affects equity markets",
      "Data centre build-out is being funded partly with large bond and private credit issuance, reshaping supply",
    ],
    correct: 3,
    explanation:
      "Hyperscaler capex has run into the hundreds of billions a year, and internal cash flow no longer covers all of it. That has pushed technology names into being major debt issuers, which changes the supply picture for credit investors.",
  },
  {
    id: "com-13",
    topic: "commercial",
    question: "What is the greenshoe, or over-allotment option, in an IPO?",
    options: [
      "An option letting the banks sell up to about 15 percent extra shares to stabilise the aftermarket",
      "A discount offered to retail investors",
      "A lock-up on management shares",
      "A guarantee of the listing price",
    ],
    correct: 0,
    explanation:
      "The syndicate over-allocates then either buys stock back if the price sags or exercises the option if it trades well. It is the main tool for supporting a deal in its first weeks of trading.",
  },
  {
    id: "com-14",
    topic: "commercial",
    question: "Why are private equity sponsors under pressure to sell assets?",
    options: [
      "Regulators cap holding periods",
      "Investors want capital returned, and a large share of portfolio companies have now been held well beyond the usual five years",
      "Debt cannot be refinanced after five years",
      "Valuations always fall after five years",
    ],
    correct: 1,
    explanation:
      "Limited partners judge a fund on cash actually returned, not on paper marks, and slow exits choke their ability to commit to new funds. That backlog is why continuation vehicles and sponsor-to-sponsor deals have become so common.",
  },
  {
    id: "com-15",
    topic: "commercial",
    question: "What is a continuation fund?",
    options: [
      "A fund that invests only in distressed assets",
      "A reserve fund for follow-on investments",
      "A new vehicle a sponsor sets up to buy an asset from its own older fund, giving existing investors the choice of cash or staying in",
      "A fund that continues after the manager retires",
    ],
    correct: 2,
    explanation:
      "It lets a sponsor hold a strong asset for longer while giving investors liquidity when exit markets are thin. The obvious tension is that the sponsor sits on both sides of the price negotiation.",
  },
  {
    id: "com-16",
    topic: "commercial",
    question: "Why do investors watch a bank's return on tangible equity so closely?",
    options: [
      "It sets the dividend by law",
      "It is the same as net interest margin",
      "It measures loan growth",
      "It shows what the bank earns on the capital it must actually hold, and whether that beats its cost of equity",
    ],
    correct: 3,
    explanation:
      "Banks are capital-constrained businesses, so returns matter relative to the equity regulators force them to carry. A bank earning below its cost of equity tends to trade below book value.",
  },
  {
    id: "com-17",
    topic: "commercial",
    question: "What distinguishes an independent advisory firm from a bulge bracket bank?",
    options: [
      "Independents advise without a large balance sheet or financing arm, which they present as conflict-free advice",
      "Independents only work on small deals",
      "Independents cannot advise on hostile bids",
      "Bulge brackets do not underwrite equity",
    ],
    correct: 0,
    explanation:
      "Firms such as the advisory boutiques compete on senior attention and the absence of a lending relationship that might colour the advice. Full-service banks counter that they can finance the deal as well as advise on it.",
  },
  {
    id: "com-18",
    topic: "commercial",
    question: "What does the sell side versus buy side distinction mean?",
    options: [
      "Sell side sells shares, buy side buys them",
      "Sell side firms advise, underwrite and make markets; buy side firms invest capital on behalf of clients",
      "Sell side is retail, buy side is institutional",
      "Sell side handles debt, buy side handles equity",
    ],
    correct: 1,
    explanation:
      "Banks and brokers provide services and distribution; asset managers, hedge funds and PE firms take investment risk. Knowing which side a role sits on tells you how the job is actually measured.",
  },
  {
    id: "com-19",
    topic: "commercial",
    question: "Why do banks maintain information barriers between divisions?",
    options: [
      "To reduce office costs",
      "To comply with data protection rules only",
      "To stop material non-public information from advisory work reaching trading and research",
      "To keep bonuses separate",
    ],
    correct: 2,
    explanation:
      "Advisory teams routinely know about unannounced deals, and letting that cross into trading would be market abuse. The public and private side split is a structural feature of every full-service bank.",
  },
  {
    id: "com-20",
    topic: "commercial",
    question: "Within an investment bank, what does ECM do?",
    options: [
      "Advises on mergers and acquisitions",
      "Manages the bank's own capital",
      "Trades equity derivatives",
      "Originates and executes equity issuance such as IPOs, follow-ons and convertibles",
    ],
    correct: 3,
    explanation:
      "Equity capital markets sits between the corporate client and investors, advising on timing, structure and pricing. DCM does the same job for bonds, and both are distinct from the M&A advisory teams.",
  },
  {
    id: "com-21",
    topic: "commercial",
    question: "Why do higher interest rates usually slow leveraged buyout activity?",
    options: [
      "Debt costs more and supports less leverage, and sellers are slow to accept the lower prices that implies",
      "Regulators restrict deals when rates rise",
      "Private equity funds must return capital when rates rise",
      "Banks stop lending entirely",
    ],
    correct: 0,
    explanation:
      "Expensive debt cuts the price a sponsor can pay while still hitting its return target. Sellers anchor on older valuations, and the resulting gap stalls deals until one side moves.",
  },
  {
    id: "com-22",
    topic: "commercial",
    question: "What is stagflation?",
    options: [
      "Falling prices alongside strong growth",
      "High inflation combined with weak growth and rising unemployment",
      "Rapid growth with stable prices",
      "A prolonged period of flat interest rates",
    ],
    correct: 1,
    explanation:
      "It is the awkward case because the usual policy responses conflict: cutting rates fuels inflation, raising them deepens the slowdown. Supply shocks such as an energy spike are the classic cause.",
  },
  {
    id: "com-23",
    topic: "commercial",
    question: "What is the Bank of England's inflation target?",
    options: [
      "Zero percent",
      "2.5 percent RPI",
      "2 percent CPI",
      "Whatever the Chancellor sets each quarter",
    ],
    correct: 2,
    explanation:
      "The Monetary Policy Committee targets 2 percent on the consumer prices index over the medium term. If inflation misses by more than a percentage point either way, the Governor must write an open letter explaining why.",
  },
  {
    id: "com-24",
    topic: "commercial",
    question: "Gilt yields rise sharply. What does that mean for the UK government?",
    options: [
      "It can borrow more cheaply",
      "It has no fiscal effect",
      "Existing debt costs immediately rise",
      "Its cost of new borrowing rises, tightening the fiscal position",
    ],
    correct: 3,
    explanation:
      "New issuance and refinancing get more expensive, which eats into the room available for spending or tax cuts. Existing fixed-coupon gilts keep paying their original coupon, though index-linked debt does respond to inflation.",
  },
  {
    id: "com-25",
    topic: "commercial",
    question: "Quantitative tightening is...",
    options: [
      "A central bank shrinking its balance sheet by selling bonds or letting them mature without reinvesting",
      "Raising the base rate",
      "Restricting bank lending by decree",
      "Raising bank capital requirements",
    ],
    correct: 0,
    explanation:
      "It is the reverse of quantitative easing, withdrawing liquidity and adding to the supply of bonds the market must absorb. It works alongside the policy rate rather than replacing it.",
  },
  {
    id: "com-26",
    topic: "commercial",
    question: "The US Federal Reserve's dual mandate covers...",
    options: [
      "Inflation and the exchange rate",
      "Price stability and maximum employment",
      "Growth and financial stability",
      "Employment and the federal deficit",
    ],
    correct: 1,
    explanation:
      "Unlike the Bank of England's single inflation target, the Fed must weigh jobs against prices. That difference explains why the two central banks can move in different directions on similar data.",
  },
  {
    id: "com-27",
    topic: "commercial",
    question: "Why might a company prefer a buyback to a special dividend?",
    options: [
      "Buybacks are tax deductible",
      "Buybacks raise cash",
      "Buybacks are flexible and can be paused, whereas dividends set an expectation that is painful to cut",
      "Dividends dilute shareholders",
    ],
    correct: 2,
    explanation:
      "Markets punish dividend cuts severely, so a buyback is the lower-commitment way to return surplus cash. The counter-argument is that boards often buy back stock when it is expensive rather than cheap.",
  },
  {
    id: "com-28",
    topic: "commercial",
    question: "What is a rights issue?",
    options: [
      "A bonus issue of free shares",
      "A conversion of debt into equity",
      "A sale of shares to a single institution",
      "An offer letting existing shareholders buy new shares, usually at a discount, in proportion to their holding",
    ],
    correct: 3,
    explanation:
      "It raises equity while giving current holders the chance to avoid dilution. Deeply discounted rights issues are often a sign a company needs to repair its balance sheet in a hurry.",
  },
  {
    id: "com-29",
    topic: "commercial",
    question: "What is the difference between a spin-off and a carve-out?",
    options: [
      "A spin-off distributes a subsidiary's shares to existing shareholders; a carve-out sells a stake to new investors for cash",
      "There is none; the terms are interchangeable",
      "A spin-off is always hostile",
      "A carve-out involves no change of ownership",
    ],
    correct: 0,
    explanation:
      "A spin-off raises no money and simply separates the businesses, while a carve-out brings cash in. Boards under pressure from activists often face a choice between the two.",
  },
  {
    id: "com-30",
    topic: "commercial",
    question: "A green bond differs from a conventional bond because...",
    options: [
      "It pays no interest",
      "Its proceeds are earmarked for environmental projects, with associated reporting",
      "It is guaranteed by the government",
      "It cannot default",
    ],
    correct: 1,
    explanation:
      "The credit risk is the issuer's ordinary risk; only the use of proceeds and disclosure differ. Scepticism about whether the label changes real behaviour is the standard critique.",
  },
  {
    id: "com-31",
    topic: "commercial",
    question: "Why have some large companies chosen New York over London for a listing?",
    options: [
      "London bans foreign listings",
      "US listings have no disclosure requirements",
      "Deeper liquidity, higher peer valuations and index inclusion in the US",
      "London does not permit technology listings",
    ],
    correct: 2,
    explanation:
      "Issuers argue US markets offer a bigger investor pool and richer multiples for growth businesses. The UK has responded by loosening listing rules, and whether that reverses the flow is a live debate worth having a view on.",
  },
  {
    id: "com-32",
    topic: "commercial",
    question: "What is a take-private transaction?",
    options: [
      "A company moving its listing to another exchange",
      "A management buyout of a division",
      "A private placement of new shares",
      "An acquisition of a listed company that removes it from public markets, usually by a private equity buyer",
    ],
    correct: 3,
    explanation:
      "Sponsors target listed companies whose public valuation sits below what they will pay, particularly in the UK small and mid cap market. Persistent take-privates without matching IPOs shrink the listed universe.",
  },
  {
    id: "com-33",
    topic: "commercial",
    question: "What is the core difference between fiscal and monetary policy?",
    options: [
      "Fiscal policy is government tax and spending; monetary policy is the central bank's control of rates and money supply",
      "Fiscal policy is set by the central bank, monetary policy by the Treasury",
      "Fiscal policy only applies in recessions",
      "They are two names for the same thing",
    ],
    correct: 0,
    explanation:
      "They are run by different institutions and can pull against each other, as when a fiscal loosening meets a tightening central bank. Being able to separate them cleanly is basic commercial awareness.",
  },
  {
    id: "com-34",
    topic: "commercial",
    question: "New tariffs are imposed on imported goods. Who typically bears the cost?",
    options: [
      "The exporting country's government",
      "Largely importers and domestic consumers through higher prices, with exporters absorbing some via lower prices",
      "Only the exporting company",
      "Nobody, since tariffs are revenue neutral",
    ],
    correct: 1,
    explanation:
      "A tariff is a tax paid at the border by the importer, and how much is passed on depends on how price-sensitive demand is. Second-order effects run through supply chains, currencies and retaliation.",
  },
  {
    id: "com-35",
    topic: "commercial",
    question: "What do people mean by a soft landing?",
    options: [
      "Inflation falling because of a deep recession",
      "Interest rates falling to zero",
      "Inflation returning to target without the economy tipping into recession",
      "A gradual currency devaluation",
    ],
    correct: 2,
    explanation:
      "It is the outcome central banks aim for and rarely achieve, since rate rises usually bite unevenly and with a lag. Whether one has been delivered is a standard interview conversation starter.",
  },
  {
    id: "com-36",
    topic: "commercial",
    question:
      "An activist investor builds a stake in a listed company. What are they usually seeking?",
    options: [
      "A long-term passive holding",
      "To take the company private alone",
      "To provide new debt financing",
      "Changes such as a break-up, disposals, capital returns or board seats to close a perceived value gap",
    ],
    correct: 3,
    explanation:
      "Activists argue the parts are worth more than the whole or that management is misallocating capital. Their arrival often triggers advisory mandates for defence and for the disposals that follow.",
  },
];
