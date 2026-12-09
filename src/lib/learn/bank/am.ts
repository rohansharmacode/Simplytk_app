// Copied from simplytk.com (src/lib/learn-bank/am.ts); keep the two in step.
/**
 * The asset management and equity research track of the technicals
 * learning path. Pure data: six units, each a handful of lessons, each a
 * teaching card followed by mixed exercises. Facts and formulas follow
 * docs/technicals-learning-research-notes/am_ficc_canon.md; every numeric
 * answer was recomputed before it was written down.
 */
import type { Track } from "../engine";

export const AM_TRACK: Track = {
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
          teach:
            "A pound today is worth more than a pound next year, because today's pound can be invested and grow. Compounding moves money forward: 100 invested at 5% is 100 x 1.05 = 105 after one year and 100 x 1.05^2 = 110.25 after two. Discounting runs it backwards: a payment of 105 due in one year is worth 105 / 1.05 = 100 today when the rate is 5%. The rate you divide by is the discount rate and the result is the present value (PV). Every valuation in asset management, from a bond to a stock pitch, is a present value calculation, so get fluent with (1 + r)^n.",
          keyPoints: [
            "FV = PV x (1 + r)^n moves money forward; PV = FV / (1 + r)^n brings it back.",
            "A higher discount rate or a longer wait means a lower present value.",
            "Compounding means interest earns interest, so growth is not a straight line.",
          ],
          exercises: [
            {
              kind: "choice",
              id: "am-foundations-1-1",
              prompt: "What does the present value of a future payment mean?",
              options: [
                "What the payment is worth today, after discounting",
                "The amount the payment will grow to in the future",
                "The face value printed on the security",
              ],
              answer: 0,
              explanation:
                "Present value is the future payment brought back to today by dividing by (1 + r)^n. Growing a sum forward is the future value, and face value is just what is printed.",
            },
            {
              kind: "truefalse",
              id: "am-foundations-1-2",
              prompt:
                "Discounting a fixed cash flow at a higher rate gives a higher present value.",
              answer: false,
              explanation:
                "A higher rate means dividing by a bigger (1 + r)^n, so the present value falls. Rate up, value down.",
            },
            {
              kind: "numeric",
              id: "am-foundations-1-3",
              prompt:
                "You invest 200 at 10% a year, compounded annually. How much do you have after 2 years?",
              answer: 242,
              aside: "FV = PV x (1 + r)^n",
              explanation:
                "200 x 1.10^2 = 200 x 1.21 = 242. The second year's interest is earned on 220, not 200, which is why the answer is above 240.",
            },
            {
              kind: "fill",
              id: "am-foundations-1-4",
              prompt:
                "The rate used to convert a future cash flow into today's money is the ___ rate.",
              options: ["discount", "coupon", "inflation", "exchange"],
              answer: 0,
              explanation:
                "The discount rate is what you divide by. A coupon rate sets a bond's cash payments, it does not value them.",
            },
            {
              kind: "numeric",
              id: "am-foundations-1-5",
              prompt:
                "A payment of 121 is due in 2 years. The discount rate is 10%. What is its present value?",
              answer: 100,
              aside: "PV = FV / (1 + r)^n",
              explanation:
                "121 / 1.10^2 = 121 / 1.21 = 100. Two years of discounting at 10% undoes two years of growth at 10%.",
            },
            {
              kind: "order",
              id: "am-foundations-1-6",
              prompt: "Put the steps for finding the present value of a single cash flow in order.",
              steps: [
                "Identify the cash flow and when it arrives",
                "Pick the discount rate for that level of risk",
                "Compute (1 + r)^n for the number of periods",
                "Divide the cash flow by (1 + r)^n",
              ],
              explanation:
                "You need the amount and timing first, then a rate, then the discount factor, then the division. The rate must suit the risk of the cash flow.",
            },
            {
              kind: "choice",
              id: "am-foundations-1-7",
              prompt: "Which change lowers the present value of a fixed future payment?",
              options: [
                "A longer wait until it is paid",
                "A lower discount rate",
                "A larger payment amount",
              ],
              answer: 0,
              explanation:
                "More periods means a bigger (1 + r)^n to divide by. A lower rate or a larger payment both raise the present value.",
            },
            {
              kind: "numeric",
              id: "am-foundations-1-8",
              prompt:
                "What is the present value of 1,000 due in 3 years when the discount rate is 5%? Answer to the nearest whole number.",
              answer: 864,
              tolerance: 1,
              aside: "1.05^3 = 1.157625",
              explanation:
                "1,000 / 1.05^3 = 1,000 / 1.157625 = 863.84, so about 864. Each year of waiting at 5% shaves roughly 5% off the value.",
            },
            {
              kind: "classify",
              id: "am-foundations-1-9",
              prompt:
                "Is each task compounding (moving money forward) or discounting (bringing it back)?",
              buckets: ["Compounding", "Discounting"],
              items: [
                { text: "Finding what 500 grows to in 4 years", bucket: 0 },
                { text: "Valuing a payment due in 2030 today", bucket: 1 },
                { text: "Working out a deposit's balance after interest", bucket: 0 },
                { text: "Pricing a bond from its future coupons", bucket: 1 },
                { text: "Valuing a pension's future payments today", bucket: 1 },
              ],
              explanation:
                "Anything that asks what a sum becomes later is compounding; anything that asks what future money is worth now is discounting. Pricing an asset is always discounting.",
            },
            {
              kind: "numeric",
              id: "am-foundations-1-10",
              prompt:
                "You invest 100 at 8% a year, compounded annually. How much do you have after 3 years? Answer to two decimal places.",
              answer: 125.97,
              tolerance: 0.05,
              explanation:
                "1.08^2 = 1.1664 and 1.1664 x 1.08 = 1.2597, so 100 x 1.2597 = 125.97. Simple interest would give only 124; the extra 1.97 is interest on interest.",
            },
          ],
        },
        {
          id: "am-foundations-2",
          title: "Cash flow streams, IRR and a bond",
          teach:
            "Most assets pay more than once. Value a stream by discounting each cash flow at its own (1 + r)^n and adding up: 50 in a year and 1,050 in two years at 5% is 50 / 1.05 + 1,050 / 1.05^2 = 47.62 + 952.38 = 1,000. The IRR (internal rate of return) runs the sum backwards: it is the single rate that makes the present value of the cash flows equal to the price paid. A bond is the cleanest example: fixed coupons plus the face value at maturity, and its yield to maturity is the IRR of buying it at the market price. Because price is a present value, price and yield move in opposite directions, and a bond whose coupon rate is below the yield trades below par, at a discount.",
          keyPoints: [
            "PV of a stream = the sum of each cash flow / (1 + r)^n.",
            "IRR is the rate at which the PV equals the price paid; a bond's yield to maturity is its IRR.",
            "Price and yield move inversely; coupon below yield means a discount, coupon above yield means a premium.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "am-foundations-2-1",
              prompt:
                "The single discount rate that makes the present value of a stream equal to its price is the ___.",
              options: ["IRR", "coupon rate", "payout ratio", "equity multiplier"],
              answer: 0,
              explanation:
                "The internal rate of return is the rate that fits the price. The coupon rate only sets the cash flows; it says nothing about what you paid.",
            },
            {
              kind: "numeric",
              id: "am-foundations-2-2",
              prompt:
                "A stream pays 100 in one year and 100 in two years. At a 10% discount rate, what is its present value? Answer to two decimals.",
              answer: 173.55,
              tolerance: 0.1,
              explanation:
                "100 / 1.10 = 90.91 and 100 / 1.21 = 82.64; the sum is 173.55. Each cash flow gets its own discount factor; never discount the total once.",
            },
            {
              kind: "truefalse",
              id: "am-foundations-2-3",
              prompt: "If market yields rise, the price of an existing fixed-coupon bond falls.",
              answer: true,
              explanation:
                "The coupons are fixed, so a higher discount rate makes their present value smaller. Price and yield move inversely.",
            },
            {
              kind: "choice",
              id: "am-foundations-2-4",
              prompt: "A bond pays a 4% coupon when similar bonds yield 6%. Where does it trade?",
              options: ["Below par, at a discount", "Above par, at a premium", "Exactly at par"],
              answer: 0,
              explanation:
                "A coupon below the market yield is not enough on its own, so the price drops until the total return reaches 6%. Coupon above yield would mean a premium; equal means par.",
            },
            {
              kind: "numeric",
              id: "am-foundations-2-5",
              prompt:
                "A one-year bond with face 100 and a 5% coupon trades at 95. What is its yield to maturity, in %? Answer to two decimals.",
              answer: 10.53,
              tolerance: 0.1,
              unit: "%",
              aside: "One-year YTM = (coupon + (face - price)) / price",
              explanation:
                "You pay 95 and get 105 back in a year: (5 + 5) / 95 = 10 / 95 = 10.53%. The yield is above the 5% coupon because you also gain 5 of price.",
            },
            {
              kind: "order",
              id: "am-foundations-2-6",
              prompt: "Put the steps for pricing a coupon bond in order.",
              steps: [
                "List each coupon and the final face value with its date",
                "Discount each cash flow at the market yield",
                "Add the present values to get the price",
                "Compare the price to par to see discount or premium",
              ],
              explanation:
                "Cash flows first, then discount each one, then sum. The comparison to par is a check: coupon below yield should have given a price below 100.",
            },
            {
              kind: "numeric",
              id: "am-foundations-2-7",
              prompt:
                "A 2-year bond pays a 5% annual coupon on face 100 and the market yield is 5%. What is its price?",
              answer: 100,
              tolerance: 0.05,
              explanation:
                "5 / 1.05 + 105 / 1.05^2 = 4.76 + 95.24 = 100. When the coupon rate equals the yield, the bond prices exactly at par.",
            },
            {
              kind: "classify",
              id: "am-foundations-2-8",
              prompt: "Does each bond trade at a discount or a premium to par?",
              buckets: ["Discount to par", "Premium to par"],
              items: [
                { text: "Coupon 3%, yield 5%", bucket: 0 },
                { text: "Coupon 7%, yield 4%", bucket: 1 },
                { text: "Coupon 6%, yield 6.5%", bucket: 0 },
                { text: "Coupon 2%, yield 1%", bucket: 1 },
              ],
              explanation:
                "Coupon below yield means discount; coupon above yield means premium. The trap is reading it the other way round: a premium bond has a yield below its coupon.",
            },
            {
              kind: "choice",
              id: "am-foundations-2-9",
              prompt: "What does the yield to maturity assume about the investor?",
              options: [
                "They hold to maturity and reinvest coupons at the YTM",
                "They sell the bond after one year at par",
                "They reinvest coupons at the risk-free rate",
              ],
              answer: 0,
              explanation:
                "YTM is an IRR, and an IRR assumes every intermediate cash flow is reinvested at that same rate until the end. Sell early or reinvest elsewhere and the realised return differs.",
            },
            {
              kind: "numeric",
              id: "am-foundations-2-10",
              prompt:
                "A 2-year bond pays a 6% annual coupon on face 100. The market yield is 8%. What is its price? Answer to two decimals.",
              answer: 96.43,
              tolerance: 0.1,
              aside: "1.08^2 = 1.1664",
              explanation:
                "6 / 1.08 = 5.56 and 106 / 1.1664 = 90.88; the sum is 96.43. Coupon 6% is below the 8% yield, so a discount to par is exactly what the rule predicts.",
            },
          ],
        },
        {
          id: "am-foundations-3",
          title: "Reading the market",
          teach:
            "Nearly every asset management interview opens with where the markets are or a recent market story, so build the habit of checking a handful of numbers each morning and knowing what each means. The S&P 500 is the main US equity index. The 10-year Treasury yield is the benchmark long-term borrowing rate; the policy rates (the Fed funds target range, Bank Rate in the UK, the ECB deposit rate) are the overnight rates central banks set. Oil and gold are the two commodities everyone quotes. The VIX is the market's expectation of S&P 500 volatility over the next 30 days, read from option prices and quoted as an annualised standard deviation, hence the nickname fear index. Interviewers reward a number and a reason over opinion, and the levels change, so re-check them on the day.",
          keyPoints: [
            "Know the level and direction of the S&P 500, the 10-year yield, the policy rate, oil, gold and the VIX on the day.",
            "A central bank sets the overnight rate; the market sets the 10-year yield.",
            "The VIX is 30-day expected S&P 500 volatility, annualised, read from option prices.",
            "Have one recent market story ready, with a number and a view.",
          ],
          exercises: [
            {
              kind: "match",
              id: "am-foundations-3-1",
              prompt: "Match each market indicator to what it measures.",
              pairs: [
                ["S&P 500", "Level of the main US equity index"],
                ["10-year Treasury yield", "Benchmark long-term US government borrowing rate"],
                ["VIX", "30-day expected volatility of the S&P 500"],
                ["Fed funds target range", "Overnight policy rate set by the US central bank"],
              ],
              explanation:
                "Equities, long rates, volatility and the policy rate are the four numbers behind most market stories. The 10-year is set by the market; the funds rate by the Fed.",
            },
            {
              kind: "truefalse",
              id: "am-foundations-3-2",
              prompt:
                "The VIX is quoted as an annualised standard deviation of expected S&P 500 returns.",
              answer: true,
              explanation:
                "It is derived from S&P 500 option prices over a 30-day window but expressed as an annualised percentage, which is why a monthly move is roughly the VIX divided by sqrt(12).",
            },
            {
              kind: "choice",
              id: "am-foundations-3-3",
              prompt: "Which of these does a central bank set directly?",
              options: [
                "The overnight policy rate",
                "The 10-year government bond yield",
                "The price of gold",
              ],
              answer: 0,
              explanation:
                "Central banks set the overnight rate. Long yields and commodity prices are set by trading in the market, which is why they can move against the policy rate.",
            },
            {
              kind: "fill",
              id: "am-foundations-3-4",
              prompt:
                "The ___ is nicknamed the fear index because it rises when investors expect big swings in the S&P 500.",
              options: ["VIX", "S&P 500", "Bank Rate", "10-year yield"],
              answer: 0,
              explanation:
                "The VIX measures expected volatility from option prices; it spikes in sell-offs when demand for protection jumps.",
            },
            {
              kind: "choice",
              id: "am-foundations-3-5",
              prompt: "Is a US Treasury bond risk-free?",
              options: [
                "No default risk, but it still carries interest rate, inflation and currency risk",
                "Yes, it carries no risk of any kind",
                "No, it has the same default risk as a corporate bond",
              ],
              answer: 0,
              explanation:
                "Risk-free refers to default only. Its price still falls when yields rise, inflation erodes its fixed coupons, and a non-dollar investor bears the exchange rate.",
            },
            {
              kind: "classify",
              id: "am-foundations-3-6",
              prompt: "Is each number set by a central bank or by the market?",
              buckets: ["Central bank", "Market"],
              items: [
                { text: "Bank Rate", bucket: 0 },
                { text: "10-year gilt yield", bucket: 1 },
                { text: "ECB deposit facility rate", bucket: 0 },
                { text: "S&P 500 level", bucket: 1 },
                { text: "Price of Brent crude", bucket: 1 },
                { text: "Fed funds target range", bucket: 0 },
              ],
              explanation:
                "Bank Rate, the ECB deposit rate and the Fed funds range are policy decisions. Bond yields, equity indices and commodity prices come from trading.",
            },
            {
              kind: "numeric",
              id: "am-foundations-3-7",
              prompt:
                "The VIX reads 24. Roughly what one-month move in the S&P 500 does that imply, in %? Answer to one decimal.",
              answer: 6.9,
              tolerance: 0.15,
              unit: "%",
              aside: "One-month vol approx annual vol / sqrt(12); sqrt(12) approx 3.46",
              explanation:
                "24 / 3.46 = 6.9%. Volatility scales with the square root of time, so an annualised 24% is about a 6.9% one standard deviation move over a month, not 24%.",
            },
            {
              kind: "choice",
              id: "am-foundations-3-8",
              prompt: "An interviewer asks for a recent market story. Which answer is strongest?",
              options: [
                "A move in the 10-year yield, the number, and why it happened",
                "A meme stock that went viral last week",
                "A view that markets will rise, without numbers",
              ],
              answer: 0,
              explanation:
                "Macro or rates stories backed by data show you read the market like a professional. Opinion without numbers, or retail chatter, does not.",
            },
            {
              kind: "truefalse",
              id: "am-foundations-3-9",
              prompt:
                "A VIX of 20 means the market expects the S&P 500 to move about 20% over the next month.",
              answer: false,
              explanation:
                "20 is annualised. Over one month the implied one standard deviation move is about 20 / sqrt(12) = 5.8%.",
            },
            {
              kind: "order",
              id: "am-foundations-3-10",
              prompt: "Put the steps for turning a headline into a market story in order.",
              steps: [
                "Read the headline and identify the event",
                "Check which market moved and by how much",
                "Explain the move with one clear cause",
                "Say what you expect next and what would change your mind",
              ],
              explanation:
                "Number, move, cause, view. Interviewers want the data first and the opinion last, with a stated condition that would make you wrong.",
            },
          ],
        },
        {
          id: "am-foundations-4",
          title: "Real versus nominal",
          teach:
            "A nominal return is the headline number; a real return is what is left after inflation has eaten into purchasing power. The exact link is the Fisher equation: (1 + nominal) = (1 + real) x (1 + inflation), so real = (1 + nominal) / (1 + inflation) - 1. With a 5% nominal return and 2% inflation the real return is 1.05 / 1.02 - 1 = 2.94%. The shortcut real approx nominal minus inflation gives 3%, close but not exact, because it drops the small cross term, and the gap grows when inflation is high. Allocators think in real terms because a pension or an endowment pays for goods whose prices rise: a 6% nominal return with 6% inflation has bought nothing.",
          keyPoints: [
            "(1 + nominal) = (1 + real) x (1 + inflation); real = (1 + nominal) / (1 + inflation) - 1.",
            "Real approx nominal minus inflation is a shortcut, not the exact answer, and gets worse as inflation rises.",
            "Investors with real liabilities (pensions, endowments) care about real returns.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "am-foundations-4-1",
              prompt: "A return quoted before adjusting for inflation is a ___ return.",
              options: ["nominal", "real", "risk-free", "excess"],
              answer: 0,
              explanation:
                "Nominal is the headline figure. Real strips out inflation; excess means above the risk-free rate, a different adjustment.",
            },
            {
              kind: "numeric",
              id: "am-foundations-4-2",
              prompt:
                "Nominal return 7%, inflation 3%. Using the simple approximation, what is the real return in %?",
              answer: 4,
              unit: "%",
              aside: "real approx nominal - inflation",
              explanation:
                "7% - 3% = 4%. This is the quick version; the exact Fisher answer is slightly lower.",
            },
            {
              kind: "truefalse",
              id: "am-foundations-4-3",
              prompt: "The real return equals the nominal return minus inflation exactly.",
              answer: false,
              explanation:
                "That is only the approximation. The exact relation is (1 + nominal) = (1 + real) x (1 + inflation); the difference is the cross term real x inflation.",
            },
            {
              kind: "numeric",
              id: "am-foundations-4-4",
              prompt:
                "Nominal return 7%, inflation 3%. Using the exact Fisher equation, what is the real return in %? Answer to two decimals.",
              answer: 3.88,
              tolerance: 0.05,
              unit: "%",
              aside: "real = (1 + nominal) / (1 + inflation) - 1",
              explanation:
                "1.07 / 1.03 = 1.0388, so the real return is 3.88%. The approximation said 4%; the 0.12 point gap is the cross term.",
            },
            {
              kind: "choice",
              id: "am-foundations-4-5",
              prompt: "Which investor most needs to think in real returns?",
              options: [
                "A pension fund paying benefits that rise with the cost of living",
                "A trader who closes every position by the end of the day",
                "A saver whose deposit matures tomorrow",
              ],
              answer: 0,
              explanation:
                "Liabilities that grow with prices must be matched by returns that beat prices. Over a day, inflation is irrelevant.",
            },
            {
              kind: "numeric",
              id: "am-foundations-4-6",
              prompt:
                "An investor wants a real return of 2% when inflation is 4%. Using the exact Fisher equation, what nominal return is needed, in %? Answer to two decimals.",
              answer: 6.08,
              tolerance: 0.05,
              unit: "%",
              aside: "(1 + nominal) = (1 + real) x (1 + inflation)",
              explanation:
                "1.02 x 1.04 = 1.0608, so 6.08% nominal. Simple addition gives 6%; the extra 0.08 is the cross term 0.02 x 0.04.",
            },
            {
              kind: "classify",
              id: "am-foundations-4-7",
              prompt: "Does each change raise or lower a saver's real return?",
              buckets: ["Raises real return", "Lowers real return"],
              items: [
                { text: "Inflation falls, nominal rate unchanged", bucket: 0 },
                { text: "Nominal rate rises, inflation unchanged", bucket: 0 },
                { text: "Inflation rises faster than the nominal rate", bucket: 1 },
                { text: "Prices rise 5% while the account pays 3%", bucket: 1 },
              ],
              explanation:
                "Real return rises when nominal goes up or inflation goes down. An account paying 3% against 5% inflation has a negative real return of about -2%.",
            },
            {
              kind: "choice",
              id: "am-foundations-4-8",
              prompt:
                "Nominal return 10%, inflation 10%. What has the investor gained in purchasing power?",
              options: [
                "Roughly nothing: the real return is about zero",
                "10%, because the headline return is what you earn",
                "20%, because the two add together",
              ],
              answer: 0,
              explanation:
                "1.10 / 1.10 - 1 = 0. The money grew 10% but everything it buys also costs 10% more.",
            },
            {
              kind: "truefalse",
              id: "am-foundations-4-9",
              prompt:
                "The gap between the exact Fisher real return and the simple subtraction grows as inflation rises.",
              answer: true,
              explanation:
                "The dropped cross term is real x inflation, so the higher the inflation rate, the bigger the error in the shortcut.",
            },
            {
              kind: "numeric",
              id: "am-foundations-4-10",
              prompt:
                "Nominal return 12%, inflation 8%. What is the exact real return in %? Answer to two decimals.",
              answer: 3.7,
              tolerance: 0.05,
              unit: "%",
              aside: "real = (1 + nominal) / (1 + inflation) - 1",
              explanation:
                "1.12 / 1.08 = 1.0370, so 3.70%. The shortcut says 4%, and with 8% inflation the 0.3 point error is already worth noticing.",
            },
          ],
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
          teach:
            "An asset's expected return is the probability-weighted average of what it might pay. A portfolio's expected return is the weighted average of its holdings' expected returns: with 60% in A at 10% and 40% in B at 5%, E(Rp) = 0.6 x 10% + 0.4 x 5% = 8%. Risk is measured by standard deviation, the typical size of the swings around that average; variance is the standard deviation squared. Standard deviation is in the same units as return, so a 20% standard deviation on a 10% expected return means a one standard deviation range of about -10% to +30%. Expected return weights add up neatly; risk does not, which is the whole point of the next lesson.",
          keyPoints: [
            "E(Rp) = wA x E(RA) + wB x E(RB), with the weights summing to 1.",
            "Standard deviation measures risk; variance is standard deviation squared.",
            "Return averages across holdings; risk does not, because of correlation.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "am-risk-1-1",
              prompt: "The typical size of an asset's swings around its average return is its ___.",
              options: ["standard deviation", "expected return", "beta", "payout ratio"],
              answer: 0,
              explanation:
                "Standard deviation is the measure of total risk. Beta measures only the part that moves with the market, which comes later.",
            },
            {
              kind: "numeric",
              id: "am-risk-1-2",
              prompt:
                "A portfolio is 50% in a fund with expected return 12% and 50% in a fund with expected return 6%. What is its expected return in %?",
              answer: 9,
              unit: "%",
              aside: "E(Rp) = wA x E(RA) + wB x E(RB)",
              explanation:
                "0.5 x 12% + 0.5 x 6% = 6% + 3% = 9%. Expected return is a plain weighted average.",
            },
            {
              kind: "truefalse",
              id: "am-risk-1-3",
              prompt: "A standard deviation of 20% means a variance of 0.20.",
              answer: false,
              explanation:
                "Variance is standard deviation squared: 0.20^2 = 0.04. Standard deviation is the number in the same units as return; variance is the squared version.",
            },
            {
              kind: "numeric",
              id: "am-risk-1-4",
              prompt:
                "70% in A with expected return 8% and 30% in B with expected return 4%. What is the portfolio's expected return in %? Answer to one decimal.",
              answer: 6.8,
              tolerance: 0.05,
              unit: "%",
              explanation: "0.7 x 8% = 5.6% and 0.3 x 4% = 1.2%; the sum is 6.8%.",
            },
            {
              kind: "choice",
              id: "am-risk-1-5",
              prompt:
                "A fund has expected return 10% and standard deviation 15%. Which is its one standard deviation range?",
              options: ["-5% to +25%", "0% to +15%", "-15% to +15%", "+10% to +25%"],
              answer: 0,
              explanation:
                "One standard deviation either side of the mean: 10% - 15% = -5% and 10% + 15% = +25%. The range is centred on the expected return, not on zero.",
            },
            {
              kind: "match",
              id: "am-risk-1-6",
              prompt: "Match each term to its meaning.",
              pairs: [
                ["Expected return", "Probability-weighted average outcome"],
                ["Standard deviation", "Typical size of swings around the average"],
                ["Variance", "Standard deviation squared"],
                ["Portfolio weight", "Share of the portfolio in one holding"],
              ],
              explanation:
                "Expected return is the centre, standard deviation the spread, variance the spread squared, and weights decide how much of each holding contributes.",
            },
            {
              kind: "numeric",
              id: "am-risk-1-7",
              prompt: "A fund's standard deviation is 30%. What is its variance, as a decimal?",
              answer: 0.09,
              tolerance: 0.001,
              explanation:
                "0.30 x 0.30 = 0.09. Squaring a decimal below 1 gives a smaller number, so variance looks small even when risk is high.",
            },
            {
              kind: "truefalse",
              id: "am-risk-1-8",
              prompt:
                "A portfolio's expected return is always the weighted average of its holdings' expected returns.",
              answer: true,
              explanation:
                "Expected return is linear in the weights whatever the correlations. It is risk that is not a simple weighted average.",
            },
            {
              kind: "choice",
              id: "am-risk-1-9",
              prompt:
                "Funds A and B both have an expected return of 8%. A has standard deviation 10%, B has 20%. Which should a risk-averse investor prefer?",
              options: [
                "A, because it offers the same expected return with smaller swings",
                "B, because higher standard deviation means higher return",
                "Neither; equal expected returns make them equally attractive",
              ],
              answer: 0,
              explanation:
                "Same reward, half the risk. Higher standard deviation is only worth taking if it comes with higher expected return, and here it does not.",
            },
            {
              kind: "numeric",
              id: "am-risk-1-10",
              prompt:
                "A portfolio holds 50% in X (expected return 10%), 30% in Y (6%) and 20% in Z (-2%). What is its expected return in %? Answer to one decimal.",
              answer: 6.4,
              tolerance: 0.05,
              unit: "%",
              explanation:
                "0.5 x 10% = 5%, 0.3 x 6% = 1.8%, 0.2 x (-2%) = -0.4%. Sum: 5 + 1.8 - 0.4 = 6.4%. A negative expected return drags the average down but the method is the same.",
            },
          ],
        },
        {
          id: "am-risk-2",
          title: "Two assets and diversification",
          teach:
            "Combine two assets and the portfolio variance is wA^2 x sA^2 + wB^2 x sB^2 + 2 x wA x wB x sA x sB x rho, where rho is the correlation between their returns. The cross term is what makes diversification work. With rho = 1 the portfolio standard deviation is just the weighted average of the two; with anything less it is lower. Take 60% in A (sd 20%) and 40% in B (sd 10%) with rho = 0.3: variance = 0.36 x 0.04 + 0.16 x 0.01 + 2 x 0.6 x 0.4 x 0.2 x 0.1 x 0.3 = 0.0144 + 0.0016 + 0.00288 = 0.01888, so the standard deviation is sqrt(0.01888) = 13.74%, below the 16% weighted average. That gap is the diversification benefit. Never add standard deviations; combine variances.",
          keyPoints: [
            "Var(Rp) = wA^2 sA^2 + wB^2 sB^2 + 2 wA wB sA sB rho.",
            "Only with correlation of 1 is portfolio risk the weighted average of the parts; below 1 it is lower.",
            "Diversification lowers risk without lowering expected return.",
          ],
          exercises: [
            {
              kind: "truefalse",
              id: "am-risk-2-1",
              prompt:
                "Adding the two assets' standard deviations, weighted by their portfolio weights, gives the portfolio's standard deviation.",
              answer: false,
              explanation:
                "That is only true when the correlation is exactly 1. Otherwise you must combine variances with the cross term, and the result is lower.",
            },
            {
              kind: "fill",
              id: "am-risk-2-2",
              prompt:
                "The ___ between two assets' returns decides how much diversification reduces portfolio risk.",
              options: ["correlation", "expected return", "payout ratio", "duration"],
              answer: 0,
              explanation:
                "Correlation sits in the cross term of the variance formula. The lower it is, the more risk cancels out.",
            },
            {
              kind: "numeric",
              id: "am-risk-2-3",
              prompt:
                "50% in A and 50% in B, both with standard deviation 20%, correlation 1. What is the portfolio standard deviation in %?",
              answer: 20,
              unit: "%",
              aside: "Var = wA^2 sA^2 + wB^2 sB^2 + 2 wA wB sA sB rho",
              explanation:
                "0.25 x 0.04 + 0.25 x 0.04 + 2 x 0.5 x 0.5 x 0.2 x 0.2 x 1 = 0.01 + 0.01 + 0.02 = 0.04, and sqrt(0.04) = 20%. With perfect correlation there is no diversification benefit at all.",
            },
            {
              kind: "choice",
              id: "am-risk-2-4",
              prompt:
                "For fixed weights, which correlation gives the biggest diversification benefit?",
              options: ["-1", "0", "+1", "0.5"],
              answer: 0,
              explanation:
                "The cross term is most negative at rho = -1, which can cancel risk entirely for the right weights. Zero still helps; +1 helps not at all.",
            },
            {
              kind: "numeric",
              id: "am-risk-2-5",
              prompt:
                "50% in A and 50% in B, both with standard deviation 20%, correlation 0. What is the portfolio standard deviation in %? Answer to one decimal.",
              answer: 14.1,
              tolerance: 0.1,
              unit: "%",
              aside: "sqrt(0.02) approx 0.1414",
              explanation:
                "0.25 x 0.04 + 0.25 x 0.04 + 0 = 0.02, and sqrt(0.02) = 14.1%. Two uncorrelated 20% assets combine to 14.1%, well below the 20% weighted average.",
            },
            {
              kind: "classify",
              id: "am-risk-2-6",
              prompt:
                "Holding everything else fixed, does each change lower or raise portfolio risk?",
              buckets: ["Lowers risk", "Raises risk"],
              items: [
                { text: "Correlation falls from 0.8 to 0.2", bucket: 0 },
                { text: "Both assets' standard deviations rise", bucket: 1 },
                { text: "Adding a holding with correlation -0.5 to the rest", bucket: 0 },
                { text: "Correlation rises from 0 to 1", bucket: 1 },
              ],
              explanation:
                "Lower correlation shrinks the cross term and lowers risk; higher individual risk or higher correlation raises it. A negatively correlated holding is the best diversifier.",
            },
            {
              kind: "numeric",
              id: "am-risk-2-7",
              prompt:
                "60% in A (standard deviation 20%) and 40% in B (standard deviation 10%). What is the weighted average of the two standard deviations, in %?",
              answer: 16,
              unit: "%",
              explanation:
                "0.6 x 20% + 0.4 x 10% = 12% + 4% = 16%. This is the rho = 1 case, the ceiling on portfolio risk; any lower correlation gives less.",
            },
            {
              kind: "truefalse",
              id: "am-risk-2-8",
              prompt:
                "Diversification can lower a portfolio's risk without lowering its expected return.",
              answer: true,
              explanation:
                "Expected return is a weighted average regardless of correlation, while risk falls as correlation falls. That is why diversification is called the only free lunch.",
            },
            {
              kind: "choice",
              id: "am-risk-2-9",
              prompt:
                "In the two-asset variance formula, what does the term 2 x wA x wB x sA x sB x rho capture?",
              options: [
                "How much the two assets move together",
                "The risk-free return on the portfolio",
                "The average of the two variances",
              ],
              answer: 0,
              explanation:
                "It is the covariance contribution. Positive correlation adds risk, negative correlation subtracts it, and it is the term people forget.",
            },
            {
              kind: "numeric",
              id: "am-risk-2-10",
              prompt:
                "50% in A (standard deviation 30%) and 50% in B (standard deviation 10%), correlation 0.5. What is the portfolio standard deviation in %? Answer to one decimal.",
              answer: 18,
              tolerance: 0.15,
              unit: "%",
              aside: "sqrt(0.0325) approx 0.1803",
              explanation:
                "0.25 x 0.09 + 0.25 x 0.01 + 2 x 0.5 x 0.5 x 0.3 x 0.1 x 0.5 = 0.0225 + 0.0025 + 0.0075 = 0.0325, and sqrt(0.0325) = 18.0%. The weighted average would be 20%, so diversification saved 2 points.",
            },
          ],
        },
        {
          id: "am-risk-3",
          title: "Market risk and the efficient frontier",
          teach:
            "Keep adding holdings and portfolio risk keeps falling, but not to zero. Idiosyncratic risk (also called specific, unsystematic or diversifiable risk) belongs to one company: a product recall, a fraud, a lost contract. It washes out across many holdings. Systematic risk (market risk) hits every security at once, a recession or a rate shock, and no amount of diversification removes it. Plot every possible portfolio by risk and expected return and the top edge of the cloud is the efficient frontier: the lowest risk for each level of expected return. Add a risk-free asset and the best portfolios lie on a straight line from the risk-free rate through the tangency portfolio, the one with the highest Sharpe ratio; that line is the capital allocation line.",
          keyPoints: [
            "Diversification removes idiosyncratic risk, never systematic risk.",
            "The efficient frontier is the set of portfolios with the lowest risk for each expected return.",
            "With a risk-free asset, the best mixes lie on the capital allocation line through the tangency portfolio.",
          ],
          exercises: [
            {
              kind: "classify",
              id: "am-risk-3-1",
              prompt:
                "Is each event systematic (market-wide) or idiosyncratic (specific to one company)?",
              buckets: ["Systematic", "Idiosyncratic"],
              items: [
                { text: "A recession cuts demand across the economy", bucket: 0 },
                { text: "A drug fails its clinical trial", bucket: 1 },
                { text: "The central bank raises rates sharply", bucket: 0 },
                { text: "A factory fire halts one firm's output", bucket: 1 },
                { text: "A CEO resigns after a fraud", bucket: 1 },
                { text: "A pandemic shuts global trade", bucket: 0 },
              ],
              explanation:
                "Ask whether the event hits every company or one. Recessions, rate shocks and pandemics are systematic; trials, fires and frauds are idiosyncratic and diversify away.",
            },
            {
              kind: "fill",
              id: "am-risk-3-2",
              prompt: "Risk that diversification cannot remove is called ___ risk.",
              options: ["systematic", "idiosyncratic", "specific", "diversifiable"],
              answer: 0,
              explanation:
                "Systematic risk is common to all securities. The other three names all describe the company-specific risk that diversification does remove.",
            },
            {
              kind: "truefalse",
              id: "am-risk-3-3",
              prompt:
                "A portfolio of 500 stocks spread across every sector has eliminated almost all of its risk.",
              answer: false,
              explanation:
                "It has eliminated almost all of its idiosyncratic risk. The systematic risk of the market remains in full, and that is what still moves the portfolio most days.",
            },
            {
              kind: "choice",
              id: "am-risk-3-4",
              prompt: "What is the efficient frontier?",
              options: [
                "The portfolios with the lowest risk for each level of expected return",
                "The portfolios with the highest return regardless of risk",
                "Every portfolio an investor could build",
                "The single portfolio with zero risk",
              ],
              answer: 0,
              explanation:
                "It is the upper edge of the feasible region: for any target return, the frontier portfolio is the one with the least risk. Everything below it is dominated.",
            },
            {
              kind: "match",
              id: "am-risk-3-5",
              prompt: "Match each term to its meaning.",
              pairs: [
                ["Systematic risk", "Market-wide; cannot be diversified away"],
                ["Idiosyncratic risk", "One company's own; removed by diversification"],
                ["Efficient frontier", "Lowest risk for each level of expected return"],
                ["Tangency portfolio", "Risky portfolio with the highest Sharpe ratio"],
                [
                  "Capital allocation line",
                  "Mixes of the risk-free asset and the tangency portfolio",
                ],
              ],
              explanation:
                "The frontier describes risky portfolios alone; adding the risk-free asset picks out the tangency portfolio and the straight line through it.",
            },
            {
              kind: "choice",
              id: "am-risk-3-6",
              prompt: "A portfolio plots below the efficient frontier. What does that tell you?",
              options: [
                "Another portfolio offers more return for the same risk",
                "It has no systematic risk",
                "It must contain the risk-free asset",
              ],
              answer: 0,
              explanation:
                "Being below the frontier means it is dominated: for its level of risk, a frontier portfolio earns more, or for its return, one carries less risk.",
            },
            {
              kind: "truefalse",
              id: "am-risk-3-7",
              prompt:
                "Adding a risk-free asset lets an investor reach combinations on a straight line from the risk-free rate through the tangency portfolio.",
              answer: true,
              explanation:
                "That line is the capital allocation line. Any mix of cash and the tangency portfolio sits on it, and it beats the curved frontier everywhere except at the tangency point.",
            },
            {
              kind: "choice",
              id: "am-risk-3-8",
              prompt: "Why does the market reward systematic risk but not idiosyncratic risk?",
              options: [
                "Idiosyncratic risk can be diversified away for free, so it earns no premium",
                "Idiosyncratic risk is too small to matter",
                "Systematic risk is easier to measure",
              ],
              answer: 0,
              explanation:
                "Nobody needs to be paid for a risk they can remove by holding more stocks. Only the risk that remains after diversification commands a premium, which is the idea behind beta.",
            },
            {
              kind: "numeric",
              id: "am-risk-3-9",
              prompt:
                "50% in A and 50% in B, both with standard deviation 20%, correlation -1. What is the portfolio standard deviation in %?",
              answer: 0,
              unit: "%",
              aside: "Var = wA^2 sA^2 + wB^2 sB^2 + 2 wA wB sA sB rho",
              explanation:
                "0.01 + 0.01 + 2 x 0.5 x 0.5 x 0.2 x 0.2 x (-1) = 0.02 - 0.02 = 0. Perfect negative correlation with equal risk and equal weights cancels every swing.",
            },
            {
              kind: "choice",
              id: "am-risk-3-10",
              prompt:
                "An allocator moves from 100% in the tangency portfolio to 50% tangency and 50% in the risk-free asset. What happens along the capital allocation line?",
              options: [
                "Risk and excess return both halve; the Sharpe ratio is unchanged",
                "Risk halves but expected return is unchanged",
                "The Sharpe ratio falls because less is invested in risky assets",
              ],
              answer: 0,
              explanation:
                "On the line, E(Rc) = Rf + sc x (E(Rp) - Rf) / sp: halving the risky weight halves both the standard deviation and the excess return, so their ratio, the Sharpe ratio, is the same at every point.",
            },
          ],
        },
        {
          id: "am-risk-4",
          title: "CAPM and beta",
          teach:
            "The capital asset pricing model turns the idea that only systematic risk is paid for into a formula: E(Ri) = Rf + beta_i x (E(Rm) - Rf). Rf is the risk-free rate, E(Rm) - Rf is the market risk premium, and beta measures how much the asset moves with the market: beta = Cov(Ri, Rm) / Var(Rm). Beta 1 moves with the market, beta 1.5 swings one and a half times as much, beta 0.5 half as much. With Rf = 4%, E(Rm) = 9% and beta 1.2, the required return is 4% + 1.2 x 5% = 10%. The classic error is multiplying beta by the market return rather than the premium: 4% + 1.2 x 9% is wrong. CAPM assumes a frictionless market of rational, risk-averse investors who can borrow and lend at the risk-free rate.",
          keyPoints: [
            "E(Ri) = Rf + beta x (E(Rm) - Rf); multiply beta by the premium, not the market return.",
            "Beta = Cov(Ri, Rm) / Var(Rm): the asset's sensitivity to market moves.",
            "Beta 1 is the market; above 1 amplifies market moves, below 1 damps them.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "am-risk-4-1",
              prompt: "In CAPM, the quantity E(Rm) - Rf is the market risk ___.",
              options: ["premium", "beta", "variance", "alpha"],
              answer: 0,
              explanation:
                "The market risk premium is the extra return the market offers over the risk-free rate. Beta scales it up or down for each asset.",
            },
            {
              kind: "numeric",
              id: "am-risk-4-2",
              prompt:
                "Risk-free rate 3%, market risk premium 6%, beta 1. What is the CAPM required return in %?",
              answer: 9,
              unit: "%",
              aside: "E(Ri) = Rf + beta x (E(Rm) - Rf)",
              explanation:
                "3% + 1 x 6% = 9%. A beta of 1 earns exactly the market return, which is the risk-free rate plus the premium.",
            },
            {
              kind: "truefalse",
              id: "am-risk-4-3",
              prompt: "A stock with beta 0.5 is expected to move about half as much as the market.",
              answer: true,
              explanation:
                "Beta is the sensitivity to market moves: 0.5 means a 10% market move brings roughly a 5% move in the stock, on average.",
            },
            {
              kind: "numeric",
              id: "am-risk-4-4",
              prompt:
                "Risk-free rate 2%, expected market return 10%, beta 0.8. What is the CAPM required return in %? Answer to one decimal.",
              answer: 8.4,
              tolerance: 0.05,
              unit: "%",
              aside: "E(Ri) = Rf + beta x (E(Rm) - Rf)",
              explanation:
                "The premium is 10% - 2% = 8%, so 2% + 0.8 x 8% = 2% + 6.4% = 8.4%. Multiplying beta by the full 10% would wrongly give 10%.",
            },
            {
              kind: "choice",
              id: "am-risk-4-5",
              prompt:
                "Rf 4%, expected market return 9%, beta 1.2. A candidate answers 4% + 1.2 x 9% = 14.8%. What went wrong?",
              options: [
                "They multiplied beta by the market return instead of the market risk premium",
                "They should have used the premium as the intercept",
                "Nothing; 14.8% is correct",
                "They should have divided by beta",
              ],
              answer: 0,
              explanation:
                "Beta scales the premium, 9% - 4% = 5%, not the whole market return. The right answer is 4% + 1.2 x 5% = 10%. This is the most common CAPM slip.",
            },
            {
              kind: "numeric",
              id: "am-risk-4-6",
              prompt:
                "A stock's covariance with the market is 0.024 and the market's variance is 0.02. What is the stock's beta?",
              answer: 1.2,
              tolerance: 0.01,
              aside: "beta = Cov(Ri, Rm) / Var(Rm)",
              explanation:
                "0.024 / 0.02 = 1.2. The stock moves 1.2 times as much as the market, on average.",
            },
            {
              kind: "match",
              id: "am-risk-4-7",
              prompt: "Match each beta to how the stock behaves.",
              pairs: [
                ["Beta of 0", "On average, unrelated to market moves"],
                ["Beta of 1", "Moves with the market"],
                ["Beta of 1.5", "Swings one and a half times the market's moves"],
                ["Negative beta", "Tends to rise when the market falls"],
              ],
              explanation:
                "Beta is a multiplier on market moves. Zero means no systematic exposure, one means the market itself, negative means it moves against the market.",
            },
            {
              kind: "classify",
              id: "am-risk-4-8",
              prompt: "Is each statement an assumption CAPM makes, or not?",
              buckets: ["CAPM assumes it", "CAPM does not"],
              items: [
                { text: "Investors can borrow and lend at the risk-free rate", bucket: 0 },
                { text: "Investors are rational and risk-averse", bucket: 0 },
                { text: "Idiosyncratic risk earns a premium", bucket: 1 },
                { text: "Any single asset is a negligible share of the market", bucket: 0 },
                { text: "Investors are paid for total risk", bucket: 1 },
              ],
              explanation:
                "CAPM assumes a frictionless market, rational risk-averse investors, risk-free borrowing and lending, and atomistic holdings. Its conclusion is that only systematic risk, not total or idiosyncratic risk, is priced.",
            },
            {
              kind: "truefalse",
              id: "am-risk-4-9",
              prompt:
                "If the risk-free rate rises while the market risk premium is unchanged, only assets with beta above 1 see a higher CAPM required return.",
              answer: false,
              explanation:
                "Rf is the intercept of the formula, so every asset's required return rises by the same amount whatever its beta, including beta 0.",
            },
            {
              kind: "numeric",
              id: "am-risk-4-10",
              prompt:
                "Risk-free rate 5%, expected market return 11%, beta 0.5. What is the CAPM required return in %?",
              answer: 8,
              unit: "%",
              explanation: "Premium 11% - 5% = 6%; 5% + 0.5 x 6% = 5% + 3% = 8%.",
            },
            {
              kind: "numeric",
              id: "am-risk-4-11",
              prompt:
                "CAPM says a stock requires a 12% return. The risk-free rate is 3% and the expected market return is 9%. What is the stock's beta?",
              answer: 1.5,
              tolerance: 0.01,
              aside: "E(Ri) = Rf + beta x (E(Rm) - Rf)",
              explanation:
                "Rearrange: beta = (12% - 3%) / (9% - 3%) = 9 / 6 = 1.5. Divide the stock's excess return by the market's excess return.",
            },
          ],
        },
        {
          id: "am-risk-5",
          title: "Alpha and the security market line",
          teach:
            "CAPM gives the return an asset should earn for its beta. Jensen's alpha is what it actually earned above that: alpha = Ri - [Rf + beta x (Rm - Rf)]. A fund returning 12% with beta 1.2 when Rf is 4% and the market made 9% was required to make 4% + 1.2 x 5% = 10%, so its alpha is +2%. Alpha is return above the CAPM-required return, not return above the market: that fund beat the index by 3% but only 2% of it is skill; the rest is the extra beta. Draw expected return against beta and CAPM is a straight line, the security market line (SML), starting at Rf with slope equal to the market risk premium. An asset above the line has positive alpha and looks cheap; below the line, negative alpha and expensive.",
          keyPoints: [
            "Alpha = actual return minus the CAPM-required return, not minus the market return.",
            "The security market line plots expected return against beta; its slope is the market risk premium.",
            "Above the SML means positive alpha (underpriced); below means negative alpha.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "am-risk-5-1",
              prompt: "Return earned above what CAPM requires for the asset's beta is called ___.",
              options: ["alpha", "beta", "tracking error", "the premium"],
              answer: 0,
              explanation:
                "Jensen's alpha is the gap between the actual return and the CAPM line. Beta is the exposure that sets the required return.",
            },
            {
              kind: "numeric",
              id: "am-risk-5-2",
              prompt:
                "A fund returned 15% with beta 1.5. The risk-free rate was 3% and the market returned 9%. What is the fund's alpha in %?",
              answer: 3,
              unit: "%",
              aside: "alpha = Ri - [Rf + beta x (Rm - Rf)]",
              explanation:
                "Required: 3% + 1.5 x (9% - 3%) = 3% + 9% = 12%. Alpha: 15% - 12% = 3%. The fund beat the market by 6%, but half of that was just higher beta.",
            },
            {
              kind: "truefalse",
              id: "am-risk-5-3",
              prompt: "A fund that beat the market index by 3% has an alpha of 3%.",
              answer: false,
              explanation:
                "Only if its beta is exactly 1. Alpha is measured against the CAPM-required return for the fund's beta, so a high-beta fund in a rising market can beat the index with zero alpha.",
            },
            {
              kind: "choice",
              id: "am-risk-5-4",
              prompt: "What are the axes of the security market line?",
              options: [
                "Expected return against beta",
                "Expected return against standard deviation",
                "Price against earnings",
                "Return against time",
              ],
              answer: 0,
              explanation:
                "The SML is CAPM drawn as a line: beta on the horizontal axis, expected return on the vertical. The capital allocation line, by contrast, uses standard deviation.",
            },
            {
              kind: "numeric",
              id: "am-risk-5-5",
              prompt:
                "A fund returned 7% with beta 0.8. Rf was 4% and the market returned 10%. What is the fund's alpha in %, negative for a shortfall? Answer to one decimal.",
              answer: -1.8,
              tolerance: 0.05,
              unit: "%",
              aside: "alpha = Ri - [Rf + beta x (Rm - Rf)]",
              explanation:
                "Required: 4% + 0.8 x 6% = 8.8%. Alpha: 7% - 8.8% = -1.8%. The fund made money but less than its beta exposure should have delivered.",
            },
            {
              kind: "classify",
              id: "am-risk-5-6",
              prompt: "Does each asset plot above or below the security market line?",
              buckets: ["Above the SML", "Below the SML"],
              items: [
                { text: "Returned 11% when CAPM required 9%", bucket: 0 },
                { text: "Returned 6% when CAPM required 8%", bucket: 1 },
                { text: "Beta 1 and returned less than the market", bucket: 1 },
                { text: "Beta 0 and returned more than the risk-free rate", bucket: 0 },
              ],
              explanation:
                "Above the line means the actual return exceeded the CAPM requirement (positive alpha). With beta 1 the requirement is the market return; with beta 0 it is the risk-free rate.",
            },
            {
              kind: "choice",
              id: "am-risk-5-7",
              prompt: "What is the slope of the security market line?",
              options: [
                "The market risk premium, E(Rm) - Rf",
                "The risk-free rate",
                "The market's standard deviation",
                "Beta",
              ],
              answer: 0,
              explanation:
                "Each extra unit of beta adds one market risk premium to the required return, so the premium is the slope. The risk-free rate is the intercept.",
            },
            {
              kind: "truefalse",
              id: "am-risk-5-8",
              prompt: "An asset with beta 1 and zero alpha earned exactly the market return.",
              answer: true,
              explanation:
                "Required return at beta 1 is Rf + 1 x (Rm - Rf) = Rm. Zero alpha means the actual return matched it.",
            },
            {
              kind: "numeric",
              id: "am-risk-5-9",
              prompt:
                "A fund with beta 0.6 returned 10%. Rf was 3% and the market returned 13%. What is the fund's alpha in %?",
              answer: 1,
              unit: "%",
              explanation:
                "Required: 3% + 0.6 x (13% - 3%) = 3% + 6% = 9%. Alpha: 10% - 9% = 1%. The fund lagged the market by 3% yet still has positive alpha, because its low beta required less.",
            },
            {
              kind: "choice",
              id: "am-risk-5-10",
              prompt:
                "Fund X returned 14% with beta 2.0; fund Y returned 9% with beta 0.5. Rf is 2% and the market returned 8%. Which has the higher alpha?",
              options: [
                "Y: its alpha is 4% while X's is 0%",
                "X: it earned the higher return",
                "They are equal, since both beat the market",
              ],
              answer: 0,
              explanation:
                "X required 2% + 2.0 x 6% = 14%, alpha 0. Y required 2% + 0.5 x 6% = 5%, alpha 4%. The higher raw return came entirely from leverage to the market.",
            },
          ],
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
          teach:
            "The Sharpe ratio asks how much excess return a portfolio earned per unit of total risk: S = (Rp - Rf) / sp. A portfolio returning 12% with a 16% standard deviation when the risk-free rate is 4% has a Sharpe ratio of (0.12 - 0.04) / 0.16 = 0.50. Higher is better, and the honest way to judge one is against peers or a benchmark over the same period, not against folklore thresholds like above 1 is good; most diversified indices sit below 1 over long samples. It uses total risk, so it is the right measure for an investor's whole portfolio. Two cautions: it assumes returns are roughly normal, and it can be flattered by strategies that earn small steady gains while hiding rare large losses. To annualise a monthly Sharpe ratio, multiply by sqrt(12).",
          keyPoints: [
            "Sharpe = (Rp - Rf) / standard deviation: excess return per unit of total risk.",
            "Compare Sharpe ratios against peers over the same period; do not lean on fixed thresholds.",
            "Annualise a monthly Sharpe by multiplying by sqrt(12): return scales with T, risk with sqrt(T).",
          ],
          exercises: [
            {
              kind: "fill",
              id: "am-performance-1-1",
              prompt: "The Sharpe ratio divides excess return by the portfolio's ___.",
              options: ["standard deviation", "beta", "tracking error", "alpha"],
              answer: 0,
              explanation:
                "Sharpe uses total risk, measured by standard deviation. Beta belongs to Treynor and tracking error to the information ratio.",
            },
            {
              kind: "numeric",
              id: "am-performance-1-2",
              prompt:
                "Portfolio return 10%, risk-free rate 2%, standard deviation 16%. What is the Sharpe ratio? Answer to two decimals.",
              answer: 0.5,
              tolerance: 0.01,
              aside: "Sharpe = (Rp - Rf) / sp",
              explanation:
                "(0.10 - 0.02) / 0.16 = 0.08 / 0.16 = 0.50. Subtract the risk-free rate first; 10 / 16 would be wrong.",
            },
            {
              kind: "truefalse",
              id: "am-performance-1-3",
              prompt:
                "A Sharpe ratio of 0.8 is poor, because the rule is that anything below 1 is unacceptable.",
              answer: false,
              explanation:
                "The thresholds are folklore. The ratio depends on the period measured, and most diversified indices are below 1 over long samples. Compare against peers instead.",
            },
            {
              kind: "numeric",
              id: "am-performance-1-4",
              prompt:
                "Portfolio return 11%, risk-free rate 3%, standard deviation 10%. What is the Sharpe ratio? Answer to two decimals.",
              answer: 0.8,
              tolerance: 0.01,
              aside: "Sharpe = (Rp - Rf) / sp",
              explanation: "(0.11 - 0.03) / 0.10 = 0.08 / 0.10 = 0.80.",
            },
            {
              kind: "choice",
              id: "am-performance-1-5",
              prompt:
                "Rf is 2%. Fund A returned 10% with standard deviation 8%. Fund B returned 14% with standard deviation 20%. Which has the better Sharpe ratio?",
              options: [
                "A, with 1.0 against B's 0.6",
                "B, because it returned more",
                "They are equal, because both beat the risk-free rate",
              ],
              answer: 0,
              explanation:
                "A: (10 - 2) / 8 = 1.0. B: (14 - 2) / 20 = 0.6. B earned more only by taking far more risk per unit of return.",
            },
            {
              kind: "classify",
              id: "am-performance-1-6",
              prompt: "Does each quantity appear in the Sharpe ratio?",
              buckets: ["In the Sharpe ratio", "Not in it"],
              items: [
                { text: "Portfolio return", bucket: 0 },
                { text: "Risk-free rate", bucket: 0 },
                { text: "Standard deviation of returns", bucket: 0 },
                { text: "Beta", bucket: 1 },
                { text: "Benchmark return", bucket: 1 },
                { text: "Tracking error", bucket: 1 },
              ],
              explanation:
                "Sharpe needs the portfolio return, the risk-free rate and the standard deviation. Beta, the benchmark and tracking error belong to Treynor and the information ratio.",
            },
            {
              kind: "numeric",
              id: "am-performance-1-7",
              prompt:
                "A fund's Sharpe ratio measured on monthly data is 0.3. What is its annualised Sharpe ratio? Answer to two decimals.",
              answer: 1.04,
              tolerance: 0.02,
              aside: "Annual Sharpe = monthly Sharpe x sqrt(12); sqrt(12) approx 3.46",
              explanation:
                "0.3 x 3.46 = 1.04. Mean excess return grows with the number of months while standard deviation grows with its square root, so the ratio scales by sqrt(12).",
            },
            {
              kind: "truefalse",
              id: "am-performance-1-8",
              prompt:
                "Selling far out-of-the-money options can inflate a Sharpe ratio for a while, because steady premiums hide a rare large loss.",
              answer: true,
              explanation:
                "Until the loss arrives, returns look smooth and the ratio looks excellent. Sharpe assumes roughly normal returns and is fooled by hidden left tails.",
            },
            {
              kind: "choice",
              id: "am-performance-1-9",
              prompt: "Why is a negative Sharpe ratio hard to interpret?",
              options: [
                "Adding volatility makes it less negative, so a riskier fund can look better",
                "Negative returns are impossible for a fund",
                "The risk-free rate can never exceed a portfolio's return",
              ],
              answer: 0,
              explanation:
                "With a negative numerator, a bigger denominator moves the ratio toward zero, so of two losing funds the more volatile one scores higher. Ranking by Sharpe breaks down.",
            },
            {
              kind: "numeric",
              id: "am-performance-1-10",
              prompt:
                "A fund has a Sharpe ratio of 0.75, a return of 10% and the risk-free rate is 4%. What is its standard deviation in %?",
              answer: 8,
              unit: "%",
              aside: "Sharpe = (Rp - Rf) / sp",
              explanation: "Rearrange: sp = (0.10 - 0.04) / 0.75 = 0.06 / 0.75 = 0.08, so 8%.",
            },
          ],
        },
        {
          id: "am-performance-2",
          title: "Treynor and the information ratio",
          teach:
            "Sharpe divides by total risk. Two cousins change the denominator. The Treynor ratio divides excess return by beta: T = (Rp - Rf) / beta, excess return per unit of systematic risk. It suits a well-diversified portfolio, and like Jensen's alpha it judges a fund on systematic risk alone: Treynor equals alpha / beta plus the market risk premium, so it rewards alpha per unit of beta. The information ratio changes the numerator too: IR = (Rp - Rb) / tracking error, where Rb is the benchmark return, Rp - Rb is the active return, and tracking error is the standard deviation of that active return. It measures how consistently a manager beats the benchmark per unit of risk taken by deviating from it. A 12% portfolio with Rf 4%, beta 1.2, a 10% benchmark and 4% tracking error has Treynor 0.08 / 1.2 = 0.067 and IR 0.02 / 0.04 = 0.50.",
          keyPoints: [
            "Treynor = (Rp - Rf) / beta: excess return per unit of systematic risk.",
            "Information ratio = active return / tracking error; active return is Rp minus the benchmark, not minus Rf.",
            "Tracking error is the standard deviation of active return.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "am-performance-2-1",
              prompt: "The information ratio divides active return by ___.",
              options: [
                "tracking error",
                "beta",
                "standard deviation of returns",
                "the risk-free rate",
              ],
              answer: 0,
              explanation:
                "Tracking error, the standard deviation of the active return, is the risk of deviating from the benchmark. Beta is Treynor's denominator.",
            },
            {
              kind: "numeric",
              id: "am-performance-2-2",
              prompt:
                "Portfolio return 10%, risk-free rate 2%, beta 1.6. What is the Treynor ratio, with returns written as decimals? Answer to three decimals.",
              answer: 0.05,
              tolerance: 0.001,
              aside: "Treynor = (Rp - Rf) / beta",
              explanation:
                "(0.10 - 0.02) / 1.6 = 0.08 / 1.6 = 0.05. Excess return per unit of beta.",
            },
            {
              kind: "truefalse",
              id: "am-performance-2-3",
              prompt: "Active return is the portfolio return minus the risk-free rate.",
              answer: false,
              explanation:
                "Active return is the portfolio return minus the benchmark return. Return minus the risk-free rate is excess return, used in Sharpe and Treynor.",
            },
            {
              kind: "numeric",
              id: "am-performance-2-4",
              prompt:
                "Portfolio return 11%, benchmark return 8%, tracking error 6%. What is the information ratio? Answer to two decimals.",
              answer: 0.5,
              tolerance: 0.01,
              aside: "IR = (Rp - Rb) / tracking error",
              explanation:
                "Active return 11% - 8% = 3%; 3 / 6 = 0.50. The risk-free rate plays no part.",
            },
            {
              kind: "match",
              id: "am-performance-2-5",
              prompt: "Match each measure to its definition.",
              pairs: [
                ["Sharpe ratio", "Excess return over total risk"],
                ["Treynor ratio", "Excess return over beta"],
                ["Information ratio", "Active return over tracking error"],
                ["Tracking error", "Standard deviation of active return"],
              ],
              explanation:
                "The one-liner for interviews: Sharpe divides by total risk, Treynor by beta, the information ratio by tracking error; the first two subtract Rf, the third subtracts the benchmark.",
            },
            {
              kind: "choice",
              id: "am-performance-2-6",
              prompt:
                "A fund returned 9% while its benchmark returned 9%, with tracking error 5%. What is its information ratio?",
              options: [
                "Zero: there was no active return",
                "1.8, from 9 divided by 5",
                "It cannot be computed without the risk-free rate",
              ],
              answer: 0,
              explanation:
                "Active return is 9% - 9% = 0, so the ratio is 0 / 5 = 0. The manager took tracking risk and earned nothing for it.",
            },
            {
              kind: "numeric",
              id: "am-performance-2-7",
              prompt:
                "A manager has an information ratio of 0.4 and an active return of 2%. What is the tracking error in %?",
              answer: 5,
              unit: "%",
              aside: "IR = (Rp - Rb) / tracking error",
              explanation: "Tracking error = active return / IR = 2% / 0.4 = 5%.",
            },
            {
              kind: "truefalse",
              id: "am-performance-2-8",
              prompt:
                "The Treynor ratio and Jensen's alpha both judge a fund on its beta alone, so neither penalises the fund's idiosyncratic risk.",
              answer: true,
              explanation:
                "Both use systematic risk only, which is why they suit a fund held inside a diversified portfolio; it is Sharpe that counts idiosyncratic risk. Note they need not rank funds identically: Treynor is alpha / beta plus the market premium, so it ranks by alpha per unit of beta.",
            },
            {
              kind: "classify",
              id: "am-performance-2-9",
              prompt: "Does each measure use beta as its risk measure?",
              buckets: ["Beta", "Not beta"],
              items: [
                { text: "Treynor ratio", bucket: 0 },
                { text: "Jensen's alpha", bucket: 0 },
                { text: "Sharpe ratio", bucket: 1 },
                { text: "Information ratio", bucket: 1 },
              ],
              explanation:
                "Treynor and alpha are the beta-based pair. Sharpe uses total standard deviation and the information ratio uses tracking error.",
            },
            {
              kind: "choice",
              id: "am-performance-2-10",
              prompt:
                "Rf is 3%. P returned 11% with beta 1.0 and standard deviation 12%. Q returned 15% with beta 2.0 and standard deviation 20%. Which ranks higher on Treynor, and which on Sharpe?",
              options: [
                "P on both: Treynor 0.08 vs 0.06 and Sharpe 0.67 vs 0.60",
                "Q on both, because it returned more",
                "P on Sharpe but Q on Treynor",
              ],
              answer: 0,
              explanation:
                "P: Treynor 0.08 / 1.0 = 0.08, Sharpe 0.08 / 0.12 = 0.67. Q: Treynor 0.12 / 2.0 = 0.06, Sharpe 0.12 / 0.20 = 0.60. Q's extra return did not cover its extra risk on either measure.",
            },
          ],
        },
        {
          id: "am-performance-3",
          title: "Sortino and choosing the right ratio",
          teach:
            "The Sortino ratio penalises only downside risk: Sortino = (R - T) / DR, where T is the target (minimum acceptable) return and DR is the downside deviation, computed from only the returns that fall below T. A 12% return against a 5% target with 10% downside deviation gives (0.12 - 0.05) / 0.10 = 0.70. Two differences from Sharpe: a target rather than the risk-free rate, and downside deviation rather than total standard deviation. Choosing the ratio is the interview question. Judging an investor's entire portfolio: Sharpe, since total risk is what they bear. Judging one well-diversified fund inside a bigger portfolio: Treynor or alpha, since only beta adds to the whole. Judging a manager against the benchmark they are paid to beat: the information ratio. Judging a strategy with skewed returns: Sortino.",
          keyPoints: [
            "Sortino = (R - T) / downside deviation; only returns below the target count as risk.",
            "Sharpe for a whole portfolio, Treynor or alpha for a diversified fund within one, IR for benchmark-relative mandates.",
            "Sharpe and Treynor subtract Rf; IR subtracts the benchmark; Sortino subtracts a target.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "am-performance-3-1",
              prompt: "The Sortino ratio divides return above a target by the ___ deviation.",
              options: ["downside", "standard", "upside", "average"],
              answer: 0,
              explanation:
                "Downside deviation uses only the returns below the target. Standard deviation, which Sharpe uses, counts swings in both directions.",
            },
            {
              kind: "numeric",
              id: "am-performance-3-2",
              prompt:
                "Return 10%, target return 4%, downside deviation 8%. What is the Sortino ratio? Answer to two decimals.",
              answer: 0.75,
              tolerance: 0.01,
              aside: "Sortino = (R - T) / DR",
              explanation: "(0.10 - 0.04) / 0.08 = 0.06 / 0.08 = 0.75.",
            },
            {
              kind: "truefalse",
              id: "am-performance-3-3",
              prompt:
                "The Sortino ratio treats a large upside month as risk in the same way as a large downside month.",
              answer: false,
              explanation:
                "That is Sharpe's weakness. Sortino's downside deviation ignores returns above the target, so a big winning month adds no risk.",
            },
            {
              kind: "match",
              id: "am-performance-3-4",
              prompt: "Match each ratio to what it subtracts and what it divides by.",
              pairs: [
                ["Sharpe ratio", "Subtracts Rf, divides by total risk"],
                ["Treynor ratio", "Subtracts Rf, divides by beta"],
                ["Information ratio", "Subtracts the benchmark, divides by tracking error"],
                ["Sortino ratio", "Subtracts a target, divides by downside deviation"],
              ],
              explanation:
                "Numerator and denominator are the whole story: who you measure against, and which risk you count.",
            },
            {
              kind: "choice",
              id: "am-performance-3-5",
              prompt:
                "A pension trustee wants to judge the risk-adjusted return of the whole portfolio. Which ratio?",
              options: [
                "Sharpe, because total risk is what the trustee bears",
                "Treynor, because only beta matters",
                "Information ratio, because it ignores the risk-free rate",
              ],
              answer: 0,
              explanation:
                "For an entire portfolio there is nothing else to diversify against, so every unit of standard deviation is felt. Treynor would ignore the idiosyncratic risk that is still there.",
            },
            {
              kind: "numeric",
              id: "am-performance-3-6",
              prompt:
                "Portfolio return 14%, risk-free rate 4%, standard deviation 20%. What is the Sharpe ratio? Answer to two decimals.",
              answer: 0.5,
              tolerance: 0.01,
              explanation: "(0.14 - 0.04) / 0.20 = 0.10 / 0.20 = 0.50.",
            },
            {
              kind: "choice",
              id: "am-performance-3-7",
              prompt:
                "A fund is one small sleeve of a large, well-diversified portfolio. Which measure best judges its contribution?",
              options: [
                "Treynor or Jensen's alpha, since only its systematic risk adds to the whole",
                "Sharpe, since its idiosyncratic risk matters most",
                "Sortino, since it ignores beta",
              ],
              answer: 0,
              explanation:
                "The sleeve's idiosyncratic risk is diversified away by the rest of the portfolio, so only its beta matters, and the beta-based measures are the fair ones.",
            },
            {
              kind: "numeric",
              id: "am-performance-3-8",
              prompt:
                "A fund returned 7% against a benchmark that returned 9%, with tracking error 4%. What is its information ratio, negative if it lagged? Answer to two decimals.",
              answer: -0.5,
              tolerance: 0.01,
              aside: "IR = (Rp - Rb) / tracking error",
              explanation:
                "Active return 7% - 9% = -2%; -2 / 4 = -0.50. The manager deviated from the benchmark and lost by doing so.",
            },
            {
              kind: "classify",
              id: "am-performance-3-9",
              prompt: "What does each ratio subtract in its numerator?",
              buckets: ["Minus Rf", "Minus something else"],
              items: [
                { text: "Sharpe ratio", bucket: 0 },
                { text: "Treynor ratio", bucket: 0 },
                { text: "Information ratio", bucket: 1 },
                { text: "Sortino ratio", bucket: 1 },
              ],
              explanation:
                "Sharpe and Treynor use excess return over the risk-free rate. The information ratio subtracts the benchmark and Sortino subtracts the investor's target return.",
            },
            {
              kind: "truefalse",
              id: "am-performance-3-10",
              prompt:
                "Two funds with the same Sharpe ratio can have different Sortino ratios if their losses are distributed differently.",
              answer: true,
              explanation:
                "Sharpe sees only total standard deviation. If one fund's volatility is mostly upside and the other's mostly downside, Sortino separates them.",
            },
            {
              kind: "numeric",
              id: "am-performance-3-11",
              prompt:
                "A fund returned 13% with beta 1.5. Rf was 3%. What is its Treynor ratio, with returns as decimals? Answer to three decimals.",
              answer: 0.067,
              tolerance: 0.002,
              aside: "Treynor = (Rp - Rf) / beta",
              explanation:
                "(0.13 - 0.03) / 1.5 = 0.10 / 1.5 = 0.0667. Beta, not standard deviation, is the denominator here.",
            },
          ],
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
          teach:
            "A fund pools investors' money into one portfolio. Its net asset value (NAV) per share is the holdings less liabilities, divided by the shares in issue. Three wrappers differ in how you deal. An open-end mutual fund issues and redeems shares once a day at NAV, so it can never trade below NAV. An ETF (exchange-traded fund) trades on an exchange all day at a price that stays close to NAV. A closed-end fund issues a fixed number of shares at launch and then trades on an exchange; with no redemption at NAV its price can sit at a premium or, more often, a discount, and gaps of 10% to 20% are possible. UCITS is the EU framework under which both mutual funds and ETFs are sold across Europe. Passive funds replicate an index; active funds hold what a manager picks.",
          keyPoints: [
            "NAV per share = (assets minus liabilities) / shares in issue.",
            "Open-end funds deal once a day at NAV; ETFs and closed-end funds trade on exchange all day.",
            "Closed-end funds have a fixed share count, so their price can drift to a discount or premium to NAV.",
            "UCITS is the EU wrapper; passive replicates an index, active picks holdings.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "am-funds-1-1",
              prompt:
                "A fund's ___ per share is its assets minus liabilities, divided by the number of shares in issue.",
              options: ["NAV", "TER", "P/E", "alpha"],
              answer: 0,
              explanation:
                "Net asset value is what each share is worth on the fund's own books. TER is the cost ratio, a different number.",
            },
            {
              kind: "numeric",
              id: "am-funds-1-2",
              prompt:
                "A fund holds assets worth 520m, has liabilities of 20m and 100m shares in issue. What is its NAV per share?",
              answer: 5,
              aside: "NAV per share = (assets - liabilities) / shares",
              explanation: "(520 - 20) / 100 = 500 / 100 = 5.00 per share.",
            },
            {
              kind: "truefalse",
              id: "am-funds-1-3",
              prompt: "An open-end mutual fund's shares can trade at a 15% discount to NAV.",
              answer: false,
              explanation:
                "Open-end funds issue and redeem at NAV, so there is no market price to drift away from it. Discounts belong to closed-end funds.",
            },
            {
              kind: "match",
              id: "am-funds-1-4",
              prompt: "Match each fund wrapper to how it works.",
              pairs: [
                ["Open-end mutual fund", "Bought and redeemed once a day at NAV"],
                ["ETF", "Trades on exchange all day, price near NAV"],
                ["Closed-end fund", "Fixed share count; price can drift from NAV"],
                ["UCITS", "The EU framework for funds sold across Europe"],
              ],
              explanation:
                "Dealing once a day at NAV, dealing all day near NAV, or dealing all day at whatever the market pays: that is the difference between the three. UCITS is the regulatory wrapper, not a fund type.",
            },
            {
              kind: "choice",
              id: "am-funds-1-5",
              prompt: "Why can a closed-end fund trade at a discount to NAV?",
              options: [
                "It has a fixed number of shares and no mechanism to redeem or create at NAV",
                "The exchange sets its price below NAV by rule",
                "Its holdings are always worth less than reported",
              ],
              answer: 0,
              explanation:
                "With nothing forcing the price back to NAV, supply and demand for the fixed shares set the price. Fees, illiquid holdings and retail ownership then push it below.",
            },
            {
              kind: "classify",
              id: "am-funds-1-6",
              prompt: "Is each fund active or passive?",
              buckets: ["Passive", "Active"],
              items: [
                { text: "Tracks the FTSE 100 by holding its members", bucket: 0 },
                { text: "A manager picks 40 stocks she thinks are cheap", bucket: 1 },
                { text: "An ETF replicating the S&P 500", bucket: 0 },
                { text: "An ETF whose manager rotates sectors on a view", bucket: 1 },
              ],
              explanation:
                "Passive means replicating an index; active means a manager chooses. The wrapper does not decide it: an ETF can be either.",
            },
            {
              kind: "numeric",
              id: "am-funds-1-7",
              prompt:
                "A closed-end fund has NAV per share of 10.00 and trades at 8.50. What is the discount to NAV in %?",
              answer: 15,
              unit: "%",
              aside: "Discount = (NAV - price) / NAV",
              explanation:
                "(10.00 - 8.50) / 10.00 = 1.50 / 10.00 = 15%. Discounts are quoted as a percentage of NAV.",
            },
            {
              kind: "truefalse",
              id: "am-funds-1-8",
              prompt: "Both a mutual fund and an ETF can be sold across Europe as UCITS funds.",
              answer: true,
              explanation:
                "UCITS is the EU framework, not a fund type. Mutual funds and ETFs can both qualify, and UCITS ETFs are the standard way Europeans buy index exposure.",
            },
            {
              kind: "choice",
              id: "am-funds-1-9",
              prompt: "When can an investor deal in an open-end mutual fund?",
              options: [
                "Once a day, at that day's NAV",
                "Continuously during market hours at the quoted price",
                "Only at launch, since the share count is fixed",
              ],
              answer: 0,
              explanation:
                "Open-end funds price once a day and transact at that NAV. Continuous trading describes ETFs; a fixed share count describes closed-end funds.",
            },
            {
              kind: "choice",
              id: "am-funds-1-10",
              prompt:
                "A closed-end fund holds illiquid loans valued generously in its NAV, charges high fees and is owned mostly by retail investors. What would you expect?",
              options: [
                "A discount to NAV, since each of those factors pushes the price below the stated NAV",
                "A premium to NAV, because illiquid assets command a premium",
                "A price exactly at NAV, as for any fund",
              ],
              answer: 0,
              explanation:
                "High fees, overstated illiquid holdings and noise-trader ownership are three of the standard explanations for closed-end discounts. Each one argues for paying less than NAV.",
            },
          ],
        },
        {
          id: "am-funds-2",
          title: "How ETFs stay close to NAV",
          teach:
            "An ETF's shares are created and destroyed in large blocks by authorised participants (APs), broker-dealers under contract with the fund. To create, an AP delivers a basket of the underlying securities and receives a creation unit, tens of thousands of shares (commonly 50,000). Redemption reverses it: hand back shares, receive the basket. That is the arbitrage that pins the price to NAV. If the ETF trades at a premium, the AP buys the cheap basket, creates new shares and sells them, adding supply until the premium closes. At a discount it buys ETF shares, redeems them for the basket and sells the basket. The AP is not paid by the ETF; it keeps the arbitrage profit. Because the exchange is in kind, the fund rarely sells holdings to meet redemptions, which is why ETFs are more tax-efficient than mutual funds.",
          keyPoints: [
            "Authorised participants create and redeem ETF shares in creation units against a basket of securities.",
            "AP arbitrage, not the exchange, keeps the ETF price close to NAV.",
            "Premium: create and sell. Discount: buy and redeem.",
            "In-kind creation and redemption is what makes ETFs tax-efficient.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "am-funds-2-1",
              prompt:
                "The broker-dealers allowed to create and redeem ETF shares directly with the fund are called ___.",
              options: ["authorised participants", "market makers", "custodians", "trustees"],
              answer: 0,
              explanation:
                "APs are under contract with the ETF to deal in creation units. Market makers quote prices on the exchange but do not necessarily create or redeem.",
            },
            {
              kind: "truefalse",
              id: "am-funds-2-2",
              prompt: "An ETF trades near NAV because the stock exchange fixes its price at NAV.",
              answer: false,
              explanation:
                "The exchange just matches buyers and sellers. It is AP arbitrage through creation and redemption that pulls the price back to NAV.",
            },
            {
              kind: "order",
              id: "am-funds-2-3",
              prompt:
                "An ETF is trading at a premium to NAV. Put the authorised participant's steps in order.",
              steps: [
                "Buy the basket of underlying securities",
                "Deliver the basket to the ETF for a creation unit",
                "Sell the new ETF shares on the exchange",
                "Extra supply pushes the price back toward NAV",
              ],
              explanation:
                "Buy what is cheap (the basket), turn it into what is dear (ETF shares), sell. The new shares add supply and the premium closes.",
            },
            {
              kind: "choice",
              id: "am-funds-2-4",
              prompt:
                "An ETF trades at a discount to NAV. What does the authorised participant do?",
              options: [
                "Buy ETF shares, redeem them for the basket, sell the basket",
                "Buy the basket, create ETF shares, sell them",
                "Nothing; discounts are permanent for ETFs",
              ],
              answer: 0,
              explanation:
                "At a discount the ETF shares are the cheap thing, so the AP buys them, hands them back for the more valuable basket and sells that. Creating would make a discount worse.",
            },
            {
              kind: "classify",
              id: "am-funds-2-5",
              prompt: "Does each item describe creation or redemption?",
              buckets: ["Creation", "Redemption"],
              items: [
                { text: "AP delivers securities, receives ETF shares", bucket: 0 },
                { text: "AP returns ETF shares, receives securities", bucket: 1 },
                { text: "Used when the ETF trades at a premium", bucket: 0 },
                { text: "Used when the ETF trades at a discount", bucket: 1 },
                { text: "Reduces the number of ETF shares outstanding", bucket: 1 },
              ],
              explanation:
                "Creation adds shares and is the premium response; redemption removes shares and is the discount response.",
            },
            {
              kind: "truefalse",
              id: "am-funds-2-6",
              prompt:
                "Authorised participants receive no payment from the ETF or its sponsor; their reward is the arbitrage profit.",
              answer: true,
              explanation:
                "APs are under contract to create and redeem but earn only what the arbitrage yields, and they generally bear the trading costs of doing it.",
            },
            {
              kind: "choice",
              id: "am-funds-2-7",
              prompt: "Why are ETFs usually more tax-efficient than mutual funds?",
              options: [
                "Redemptions are met in kind, so the fund rarely sells holdings and realises gains",
                "ETFs are exempt from capital gains tax by law",
                "ETFs never pay dividends",
              ],
              answer: 0,
              explanation:
                "A mutual fund facing redemptions sells securities and passes realised gains to all holders. An ETF hands securities to the AP instead, so no taxable sale happens inside the fund.",
            },
            {
              kind: "numeric",
              id: "am-funds-2-8",
              prompt:
                "An ETF has NAV of 100 per share and trades at 101. What is the premium to NAV in %?",
              answer: 1,
              unit: "%",
              aside: "Premium = (price - NAV) / NAV",
              explanation:
                "(101 - 100) / 100 = 1%. A gap this size invites an AP to create shares and sell them.",
            },
            {
              kind: "choice",
              id: "am-funds-2-9",
              prompt: "Roughly how large is an ETF creation unit?",
              options: [
                "Tens of thousands of shares, commonly 50,000",
                "A single share",
                "Exactly one million shares",
              ],
              answer: 0,
              explanation:
                "Creation units are large blocks, with sources quoting ranges from 25,000 to 200,000 and 50,000 as typical. Only APs deal in them; everyone else trades single shares on the exchange.",
            },
            {
              kind: "choice",
              id: "am-funds-2-10",
              prompt:
                "A closed-end fund and an ETF hold the same stocks. Why can the closed-end fund sit at a 15% discount while the ETF stays within basis points of NAV?",
              options: [
                "Only the ETF has creation and redemption to arbitrage its price back to NAV",
                "The ETF holds more cash",
                "Closed-end funds are not allowed to trade on an exchange",
              ],
              answer: 0,
              explanation:
                "Same holdings, different plumbing. The ETF's APs can profit from any gap and close it; the closed-end fund's fixed share count leaves no one able to do so.",
            },
          ],
        },
        {
          id: "am-funds-3",
          title: "Hedge fund fees: 2 and 20",
          teach:
            "The textbook hedge fund charges 2 and 20: a 2% management fee on net assets, plus a 20% performance fee on profits. A $100m fund returns 10% gross. Management fee: 2% x $100m = $2m. Profit after it: $110m - $100m - $2m = $8m. Performance fee: 20% x $8m = $1.6m. Investors keep $6.4m, or 6.4%. The management fee is due even in a losing year. Two protections limit the performance fee. A high-water mark charges it only on profits above the fund's previous peak, so a manager who loses 20% then recovers it earns nothing until the old high is passed. A hurdle rate is a minimum return: a hard hurdle charges only on the return above the hurdle; a soft hurdle, once cleared, charges on the whole return. Real fees are lower today.",
          keyPoints: [
            "Management fee is a percentage of assets; performance fee is a percentage of profits.",
            "High-water mark: performance fees only on gains above the previous peak.",
            "Hard hurdle: fee only on the return above the hurdle. Soft hurdle: fee on everything once cleared.",
            "Teaching order: management fee first, then 20% of what is left.",
          ],
          exercises: [
            {
              kind: "choice",
              id: "am-funds-3-1",
              prompt: "In a 2 and 20 structure, the 20 is a 20% fee on what?",
              options: ["The fund's profits", "The fund's net assets", "The management fee"],
              answer: 0,
              explanation:
                "The performance fee is a share of profits. The 2% management fee is the one charged on assets.",
            },
            {
              kind: "numeric",
              id: "am-funds-3-2",
              prompt:
                "A hedge fund manages $250m and charges a 2% management fee. What is the annual management fee in $m?",
              answer: 5,
              unit: "m",
              explanation:
                "2% x 250 = 5. It is charged on assets, so it is earned even in a losing year.",
            },
            {
              kind: "truefalse",
              id: "am-funds-3-3",
              prompt: "A high-water mark and a hurdle rate are the same thing.",
              answer: false,
              explanation:
                "A high-water mark looks backward at the fund's previous peak; a hurdle is a minimum return for the year. A fund can have one, both or neither.",
            },
            {
              kind: "numeric",
              id: "am-funds-3-4",
              prompt:
                "A $100m fund returns 15% gross with 2 and 20 fees and no hurdle. Taking the management fee first, what is the performance fee in $m? Answer to one decimal.",
              answer: 2.6,
              tolerance: 0.01,
              unit: "m",
              aside: "Management fee first; performance fee on the profit after it",
              explanation:
                "Gross profit $15m. Management fee 2% x $100m = $2m. Profit after it: $13m. Performance fee 20% x $13m = $2.6m. Investors net $10.4m.",
            },
            {
              kind: "fill",
              id: "am-funds-3-5",
              prompt:
                "A ___ means performance fees are charged only on profits above the fund's previous peak value.",
              options: ["high-water mark", "hard hurdle", "soft hurdle", "management fee"],
              answer: 0,
              explanation:
                "The high-water mark stops a manager being paid twice for the same gain after a drawdown. Hurdles set a minimum return, not a reference peak.",
            },
            {
              kind: "numeric",
              id: "am-funds-3-6",
              prompt:
                "A $100m fund has a 5% hard hurdle and a 20% performance fee, and returns 12%. Ignoring the management fee, what is the performance fee in $m? Answer to one decimal.",
              answer: 1.4,
              tolerance: 0.01,
              unit: "m",
              explanation:
                "A hard hurdle charges only on the return above 5%: 12% - 5% = 7%, which is $7m. 20% x $7m = $1.4m. A soft hurdle would have charged on the full $12m.",
            },
            {
              kind: "classify",
              id: "am-funds-3-7",
              prompt: "Does each statement describe a hard hurdle or a soft hurdle?",
              buckets: ["Hard hurdle", "Soft hurdle"],
              items: [
                { text: "Fee charged only on the return above the hurdle", bucket: 0 },
                { text: "Once cleared, fee charged on the whole return", bucket: 1 },
                { text: "5% hurdle and 15% return: fee on 10%", bucket: 0 },
                { text: "5% hurdle and 15% return: fee on 15%", bucket: 1 },
              ],
              explanation:
                "Hard means the hurdle is excluded from the fee base; soft means it is only a gate. Investors prefer hard hurdles.",
            },
            {
              kind: "choice",
              id: "am-funds-3-8",
              prompt:
                "A fund fell 20% last year and rose 25% this year, finishing exactly at its previous peak. With a high-water mark, this year's performance fee is:",
              options: [
                "Zero, because the fund has only just regained its previous high",
                "20% of this year's 25% gain",
                "20% of the 5% net gain over the two years",
              ],
              answer: 0,
              explanation:
                "0.8 x 1.25 = 1.0, so the fund is back where it started and no new profit has been made above the mark. Fees resume only on gains beyond it.",
            },
            {
              kind: "numeric",
              id: "am-funds-3-9",
              prompt:
                "A $200m fund returns 8% gross with 2 and 20 fees and no hurdle. Taking the management fee first, what is the investors' net return in %? Answer to one decimal.",
              answer: 4.8,
              tolerance: 0.05,
              unit: "%",
              aside: "Management fee first; performance fee on the profit after it",
              explanation:
                "Gross profit $16m. Management fee 2% x $200m = $4m, leaving $12m. Performance fee 20% x $12m = $2.4m. Net to investors $16m - $4m - $2.4m = $9.6m, which is 9.6 / 200 = 4.8%.",
            },
            {
              kind: "truefalse",
              id: "am-funds-3-10",
              prompt: "The management fee is paid even in a year when the fund loses money.",
              answer: true,
              explanation:
                "It is a percentage of assets, not profits. Only the performance fee depends on making money.",
            },
            {
              kind: "numeric",
              id: "am-funds-3-11",
              prompt:
                "A $100m fund has a 4% soft hurdle and a 20% performance fee, and returns 10%. Ignoring the management fee, what is the performance fee in $m?",
              answer: 2,
              unit: "m",
              explanation:
                "The hurdle is cleared (10% > 4%), and because it is soft the fee applies to the whole $10m profit: 20% x $10m = $2m. A hard hurdle would have given 20% x $6m = $1.2m.",
            },
          ],
        },
        {
          id: "am-funds-4",
          title: "The cost of a fund: TER and active versus passive",
          teach:
            "The management fee is only part of what a fund costs. The total expense ratio (TER) is the fund's total annual costs (management charge plus registration, audit, legal and custodian fees) divided by its average assets. It excludes the transaction costs of trading the portfolio, but it is still a better measure of the drag on returns than the headline management fee. Costs compound against you: a fund earning 7% gross with a 1.5% TER nets about 5.5%, and over decades that gap is large. A passive fund replicates an index cheaply and accepts the market return; an active fund pays a manager to try to beat it, charges more, and adds value only if its alpha after fees is positive. Most active managers lag their benchmark after costs, which is why passive has grown.",
          keyPoints: [
            "TER = total annual costs / average assets; it includes admin fees but excludes trading costs.",
            "Net return approx gross return minus TER; costs compound.",
            "Active management is worth paying for only if alpha after fees is positive.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "am-funds-4-1",
              prompt:
                "The ___ captures the management charge plus audit, legal, custody and registration costs as a percentage of assets.",
              options: ["total expense ratio", "performance fee", "high-water mark", "NAV"],
              answer: 0,
              explanation:
                "The TER rolls the running costs into one percentage. The performance fee is separate and depends on profits.",
            },
            {
              kind: "truefalse",
              id: "am-funds-4-2",
              prompt:
                "The TER excludes the brokerage costs of trading the portfolio, so a high-turnover fund costs more than its TER suggests.",
              answer: true,
              explanation:
                "Transaction costs sit outside the TER, which covers the management charge and the administrative fees. The more a fund trades, the bigger the hidden extra.",
            },
            {
              kind: "numeric",
              id: "am-funds-4-3",
              prompt:
                "A fund's total annual costs are 3m and its average assets over the year were 400m. What is its TER in %? Answer to two decimals.",
              answer: 0.75,
              tolerance: 0.01,
              unit: "%",
              aside: "TER = total annual costs / average assets",
              explanation: "3 / 400 = 0.0075 = 0.75%.",
            },
            {
              kind: "choice",
              id: "am-funds-4-4",
              prompt: "Which is the better guide to a fund's drag on performance?",
              options: [
                "The TER, since it counts more of the costs than the management fee alone",
                "The management fee, since it is the largest single cost",
                "The performance fee, since it is charged on profits",
              ],
              answer: 0,
              explanation:
                "Two funds with the same 0.75% management fee can have very different TERs once audit, custody and legal costs are added. The TER is what actually leaves the fund.",
            },
            {
              kind: "numeric",
              id: "am-funds-4-5",
              prompt:
                "A fund earns 8% gross and has a TER of 1.2%. Roughly what is the net return in %? Answer to one decimal.",
              answer: 6.8,
              tolerance: 0.05,
              unit: "%",
              explanation:
                "8% - 1.2% = 6.8%. Over 20 years that 1.2 point gap compounds into a large difference in final wealth.",
            },
            {
              kind: "classify",
              id: "am-funds-4-6",
              prompt: "Does each statement describe active or passive management?",
              buckets: ["Active", "Passive"],
              items: [
                { text: "Aims to replicate the index return at low cost", bucket: 1 },
                { text: "Charges more to try to beat the index", bucket: 0 },
                { text: "Holds stocks in index weights", bucket: 1 },
                { text: "Adds value only if alpha after fees is positive", bucket: 0 },
              ],
              explanation:
                "Passive accepts the market return and minimises cost; active pays for the chance of alpha, which must exceed the extra cost to be worth it.",
            },
            {
              kind: "numeric",
              id: "am-funds-4-7",
              prompt:
                "An active fund earns 9% gross with a 1.5% TER. An index fund earns 8% gross with a 0.1% TER. By how many percentage points does the index fund beat the active fund net of costs? Answer to one decimal.",
              answer: 0.4,
              tolerance: 0.01,
              explanation:
                "Active nets 9 - 1.5 = 7.5%; the index fund nets 8 - 0.1 = 7.9%. The active fund's 1 point of gross outperformance was more than eaten by its 1.4 point cost gap.",
            },
            {
              kind: "choice",
              id: "am-funds-4-8",
              prompt:
                "An investor wants intraday dealing, low cost and plain index exposure. Which wrapper fits?",
              options: ["A passive ETF", "An open-end active mutual fund", "A hedge fund"],
              answer: 0,
              explanation:
                "Intraday dealing rules out the once-a-day mutual fund; low cost and index exposure rule out active management and hedge fund fees.",
            },
            {
              kind: "truefalse",
              id: "am-funds-4-9",
              prompt:
                "An active manager with gross alpha of 1% and a TER 1.2 points higher than the index fund has added value for investors.",
              answer: false,
              explanation:
                "Net of the extra cost the alpha is 1 - 1.2 = -0.2%. Alpha only counts after fees.",
            },
            {
              kind: "numeric",
              id: "am-funds-4-10",
              prompt:
                "100 is invested for 2 years. The fund earns 6% gross each year and a 1% TER is deducted each year, so it nets 5% a year. What is the final value? Answer to two decimals.",
              answer: 110.25,
              tolerance: 0.01,
              explanation:
                "100 x 1.05^2 = 110.25. Without the TER it would have been 100 x 1.06^2 = 112.36, so the fund's costs took 2.11 over two years, more than two lots of 1.",
            },
          ],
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
          teach:
            "Hedge funds are grouped by what they bet on. Long/short equity is directional: long the stocks the manager likes, hedged with short sales or index options, so it still carries some market exposure. Market neutral (often used as a synonym for relative value) offsets that exposure, pairing longs and shorts within the same sector or size bucket so that only the relative call matters. Global macro takes large directional positions in equities, bonds and currencies on expected economic events. Event-driven funds profit from mispricing around mergers, restructurings and bankruptcies, with subtypes merger (risk) arbitrage, distressed and special situations. In an interview, naming a strategy and one trade that fits it shows you understand the fund you are applying to.",
          keyPoints: [
            "Long/short keeps some market exposure; market neutral removes it.",
            "Global macro bets on economic events across asset classes.",
            "Event-driven trades mergers, restructurings and bankruptcies.",
          ],
          exercises: [
            {
              kind: "match",
              id: "am-styles-1-1",
              prompt: "Match each hedge fund strategy to its description.",
              pairs: [
                ["Long/short equity", "Longs hedged with shorts, still directional"],
                ["Market neutral", "Offsets market exposure; relative bets only"],
                ["Global macro", "Big directional bets on economies across assets"],
                ["Event-driven", "Profits from mergers, restructurings, bankruptcies"],
              ],
              explanation:
                "The dividing lines are how much market exposure the fund keeps and what kind of event it trades. Long/short keeps some, market neutral none, macro bets on economies, event-driven on corporate events.",
            },
            {
              kind: "fill",
              id: "am-styles-1-2",
              prompt: "Merger arbitrage is a subtype of ___ investing.",
              options: ["event-driven", "global macro", "market neutral", "passive"],
              answer: 0,
              explanation:
                "A merger is a corporate event, so trading the spread between the target's price and the offer is event-driven. Distressed and special situations are the other subtypes.",
            },
            {
              kind: "truefalse",
              id: "am-styles-1-3",
              prompt:
                "A market neutral fund aims to profit whether the overall market rises or falls.",
              answer: true,
              explanation:
                "By matching longs and shorts it removes the market's direction from the outcome; what is left is the relative performance of the pairs.",
            },
            {
              kind: "classify",
              id: "am-styles-1-4",
              prompt: "Which strategy does each trade belong to?",
              buckets: ["Global macro", "Event-driven"],
              items: [
                { text: "Short a currency expecting a rate cut", bucket: 0 },
                { text: "Buy a target after a takeover bid is announced", bucket: 1 },
                { text: "Go long government bonds ahead of a recession", bucket: 0 },
                { text: "Buy the debt of a bankrupt retailer", bucket: 1 },
              ],
              explanation:
                "Bets on rates, currencies and the economy are macro; bets on a takeover or a bankruptcy are event-driven (merger arbitrage and distressed).",
            },
            {
              kind: "choice",
              id: "am-styles-1-5",
              prompt:
                "A fund is long one bank it likes and short another bank of similar size against it. Which style is this?",
              options: ["Market neutral", "Global macro", "Event-driven"],
              answer: 0,
              explanation:
                "Long and short within the same sector and size bucket cancels the market and sector exposure, leaving only the relative call. That is the textbook market neutral pair.",
            },
            {
              kind: "choice",
              id: "am-styles-1-6",
              prompt:
                "Which strategy would you expect to carry the most exposure to the direction of the stock market?",
              options: [
                "Long/short equity, which hedges only part of its longs",
                "Market neutral",
                "Merger arbitrage",
              ],
              answer: 0,
              explanation:
                "Long/short equity is directional by design: its shorts hedge some but not all of its longs. Market neutral removes direction and merger arbitrage depends on deals closing, not on the index.",
            },
            {
              kind: "truefalse",
              id: "am-styles-1-7",
              prompt: "Global macro funds confine themselves to equities.",
              answer: false,
              explanation:
                "Macro funds trade equities, bonds and currencies, taking whichever instrument best expresses a view on an economic event.",
            },
            {
              kind: "choice",
              id: "am-styles-1-8",
              prompt: "What should a market neutral fund's beta to the market be, roughly?",
              options: ["Zero", "One", "Two"],
              answer: 0,
              explanation:
                "Offsetting market exposure means a beta near zero, so CAPM would require only about the risk-free rate from it. Any return above that is alpha, which is the point.",
            },
            {
              kind: "order",
              id: "am-styles-1-9",
              prompt: "Put the stages of a merger arbitrage trade in order.",
              steps: [
                "A takeover is announced at a premium to the market price",
                "The target trades below the offer price",
                "The fund buys the target (and may short the acquirer)",
                "The deal closes and the spread is earned",
              ],
              explanation:
                "The target trades below the offer because the deal might fail; the fund is paid the spread for bearing that risk until closing. If the deal breaks, the spread blows out against it.",
            },
          ],
        },
        {
          id: "am-styles-2",
          title: "Factors and Fama-French",
          teach:
            "Some groups of stocks have beaten CAPM for decades. Value stocks (cheap on P/E, P/B, P/S or dividend yield), small caps (size), recent winners (momentum), highly profitable firms (quality) and low-volatility stocks have each shown a premium. Fama and French captured the first two in their 1993 three-factor model: r = Rf + beta x (Rm - Rf) + bs x SMB + bv x HML + alpha. SMB (small minus big) is the return of small-cap portfolios minus big-cap; HML (high minus low) is high book-to-market (value) minus low (growth). Their 2015 five-factor model adds RMW (robust minus weak profitability) and CMA (conservative minus aggressive investment). Carhart (1997) added momentum (MOM). Growth versus value is the oldest style split, and the value premium is explained either as compensation for risk or as the market overreacting to weak fundamentals.",
          keyPoints: [
            "Factors: value, size, momentum, quality (profitability), low volatility.",
            "Three-factor model (1993): market, SMB (size), HML (value). Five-factor (2015) adds RMW and CMA.",
            "HML is high minus low book-to-market, not price.",
            "Carhart (1997) added momentum.",
          ],
          exercises: [
            {
              kind: "match",
              id: "am-styles-2-1",
              prompt: "Match each factor abbreviation to what it is long minus short.",
              pairs: [
                ["SMB", "Small caps minus big caps"],
                ["HML", "High minus low book-to-market"],
                ["RMW", "Robust minus weak profitability"],
                ["CMA", "Conservative minus aggressive investment"],
                ["MOM", "Prior winners minus prior losers"],
              ],
              explanation:
                "Each factor is a long-short portfolio named by its two legs. SMB and HML are the 1993 pair, RMW and CMA the 2015 additions, MOM is Carhart's.",
            },
            {
              kind: "fill",
              id: "am-styles-2-2",
              prompt: "The H in HML stands for high ___.",
              options: ["book-to-market", "share price", "momentum", "dividend"],
              answer: 0,
              explanation:
                "HML sorts on book value divided by market value: high book-to-market stocks are the value leg. It has nothing to do with the price level.",
            },
            {
              kind: "truefalse",
              id: "am-styles-2-3",
              prompt:
                "The size factor says you should buy large caps, since they have historically outperformed.",
              answer: false,
              explanation:
                "SMB is small minus big: the historical premium went to small caps. Reading the factor backwards is a common trap.",
            },
            {
              kind: "choice",
              id: "am-styles-2-4",
              prompt: "Which factor did Carhart add to the three-factor model in 1997?",
              options: ["Momentum", "Quality", "Low volatility", "Value"],
              answer: 0,
              explanation:
                "Carhart's four-factor model is Fama-French plus MOM, long prior winners and short prior losers. Value was already there as HML.",
            },
            {
              kind: "classify",
              id: "am-styles-2-5",
              prompt: "Is each characteristic typical of a value stock or a growth stock?",
              buckets: ["Value", "Growth"],
              items: [
                { text: "Low P/E", bucket: 0 },
                { text: "High P/B", bucket: 1 },
                { text: "High dividend yield", bucket: 0 },
                { text: "Priced for rapid expansion", bucket: 1 },
                { text: "High book-to-market", bucket: 0 },
              ],
              explanation:
                "Value looks cheap on multiples and yields; growth trades on high multiples because the market expects expansion. High book-to-market is the same thing as low P/B.",
            },
            {
              kind: "choice",
              id: "am-styles-2-6",
              prompt:
                "Which model is written r = Rf + beta x (Rm - Rf) + bs x SMB + bv x HML + alpha?",
              options: [
                "The Fama-French three-factor model",
                "CAPM",
                "The Fama-French five-factor model",
                "The Carhart model",
              ],
              answer: 0,
              explanation:
                "Market, size and value make three factors. CAPM has only the market term; the five-factor model adds RMW and CMA; Carhart adds MOM.",
            },
            {
              kind: "truefalse",
              id: "am-styles-2-7",
              prompt:
                "Momentum is the factor usually flagged as lacking a clear risk-based explanation.",
              answer: true,
              explanation:
                "Value at least has a candidate story of compensation for risk. Momentum, buying recent winners and selling recent losers, has no agreed risk-based story, which is why it is the one singled out.",
            },
            {
              kind: "choice",
              id: "am-styles-2-8",
              prompt: "Two explanations are usually offered for the value premium. Which pair?",
              options: [
                "Compensation for risk, or the market overreacting to weak fundamentals",
                "Higher dividends, or lower taxes",
                "Index inclusion, or share buybacks",
              ],
              answer: 0,
              explanation:
                "Either cheap stocks are cheap because they are riskier, or investors extrapolate bad news too far and the price later corrects. Interviewers accept either, and like hearing both.",
            },
            {
              kind: "choice",
              id: "am-styles-2-9",
              prompt:
                "A stock has beta 1 and large positive loadings on both SMB and HML (bs and bv both well above zero). What is it most likely?",
              options: [
                "A small-cap value stock",
                "A large-cap growth stock",
                "A low-volatility utility",
              ],
              answer: 0,
              explanation:
                "A positive SMB loading means it behaves like small caps; a positive HML loading means it behaves like high book-to-market (value) stocks.",
            },
            {
              kind: "choice",
              id: "am-styles-2-10",
              prompt:
                "A fund shows 3% alpha against CAPM. Add SMB and HML to the regression and the alpha falls to zero. What does that tell you?",
              options: [
                "The excess return came from size and value exposure, not stock-picking skill",
                "The fund must have a negative beta",
                "The fund's true alpha is 3% plus the factor returns",
              ],
              answer: 0,
              explanation:
                "What CAPM called alpha was a tilt toward small and cheap stocks, which an investor could buy cheaply through a factor fund. Alpha is what is left after every factor you can get for free.",
            },
          ],
        },
        {
          id: "am-styles-3",
          title: "Market efficiency and investor biases",
          teach:
            "The efficient-market hypothesis (Fama, 1970) says prices already reflect information, in three forms by how much information. Weak form: prices reflect past prices and trading history, so technical analysis cannot beat the market. Semi-strong form: prices reflect all public information, so fundamental analysis of published data cannot either. Strong form: prices reflect public and private information, so even insiders cannot. Weak-form efficiency does not mean markets are inefficient; it is the mildest claim. Behavioural finance explains why prices still drift from fundamentals. Loss aversion: losses hurt roughly twice as much as equal gains, so investors hold losers and sell winners (the disposition effect). Overconfidence: overestimating forecast accuracy and taking too much risk. Confirmation bias: seeking evidence that agrees with you. Anchoring: fixating on a reference point such as the purchase price. Herding: following the crowd, which can inflate bubbles.",
          keyPoints: [
            "Weak form: past prices are in the price. Semi-strong: all public information. Strong: private information too.",
            "Each form rules out a method: technical analysis, fundamental analysis of public data, insider trading.",
            "Loss aversion, overconfidence, confirmation bias, anchoring and herding: one line each.",
          ],
          exercises: [
            {
              kind: "match",
              id: "am-styles-3-1",
              prompt:
                "Match each form of market efficiency to the information it says is in the price.",
              pairs: [
                ["Weak form", "Past prices and trading history"],
                ["Semi-strong form", "All publicly available information"],
                ["Strong form", "Public and private information"],
              ],
              explanation:
                "The forms nest: each includes the one before and adds more information. Weak is the smallest set, strong the largest.",
            },
            {
              kind: "truefalse",
              id: "am-styles-3-2",
              prompt: "Weak-form efficiency means markets are inefficient.",
              answer: false,
              explanation:
                "Weak form is the mildest claim of efficiency, not a claim of inefficiency: it says past prices alone cannot be used to beat the market.",
            },
            {
              kind: "choice",
              id: "am-styles-3-3",
              prompt:
                "If markets are semi-strong efficient, which activity cannot earn excess returns?",
              options: [
                "Fundamental analysis of published accounts",
                "Trading on a leaked earnings report",
                "Earning a premium for bearing systematic risk",
              ],
              answer: 0,
              explanation:
                "Public information, including accounts, is already in the price under semi-strong efficiency. Private information still works unless the market is strong-form efficient, and the market risk premium is a reward for risk, not an excess return.",
            },
            {
              kind: "match",
              id: "am-styles-3-4",
              prompt: "Match each bias to its one-line definition.",
              pairs: [
                ["Loss aversion", "Losses hurt about twice as much as equal gains"],
                ["Overconfidence", "Overestimating your own forecast accuracy"],
                ["Confirmation bias", "Seeking evidence that agrees with your view"],
                ["Anchoring", "Fixating on a reference point such as purchase price"],
                ["Herding", "Following the crowd rather than your own analysis"],
              ],
              explanation:
                "These five are the ones interviewers expect in one line each. The loss aversion coefficient of roughly 2 comes from prospect theory.",
            },
            {
              kind: "fill",
              id: "am-styles-3-5",
              prompt:
                "Holding on to losing stocks while selling winners early is the ___ effect, driven by loss aversion.",
              options: ["disposition", "momentum", "anchoring", "herding"],
              answer: 0,
              explanation:
                "Realising a loss hurts, so investors delay it; realising a gain feels good, so they take it early. That pattern is the disposition effect.",
            },
            {
              kind: "classify",
              id: "am-styles-3-6",
              prompt: "Which bias does each behaviour show?",
              buckets: ["Anchoring", "Herding"],
              items: [
                { text: "Refusing to sell below the price you paid", bucket: 0 },
                { text: "Buying a stock because everyone on the forum is", bucket: 1 },
                { text: "Judging a stock cheap because it once traded higher", bucket: 0 },
                { text: "Piling into tech funds during a bubble", bucket: 1 },
              ],
              explanation:
                "Anchoring fixes on a reference price that has no bearing on value; herding copies the crowd. Both are common in retail flows and both can inflate bubbles.",
            },
            {
              kind: "truefalse",
              id: "am-styles-3-7",
              prompt:
                "Under strong-form efficiency, even an insider trading on private information could not consistently beat the market.",
              answer: true,
              explanation:
                "Strong form says private information is already in the price. It is the hardest form to believe, which is why insider trading rules exist.",
            },
            {
              kind: "choice",
              id: "am-styles-3-8",
              prompt:
                "An investor reads only the articles that support her bullish view. Which bias is this?",
              options: ["Confirmation bias", "Loss aversion", "Overconfidence", "Herding"],
              answer: 0,
              explanation:
                "Seeking out agreeing evidence and ignoring the rest is confirmation bias. Overconfidence would be overrating her forecast; herding would be copying others.",
            },
            {
              kind: "choice",
              id: "am-styles-3-9",
              prompt:
                "Under which form of market efficiency would technical analysis (charting past prices) fail to beat the market?",
              options: [
                "All three, since even the weak form includes past prices",
                "Only the strong form",
                "Only the semi-strong form",
              ],
              answer: 0,
              explanation:
                "Past prices are the weak-form information set, and the stronger forms contain it. If charts worked, the market would not even be weak-form efficient.",
            },
            {
              kind: "truefalse",
              id: "am-styles-3-10",
              prompt: "The strong form is the mildest claim about market efficiency.",
              answer: false,
              explanation:
                "Strong form is the most demanding claim: it includes private information. Weak form is the mildest.",
            },
            {
              kind: "choice",
              id: "am-styles-3-11",
              prompt:
                "After a 20% drawdown a client wants to sell everything and buy back once things calm down. Which biases are at work, and what do you say?",
              options: [
                "Loss aversion and herding; revisit the plan and the cost of selling after a fall",
                "Overconfidence; agree and sell",
                "Anchoring; raise the equity weight",
              ],
              answer: 0,
              explanation:
                "The pain of the loss and the urge to do what everyone else is doing are the drivers. The adviser's job is to return to the long-term plan, which was built to survive drawdowns, and to show that selling now locks the loss in.",
            },
          ],
        },
        {
          id: "am-styles-4",
          title: "The business cycle and sector rotation",
          teach:
            "Allocators read the economy in four phases. Early cycle: recovery from recession, growth accelerating, easy policy, low inventories. Mid cycle: the longest phase, moderate growth, strong credit, healthy profits. Late cycle: overheating, above-trend inflation, restrictive policy, margins deteriorating and inventories building. Recession: activity contracts, profits fall, credit is scarce, policy eases. Fidelity's sector map follows. Early cycle favours financials (rate-sensitive), consumer discretionary, technology and industrials, as transport demand recovers first. Mid cycle sees energy, materials and industrials take over, with technology continuing. Late cycle favours energy and materials on commodity demand, plus staples and health care as defensives. Recession favours consumer staples, health care, utilities and telecoms. Economically sensitive assets do best early and worst in recession, when Treasuries do best.",
          keyPoints: [
            "Four phases: early (recovery), mid (longest), late (overheating), recession.",
            "Early: financials, discretionary, tech, industrials. Late: energy, materials. Recession: staples, health care, utilities, telecoms.",
            "Cyclical assets lead early and lag in recession; government bonds do best in recession.",
          ],
          exercises: [
            {
              kind: "order",
              id: "am-styles-4-1",
              prompt:
                "Put the four phases of the business cycle in order, starting from the recovery.",
              steps: [
                "Early cycle: recovery, growth accelerating",
                "Mid cycle: longest phase, moderate growth",
                "Late cycle: overheating, inflation above trend",
                "Recession: activity contracts, policy eases",
              ],
              explanation:
                "Recovery, expansion, overheating, contraction, and round again. Policy is easy at the start, restrictive late, and eases in recession.",
            },
            {
              kind: "match",
              id: "am-styles-4-2",
              prompt: "Match each phase to its description.",
              pairs: [
                ["Early cycle", "Recovery, easy policy, low inventories"],
                ["Mid cycle", "Longest phase, strong credit, healthy profits"],
                ["Late cycle", "Overheating, restrictive policy, margins fall"],
                ["Recession", "Profits fall, credit scarce, policy eases"],
              ],
              explanation:
                "Inventories, credit, policy and margins are the tells. Low inventories and easy policy say early; building inventories and restrictive policy say late.",
            },
            {
              kind: "classify",
              id: "am-styles-4-3",
              prompt: "Does each sector typically lead in the early cycle or in recession?",
              buckets: ["Early cycle", "Recession"],
              items: [
                { text: "Financials", bucket: 0 },
                { text: "Consumer staples", bucket: 1 },
                { text: "Utilities", bucket: 1 },
                { text: "Consumer discretionary", bucket: 0 },
                { text: "Industrials", bucket: 0 },
                { text: "Health care", bucket: 1 },
              ],
              explanation:
                "Rate-sensitive and cyclical sectors lead the recovery; defensives whose demand does not fall, staples, health care, utilities and telecoms, lead in recession.",
            },
            {
              kind: "truefalse",
              id: "am-styles-4-4",
              prompt: "Utilities typically lead in the early-cycle recovery.",
              answer: false,
              explanation:
                "Utilities are a recession leader, a defensive sector. Early-cycle leadership comes from financials, discretionary, technology and industrials.",
            },
            {
              kind: "fill",
              id: "am-styles-4-5",
              prompt:
                "Energy and materials lead in the ___ phase, when the economy overheats and inflation runs above trend.",
              options: ["late-cycle", "early-cycle", "recession", "mid-cycle"],
              answer: 0,
              explanation:
                "Commodity demand peaks as the expansion overheats, which is late cycle. Those same sectors suffer once recession cuts demand.",
            },
            {
              kind: "choice",
              id: "am-styles-4-6",
              prompt: "Which asset tends to perform best during a recession?",
              options: [
                "Government bonds (Treasuries)",
                "Consumer discretionary stocks",
                "Industrial commodities",
              ],
              answer: 0,
              explanation:
                "Falling growth and easing policy push yields down and bond prices up, while economically sensitive assets do worst. That is the allocator's case for holding duration.",
            },
            {
              kind: "choice",
              id: "am-styles-4-7",
              prompt: "Why do financials lead early in the cycle?",
              options: [
                "They are rate-sensitive and benefit as lending and credit recover",
                "Their profits are immune to the cycle",
                "They sell commodities whose demand peaks first",
              ],
              answer: 0,
              explanation:
                "Banks are interest-rate sensitive and credit demand turns up first in a recovery. Commodity demand peaks late, and no sector is immune.",
            },
            {
              kind: "truefalse",
              id: "am-styles-4-8",
              prompt: "Mid cycle is typically the longest of the four phases.",
              answer: true,
              explanation:
                "Moderate growth, strong credit and healthy profits can persist for years; the turning points either side are shorter.",
            },
            {
              kind: "choice",
              id: "am-styles-4-9",
              prompt:
                "Inventories are building, policy is restrictive and margins are deteriorating. Which phase?",
              options: ["Late cycle", "Early cycle", "Mid cycle", "Recession"],
              answer: 0,
              explanation:
                "All three are late-cycle signs: overheating has pushed the central bank to tighten, costs are squeezing margins and unsold stock is piling up. Recession is when activity actually contracts.",
            },
            {
              kind: "choice",
              id: "am-styles-4-10",
              prompt:
                "A manager rotates out of technology and consumer discretionary into staples and health care. Which transition is she positioning for?",
              options: [
                "Late cycle into recession",
                "Recession into early cycle",
                "Early into mid cycle",
              ],
              answer: 0,
              explanation:
                "She is selling early-cycle leaders and buying recession leaders, so she expects the cycle to turn down. The opposite rotation would signal a recovery call.",
            },
          ],
        },
        {
          id: "am-styles-5",
          title: "Inflation, regimes and allocator questions",
          teach:
            "Allocators map regimes to assets. Rising growth favours equities and credit; falling growth favours government bonds. Rising inflation favours commodities and inflation-linked bonds (TIPS, index-linked gilts) and hurts long nominal bonds. Falling real yields favour gold, because real yields are the opportunity cost of holding an asset that pays nothing; a stronger dollar and central bank buying also move it. Within equities, inflation hurts low-margin firms that cannot pass on costs, while staples, health care and utilities hold up. Two classic questions. The central bank cut but mortgage rates rose: the bank controls the overnight rate, while mortgages price off long yields, which embed expected future rates plus a term premium. Allocating for a client: start from constraints, liquidity needs, horizon and risk tolerance; an endowment has a longer horizon and more alternatives than a pension paying benefits now.",
          keyPoints: [
            "Growth up: equities and credit. Growth down: government bonds. Inflation up: commodities and linkers, not long nominal bonds.",
            "Gold responds to real yields (its opportunity cost), the dollar and central bank buying.",
            "The central bank sets the short rate; long yields are expected rates plus a term premium.",
            "Client allocation starts from constraints: liquidity, horizon, risk tolerance.",
          ],
          exercises: [
            {
              kind: "classify",
              id: "am-styles-5-1",
              prompt: "Which regime favours each asset?",
              buckets: ["Rising growth", "Rising inflation"],
              items: [
                { text: "Equities", bucket: 0 },
                { text: "Commodities", bucket: 1 },
                { text: "Inflation-linked bonds", bucket: 1 },
                { text: "Corporate credit", bucket: 0 },
              ],
              explanation:
                "Growth lifts profits and lowers defaults, so equities and credit gain. Inflation lifts commodity prices and the indexed principal of linkers.",
            },
            {
              kind: "truefalse",
              id: "am-styles-5-2",
              prompt: "Rising inflation is good news for holders of long-dated fixed-coupon bonds.",
              answer: false,
              explanation:
                "Fixed coupons buy less as prices rise, and yields usually climb to compensate, pushing bond prices down. Inflation is the long nominal bond's enemy.",
            },
            {
              kind: "fill",
              id: "am-styles-5-3",
              prompt:
                "Gold tends to rise when ___ yields fall, because they are the opportunity cost of holding it.",
              options: ["real", "nominal", "dividend", "earnings"],
              answer: 0,
              explanation:
                "Gold pays nothing, so what you give up is the real return on bonds. Nominal rates can fall while real yields rise if inflation falls faster, and then gold gets no help.",
            },
            {
              kind: "choice",
              id: "am-styles-5-4",
              prompt:
                "The central bank cut rates, yet 30-year mortgage rates rose. What is the best explanation?",
              options: [
                "Mortgages price off long yields: expected future rates plus a term premium",
                "Banks ignored the cut",
                "Mortgage rates always move opposite to policy rates",
              ],
              answer: 0,
              explanation:
                "The central bank sets the overnight rate. A long yield can rise after a cut if the market expects higher rates later or demands a larger term premium, and mortgages follow the long end.",
            },
            {
              kind: "match",
              id: "am-styles-5-5",
              prompt: "Match each regime to the assets that like it.",
              pairs: [
                ["Rising growth", "Equities and credit do well"],
                ["Falling growth", "Government bonds do well"],
                ["Rising inflation", "Commodities and linkers do well"],
                ["Falling real yields", "Gold does well"],
              ],
              explanation:
                "Two axes, growth and inflation, plus real yields for gold. Nominal government bonds want falling growth and falling inflation.",
            },
            {
              kind: "choice",
              id: "am-styles-5-6",
              prompt: "Which companies suffer most from a burst of inflation?",
              options: [
                "Low-margin firms that cannot pass on higher costs",
                "Utilities, whose regulated pricing holds up",
                "Consumer staples",
              ],
              answer: 0,
              explanation:
                "Thin margins leave no room to absorb cost rises, and without pricing power the costs cannot be passed on. Staples, health care and utilities are the sectors that hold up.",
            },
            {
              kind: "numeric",
              id: "am-styles-5-7",
              prompt:
                "A bond fund returned 9% nominal in a year when inflation was 5%. What was its exact real return in %? Answer to two decimals.",
              answer: 3.81,
              tolerance: 0.05,
              unit: "%",
              aside: "real = (1 + nominal) / (1 + inflation) - 1",
              explanation:
                "1.09 / 1.05 = 1.0381, so 3.81%. The shortcut gives 4%; the cross term is worth 0.19 points at this inflation rate.",
            },
            {
              kind: "truefalse",
              id: "am-styles-5-8",
              prompt:
                "A US Treasury has no default risk, yet a sterling-based investor holding one still bears interest rate, inflation and currency risk.",
              answer: true,
              explanation:
                "Risk-free refers to default only. The price moves with yields, inflation erodes the fixed coupons, and a sterling investor bears the dollar exchange rate on top.",
            },
            {
              kind: "choice",
              id: "am-styles-5-9",
              prompt:
                "An endowment with a perpetual horizon and a pension paying benefits now: which can hold more illiquid alternatives?",
              options: [
                "The endowment, because its longer horizon tolerates illiquidity",
                "The pension, because it has more assets",
                "Neither; both must hold only cash",
              ],
              answer: 0,
              explanation:
                "Liquidity needs set the limit. A pension paying out now needs assets it can sell; an endowment spending a small share each year can lock money up for years.",
            },
            {
              kind: "order",
              id: "am-styles-5-10",
              prompt: "Put the steps of building a client's allocation in order.",
              steps: [
                "Establish constraints: liquidity needs, horizon, risk tolerance",
                "Set the return objective those constraints allow, in real terms",
                "Choose the asset class mix that fits the constraints",
                "Review as the client's circumstances change",
              ],
              explanation:
                "Constraints come first because they rule out whole asset classes before any return target is discussed. The mix follows the objective, and it is never final.",
            },
            {
              kind: "choice",
              id: "am-styles-5-11",
              prompt:
                "Growth is slowing and inflation is rising at the same time. Which holding is hurt on both counts?",
              options: [
                "Cyclical equities: slowing growth hits profits and inflation squeezes margins",
                "Inflation-linked bonds",
                "Commodities",
              ],
              answer: 0,
              explanation:
                "Linkers and commodities are helped by the inflation. Nominal bonds are hurt by inflation but helped by slowing growth. Cyclical equities lose on both axes.",
            },
          ],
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
          teach:
            "A multiple compares price to a measure of what you get for it. P/E = share price / earnings per share is the most used: a $50 share with EPS of $2.50 trades on 20x. P/B = price / book value per share suits firms whose assets drive earnings, such as banks. P/S = price / sales per share works for loss-makers, where P/E is negative or meaningless. Dividend yield = DPS / price gives the income: $1.00 on a $50 share is 2%. The payout ratio = DPS / EPS says how much of earnings is paid out: $1.00 of $2.50 is 40%. A low P/E is not automatically cheap; it may signal low growth or high risk, so always ask why the multiple is where it is.",
          keyPoints: [
            "P/E = price / EPS; P/B = price / book per share; P/S = price / sales per share.",
            "Dividend yield = DPS / price; payout ratio = DPS / EPS.",
            "P/B for banks and asset-heavy firms, P/S for loss-makers; a low P/E can mean low growth or high risk.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "am-pitch-1-1",
              prompt: "The P/E ratio divides the share price by ___ per share.",
              options: ["earnings", "sales", "book value", "dividends"],
              answer: 0,
              explanation:
                "Price over earnings per share. Sales gives P/S, book value gives P/B, dividends give the yield (the other way up).",
            },
            {
              kind: "numeric",
              id: "am-pitch-1-2",
              prompt: "A share trades at 60 and the company's EPS is 4. What is the P/E ratio?",
              answer: 15,
              unit: "x",
              aside: "P/E = price / EPS",
              explanation:
                "60 / 4 = 15x. Investors pay 15 years of current earnings for the share.",
            },
            {
              kind: "truefalse",
              id: "am-pitch-1-3",
              prompt: "A low P/E always means a stock is cheap.",
              answer: false,
              explanation:
                "A low multiple can reflect low expected growth or high risk. Cheap and low-quality look the same on P/E until you ask why.",
            },
            {
              kind: "numeric",
              id: "am-pitch-1-4",
              prompt:
                "A company pays a dividend of 2 per share and its shares trade at 80. What is the dividend yield in %?",
              answer: 2.5,
              unit: "%",
              aside: "Dividend yield = DPS / price",
              explanation: "2 / 80 = 0.025 = 2.5%.",
            },
            {
              kind: "match",
              id: "am-pitch-1-5",
              prompt: "Match each ratio to its formula.",
              pairs: [
                ["P/E", "Price over earnings per share"],
                ["P/B", "Price over book value per share"],
                ["P/S", "Price over sales per share"],
                ["Dividend yield", "Dividend per share over price"],
                ["Payout ratio", "Dividend per share over earnings per share"],
              ],
              explanation:
                "Three price multiples share the same numerator; the yield and the payout ratio both start from the dividend but divide by different things.",
            },
            {
              kind: "choice",
              id: "am-pitch-1-6",
              prompt: "Which multiple would you use for a loss-making start-up?",
              options: [
                "P/S, because earnings are negative",
                "P/E, the most used multiple",
                "Dividend yield",
              ],
              answer: 0,
              explanation:
                "A negative P/E is meaningless and a loss-maker pays no dividend, so sales is the measure that still works.",
            },
            {
              kind: "numeric",
              id: "am-pitch-1-7",
              prompt:
                "A company has EPS of 3.00 and pays a dividend of 1.20 per share. What is its payout ratio in %?",
              answer: 40,
              unit: "%",
              aside: "Payout ratio = DPS / EPS",
              explanation: "1.20 / 3.00 = 0.40 = 40%. The other 60% is retained.",
            },
            {
              kind: "classify",
              id: "am-pitch-1-8",
              prompt: "Which multiple is the natural fit for each company?",
              buckets: ["P/B", "P/E"],
              items: [
                { text: "A retail bank", bucket: 0 },
                { text: "A profitable, stable consumer goods firm", bucket: 1 },
                { text: "An asset-heavy insurer", bucket: 0 },
                { text: "A mature software firm with steady earnings", bucket: 1 },
              ],
              explanation:
                "Where assets drive earnings, as for banks and insurers, book value is the anchor. Where earnings are stable and positive, P/E does the job.",
            },
            {
              kind: "numeric",
              id: "am-pitch-1-9",
              prompt: "A share trades at 90 on a P/E of 18. What is the company's EPS?",
              answer: 5,
              aside: "P/E = price / EPS",
              explanation: "EPS = price / (P/E) = 90 / 18 = 5.",
            },
            {
              kind: "numeric",
              id: "am-pitch-1-10",
              prompt:
                "A share trades at 40 with EPS of 2.50 and a payout ratio of 40%. What is the dividend yield in %? Answer to one decimal.",
              answer: 2.5,
              tolerance: 0.01,
              unit: "%",
              explanation:
                "DPS = 40% x 2.50 = 1.00; yield = 1.00 / 40 = 2.5%. Two steps: payout gives the dividend, then divide by price.",
            },
          ],
        },
        {
          id: "am-pitch-2",
          title: "Enterprise value and EV multiples",
          teach:
            "Equity value (market cap) is what shareholders own. Enterprise value adds net debt: EV = market cap + debt - cash, the price of the whole business. EV multiples compare that price with a measure before interest, so they strip out the effect of leverage and let you compare firms with different capital structures; equity multiples like P/E are affected by debt. EV/EBITDA is the most used: market cap $1,000m, debt $200m, cash $50m gives EV = $1,150m, and on EBITDA of $150m that is 7.67x. EV/Revenue serves loss-makers. FCF yield = free cash flow / market cap ($80m on $1,000m is 8%). The interview rule: P/E for profitable stable firms, EV/EBITDA across capital structures, P/B for banks, P/S or EV/Sales for loss-makers, FCF yield when cash conversion matters, dividend yield for income.",
          keyPoints: [
            "EV = market cap + debt - cash.",
            "Pair EV with pre-interest measures (EBITDA, revenue); pair equity value with post-interest ones (earnings, FCF to equity).",
            "EV multiples neutralise leverage; equity multiples do not.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "am-pitch-2-1",
              prompt: "Enterprise value = market cap + debt - ___.",
              options: ["cash", "EBITDA", "dividends", "revenue"],
              answer: 0,
              explanation:
                "Cash is subtracted because a buyer of the whole company gets it back; debt is added because the buyer takes it on.",
            },
            {
              kind: "numeric",
              id: "am-pitch-2-2",
              prompt: "Market cap 800m, debt 300m, cash 100m. What is the enterprise value in m?",
              answer: 1000,
              unit: "m",
              aside: "EV = market cap + debt - cash",
              explanation: "800 + 300 - 100 = 1,000m.",
            },
            {
              kind: "truefalse",
              id: "am-pitch-2-3",
              prompt: "EV/EBITDA lets you compare two firms with very different levels of debt.",
              answer: true,
              explanation:
                "Both EV and EBITDA are measured before the effect of financing, so the multiple is the same whether the business is funded by debt or equity.",
            },
            {
              kind: "numeric",
              id: "am-pitch-2-4",
              prompt:
                "A company has enterprise value of 1,200m and EBITDA of 150m. What is its EV/EBITDA multiple?",
              answer: 8,
              unit: "x",
              explanation: "1,200 / 150 = 8x.",
            },
            {
              kind: "classify",
              id: "am-pitch-2-5",
              prompt: "Should each measure be paired with enterprise value or with equity value?",
              buckets: ["EV", "Equity value"],
              items: [
                { text: "EBITDA", bucket: 0 },
                { text: "Net income", bucket: 1 },
                { text: "Revenue", bucket: 0 },
                { text: "Earnings per share", bucket: 1 },
                { text: "Free cash flow to equity", bucket: 1 },
              ],
              explanation:
                "Measures before interest belong to all capital providers and pair with EV; measures after interest belong to shareholders and pair with equity value.",
            },
            {
              kind: "choice",
              id: "am-pitch-2-6",
              prompt:
                "A candidate divides market cap by EBITDA to compare two firms. What is the error?",
              options: [
                "EBITDA belongs to all capital providers, so it must be paired with EV, not equity value",
                "EBITDA should be replaced with dividends",
                "Market cap should include cash",
              ],
              answer: 0,
              explanation:
                "Market cap over EBITDA mixes an equity numerator with a whole-firm denominator, so a heavily indebted firm looks artificially cheap. Use EV.",
            },
            {
              kind: "numeric",
              id: "am-pitch-2-7",
              prompt:
                "A company generates free cash flow of 60m and has a market cap of 1,200m. What is its FCF yield in %?",
              answer: 5,
              unit: "%",
              aside: "FCF yield = FCF / market cap",
              explanation:
                "60 / 1,200 = 0.05 = 5%. It is the cash return an equity investor is buying at today's price.",
            },
            {
              kind: "match",
              id: "am-pitch-2-8",
              prompt: "Match each multiple to the situation it suits best.",
              pairs: [
                ["P/E", "Profitable, stable firms"],
                ["EV/EBITDA", "Comparing firms with different leverage"],
                ["P/B", "Banks and asset-heavy firms"],
                ["EV/Sales", "Loss-making firms"],
                ["FCF yield", "When cash conversion matters"],
              ],
              explanation:
                "The multiple follows what drives value in that business: earnings, cash before financing, assets, sales or cash to equity.",
            },
            {
              kind: "truefalse",
              id: "am-pitch-2-9",
              prompt: "Two companies with the same EV/EBITDA must have the same P/E.",
              answer: false,
              explanation:
                "P/E depends on interest, tax and depreciation, which EV/EBITDA ignores. A more indebted firm can share an EV/EBITDA with a debt-free one and trade on a very different P/E.",
            },
            {
              kind: "numeric",
              id: "am-pitch-2-10",
              prompt: "Enterprise value 1,500m, debt 400m, cash 100m. What is the market cap in m?",
              answer: 1200,
              unit: "m",
              aside: "EV = market cap + debt - cash",
              explanation:
                "Market cap = EV - debt + cash = 1,500 - 400 + 100 = 1,200m. Going from EV back to equity reverses the signs.",
            },
            {
              kind: "numeric",
              id: "am-pitch-2-11",
              prompt:
                "Market cap 700m, debt 250m, cash 50m, EBITDA 120m. What is EV/EBITDA? Answer to one decimal.",
              answer: 7.5,
              tolerance: 0.01,
              unit: "x",
              explanation:
                "EV = 700 + 250 - 50 = 900m; 900 / 120 = 7.5x. Dividing market cap by EBITDA would have wrongly given 5.8x.",
            },
          ],
        },
        {
          id: "am-pitch-3",
          title: "DuPont and return on equity",
          teach:
            "Return on equity is net income over shareholders' equity. DuPont breaks it into three drivers: ROE = (net profit / sales) x (sales / average total assets) x (average total assets / average equity) = net profit margin x asset turnover x equity multiplier. Margin is profitability (a fashion brand), turnover is asset efficiency (a grocer with thin margins but fast sales), and the equity multiplier is leverage. With margin 10%, turnover 1.5 and multiplier 2.0, ROE = 0.10 x 1.5 x 2.0 = 30%. For a pitch: a high ROE is not automatically good, because it may come from leverage rather than a good business. The five-step version splits margin into tax burden (net income / pretax income), interest burden (pretax income / EBIT) and operating margin (EBIT / revenue); interest burden is 1 for a debt-free firm.",
          keyPoints: [
            "ROE = net profit margin x asset turnover x equity multiplier.",
            "Margin is profitability, turnover is efficiency, the multiplier is leverage.",
            "A high ROE driven by the multiplier is leverage, not quality.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "am-pitch-3-1",
              prompt: "In the DuPont breakdown, the equity multiplier measures ___.",
              options: ["leverage", "profitability", "asset efficiency", "growth"],
              answer: 0,
              explanation:
                "Assets over equity rises as more of the assets are funded by debt. Profitability is the margin and efficiency is the turnover.",
            },
            {
              kind: "numeric",
              id: "am-pitch-3-2",
              prompt:
                "Net profit margin 5%, asset turnover 2.0, equity multiplier 3.0. What is ROE in %?",
              answer: 30,
              unit: "%",
              aside: "ROE = margin x turnover x equity multiplier",
              explanation: "0.05 x 2.0 x 3.0 = 0.30 = 30%.",
            },
            {
              kind: "truefalse",
              id: "am-pitch-3-3",
              prompt: "A higher ROE is always a sign of a better business.",
              answer: false,
              explanation:
                "ROE can be pumped up by leverage. DuPont shows whether it comes from margin and turnover (business quality) or from the equity multiplier (borrowing).",
            },
            {
              kind: "match",
              id: "am-pitch-3-4",
              prompt: "Match each DuPont driver to its ratio.",
              pairs: [
                ["Net profit margin", "Net profit / sales"],
                ["Asset turnover", "Sales / average total assets"],
                ["Equity multiplier", "Average total assets / average equity"],
              ],
              explanation:
                "Multiply the three and sales and assets cancel, leaving net profit over equity, which is ROE.",
            },
            {
              kind: "numeric",
              id: "am-pitch-3-5",
              prompt:
                "Net profit margin 8%, asset turnover 1.25, equity multiplier 1.5. What is ROE in %?",
              answer: 15,
              unit: "%",
              aside: "ROE = margin x turnover x equity multiplier",
              explanation: "0.08 x 1.25 = 0.10, and 0.10 x 1.5 = 0.15 = 15%.",
            },
            {
              kind: "classify",
              id: "am-pitch-3-6",
              prompt: "Which DuPont driver is each company's main source of ROE?",
              buckets: ["Margin", "Turnover"],
              items: [
                { text: "A luxury handbag maker with 25% net margins", bucket: 0 },
                { text: "A discount grocer turning stock fast on 2% margins", bucket: 1 },
                { text: "A software firm with 30% net margins", bucket: 0 },
                { text: "A wholesaler moving huge volume on thin margins", bucket: 1 },
              ],
              explanation:
                "Fashion and software earn a lot per unit of sales; grocers and wholesalers earn little per sale but turn their assets many times a year. Both routes can lead to the same ROE.",
            },
            {
              kind: "choice",
              id: "am-pitch-3-7",
              prompt:
                "Firms A and B both have ROE of 20%. A: margin 10%, turnover 1.0, multiplier 2.0. B: margin 4%, turnover 1.0, multiplier 5.0. Which deserves more caution?",
              options: [
                "B, because its ROE depends on heavy leverage",
                "A, because its margin is too high to last",
                "Neither; equal ROE means equal quality",
              ],
              answer: 0,
              explanation:
                "B's assets are five times its equity, so a small fall in margin or asset values hits equity hard. A earns the same ROE from the business itself.",
            },
            {
              kind: "numeric",
              id: "am-pitch-3-8",
              prompt:
                "A company has average total assets of 500m and average equity of 200m. What is its equity multiplier? Answer to one decimal.",
              answer: 2.5,
              tolerance: 0.01,
              explanation:
                "500 / 200 = 2.5. For every 1 of equity the company controls 2.5 of assets; the other 1.5 is funded by liabilities.",
            },
            {
              kind: "truefalse",
              id: "am-pitch-3-9",
              prompt:
                "In the five-step DuPont, the interest burden ratio equals 1 for a company with no debt.",
              answer: true,
              explanation:
                "Interest burden is pretax income / EBIT. With no interest expense, pretax income equals EBIT and the ratio is 1.",
            },
            {
              kind: "numeric",
              id: "am-pitch-3-10",
              prompt:
                "ROE is 24%, net profit margin is 6% and the equity multiplier is 2.0. What is the asset turnover? Answer to one decimal.",
              answer: 2,
              tolerance: 0.01,
              aside: "ROE = margin x turnover x equity multiplier",
              explanation:
                "Turnover = ROE / (margin x multiplier) = 0.24 / (0.06 x 2.0) = 0.24 / 0.12 = 2.0.",
            },
          ],
        },
        {
          id: "am-pitch-4",
          title: "The stock pitch and the research report",
          teach:
            "Pitch me a stock is asked in nearly every asset management and equity research interview. Structure: (1) recommendation: long or short, price, mispricing, two or three catalysts and two or three risks with mitigants, never a neutral rating; (2) company background: revenue, market cap, multiples; (3) thesis: two or three things the market has missed, each tied to a per-share impact; (4) catalysts: events within 6 to 12 months, hard ones over soft; (5) valuation: a DCF with base, upside and downside cases, multiples as support, showing asymmetric upside; (6) risks and mitigants: name hedges, state the worst case. Asset management wants a 30 to 60 second spoken version. The sell-side report is the written form: rating with a 12-month target, company update, thesis, financials and valuation, risks and disclaimers. Sell-side publishes for clients; buy-side researches for its own portfolio.",
          keyPoints: [
            "Pitch order: recommendation, background, thesis, catalysts, valuation, risks and mitigants.",
            "Catalysts are concrete events within 6 to 12 months; they matter most for shorts.",
            "Common failures: no catalyst, a neutral rating, recession as the only risk, no mitigants, no conviction.",
            "Sell-side publishes for clients; buy-side researches for its own portfolio.",
          ],
          exercises: [
            {
              kind: "order",
              id: "am-pitch-4-1",
              prompt: "Put the sections of a stock pitch in order.",
              steps: [
                "Recommendation: long or short, price, mispricing",
                "Company background: revenue, market cap, multiples",
                "Thesis: two or three things the market has missed",
                "Catalysts: events in the next 6 to 12 months",
                "Valuation: DCF cases showing asymmetric upside",
                "Risks and mitigants: what would make you wrong",
              ],
              explanation:
                "Lead with the call so the listener knows where you are going, then earn it: what the company is, why the market is wrong, what will prove it, what it is worth, and what could go wrong.",
            },
            {
              kind: "truefalse",
              id: "am-pitch-4-2",
              prompt: "A neutral rating is a safe choice for an interview stock pitch.",
              answer: false,
              explanation:
                "A pitch is a call. Neutral shows no conviction and gives the interviewer nothing to probe. Pick long or short.",
            },
            {
              kind: "classify",
              id: "am-pitch-4-3",
              prompt: "Is each catalyst hard or soft?",
              buckets: ["Hard catalyst", "Soft catalyst"],
              items: [
                { text: "Next quarter's earnings release", bucket: 0 },
                { text: "An announced acquisition closing", bucket: 0 },
                { text: "The market eventually recognising the brand's value", bucket: 1 },
                { text: "Sentiment improving over time", bucket: 1 },
                { text: "A regulatory decision scheduled for March", bucket: 0 },
              ],
              explanation:
                "Hard catalysts are dated events that force a reaction; soft ones are hopes with no timetable. Interviewers discount pitches that rely on the soft kind.",
            },
            {
              kind: "choice",
              id: "am-pitch-4-4",
              prompt: "Why do catalysts matter most for a short pitch?",
              options: [
                "An overvalued stock can stay overvalued until something forces the correction",
                "Shorts are not allowed without a catalyst",
                "Catalysts are irrelevant for long pitches",
              ],
              answer: 0,
              explanation:
                "A short loses money every day the market stays wrong, and the loss is unbounded. Without an event to force the repricing, the thesis may be right and the trade still fail.",
            },
            {
              kind: "fill",
              id: "am-pitch-4-5",
              prompt:
                "Each risk in a pitch should come with a ___, such as a hedge or an offsetting position.",
              options: ["mitigant", "catalyst", "multiple", "price target"],
              answer: 0,
              explanation:
                "Naming the risk is half the job; saying how you would limit it, with options, stops or offsetting positions, is the other half.",
            },
            {
              kind: "choice",
              id: "am-pitch-4-6",
              prompt: "Which risk statement is the weakest?",
              options: [
                "A recession could hurt demand",
                "Input costs are 30% of sales; a 10% rise cuts EPS 8%, hedged with a put spread",
                "The key contract renews in Q3; if lost, revenue falls 15%, which is in the downside case",
              ],
              answer: 0,
              explanation:
                "Recession is the generic risk every stock has, and it comes with no size and no mitigant. The other two are specific, quantified and tied to a response.",
            },
            {
              kind: "match",
              id: "am-pitch-4-7",
              prompt: "Match each term to its meaning.",
              pairs: [
                ["Sell-side analyst", "Publishes research for clients"],
                ["Buy-side analyst", "Researches for the firm's own portfolio"],
                ["Price target", "12-month value that backs the report's rating"],
                ["Initiation report", "50 to 100 page first report on a company"],
              ],
              explanation:
                "Sell-side research is a product sold to investors; buy-side research feeds a fund's own decisions. Both use a rating and a target built from a model.",
            },
            {
              kind: "truefalse",
              id: "am-pitch-4-8",
              prompt:
                "In the valuation section, the DCF with base, upside and downside cases is the core and multiples are the support.",
              answer: true,
              explanation:
                "The DCF carries the cases that show asymmetric upside; multiples cross-check it. Candidates who lead with multiples and skip the cases get marked down.",
            },
            {
              kind: "choice",
              id: "am-pitch-4-9",
              prompt:
                "An asset management interviewer asks for a stock pitch. Roughly how long should the verbal version be?",
              options: [
                "30 to 60 seconds",
                "Ten minutes with slides",
                "Two to three pages read aloud",
              ],
              answer: 0,
              explanation:
                "Asset management wants a tight verbal pitch; two to three pages is the written version, and sales and trading trade ideas run 60 to 90 seconds.",
            },
            {
              kind: "choice",
              id: "am-pitch-4-10",
              prompt: "What should the thesis section of a pitch contain?",
              options: [
                "Two or three things the market has missed, each tied to a per-share impact",
                "A full three-statement model",
                "A list of every risk the company faces",
              ],
              answer: 0,
              explanation:
                "The thesis is the mispricing. A model is the valuation section's job and risks have their own section; the thesis says why the price is wrong and by how much.",
            },
            {
              kind: "choice",
              id: "am-pitch-4-11",
              prompt:
                "A pitch runs: 'Great company, well run, trades on 25x, buy.' What is missing?",
              options: [
                "A mispricing, a catalyst, a valuation with cases, and risks with mitigants",
                "A higher multiple",
                "A neutral rating in case the stock falls",
              ],
              answer: 0,
              explanation:
                "A good company is not a good investment unless the price is wrong. There is no thesis the market has missed, nothing to make it reprice, no value and no risks.",
            },
          ],
        },
        {
          id: "am-pitch-5",
          title: "Mixed review: the interview",
          teach:
            "This lesson runs the questions the way an interviewer asks them, jumping between topics. Expect CAPM arithmetic, a Sharpe or information ratio, a fee calculation, a multiple, DuPont, a bias, a cycle phase and a judgement about which measure or wrapper fits. State the formula out loud before the number, name the convention you are using, and when a question has a trap (market return versus premium, alpha versus beating the index, management fee versus TER) say which one you avoided. Short answers backed by a number beat long ones.",
          keyPoints: [
            "Say the formula, then the number.",
            "Name the trap you avoided: premium not market return, CAPM-required not index, TER not management fee.",
            "Choose the ratio by the risk the investor actually bears.",
          ],
          exercises: [
            {
              kind: "numeric",
              id: "am-pitch-5-1",
              prompt:
                "Risk-free rate 3%, expected market return 10%, beta 0.9. What is the CAPM required return in %? Answer to one decimal.",
              answer: 9.3,
              tolerance: 0.05,
              unit: "%",
              explanation: "Premium 10% - 3% = 7%; 3% + 0.9 x 7% = 3% + 6.3% = 9.3%.",
            },
            {
              kind: "choice",
              id: "am-pitch-5-2",
              prompt: "Which ratio best judges a manager who is paid to beat the FTSE All-Share?",
              options: ["Information ratio", "Sharpe ratio", "Sortino ratio"],
              answer: 0,
              explanation:
                "The mandate is benchmark-relative, so measure active return per unit of tracking error. Sharpe and Sortino ignore the benchmark.",
            },
            {
              kind: "numeric",
              id: "am-pitch-5-3",
              prompt:
                "A fund returned 9% with standard deviation 16% when the risk-free rate was 1%. What is its Sharpe ratio? Answer to two decimals.",
              answer: 0.5,
              tolerance: 0.01,
              explanation: "(0.09 - 0.01) / 0.16 = 0.08 / 0.16 = 0.50.",
            },
            {
              kind: "truefalse",
              id: "am-pitch-5-4",
              prompt:
                "ETFs stay close to NAV because authorised participants arbitrage any gap by creating and redeeming shares.",
              answer: true,
              explanation:
                "Premium: create and sell. Discount: buy and redeem. The exchange plays no part in pinning the price.",
            },
            {
              kind: "numeric",
              id: "am-pitch-5-5",
              prompt:
                "A $50m hedge fund returns 20% gross with 2 and 20 fees and no hurdle. Taking the management fee first, what is the investors' net return in %? Answer to one decimal.",
              answer: 14.4,
              tolerance: 0.05,
              unit: "%",
              aside: "Management fee first; performance fee on the profit after it",
              explanation:
                "Gross profit $10m. Management fee 2% x $50m = $1m, leaving $9m. Performance fee 20% x $9m = $1.8m. Net $10m - $1m - $1.8m = $7.2m, which is 7.2 / 50 = 14.4%.",
            },
            {
              kind: "classify",
              id: "am-pitch-5-6",
              prompt: "Is each risk systematic or idiosyncratic?",
              buckets: ["Systematic", "Idiosyncratic"],
              items: [
                { text: "A global interest rate shock", bucket: 0 },
                { text: "A product recall at one carmaker", bucket: 1 },
                { text: "A recession", bucket: 0 },
                { text: "A patent lawsuit lost by one firm", bucket: 1 },
              ],
              explanation:
                "Market-wide shocks are systematic and priced through beta; single-company events are idiosyncratic and diversify away.",
            },
            {
              kind: "numeric",
              id: "am-pitch-5-7",
              prompt:
                "Market cap 600m, debt 250m, cash 100m, EBITDA 100m. What is EV/EBITDA? Answer to one decimal.",
              answer: 7.5,
              tolerance: 0.01,
              unit: "x",
              explanation: "EV = 600 + 250 - 100 = 750m; 750 / 100 = 7.5x.",
            },
            {
              kind: "choice",
              id: "am-pitch-5-8",
              prompt:
                "A fund returned 11% with beta 1.5. Rf was 2% and the market returned 8%. The manager claims 3% alpha for beating the market. What is the true alpha?",
              options: [
                "Zero: the whole 3% is explained by the extra beta",
                "3%, as claimed",
                "9%, the return above the risk-free rate",
              ],
              answer: 0,
              explanation:
                "Required return: 2% + 1.5 x (8% - 2%) = 11%. Actual 11%, so alpha is 0. Beating the index with beta 1.5 in a rising market is leverage, not skill.",
            },
            {
              kind: "numeric",
              id: "am-pitch-5-9",
              prompt:
                "Net profit margin 4%, asset turnover 2.5, equity multiplier 2.0. What is ROE in %?",
              answer: 20,
              unit: "%",
              explanation: "0.04 x 2.5 = 0.10, and 0.10 x 2.0 = 0.20 = 20%.",
            },
            {
              kind: "match",
              id: "am-pitch-5-10",
              prompt: "Match each term to its meaning.",
              pairs: [
                ["Weak-form EMH", "Past prices are already in the price"],
                ["High-water mark", "Fees only on gains above the previous peak"],
                ["Tracking error", "Standard deviation of active return"],
                ["Closed-end fund", "Fixed share count, trades at a discount or premium"],
                ["Late cycle", "Overheating, inflation above trend, margins fall"],
              ],
              explanation:
                "Five one-liners from five different units: efficiency, fees, performance measurement, fund structures and the cycle.",
            },
            {
              kind: "numeric",
              id: "am-pitch-5-11",
              prompt:
                "50% in A (standard deviation 16%) and 50% in B (standard deviation 8%), correlation 0. What is the portfolio standard deviation in %? Answer to one decimal.",
              answer: 8.9,
              tolerance: 0.15,
              unit: "%",
              aside: "Var = wA^2 sA^2 + wB^2 sB^2 + 2 wA wB sA sB rho; sqrt(0.008) approx 0.0894",
              explanation:
                "0.25 x 0.0256 + 0.25 x 0.0064 + 0 = 0.0064 + 0.0016 = 0.008, and sqrt(0.008) = 8.9%. The weighted average of the two would be 12%, so diversification saved about 3 points.",
            },
            {
              kind: "choice",
              id: "am-pitch-5-12",
              prompt:
                "A client with a 30-year horizon asks: hold an active fund with a 2% TER that has delivered 0.5% gross alpha, or an index fund with a 0.1% TER?",
              options: [
                "The index fund: 0.5% gross alpha is less than the 1.9 point cost gap",
                "The active fund: positive alpha is always worth paying for",
                "Neither; hold cash with a 30-year horizon",
              ],
              answer: 0,
              explanation:
                "Alpha only counts after fees: 0.5% - 1.9% leaves the active fund 1.4 points a year behind, and over 30 years that compounds into a large shortfall. A long horizon argues for staying invested, not for cash.",
            },
          ],
        },
      ],
    },
  ],
};
