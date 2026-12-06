// Copied from simplytk.com (src/lib/learn-bank/ficc.ts); keep the two in step.
/**
 * The FICC, sales and trading track: time value of money and bond pricing
 * first, then duration, the yield curve, rates products, credit, FX and
 * commodities, options and the trading floor, ending in a mixed review in
 * the shape of the questions a desk asks. Pure data; the shape is in
 * src/lib/learn.ts and the invariants in src/lib/__tests__/learn-bank.test.ts.
 */
import type { Track } from "../engine";

export const FICC_TRACK: Track = {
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
          teach:
            "A pound today is worth more than a pound next year, because today's pound can be invested and grow. Compounding moves money forward: 100 invested at 5% is 105 after one year and 100 x 1.05^2 = 110.25 after two. Discounting runs the same calculation backwards: a cash flow of 110 due in one year is worth 110 / 1.10 = 100 today if the rate is 10%. The number you multiply by, 1 / (1 + r)^n, is the discount factor. Every price in fixed income is a sum of future cash flows, each multiplied by its discount factor. Get this one habit right and bonds, swaps, forwards and options all follow.",
          keyPoints: [
            "Future value = cash x (1 + r)^n. Present value = cash / (1 + r)^n.",
            "The discount factor 1 / (1 + r)^n is below 1 and shrinks as r or n grows.",
            "A higher rate makes a future cash flow worth less today.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "ficc-foundations-1-1",
              prompt: "Working out what a future cash flow is worth today is called ___.",
              options: ["discounting", "compounding", "amortising"],
              answer: 0,
              explanation:
                "Discounting divides by (1 + r)^n to bring a future amount back to today. Compounding is the reverse, growing today's money forward.",
            },
            {
              kind: "numeric",
              id: "ficc-foundations-1-2",
              prompt:
                "You invest 100 at 5% a year, compounded annually. What is it worth after two years?",
              answer: 110.25,
              tolerance: 0.01,
              aside: "FV = cash x (1 + r)^n",
              explanation:
                "100 x 1.05 = 105 after one year, then 105 x 1.05 = 110.25 after two. The extra 0.25 is interest on interest, which is what compounding means.",
            },
            {
              kind: "numeric",
              id: "ficc-foundations-1-3",
              prompt:
                "A payment of 110 is due in one year and the rate is 10%. What is it worth today?",
              answer: 100,
              tolerance: 0.01,
              aside: "PV = cash / (1 + r)^n",
              explanation:
                "PV = 110 / 1.10 = 100. The 10 of interest you could have earned is exactly the gap between 100 today and 110 in a year.",
            },
            {
              kind: "truefalse",
              id: "ficc-foundations-1-4",
              prompt:
                "If the discount rate rises, the present value of a fixed future cash flow falls.",
              answer: true,
              explanation:
                "You divide by a bigger number, so the present value is smaller. This inverse link between rates and present values is the whole reason bond prices fall when yields rise.",
            },
            {
              kind: "choice",
              id: "ficc-foundations-1-5",
              prompt:
                "Which of these is the discount factor for a cash flow two years away at a 5% rate?",
              options: ["1 / 1.05^2", "1.05^2", "1 / (2 x 1.05)", "1 - 0.05 x 2"],
              answer: 0,
              explanation:
                "The discount factor is 1 / (1 + r)^n, here 1 / 1.05^2 = 0.907. Multiplying by 1.05^2 would compound forward, and the other two ignore compounding altogether.",
            },
            {
              kind: "numeric",
              id: "ficc-foundations-1-6",
              prompt:
                "The rate is 5%. What is the discount factor for a cash flow two years away? Give it to three decimals.",
              answer: 0.907,
              tolerance: 0.002,
              aside: "DF = 1 / (1 + r)^n",
              explanation:
                "1.05^2 = 1.1025, so DF = 1 / 1.1025 = 0.907. A discount factor is always below 1 for a positive rate, and it gets smaller the further out you go.",
            },
            {
              kind: "classify",
              id: "ficc-foundations-1-7",
              prompt:
                "Does each change raise or lower the present value of a fixed cash flow due in the future?",
              buckets: ["Raises PV", "Lowers PV"],
              items: [
                { text: "The discount rate falls", bucket: 0 },
                { text: "The cash flow arrives later", bucket: 1 },
                { text: "The discount rate rises", bucket: 1 },
                { text: "The cash flow arrives sooner", bucket: 0 },
              ],
              explanation:
                "PV = cash / (1 + r)^n. A smaller r or a smaller n means dividing by less, so PV is higher. A bigger r or more years means dividing by more.",
            },
            {
              kind: "numeric",
              id: "ficc-foundations-1-8",
              prompt:
                "A payment of 121 is due in two years. The rate is 10% a year. What is its present value?",
              answer: 100,
              tolerance: 0.05,
              aside: "PV = cash / (1 + r)^n",
              explanation:
                "1.10^2 = 1.21, so PV = 121 / 1.21 = 100. Dividing by 1.20 (ignoring the compounding) would give 100.83, which is the usual slip.",
            },
            {
              kind: "order",
              id: "ficc-foundations-1-9",
              prompt: "Put the steps for valuing a stream of future cash flows in order.",
              steps: [
                "List each cash flow and when it arrives",
                "Work out each flow's discount factor 1 / (1 + r)^n at the chosen rate",
                "Multiply each cash flow by its discount factor",
                "Add the present values together",
              ],
              explanation:
                "Price is the sum of discounted cash flows. You need the timing before you can build a discount factor, the factor before you can discount, and every discounted flow before you can add.",
            },
            {
              kind: "choice",
              id: "ficc-foundations-1-10",
              prompt:
                "Two promises pay 100: one in a year, one in three years, both discounted at 4%. Which is worth more today, and why?",
              options: [
                "The one-year promise, because it is divided by 1.04 once rather than three times",
                "The three-year promise, because it earns interest for longer",
                "They are worth the same, because the cash amount is identical",
              ],
              answer: 0,
              explanation:
                "Same cash, but 100 / 1.04 beats 100 / 1.04^3. Earning interest for longer helps money you already hold, not money you are still waiting for.",
            },
          ],
        },
        {
          id: "ficc-foundations-2",
          title: "Pricing a bond",
          teach:
            "A bond is a loan cut into a promise: fixed coupons each year and the face value (par, usually 100) back at maturity. Its price is the sum of those cash flows, each discounted at the market yield. A one-year bond with a 5% coupon pays 105 in a year; at a 6% yield it is worth 105 / 1.06 = 99.06. A two-year 5% bond pays 5 next year and 105 the year after: 5 / 1.06 + 105 / 1.06^2 = 4.72 + 93.45 = 98.17. A zero-coupon bond has no coupons, so its price is just the face discounted: 100 / 1.05^2 = 90.70 for two years at 5%. Because the yield sits in the denominator, price and yield always move in opposite directions.",
          keyPoints: [
            "Price = sum of coupons and face value, each divided by (1 + y)^n.",
            "A zero-coupon bond is priced as face / (1 + y)^N.",
            "Price and yield move inversely: yields up, prices down.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "ficc-foundations-2-1",
              prompt: "The amount a bond repays at maturity, usually 100, is called its ___ value.",
              options: ["face", "coupon", "market"],
              answer: 0,
              explanation:
                "Face value (par) is the redemption amount. The coupon is the periodic interest payment, and the market value is whatever the bond trades at today.",
            },
            {
              kind: "numeric",
              id: "ficc-foundations-2-2",
              prompt:
                "A one-year bond has face 100 and a 4% annual coupon. The market yield is 6%. What is its price?",
              answer: 98.11,
              tolerance: 0.02,
              aside: "P = (coupon + face) / (1 + y)",
              explanation:
                "In one year it pays 4 + 100 = 104. Discount at 6%: 104 / 1.06 = 98.11. The coupon is below the yield, so the bond sells below par.",
            },
            {
              kind: "truefalse",
              id: "ficc-foundations-2-3",
              prompt:
                "When the market yield rises, the price of an existing fixed-coupon bond falls.",
              answer: true,
              explanation:
                "The coupons are fixed, so a higher yield means dividing the same cash flows by bigger numbers. Price and yield move inversely, always.",
            },
            {
              kind: "numeric",
              id: "ficc-foundations-2-4",
              prompt:
                "A two-year zero-coupon bond has face 100. The yield is 5% a year. What is its price?",
              answer: 90.7,
              tolerance: 0.05,
              aside: "P = face / (1 + y)^N",
              explanation:
                "No coupons, so the only cash flow is 100 in two years: 100 / 1.05^2 = 100 / 1.1025 = 90.70. A zero always trades below face before maturity.",
            },
            {
              kind: "choice",
              id: "ficc-foundations-2-5",
              prompt:
                "Which expression prices a two-year bond with a 5% annual coupon and face 100 at a yield of 6%?",
              options: [
                "5 / 1.06 + 105 / 1.06^2",
                "5 / 1.06 + 5 / 1.06^2 + 100",
                "105 / 1.06^2",
                "(5 + 5 + 100) / 1.06",
              ],
              answer: 0,
              explanation:
                "Year one pays 5, year two pays the last coupon plus the face, 105, each discounted for its own number of years. Leaving the face undiscounted or lumping everything into one year are the usual mistakes.",
            },
            {
              kind: "numeric",
              id: "ficc-foundations-2-6",
              prompt:
                "Price a two-year bond: face 100, 5% annual coupon, yield 6%. Give the price to two decimals.",
              answer: 98.17,
              tolerance: 0.03,
              aside: "P = 5 / 1.06 + 105 / 1.06^2",
              explanation:
                "5 / 1.06 = 4.72 and 105 / 1.1236 = 93.45. Sum: 98.17. The bond is below par because its 5% coupon is less than the 6% the market now demands.",
            },
            {
              kind: "classify",
              id: "ficc-foundations-2-7",
              prompt:
                "Sort each item by whether it is fixed when the bond is issued or set by the market afterwards.",
              buckets: ["Fixed at issue", "Set by the market"],
              items: [
                { text: "Coupon rate", bucket: 0 },
                { text: "Price", bucket: 1 },
                { text: "Face value", bucket: 0 },
                { text: "Yield", bucket: 1 },
                { text: "Maturity date", bucket: 0 },
              ],
              explanation:
                "The contract fixes the coupon, the face and the maturity. The price is whatever buyers pay, and the yield is the discount rate implied by that price.",
            },
            {
              kind: "numeric",
              id: "ficc-foundations-2-8",
              prompt:
                "A two-year bond has face 100 and a 10% annual coupon. The yield is 8%. What is its price, to two decimals?",
              answer: 103.57,
              tolerance: 0.03,
              aside: "P = 10 / 1.08 + 110 / 1.08^2",
              explanation:
                "10 / 1.08 = 9.26 and 110 / 1.1664 = 94.31. Sum: 103.57. The coupon is above the yield, so the bond trades above par.",
            },
            {
              kind: "choice",
              id: "ficc-foundations-2-9",
              prompt:
                "A 3-year 5% annual coupon bond was priced at 97.33 when yields were 6%. Yields fall to 5%. What happens to the price?",
              options: [
                "It rises to 100, because coupon and yield are now equal",
                "It falls, because lower yields mean lower returns",
                "It stays at 97.33, because the coupons have not changed",
              ],
              answer: 0,
              explanation:
                "Lower yields raise prices. When the yield equals the coupon the discounted cash flows sum to exactly face value, so the bond trades at par, 100.",
            },
            {
              kind: "match",
              id: "ficc-foundations-2-10",
              prompt: "Match each bond to its price at a 5% yield.",
              pairs: [
                ["One-year zero, face 100", "95.24"],
                ["Two-year zero, face 100", "90.70"],
                ["One-year 5% coupon bond, face 100", "100.00"],
              ],
              explanation:
                "100 / 1.05 = 95.24 and 100 / 1.05^2 = 90.70 for the zeros. The 5% coupon bond at a 5% yield pays 105 / 1.05 = 100, which is par.",
            },
          ],
        },
        {
          id: "ficc-foundations-3",
          title: "Yield to maturity and current yield",
          teach:
            "Yield to maturity (YTM) is the single discount rate that makes the present value of a bond's cash flows equal its price. It is an internal rate of return, and it assumes you hold to maturity and reinvest coupons at that same rate. For a one-year bond you can read it straight off: a bond at 90 with a 10% coupon pays 110 in a year, so YTM = (10 + 10) / 90 = 22.2%. Current yield is cruder: annual coupon divided by price, so 5 / 97.33 = 5.14%. The three yields always line up the same way. Below par (a discount bond): YTM > current yield > coupon rate. Above par (a premium bond): coupon rate > current yield > YTM. At par all three are equal.",
          keyPoints: [
            "YTM is the discount rate that fits the price: the bond's IRR.",
            "Current yield = annual coupon / price.",
            "Discount bond: YTM > current yield > coupon. Premium bond: the reverse.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "ficc-foundations-3-1",
              prompt:
                "The single discount rate that makes a bond's discounted cash flows equal its price is its ___.",
              options: ["yield to maturity", "coupon rate", "current yield"],
              answer: 0,
              explanation:
                "That is the definition of YTM: the bond's internal rate of return. The coupon rate is fixed in the contract and current yield is just coupon over price.",
            },
            {
              kind: "numeric",
              id: "ficc-foundations-3-2",
              prompt:
                "A bond with a 5% annual coupon trades at 97.33. What is its current yield, in %?",
              answer: 5.14,
              tolerance: 0.03,
              unit: "%",
              aside: "Current yield = annual coupon / price",
              explanation:
                "5 / 97.33 = 0.0514, so 5.14%. It sits above the 5% coupon because you paid less than par for the same coupon.",
            },
            {
              kind: "numeric",
              id: "ficc-foundations-3-3",
              prompt:
                "A one-year bond trades at 90 with a 10% coupon and face 100. What is its yield to maturity, in %?",
              answer: 22.22,
              tolerance: 0.3,
              unit: "%",
              aside: "One-year YTM = (coupon + face - price) / price",
              explanation:
                "You pay 90 and get 110 back: 10 of coupon plus 10 of capital gain. (10 + 10) / 90 = 22.2%. Interviewers care more that you add the pull to par than that you nail the decimals.",
            },
            {
              kind: "choice",
              id: "ficc-foundations-3-4",
              prompt: "A bond's coupon rate is 6% and its YTM is 4%. Where does it trade?",
              options: ["Above par, at a premium", "Below par, at a discount", "At par"],
              answer: 0,
              explanation:
                "The coupon pays more than the market demands, so buyers bid the price above 100. Coupon above yield means premium; yield above coupon means discount.",
            },
            {
              kind: "truefalse",
              id: "ficc-foundations-3-5",
              prompt:
                "For a bond trading at a discount, the current yield is higher than the yield to maturity.",
              answer: false,
              explanation:
                "Below par the ordering is YTM > current yield > coupon. Current yield ignores the capital gain from being pulled back to par, which YTM includes.",
            },
            {
              kind: "classify",
              id: "ficc-foundations-3-6",
              prompt: "Sort each bond by whether it trades at a premium or at a discount.",
              buckets: ["Premium", "Discount"],
              items: [
                { text: "Coupon 7%, YTM 5%", bucket: 0 },
                { text: "Coupon 3%, YTM 6%", bucket: 1 },
                { text: "Price 104, face 100", bucket: 0 },
                { text: "Current yield 5.5%, coupon 5%", bucket: 1 },
                { text: "YTM 2%, coupon 4%", bucket: 0 },
              ],
              explanation:
                "Coupon above YTM, or price above face, means premium. A current yield above the coupon can only happen if the price is below par, so that one is a discount.",
            },
            {
              kind: "numeric",
              id: "ficc-foundations-3-7",
              prompt:
                "A one-year bond with a 5% coupon and face 100 trades at 95. What is its YTM, in %?",
              answer: 10.53,
              tolerance: 0.1,
              unit: "%",
              aside: "One-year YTM = (coupon + face - price) / price",
              explanation:
                "Cash back in a year is 105 on a 95 outlay: (5 + 5) / 95 = 10.5%. The coupon gives 5 and the pull to par gives another 5, both earned on 95.",
            },
            {
              kind: "choice",
              id: "ficc-foundations-3-8",
              prompt: "YTM assumes something about coupons that often fails in practice. What?",
              options: [
                "That each coupon is reinvested at the YTM itself",
                "That coupons are paid in advance",
                "That coupons grow with inflation",
                "That coupons are reinvested in equities",
              ],
              answer: 0,
              explanation:
                "YTM is an IRR, and an IRR assumes interim cash flows are reinvested at that same rate. If reinvestment rates differ, the realised return differs too.",
            },
            {
              kind: "match",
              id: "ficc-foundations-3-9",
              prompt: "Match each yield measure to what it is.",
              pairs: [
                ["Coupon rate", "Annual coupon divided by face value"],
                ["Current yield", "Annual coupon divided by price"],
                ["Yield to maturity", "Discount rate that equates PV of cash flows to price"],
              ],
              explanation:
                "The coupon rate is fixed on face, current yield rescales it by the price paid, and YTM also counts the capital gain or loss to par at maturity.",
            },
            {
              kind: "choice",
              id: "ficc-foundations-3-10",
              prompt:
                "A bond has a 5% coupon, a current yield of 4.8% and a YTM of 4.5%. Which statement is consistent with those numbers?",
              options: [
                "It trades above par",
                "It trades below par",
                "It trades at par",
                "The numbers cannot all be true at once",
              ],
              answer: 0,
              explanation:
                "Coupon > current yield > YTM is exactly the premium ordering. A current yield below the coupon already tells you the price is above 100.",
            },
          ],
        },
        {
          id: "ficc-foundations-4",
          title: "Reading the market",
          teach:
            "Every S&T interview opens with the markets: where the S&P 500, the 10-year Treasury yield, oil and gold are, what the Fed and the Bank of England did last, and a story you have read this week. You need to know what each number is before you can quote it. The Fed sets a target range for the overnight fed funds rate; the Bank of England sets Bank Rate, the rate it pays on reserves; the ECB publishes three rates and markets watch the deposit facility rate. The 10-year Treasury yield is the benchmark long rate. The VIX is Cboe's index of 30-day expected volatility of the S&P 500, pulled from option prices and quoted as an annualised standard deviation. Check the levels on the day; what we test here is what each one means.",
          keyPoints: [
            "Know what each headline number measures, then check its level on the day.",
            "Central banks set an overnight policy rate; long yields are set by the market.",
            "The VIX is implied 30-day S&P 500 volatility, annualised, nicknamed the fear index.",
            "Back a market view with data and a recent story, not an opinion.",
          ],
          exercises: [
            {
              kind: "choice",
              id: "ficc-foundations-4-1",
              prompt: "What does the VIX measure?",
              options: [
                "Expected 30-day volatility of the S&P 500, implied by option prices",
                "The realised volatility of the S&P 500 over the past 30 days",
                "The average daily trading volume of S&P 500 stocks",
                "The yield spread between corporate bonds and Treasuries",
              ],
              answer: 0,
              explanation:
                "The VIX is forward-looking: it is backed out of index option prices, not measured from past returns. That is why it is called the fear index.",
            },
            {
              kind: "fill",
              id: "ficc-foundations-4-2",
              prompt:
                "The Federal Reserve sets a target ___ for the overnight fed funds rate rather than a single number.",
              options: ["range", "ceiling", "average"],
              answer: 0,
              explanation:
                "The FOMC announces a target range 25 basis points wide, and moves it in steps. Quote both ends when asked where Fed funds is.",
            },
            {
              kind: "match",
              id: "ficc-foundations-4-3",
              prompt: "Match each central bank to the rate markets quote as its policy rate.",
              pairs: [
                ["Federal Reserve", "Fed funds target range"],
                ["Bank of England", "Bank Rate"],
                ["European Central Bank", "Deposit facility rate"],
              ],
              explanation:
                "The Fed targets a range for the overnight rate, the Bank sets Bank Rate on reserves, and although the ECB lists three rates, the deposit facility rate is the one markets watch.",
            },
            {
              kind: "truefalse",
              id: "ficc-foundations-4-4",
              prompt:
                "A VIX reading of 20 implies an expected one-month standard deviation of roughly 5.8%, not 20%.",
              answer: true,
              explanation:
                "The VIX is an annualised standard deviation. A reading of 20 implies roughly 20 / sqrt(12), about 5.8%, over one month. Reading it as a 20% monthly move is the classic slip.",
            },
            {
              kind: "classify",
              id: "ficc-foundations-4-5",
              prompt: "Is each rate set by a central bank or by the market?",
              buckets: ["Set by central bank", "Set by the market"],
              items: [
                { text: "Bank Rate", bucket: 0 },
                { text: "10-year Treasury yield", bucket: 1 },
                { text: "Fed funds target range", bucket: 0 },
                { text: "10-year gilt yield", bucket: 1 },
                { text: "ECB deposit facility rate", bucket: 0 },
              ],
              explanation:
                "Central banks set the overnight rate. Ten-year yields come from bond prices, which embed expected future policy plus a term premium, so a central bank cut does not have to pull them down.",
            },
            {
              kind: "choice",
              id: "ficc-foundations-4-6",
              prompt:
                "An interviewer asks for a recent market story. Which choice best matches what desks want to hear?",
              options: [
                "A macro or rates story from the FT, WSJ or Bloomberg, with the numbers behind it",
                "A meme stock that doubled last week",
                "A forecast with no data, delivered confidently",
                "A story about your own small portfolio",
              ],
              answer: 0,
              explanation:
                "The guides agree: a macro or rates story beats a meme stock, and answers backed by data beat opinion. Have one ready and know the levels it depends on.",
            },
            {
              kind: "fill",
              id: "ficc-foundations-4-7",
              prompt:
                "Bank Rate is the interest rate the Bank of England pays on ___ that commercial banks hold with it.",
              options: ["reserves", "mortgages", "gilts"],
              answer: 0,
              explanation:
                "Bank Rate is paid on reserves and charged on loans to banks; lenders pass it into mortgage and savings rates. That is the first step in transmission.",
            },
            {
              kind: "choice",
              id: "ficc-foundations-4-8",
              prompt:
                "Which of these is a driver of the gold price that interviewers expect you to name?",
              options: [
                "Real yields, because gold pays nothing and real yields are its opportunity cost",
                "Nominal yields alone, regardless of inflation",
                "Industrial demand for microchips",
                "The level of the VIX",
              ],
              answer: 0,
              explanation:
                "Higher real yields raise the cost of holding a non-yielding asset. The dollar and central bank buying are the other named drivers. It is real, not nominal, rates that matter.",
            },
            {
              kind: "match",
              id: "ficc-foundations-4-9",
              prompt: "Match each headline indicator to what it tells a trader.",
              pairs: [
                ["Core CPI", "Inflation excluding food and energy"],
                ["Non-farm payrolls", "US monthly jobs added"],
                ["10-year yield", "Benchmark long-term government borrowing cost"],
                ["IG and HY spreads", "Extra yield on corporate bonds over governments"],
              ],
              explanation:
                "These are the indicators the guides say to know: inflation, jobs, the benchmark long rate and credit spreads. Each one feeds a view on growth, inflation and policy.",
            },
            {
              kind: "truefalse",
              id: "ficc-foundations-4-10",
              prompt:
                "If the Fed cuts its policy rate, the 10-year Treasury yield must fall by the same amount.",
              answer: false,
              explanation:
                "The Fed sets the overnight rate. The 10-year yield is expected future short rates plus a term premium, so it can rise after a cut if inflation expectations or the term premium rise. Mortgage rates follow the long end, not Fed funds.",
            },
          ],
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
          teach:
            "Duration answers one question: how sensitive is this bond's price to its yield? Macaulay duration is the present-value-weighted average time to the bond's cash flows, in years. For a zero-coupon bond it is simply the maturity, because there is only one cash flow. For a coupon bond it is shorter than maturity, because some money arrives early. Take the two-year 5% bond at a 6% yield: the PV of year one is 4.72 and of year two 93.45, total 98.17, so Macaulay = (1 x 4.72 + 2 x 93.45) / 98.17 = 1.95 years. Modified duration divides by (1 + y): 1.95 / 1.06 = 1.84. Modified duration is the one you use for price changes: it is roughly the percentage price fall for a one percentage point rise in yield.",
          keyPoints: [
            "Macaulay duration = PV-weighted average time to cash flows, in years.",
            "Modified duration = Macaulay / (1 + y); it measures price sensitivity.",
            "A zero's Macaulay duration equals its maturity; a coupon bond's is shorter.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "ficc-duration-1-1",
              prompt:
                "___ duration is the present-value-weighted average time to a bond's cash flows, measured in years.",
              options: ["Macaulay", "Modified", "Effective"],
              answer: 0,
              explanation:
                "Macaulay duration is the weighted average time. Modified duration rescales it by (1 + y) to measure price sensitivity, and effective duration is for bonds with embedded options.",
            },
            {
              kind: "numeric",
              id: "ficc-duration-1-2",
              prompt:
                "A 3-year zero-coupon bond yields 5% with annual compounding. What is its Macaulay duration, in years?",
              answer: 3,
              unit: "years",
              explanation:
                "A zero has a single cash flow at maturity, so the weighted average time to cash flow is the maturity itself: 3 years. Only for zeros does duration equal maturity.",
            },
            {
              kind: "numeric",
              id: "ficc-duration-1-3",
              prompt:
                "A 3-year zero yields 5% (annual compounding). What is its modified duration? Give two decimals.",
              answer: 2.857,
              tolerance: 0.01,
              aside: "D_mod = D_mac / (1 + y)",
              explanation:
                "Macaulay is 3 years. Modified = 3 / 1.05 = 2.857. Forgetting the division and quoting 3 is the trap; the two measures only coincide under continuous compounding.",
            },
            {
              kind: "truefalse",
              id: "ficc-duration-1-4",
              prompt:
                "A coupon-paying bond's Macaulay duration is shorter than its time to maturity.",
              answer: true,
              explanation:
                "Coupons arrive before maturity and pull the weighted average time forward. Duration equals maturity only when all the cash arrives at the end, as with a zero.",
            },
            {
              kind: "choice",
              id: "ficc-duration-1-5",
              prompt:
                "Which of these is the correct link between modified and Macaulay duration (annual compounding)?",
              options: [
                "D_mod = D_mac / (1 + y)",
                "D_mod = D_mac x (1 + y)",
                "D_mod = D_mac - y",
                "D_mod = D_mac, always",
              ],
              answer: 0,
              explanation:
                "Dividing by (1 + y) turns the time measure into a price sensitivity. They are equal only under continuous compounding, so 'always equal' is the trap.",
            },
            {
              kind: "numeric",
              id: "ficc-duration-1-6",
              prompt:
                "A two-year bond's cash flows have PVs of 4.72 (year 1) and 93.45 (year 2), total 98.17. What is its Macaulay duration, in years, to two decimals?",
              answer: 1.95,
              tolerance: 0.01,
              unit: "years",
              aside: "D_mac = sum(t x PV_t) / sum(PV_t)",
              explanation:
                "(1 x 4.72 + 2 x 93.45) / 98.17 = (4.72 + 186.90) / 98.17 = 191.62 / 98.17 = 1.95 years. Most of the value sits at year two, so duration is close to but below 2.",
            },
            {
              kind: "classify",
              id: "ficc-duration-1-7",
              prompt:
                "Does each change make a bond's duration longer or shorter, other things equal?",
              buckets: ["Longer duration", "Shorter duration"],
              items: [
                { text: "Longer maturity", bucket: 0 },
                { text: "Higher coupon", bucket: 1 },
                { text: "Lower coupon", bucket: 0 },
                { text: "Higher yield", bucket: 1 },
              ],
              explanation:
                "More time or less cash arriving early pushes the weighted average out. A higher coupon or a higher yield puts more of the weight on the near cash flows, shortening it.",
            },
            {
              kind: "numeric",
              id: "ficc-duration-1-8",
              prompt:
                "A 10-year zero-coupon bond yields 4% (annual compounding). What is its modified duration? Give two decimals.",
              answer: 9.615,
              tolerance: 0.01,
              aside: "D_mod = D_mac / (1 + y)",
              explanation:
                "Macaulay is 10 years for a zero. Modified = 10 / 1.04 = 9.615. The interview shorthand 'duration 10 for a 10-year zero' refers to Macaulay.",
            },
            {
              kind: "choice",
              id: "ficc-duration-1-9",
              prompt: "An interviewer asks you to define duration. Which answer is safest?",
              options: [
                "The approximate % price change for a 1% yield change, with Macaulay as the average time",
                "The number of years until the bond matures",
                "The bond's annual coupon divided by its price",
                "The change in yield for a 1% change in price",
              ],
              answer: 0,
              explanation:
                "Lead with modified duration as price sensitivity, then mention Macaulay. 'Years to maturity' is only right for a zero, and it is the answer interviewers are listening for you not to give.",
            },
            {
              kind: "match",
              id: "ficc-duration-1-10",
              prompt: "Match each bond to its modified duration (annual compounding).",
              pairs: [
                ["3-year zero at 5%", "2.857"],
                ["10-year zero at 4%", "9.615"],
                ["2-year 5% coupon bond at 6%", "1.842"],
              ],
              explanation:
                "3 / 1.05 = 2.857 and 10 / 1.04 = 9.615 for the zeros. The coupon bond's Macaulay duration of 1.952 divided by 1.06 gives 1.842.",
            },
          ],
        },
        {
          id: "ficc-duration-2",
          title: "The price change and DV01",
          teach:
            "Modified duration turns a yield move into a price move: percentage change in price is roughly minus modified duration times the change in yield, dP / P = -D_mod x dy. A bond with modified duration 7 loses about 7 x 0.005 = 3.5% if yields rise 50 basis points, and gains about 3.5% if they fall 50. Remember a basis point is 0.01%, so 50 bp = 0.005 as a decimal. Desks also quote the sensitivity in money: DV01 (dollar value of a basis point, also PVBP) is the price change for a one basis point move, DV01 = P x D_mod x 0.0001. For a 100 bond with modified duration 7, DV01 = 100 x 7 x 0.0001 = 0.07. Long bonds are positions in DV01; hedging means matching it.",
          keyPoints: [
            "dP / P = -D_mod x dy. Yields up, price down, by duration times the move.",
            "1 bp = 0.01% = 0.0001. Convert before you multiply.",
            "DV01 = P x D_mod x 0.0001: the money change for one basis point.",
          ],
          exercises: [
            {
              kind: "numeric",
              id: "ficc-duration-2-1",
              prompt: "How many basis points are in 0.5 of a percentage point?",
              answer: 50,
              unit: "bps",
              explanation:
                "One basis point is a hundredth of a percentage point, so 0.5% = 50 bps. As a decimal that is 0.005, which is what goes into the duration formula.",
            },
            {
              kind: "numeric",
              id: "ficc-duration-2-2",
              prompt:
                "A bond has modified duration 7. Yields rise by 50 basis points. What is the approximate % change in price? Negative for a fall.",
              answer: -3.5,
              tolerance: 0.05,
              unit: "%",
              aside: "dP / P = -D_mod x dy",
              explanation:
                "dy = 0.005, so dP / P = -7 x 0.005 = -0.035 = -3.5%. Yields rose, so the price fell. Plugging in 50 instead of 0.005 is the unit error to avoid.",
            },
            {
              kind: "truefalse",
              id: "ficc-duration-2-3",
              prompt:
                "For a 100 basis point move in yield, the percentage price change is roughly the modified duration itself, in percent.",
              answer: true,
              explanation:
                "dy = 0.01, so dP / P = -D_mod x 0.01: a modified duration of 7 means about a 7% move for a full percentage point. That is the one-line definition desks use.",
            },
            {
              kind: "numeric",
              id: "ficc-duration-2-4",
              prompt:
                "A bond priced at 100 has modified duration 7. What is its DV01, in price points per basis point? Give it to two decimals.",
              answer: 0.07,
              tolerance: 0.001,
              aside: "DV01 = P x D_mod x 0.0001",
              explanation:
                "100 x 7 x 0.0001 = 0.07. One basis point moves the bond by 7 cents per 100 of face. Multiply by position size to get the money at risk per bp.",
            },
            {
              kind: "choice",
              id: "ficc-duration-2-5",
              prompt: "What does DV01 measure?",
              options: [
                "The price change for a one basis point change in yield",
                "The price change for a one percentage point change in yield",
                "The yield change for a one dollar change in price",
                "The dollar coupon paid per year",
              ],
              answer: 0,
              explanation:
                "DV01 is the dollar value of a basis point, one hundredth of a percent. Quoting it as the move for a full 1% overstates it by a factor of 100.",
            },
            {
              kind: "numeric",
              id: "ficc-duration-2-6",
              prompt:
                "Modified duration 5. Yields fall by 20 basis points. Approximate % price change? Positive for a rise.",
              answer: 1,
              tolerance: 0.02,
              unit: "%",
              aside: "dP / P = -D_mod x dy",
              explanation:
                "dy = -0.002, so dP / P = -5 x (-0.002) = +0.01 = +1%. Falling yields raise prices; the two minus signs cancel.",
            },
            {
              kind: "classify",
              id: "ficc-duration-2-7",
              prompt: "Will each bond's price move more or less than 5% for a 100 bp yield move?",
              buckets: ["More than 5%", "Less than 5%"],
              items: [
                { text: "Modified duration 9.6", bucket: 0 },
                { text: "Modified duration 1.8", bucket: 1 },
                { text: "10-year zero at 4%", bucket: 0 },
                { text: "2-year 5% bond at 6%", bucket: 1 },
              ],
              explanation:
                "For 100 bp the move is roughly the modified duration in percent. The 10-year zero has D_mod 9.6 and the 2-year coupon bond 1.8, so they land on opposite sides of 5.",
            },
            {
              kind: "numeric",
              id: "ficc-duration-2-8",
              prompt:
                "A bond priced at 95 has modified duration 4. What is its DV01 in price points? Give three decimals.",
              answer: 0.038,
              tolerance: 0.001,
              aside: "DV01 = P x D_mod x 0.0001",
              explanation:
                "95 x 4 x 0.0001 = 0.038. Using 100 instead of the actual price 95 gives 0.040, a small but real error that compounds on a big position.",
            },
            {
              kind: "order",
              id: "ficc-duration-2-9",
              prompt:
                "Put the steps for estimating a bond's price change from a yield move in order.",
              steps: [
                "Convert the yield move from bp to a decimal",
                "Multiply: minus modified duration times the decimal move",
                "Apply that percentage to the current price",
                "Scale by the position size for the money change",
              ],
              explanation:
                "Units first, then the sign, then price, then size. The step people skip is converting basis points to a decimal before multiplying.",
            },
            {
              kind: "numeric",
              id: "ficc-duration-2-10",
              prompt:
                "You hold 10 million face of a bond with DV01 of 0.07 per 100 face. Yields rise 1 bp. Roughly how much do you lose, in currency units?",
              answer: 7000,
              tolerance: 1,
              explanation:
                "0.07 per 100 is 0.0007 per unit of face. 10,000,000 x 0.0007 = 7,000. Scaling DV01 by position size is how a desk sizes its rate risk.",
            },
          ],
        },
        {
          id: "ficc-duration-3",
          title: "Convexity",
          teach:
            "Duration is a straight-line guess at a curved relationship. The true price-yield curve bends, and convexity measures that bend: it is the second derivative of price with respect to yield, divided by price. The improved estimate is dP / P = -D_mod x dy + 0.5 x C x dy^2. Because the correction is positive for an ordinary bond, duration alone overstates losses when yields rise and understates gains when they fall. Take a 5-year 5% bond at 6%: D_mod 4.278, convexity 23.41. For a 100 bp rise, duration says -4.278%; the convexity term adds 0.5 x 23.41 x 0.0001 = +0.117%, giving -4.16%, and exact repricing gives -4.163%. Convexity is good for the holder. Callable bonds and mortgage-backed securities can have negative convexity, because the issuer or the borrower can prepay when rates fall.",
          keyPoints: [
            "dP / P = -D_mod x dy + 0.5 x C x dy^2. Do not drop the 0.5.",
            "Convexity is positive for option-free bonds and helps the holder both ways.",
            "Callables and MBS can show negative convexity: prepayment caps the upside.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "ficc-duration-3-1",
              prompt:
                "___ measures the curvature of the price-yield relationship, the second-order term that duration misses.",
              options: ["Convexity", "Modified duration", "DV01"],
              answer: 0,
              explanation:
                "Duration is the first derivative (the slope), convexity the second (the curvature). DV01 is just duration expressed in money per basis point.",
            },
            {
              kind: "truefalse",
              id: "ficc-duration-3-2",
              prompt:
                "For an option-free bond, duration alone overstates the price fall when yields rise.",
              answer: true,
              explanation:
                "The convexity term 0.5 x C x dy^2 is positive whatever the sign of dy, so it offsets part of the duration loss and adds to the duration gain. That is why holders like convexity.",
            },
            {
              kind: "numeric",
              id: "ficc-duration-3-3",
              prompt:
                "A bond has convexity 23.41. Yields move 100 bp. What is the convexity correction to the % price change, in %? Give three decimals.",
              answer: 0.117,
              tolerance: 0.003,
              unit: "%",
              aside: "Convexity term = 0.5 x C x dy^2",
              explanation:
                "dy = 0.01, so dy^2 = 0.0001. 0.5 x 23.41 x 0.0001 = 0.00117 = 0.117%. Dropping the 0.5 doubles it, and using 1 instead of 0.01 for dy makes it absurd.",
            },
            {
              kind: "numeric",
              id: "ficc-duration-3-4",
              prompt:
                "Modified duration 4.278, convexity 23.41, yields rise 100 bp. Estimate the % price change using both terms. Negative for a fall; give two decimals.",
              answer: -4.16,
              tolerance: 0.02,
              unit: "%",
              aside: "dP / P = -D_mod x dy + 0.5 x C x dy^2",
              explanation:
                "Duration term: -4.278 x 0.01 = -4.278%. Convexity term: 0.5 x 23.41 x 0.0001 = +0.117%. Sum: -4.16%, close to the exact -4.163% from repricing.",
            },
            {
              kind: "choice",
              id: "ficc-duration-3-5",
              prompt: "Two bonds have the same duration. One has higher convexity. Which is true?",
              options: [
                "The higher-convexity bond gains more when yields fall and loses less when they rise",
                "The higher-convexity bond is riskier because it moves more in both directions",
                "They move identically because duration is what matters",
                "The higher-convexity bond pays a lower coupon",
              ],
              answer: 0,
              explanation:
                "With equal duration, convexity is pure upside: it adds to gains and cushions losses. That is why, other things equal, investors pay for it.",
            },
            {
              kind: "classify",
              id: "ficc-duration-3-6",
              prompt: "Sort each instrument by the sign of its convexity.",
              buckets: ["Positive convexity", "Can be negative"],
              items: [
                { text: "Option-free Treasury bond", bucket: 0 },
                { text: "Callable corporate bond", bucket: 1 },
                { text: "Mortgage-backed security", bucket: 1 },
                { text: "Zero-coupon gilt", bucket: 0 },
              ],
              explanation:
                "Fixed, non-callable cash flows give positive convexity. When the issuer can call or homeowners can prepay as rates fall, the price stops rising, which shows up as negative convexity.",
            },
            {
              kind: "numeric",
              id: "ficc-duration-3-7",
              prompt:
                "Modified duration 5, convexity 40, yields rise 200 bp. Estimate the % price change with both terms. Negative for a fall; one decimal.",
              answer: -9.2,
              tolerance: 0.05,
              unit: "%",
              aside: "dP / P = -D_mod x dy + 0.5 x C x dy^2",
              explanation:
                "dy = 0.02. Duration: -5 x 0.02 = -10%. Convexity: 0.5 x 40 x 0.0004 = +0.8%. Total -9.2%. The bigger the move, the more the convexity term matters, since it grows with dy squared.",
            },
            {
              kind: "choice",
              id: "ficc-duration-3-8",
              prompt: "When should you add the convexity term rather than rely on duration alone?",
              options: [
                "For anything but small yield moves, since the error grows with the square of the move",
                "Only for zero-coupon bonds",
                "Only when yields fall, never when they rise",
                "Never; duration is exact for option-free bonds",
              ],
              answer: 0,
              explanation:
                "Duration is a linear approximation. Its error is the convexity term, proportional to dy^2, so it is negligible for a few basis points and material for a big shift.",
            },
            {
              kind: "match",
              id: "ficc-duration-3-9",
              prompt: "Match each measure to what it captures.",
              pairs: [
                ["Modified duration", "First-order price sensitivity to yield"],
                ["Convexity", "Second-order curvature of price in yield"],
                ["DV01", "Money change for a one basis point move"],
                ["Macaulay duration", "PV-weighted average time to cash flows"],
              ],
              explanation:
                "Macaulay is a time, modified is a sensitivity, DV01 is that sensitivity in money, and convexity is the correction for curvature.",
            },
            {
              kind: "numeric",
              id: "ficc-duration-3-10",
              prompt:
                "A 5-year 5% coupon bond at 6% was priced at 95.79. Yields rise 100 bp and it reprices to 91.80. What was the exact % change? Negative for a fall; two decimals.",
              answer: -4.17,
              tolerance: 0.02,
              unit: "%",
              explanation:
                "(91.80 - 95.79) / 95.79 = -3.99 / 95.79 = -4.17% (with unrounded prices, -4.163%). Duration alone said -4.28%; duration plus convexity said -4.16%. The second-order estimate lands almost on the exact answer.",
            },
          ],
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
          teach:
            "The yield curve plots government bond yields against maturity. Normally it slopes up: longer bonds yield more, consistent with expected higher short rates plus a term premium for tying money up longer with more price uncertainty. A flat curve is read as uncertainty. An inverted curve, short yields above long, says the market expects rate cuts, and a 10-year minus 3-month inversion has preceded every US recession since 1970, with a loose 12 to 18 month lead and at least one false signal (1998). Four theories explain the shape: pure expectations (long yields average expected short rates), liquidity premium (plus a premium for longer bonds), market segmentation (maturities are separate markets) and preferred habitat (investors leave their horizon only for a premium).",
          keyPoints: [
            "Normal: up-sloping. Flat: uncertainty. Inverted: cuts expected, recession signal.",
            "Long yield = expected average short rate + term premium.",
            "The 10-year minus 3-month spread is the most reliable recession summary measure.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "ficc-curve-1-1",
              prompt:
                "A yield curve where short-dated yields are above long-dated yields is called ___.",
              options: ["inverted", "normal", "flat"],
              answer: 0,
              explanation:
                "Inverted means the curve slopes down. Normal slopes up, and flat means similar yields across maturities.",
            },
            {
              kind: "choice",
              id: "ficc-curve-1-2",
              prompt: "What does an inverted yield curve usually signal?",
              options: [
                "That the market expects the central bank to cut rates, and recession risk has risen",
                "That inflation is expected to accelerate sharply",
                "That the central bank has just started hiking",
                "That long bonds are riskier than short bonds",
              ],
              answer: 0,
              explanation:
                "Long yields below short yields mean the market expects short rates to fall. Historically that pattern has preceded recessions, which is why desks watch it.",
            },
            {
              kind: "truefalse",
              id: "ficc-curve-1-3",
              prompt:
                "The term premium is extra yield investors demand for holding longer-dated bonds.",
              answer: true,
              explanation:
                "Tying money up longer brings more price uncertainty, so investors want compensation beyond the expected path of short rates. That compensation is the term premium.",
            },
            {
              kind: "match",
              id: "ficc-curve-1-4",
              prompt: "Match each term structure theory to its claim.",
              pairs: [
                ["Pure expectations", "Long yields average expected future short rates"],
                ["Liquidity premium", "Longer bonds carry an added premium"],
                ["Market segmentation", "Each maturity is its own market"],
                ["Preferred habitat", "Investors leave their horizon only for a premium"],
              ],
              explanation:
                "Expectations is the baseline, liquidity premium adds a term premium, and the last two say supply and demand at each maturity set its own yield.",
            },
            {
              kind: "choice",
              id: "ficc-curve-1-5",
              prompt:
                "Which spread do the New York Fed studies find the most reliable recession summary measure?",
              options: [
                "10-year minus 3-month",
                "30-year minus 10-year",
                "2-year minus 1-year",
                "10-year minus the VIX",
              ],
              answer: 0,
              explanation:
                "The 10-year minus 3-month spread has inverted before every US recession since 1970. The expectations component carries the predictive power.",
            },
            {
              kind: "classify",
              id: "ficc-curve-1-6",
              prompt: "Does each description fit a normal or an inverted curve?",
              buckets: ["Normal", "Inverted"],
              items: [
                { text: "Yields rise with maturity", bucket: 0 },
                { text: "Short rates above long rates", bucket: 1 },
                { text: "Market expects rate cuts", bucket: 1 },
                { text: "The usual post-Depression shape", bucket: 0 },
              ],
              explanation:
                "Up-sloping is the usual shape and matches expected higher short rates plus a term premium. Down-sloping prices in cuts.",
            },
            {
              kind: "truefalse",
              id: "ficc-curve-1-7",
              prompt: "An inverted curve means a recession will start within three months.",
              answer: false,
              explanation:
                "The lead is loose, around 12 to 18 months, and 1998 was a false signal. A low term premium can also produce an inversion without a rise in recession risk. State the caveats, not a date.",
            },
            {
              kind: "fill",
              id: "ficc-curve-1-8",
              prompt:
                "A long-term government yield can be decomposed into the expected average future short rate plus the ___.",
              options: ["term premium", "credit spread", "coupon rate"],
              answer: 0,
              explanation:
                "The term premium is the second piece. Inflation expectations sit inside the expected-rate term; credit spreads belong to corporate bonds, not governments.",
            },
            {
              kind: "choice",
              id: "ficc-curve-1-9",
              prompt:
                "The central bank cuts its overnight rate but 10-year yields rise. Which explanation fits?",
              options: [
                "Markets raised their expected future short rates or the term premium rose",
                "This is impossible; long yields must follow the policy rate",
                "The 10-year bond's coupon was increased",
                "Bank Rate and the 10-year yield are the same thing",
              ],
              answer: 0,
              explanation:
                "The policy rate moves only the expected-rate term's starting point. If the cut raises inflation fears or deficits raise the term premium, the long end can sell off.",
            },
            {
              kind: "choice",
              id: "ficc-curve-1-10",
              prompt:
                "A 2s10s steepener is a bet that the gap between 10-year and 2-year yields widens. Which outcome makes money for it?",
              options: [
                "2-year yields fall more than 10-year yields as cuts get priced in",
                "10-year yields fall more than 2-year yields",
                "All yields rise by the same amount",
                "The curve inverts further",
              ],
              answer: 0,
              explanation:
                "A steepener wants the long minus short spread to grow. The front end rallying harder than the long end does that; a parallel shift leaves the slope unchanged.",
            },
          ],
        },
        {
          id: "ficc-curve-2",
          title: "Spot and forward rates",
          teach:
            "A spot rate is the yield on a zero-coupon bond for one maturity: lend today, get paid once at the end. A forward rate is the rate for a loan that starts in the future, locked in today. No-arbitrage ties them together: two years at the 2-year spot must equal one year at the 1-year spot rolled into the 1-year forward, so (1 + s2)^2 = (1 + s1) x (1 + f). If the 1-year spot is 4% and the 2-year spot is 5%, the forward is 1.05^2 / 1.04 - 1 = 1.1025 / 1.04 - 1 = 6.01%. An up-sloping curve therefore implies forwards above spots. Bootstrapping builds the spot curve one maturity at a time from coupon bond prices: price the shortest bond to get the first discount factor, then use it to strip the next.",
          keyPoints: [
            "Spot rate: a zero-coupon yield for one maturity. Forward: a future-start rate fixed today.",
            "(1 + s2)^2 = (1 + s1) x (1 + f), so f = (1 + s2)^2 / (1 + s1) - 1.",
            "Bootstrapping recovers discount factors one maturity at a time.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "ficc-curve-2-1",
              prompt:
                "A ___ rate is the interest rate for a loan that starts at a future date but is agreed today.",
              options: ["forward", "spot", "coupon"],
              answer: 0,
              explanation:
                "Forward rates are future-start rates implied by today's curve. Spot rates are for loans starting now, and the coupon rate is a bond's fixed payment.",
            },
            {
              kind: "numeric",
              id: "ficc-curve-2-2",
              prompt:
                "A one-year zero-coupon bond with face 100 trades at 95.24. What is the one-year spot rate, in %?",
              answer: 5,
              tolerance: 0.05,
              unit: "%",
              aside: "s1 = face / price - 1",
              explanation:
                "100 / 95.24 = 1.05, so the spot rate is 5%. A zero's price gives the spot rate directly, which is why bootstrapping starts with the shortest bond.",
            },
            {
              kind: "numeric",
              id: "ficc-curve-2-3",
              prompt:
                "The 1-year spot rate is 4% and the 2-year spot rate is 5%. What is the 1-year forward rate one year from now, in %? Two decimals.",
              answer: 6.01,
              tolerance: 0.03,
              unit: "%",
              aside: "f = (1 + s2)^2 / (1 + s1) - 1",
              explanation:
                "1.05^2 = 1.1025. Divide by 1.04: 1.0601. So f = 6.01%. It is above both spots because the curve slopes up; the rough answer 2 x 5 - 4 = 6 is close but not exact.",
            },
            {
              kind: "truefalse",
              id: "ficc-curve-2-4",
              prompt:
                "When the spot curve slopes upward, the implied one-year forward rates lie above the spot rates.",
              answer: true,
              explanation:
                "To average up to a higher 2-year rate after a lower 1-year rate, the second year's rate must be above both. Forwards exaggerate the slope of the spot curve.",
            },
            {
              kind: "choice",
              id: "ficc-curve-2-5",
              prompt:
                "Which equation links the 1-year spot s1, the 2-year spot s2 and the 1-year forward f starting in one year?",
              options: [
                "(1 + s2)^2 = (1 + s1) x (1 + f)",
                "s2 = (s1 + f) / 2 exactly",
                "(1 + s1)^2 = (1 + s2) x (1 + f)",
                "f = s2 - s1",
              ],
              answer: 0,
              explanation:
                "Two years at the 2-year spot must match one year at the 1-year spot rolled into the forward. The simple average is only an approximation, and the subtraction is wrong altogether.",
            },
            {
              kind: "numeric",
              id: "ficc-curve-2-6",
              prompt:
                "The 1-year spot is 3% and the 2-year spot is 4%. What is the 1-year forward rate one year out, in %? Two decimals.",
              answer: 5.01,
              tolerance: 0.03,
              unit: "%",
              aside: "f = (1 + s2)^2 / (1 + s1) - 1",
              explanation:
                "1.04^2 = 1.0816. Divide by 1.03: 1.0501. So f = 5.01%. The forward sits a little above the naive 2 x 4 - 3 = 5 because of compounding.",
            },
            {
              kind: "order",
              id: "ficc-curve-2-7",
              prompt: "Put the steps of bootstrapping a spot curve from coupon bonds in order.",
              steps: [
                "Take the shortest bond and solve for its discount factor",
                "Use that factor to discount the next bond's first coupon",
                "Solve the next bond's price for the next discount factor",
                "Repeat one maturity at a time out the curve",
                "Convert each discount factor into a spot rate",
              ],
              explanation:
                "Each bond's price has one unknown once the earlier discount factors are known, so the curve is built one maturity at a time. It is exact but gives a jagged forward curve, which is why smooth fits like Nelson-Siegel exist.",
            },
            {
              kind: "classify",
              id: "ficc-curve-2-8",
              prompt: "Is each rate a spot rate or a forward rate?",
              buckets: ["Spot", "Forward"],
              items: [
                { text: "Yield on a 2-year zero bought today", bucket: 0 },
                { text: "1-year rate starting in one year, fixed today", bucket: 1 },
                { text: "Rate for a 6-month loan beginning in 6 months", bucket: 1 },
                { text: "Yield on a 1-year Treasury bill", bucket: 0 },
              ],
              explanation:
                "Spot rates start now and pay once at the end. Anything that starts later but is agreed now is a forward.",
            },
            {
              kind: "choice",
              id: "ficc-curve-2-9",
              prompt:
                "The 1-year spot is 5% and the 2-year spot is 4%. What does the implied forward tell you?",
              options: [
                "The market is pricing a 1-year rate about 3% a year from now, below today's",
                "The forward is above 5%, because forwards always exceed spots",
                "The forward equals 4.5%, the average",
                "No forward can be computed from an inverted curve",
              ],
              answer: 0,
              explanation:
                "1.04^2 / 1.05 - 1 = 1.0816 / 1.05 - 1 = 3.01%. An inverted segment implies forwards below spots: the curve is pricing cuts.",
            },
            {
              kind: "numeric",
              id: "ficc-curve-2-10",
              prompt:
                "A two-year zero with face 100 trades at 90.70. What is the two-year spot rate, in %?",
              answer: 5,
              tolerance: 0.1,
              unit: "%",
              aside: "(1 + s2)^2 = face / price",
              explanation:
                "100 / 90.70 = 1.1025, and sqrt(1.1025) = 1.05, so s2 = 5%. Taking the square root, not dividing by two, is the step that undoes the compounding.",
            },
          ],
        },
        {
          id: "ficc-curve-3",
          title: "Real yields and breakevens",
          teach:
            "A nominal yield is what the bond pays in cash. A real yield is what it pays after inflation. Inflation-linked bonds pay a real yield directly: TIPS in the US index the principal to CPI, and index-linked gilts in the UK index to RPI, both with a lag. The coupon rate is fixed but it is applied to the indexed principal, so the cash coupon floats. Breakeven inflation is the nominal yield minus the real yield on the linker of the same maturity: if the 10-year nominal is 4.5% and the 10-year real is 2.0%, the breakeven is 2.5%. It is a market read on expected inflation, with the caveat that it also contains inflation-risk and liquidity premia. The exact Fisher relation is (1 + nominal) = (1 + real) x (1 + inflation); the subtraction is an approximation.",
          keyPoints: [
            "Breakeven inflation = nominal yield - real yield, same maturity.",
            "Linkers index the principal; the coupon rate is fixed but the cash coupon floats.",
            "Fisher exact: (1 + i) = (1 + r)(1 + pi). Real is approximately nominal minus inflation.",
          ],
          exercises: [
            {
              kind: "numeric",
              id: "ficc-curve-3-1",
              prompt:
                "The 10-year nominal yield is 4.5% and the 10-year TIPS real yield is 2.0%. What is the 10-year breakeven inflation rate, in %?",
              answer: 2.5,
              tolerance: 0.01,
              unit: "%",
              aside: "Breakeven = nominal - real",
              explanation:
                "4.5% - 2.0% = 2.5%. If inflation averages above 2.5%, the linker beats the nominal; below, the nominal wins. Hence the name.",
            },
            {
              kind: "fill",
              id: "ficc-curve-3-2",
              prompt:
                "The gap between a nominal government yield and the real yield on a linker of the same maturity is called ___ inflation.",
              options: ["breakeven", "headline", "core"],
              answer: 0,
              explanation:
                "Breakeven inflation is the rate that makes the two bonds pay the same. Headline and core are measures of actual inflation, not market-implied ones.",
            },
            {
              kind: "truefalse",
              id: "ficc-curve-3-3",
              prompt: "TIPS pay a fixed dollar coupon regardless of inflation.",
              answer: false,
              explanation:
                "The coupon rate is fixed, but it is applied to a principal that is indexed to CPI, so the dollar coupon rises with inflation. Fixed rate, floating cash amount.",
            },
            {
              kind: "numeric",
              id: "ficc-curve-3-4",
              prompt:
                "A nominal yield is 5% and the breakeven inflation rate is 2.2%. What real yield does that imply, in %?",
              answer: 2.8,
              tolerance: 0.01,
              unit: "%",
              aside: "Real = nominal - breakeven",
              explanation:
                "Breakeven is nominal minus real, so real = 5% - 2.2% = 2.8%. Rearranging the same identity is all that is asked.",
            },
            {
              kind: "choice",
              id: "ficc-curve-3-5",
              prompt: "Why is breakeven inflation not a pure measure of expected inflation?",
              options: [
                "It also contains an inflation-risk premium and a liquidity premium",
                "Because TIPS have no coupon",
                "Because nominal yields ignore the term premium",
                "Because the CPI lag makes it meaningless",
              ],
              answer: 0,
              explanation:
                "Investors pay for inflation protection and demand compensation for the linker's poorer liquidity, so the gap is expectations plus premia. Say so when quoting it.",
            },
            {
              kind: "numeric",
              id: "ficc-curve-3-6",
              prompt:
                "Nominal rate 5%, inflation 2%. What is the exact real rate from the Fisher relation, in %? Two decimals.",
              answer: 2.94,
              tolerance: 0.02,
              unit: "%",
              aside: "1 + r = (1 + i) / (1 + pi)",
              explanation:
                "1.05 / 1.02 = 1.0294, so r = 2.94%. The approximation 5% - 2% = 3% is close; the gap is the small cross term the subtraction drops.",
            },
            {
              kind: "match",
              id: "ficc-curve-3-7",
              prompt: "Match each inflation-linked instrument to its index.",
              pairs: [
                ["US TIPS", "CPI-U, with a three-month lag"],
                ["UK index-linked gilts", "RPI, moving to CPIH from 2030"],
                ["Breakeven rate", "Nominal yield minus real yield"],
              ],
              explanation:
                "TIPS use CPI-U and linkers use RPI (aligned with CPIH from 2030). The breakeven is not a bond at all but the difference between the two yields.",
            },
            {
              kind: "classify",
              id: "ficc-curve-3-8",
              prompt: "Which assets gain from rising inflation expectations and which suffer?",
              buckets: ["Tends to gain", "Tends to suffer"],
              items: [
                { text: "TIPS and index-linked gilts", bucket: 0 },
                { text: "Long-dated nominal bonds", bucket: 1 },
                { text: "Commodities", bucket: 0 },
                { text: "A fixed-coupon 30-year Treasury", bucket: 1 },
              ],
              explanation:
                "Inflation erodes fixed cash flows, so nominal bonds lose. Linkers index to it and commodities are what is getting dearer, so they tend to gain.",
            },
            {
              kind: "choice",
              id: "ficc-curve-3-9",
              prompt:
                "The 2-year spot is 5% and nominal 10-year yields rise while 10-year real yields are unchanged. What has moved?",
              options: [
                "Breakeven inflation has risen",
                "The real yield has risen",
                "The 2-year spot must have fallen",
                "Breakeven inflation has fallen",
              ],
              answer: 0,
              explanation:
                "Breakeven = nominal - real. Nominal up with real flat means the breakeven widened: the market is pricing more inflation. The 2-year spot is a distraction.",
            },
            {
              kind: "truefalse",
              id: "ficc-curve-3-10",
              prompt:
                "If inflation averages more than the breakeven rate, the linker outperforms the nominal bond of the same maturity.",
              answer: true,
              explanation:
                "The breakeven is the inflation rate at which the two bonds pay the same. Above it the linker's indexed principal wins; below it the nominal wins. The breakeven is not the real yield itself, which is the trap.",
            },
          ],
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
          teach:
            "A central bank controls one short rate. Bank Rate is what the Bank of England pays on reserves and charges on loans to banks; lenders pass it into mortgage and savings rates. Higher rates raise repayments and make saving more attractive, so spending and firms' pricing power fall and inflation eases. That chain is transmission. When the policy rate is already near zero the bank can buy bonds instead: quantitative easing (QE) creates reserves to buy mostly gilts, pushing prices up and yields down, and gilt yields benchmark other borrowing costs, so the channels are cheaper borrowing, higher asset prices and cheaper corporate funding. Quantitative tightening (QT) unwinds QE by not reinvesting maturities or actively selling, extinguishing the reserves. The Bank says QT is not its main inflation tool; it is meant to restore room for future QE.",
          keyPoints: [
            "Transmission: policy rate, then bank lending and deposit rates, then spending and inflation.",
            "QE buys bonds with new reserves: prices up, yields down. QT reverses it.",
            "The policy rate is overnight; long yields embed expected rates plus a term premium.",
          ],
          exercises: [
            {
              kind: "choice",
              id: "ficc-rates-1-1",
              prompt: "What does quantitative easing do to government bond prices and yields?",
              options: [
                "Prices up, yields down",
                "Prices down, yields up",
                "Prices up, yields up",
                "No effect, because the central bank only sets the overnight rate",
              ],
              answer: 0,
              explanation:
                "The central bank is a large new buyer, so prices rise and yields fall. 'QE raises yields' is the trap; it is QT that removes the buyer.",
            },
            {
              kind: "order",
              id: "ficc-rates-1-2",
              prompt: "Put the steps of monetary transmission after a rate rise in order.",
              steps: [
                "Central bank raises its policy rate",
                "Banks raise mortgage and savings rates",
                "Repayments rise and saving becomes more attractive",
                "Household spending and firms' pricing power fall",
                "Inflation eases",
              ],
              explanation:
                "The rate on reserves feeds into bank rates, which change behaviour, which cools demand and prices. Interviewers want the chain, not just the first link.",
            },
            {
              kind: "truefalse",
              id: "ficc-rates-1-3",
              prompt: "Quantitative tightening creates new central bank reserves.",
              answer: false,
              explanation:
                "QT extinguishes the reserves QE created, by letting bonds mature without reinvestment or by selling them. QE creates reserves; QT destroys them.",
            },
            {
              kind: "fill",
              id: "ficc-rates-1-4",
              prompt:
                "Under QE the Bank of England creates reserves and buys mostly ___, pushing their yields down.",
              options: ["gilts", "equities", "foreign currency"],
              answer: 0,
              explanation:
                "QE purchases were mostly gilts with some corporate bonds. Gilt yields benchmark other borrowing costs, so the effect spreads through the economy.",
            },
            {
              kind: "classify",
              id: "ficc-rates-1-5",
              prompt: "Sort each action by whether it is QE or QT.",
              buckets: ["QE", "QT"],
              items: [
                { text: "Buying gilts with newly created reserves", bucket: 0 },
                { text: "Letting maturing bonds roll off without reinvesting", bucket: 1 },
                { text: "Actively selling bonds back to the market", bucket: 1 },
                { text: "Pushing bond prices up and yields down", bucket: 0 },
              ],
              explanation:
                "QE is buying with new reserves; QT is run-off or active sales that extinguish reserves. The direction of the price effect follows from who is buying.",
            },
            {
              kind: "choice",
              id: "ficc-rates-1-6",
              prompt: "Which rate does a central bank actually control directly?",
              options: [
                "The overnight policy rate it pays on reserves",
                "The 10-year government bond yield",
                "The rate banks charge on 5-year fixed mortgages",
                "Corporate bond yields",
              ],
              answer: 0,
              explanation:
                "The bank sets the overnight rate. Everything further out is set by markets from expected future policy plus premia, which is why it can move the other way.",
            },
            {
              kind: "choice",
              id: "ficc-rates-1-7",
              prompt: "The Bank of England describes the purpose of QT as which of these?",
              options: [
                "Restoring room to use QE again in future, not acting as the main inflation tool",
                "Replacing Bank Rate as the main tool against inflation",
                "Raising gilt prices to help the Treasury borrow",
                "Weakening sterling to boost exports",
              ],
              answer: 0,
              explanation:
                "The Bank is explicit that Bank Rate is the main tool and QT is about unwinding the balance sheet so QE can be used again if needed.",
            },
            {
              kind: "match",
              id: "ficc-rates-1-8",
              prompt: "Match each QE channel to how it helps the economy.",
              pairs: [
                ["Lower gilt yields", "Cheaper borrowing benchmarked off gilts"],
                ["Higher asset prices", "Wealth effect supports spending"],
                ["Corporate bond purchases", "Cheaper funding for companies"],
              ],
              explanation:
                "The Bank lists three channels: borrowing costs, asset prices and wealth, and corporate funding. All three run through the prices of what it buys.",
            },
            {
              kind: "truefalse",
              id: "ficc-rates-1-9",
              prompt:
                "After a policy rate cut, fixed mortgage rates can rise if long-dated government yields rise.",
              answer: true,
              explanation:
                "Fixed mortgages price off longer yields, which are expected future short rates plus a term premium. A cut that lifts inflation expectations or the term premium can push them up.",
            },
            {
              kind: "choice",
              id: "ficc-rates-1-10",
              prompt:
                "Yields rise after a rate cut. In the decomposition of a long yield, which component must have moved up?",
              options: [
                "Expected future short rates, the term premium, or both",
                "The current overnight rate",
                "The bond's coupon",
                "The credit spread on government debt",
              ],
              answer: 0,
              explanation:
                "Long yield = expected average short rate + term premium. With the overnight rate cut, only a higher expected path or a higher term premium can lift the long end.",
            },
          ],
        },
        {
          id: "ficc-rates-2",
          title: "Interest rate swaps",
          teach:
            "A plain vanilla interest rate swap exchanges a fixed rate for a floating rate on a notional that is never paid, over the counter. The swap rate is the fixed rate that makes the swap worth zero at the start. Who wins when rates rise? The party paying fixed and receiving floating: its payments are locked while its receipts go up. Desks call paying fixed a payer swap and receiving fixed a receiver swap; a payer gains as rates rise, a receiver as they fall. Example on 100,000 notional, annual settlement: A pays 5% fixed, B pays floating. If floating is 4%, A owes 5,000 and B owes 4,000, so A pays B 1,000 net. If floating is 5.25%, B owes 5,250 and pays A 250 net. Swaps turn floating liabilities into fixed ones, or the reverse.",
          keyPoints: [
            "Fixed leg against floating leg on a notional that is never exchanged.",
            "Pay fixed, receive floating: a payer swap, which gains when rates rise.",
            "Only the net difference changes hands at each settlement.",
          ],
          exercises: [
            {
              kind: "truefalse",
              id: "ficc-rates-2-1",
              prompt:
                "In a plain vanilla interest rate swap the notional principal is exchanged at the start and returned at the end.",
              answer: false,
              explanation:
                "The notional is only the base for calculating the interest payments; it never changes hands. Only the net interest difference is paid.",
            },
            {
              kind: "numeric",
              id: "ficc-rates-2-2",
              prompt:
                "Swap on 100,000 notional, annual settlement. A pays 5% fixed, B pays floating. Floating sets at 4%. How much does A pay B net?",
              answer: 1000,
              tolerance: 0.5,
              explanation:
                "A owes 5% x 100,000 = 5,000. B owes 4% x 100,000 = 4,000. Net, A pays B 1,000. Rates were below the fixed rate, so the fixed payer lost that period.",
            },
            {
              kind: "choice",
              id: "ficc-rates-2-3",
              prompt: "Rates rise after a swap is struck. Which party benefits?",
              options: [
                "The party paying fixed and receiving floating",
                "The party receiving fixed and paying floating",
                "Neither, because the notional is unchanged",
                "Both, because the swap rate resets",
              ],
              answer: 0,
              explanation:
                "The fixed payer's cost is locked while the floating it receives goes up. 'The fixed receiver wins when rates rise' is the trap; that party is hurt.",
            },
            {
              kind: "fill",
              id: "ficc-rates-2-4",
              prompt:
                "The fixed rate that sets a swap's net present value to zero at inception is the ___ rate.",
              options: ["swap", "repo", "coupon"],
              answer: 0,
              explanation:
                "The swap rate is the fair fixed rate for that maturity. The repo rate is for secured overnight borrowing, and a coupon belongs to a bond.",
            },
            {
              kind: "numeric",
              id: "ficc-rates-2-5",
              prompt:
                "Same swap on 100,000: A pays 5% fixed, B pays floating. Floating sets at 5.25%. How much does B pay A net?",
              answer: 250,
              tolerance: 0.5,
              explanation:
                "B owes 5.25% x 100,000 = 5,250 and A owes 5,000, so B pays A 250 net. Rates above the fixed rate favour the fixed payer.",
            },
            {
              kind: "classify",
              id: "ficc-rates-2-6",
              prompt: "Sort each position by whether it gains when rates rise or when they fall.",
              buckets: ["Gains if rates rise", "Gains if rates fall"],
              items: [
                { text: "Payer swap (pay fixed)", bucket: 0 },
                { text: "Receiver swap (receive fixed)", bucket: 1 },
                { text: "Long a fixed-coupon bond", bucket: 1 },
                { text: "Short a fixed-coupon bond", bucket: 0 },
              ],
              explanation:
                "Paying fixed and receiving floating profits as floating rises. Receiving fixed is like owning a bond: it gains as rates fall. Being short a bond is the mirror image and gains as yields rise.",
            },
            {
              kind: "choice",
              id: "ficc-rates-2-7",
              prompt:
                "A company has a floating-rate loan and fears rates will rise. Which swap hedges it?",
              options: [
                "Pay fixed, receive floating",
                "Receive fixed, pay floating",
                "Pay floating, receive floating on a different benchmark",
                "No swap can hedge a loan",
              ],
              answer: 0,
              explanation:
                "The floating received offsets the floating paid on the loan, leaving a fixed cost. This is the classic use: converting floating into fixed.",
            },
            {
              kind: "numeric",
              id: "ficc-rates-2-8",
              prompt:
                "Payer swap on 1,000,000 notional at 4% fixed, annual settlement. Floating sets at 5.25%. What does the fixed payer receive net?",
              answer: 12500,
              tolerance: 1,
              explanation:
                "Floating leg: 5.25% x 1,000,000 = 52,500. Fixed leg: 4% x 1,000,000 = 40,000. Net to the fixed payer: 12,500. Only the difference is paid.",
            },
            {
              kind: "match",
              id: "ficc-rates-2-9",
              prompt: "Match the desk term to the position.",
              pairs: [
                ["Payer swap", "Pay fixed, receive floating"],
                ["Receiver swap", "Receive fixed, pay floating"],
                ["Swap rate", "Fixed rate that makes the swap worth zero at the start"],
                ["Notional", "Amount interest is calculated on, never exchanged"],
              ],
              explanation:
                "Payer and receiver always refer to the fixed leg. Say 'pay fixed' out loud alongside the shorthand so there is no ambiguity.",
            },
            {
              kind: "choice",
              id: "ficc-rates-2-10",
              prompt:
                "You expect the central bank to hike more than the market prices. Which swap expresses the view?",
              options: [
                "Enter a payer swap: pay fixed, receive floating",
                "Enter a receiver swap: receive fixed, pay floating",
                "Buy a long-dated fixed-coupon bond",
                "Lend cash in the repo market",
              ],
              answer: 0,
              explanation:
                "If rates rise more than expected, the floating you receive beats the fixed you pay and the swap gains value. Receiving fixed or owning a bond is the opposite bet.",
            },
          ],
        },
        {
          id: "ficc-rates-3",
          title: "SOFR, SONIA and repo",
          teach:
            "Floating legs need a benchmark. In dollars it is SOFR, the Secured Overnight Financing Rate: the cost of borrowing cash overnight against Treasury collateral, measured from repo transactions and published by the New York Fed. In sterling it is SONIA, the sterling overnight unsecured rate, a trimmed mean of unsecured deposits, administered by the Bank of England. Both are overnight and replaced LIBOR; the difference is secured versus unsecured. A repo is the trade behind SOFR: you sell a bond and agree to buy it back later at a higher price, so you are borrowing cash against collateral, and the price difference is the repo rate. Lend 80 cash against 100 of bonds, repurchased at 88: repo rate 8 / 80 = 10%, haircut 20%. A reverse repo is the same trade from the cash lender's side.",
          keyPoints: [
            "SOFR: dollars, secured by Treasuries, from repo. SONIA: sterling, unsecured. Both overnight.",
            "Repo: sell a bond and buy it back dearer; the seller is the cash borrower.",
            "Repo rate = (repurchase price - cash) / cash. Haircut = collateral value above the cash lent.",
          ],
          exercises: [
            {
              kind: "choice",
              id: "ficc-rates-3-1",
              prompt: "What is the key difference between SOFR and SONIA?",
              options: [
                "SOFR is secured by Treasury collateral; SONIA is unsecured",
                "SOFR is unsecured; SONIA is secured by gilts",
                "SOFR is a three-month rate; SONIA is overnight",
                "SONIA is set by a bank panel; SOFR is transaction-based",
              ],
              answer: 0,
              explanation:
                "Both are overnight and transaction-based. SOFR comes from Treasury repo (secured); SONIA from unsecured sterling deposits. 'SOFR is unsecured' is the usual mix-up.",
            },
            {
              kind: "numeric",
              id: "ficc-rates-3-2",
              prompt:
                "A dealer borrows 80 of cash against 100 of bonds and repurchases them for 88. What is the repo rate for the term, in %?",
              answer: 10,
              tolerance: 0.05,
              unit: "%",
              aside: "Repo rate = (repurchase price - cash) / cash",
              explanation:
                "The extra paid is 88 - 80 = 8 on 80 borrowed: 8 / 80 = 10%. Dividing by the 100 of collateral instead of the 80 of cash is the trap.",
            },
            {
              kind: "numeric",
              id: "ficc-rates-3-3",
              prompt:
                "In the same repo, 80 of cash is lent against 100 of bonds. What is the haircut, in %?",
              answer: 20,
              tolerance: 0.05,
              unit: "%",
              aside: "Haircut = (collateral - cash) / collateral",
              explanation:
                "The lender holds 100 of collateral for 80 of cash, so 20 / 100 = 20% is the cushion against the collateral falling in value.",
            },
            {
              kind: "truefalse",
              id: "ficc-rates-3-4",
              prompt:
                "In a repo, the party that sells the security and agrees to buy it back is the cash borrower.",
              answer: true,
              explanation:
                "Selling now and repurchasing later at a higher price is borrowing cash against collateral. 'The buyer of the security is the borrower' gets it backwards.",
            },
            {
              kind: "fill",
              id: "ficc-rates-3-5",
              prompt: "SOFR is published each business day by the ___.",
              options: ["New York Fed", "Bank of England", "ISDA"],
              answer: 0,
              explanation:
                "The New York Fed publishes SOFR at about 8 a.m. ET from repo data. The Bank of England administers SONIA; ISDA writes derivatives documentation.",
            },
            {
              kind: "classify",
              id: "ficc-rates-3-6",
              prompt: "Sort each feature by whether it describes SOFR or SONIA.",
              buckets: ["SOFR", "SONIA"],
              items: [
                { text: "Collateralised by Treasuries", bucket: 0 },
                { text: "Unsecured sterling deposits", bucket: 1 },
                { text: "Administered by the Bank of England", bucket: 1 },
                { text: "Built from tri-party and cleared repo", bucket: 0 },
              ],
              explanation:
                "SOFR is the dollar secured rate from repo; SONIA the sterling unsecured rate the Bank of England administers. Currency and collateral are the two tells.",
            },
            {
              kind: "numeric",
              id: "ficc-rates-3-7",
              prompt:
                "A desk lends 100 overnight in repo and is repaid 101 the next day. What is the overnight repo rate, in %?",
              answer: 1,
              tolerance: 0.01,
              unit: "%",
              explanation:
                "(101 - 100) / 100 = 1% for the night. Unrealistically high for one day, but the mechanics are the point: the price gap is the interest.",
            },
            {
              kind: "choice",
              id: "ficc-rates-3-8",
              prompt:
                "A lender in repo holds collateral that falls from 100 to 80 while 100 of cash is out. What is the lender's problem?",
              options: [
                "It is 20 short if the borrower fails, which is why haircuts exist",
                "Nothing, because repo is unsecured anyway",
                "It owes the borrower the 20 of lost value",
                "The repo rate automatically rises to cover it",
              ],
              answer: 0,
              explanation:
                "Collateral is the only protection. If it is worth less than the cash lent, the lender is exposed; a haircut (over-collateralisation) is the cushion against exactly this.",
            },
            {
              kind: "match",
              id: "ficc-rates-3-9",
              prompt: "Match each term to its meaning.",
              pairs: [
                ["Repo", "Sell a security now, buy it back later at a higher price"],
                ["Reverse repo", "The same trade from the cash lender's side"],
                ["Haircut", "Collateral value above the cash lent"],
                ["Term repo", "A repo with a fixed end date"],
              ],
              explanation:
                "Repo and reverse repo are the two sides of one trade. The haircut protects the lender, and a term repo has a set maturity while an open repo rolls daily.",
            },
            {
              kind: "choice",
              id: "ficc-rates-3-10",
              prompt:
                "The Fed wants to drain reserves from the banking system for a day. Which operation does it use?",
              options: [
                "A reverse repo: it sells securities and agrees to buy them back",
                "A repo: it buys securities and agrees to sell them back",
                "Raising the fed funds target range",
                "Quantitative easing",
              ],
              answer: 0,
              explanation:
                "The Fed adds reserves via repo (lending cash) and drains them via reverse repo (borrowing cash against its securities) to steer the funds rate. The names are from the dealers' side: in the Fed's reverse repo it is the dealer who does the repo.",
            },
          ],
        },
        {
          id: "ficc-rates-4",
          title: "Futures, curve trades and the 10-year",
          teach:
            "Rates desks hedge client flow with Treasury futures: TU for the 2-year, FV for the 5-year, TY for the 10-year, TN for the ultra 10, US for the 30-year, AUL for the ultra 30. They are deeply liquid and settle by delivery of the cheapest-to-deliver bond. Curve trades bet on the slope rather than the level: a 2s5s flattener expects the gap between 5-year and 2-year yields to narrow, for example 2-year yields rising more than 5-year yields into hikes; a steepener expects the reverse. To talk about the 10-year, use the decomposition: its yield is the expected average future short rate plus a term premium. Fed policy works through the expected-rate component; the term premium responds to uncertainty, fiscal deficits and Treasury supply. Say which piece you think is moving and why.",
          keyPoints: [
            "Treasury futures by tenor: TU 2y, FV 5y, TY 10y, US 30y.",
            "A flattener wants the long minus short spread to narrow; a steepener wants it to widen.",
            "10-year yield = expected average short rate + term premium.",
          ],
          exercises: [
            {
              kind: "match",
              id: "ficc-rates-4-1",
              prompt: "Match each Treasury futures contract to its tenor.",
              pairs: [
                ["TU", "2-year"],
                ["FV", "5-year"],
                ["TY", "10-year"],
                ["US", "30-year"],
              ],
              explanation:
                "TU, FV, TY and US are the tickers rates desks use daily, with TN and AUL for the ultra 10 and ultra 30. They are the first hedge for client flow.",
            },
            {
              kind: "fill",
              id: "ficc-rates-4-2",
              prompt:
                "A 2s5s ___ is a trade that profits if the gap between 5-year and 2-year yields narrows.",
              options: ["flattener", "steepener", "butterfly"],
              answer: 0,
              explanation:
                "Flattening means the curve's slope shrinks. A steepener is the opposite bet; a butterfly trades the curvature between three points.",
            },
            {
              kind: "choice",
              id: "ficc-rates-4-3",
              prompt: "Which outcome makes money for a 2s5s flattener?",
              options: [
                "2-year yields rise more than 5-year yields",
                "5-year yields rise more than 2-year yields",
                "All yields fall by the same amount",
                "2-year yields fall more than 5-year yields",
              ],
              answer: 0,
              explanation:
                "The flattener wants 5-year minus 2-year to shrink. The front end selling off harder than the belly does that; the front end rallying harder would steepen the curve.",
            },
            {
              kind: "truefalse",
              id: "ficc-rates-4-4",
              prompt:
                "Treasury futures settle by delivery of the most expensive eligible bond in the basket.",
              answer: false,
              explanation:
                "The short chooses which eligible bond to deliver and picks the cheapest, so the future tracks the cheapest-to-deliver bond. That is why desks talk about the CTD.",
            },
            {
              kind: "classify",
              id: "ficc-rates-4-5",
              prompt:
                "Does each factor act mainly through the expected-rate component of the 10-year yield or through the term premium?",
              buckets: ["Expected rates", "Term premium"],
              items: [
                { text: "A more hawkish Fed path", bucket: 0 },
                { text: "Larger fiscal deficits and Treasury supply", bucket: 1 },
                { text: "Higher inflation expectations", bucket: 0 },
                { text: "Greater uncertainty about future rates", bucket: 1 },
              ],
              explanation:
                "Policy and inflation expectations move the expected path of short rates. Supply and uncertainty move the compensation for holding duration, the term premium.",
            },
            {
              kind: "choice",
              id: "ficc-rates-4-6",
              prompt:
                "An interviewer asks what moves the 10-year yield. Which answer shows the structure they want?",
              options: [
                "Expected average future short rates plus a term premium, then name which piece is moving",
                "The Fed sets it at each meeting",
                "The coupon on the current 10-year bond",
                "Only the level of the S&P 500",
              ],
              answer: 0,
              explanation:
                "The decomposition is the frame. Then you argue: hawkish Fed and sticky inflation move the expected path; deficits and supply move the term premium.",
            },
            {
              kind: "numeric",
              id: "ficc-rates-4-7",
              prompt:
                "The 2-year yield is 4.5% and the 10-year yield is 4.0%. What is the 2s10s spread in basis points? Negative if inverted.",
              answer: -50,
              unit: "bps",
              explanation:
                "10-year minus 2-year = 4.0% - 4.5% = -0.5% = -50 bps. A negative spread is an inverted segment of the curve.",
            },
            {
              kind: "choice",
              id: "ficc-rates-4-8",
              prompt:
                "You expect the central bank to cut faster than priced while long yields stay anchored by supply. Which curve trade fits?",
              options: [
                "A steepener: short the long end's richness and go long the front end",
                "A flattener: long the long end, short the front end",
                "An outright short of the 10-year",
                "A payer swap at the 2-year point",
              ],
              answer: 0,
              explanation:
                "Front-end yields falling while the long end holds widens the slope, which is what a steepener wants. A flattener or a front-end payer loses on that view.",
            },
            {
              kind: "truefalse",
              id: "ficc-rates-4-9",
              prompt:
                "A trader hedging a long position in 10-year Treasuries from a client would typically sell TY futures.",
              answer: true,
              explanation:
                "Long the bond means losing if yields rise; selling the 10-year future offsets that. Matching DV01 between the bond and the future sizes the hedge.",
            },
            {
              kind: "numeric",
              id: "ficc-rates-4-10",
              prompt:
                "A bond has DV01 of 0.08 per 100 face and a future has DV01 of 0.04 per 100 face. How many units of futures face offset 100 face of the bond?",
              answer: 200,
              tolerance: 0.5,
              explanation:
                "Match the money at risk per basis point: 0.08 / 0.04 = 2, so 200 face of futures per 100 face of bond. Hedge ratio is the ratio of DV01s.",
            },
          ],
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
          teach:
            "A corporate bond yields more than a government bond of the same maturity, and the gap is the credit spread: a bond at T+350 yields 350 basis points over the matching Treasury. The spread pays for default risk and widens with maturity, in recessions and when liquidity dries up. Ratings sort borrowers: S&P and Fitch run AAA, AA, A, BBB, BB, B, CCC and down; Moody's runs Aaa, Aa, A, Baa, Ba, B, Caa. The line that matters is BBB- at S&P and Fitch, Baa3 at Moody's: that is the last investment grade notch. One notch below, BB+ or Ba1, is high yield (speculative grade, junk). A company downgraded across that line is a fallen angel. Historically, average one-year default rates climb steeply down the scale: near zero for AAA, under 1% for BB, over 7% for single B.",
          keyPoints: [
            "Credit spread = corporate yield - government yield of the same maturity.",
            "Investment grade ends at BBB- (S&P, Fitch) and Baa3 (Moody's); BB+ and Ba1 are high yield.",
            "Spreads widen when default risk, risk aversion or illiquidity rise, and with maturity.",
          ],
          exercises: [
            {
              kind: "numeric",
              id: "ficc-credit-1-1",
              prompt:
                "A 5-year corporate bond yields 7.5% and the 5-year Treasury yields 4.0%. What is the credit spread in basis points?",
              answer: 350,
              unit: "bps",
              aside: "Spread = corporate yield - Treasury yield",
              explanation: "7.5% - 4.0% = 3.5% = 350 bps. On a desk this bond is quoted at T+350.",
            },
            {
              kind: "fill",
              id: "ficc-credit-1-2",
              prompt:
                "The lowest rating that still counts as investment grade at S&P and Fitch is ___.",
              options: ["BBB-", "BBB+", "BB+"],
              answer: 0,
              explanation:
                "BBB- is the floor of investment grade; BB+ is the top of high yield. Thinking BBB+ is the last IG notch is the named trap.",
            },
            {
              kind: "match",
              id: "ficc-credit-1-3",
              prompt: "Match each S&P rating to its Moody's equivalent.",
              pairs: [
                ["AAA", "Aaa"],
                ["BBB-", "Baa3"],
                ["BB+", "Ba1"],
                ["B", "B2"],
              ],
              explanation:
                "Moody's uses letters with numbers 1 to 3 where S&P uses plus and minus. BBB-/Baa3 is the IG floor; BB+/Ba1 is the first high-yield notch.",
            },
            {
              kind: "truefalse",
              id: "ficc-credit-1-4",
              prompt: "A bond rated Ba1 by Moody's is investment grade.",
              answer: false,
              explanation:
                "Ba1 is the Moody's equivalent of BB+, one notch below Baa3, the last investment grade rating. Ba1 is high yield.",
            },
            {
              kind: "choice",
              id: "ficc-credit-1-5",
              prompt: "What is a fallen angel?",
              options: [
                "An issuer downgraded from investment grade into high yield",
                "An issuer upgraded from high yield into investment grade",
                "A bond that has defaulted",
                "A bond trading above par",
              ],
              answer: 0,
              explanation:
                "Fallen angels cross the BBB-/Baa3 line downwards. Many IG-only funds must sell them, which is why the downgrade itself moves prices.",
            },
            {
              kind: "classify",
              id: "ficc-credit-1-6",
              prompt: "Sort each rating into investment grade or high yield.",
              buckets: ["Investment grade", "High yield"],
              items: [
                { text: "A-", bucket: 0 },
                { text: "BB", bucket: 1 },
                { text: "Baa3", bucket: 0 },
                { text: "CCC+", bucket: 1 },
                { text: "BBB", bucket: 0 },
                { text: "Ba2", bucket: 1 },
              ],
              explanation:
                "Everything from AAA down to BBB- (Baa3) is investment grade. BB and below, Ba and below, is high yield, through single B and CCC.",
            },
            {
              kind: "choice",
              id: "ficc-credit-1-7",
              prompt: "Which of these would you expect to widen corporate credit spreads?",
              options: [
                "Rising recession fears and falling market liquidity",
                "Falling default expectations",
                "Higher expected recovery rates",
                "A shorter maturity on the bond",
              ],
              answer: 0,
              explanation:
                "Spreads pay for expected loss plus risk and liquidity premia. More defaults expected, lower recovery, more risk aversion, less liquidity, longer maturity: all widen.",
            },
            {
              kind: "choice",
              id: "ficc-credit-1-8",
              prompt:
                "A new issue is marketed at T+50 for a single-B company while comparable bonds trade at T+400. What happens?",
              options: [
                "It attracts little demand because the spread does not pay for the risk",
                "It is oversubscribed because the yield is attractive",
                "It is automatically upgraded to investment grade",
                "The Treasury yield adjusts to compensate",
              ],
              answer: 0,
              explanation:
                "Investors compare the spread with the default risk and with similar bonds. 50 bps for a single-B credit leaves the buyer badly underpaid, so the book stays thin.",
            },
            {
              kind: "truefalse",
              id: "ficc-credit-1-9",
              prompt:
                "Historical one-year default rates rise steeply down the rating scale, but they are averages, not probabilities for any given year.",
              answer: true,
              explanation:
                "The ordering is robust: near zero for AAA, under 1% for BB, over 7% for single B. But in a given year defaults for a band can run far above or below the mean, so treat them as a guide, not a forecast.",
            },
            {
              kind: "numeric",
              id: "ficc-credit-1-10",
              prompt:
                "A bond quoted at T+350 trades against a Treasury yielding 4.2%. Spreads widen by 60 bps while Treasuries are unchanged. What is the bond's new yield, in %?",
              answer: 8.3,
              tolerance: 0.01,
              unit: "%",
              explanation:
                "New spread 350 + 60 = 410 bps = 4.1%. Yield = 4.2% + 4.1% = 8.3%. Wider spread, higher yield, lower price for the holder.",
            },
          ],
        },
        {
          id: "ficc-credit-2",
          title: "Default probability and loss",
          teach:
            "What should a spread be? The rule of thumb is spread is approximately probability of default times loss given default, spread = PD x LGD, where LGD = 1 - recovery rate. If a borrower has a 2% chance of defaulting each year and you expect to recover 40 cents on the dollar (LGD 60%), the fair spread is 0.02 x 0.60 = 1.2%, or 120 basis points. Run it backwards and a 200 bp spread with 40% recovery implies PD = 0.02 / 0.60 = 3.3%. Expected loss on an exposure is EAD x PD x LGD: on 1,000,000 of exposure with PD 2% and LGD 60%, 12,000. One caveat you should say out loud: real spreads also contain risk and liquidity premia, so spread-implied default probabilities are risk-neutral and overstate the historical default rate.",
          keyPoints: [
            "Spread is approximately PD x LGD, with LGD = 1 - recovery.",
            "PD is approximately spread / LGD. A spread alone does not give PD; you need recovery.",
            "Expected loss = EAD x PD x LGD. Spread-implied PDs overstate real default rates.",
          ],
          exercises: [
            {
              kind: "numeric",
              id: "ficc-credit-2-1",
              prompt:
                "The expected recovery rate on a bond is 40%. What is the loss given default, in %?",
              answer: 60,
              unit: "%",
              aside: "LGD = 1 - recovery",
              explanation:
                "If you get 40 cents back on the dollar, you lose the other 60: LGD = 100% - 40% = 60%.",
            },
            {
              kind: "numeric",
              id: "ficc-credit-2-2",
              prompt:
                "Annual default probability 2%, recovery 40%. What fair spread does PD x LGD imply, in basis points?",
              answer: 120,
              tolerance: 0.5,
              unit: "bps",
              aside: "Spread = PD x LGD",
              explanation:
                "LGD = 60%. Spread = 0.02 x 0.60 = 0.012 = 1.2% = 120 bps. Using recovery instead of LGD would give 80 bps, which is the slip to avoid.",
            },
            {
              kind: "choice",
              id: "ficc-credit-2-3",
              prompt:
                "A CDS spread of 100 bp means the market expects a 1% annual default probability. Is that right?",
              options: [
                "No: PD is spread / LGD, so you need the recovery rate first",
                "Yes: spread and default probability are the same thing",
                "No: the spread is the recovery rate, not the PD",
                "Yes, but only for investment grade names",
              ],
              answer: 0,
              explanation:
                "Spread = PD x LGD. With 40% recovery, 100 bp implies 0.01 / 0.6 = 1.67%, not 1%. The spread only equals the PD if LGD is 100%.",
            },
            {
              kind: "numeric",
              id: "ficc-credit-2-4",
              prompt:
                "A bond trades at a 200 bp spread and the expected recovery rate is 40%. What annual default probability does that imply, in %? One decimal.",
              answer: 3.3,
              tolerance: 0.1,
              unit: "%",
              aside: "PD = spread / LGD",
              explanation:
                "LGD = 0.60. PD = 0.02 / 0.60 = 0.033 = 3.3%. This is a risk-neutral figure and sits above the historical default rate because spreads also carry premia.",
            },
            {
              kind: "truefalse",
              id: "ficc-credit-2-5",
              prompt:
                "Default probabilities implied from spreads tend to overstate the historical default rate.",
              answer: true,
              explanation:
                "Spreads also pay for risk aversion and illiquidity. Divide the whole spread by LGD and you attribute those premia to default, so the implied PD is too high.",
            },
            {
              kind: "numeric",
              id: "ficc-credit-2-6",
              prompt: "Exposure at default 1,000,000, PD 2%, LGD 60%. What is the expected loss?",
              answer: 12000,
              tolerance: 1,
              aside: "EL = EAD x PD x LGD",
              explanation:
                "1,000,000 x 0.02 = 20,000 at risk of default, of which 60% is lost: 20,000 x 0.60 = 12,000.",
            },
            {
              kind: "classify",
              id: "ficc-credit-2-7",
              prompt: "Does each change widen or narrow the fair spread under spread = PD x LGD?",
              buckets: ["Widens", "Narrows"],
              items: [
                { text: "Default probability rises", bucket: 0 },
                { text: "Expected recovery rate rises", bucket: 1 },
                { text: "Loss given default rises", bucket: 0 },
                { text: "Borrower posts more collateral", bucket: 1 },
              ],
              explanation:
                "Higher PD or higher LGD means more expected loss and a wider spread. Better recovery, including from collateral, cuts LGD and narrows it.",
            },
            {
              kind: "numeric",
              id: "ficc-credit-2-8",
              prompt: "Spread 150 bp, recovery 50%. Implied annual default probability, in %?",
              answer: 3,
              tolerance: 0.05,
              unit: "%",
              aside: "PD = spread / LGD",
              explanation:
                "LGD = 50%. PD = 0.015 / 0.5 = 0.03 = 3%. Halving the loss doubles the implied probability for the same spread.",
            },
            {
              kind: "choice",
              id: "ficc-credit-2-9",
              prompt:
                "Two bonds have the same 2% default probability. Bond A is secured with 70% expected recovery; bond B is unsecured with 30%. Which has the wider fair spread?",
              options: [
                "Bond B, because its LGD is 70% against A's 30%",
                "Bond A, because secured bonds pay more",
                "Both the same, because PD is equal",
                "Bond A, because recovery adds to the spread",
              ],
              answer: 0,
              explanation:
                "Spread = PD x LGD: A gives 0.02 x 0.30 = 60 bp, B gives 0.02 x 0.70 = 140 bp. Same default risk, very different loss when it happens.",
            },
            {
              kind: "numeric",
              id: "ficc-credit-2-10",
              prompt: "PD 1%, recovery 50%. Fair spread in basis points?",
              answer: 50,
              tolerance: 0.5,
              unit: "bps",
              aside: "Spread = PD x (1 - recovery)",
              explanation:
                "LGD = 50%. 0.01 x 0.5 = 0.005 = 50 bps. Recovery halves the loss, so it halves the spread.",
            },
          ],
        },
        {
          id: "ficc-credit-3",
          title: "Credit default swaps",
          teach:
            "A credit default swap is insurance on a bond. The protection buyer pays a periodic premium, quoted as a spread in basis points on the notional, to the protection seller; if a credit event happens (failure to pay, restructuring, bankruptcy), the seller pays the buyer notional x (1 - recovery), by taking the bond and paying par, or in cash as par minus the post-default price. Protection costing 50 bp on 10,000,000 of notional is 50,000 a year, usually paid quarterly. Since the 2009 Big Bang protocol, contracts trade with standard fixed coupons, 100 bp for investment grade and 500 bp for high yield, and an upfront payment settles the gap between the market spread and the fixed coupon. The CDS spread is a market price for default risk, roughly PD x LGD.",
          keyPoints: [
            "Protection buyer pays the spread; protection seller pays on a credit event.",
            "Payout = notional x (1 - recovery rate).",
            "Standard coupons since 2009: 100 bp for IG, 500 bp for HY, with an upfront payment.",
          ],
          exercises: [
            {
              kind: "choice",
              id: "ficc-credit-3-1",
              prompt: "In a credit default swap, who pays the periodic spread?",
              options: [
                "The protection buyer",
                "The protection seller",
                "The bond issuer",
                "Both parties, netted against each other",
              ],
              answer: 0,
              explanation:
                "The buyer is insuring against default and pays the premium. The seller collects it and pays out only on a credit event. 'The seller pays the spread' is the trap.",
            },
            {
              kind: "numeric",
              id: "ficc-credit-3-2",
              prompt:
                "You buy protection on 10,000,000 notional at 50 bp a year. What is the annual premium?",
              answer: 50000,
              tolerance: 1,
              explanation:
                "50 bp = 0.5% = 0.005. 10,000,000 x 0.005 = 50,000 a year, usually paid as 12,500 each quarter.",
            },
            {
              kind: "numeric",
              id: "ficc-credit-3-3",
              prompt:
                "A credit event occurs on a CDS with 10,000,000 notional. The recovery rate is 40%. How much does the protection seller pay?",
              answer: 6000000,
              tolerance: 1,
              aside: "Payout = notional x (1 - recovery)",
              explanation:
                "Loss is 1 - 0.40 = 60% of notional: 10,000,000 x 0.60 = 6,000,000. In physical settlement the seller pays par and receives the bond, which nets to the same loss.",
            },
            {
              kind: "truefalse",
              id: "ficc-credit-3-4",
              prompt:
                "A CDS is settled only by the protection seller taking physical delivery of the defaulted bond.",
              answer: false,
              explanation:
                "Settlement can be physical (seller pays par, receives the bond) or cash (seller pays par minus the market price), with auctions setting the price in large events.",
            },
            {
              kind: "classify",
              id: "ficc-credit-3-5",
              prompt: "Sort each cash flow by which CDS party pays it.",
              buckets: ["Protection buyer", "Protection seller"],
              items: [
                { text: "Quarterly premium", bucket: 0 },
                { text: "Notional x (1 - recovery) on default", bucket: 1 },
                { text: "Par in exchange for the defaulted bond", bucket: 1 },
                { text: "Upfront payment when market spread exceeds the fixed coupon", bucket: 0 },
              ],
              explanation:
                "The buyer pays the running premium, and an upfront if protection is worth more than the standard coupon. The seller pays only when a credit event happens.",
            },
            {
              kind: "match",
              id: "ficc-credit-3-6",
              prompt: "Match each CDS term to its meaning.",
              pairs: [
                ["Credit event", "Failure to pay, restructuring or bankruptcy"],
                ["Standard IG coupon", "100 bp"],
                ["Standard HY coupon", "500 bp"],
                ["Upfront", "PV of the gap between market spread and fixed coupon"],
              ],
              explanation:
                "The Big Bang protocol standardised coupons so contracts are fungible; the upfront payment is what makes a 100 bp or 500 bp contract fair at today's spread.",
            },
            {
              kind: "fill",
              id: "ficc-credit-3-7",
              prompt:
                "The organisation that publishes the standard definitions and documentation for CDS contracts is ___.",
              options: ["ISDA", "the New York Fed", "S&P"],
              answer: 0,
              explanation:
                "ISDA's definitions set out credit events and settlement. The New York Fed publishes SOFR and S&P assigns ratings.",
            },
            {
              kind: "choice",
              id: "ficc-credit-3-8",
              prompt:
                "An investment grade name trades at a 150 bp CDS spread. Under the standard 100 bp coupon, who pays the upfront?",
              options: [
                "The protection buyer, because protection is worth more than 100 bp a year",
                "The protection seller, because the coupon exceeds the spread",
                "Nobody, because standard coupons remove upfront payments",
                "The issuer of the bond",
              ],
              answer: 0,
              explanation:
                "The running coupon is only 100 bp but fair protection costs 150 bp, so the buyer pays the present value of the 50 bp shortfall up front.",
            },
            {
              kind: "numeric",
              id: "ficc-credit-3-9",
              prompt:
                "A CDS spread is 180 bp and recovery is assumed at 40%. Roughly what annual default probability does it imply, in %?",
              answer: 3,
              tolerance: 0.05,
              unit: "%",
              aside: "PD = spread / (1 - recovery)",
              explanation:
                "0.018 / 0.60 = 0.03 = 3%. The credit triangle links CDS spread, hazard rate and recovery exactly the way the bond spread rule does.",
            },
            {
              kind: "choice",
              id: "ficc-credit-3-10",
              prompt:
                "A fund holds a company's bonds and worries about default but does not want to sell. What does it do?",
              options: [
                "Buy CDS protection on the name, paying the spread",
                "Sell CDS protection on the name, collecting the spread",
                "Buy more of the bonds to average down",
                "Enter a receiver swap",
              ],
              answer: 0,
              explanation:
                "Buying protection pays out notional x (1 - recovery) on a credit event, offsetting the bond's loss. Selling protection adds to the exposure.",
            },
          ],
        },
        {
          id: "ficc-credit-4",
          title: "Seniority, loans and bonds",
          teach:
            "When a company fails, claims are paid in order. Senior secured loans come first, then senior unsecured bonds, then subordinated bonds, then preferred equity, and common equity last. Pari passu means equal rank. Covenants are the promises in the loan: financial tests such as leverage or coverage ratios, and a breach lets the lender call the loan or raise the rate. Leveraged loans pay a floating coupon (SOFR plus a spread), are mostly first-lien senior secured with higher recoveries, and have very low duration and little call protection; high-yield bonds pay fixed coupons, are often unsecured and carry duration. Loans have tended to outperform in hiking cycles and bonds in cutting cycles. A CLO packages leveraged loans into tranches with decreasing priority: the senior tranche is typically AAA and the unrated equity tranche takes the first loss.",
          keyPoints: [
            "Priority: senior secured loans, senior unsecured, subordinated, preferred, common.",
            "Loans: floating, secured, low duration. HY bonds: fixed coupon, often unsecured, with duration.",
            "A CLO tranches loan cash flows; the equity tranche absorbs the first losses.",
          ],
          exercises: [
            {
              kind: "order",
              id: "ficc-credit-4-1",
              prompt: "Put these claims in the order they are paid in a bankruptcy, first to last.",
              steps: [
                "Senior secured loans",
                "Senior unsecured bonds",
                "Subordinated bonds",
                "Preferred equity",
                "Common equity",
              ],
              explanation:
                "Secured claims have collateral, then senior unsecured, then junior debt. Preferred ranks above common, and common equity is paid only if everyone else is whole.",
            },
            {
              kind: "fill",
              id: "ficc-credit-4-2",
              prompt:
                "Two claims that rank equally in a company's capital structure are said to rank ___.",
              options: ["pari passu", "subordinated", "first lien"],
              answer: 0,
              explanation:
                "Pari passu means equal footing. Subordinated means junior, and first lien means first claim on the collateral.",
            },
            {
              kind: "classify",
              id: "ficc-credit-4-3",
              prompt:
                "Sort each feature by whether it describes leveraged loans or high-yield bonds.",
              buckets: ["Leveraged loans", "High-yield bonds"],
              items: [
                { text: "Floating coupon of SOFR plus a spread", bucket: 0 },
                { text: "Fixed coupon", bucket: 1 },
                { text: "Mostly first-lien senior secured", bucket: 0 },
                { text: "Carries meaningful duration", bucket: 1 },
                { text: "Very low duration", bucket: 0 },
              ],
              explanation:
                "Loans float and are secured, so they have little rate risk and higher recoveries. Bonds pay fixed coupons, so they carry duration, and are more often unsecured.",
            },
            {
              kind: "truefalse",
              id: "ficc-credit-4-4",
              prompt: "High-yield bonds typically pay floating-rate coupons.",
              answer: false,
              explanation:
                "High-yield bonds pay fixed coupons; it is leveraged loans that float over SOFR. Mixing the two up is one of the standard traps.",
            },
            {
              kind: "choice",
              id: "ficc-credit-4-5",
              prompt:
                "The central bank starts a hiking cycle. Which asset has historically done better, and why?",
              options: [
                "Leveraged loans, because their coupons float up and they have little duration",
                "High-yield bonds, because fixed coupons are worth more when rates rise",
                "Both equally, because credit risk is the same",
                "High-yield bonds, because they are senior to loans",
              ],
              answer: 0,
              explanation:
                "Floating coupons reset higher and low duration means little price damage. Fixed-coupon bonds lose on duration; they have tended to win in cutting cycles instead.",
            },
            {
              kind: "choice",
              id: "ficc-credit-4-6",
              prompt: "A borrower breaches a leverage covenant. What can the lender typically do?",
              options: [
                "Call the loan or raise the rate",
                "Nothing until the loan matures",
                "Convert the loan into equity automatically",
                "Downgrade the borrower's credit rating",
              ],
              answer: 0,
              explanation:
                "Covenants are promises in the loan agreement. A breach gives the lender rights, typically to demand repayment or reprice. Ratings are set by agencies, not lenders.",
            },
            {
              kind: "match",
              id: "ficc-credit-4-7",
              prompt: "Match each CLO tranche feature to the right tranche.",
              pairs: [
                ["Senior tranche", "Most of the issuance, typically rated AAA"],
                ["Equity tranche", "Unrated, absorbs the first losses"],
                ["All tranches", "Paid from the cash flows of leveraged loans"],
              ],
              explanation:
                "A CLO is a waterfall: loan cash flows pay the senior tranche first and the equity tranche last. The equity's first-loss position is why it is unrated and can earn the most.",
            },
            {
              kind: "choice",
              id: "ficc-credit-4-8",
              prompt:
                "Why do senior secured loans usually recover more than unsecured bonds in a default?",
              options: [
                "They have a first claim on specific collateral and rank ahead of unsecured debt",
                "They pay fixed coupons",
                "They are rated investment grade",
                "They have longer maturities",
              ],
              answer: 0,
              explanation:
                "Secured lenders are paid from the collateral before unsecured creditors see anything. Higher recovery means lower LGD and so a narrower fair spread for the same PD.",
            },
            {
              kind: "numeric",
              id: "ficc-credit-4-9",
              prompt:
                "A senior secured loan has PD 3% and recovery 70%. An unsecured bond of the same issuer has PD 3% and recovery 30%. How many bps wider is the bond's fair spread?",
              answer: 120,
              tolerance: 1,
              unit: "bps",
              aside: "Spread = PD x (1 - recovery)",
              explanation:
                "Loan: 0.03 x 0.30 = 90 bps. Bond: 0.03 x 0.70 = 210 bps. Difference 120 bps. Same issuer, same PD; seniority changes the loss, not the probability.",
            },
            {
              kind: "truefalse",
              id: "ficc-credit-4-10",
              prompt:
                "In a bankruptcy, preferred stockholders are paid before common equity holders.",
              answer: true,
              explanation:
                "Preferred stock ranks above common. Common equity is the residual claim and comes last of all, which is why it is wiped out first. Saying equity comes before preferred is the trap.",
            },
          ],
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
          teach:
            "A currency pair is written base/quote and the number is how much quote currency one unit of base buys. EUR/USD 1.2500 means one euro buys 1.25 dollars: the euro is the base, the dollar the quote. Majors are ordered by convention, EUR first, then GBP, AUD, USD, CAD, CHF, JPY, so you see EUR/USD and USD/JPY, never USD/EUR. A pip is the smallest conventional move: the fourth decimal place, 0.0001, for most pairs, and the second decimal, 0.01, for yen pairs. A move from 1.2500 to 1.2510 is 10 pips. Dealers quote two prices: the bid, where they buy the base, and the ask (offer), where they sell it. The bid is always below the ask, and the gap is the spread: 1.3607 / 1.3609 is a 2-pip spread. If EUR/USD rises, the euro has strengthened against the dollar.",
          keyPoints: [
            "Base/quote: EUR/USD 1.25 means 1 euro = 1.25 dollars.",
            "A pip is 0.0001 for most pairs and 0.01 for yen pairs.",
            "Bid below ask; the dealer buys the base at the bid and sells it at the ask.",
          ],
          exercises: [
            {
              kind: "choice",
              id: "ficc-fx-commodities-1-1",
              prompt: "EUR/USD is quoted at 1.10. What does that mean?",
              options: [
                "One euro buys 1.10 dollars",
                "One dollar buys 1.10 euros",
                "The euro has risen 10% against the dollar",
                "The spread is 10 pips",
              ],
              answer: 0,
              explanation:
                "The first currency is the base, the second the quote: the number is quote per one unit of base. Reading it as dollars per euro the other way round is the classic trap.",
            },
            {
              kind: "numeric",
              id: "ficc-fx-commodities-1-2",
              prompt: "EUR/USD moves from 1.2500 to 1.2510. How many pips is that?",
              answer: 10,
              unit: "pips",
              explanation: "A pip on EUR/USD is 0.0001. The move is 0.0010, which is 10 pips.",
            },
            {
              kind: "fill",
              id: "ficc-fx-commodities-1-3",
              prompt: "In the pair USD/JPY, the US dollar is the ___ currency.",
              options: ["base", "quote", "funding"],
              answer: 0,
              explanation:
                "The first currency named is always the base, so USD/JPY tells you how many yen one dollar buys. The yen is the quote.",
            },
            {
              kind: "numeric",
              id: "ficc-fx-commodities-1-4",
              prompt: "A dealer quotes GBP/USD at 1.3607 / 1.3609. What is the spread in pips?",
              answer: 2,
              unit: "pips",
              explanation:
                "1.3609 - 1.3607 = 0.0002 = 2 pips. The dealer buys pounds at 1.3607 and sells them at 1.3609, earning the spread on a round trip.",
            },
            {
              kind: "truefalse",
              id: "ficc-fx-commodities-1-5",
              prompt: "A pip on USD/JPY is 0.0001.",
              answer: false,
              explanation:
                "Yen pairs are quoted to two decimals, so a pip is 0.01. A move from 150.00 to 150.25 is 25 pips, not 2,500.",
            },
            {
              kind: "numeric",
              id: "ficc-fx-commodities-1-6",
              prompt: "USD/JPY moves from 150.00 to 150.25. How many pips is that?",
              answer: 25,
              unit: "pips",
              explanation:
                "On yen pairs a pip is 0.01, so 0.25 is 25 pips. Using 0.0001 would give 2,500, which is the unit error to avoid.",
            },
            {
              kind: "classify",
              id: "ficc-fx-commodities-1-7",
              prompt:
                "EUR/USD is quoted 1.1000 / 1.1002. At which price does each trade happen for the client?",
              buckets: ["At the bid 1.1000", "At the ask 1.1002"],
              items: [
                { text: "Client sells euros to the dealer", bucket: 0 },
                { text: "Client buys euros from the dealer", bucket: 1 },
                { text: "Dealer buys the base currency", bucket: 0 },
                { text: "Dealer sells the base currency", bucket: 1 },
              ],
              explanation:
                "The dealer buys the base at the bid and sells it at the ask. The client therefore sells low and buys high, and the 2-pip gap is the dealer's spread.",
            },
            {
              kind: "choice",
              id: "ficc-fx-commodities-1-8",
              prompt: "EUR/USD falls from 1.1000 to 1.0950. Which statement is right?",
              options: [
                "The euro weakened against the dollar by 50 pips",
                "The dollar weakened against the euro by 50 pips",
                "The euro strengthened by 5 pips",
                "The dollar weakened by 500 pips",
              ],
              answer: 0,
              explanation:
                "A lower number means one euro buys fewer dollars, so the euro weakened. The move is 0.0050 = 50 pips.",
            },
            {
              kind: "numeric",
              id: "ficc-fx-commodities-1-9",
              prompt:
                "A client converts 1,000 euros into dollars at EUR/USD 1.10. How many dollars do they receive? Ignore the spread.",
              answer: 1100,
              tolerance: 0.01,
              explanation:
                "Each euro buys 1.10 dollars, so 1,000 x 1.10 = 1,100 dollars. Going from base to quote, multiply; from quote to base, divide.",
            },
            {
              kind: "match",
              id: "ficc-fx-commodities-1-10",
              prompt: "Match each term to its meaning.",
              pairs: [
                ["Base currency", "The first currency in the pair, one unit of it"],
                ["Quote currency", "What one unit of base is worth, the number shown"],
                ["Bid", "Price at which the dealer buys the base"],
                ["Ask", "Price at which the dealer sells the base"],
              ],
              explanation:
                "Base first, quote second, and the dealer's bid is always below its ask. Say which currency you are buying before you say the price.",
            },
          ],
        },
        {
          id: "ficc-fx-commodities-2",
          title: "Forwards and covered interest parity",
          teach:
            "An FX forward fixes today the rate at which you will exchange currencies on a future date. Its price is set by no-arbitrage, not by a forecast. Covered interest parity says that investing in either currency, with the exchange rate locked by the forward, must earn the same. Quoting quote currency per unit of base, F = S x (1 + r_quote) / (1 + r_base) for one year. Spot EUR/USD 1.10, dollar rate 5%, euro rate 3%: F = 1.10 x 1.05 / 1.03 = 1.1214. The higher-rate currency trades at a forward discount: the dollar's extra interest is given back through the exchange rate. The approximation F / S - 1 = r_quote - r_base gives about 2% here against the exact 1.94%. Say the convention out loud before you plug in numbers.",
          keyPoints: [
            "F = S x (1 + r_quote) / (1 + r_base), with S quoted as quote per base.",
            "The higher-rate currency is at a forward discount, the lower-rate one at a premium.",
            "A forward is a no-arbitrage price, not a forecast of the future spot.",
          ],
          exercises: [
            {
              kind: "choice",
              id: "ficc-fx-commodities-2-1",
              prompt:
                "In EUR/USD, which interest rate goes in the numerator of the covered interest parity forward formula?",
              options: [
                "The dollar rate, because the dollar is the quote currency",
                "The euro rate, because the euro is the base currency",
                "The higher of the two rates",
                "The average of the two rates",
              ],
              answer: 0,
              explanation:
                "With S in dollars per euro, F = S x (1 + r_USD) / (1 + r_EUR). Putting the base rate on top is the named error; it flips the discount into a premium.",
            },
            {
              kind: "numeric",
              id: "ficc-fx-commodities-2-2",
              prompt:
                "Spot EUR/USD 1.10, one-year dollar rate 5%, one-year euro rate 3%. What is the one-year forward? Four decimals.",
              answer: 1.1214,
              tolerance: 0.0005,
              aside: "F = S x (1 + r_quote) / (1 + r_base)",
              explanation:
                "1.10 x 1.05 = 1.155. Divide by 1.03: 1.1214. The forward is above spot, so the euro (the low-rate currency) is at a forward premium and the dollar at a discount.",
            },
            {
              kind: "truefalse",
              id: "ficc-fx-commodities-2-3",
              prompt:
                "Under covered interest parity, the currency with the higher interest rate trades at a forward premium.",
              answer: false,
              explanation:
                "It trades at a forward discount. The interest advantage is exactly offset by a worse forward rate; otherwise you could borrow the low-rate currency and lock in a free profit.",
            },
            {
              kind: "numeric",
              id: "ficc-fx-commodities-2-4",
              prompt:
                "Spot 1.13 dollars per euro, dollar rate 2%, euro rate 3%, one year. What is the forward? Four decimals.",
              answer: 1.119,
              tolerance: 0.0005,
              aside: "F = S x (1 + r_USD) / (1 + r_EUR)",
              explanation:
                "1.13 x 1.02 = 1.1526. Divide by 1.03: 1.1190. Now the euro has the higher rate, so the euro is at a forward discount: fewer dollars per euro forward than spot.",
            },
            {
              kind: "fill",
              id: "ficc-fx-commodities-2-5",
              prompt:
                "Covered interest parity holds because any gap could be exploited by ___, borrowing in one currency and lending in the other with the forward locked.",
              options: ["arbitrage", "speculation", "intervention"],
              answer: 0,
              explanation:
                "The forward is pinned by riskless arbitrage, which is why it is not a forecast. Uncovered parity, which drops the forward, is a prediction and routinely fails.",
            },
            {
              kind: "numeric",
              id: "ficc-fx-commodities-2-6",
              prompt:
                "Using the approximation, what forward premium on the euro does a 5% dollar rate and a 3% euro rate imply, in %?",
              answer: 2,
              tolerance: 0.01,
              unit: "%",
              aside: "F / S - 1 is approximately r_quote - r_base",
              explanation:
                "5% - 3% = 2%. The exact figure is 1.05 / 1.03 - 1 = 1.94%; the approximation drops the small cross term, like the Fisher shortcut.",
            },
            {
              kind: "order",
              id: "ficc-fx-commodities-2-7",
              prompt:
                "The market forward is above the CIP forward for EUR/USD. Put the arbitrage steps in order.",
              steps: [
                "Borrow dollars at the dollar rate",
                "Convert the dollars to euros at spot",
                "Invest the euros at the euro rate",
                "Sell the euro proceeds forward at the rich forward rate",
                "Repay the dollar loan and keep the difference",
              ],
              explanation:
                "If the forward pays too many dollars per euro, you want to end up selling euros forward. Borrow the quote, buy the base at spot, invest, sell forward, repay. The trade itself pushes the forward back to parity.",
            },
            {
              kind: "numeric",
              id: "ficc-fx-commodities-2-8",
              prompt:
                "Spot GBP/USD 1.25, one-year dollar rate 4%, one-year sterling rate 5%. What is the one-year forward? Four decimals.",
              answer: 1.2381,
              tolerance: 0.0005,
              aside: "F = S x (1 + r_quote) / (1 + r_base)",
              explanation:
                "Dollars per pound, so the dollar rate is on top: 1.25 x 1.04 / 1.05 = 1.30 / 1.05 = 1.2381. Sterling has the higher rate, so it is at a forward discount.",
            },
            {
              kind: "classify",
              id: "ficc-fx-commodities-2-9",
              prompt: "Is each currency at a forward premium or discount under CIP?",
              buckets: ["Forward premium", "Forward discount"],
              items: [
                { text: "Euro when EUR rate 3%, USD rate 5%", bucket: 0 },
                { text: "Dollar when USD rate 5%, EUR rate 3%", bucket: 1 },
                { text: "Sterling when GBP rate 5%, USD rate 4%", bucket: 1 },
                { text: "Yen when JPY rate 0.5%, USD rate 4%", bucket: 0 },
              ],
              explanation:
                "Lower rate, forward premium; higher rate, forward discount. The forward gives back the interest advantage, whichever side of the pair the currency sits on.",
            },
            {
              kind: "choice",
              id: "ficc-fx-commodities-2-10",
              prompt:
                "A UK exporter will receive dollars in six months and wants certainty. Which corporate FX use is this?",
              options: [
                "Locking in a forward rate for a receivable",
                "Swapping cheap debt into another currency",
                "Running a carry trade",
                "Sterilised intervention",
              ],
              answer: 0,
              explanation:
                "Selling the dollars forward fixes the sterling value of the receivable today. Hedging receivables and payables is the bread and butter of corporate FX flow.",
            },
          ],
        },
        {
          id: "ficc-fx-commodities-3",
          title: "Carry, PPP and intervention",
          teach:
            "A carry trade borrows a low-yielding currency and invests in a high-yielding one to earn the rate gap. It is not arbitrage: the exchange rate can move against you. Uncovered interest parity says the high-yield currency should be expected to fall by the gap, wiping out the carry; persistent carry profits are an anomaly, and unwinds are violent when everyone buys back the funding currency at once. Purchasing power parity is the exchange rate that equalises a basket of goods across countries: a basket at 6,000 HKD and 1,000 USD gives 6 HKD per USD, and market rates drift toward it over years, not months. Intervention is a central bank buying or selling foreign currency: buying weakens its own currency, selling reserves strengthens it. Non-sterilised intervention changes the money supply and broadly works; sterilised offsets that and is contested.",
          keyPoints: [
            "Carry trade: borrow low-rate currency, invest in high-rate currency. Not risk-free.",
            "PPP rate = domestic basket price / foreign basket price. A long-run anchor only.",
            "Buying foreign currency weakens your own; selling reserves strengthens it.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "ficc-fx-commodities-3-1",
              prompt:
                "Borrowing a low-interest currency to invest in a high-interest one is called the ___ trade.",
              options: ["carry", "basis", "momentum"],
              answer: 0,
              explanation:
                "The carry is the interest differential you earn if the exchange rate stays put. The risk is that it does not.",
            },
            {
              kind: "truefalse",
              id: "ficc-fx-commodities-3-2",
              prompt:
                "The carry trade is risk-free because the interest differential is known in advance.",
              answer: false,
              explanation:
                "The differential is known; the exchange rate is not. If the high-yield currency falls by more than the rate gap, the trade loses. Only a forward-covered position is risk-free, and that earns no carry.",
            },
            {
              kind: "numeric",
              id: "ficc-fx-commodities-3-3",
              prompt:
                "A basket of goods costs 6,000 HKD in Hong Kong and 1,000 USD in New York. What is the PPP exchange rate in HKD per USD?",
              answer: 6,
              tolerance: 0.01,
              aside: "PPP = domestic basket price / foreign basket price",
              explanation:
                "6,000 / 1,000 = 6 HKD per USD. If the market rate is above that, the Hong Kong dollar is cheap on a PPP basis; the Big Mac index is the one-good version.",
            },
            {
              kind: "choice",
              id: "ficc-fx-commodities-3-4",
              prompt:
                "The Bank of Japan sells dollars from its reserves and buys yen. What is the intended effect?",
              options: [
                "To strengthen the yen",
                "To weaken the yen",
                "To raise US interest rates",
                "To lower Japanese inflation expectations",
              ],
              answer: 0,
              explanation:
                "Selling foreign reserves and buying your own currency adds demand for it, pushing it up. Buying foreign currency does the opposite, flooding the market with your own.",
            },
            {
              kind: "numeric",
              id: "ficc-fx-commodities-3-5",
              prompt:
                "You borrow at 1% in one currency and invest at 5% in another. If the exchange rate is unchanged after a year, what is the carry earned, in %?",
              answer: 4,
              tolerance: 0.01,
              unit: "%",
              explanation:
                "5% - 1% = 4% if spot does not move. Uncovered interest parity says the high-rate currency should on average fall by about 4% and cancel it; persistently it has not, which is the anomaly.",
            },
            {
              kind: "classify",
              id: "ficc-fx-commodities-3-6",
              prompt: "Does each central bank action strengthen or weaken its own currency?",
              buckets: ["Strengthens currency", "Weakens currency"],
              items: [
                { text: "Sells foreign reserves for domestic currency", bucket: 0 },
                { text: "Buys foreign currency with new domestic money", bucket: 1 },
                { text: "Raises its policy rate", bucket: 0 },
                { text: "Launches a large QE programme", bucket: 1 },
              ],
              explanation:
                "Selling reserves or raising rates adds demand for the home currency. Buying foreign currency or expanding the money supply adds supply of it, so it weakens.",
            },
            {
              kind: "choice",
              id: "ficc-fx-commodities-3-7",
              prompt: "What is a carry reversal?",
              options: [
                "Investors unwind carry trades and buy back the funding currency, driving it sharply higher",
                "The high-yield currency's rate falls below the funding currency's",
                "A central bank replaces its policy rate with a new benchmark",
                "The forward moves from a discount to a premium",
              ],
              answer: 0,
              explanation:
                "In a liquidity squeeze everyone closes at once; forced repurchases of the funding currency accelerate its rise, which is what hit yen-funded trades in 2008.",
            },
            {
              kind: "choice",
              id: "ficc-fx-commodities-3-8",
              prompt: "What is the difference between sterilised and non-sterilised intervention?",
              options: [
                "Sterilised offsets the money-supply effect with bond trades; non-sterilised does not",
                "Sterilised intervention uses reserves; non-sterilised uses rate changes",
                "Sterilised intervention is secret; non-sterilised is announced",
                "There is no difference; both change the money supply",
              ],
              answer: 0,
              explanation:
                "Non-sterilised intervention changes the money supply and is broadly agreed to work. Sterilised intervention neutralises that and works, if at all, only through portfolio balance or signalling.",
            },
            {
              kind: "match",
              id: "ficc-fx-commodities-3-9",
              prompt: "Match each currency driver to its usual effect on the currency.",
              pairs: [
                ["Higher interest rates", "Tends to strengthen it"],
                ["Faster money supply growth", "Tends to weaken it"],
                ["Currency far above its PPP value", "Pressure to fall over years"],
              ],
              explanation:
                "Rates attract capital, money printing dilutes, and PPP is a slow anchor. Fiscal policy, trade balances, inflation and growth are the other named drivers.",
            },
            {
              kind: "truefalse",
              id: "ficc-fx-commodities-3-10",
              prompt:
                "Market exchange rates tend toward purchasing power parity over years rather than months.",
              answer: true,
              explanation:
                "PPP works over years, not months. Deviations can persist for a long time, which is why it is a valuation anchor rather than a trading signal.",
            },
          ],
        },
        {
          id: "ficc-fx-commodities-4",
          title: "Contango, backwardation and roll yield",
          teach:
            "A commodity trades at a spot price for delivery now and at futures prices for delivery later. Futures above spot is contango; futures below spot is backwardation. Cost of carry explains the gap: futures minus spot equals financing plus storage minus convenience yield, so contango is normal for storable goods that cost money to hold, and backwardation appears when the convenience of holding the physical is high, as in a shortage. The slope is not a forecast of spot. Rolling matters for anyone holding futures: roll yield is (further contract - near contract) / near contract. In contango a long roller sells the near at 70 and buys the next at 72, a 2.86% drag; in backwardation, selling at 70 and buying at 68 adds 2.86%. Commodity ETFs that hold futures suffer the contango drag.",
          keyPoints: [
            "Contango: futures above spot. Backwardation: futures below spot.",
            "F - S = financing + storage - convenience yield.",
            "A long roller loses in contango and gains in backwardation.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "ficc-fx-commodities-4-1",
              prompt: "When futures prices sit above the spot price, the curve is in ___.",
              options: ["contango", "backwardation", "inversion"],
              answer: 0,
              explanation:
                "Contango is futures above spot, the carrying-cost market. Backwardation is the reverse; inversion is a yield curve term.",
            },
            {
              kind: "numeric",
              id: "ficc-fx-commodities-4-2",
              prompt:
                "The near oil contract is 70 and the next contract is 72. What is the roll yield for a long holder, in %? Negative for a loss; two decimals.",
              answer: -2.86,
              tolerance: 0.02,
              unit: "%",
              aside: "Roll yield = (far - near) / near, sign flipped for the long roller",
              explanation:
                "The long sells at 70 and buys at 72, paying 2 more on 70: -2 / 70 = -2.86%. That drag is what contango costs a fund that rolls every month.",
            },
            {
              kind: "truefalse",
              id: "ficc-fx-commodities-4-3",
              prompt: "A backwardated curve means the market expects the spot price to fall.",
              answer: false,
              explanation:
                "The slope reflects carry and convenience yield, not a forecast. A backwardated curve is often a sign of tight current supply, and spot may go anywhere from there.",
            },
            {
              kind: "classify",
              id: "ficc-fx-commodities-4-4",
              prompt: "Sort each description by the curve shape it belongs to.",
              buckets: ["Contango", "Backwardation"],
              items: [
                { text: "Futures above spot", bucket: 0 },
                { text: "Positive roll yield for a long", bucket: 1 },
                { text: "Storage and financing exceed convenience yield", bucket: 0 },
                { text: "Physical shortage, high convenience yield", bucket: 1 },
                { text: "Usual state for gold", bucket: 0 },
              ],
              explanation:
                "Costly-to-store goods with no immediate scarcity sit in contango, and the long roller pays for it. Scarcity raises convenience yield, flips the curve and pays the roller.",
            },
            {
              kind: "numeric",
              id: "ficc-fx-commodities-4-5",
              prompt:
                "Spot is 100. Financing costs 3, storage costs 2 and the convenience yield is 1 over the period. What does cost of carry say the futures price is?",
              answer: 104,
              tolerance: 0.01,
              aside: "F = S + financing + storage - convenience yield",
              explanation:
                "100 + 3 + 2 - 1 = 104. Holding the physical costs 5 but gives 1 of convenience, so the future must sit 4 above spot or someone could arbitrage.",
            },
            {
              kind: "numeric",
              id: "ficc-fx-commodities-4-6",
              prompt:
                "The near contract is 70 and the next is 68. What is the roll yield for a long holder, in %? Two decimals.",
              answer: 2.86,
              tolerance: 0.02,
              unit: "%",
              aside: "Roll yield = (near - far) / near for the long roller",
              explanation:
                "Sell at 70, buy at 68: a gain of 2 on 70 = +2.86%. Backwardation pays the long roller, which is why commodity index returns depend on the curve's shape.",
            },
            {
              kind: "choice",
              id: "ficc-fx-commodities-4-7",
              prompt:
                "An ETF holds front-month oil futures and rolls monthly. Oil spot is flat all year but the curve is in contango. What happens to the ETF?",
              options: [
                "It loses money from negative roll yield",
                "It tracks spot exactly",
                "It gains from positive roll yield",
                "It cannot be affected because it never takes delivery",
              ],
              answer: 0,
              explanation:
                "Each month it sells the cheaper near contract and buys the dearer next one. With spot flat, the roll cost is the whole return, and it is negative.",
            },
            {
              kind: "match",
              id: "ficc-fx-commodities-4-8",
              prompt: "Match each commodity to a driver interviewers expect you to name.",
              pairs: [
                ["Crude oil", "OPEC supply and inventories"],
                ["Natural gas", "Winter and summer weather"],
                ["Gold", "Real yields and the dollar"],
              ],
              explanation:
                "The EIA's oil factors include OPEC and non-OPEC supply, inventories and demand; gas swings on weather and storage; gold trades on real yields, the dollar and central bank buying.",
            },
            {
              kind: "classify",
              id: "ficc-fx-commodities-4-9",
              prompt:
                "Is each participant a natural hedger who sells futures or one who buys them?",
              buckets: ["Sells futures", "Buys futures"],
              items: [
                { text: "Oil producer", bucket: 0 },
                { text: "Airline buying jet fuel", bucket: 1 },
                { text: "Wheat farmer", bucket: 0 },
                { text: "Food company buying grain", bucket: 1 },
              ],
              explanation:
                "Producers are long the physical and sell futures to lock in a price. Consumers are short the physical and buy futures. Speculators take the other side for a risk premium.",
            },
            {
              kind: "choice",
              id: "ficc-fx-commodities-4-10",
              prompt: "Why is gold usually in contango while oil can swing into backwardation?",
              options: [
                "Gold's carry dominates; oil's convenience yield spikes when supply is tight",
                "Gold has no futures market",
                "Oil cannot be stored at all",
                "Gold is always expected to rise in price",
              ],
              answer: 0,
              explanation:
                "F - S = financing + storage - convenience yield. Gold's convenience yield is low and steady, so carry dominates. Oil's convenience yield jumps in a squeeze and flips the curve.",
            },
          ],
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
          teach:
            "A call gives the right to buy at the strike K; a put, the right to sell. At expiry a call pays max(S - K, 0) and a put pays max(K - S, 0). Before expiry the price is intrinsic value, what exercise would pay now, plus time value, which is largest at the money, where the outcome is most uncertain. Put-call parity ties a European call and put with the same strike and expiry: C - P = S - K x e^(-rT), equivalently C + PV(K) = P + S. With S = 100, K = 100, r = 5%, T = 1 and a call at 10: P = 10 - 100 + 100 x 0.9512 = 5.12. It holds for European options only, with the PV of dividends subtracted from S.",
          keyPoints: [
            "Call payoff max(S - K, 0); put payoff max(K - S, 0).",
            "Price = intrinsic value + time value. Time value peaks at the money.",
            "C - P = S - K x e^(-rT) for European options with the same strike and expiry.",
          ],
          exercises: [
            {
              kind: "numeric",
              id: "ficc-options-floor-1-1",
              prompt:
                "A call has strike 50. At expiry the stock is at 65. What is the call's payoff?",
              answer: 15,
              aside: "Call payoff = max(S - K, 0)",
              explanation:
                "65 - 50 = 15. The right to buy at 50 something worth 65 is worth 15. Below 50 the call would expire worthless.",
            },
            {
              kind: "numeric",
              id: "ficc-options-floor-1-2",
              prompt:
                "A put has strike 100 and the stock is at 95. What is the put's intrinsic value?",
              answer: 5,
              aside: "Put intrinsic = max(K - S, 0)",
              explanation:
                "100 - 95 = 5. You could buy at 95 and sell at 100 by exercising. If the stock were above 100 the intrinsic value would be zero, not negative.",
            },
            {
              kind: "fill",
              id: "ficc-options-floor-1-3",
              prompt: "An option's price minus its intrinsic value is its ___ value.",
              options: ["time", "strike", "par"],
              answer: 0,
              explanation:
                "Time value is what the market pays for the chance the option finishes further in the money. It is highest at the strike and shrinks to zero at expiry.",
            },
            {
              kind: "numeric",
              id: "ficc-options-floor-1-4",
              prompt:
                "A call with strike 100 trades at 8 while the stock is at 105. What is the call's time value?",
              answer: 3,
              aside: "Time value = price - intrinsic",
              explanation:
                "Intrinsic = 105 - 100 = 5. Time value = 8 - 5 = 3. The buyer pays 3 above what exercise would give today for the remaining optionality.",
            },
            {
              kind: "truefalse",
              id: "ficc-options-floor-1-5",
              prompt:
                "Put-call parity holds exactly for American options as well as European ones.",
              answer: false,
              explanation:
                "Early exercise breaks the replication argument. Parity requires European options on the same underlying with the same strike and expiry, and no frictions.",
            },
            {
              kind: "numeric",
              id: "ficc-options-floor-1-6",
              prompt:
                "S = 100, K = 100, r = 5%, T = 1 year, e^(-0.05) = 0.9512. The call is worth 10. What is the put worth? Two decimals.",
              answer: 5.12,
              tolerance: 0.02,
              aside: "P = C - S + K x e^(-rT)",
              explanation:
                "P = 10 - 100 + 100 x 0.9512 = 10 - 100 + 95.12 = 5.12. The call is worth more than the put because the strike is discounted while the stock is not.",
            },
            {
              kind: "classify",
              id: "ficc-options-floor-1-7",
              prompt: "At expiry, is each option in the money or out of the money?",
              buckets: ["In the money", "Out of the money"],
              items: [
                { text: "Call, strike 50, stock 60", bucket: 0 },
                { text: "Put, strike 50, stock 60", bucket: 1 },
                { text: "Put, strike 80, stock 70", bucket: 0 },
                { text: "Call, strike 80, stock 70", bucket: 1 },
              ],
              explanation:
                "A call is in the money when the stock is above the strike; a put when it is below. For the same strike and stock, exactly one of the pair has intrinsic value.",
            },
            {
              kind: "numeric",
              id: "ficc-options-floor-1-8",
              prompt:
                "A put with strike 50 costs 4, the stock is 50 and the PV of the strike is 49. Using parity, what is the matching European call worth?",
              answer: 5,
              tolerance: 0.01,
              aside: "C = P + S - PV(K)",
              explanation:
                "C = 4 + 50 - 49 = 5. The call exceeds the put by S - PV(K) = 1, the interest saved by paying the strike later.",
            },
            {
              kind: "choice",
              id: "ficc-options-floor-1-9",
              prompt: "Where is an option's time value greatest, other things equal?",
              options: [
                "At the money, where the outcome is most uncertain",
                "Deep in the money, where the payoff is largest",
                "Deep out of the money, where there is most to gain",
                "It is the same at every strike",
              ],
              answer: 0,
              explanation:
                "Far in or out of the money the result is nearly settled, so the market pays little above intrinsic. At the strike a small move decides everything, so optionality is worth most.",
            },
            {
              kind: "numeric",
              id: "ficc-options-floor-1-10",
              prompt:
                "You paid 3 for a call with strike 50. At expiry the stock is 65. What is your profit net of the premium?",
              answer: 12,
              explanation:
                "Payoff is 65 - 50 = 15; subtract the 3 premium for a net 12. Had the stock finished below 50 the loss would be capped at the 3 paid: limited downside, open upside.",
            },
          ],
        },
        {
          id: "ficc-options-floor-2",
          title: "The Greeks and delta hedging",
          teach:
            "The Greeks are an option's sensitivities. Delta is the change per unit move in the underlying: 0 to 1 for a call, -1 to 0 for a put, about 0.5 at the money. Gamma is how fast delta changes, positive for any long option and largest at the money and near expiry. Vega is the change per point of implied volatility, positive for calls and puts. Theta is time decay, usually negative for a long option. Rho is the rate sensitivity, positive for calls and negative for puts. Interview line: long put has delta negative, gamma positive, theta negative, vega positive, rho negative. Delta hedging neutralises first-order risk: the underlying has delta 1, so a book with delta +2.75 is hedged by shorting 2.75 shares. The hedge holds only for small moves over short periods; gamma and vega remain.",
          keyPoints: [
            "Delta: calls 0 to 1, puts -1 to 0, about 0.5 at the money.",
            "Long options have positive gamma and vega, and usually negative theta.",
            "Hedge delta with the underlying; gamma and vega risk remain.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "ficc-options-floor-2-1",
              prompt:
                "___ measures how much an option's price changes for a one-unit move in the underlying.",
              options: ["Delta", "Gamma", "Vega"],
              answer: 0,
              explanation:
                "Delta is the first derivative with respect to the underlying. Gamma is the rate of change of delta, and vega is the sensitivity to implied volatility.",
            },
            {
              kind: "match",
              id: "ficc-options-floor-2-2",
              prompt: "Match each Greek to what it measures.",
              pairs: [
                ["Delta", "Sensitivity to the underlying price"],
                ["Gamma", "Rate of change of delta"],
                ["Vega", "Sensitivity to implied volatility"],
                ["Theta", "Change in value as time passes"],
                ["Rho", "Sensitivity to the risk-free rate"],
              ],
              explanation:
                "Delta and gamma are first and second order in the underlying; vega, theta and rho are first order in volatility, time and rates.",
            },
            {
              kind: "classify",
              id: "ficc-options-floor-2-3",
              prompt: "For a long put, is each Greek positive or negative?",
              buckets: ["Positive", "Negative"],
              items: [
                { text: "Delta", bucket: 1 },
                { text: "Gamma", bucket: 0 },
                { text: "Vega", bucket: 0 },
                { text: "Theta", bucket: 1 },
                { text: "Rho", bucket: 1 },
              ],
              explanation:
                "A put gains when the stock falls (delta negative), loses as time passes (theta negative) and loses when rates rise (rho negative). Gamma and vega are positive for any long option.",
            },
            {
              kind: "truefalse",
              id: "ficc-options-floor-2-4",
              prompt:
                "Vega is negative for a long put because puts lose value when markets become more volatile.",
              answer: false,
              explanation:
                "More volatility raises the chance of a big move in either direction, which helps both calls and puts. Vega is positive for any long option.",
            },
            {
              kind: "numeric",
              id: "ficc-options-floor-2-5",
              prompt:
                "An options book has a total delta of +2.75 (in shares). How many shares do you sell to make it delta neutral?",
              answer: 2.75,
              tolerance: 0.01,
              explanation:
                "The underlying has a delta of 1 per share, so shorting 2.75 shares brings the total to zero. Portfolio delta is just the sum of the position deltas.",
            },
            {
              kind: "numeric",
              id: "ficc-options-floor-2-6",
              prompt:
                "You sell calls on 1,000 shares with delta 0.5. How many shares do you buy to delta hedge?",
              answer: 500,
              tolerance: 1,
              explanation:
                "Short calls give a delta of -0.5 x 1,000 = -500 shares. Buying 500 shares offsets it. If the stock rises, the loss on the calls is matched by the gain on the shares, for small moves.",
            },
            {
              kind: "choice",
              id: "ficc-options-floor-2-7",
              prompt: "Which Greek is largest at the money and close to expiry?",
              options: ["Gamma", "Rho", "Delta", "Theta is zero there"],
              answer: 0,
              explanation:
                "Near the strike and near expiry a small move flips the option between worthless and deep in the money, so delta changes fastest. That is high gamma, and why hedging gets hard.",
            },
            {
              kind: "choice",
              id: "ficc-options-floor-2-8",
              prompt: "A market maker is delta hedged. What risks remain?",
              options: [
                "Gamma and vega: large moves and changes in implied volatility",
                "None, because delta hedging removes all risk",
                "Only credit risk on the counterparty",
                "Only the risk that the strike changes",
              ],
              answer: 0,
              explanation:
                "Delta hedging neutralises small moves for a short period. A big move changes delta (gamma) and a vol shift changes the price (vega), and neither is covered by holding shares.",
            },
            {
              kind: "truefalse",
              id: "ficc-options-floor-2-9",
              prompt: "Rho is positive for a call and negative for a put.",
              answer: true,
              explanation:
                "Higher rates lower the present value of the strike, which helps the buyer of a call (who pays the strike) and hurts the buyer of a put (who receives it).",
            },
            {
              kind: "choice",
              id: "ficc-options-floor-2-10",
              prompt:
                "A desk is short calls and delta hedged with long shares. The stock jumps sharply. What happens to the hedge?",
              options: [
                "The short calls' delta rises, so the desk is now under-hedged and must buy more shares",
                "Nothing changes, because delta was neutral",
                "The desk is over-hedged and must buy more calls",
                "The hedge improves because gamma is positive for the desk",
              ],
              answer: 0,
              explanation:
                "Short options mean negative gamma: as the stock rises, the calls' delta rises and the desk is short more delta than it holds in shares. It buys into strength, which is the cost of being short gamma.",
            },
          ],
        },
        {
          id: "ficc-options-floor-3",
          title: "Implied volatility and the VIX",
          teach:
            "Black-Scholes prices an option from the underlying, the strike, time to expiry, the risk-free rate, dividends and volatility. Only volatility is unobservable, so traders run the model backwards: implied volatility is the vol that makes the model match the market price, a forward-looking price for uncertainty, unlike historical volatility, measured from past moves. The VIX applies the idea to the S&P 500: 30-day expected volatility implied by index options, quoted as an annualised standard deviation. A VIX of 20 means about 20% a year, about 20 / sqrt(12) = 5.8% a month. A desk cares about vol because it prices trades to be hedged and profitable at inception, and gamma makes hedges imperfect, so it watches the left tail. The model's assumptions are wrong: lognormal returns with no skew or fat tails, a continuous path, costless hedging, constant volatility.",
          keyPoints: [
            "Implied vol is backed out of the option price; historical vol is measured from past returns.",
            "VIX = implied 30-day S&P 500 volatility, annualised. Divide by sqrt(12) for a month.",
            "Black-Scholes assumes lognormal returns, continuous paths, costless hedging and constant vol.",
          ],
          exercises: [
            {
              kind: "choice",
              id: "ficc-options-floor-3-1",
              prompt: "What is implied volatility?",
              options: [
                "The volatility that makes a pricing model match the market price of the option",
                "The standard deviation of the underlying's past returns",
                "The option's delta expressed in percent",
                "The volatility the central bank targets",
              ],
              answer: 0,
              explanation:
                "It is the market's price for future uncertainty, solved from the option price. Historical volatility is the backward-looking measure, and the two routinely differ.",
            },
            {
              kind: "truefalse",
              id: "ficc-options-floor-3-2",
              prompt: "Implied volatility and historical volatility are the same number.",
              answer: false,
              explanation:
                "Implied is forward-looking and comes from option prices; historical is measured from realised returns. Their gap, the vol premium, is itself traded.",
            },
            {
              kind: "numeric",
              id: "ficc-options-floor-3-3",
              prompt:
                "The VIX is at 20. Roughly what one-month standard deviation does that imply for the S&P 500, in %? sqrt(12) = 3.46. One decimal.",
              answer: 5.8,
              tolerance: 0.1,
              unit: "%",
              aside: "Monthly vol = annual vol / sqrt(12)",
              explanation:
                "20 / 3.46 = 5.8%. The VIX is annualised; saying it implies a 20% move this month is the standard mistake.",
            },
            {
              kind: "classify",
              id: "ficc-options-floor-3-4",
              prompt:
                "Does each Black-Scholes input raise or lower the value of a call, other things equal?",
              buckets: ["Raises call value", "Lowers call value"],
              items: [
                { text: "Higher implied volatility", bucket: 0 },
                { text: "More time to expiry", bucket: 0 },
                { text: "Higher dividend yield", bucket: 1 },
                { text: "Higher strike", bucket: 1 },
              ],
              explanation:
                "More vol and more time mean more chance of finishing well in the money. Dividends leak value out of the stock before expiry, and a higher strike means less to gain.",
            },
            {
              kind: "fill",
              id: "ficc-options-floor-3-5",
              prompt:
                "Black-Scholes assumes returns are ___, which ignores the skew and fat left tails seen in real markets.",
              options: ["lognormal", "uniform", "mean-reverting"],
              answer: 0,
              explanation:
                "The model assumes a lognormal price distribution. Real returns crash more often than that allows, which is why desks price a skew and watch the left tail.",
            },
            {
              kind: "choice",
              id: "ficc-options-floor-3-6",
              prompt: "Why does a derivatives desk care about volatility?",
              options: [
                "It prices trades to be hedged and profitable at inception, and gamma makes hedges leak",
                "Because volatility determines the strike of every option",
                "Because volatile markets have no bid-ask spread",
                "Because the desk earns the VIX level as income",
              ],
              answer: 0,
              explanation:
                "Vol is the one unobservable input and the one that determines whether the hedged book makes money. Books hold thousands of trades and convexity makes the hedge leak in big moves.",
            },
            {
              kind: "match",
              id: "ficc-options-floor-3-7",
              prompt: "Match each Black-Scholes assumption to why it fails.",
              pairs: [
                ["Constant volatility", "Vol changes and varies by strike"],
                ["Costless continuous hedging", "Hedging has costs and happens in discrete steps"],
                ["Lognormal returns", "Real returns show skew and fat tails"],
                ["Continuous price path", "Prices jump, especially on news"],
              ],
              explanation:
                "Each assumption is wrong in a known direction, and the market corrects for it through the volatility surface. Name two or three if asked about the model's flaws.",
            },
            {
              kind: "truefalse",
              id: "ficc-options-floor-3-8",
              prompt:
                "The VIX is computed from S&P 500 index option prices rather than from the index's past returns.",
              answer: true,
              explanation:
                "Cboe builds it from option prices across strikes, so it is an implied measure of 30-day volatility. That is why it reacts before realised vol does.",
            },
            {
              kind: "choice",
              id: "ficc-options-floor-3-9",
              prompt:
                "Implied volatility rises sharply while the stock is unchanged. What happens to a long straddle (long call and long put at the same strike)?",
              options: [
                "It gains, because both legs have positive vega",
                "It loses, because the put's vega offsets the call's",
                "Nothing, because the stock did not move",
                "It gains only if rates also rise",
              ],
              answer: 0,
              explanation:
                "Vega is positive for calls and puts alike, so a straddle is a pure long-vol position. It profits from a vol rise without any move in spot.",
            },
            {
              kind: "numeric",
              id: "ficc-options-floor-3-10",
              prompt:
                "A long put has vega of 0.15 per vol point. Implied vol rises from 20 to 24, spot unchanged. Approximate change in the put's price?",
              answer: 0.6,
              tolerance: 0.01,
              explanation:
                "4 vol points x 0.15 = 0.60. Vega is quoted per one percentage point of implied volatility, and it is positive for a long put.",
            },
          ],
        },
        {
          id: "ficc-options-floor-4",
          title: "Market making and the floor",
          teach:
            "S&T serves clients by making markets, not by picking stocks. Sales owns the client relationship and distributes prices and ideas; trading prices risk and manages the book; structuring designs bespoke products. A market maker quotes a two-way price, a bid where it buys and an offer where it sells, bid below offer. With balanced flow it keeps the spread on each round trip; with one-sided flow it carries inventory and skews the quote to shed the position. Make me a market is answered the same way: a best estimate, a bid and offer whose width reflects your uncertainty, a size, and after each trade a quote moved to reduce the position. A market order fills now at the going price; a limit order controls price but may not fill; a stop becomes a market order once the stop price trades.",
          keyPoints: [
            "Bid below offer; the market maker earns the spread when flow is balanced.",
            "Unbalanced flow leaves inventory; skew the quote to reduce it.",
            "Market order: certain fill, uncertain price. Limit order: certain price, uncertain fill.",
          ],
          exercises: [
            {
              kind: "numeric",
              id: "ficc-options-floor-4-1",
              prompt:
                "A market maker quotes 99 bid, 101 offer. A client sells to it and another client buys from it, price unchanged. What does it earn per unit?",
              answer: 2,
              explanation:
                "It buys at 99 and sells at 101: 101 - 99 = 2 per unit. That spread, the turn, is the market maker's income when flow is balanced.",
            },
            {
              kind: "truefalse",
              id: "ficc-options-floor-4-2",
              prompt:
                "A market maker makes money mainly by predicting which way the price will go.",
              answer: false,
              explanation:
                "It earns the bid-ask spread on balanced flow and manages inventory risk. Direction is a cost it tries to hedge, not the business model.",
            },
            {
              kind: "match",
              id: "ficc-options-floor-4-3",
              prompt: "Match each desk role to what it does.",
              pairs: [
                ["Sales", "Owns the client relationship, distributes prices and ideas"],
                ["Trading", "Prices risk and manages the book"],
                ["Structuring", "Designs bespoke products for complex client needs"],
              ],
              explanation:
                "All three serve clients through making markets. Describing S&T as stock picking is the answer interviewers do not want to hear.",
            },
            {
              kind: "choice",
              id: "ficc-options-floor-4-4",
              prompt:
                "An interviewer says make me a market on the number of taxis in London. What is the right first move?",
              options: [
                "Estimate, then quote a bid and offer whose width matches your uncertainty, with a size",
                "Refuse until you can look up the real number",
                "Quote a single price and insist on it",
                "Quote a bid above your offer so you win either way",
              ],
              answer: 0,
              explanation:
                "Estimate, two-way price, size. Then update and skew after each trade. A bid above the offer hands the interviewer a free arbitrage.",
            },
            {
              kind: "choice",
              id: "ficc-options-floor-4-5",
              prompt:
                "You quote 1,200 bid at 1,400 offer and the interviewer buys from you at 1,400. What do you do next?",
              options: [
                "Raise both sides of the quote to skew towards buying back the position",
                "Keep the quote unchanged to stay consistent",
                "Lower the quote so you sell more",
                "Withdraw the quote",
              ],
              answer: 0,
              explanation:
                "You are now short. Skewing the quote higher attracts sellers and discourages further buyers, reducing your inventory. Refusing to update is the named mistake.",
            },
            {
              kind: "classify",
              id: "ficc-options-floor-4-6",
              prompt: "Sort each order type by what it guarantees.",
              buckets: ["Execution certain", "Price controlled"],
              items: [
                { text: "Market order", bucket: 0 },
                { text: "Limit order", bucket: 1 },
                { text: "Stop order once triggered", bucket: 0 },
                { text: "Stop-limit order once triggered", bucket: 1 },
              ],
              explanation:
                "A market order fills now at whatever is there. A limit order sets the worst price you accept but may not fill. A stop becomes a market order; a stop-limit becomes a limit order.",
            },
            {
              kind: "truefalse",
              id: "ficc-options-floor-4-7",
              prompt:
                "Once its stop price trades, a stop order becomes a market order and can fill at a worse price than the stop.",
              answer: true,
              explanation:
                "A stop guarantees neither the stop price nor a fill at it: it becomes a market order and fills at the next available price, which can be worse in a fast market. Only a limit order controls price.",
            },
            {
              kind: "fill",
              id: "ficc-options-floor-4-8",
              prompt:
                "When client flow is one-sided, the market maker ends up holding a position and bears ___ risk until it can offload it.",
              options: ["inventory", "counterparty", "basis"],
              answer: 0,
              explanation:
                "Inventory risk is the chance the price moves against the position before it is laid off. Wider spreads and skewed quotes are how the maker is paid for it.",
            },
            {
              kind: "numeric",
              id: "ficc-options-floor-4-9",
              prompt: "Mental maths, trader style: what is 42 x 37?",
              answer: 1554,
              explanation:
                "42 x 37 = 42 x 40 - 42 x 3 = 1,680 - 126 = 1,554. Trading candidates should expect quick arithmetic; sales candidates rarely get it.",
            },
            {
              kind: "choice",
              id: "ficc-options-floor-4-10",
              prompt: "Which of these would make a market maker widen its bid-ask spread?",
              options: [
                "Higher volatility and thinner liquidity, raising the risk of holding inventory",
                "Balanced two-way client flow",
                "A fall in the VIX",
                "A larger number of competing market makers",
              ],
              answer: 0,
              explanation:
                "The spread is compensation for inventory risk and uncertainty. More vol, less liquidity or one-sided flow raise that risk; competition and calm markets narrow it.",
            },
          ],
        },
        {
          id: "ficc-options-floor-5",
          title: "The trade idea and the mixed review",
          teach:
            "Walk me through a trade idea has a shape: the view (direction and instrument), why now (the catalyst and the mispricing), the expression (for example a 2s10s steepener rather than an outright bond), a target, a stop, a time horizon, and the two or three things that would prove you wrong. A macro view is built the same way: anchor on growth, inflation and policy, translate that into the curve (expected policy path plus term premium), the dollar and credit spreads, quote the levels, and say what would change your mind. Prepare three ideas: a long, a short and one outside equities. This last lesson mixes the whole track in the form interviewers use: a bond price, a duration move, a forward, a spread, a Greek. Work each from the formula, state the convention, give the number.",
          keyPoints: [
            "Trade idea: view, why now, expression, target, stop, horizon, what proves you wrong.",
            "Macro view: growth, inflation, policy, then the curve, the dollar and spreads.",
            "In the interview, state the convention or formula first, then the number.",
          ],
          exercises: [
            {
              kind: "order",
              id: "ficc-options-floor-5-1",
              prompt: "Put the parts of a trade idea in the order you would present them.",
              steps: [
                "The view: direction and instrument",
                "Why now: the catalyst and the mispricing",
                "The expression: which trade and why",
                "Target, stop and time horizon",
                "What would prove you wrong",
              ],
              explanation:
                "Start with what you think and why the market is wrong now, then how you would express it, how you would manage it, and what would make you exit. Interviewers listen hardest for the last part.",
            },
            {
              kind: "numeric",
              id: "ficc-options-floor-5-2",
              prompt:
                "A one-year bond with a 6% coupon and face 100 yields 4%. What is its price? Two decimals.",
              answer: 101.92,
              tolerance: 0.03,
              aside: "P = (coupon + face) / (1 + y)",
              explanation:
                "106 / 1.04 = 101.92. Coupon above yield, so it trades at a premium. The track started here, and every interview does too.",
            },
            {
              kind: "numeric",
              id: "ficc-options-floor-5-3",
              prompt:
                "A portfolio has modified duration 6. Yields fall 25 bp across the curve. Approximate % change in value? Positive for a gain.",
              answer: 1.5,
              tolerance: 0.02,
              unit: "%",
              aside: "dP / P = -D_mod x dy",
              explanation:
                "dy = -0.0025. -6 x (-0.0025) = +0.015 = +1.5%. Falling yields, rising prices, scaled by duration.",
            },
            {
              kind: "choice",
              id: "ficc-options-floor-5-4",
              prompt:
                "The curve is inverted and you expect cuts sooner than priced. Which expression fits a trade idea?",
              options: [
                "A 2s10s steepener: receive fixed at 2 years, pay fixed at 10 years",
                "A 2s10s flattener: pay fixed at 2 years, receive fixed at 10 years",
                "Buy CDS protection on investment grade names",
                "Sell front-month oil futures",
              ],
              answer: 0,
              explanation:
                "Earlier cuts pull the 2-year yield down more than the 10-year, steepening the curve. Receiving fixed at 2 years gains as that yield falls; paying at 10 years hedges the level.",
            },
            {
              kind: "numeric",
              id: "ficc-options-floor-5-5",
              prompt:
                "The 1-year spot is 4% and the 2-year spot is 5%. What 1-year rate one year forward is priced, in %? Two decimals.",
              answer: 6.01,
              tolerance: 0.03,
              unit: "%",
              aside: "f = (1 + s2)^2 / (1 + s1) - 1",
              explanation:
                "1.1025 / 1.04 - 1 = 6.01%. An up-sloping curve prices a higher rate next year; you can read it straight from the two spots.",
            },
            {
              kind: "classify",
              id: "ficc-options-floor-5-6",
              prompt:
                "Sort each position by whether it gains when interest rates rise or when they fall.",
              buckets: ["Gains if rates rise", "Gains if rates fall"],
              items: [
                { text: "Payer swap", bucket: 0 },
                { text: "Long 10-year Treasury", bucket: 1 },
                { text: "Short TY futures", bucket: 0 },
                { text: "Receiver swap", bucket: 1 },
                { text: "Long a call option on a bond future", bucket: 1 },
              ],
              explanation:
                "Paying fixed and shorting bond futures profit as yields rise. Owning bonds, receiving fixed or owning a call on a bond future profit as yields fall and bond prices rise.",
            },
            {
              kind: "numeric",
              id: "ficc-options-floor-5-7",
              prompt:
                "A high-yield bond trades at a 400 bp spread and recovery is expected at 40%. What annual default probability does that imply, in %? One decimal.",
              answer: 6.7,
              tolerance: 0.1,
              unit: "%",
              aside: "PD = spread / (1 - recovery)",
              explanation:
                "0.04 / 0.60 = 0.0667 = 6.7%. Say that it is risk-neutral and above the historical default rate because the spread also carries risk and liquidity premia.",
            },
            {
              kind: "numeric",
              id: "ficc-options-floor-5-8",
              prompt:
                "Spot USD/JPY is 150.00, the one-year dollar rate is 4% and the one-year yen rate is 0.5%. What is the one-year forward? Two decimals.",
              answer: 144.95,
              tolerance: 0.05,
              aside: "F = S x (1 + r_quote) / (1 + r_base)",
              explanation:
                "Yen per dollar, so the yen rate is on top: 150 x 1.005 / 1.04 = 150.75 / 1.04 = 144.95. The dollar, the high-rate currency, is at a forward discount.",
            },
            {
              kind: "choice",
              id: "ficc-options-floor-5-9",
              prompt: "Give the Greeks of a long call.",
              options: [
                "Delta positive, gamma positive, vega positive, theta negative, rho positive",
                "Delta negative, gamma positive, vega positive, theta negative, rho negative",
                "Delta positive, gamma negative, vega negative, theta positive, rho positive",
                "Delta positive, gamma positive, vega negative, theta negative, rho negative",
              ],
              answer: 0,
              explanation:
                "A long call gains with the stock, with volatility and with rates, has positive gamma like every long option, and bleeds time value. The second option is the long put.",
            },
            {
              kind: "numeric",
              id: "ficc-options-floor-5-10",
              prompt:
                "S = 50, K = 50, PV of the strike = 48, a European call trades at 6. By parity, what is the matching put worth?",
              answer: 4,
              tolerance: 0.01,
              aside: "P = C - S + PV(K)",
              explanation:
                "P = 6 - 50 + 48 = 4. The call is worth 2 more than the put, which is exactly S - PV(K).",
            },
            {
              kind: "match",
              id: "ficc-options-floor-5-11",
              prompt: "Match each interview question to the formula that answers it.",
              pairs: [
                ["Price change for a yield move", "-D_mod x dy + 0.5 x C x dy^2"],
                ["Fair credit spread", "PD x LGD"],
                ["FX forward", "S x (1 + r_quote) / (1 + r_base)"],
                ["European put from the call", "C - S + K x e^(-rT)"],
                ["Breakeven inflation", "Nominal yield - real yield"],
              ],
              explanation:
                "Five formulas carry most of the FICC technical interview. Say the formula, state the convention, then do the arithmetic.",
            },
            {
              kind: "choice",
              id: "ficc-options-floor-5-12",
              prompt: "Which answer to tell me your macro view has the structure desks want?",
              options: [
                "Growth, inflation, policy, then the curve, dollar and spreads, with levels and an exit",
                "A confident forecast of the S&P 500 level in a year's time",
                "A list of every indicator released this week",
                "The view of a well-known investor, repeated",
              ],
              answer: 0,
              explanation:
                "Anchor on the three macro drivers, map them onto the assets you trade, quote the levels, and name your exit condition. Data over opinion, and a view you can be wrong about.",
            },
          ],
        },
      ],
    },
  ],
};
