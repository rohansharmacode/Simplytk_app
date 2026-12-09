// Copied from the website repo (github.com/txnujk09/simplytk-mentor-hub), where
// scripts/learn-summaries.ts generates it from src/lib/learn-bank/*.ts. Do not edit by hand:
// rerun that script there and copy the result here after a track changes.
import type { TrackSummary } from "./engine";

export const LEARN_TRACK_SUMMARIES: TrackSummary[] = [
  {
    id: "ib",
    label: "Investment banking",
    shortLabel: "IB",
    description:
      "The technicals asked in banking interviews, from the three statements and the depreciation walkthrough to the DCF, accretion/dilution and a paper LBO.",
    units: [
      {
        id: "ib-statements",
        title: "The three statements",
        description:
          "What each statement shows, when revenue and costs are booked, and how the three fit together.",
        lessons: [
          {
            id: "ib-statements-1",
            title: "What the income statement shows",
            exerciseCount: 10,
          },
          {
            id: "ib-statements-2",
            title: "What the balance sheet shows",
            exerciseCount: 10,
          },
          {
            id: "ib-statements-3",
            title: "What the cash flow statement shows",
            exerciseCount: 10,
          },
          {
            id: "ib-statements-4",
            title: "Cash versus accrual",
            exerciseCount: 9,
          },
          {
            id: "ib-statements-5",
            title: "How the statements link",
            exerciseCount: 10,
          },
        ],
      },
      {
        id: "ib-walkthroughs",
        title: "Walking a change through the statements",
        description:
          "The interview classic: take one change through the income statement, cash flow statement and balance sheet with numbers.",
        lessons: [
          {
            id: "ib-walkthroughs-1",
            title: "The method and depreciation up by 10",
            exerciseCount: 10,
          },
          {
            id: "ib-walkthroughs-2",
            title: "Any tax rate, and write-downs",
            exerciseCount: 10,
          },
          {
            id: "ib-walkthroughs-3",
            title: "Inventory and working capital",
            exerciseCount: 10,
          },
          {
            id: "ib-walkthroughs-4",
            title: "Debt, capex and equity moves",
            exerciseCount: 10,
          },
          {
            id: "ib-walkthroughs-5",
            title: "Deferred revenue, accruals and stock comp",
            exerciseCount: 10,
          },
        ],
      },
      {
        id: "ib-accounting",
        title: "Deeper accounting",
        description:
          "Deferred taxes, goodwill, EBITDA add-backs, leases under both regimes and the red flags of low-quality earnings.",
        lessons: [
          {
            id: "ib-accounting-1",
            title: "Deferred taxes and NOLs",
            exerciseCount: 9,
          },
          {
            id: "ib-accounting-2",
            title: "Goodwill, intangibles and EBITDA add-backs",
            exerciseCount: 10,
          },
          {
            id: "ib-accounting-3",
            title: "Leases and quality of earnings",
            exerciseCount: 10,
          },
        ],
      },
      {
        id: "ib-value",
        title: "Enterprise value, equity value and multiples",
        description:
          "What a company is worth to its shareholders versus to all its investors, how to count shares, and which multiples to use.",
        lessons: [
          {
            id: "ib-value-1",
            title: "Equity value and enterprise value",
            exerciseCount: 10,
          },
          {
            id: "ib-value-2",
            title: "The bridge, item by item",
            exerciseCount: 10,
          },
          {
            id: "ib-value-3",
            title: "Diluted shares",
            exerciseCount: 10,
          },
          {
            id: "ib-value-4",
            title: "EV events and matching multiples",
            exerciseCount: 10,
          },
          {
            id: "ib-value-5",
            title: "Comps, precedents and the football field",
            exerciseCount: 10,
          },
        ],
      },
      {
        id: "ib-dcf",
        title: "Time value, cost of capital and the DCF",
        description:
          "Discounting, perpetuities, CAPM, beta, WACC, free cash flow and terminal value, then the whole DCF end to end.",
        lessons: [
          {
            id: "ib-dcf-1",
            title: "Present value and perpetuities",
            exerciseCount: 10,
          },
          {
            id: "ib-dcf-2",
            title: "Cost of equity, cost of debt and CAPM",
            exerciseCount: 10,
          },
          {
            id: "ib-dcf-3",
            title: "Beta and WACC",
            exerciseCount: 10,
          },
          {
            id: "ib-dcf-4",
            title: "Walk me through a DCF",
            exerciseCount: 10,
          },
          {
            id: "ib-dcf-5",
            title: "Terminal value, mid-year and sensitivity",
            exerciseCount: 11,
          },
        ],
      },
      {
        id: "ib-ma",
        title: "M&A and accretion/dilution",
        description:
          "Why companies buy each other, whether a deal helps or hurts EPS, and how the purchase price lands on the balance sheet.",
        lessons: [
          {
            id: "ib-ma-1",
            title: "Why deals happen and how they are paid for",
            exerciseCount: 10,
          },
          {
            id: "ib-ma-2",
            title: "Accretion and dilution",
            exerciseCount: 11,
          },
          {
            id: "ib-ma-3",
            title: "Purchase price allocation and goodwill",
            exerciseCount: 10,
          },
        ],
      },
      {
        id: "ib-lbo",
        title: "The LBO, capital markets and review",
        description:
          "How a buyout works, how returns are measured, the capital markets vocabulary interviewers expect, and a mixed review.",
        lessons: [
          {
            id: "ib-lbo-1",
            title: "The LBO and its debt",
            exerciseCount: 10,
          },
          {
            id: "ib-lbo-2",
            title: "LBO returns and the paper LBO",
            exerciseCount: 11,
          },
          {
            id: "ib-lbo-3",
            title: "Capital markets basics",
            exerciseCount: 11,
          },
          {
            id: "ib-lbo-4",
            title: "Mixed review: the interview",
            exerciseCount: 12,
          },
        ],
      },
    ],
  },
  {
    id: "am",
    label: "Asset management",
    shortLabel: "AM",
    description:
      "Portfolio theory, performance ratios, fund structures and fees, factors, valuation multiples and the stock pitch: the technicals asked in asset management and equity research interviews.",
    units: [
      {
        id: "am-foundations",
        title: "Money, time and the market",
        description:
          "The arithmetic of discounting and the habit of reading the market, before any portfolio theory.",
        lessons: [
          {
            id: "am-foundations-1",
            title: "Discounting and compounding",
            exerciseCount: 10,
          },
          {
            id: "am-foundations-2",
            title: "Cash flow streams, IRR and a bond",
            exerciseCount: 10,
          },
          {
            id: "am-foundations-3",
            title: "Reading the market",
            exerciseCount: 10,
          },
          {
            id: "am-foundations-4",
            title: "Real versus nominal",
            exerciseCount: 10,
          },
        ],
      },
      {
        id: "am-risk",
        title: "Risk, return and CAPM",
        description:
          "Expected return, variance, diversification and the model that says only market risk is paid for.",
        lessons: [
          {
            id: "am-risk-1",
            title: "Expected return and risk",
            exerciseCount: 10,
          },
          {
            id: "am-risk-2",
            title: "Two assets and diversification",
            exerciseCount: 10,
          },
          {
            id: "am-risk-3",
            title: "Market risk and the efficient frontier",
            exerciseCount: 10,
          },
          {
            id: "am-risk-4",
            title: "CAPM and beta",
            exerciseCount: 11,
          },
          {
            id: "am-risk-5",
            title: "Alpha and the security market line",
            exerciseCount: 10,
          },
        ],
      },
      {
        id: "am-performance",
        title: "Measuring performance",
        description:
          "Sharpe, Treynor, the information ratio and Sortino: which risk goes in the denominator, and why.",
        lessons: [
          {
            id: "am-performance-1",
            title: "The Sharpe ratio",
            exerciseCount: 10,
          },
          {
            id: "am-performance-2",
            title: "Treynor and the information ratio",
            exerciseCount: 10,
          },
          {
            id: "am-performance-3",
            title: "Sortino and choosing the right ratio",
            exerciseCount: 11,
          },
        ],
      },
      {
        id: "am-funds",
        title: "Funds and fees",
        description:
          "How mutual funds, ETFs, closed-end funds and hedge funds are built, and what each one charges.",
        lessons: [
          {
            id: "am-funds-1",
            title: "Mutual funds, ETFs and closed-end funds",
            exerciseCount: 10,
          },
          {
            id: "am-funds-2",
            title: "How ETFs stay close to NAV",
            exerciseCount: 10,
          },
          {
            id: "am-funds-3",
            title: "Hedge fund fees: 2 and 20",
            exerciseCount: 11,
          },
          {
            id: "am-funds-4",
            title: "The cost of a fund: TER and active versus passive",
            exerciseCount: 10,
          },
        ],
      },
      {
        id: "am-styles",
        title: "Styles, markets and macro",
        description:
          "Hedge fund strategies, factors, market efficiency, investor biases and the business cycle an allocator reads.",
        lessons: [
          {
            id: "am-styles-1",
            title: "Hedge fund strategies",
            exerciseCount: 9,
          },
          {
            id: "am-styles-2",
            title: "Factors and Fama-French",
            exerciseCount: 10,
          },
          {
            id: "am-styles-3",
            title: "Market efficiency and investor biases",
            exerciseCount: 11,
          },
          {
            id: "am-styles-4",
            title: "The business cycle and sector rotation",
            exerciseCount: 10,
          },
          {
            id: "am-styles-5",
            title: "Inflation, regimes and allocator questions",
            exerciseCount: 11,
          },
        ],
      },
      {
        id: "am-pitch",
        title: "Valuation and the pitch",
        description:
          "The multiples, DuPont and the pitch structure that turn analysis into a recommendation, then a mixed review.",
        lessons: [
          {
            id: "am-pitch-1",
            title: "Price multiples",
            exerciseCount: 10,
          },
          {
            id: "am-pitch-2",
            title: "Enterprise value and EV multiples",
            exerciseCount: 11,
          },
          {
            id: "am-pitch-3",
            title: "DuPont and return on equity",
            exerciseCount: 10,
          },
          {
            id: "am-pitch-4",
            title: "The stock pitch and the research report",
            exerciseCount: 11,
          },
          {
            id: "am-pitch-5",
            title: "Mixed review: the interview",
            exerciseCount: 12,
          },
        ],
      },
    ],
  },
  {
    id: "ficc",
    label: "FICC and markets",
    shortLabel: "FICC",
    description:
      "Bond maths, the yield curve, rates, credit, FX, commodities, options and how a trading floor thinks, for sales and trading interviews.",
    units: [
      {
        id: "ficc-foundations",
        title: "Money, time and bonds",
        description: "Discounting, pricing a bond, yield, and how to read a market screen.",
        lessons: [
          {
            id: "ficc-foundations-1",
            title: "Discounting and compounding",
            exerciseCount: 10,
          },
          {
            id: "ficc-foundations-2",
            title: "Pricing a bond",
            exerciseCount: 10,
          },
          {
            id: "ficc-foundations-3",
            title: "Yield to maturity and current yield",
            exerciseCount: 10,
          },
          {
            id: "ficc-foundations-4",
            title: "Reading the market",
            exerciseCount: 10,
          },
        ],
      },
      {
        id: "ficc-duration",
        title: "Duration and convexity",
        description:
          "How much a bond's price moves when yields move, and the second-order correction.",
        lessons: [
          {
            id: "ficc-duration-1",
            title: "Macaulay and modified duration",
            exerciseCount: 10,
          },
          {
            id: "ficc-duration-2",
            title: "The price change and DV01",
            exerciseCount: 10,
          },
          {
            id: "ficc-duration-3",
            title: "Convexity",
            exerciseCount: 10,
          },
        ],
      },
      {
        id: "ficc-curve",
        title: "The yield curve",
        description:
          "Curve shapes and what they signal, spot and forward rates, real yields and breakevens.",
        lessons: [
          {
            id: "ficc-curve-1",
            title: "Shapes and signals",
            exerciseCount: 10,
          },
          {
            id: "ficc-curve-2",
            title: "Spot and forward rates",
            exerciseCount: 10,
          },
          {
            id: "ficc-curve-3",
            title: "Real yields and breakevens",
            exerciseCount: 10,
          },
        ],
      },
      {
        id: "ficc-rates",
        title: "Rates products and policy",
        description:
          "Policy rates and how they transmit, QE and QT, swaps, SOFR and SONIA, repo, futures and curve trades.",
        lessons: [
          {
            id: "ficc-rates-1",
            title: "Policy rates, transmission, QE and QT",
            exerciseCount: 10,
          },
          {
            id: "ficc-rates-2",
            title: "Interest rate swaps",
            exerciseCount: 10,
          },
          {
            id: "ficc-rates-3",
            title: "SOFR, SONIA and repo",
            exerciseCount: 10,
          },
          {
            id: "ficc-rates-4",
            title: "Futures, curve trades and the 10-year",
            exerciseCount: 10,
          },
        ],
      },
      {
        id: "ficc-credit",
        title: "Credit",
        description:
          "Spreads and ratings, default probability and loss, CDS, and who gets paid first.",
        lessons: [
          {
            id: "ficc-credit-1",
            title: "Spreads and ratings",
            exerciseCount: 10,
          },
          {
            id: "ficc-credit-2",
            title: "Default probability and loss",
            exerciseCount: 10,
          },
          {
            id: "ficc-credit-3",
            title: "Credit default swaps",
            exerciseCount: 10,
          },
          {
            id: "ficc-credit-4",
            title: "Seniority, loans and bonds",
            exerciseCount: 10,
          },
        ],
      },
      {
        id: "ficc-fx-commodities",
        title: "FX and commodities",
        description:
          "Quoting and pips, forwards and covered interest parity, carry, PPP, and the shape of a futures curve.",
        lessons: [
          {
            id: "ficc-fx-commodities-1",
            title: "Quoting and pips",
            exerciseCount: 10,
          },
          {
            id: "ficc-fx-commodities-2",
            title: "Forwards and covered interest parity",
            exerciseCount: 10,
          },
          {
            id: "ficc-fx-commodities-3",
            title: "Carry, PPP and intervention",
            exerciseCount: 10,
          },
          {
            id: "ficc-fx-commodities-4",
            title: "Contango, backwardation and roll yield",
            exerciseCount: 10,
          },
        ],
      },
      {
        id: "ficc-options-floor",
        title: "Options and the trading floor",
        description:
          "Payoffs, parity, the Greeks, volatility, market making, and the trade idea, then a mixed review.",
        lessons: [
          {
            id: "ficc-options-floor-1",
            title: "Payoffs and put-call parity",
            exerciseCount: 10,
          },
          {
            id: "ficc-options-floor-2",
            title: "The Greeks and delta hedging",
            exerciseCount: 10,
          },
          {
            id: "ficc-options-floor-3",
            title: "Implied volatility and the VIX",
            exerciseCount: 10,
          },
          {
            id: "ficc-options-floor-4",
            title: "Market making and the floor",
            exerciseCount: 10,
          },
          {
            id: "ficc-options-floor-5",
            title: "The trade idea and the mixed review",
            exerciseCount: 12,
          },
        ],
      },
    ],
  },
  {
    id: "quant",
    label: "Quant trading and research",
    shortLabel: "Quant",
    description:
      "The probability, expected value, betting, market making and statistics that trading and research interviews test, from counting outcomes to quoting a market.",
    units: [
      {
        id: "quant-counting",
        title: "Counting",
        description:
          "Multiply, arrange and choose: the counting every probability question starts from.",
        lessons: [
          {
            id: "quant-counting-1",
            title: "The multiplication rule and factorials",
            exerciseCount: 10,
          },
          {
            id: "quant-counting-2",
            title: "Combinations and repeated letters",
            exerciseCount: 10,
          },
          {
            id: "quant-counting-3",
            title: "Stars and bars, overlaps and pigeonholes",
            exerciseCount: 10,
          },
        ],
      },
      {
        id: "quant-probability",
        title: "Probability foundations",
        description:
          "Sample spaces, conditioning and Bayes, and the question to ask: how was the information obtained?",
        lessons: [
          {
            id: "quant-probability-1",
            title: "Sample spaces and 'at least one'",
            exerciseCount: 10,
          },
          {
            id: "quant-probability-2",
            title: "Conditional probability and independence",
            exerciseCount: 10,
          },
          {
            id: "quant-probability-3",
            title: "Total probability and Bayes",
            exerciseCount: 10,
          },
          {
            id: "quant-probability-4",
            title: "How was the information obtained?",
            exerciseCount: 10,
          },
        ],
      },
      {
        id: "quant-expectation",
        title: "Expected value and variance",
        description:
          "The fair value of a game, linearity with indicators, and how spread out the outcome is.",
        lessons: [
          {
            id: "quant-expectation-1",
            title: "Expected value and fair value",
            exerciseCount: 10,
          },
          {
            id: "quant-expectation-2",
            title: "Linearity and indicators",
            exerciseCount: 10,
          },
          {
            id: "quant-expectation-3",
            title: "Variance, standard deviation and correlation",
            exerciseCount: 10,
          },
          {
            id: "quant-expectation-4",
            title: "Max, min and Jensen",
            exerciseCount: 10,
          },
        ],
      },
      {
        id: "quant-distributions",
        title: "Distributions and waiting times",
        description:
          "Named distributions, how long you wait for a 6 or a pattern, and why sums look normal.",
        lessons: [
          {
            id: "quant-distributions-1",
            title: "Binomial, geometric and the coupon collector",
            exerciseCount: 10,
          },
          {
            id: "quant-distributions-2",
            title: "Pattern waiting times",
            exerciseCount: 10,
          },
          {
            id: "quant-distributions-3",
            title: "Rare events, uniforms and the birthday problem",
            exerciseCount: 10,
          },
          {
            id: "quant-distributions-4",
            title: "The normal, the CLT and the law of large numbers",
            exerciseCount: 10,
          },
        ],
      },
      {
        id: "quant-games",
        title: "Games, random walks and puzzles",
        description:
          "Stop or roll again, fair games and ruin, the classic probability puzzles and the recurring brainteasers.",
        lessons: [
          {
            id: "quant-games-1",
            title: "Optimal stopping",
            exerciseCount: 10,
          },
          {
            id: "quant-games-2",
            title: "Fair games, martingales and gambler's ruin",
            exerciseCount: 10,
          },
          {
            id: "quant-games-3",
            title: "Biased walks, matching and the prisoners",
            exerciseCount: 10,
          },
          {
            id: "quant-games-4",
            title: "Brainteasers: the key idea",
            exerciseCount: 10,
          },
        ],
      },
      {
        id: "quant-betting",
        title: "Betting, Kelly and market making",
        description:
          "Price a bet, size it, then quote a two-way market and survive being traded against.",
        lessons: [
          {
            id: "quant-betting-1",
            title: "EV of a bet and odds",
            exerciseCount: 10,
          },
          {
            id: "quant-betting-2",
            title: "Kelly, variance and risk of ruin",
            exerciseCount: 10,
          },
          {
            id: "quant-betting-3",
            title: "Making a market",
            exerciseCount: 10,
          },
          {
            id: "quant-betting-4",
            title: "Adverse selection and arbitrage-free quotes",
            exerciseCount: 10,
          },
        ],
      },
      {
        id: "quant-stats",
        title: "Statistics, options and the final round",
        description:
          "Research-side statistics, options intuition, and a mixed review in the shape of the questions interviewers ask.",
        lessons: [
          {
            id: "quant-stats-1",
            title: "Sample statistics and confidence intervals",
            exerciseCount: 10,
          },
          {
            id: "quant-stats-2",
            title: "Tests, regression and the overfitting trap",
            exerciseCount: 11,
          },
          {
            id: "quant-stats-3",
            title: "Options: payoffs, parity and replication",
            exerciseCount: 11,
          },
          {
            id: "quant-stats-4",
            title: "Options: Greeks and volatility",
            exerciseCount: 10,
          },
          {
            id: "quant-stats-5",
            title: "Mixed review: the interview round",
            exerciseCount: 12,
          },
        ],
      },
    ],
  },
];
