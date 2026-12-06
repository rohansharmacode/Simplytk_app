// Copied from simplytk.com (src/lib/learn-bank/ib.ts); keep the two in step.
import type { Track } from "../engine";

/**
 * The investment banking track: accounting, the statement walkthroughs,
 * enterprise and equity value, the DCF, M&A and the LBO, in the order an
 * interview guide builds them. Every number here is recomputed from
 * docs/technicals-learning-research-notes/ib_technicals_canon.md.
 */
export const IB_TRACK: Track = {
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
          teach:
            "The income statement reports what a company earned and spent over a period, usually a quarter or a year. It runs top to bottom. Revenue (sales) comes first, then cost of goods sold (COGS), the direct cost of what was sold. Revenue minus COGS is gross profit. Next come operating expenses such as salaries, rent, marketing and depreciation. What is left is operating income, also called EBIT (earnings before interest and tax). Then interest on debt is deducted, then tax on the remaining pre-tax income, leaving net income, the bottom line. Example: revenue 100, COGS 40, operating expenses 30 gives EBIT 30; interest 10 leaves pre-tax income 20; tax at 25% is 5; net income is 15. Tax is always a percentage of pre-tax income, never of revenue.",
          keyPoints: [
            "Revenue minus COGS is gross profit; minus operating expenses it is EBIT.",
            "EBIT minus interest is pre-tax income; minus tax it is net income.",
            "Tax is charged on pre-tax income, after interest.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "ib-statements-1-1",
              prompt: "Revenue minus cost of goods sold is called ___.",
              options: ["gross profit", "net income", "EBIT", "operating expenses"],
              answer: 0,
              explanation:
                "Gross profit is the first subtotal: sales less the direct cost of the goods sold. EBIT comes later, after operating expenses; net income comes last, after interest and tax.",
            },
            {
              kind: "choice",
              id: "ib-statements-1-2",
              prompt: "Which line sits at the very bottom of the income statement?",
              options: ["Net income", "Revenue", "Gross profit", "EBIT"],
              answer: 0,
              explanation:
                "Net income is the bottom line, what is left after every cost, interest and tax. Revenue is the top line; gross profit and EBIT are subtotals in between.",
            },
            {
              kind: "order",
              id: "ib-statements-1-3",
              prompt: "Put the income statement lines in the order they appear, top to bottom.",
              steps: [
                "Revenue",
                "Cost of goods sold",
                "Operating expenses",
                "Interest expense",
                "Tax",
                "Net income",
              ],
              explanation:
                "Sales first, then the direct costs, then operating costs to reach EBIT, then interest, then tax, then net income. Interest always comes before tax because interest is deductible.",
            },
            {
              kind: "numeric",
              id: "ib-statements-1-4",
              prompt: "Revenue is 200 and cost of goods sold is 80. What is gross profit?",
              answer: 120,
              explanation:
                "Gross profit = revenue - COGS = 200 - 80 = 120. Operating expenses have not been deducted yet.",
            },
            {
              kind: "truefalse",
              id: "ib-statements-1-5",
              prompt:
                "EBIT stands for earnings before interest and tax, so it is measured before interest expense is deducted.",
              answer: true,
              explanation:
                "EBIT, or operating income, is profit from operations before the cost of financing (interest) and before tax. That is exactly what the name says.",
            },
            {
              kind: "numeric",
              id: "ib-statements-1-6",
              prompt:
                "EBIT is 50, interest expense is 10 and the tax rate is 20%. What is net income?",
              answer: 32,
              explanation:
                "Pre-tax income = EBIT - interest = 50 - 10 = 40. Tax = 20% x 40 = 8. Net income = 40 - 8 = 32. The trap is taxing EBIT (50 x 0.8 = 40) and forgetting the interest.",
            },
            {
              kind: "match",
              id: "ib-statements-1-7",
              prompt: "Match each income statement line to what it measures.",
              pairs: [
                ["Revenue", "Sales made in the period"],
                ["COGS", "Direct cost of the goods sold"],
                ["Gross profit", "Revenue minus COGS"],
                ["EBIT", "Profit before interest and tax"],
              ],
              explanation:
                "Revenue is the top line; COGS is the direct cost; gross profit is their difference; EBIT is what remains after operating expenses but before financing costs and tax.",
            },
            {
              kind: "truefalse",
              id: "ib-statements-1-8",
              prompt: "Tax on the income statement is calculated as a percentage of revenue.",
              answer: false,
              explanation:
                "Tax is a percentage of pre-tax income, the profit left after all costs and interest. A company with revenue but no profit pays no income tax.",
            },
            {
              kind: "choice",
              id: "ib-statements-1-9",
              prompt:
                "Revenue 100, COGS 40, operating expenses 30, so EBIT is 30. Which deduction comes next on the way to net income?",
              options: ["Interest expense", "Tax", "Cost of goods sold", "Dividends"],
              answer: 0,
              explanation:
                "After EBIT comes interest, then tax on what remains. COGS was already deducted to reach gross profit, and dividends are not an expense at all: they are paid out of net income.",
            },
            {
              kind: "numeric",
              id: "ib-statements-1-10",
              prompt:
                "Revenue 500, COGS 200, operating expenses 150, interest 50, tax rate 30%. What is net income?",
              answer: 70,
              explanation:
                "Gross profit = 500 - 200 = 300. EBIT = 300 - 150 = 150. Pre-tax income = 150 - 50 = 100. Tax = 30% x 100 = 30. Net income = 100 - 30 = 70.",
            },
          ],
        },
        {
          id: "ib-statements-2",
          title: "What the balance sheet shows",
          teach:
            "The balance sheet is a snapshot on one date of what a company owns and what it owes. Assets are what it owns or is owed: cash, accounts receivable (money customers owe it), inventory, and property, plant and equipment (PP&E). Liabilities are what it owes: accounts payable (bills to suppliers), accrued expenses, deferred revenue and debt. Shareholders' equity is the rest, what belongs to the owners, including retained earnings, the profits kept in the business. The balance sheet always balances: assets = liabilities + shareholders' equity. If a company has assets of 500 and liabilities of 300, equity must be 200. Think of a house bought with a mortgage: the house is the asset, the mortgage the liability, the owner's stake the equity.",
          keyPoints: [
            "Assets = liabilities + shareholders' equity, always.",
            "Assets are what the company owns or is owed; liabilities are what it owes.",
            "The balance sheet is a snapshot on one date, not a period.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "ib-statements-2-1",
              prompt: "The balance sheet identity is assets = liabilities + ___.",
              options: ["shareholders' equity", "revenue", "net income", "cash"],
              answer: 0,
              explanation:
                "Everything the company owns is funded either by what it owes (liabilities) or by its owners (shareholders' equity). Revenue and net income live on the income statement.",
            },
            {
              kind: "classify",
              id: "ib-statements-2-2",
              prompt: "Sort each item into asset or liability.",
              buckets: ["Asset", "Liability"],
              items: [
                { text: "Cash", bucket: 0 },
                { text: "Accounts payable", bucket: 1 },
                { text: "Inventory", bucket: 0 },
                { text: "Debt", bucket: 1 },
                { text: "Accounts receivable", bucket: 0 },
                { text: "Deferred revenue", bucket: 1 },
              ],
              explanation:
                "Assets are owned or owed to the company: cash, inventory, receivables. Liabilities are owed by it: payables to suppliers, debt to lenders, and deferred revenue, a service still owed to customers.",
            },
            {
              kind: "numeric",
              id: "ib-statements-2-3",
              prompt:
                "Total assets are 800 and total liabilities are 500. What is shareholders' equity?",
              answer: 300,
              explanation:
                "Equity = assets - liabilities = 800 - 500 = 300. The identity rearranged.",
            },
            {
              kind: "truefalse",
              id: "ib-statements-2-4",
              prompt:
                "The balance sheet shows a company's position on a single date rather than over a period.",
              answer: true,
              explanation:
                "It is a snapshot, dated 31 December or 30 June. The income statement and cash flow statement cover the period in between two snapshots.",
            },
            {
              kind: "choice",
              id: "ib-statements-2-5",
              prompt:
                "A customer has bought goods on credit and has not yet paid. On the seller's balance sheet this appears as",
              options: [
                "Accounts receivable, an asset",
                "Accounts payable, a liability",
                "Deferred revenue, a liability",
                "Retained earnings, part of equity",
              ],
              answer: 0,
              explanation:
                "Money a customer owes is a receivable, an asset. Payables are what the company owes its suppliers; deferred revenue is cash received before the work is done.",
            },
            {
              kind: "match",
              id: "ib-statements-2-6",
              prompt: "Match each balance sheet line to its meaning.",
              pairs: [
                ["Accounts receivable", "Money customers owe the company"],
                ["Accounts payable", "Bills the company owes suppliers"],
                ["Retained earnings", "Profits kept in the business"],
                ["PP&E", "Buildings, machines and equipment"],
              ],
              explanation:
                "Receivable: owed to us. Payable: owed by us. Retained earnings: past profits not paid out as dividends. PP&E: the long-lived physical assets.",
            },
            {
              kind: "truefalse",
              id: "ib-statements-2-7",
              prompt: "Accounts payable is money that customers owe the company.",
              answer: false,
              explanation:
                "That is accounts receivable. Accounts payable is the opposite: money the company owes its suppliers, a liability.",
            },
            {
              kind: "numeric",
              id: "ib-statements-2-8",
              prompt:
                "Cash 50, receivables 30, inventory 20, PP&E 100. Debt 80, payables 40. What is shareholders' equity?",
              answer: 80,
              explanation:
                "Assets = 50 + 30 + 20 + 100 = 200. Liabilities = 80 + 40 = 120. Equity = 200 - 120 = 80.",
            },
            {
              kind: "choice",
              id: "ib-statements-2-9",
              prompt: "Which of these increases shareholders' equity?",
              options: [
                "The company keeps a profit as retained earnings",
                "The company borrows from a bank",
                "The company buys inventory with cash",
                "The company collects a receivable",
              ],
              answer: 0,
              explanation:
                "Profit kept in the business adds to retained earnings, part of equity. Borrowing adds a liability; buying inventory and collecting a receivable swap one asset for another.",
            },
            {
              kind: "choice",
              id: "ib-statements-2-10",
              prompt:
                "A company borrows 100 from a bank and receives the cash. What happens to the balance sheet?",
              options: [
                "Cash up 100 and debt up 100, still balanced",
                "Cash up 100 and equity up 100",
                "Cash up 100 only; the other side changes later",
                "Debt up 100 and retained earnings down 100",
              ],
              answer: 0,
              explanation:
                "An asset (cash) and a liability (debt) both rise by 100, so the sheet stays balanced. Borrowing is not profit or loss, so equity is untouched.",
            },
          ],
        },
        {
          id: "ib-statements-3",
          title: "What the cash flow statement shows",
          teach:
            "Net income is not cash. A sale on credit counts as revenue before the money arrives, and depreciation is an expense with no cash leaving. So the cash flow statement starts from net income and works back to the actual change in cash, in three sections. Cash flow from operations (CFO) starts with net income, adds back non-cash expenses such as depreciation, and adjusts for changes in working capital. Cash flow from investing (CFI) holds capital expenditure (capex, buying PP&E) and acquisitions. Cash flow from financing (CFF) holds debt raised or repaid, shares issued or bought back, and dividends paid. The three sum to the net change in cash, which links to cash on the balance sheet. Asked which single statement you would keep, say the cash flow statement: it shows the cash actually generated.",
          keyPoints: [
            "CFO starts with net income, adds back non-cash expenses and adjusts for working capital.",
            "CFI holds capex and acquisitions; CFF holds debt, shares and dividends.",
            "The sections sum to the net change in cash, which flows to the balance sheet.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "ib-statements-3-1",
              prompt: "The cash flow statement starts from ___ and adjusts it for non-cash items.",
              options: ["net income", "revenue", "EBIT", "cash"],
              answer: 0,
              explanation:
                "CFO begins with net income from the bottom of the income statement and adds back the items that reduced it without any cash leaving.",
            },
            {
              kind: "classify",
              id: "ib-statements-3-2",
              prompt: "Sort each item into the section of the cash flow statement it belongs to.",
              buckets: ["Operating", "Investing or financing"],
              items: [
                { text: "Net income", bucket: 0 },
                { text: "Depreciation added back", bucket: 0 },
                { text: "Capital expenditure", bucket: 1 },
                { text: "Dividends paid", bucket: 1 },
                { text: "Change in inventory", bucket: 0 },
                { text: "Debt repaid", bucket: 1 },
              ],
              explanation:
                "Operating holds net income, non-cash add-backs and working capital changes. Capex is investing; dividends and debt repayment are financing.",
            },
            {
              kind: "truefalse",
              id: "ib-statements-3-3",
              prompt:
                "Depreciation is added back in cash flow from operations because it reduced net income without any cash leaving.",
              answer: true,
              explanation:
                "The cash left when the asset was bought (capex, in investing). Depreciation spreads that cost over the years, so it is reversed out when rebuilding cash.",
            },
            {
              kind: "choice",
              id: "ib-statements-3-4",
              prompt:
                "If you could see only one statement to judge a company's health, which would you pick, and why?",
              options: [
                "Cash flow statement: it shows the cash actually generated",
                "Income statement: it shows the profit",
                "Balance sheet: it shows everything the company owns",
                "Income statement: cash is just one part of profit",
              ],
              answer: 0,
              explanation:
                "The standard answer is the cash flow statement, because it shows cash generated independent of non-cash expenses and accounting choices. Profit can be high while cash runs out.",
            },
            {
              kind: "numeric",
              id: "ib-statements-3-5",
              prompt:
                "Net income 50, depreciation 20, no working capital changes. What is cash flow from operations?",
              answer: 70,
              explanation:
                "CFO = net income + depreciation = 50 + 20 = 70. Depreciation is added back because no cash left.",
            },
            {
              kind: "match",
              id: "ib-statements-3-6",
              prompt: "Match each item to its section.",
              pairs: [
                ["Capital expenditure", "Cash flow from investing"],
                ["Debt raised", "Cash flow from financing"],
                ["Depreciation add-back", "Cash flow from operations"],
              ],
              explanation:
                "Buying long-lived assets is investing; raising or repaying money from lenders and shareholders is financing; reversing non-cash expenses sits in operations.",
            },
            {
              kind: "numeric",
              id: "ib-statements-3-7",
              prompt:
                "Cash flow from operations 80, investing -50, financing -10. What is the net change in cash?",
              answer: 20,
              explanation:
                "Net change in cash = 80 + (-50) + (-10) = 20. The three sections always sum to the change in cash.",
            },
            {
              kind: "truefalse",
              id: "ib-statements-3-8",
              prompt:
                "A company with positive net income must also have positive cash flow for the period.",
              answer: false,
              explanation:
                "Profit and cash differ: a company can book revenue it has not collected, build inventory, or spend heavily on capex and end the year with less cash despite a profit.",
            },
            {
              kind: "choice",
              id: "ib-statements-3-9",
              prompt:
                "A company buys a machine for 100 in cash. Where does the 100 appear on the cash flow statement?",
              options: [
                "As an outflow in investing",
                "As an expense in operating",
                "As an outflow in financing",
                "It does not appear; it only changes the balance sheet",
              ],
              answer: 0,
              explanation:
                "Capex is an investing outflow. It is not an expense on the income statement in the year of purchase; the cost reaches the income statement gradually as depreciation.",
            },
            {
              kind: "numeric",
              id: "ib-statements-3-10",
              prompt:
                "Net income 40, depreciation 15, capex 30, debt raised 25, dividends paid 10. What is the net change in cash?",
              answer: 40,
              explanation:
                "CFO = 40 + 15 = 55. CFI = -30. CFF = +25 - 10 = +15. Net change = 55 - 30 + 15 = 40.",
            },
          ],
        },
        {
          id: "ib-statements-4",
          title: "Cash versus accrual",
          teach:
            "Companies keep their books on an accrual basis. Revenue is recognised when it is earned (the goods are delivered or the service performed) and collection is reasonably certain, not when the cash arrives. Expenses are recognised when incurred, not when paid. A credit card sale appears as revenue and accounts receivable straight away; the cash comes later. The mirror image is deferred revenue: a customer pays 120 up front for a year's subscription, nothing has been delivered, so there is no revenue yet. The 120 sits as a liability and turns into revenue month by month. A related timing rule: something with a useful life over a year, such as a machine, is capitalised as an asset and depreciated over its life; salaries and COGS are expensed at once.",
          keyPoints: [
            "Revenue is recognised when earned; cash received early is deferred revenue, a liability.",
            "Accounts receivable is revenue recognised but not yet collected.",
            "Long-lived assets are capitalised and depreciated; day-to-day costs are expensed.",
          ],
          exercises: [
            {
              kind: "truefalse",
              id: "ib-statements-4-1",
              prompt: "Under accrual accounting, revenue is recognised when the cash is received.",
              answer: false,
              explanation:
                "That is cash accounting. Under accrual accounting revenue is recognised when it is earned, which can be before or after the cash moves.",
            },
            {
              kind: "fill",
              id: "ib-statements-4-2",
              prompt:
                "Cash collected before the service is performed sits on the balance sheet as ___.",
              options: ["deferred revenue", "accounts receivable", "retained earnings", "revenue"],
              answer: 0,
              explanation:
                "Deferred revenue is a liability: the company owes the customer the service. Accounts receivable is the opposite case, revenue earned but cash not yet collected.",
            },
            {
              kind: "choice",
              id: "ib-statements-4-3",
              prompt:
                "A customer buys 100 of goods on a credit card in December and the card company pays in January. Under accrual accounting, when is the revenue recognised?",
              options: [
                "In December, when the sale is made",
                "In January, when the cash lands",
                "Half in each month",
                "When the customer pays their card bill",
              ],
              answer: 0,
              explanation:
                "The goods were delivered and collection is reasonably certain in December, so revenue and a receivable are booked then. January brings the cash, not the revenue.",
            },
            {
              kind: "classify",
              id: "ib-statements-4-4",
              prompt: "Is each cost capitalised as an asset or expensed straight away?",
              buckets: ["Capitalised", "Expensed"],
              items: [
                { text: "A factory with a 20-year life", bucket: 0 },
                { text: "This month's salaries", bucket: 1 },
                { text: "A delivery van", bucket: 0 },
                { text: "Cost of goods sold", bucket: 1 },
                { text: "The electricity bill", bucket: 1 },
              ],
              explanation:
                "Items with a useful life over a year are capitalised and depreciated. Costs consumed within the period, such as salaries, COGS and utilities, are expensed at once.",
            },
            {
              kind: "numeric",
              id: "ib-statements-4-5",
              prompt:
                "A customer pays 1,200 up front on 1 January for a 12-month subscription. How much revenue is recognised by the end of March?",
              answer: 300,
              explanation:
                "Revenue is earned evenly: 1,200 / 12 = 100 a month. Three months = 300.",
            },
            {
              kind: "match",
              id: "ib-statements-4-6",
              prompt: "Match each balance sheet item to its timing story.",
              pairs: [
                ["Accounts receivable", "Revenue recognised, cash not yet collected"],
                ["Deferred revenue", "Cash collected, revenue not yet recognised"],
                ["Accounts payable", "Expense incurred, cash not yet paid"],
              ],
              explanation:
                "Each is a gap between accrual recognition and cash. Receivables and deferred revenue are mirror images on the revenue side; payables are the expense-side version.",
            },
            {
              kind: "truefalse",
              id: "ib-statements-4-7",
              prompt:
                "Deferred revenue is a liability because the company still owes the customer the service.",
              answer: true,
              explanation:
                "The cash is in, but the obligation remains. As the service is delivered the liability falls and revenue is recognised.",
            },
            {
              kind: "numeric",
              id: "ib-statements-4-8",
              prompt:
                "The same 1,200 subscription paid on 1 January: how much deferred revenue remains on the balance sheet at the end of March?",
              answer: 900,
              explanation:
                "1,200 collected minus 300 recognised = 900 still owed to the customer as a service.",
            },
            {
              kind: "choice",
              id: "ib-statements-4-9",
              prompt: "Why is a machine with a ten-year life capitalised rather than expensed?",
              options: [
                "Its cost is spread over the years it is used, through depreciation",
                "It was paid for in cash, so it cannot be an expense",
                "Expensing it would increase net income",
                "Only intangible items are expensed",
              ],
              answer: 0,
              explanation:
                "The machine helps earn revenue for ten years, so its cost is matched to those years as depreciation. Expensing it at once would understate profit in year one and overstate it later.",
            },
          ],
        },
        {
          id: "ib-statements-5",
          title: "How the statements link",
          teach:
            "The three statements are one system. Net income goes two places: into retained earnings within equity on the balance sheet, and to the top of the cash flow statement. Non-cash expenses such as depreciation are added back in CFO and reduce PP&E. Changes in working capital items (receivables, inventory, payables) appear in CFO: an asset going up uses cash, a liability going up provides cash. Capex in CFI increases PP&E; debt and share issues in CFF change debt and equity. The net change in cash lands as the cash balance. Retained earnings = old retained earnings + net income - dividends. Asked for the two statements from which you could rebuild the third, pick the income statement and balance sheet: the cash flow statement can be derived from a before-and-after balance sheet plus the income statement.",
          keyPoints: [
            "Net income goes to retained earnings and to the top of the cash flow statement.",
            "An asset going up uses cash; a liability going up provides cash.",
            "Cash and retained earnings are the plugs that make the balance sheet balance.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "ib-statements-5-1",
              prompt:
                "Net income from the income statement flows into ___ within shareholders' equity.",
              options: ["retained earnings", "accounts payable", "cash", "PP&E"],
              answer: 0,
              explanation:
                "Profit not paid out as dividends accumulates in retained earnings. Cash moves too, but through the cash flow statement, and by a different amount.",
            },
            {
              kind: "truefalse",
              id: "ib-statements-5-2",
              prompt: "Net income appears at the top of the cash flow statement.",
              answer: true,
              explanation:
                "CFO starts with net income and then adjusts it for non-cash items and working capital to reach the cash actually generated by operations.",
            },
            {
              kind: "order",
              id: "ib-statements-5-3",
              prompt: "Order the chain from a year's profit to the cash balance.",
              steps: [
                "Net income is computed on the income statement",
                "Net income starts cash flow from operations",
                "Non-cash expenses and working capital are adjusted",
                "Investing and financing flows are added",
                "Net change in cash updates the cash balance",
              ],
              explanation:
                "Income statement first, then down the cash flow statement section by section, and the net change in cash becomes the new cash line on the balance sheet.",
            },
            {
              kind: "numeric",
              id: "ib-statements-5-4",
              prompt:
                "Retained earnings start the year at 300. Net income is 80 and dividends paid are 30. What are closing retained earnings?",
              answer: 350,
              explanation:
                "Closing retained earnings = 300 + 80 - 30 = 350. Dividends reduce retained earnings; they are not an expense.",
              aside: "RE = old RE + net income - dividends",
            },
            {
              kind: "classify",
              id: "ib-statements-5-5",
              prompt: "Does each change use cash or provide cash?",
              buckets: ["Uses cash", "Provides cash"],
              items: [
                { text: "Inventory rises", bucket: 0 },
                { text: "Accounts payable rises", bucket: 1 },
                { text: "Accounts receivable rises", bucket: 0 },
                { text: "Deferred revenue rises", bucket: 1 },
                { text: "Capex", bucket: 0 },
                { text: "Debt raised", bucket: 1 },
              ],
              explanation:
                "An asset going up (inventory, receivables, PP&E) uses cash. A liability going up (payables, deferred revenue, debt) provides cash.",
            },
            {
              kind: "choice",
              id: "ib-statements-5-6",
              prompt:
                "If you could see only two statements and had to rebuild the third, which two would you choose?",
              options: [
                "Income statement and balance sheet",
                "Cash flow statement and balance sheet",
                "Income statement and cash flow statement",
                "Any two; each pair works equally well",
              ],
              answer: 0,
              explanation:
                "With a before-and-after balance sheet and the income statement you can rebuild the cash flow statement from the changes in each line. The other pairs leave gaps.",
            },
            {
              kind: "numeric",
              id: "ib-statements-5-7",
              prompt:
                "Net income 60, depreciation 10, accounts receivable up 15, accounts payable up 5. What is cash flow from operations?",
              answer: 60,
              explanation:
                "CFO = 60 + 10 - 15 + 5 = 60. The receivable increase uses cash (customers have not paid yet); the payable increase provides cash (the company has not paid yet).",
            },
            {
              kind: "truefalse",
              id: "ib-statements-5-8",
              prompt: "An increase in accounts receivable increases cash flow from operations.",
              answer: false,
              explanation:
                "Receivables rising means revenue was booked but the cash has not arrived, so CFO is reduced. An asset going up uses cash.",
            },
            {
              kind: "match",
              id: "ib-statements-5-9",
              prompt: "Match each flow to its balance sheet effect.",
              pairs: [
                ["Capex", "Raises PP&E"],
                ["Depreciation", "Lowers PP&E and is added back in CFO"],
                ["Debt raised", "Raises cash and liabilities"],
                ["Dividends paid", "Lower cash and retained earnings"],
              ],
              explanation:
                "Investing flows change PP&E, financing flows change debt and equity, and non-cash expenses move PP&E down while being reversed in CFO.",
            },
            {
              kind: "numeric",
              id: "ib-statements-5-10",
              prompt:
                "A company earns net income of 100, pays dividends of 40 and issues no shares. By how much does total shareholders' equity change? (negative for a fall)",
              answer: 60,
              explanation:
                "Equity rises by net income and falls by dividends: +100 - 40 = +60. Retained earnings carries the whole change.",
            },
          ],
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
          teach:
            "Every walkthrough uses the same route: income statement first, then cash flow statement, then balance sheet, so you can check at the end that it balances. The classic: depreciation rises by 10 at a 40% tax rate. Income statement: operating income falls 10, tax falls 4, so net income falls 6. Cash flow statement: start with net income down 6, add back the 10 of depreciation because no cash left, so cash is up 4. Balance sheet: cash up 4 and PP&E down 10, so assets are down 6; retained earnings down 6 on the other side. It balances. The only reason a non-cash expense moves cash is tax: depreciation is deductible and tax is paid in cash, so the company pays 4 less. Always state the tax rate.",
          keyPoints: [
            "Order: income statement, then cash flow statement, then balance sheet, then check it balances.",
            "Depreciation up 10 at 40% tax: net income down 6, cash up 4, PP&E down 10, equity down 6.",
            "A non-cash expense changes cash only through the tax it saves.",
          ],
          exercises: [
            {
              kind: "order",
              id: "ib-walkthroughs-1-1",
              prompt: "Put the steps for walking a change through the statements in order.",
              steps: [
                "Income statement: find the change in net income",
                "Cash flow statement: start from net income, add back non-cash items",
                "Cash flow statement: find the change in cash",
                "Balance sheet: update cash and the other items",
                "Check that assets still equal liabilities plus equity",
              ],
              explanation:
                "Income statement, cash flow statement, balance sheet, in that order, so the balance check comes last and confirms nothing was missed.",
            },
            {
              kind: "fill",
              id: "ib-walkthroughs-1-2",
              prompt:
                "The reason to go income statement, then cash flow statement, then ___ is that you can check it balances at the end.",
              options: ["balance sheet", "retained earnings", "tax", "revenue"],
              answer: 0,
              explanation:
                "The balance sheet comes last because it collects the net income (into retained earnings) and the change in cash from the other two, and must still balance.",
            },
            {
              kind: "numeric",
              id: "ib-walkthroughs-1-3",
              prompt:
                "Depreciation rises by 10 at a 40% tax rate. What is the change in net income? (negative for a fall)",
              answer: -6,
              explanation:
                "Operating income down 10; tax falls by 40% x 10 = 4; net income down 10 - 4 = 6. The expense is partly offset by the tax it saves.",
            },
            {
              kind: "numeric",
              id: "ib-walkthroughs-1-4",
              prompt:
                "Same change: depreciation up 10 at a 40% tax rate. What is the change in cash? (negative for a fall)",
              answer: 4,
              explanation:
                "Net income down 6, then add back the 10 of depreciation because no cash left: -6 + 10 = +4. The 4 is the tax saved.",
            },
            {
              kind: "truefalse",
              id: "ib-walkthroughs-1-5",
              prompt: "Depreciation rising by 10 reduces cash by 10, because it is an expense.",
              answer: false,
              explanation:
                "Depreciation is non-cash. The cash left when the asset was bought. The only cash effect now is the tax saved, so cash goes up by the tax rate times 10.",
            },
            {
              kind: "choice",
              id: "ib-walkthroughs-1-6",
              prompt: "Why does extra depreciation increase cash at all?",
              options: [
                "It is tax deductible, so the company pays less cash tax",
                "Depreciation is itself a cash inflow",
                "It increases EBITDA",
                "The company sells the asset",
              ],
              answer: 0,
              explanation:
                "Depreciation reduces taxable income and taxes are paid in cash, so cash tax falls. Depreciation creates no cash of its own, and EBITDA is measured before it.",
            },
            {
              kind: "numeric",
              id: "ib-walkthroughs-1-7",
              prompt:
                "Depreciation up 10 at a 40% tax rate. By how much do total assets change? (negative for a fall)",
              answer: -6,
              explanation:
                "Cash up 4, PP&E down 10: total assets change by 4 - 10 = -6, matching retained earnings down 6 on the other side.",
            },
            {
              kind: "classify",
              id: "ib-walkthroughs-1-8",
              prompt:
                "Depreciation up 10 at 40% tax. Which balance sheet lines rise and which fall?",
              buckets: ["Rises", "Falls"],
              items: [
                { text: "Cash", bucket: 0 },
                { text: "PP&E", bucket: 1 },
                { text: "Retained earnings", bucket: 1 },
                { text: "Total assets", bucket: 1 },
              ],
              explanation:
                "Cash rises 4 from the tax saving; PP&E falls 10; total assets fall 6; retained earnings fall 6 with net income. Both sides are down 6, so it balances.",
            },
            {
              kind: "truefalse",
              id: "ib-walkthroughs-1-9",
              prompt:
                "EBITDA is unchanged when depreciation rises, because depreciation sits below it.",
              answer: true,
              explanation:
                "EBITDA is earnings before depreciation and amortisation, so depreciation sits below it and cannot change it. EBIT and net income fall; EBITDA does not.",
            },
            {
              kind: "numeric",
              id: "ib-walkthroughs-1-10",
              prompt:
                "Depreciation rises by 20 at a 40% tax rate. What is the change in cash? (negative for a fall)",
              answer: 8,
              explanation:
                "Net income down 20 x (1 - 0.4) = 12; add back 20: cash up 8. Shortcut: cash change = depreciation x tax rate = 20 x 0.4 = 8.",
            },
          ],
        },
        {
          id: "ib-walkthroughs-2",
          title: "Any tax rate, and write-downs",
          teach:
            "Generalise the rule. For a deductible non-cash expense D at tax rate t, net income falls by D x (1 - t) and cash rises by D x t. At 25% tax, depreciation up 10 gives net income down 7.5 and cash up 2.5. A question with no tax rate has no single answer: ask. An asset write-down is the same pattern at a larger scale. Write down an asset by 100 at 40% tax: net income down 60; the CFS adds back the 100 non-cash charge, so cash is up 40; balance sheet: asset down 100, cash up 40, assets down 60, equity down 60. The mirror is a debt write-down: a gain, so net income rises 60, the gain is subtracted on the CFS, and cash falls 40 (the tax on the gain).",
          keyPoints: [
            "Non-cash deductible expense D at rate t: net income -D x (1 - t), cash +D x t.",
            "Asset write-down of 100 at 40%: net income -60, cash +40, assets -60, equity -60.",
            "A debt write-down is a gain: net income up, cash down by the tax on it.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "ib-walkthroughs-2-1",
              prompt:
                "For a non-cash deductible expense, the cash saving equals the expense multiplied by the ___.",
              options: ["tax rate", "interest rate", "gross margin", "share count"],
              answer: 0,
              explanation:
                "The expense itself costs no cash; it only lowers taxable income, so the cash saved is the expense times the tax rate.",
            },
            {
              kind: "numeric",
              id: "ib-walkthroughs-2-2",
              prompt:
                "Depreciation rises by 10 at a 25% tax rate. Change in net income? (negative for a fall)",
              answer: -7.5,
              explanation:
                "Net income change = -10 x (1 - 0.25) = -7.5. Tax saved is 2.5, so the expense only costs 7.5 after tax.",
              aside: "net income change = -D x (1 - t)",
            },
            {
              kind: "numeric",
              id: "ib-walkthroughs-2-3",
              prompt:
                "Depreciation rises by 10 at a 25% tax rate. Change in cash? (negative for a fall)",
              answer: 2.5,
              explanation:
                "Cash change = D x t = 10 x 0.25 = +2.5. Or: net income -7.5, add back 10, cash +2.5.",
              aside: "cash change = D x t",
            },
            {
              kind: "truefalse",
              id: "ib-walkthroughs-2-4",
              prompt: "The cash effect of extra depreciation is the same whatever the tax rate.",
              answer: false,
              explanation:
                "The cash effect is depreciation times the tax rate, so it changes with the rate. Guides use 40%, 25% and 21%; stating or asking for the rate is part of a correct answer.",
            },
            {
              kind: "numeric",
              id: "ib-walkthroughs-2-5",
              prompt:
                "Depreciation rises by 10 at a 21% tax rate. Change in net income? (negative for a fall)",
              answer: -7.9,
              explanation:
                "Net income change = -10 x (1 - 0.21) = -10 x 0.79 = -7.9. Cash would be up 2.1.",
              aside: "net income change = -D x (1 - t)",
            },
            {
              kind: "choice",
              id: "ib-walkthroughs-2-6",
              prompt: "An asset is written down by 100 at a 40% tax rate. What happens to cash?",
              options: [
                "Up 40: the write-down is non-cash but saves tax",
                "Down 100: the asset's value is lost",
                "Down 60: the net income effect",
                "Unchanged: a write-down never touches cash",
              ],
              answer: 0,
              explanation:
                "Net income falls 60, the 100 non-cash charge is added back, so cash rises 40. The lost value is not a cash loss; the tax saving is a cash gain.",
            },
            {
              kind: "numeric",
              id: "ib-walkthroughs-2-7",
              prompt:
                "An asset is written down by 100 at a 40% tax rate. Change in total assets? (negative for a fall)",
              answer: -60,
              explanation:
                "Asset down 100, cash up 40: total assets -100 + 40 = -60. Equity is also down 60, so it balances.",
            },
            {
              kind: "order",
              id: "ib-walkthroughs-2-8",
              prompt: "Walk an asset write-down of 100 at 40% tax through the statements.",
              steps: [
                "Pre-tax income down 100, net income down 60",
                "Add back the 100 non-cash write-down in CFO",
                "Cash up 40",
                "Asset down 100, cash up 40, total assets down 60",
                "Retained earnings down 60; it balances",
              ],
              explanation:
                "Same route as always: income statement to net income, cash flow statement to cash, balance sheet to the check.",
            },
            {
              kind: "truefalse",
              id: "ib-walkthroughs-2-9",
              prompt:
                "When 100 of debt is written down at a 40% tax rate, net income rises by 60 and cash falls by 40.",
              answer: true,
              explanation:
                "Writing down a liability is a gain of 100, taxed at 40%, so net income is up 60. The gain is non-cash and is subtracted on the CFS; only the 40 of tax is cash, so cash falls 40.",
            },
            {
              kind: "numeric",
              id: "ib-walkthroughs-2-10",
              prompt:
                "A deductible non-cash expense of 200 is booked at a 30% tax rate. Change in cash? (negative for a fall)",
              answer: 60,
              explanation:
                "Cash change = 200 x 0.30 = +60. Net income falls 200 x 0.70 = 140, then the 200 is added back: -140 + 200 = +60.",
              aside: "cash change = D x t",
            },
          ],
        },
        {
          id: "ib-walkthroughs-3",
          title: "Inventory and working capital",
          teach:
            "Buying inventory does not touch the income statement. Buy 10 of inventory for cash: no revenue, no expense. Cash flow statement: inventory, an asset, rises 10, so cash flow from operations falls 10. Balance sheet: inventory up 10, cash down 10, total assets unchanged. The cost hits the income statement only when the goods are sold, as COGS. Sell them for 20 at a 40% tax rate: revenue 20, COGS 10, operating income up 10, net income up 6. CFS: net income up 6, inventory down 10 is a source of cash, so cash is up 16. Balance sheet: cash up 16, inventory down 10, assets up 6, equity up 6. Bankers use operating working capital: (current assets - cash) - (current liabilities - debt). Negative working capital can be a sign of efficiency, not distress.",
          keyPoints: [
            "Buying inventory: no income statement effect; inventory up, cash down.",
            "Selling it for 20 at cost 10 and 40% tax: net income up 6, cash up 16.",
            "Operating working capital = (current assets - cash) - (current liabilities - debt).",
          ],
          exercises: [
            {
              kind: "truefalse",
              id: "ib-walkthroughs-3-1",
              prompt: "Buying 10 of inventory for cash reduces net income by 10.",
              answer: false,
              explanation:
                "Nothing has been sold, so there is no expense yet. One asset (inventory) replaces another (cash). The cost becomes COGS only when the goods are sold.",
            },
            {
              kind: "numeric",
              id: "ib-walkthroughs-3-2",
              prompt:
                "Inventory is bought for 10 in cash and not yet sold. Change in total assets? (negative for a fall)",
              answer: 0,
              explanation:
                "Inventory up 10, cash down 10: total assets change by +10 - 10 = 0. Cash flow from operations is down 10, though.",
            },
            {
              kind: "choice",
              id: "ib-walkthroughs-3-3",
              prompt: "When does the cost of inventory reach the income statement?",
              options: [
                "When the goods are sold, as COGS",
                "When the inventory is bought",
                "When the supplier is paid",
                "Evenly over the months it is held",
              ],
              answer: 0,
              explanation:
                "Accrual accounting matches the cost to the sale. Buying and paying move balance sheet and cash lines; only the sale creates an expense.",
            },
            {
              kind: "numeric",
              id: "ib-walkthroughs-3-4",
              prompt:
                "Inventory that cost 10 is sold for 20 at a 40% tax rate. Change in net income? (negative for a fall)",
              answer: 6,
              explanation:
                "Revenue 20 - COGS 10 = operating income up 10. Tax 40% x 10 = 4. Net income up 6.",
            },
            {
              kind: "numeric",
              id: "ib-walkthroughs-3-5",
              prompt:
                "Same sale: inventory that cost 10 sold for 20 at a 40% tax rate. Change in cash? (negative for a fall)",
              answer: 16,
              explanation:
                "Net income up 6, and inventory falling by 10 is a source of cash: 6 + 10 = 16. The trap is forgetting that the inventory already paid for is released.",
            },
            {
              kind: "fill",
              id: "ib-walkthroughs-3-6",
              prompt:
                "Operating working capital excludes cash from current assets and ___ from current liabilities.",
              options: ["debt", "accounts payable", "accrued expenses", "deferred revenue"],
              answer: 0,
              explanation:
                "Cash and debt are financing items, not operating ones, so bankers strip both out. Payables, accruals and deferred revenue stay in as operating liabilities.",
            },
            {
              kind: "classify",
              id: "ib-walkthroughs-3-7",
              prompt: "Is each item a current asset or a current liability?",
              buckets: ["Current asset", "Current liability"],
              items: [
                { text: "Inventory", bucket: 0 },
                { text: "Accounts payable", bucket: 1 },
                { text: "Accounts receivable", bucket: 0 },
                { text: "Accrued expenses", bucket: 1 },
                { text: "Deferred revenue", bucket: 1 },
              ],
              explanation:
                "Inventory and receivables are assets expected to turn into cash within a year. Payables, accruals and deferred revenue are obligations due within a year.",
            },
            {
              kind: "numeric",
              id: "ib-walkthroughs-3-8",
              prompt:
                "Current assets 300 including cash 50; current liabilities 200 including debt 80. What is operating working capital?",
              answer: 130,
              explanation:
                "(300 - 50) - (200 - 80) = 250 - 120 = 130. Plain working capital would be 300 - 200 = 100.",
              aside: "OWC = (current assets - cash) - (current liabilities - debt)",
            },
            {
              kind: "truefalse",
              id: "ib-walkthroughs-3-9",
              prompt:
                "A subscription business with large deferred revenue can run negative working capital as a sign of efficiency.",
              answer: true,
              explanation:
                "Customers pay before the service is delivered, so a big liability sits against little inventory or receivables. Negative working capital signals distress only when customers pay slowly and debt is high.",
            },
            {
              kind: "choice",
              id: "ib-walkthroughs-3-10",
              prompt:
                "Which business most plausibly runs negative working capital as a sign of efficiency rather than trouble?",
              options: [
                "A subscription software company collecting cash up front",
                "A machinery maker paid 90 days after delivery",
                "A property developer holding land for years",
                "A shipbuilder paid on delivery of a two-year build",
              ],
              answer: 0,
              explanation:
                "Cash collected before the service is delivered sits as deferred revenue, a large current liability, so working capital is negative while cash is healthy. The others tie cash up in assets.",
            },
          ],
        },
        {
          id: "ib-walkthroughs-4",
          title: "Debt, capex and equity moves",
          teach:
            "Financing events miss the income statement. Buy a 100 factory with 100 of new debt at the start of the year: no income statement change; capex -100 in investing and debt +100 in financing, so cash is unchanged; PP&E up 100, debt up 100. A year later, with 10% interest and 10% straight-line depreciation at 40% tax: operating income down 10, interest 10, pre-tax income down 20, net income down 12. CFS: net income -12, add back 10 depreciation, cash -2. Balance sheet: cash -2, PP&E -10, assets -12, equity -12, debt unchanged. An equity injection of 100: cash up 100, equity up 100. A dividend of 100: cash down 100, retained earnings down 100. A buyback of 100 is the same except the share count falls. A dividend recap leaves cash unchanged: debt up, equity down.",
          keyPoints: [
            "Capex funded by debt: no income statement effect; PP&E and debt both up 100, cash flat.",
            "A year on at 10% interest, 10% depreciation, 40% tax: net income -12, cash -2.",
            "Dividends and buybacks cut cash and equity; a buyback also cuts the share count.",
          ],
          exercises: [
            {
              kind: "truefalse",
              id: "ib-walkthroughs-4-1",
              prompt:
                "Buying a factory for 100 with 100 of new debt changes net income in the year of purchase.",
              answer: false,
              explanation:
                "The purchase is capex, not an expense, and borrowing is not income. Nothing reaches the income statement until depreciation and interest start.",
            },
            {
              kind: "classify",
              id: "ib-walkthroughs-4-2",
              prompt: "Which section of the cash flow statement holds each item?",
              buckets: ["Investing", "Financing"],
              items: [
                { text: "Capex of 100", bucket: 0 },
                { text: "Debt raised of 100", bucket: 1 },
                { text: "Dividend paid", bucket: 1 },
                { text: "Acquisition of a company", bucket: 0 },
              ],
              explanation:
                "Buying assets or businesses is investing. Money from or to lenders and shareholders (debt, dividends, buybacks, share issues) is financing.",
            },
            {
              kind: "numeric",
              id: "ib-walkthroughs-4-3",
              prompt:
                "One year after the debt-funded 100 factory: 10% interest on the 100 of debt, depreciation 10, tax rate 40%. Change in net income? (negative for a fall)",
              answer: -12,
              explanation:
                "Operating income down 10 (depreciation), interest 10, so pre-tax income down 20. Tax saved 40% x 20 = 8. Net income down 20 - 8 = 12.",
            },
            {
              kind: "numeric",
              id: "ib-walkthroughs-4-4",
              prompt:
                "Same case: interest 10, depreciation 10, 40% tax. Change in cash over the year? (negative for a fall)",
              answer: -2,
              explanation:
                "Net income -12, add back 10 of non-cash depreciation: cash -2. The interest of 10 is a real cash cost, offset by 8 of tax saved.",
            },
            {
              kind: "numeric",
              id: "ib-walkthroughs-4-5",
              prompt:
                "Same case after one year: cash -2, depreciation 10. Change in total assets? (negative for a fall)",
              answer: -12,
              explanation:
                "Cash down 2 and PP&E down 10: assets -12. Debt is unchanged, equity down 12 with net income. It balances.",
            },
            {
              kind: "choice",
              id: "ib-walkthroughs-4-6",
              prompt: "A company raises 100 of new equity for cash. Which is right?",
              options: [
                "Cash up 100, equity up 100, no income statement effect",
                "Cash up 100, revenue up 100",
                "Cash up 100, debt up 100",
                "Equity up 100, retained earnings up 100",
              ],
              answer: 0,
              explanation:
                "Selling shares is a financing inflow: cash and share capital both rise. It is not revenue, not debt, and it does not touch retained earnings.",
            },
            {
              kind: "numeric",
              id: "ib-walkthroughs-4-7",
              prompt:
                "A company pays a dividend of 100 in cash. Change in total shareholders' equity? (negative for a fall)",
              answer: -100,
              explanation:
                "Cash down 100, retained earnings down 100. No income statement effect: dividends are a distribution of profit, not an expense.",
            },
            {
              kind: "truefalse",
              id: "ib-walkthroughs-4-8",
              prompt:
                "A share buyback and a dividend of the same size both reduce cash and equity, but only the buyback reduces the share count.",
              answer: true,
              explanation:
                "Both return cash to shareholders and lower book equity. A buyback retires shares, which is why it lifts EPS; a dividend leaves the count unchanged.",
            },
            {
              kind: "fill",
              id: "ib-walkthroughs-4-9",
              prompt:
                "In a dividend recap, debt rises and ___ falls by the same amount, leaving cash unchanged.",
              options: ["equity", "cash", "PP&E", "net income"],
              answer: 0,
              explanation:
                "The company borrows and pays the proceeds straight out as a dividend. The debt inflow and the dividend outflow cancel on the CFS; the balance sheet swaps equity for debt.",
            },
            {
              kind: "numeric",
              id: "ib-walkthroughs-4-10",
              prompt:
                "The factory case with a 25% tax rate instead: interest 10, depreciation 10. Change in net income after one year? (negative for a fall)",
              answer: -15,
              explanation:
                "Pre-tax income down 20. Tax saved 25% x 20 = 5. Net income down 20 - 5 = 15. Cash would be -15 + 10 = -5.",
            },
          ],
        },
        {
          id: "ib-walkthroughs-5",
          title: "Deferred revenue, accruals and stock comp",
          teach:
            "A liability going up provides cash. Collect 120 up front for a 12-month subscription with nothing delivered: no income statement effect; cash up 120, deferred revenue up 120. Four months in, 40 has been delivered: revenue 40, tax at 25% is 10, net income 30; cash is up 110 overall (120 collected less 10 of tax), balancing deferred revenue 80 plus retained earnings 30. Accrued compensation up 10 at 40% tax: expense 10, net income down 6, but nothing has been paid, so the CFS adds back the liability increase and cash is up 4. Stock-based compensation of 100 with no tax: net income down 100, add back 100 non-cash, cash unchanged; retained earnings down 100, APIC up 100, total equity unchanged. SBC goes to APIC, never a liability, and its real cost is dilution.",
          keyPoints: [
            "Deferred revenue up is cash in with no revenue yet; it becomes revenue as the service is delivered.",
            "Accrued expense up 10 at 40% tax: net income -6, cash +4.",
            "SBC of 100, no tax: net income -100, cash flat, total equity flat (retained earnings -100, APIC +100).",
          ],
          exercises: [
            {
              kind: "fill",
              id: "ib-walkthroughs-5-1",
              prompt:
                "An increase in a liability such as deferred revenue is a ___ of cash on the cash flow statement.",
              options: ["source", "use", "write-down", "dividend"],
              answer: 0,
              explanation:
                "A liability rising means the company has received something (cash, or goods) it has not yet paid for or delivered on, so cash is higher than net income suggests.",
            },
            {
              kind: "numeric",
              id: "ib-walkthroughs-5-2",
              prompt:
                "A company collects 120 up front for a 12-month service and has delivered nothing yet. Change in net income? (negative for a fall)",
              answer: 0,
              explanation:
                "No service performed, no revenue, no expense: net income is unchanged. The 120 is deferred revenue, a liability.",
            },
            {
              kind: "numeric",
              id: "ib-walkthroughs-5-3",
              prompt:
                "Same 120 collected up front, nothing delivered. Change in cash? (negative for a fall)",
              answer: 120,
              explanation:
                "Net income 0, plus the 120 increase in deferred revenue as an operating inflow: cash up 120.",
            },
            {
              kind: "numeric",
              id: "ib-walkthroughs-5-4",
              prompt:
                "Four months in, 40 of the 120 has been delivered and tax on recognised revenue is 25%. Change in net income since the cash was collected? (negative for a fall)",
              answer: 30,
              explanation:
                "Revenue 40, tax 25% x 40 = 10, net income up 30. Deferred revenue has fallen from 120 to 80.",
            },
            {
              kind: "numeric",
              id: "ib-walkthroughs-5-5",
              prompt:
                "Accrued compensation rises by 10 (the expense is recognised but not paid) at a 40% tax rate. Change in cash? (negative for a fall)",
              answer: 4,
              explanation:
                "Net income down 10 x (1 - 0.4) = 6. The accrued liability up 10 is added back in CFO: -6 + 10 = +4. The 4 is the tax saved on an expense not yet paid.",
            },
            {
              kind: "choice",
              id: "ib-walkthroughs-5-6",
              prompt:
                "Stock-based compensation of 100 is expensed with no tax effect. Which balance sheet change is right?",
              options: [
                "Retained earnings down 100, APIC up 100, total equity unchanged",
                "A liability of 100 is recorded",
                "Cash down 100",
                "Total equity down 100",
              ],
              answer: 0,
              explanation:
                "Equity-settled awards are paid in shares, so the credit goes to APIC, not a liability. Retained earnings fall with net income and APIC rises by the same 100.",
            },
            {
              kind: "truefalse",
              id: "ib-walkthroughs-5-7",
              prompt:
                "Stock-based compensation reduces cash, so it is subtracted on the cash flow statement.",
              answer: false,
              explanation:
                "SBC is paid in shares, not cash. It is a non-cash expense, so it is added back in CFO, like depreciation.",
            },
            {
              kind: "classify",
              id: "ib-walkthroughs-5-8",
              prompt: "Does each item sit in liabilities or in equity?",
              buckets: ["Liability", "Equity"],
              items: [
                { text: "Deferred revenue", bucket: 0 },
                { text: "Accrued compensation", bucket: 0 },
                { text: "APIC", bucket: 1 },
                { text: "Retained earnings", bucket: 1 },
                { text: "Debt", bucket: 0 },
              ],
              explanation:
                "Deferred revenue, accruals and debt are obligations to outsiders. APIC (paid-in capital, where SBC lands) and retained earnings belong to the shareholders.",
            },
            {
              kind: "numeric",
              id: "ib-walkthroughs-5-9",
              prompt:
                "A company recognises 300 of revenue this period from a 1,200 subscription prepaid last period, at a 25% tax rate. Change in cash this period? (negative for a fall)",
              answer: -75,
              explanation:
                "Net income up 300 x 0.75 = 225. Deferred revenue falls 300, a use of cash: 225 - 300 = -75. Only the tax leaves; the cash came in last period.",
            },
            {
              kind: "truefalse",
              id: "ib-walkthroughs-5-10",
              prompt:
                "The real cost of stock-based compensation to existing shareholders is dilution, not cash.",
              answer: true,
              explanation:
                "No cash leaves, but new shares are created, so each existing share owns a smaller slice. Treating SBC as free because it is non-cash is the classic mistake.",
            },
          ],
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
          teach:
            "Book tax and cash tax differ because the rules differ: book accounts use straight-line depreciation, tax accounts use accelerated depreciation. The gap is temporary and is tracked as a deferred tax liability (DTL) or asset (DTA). A DTL arises when tax expense is booked but not yet paid in cash; a DTA when cash tax is paid before the expense is booked. In M&A, an asset write-up creates a DTL of write-up x tax rate; a write-down creates a DTA of write-down x tax rate. Example: book depreciation falls by 50 because a useful life is extended, tax depreciation is unchanged, 20% rate. Net income is up 40; the CFS reverses the 50 and adds 10 of deferred tax, so cash is unchanged. Net operating losses (NOLs) are past losses that reduce future taxable income.",
          keyPoints: [
            "DTL: tax booked but not yet paid; DTA: tax paid before it is booked.",
            "DTL on a write-up = write-up x tax rate; DTA on a write-down = write-down x tax rate.",
            "If only book depreciation changes, cash tax is unchanged and the difference is deferred tax.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "ib-accounting-1-1",
              prompt:
                "When tax expense is booked on the income statement but not yet paid in cash, the company records a deferred tax ___.",
              options: ["liability", "asset", "credit", "refund"],
              answer: 0,
              explanation:
                "Tax booked but not paid is an amount still owed, so it is a liability. A deferred tax asset is the reverse: cash tax paid before the expense is booked.",
            },
            {
              kind: "truefalse",
              id: "ib-accounting-1-2",
              prompt:
                "Tax accounts typically use accelerated depreciation while book accounts use straight-line depreciation.",
              answer: true,
              explanation:
                "That difference is the most common source of a deferred tax liability: more tax depreciation early means less cash tax now and more later.",
            },
            {
              kind: "numeric",
              id: "ib-accounting-1-3",
              prompt:
                "An asset is written up by 200 in an acquisition at a 25% tax rate. What deferred tax liability is created?",
              answer: 50,
              explanation:
                "DTL = write-up x tax rate = 200 x 0.25 = 50. The extra book depreciation on the write-up will not be tax deductible.",
              aside: "DTL = write-up x tax rate",
            },
            {
              kind: "choice",
              id: "ib-accounting-1-4",
              prompt:
                "Book depreciation falls by 50 because a useful life is extended; tax depreciation is unchanged; tax rate 20%. What happens to cash?",
              options: [
                "Unchanged: the extra 10 of book tax is deferred, not paid",
                "Down 10: the company pays more tax",
                "Up 40: net income is higher",
                "Up 50: depreciation is lower",
              ],
              answer: 0,
              explanation:
                "Cash tax follows the tax books, which did not change. Net income is up 40, the CFS reverses the 50 lower add-back and adds 10 of deferred tax: +40 - 50 + 10 = 0.",
            },
            {
              kind: "numeric",
              id: "ib-accounting-1-5",
              prompt:
                "Same case: book depreciation down 50, tax rate 20%, tax depreciation unchanged. Change in net income? (negative for a fall)",
              answer: 40,
              explanation:
                "Pre-tax income up 50, book tax up 20% x 50 = 10, net income up 40. The 10 of tax is booked as a DTL rather than paid.",
            },
            {
              kind: "classify",
              id: "ib-accounting-1-6",
              prompt:
                "Does each situation create a deferred tax asset or a deferred tax liability?",
              buckets: ["Deferred tax asset", "Deferred tax liability"],
              items: [
                { text: "Asset write-up in a deal", bucket: 1 },
                { text: "Asset write-down", bucket: 0 },
                { text: "Accelerated tax depreciation ahead of book", bucket: 1 },
                { text: "Cash tax paid before the expense is booked", bucket: 0 },
              ],
              explanation:
                "Anything that defers cash tax (write-ups, faster tax depreciation) creates a DTL. Anything that pays or will relieve tax ahead of book (write-downs, early cash tax) creates a DTA.",
            },
            {
              kind: "numeric",
              id: "ib-accounting-1-7",
              prompt:
                "An asset is written down by 80 at a 25% tax rate. What deferred tax asset arises?",
              answer: 20,
              explanation: "DTA = write-down x tax rate = 80 x 0.25 = 20.",
              aside: "DTA = write-down x tax rate",
            },
            {
              kind: "truefalse",
              id: "ib-accounting-1-8",
              prompt:
                "A deferred tax liability means the company has already paid more tax in cash than it has booked.",
              answer: false,
              explanation:
                "That describes a deferred tax asset. A DTL is the opposite: tax has been booked as an expense but the cash payment comes later.",
            },
            {
              kind: "fill",
              id: "ib-accounting-1-9",
              prompt: "Net operating losses carried forward reduce future ___ income.",
              options: ["taxable", "operating", "interest", "gross"],
              answer: 0,
              explanation:
                "An NOL is a past loss the tax authority lets the company set against future profits, cutting the tax bill. It does not change operating or gross income.",
            },
          ],
        },
        {
          id: "ib-accounting-2",
          title: "Goodwill, intangibles and EBITDA add-backs",
          teach:
            "When a buyer pays more than the book value of the seller's equity, the premium is recorded as goodwill and other intangibles. First pass: goodwill = equity purchase price - seller's book equity. Goodwill is not amortised; it changes only on impairment (the buyer reassesses what it bought and finds it worth less, classically because it overpaid) or on another acquisition. Other intangibles are amortised, which hits pre-tax income. EBITDA is earnings before interest, tax, depreciation and amortisation. Analysts adjust it by adding back non-recurring items that hit operating income: restructuring charges, impairments, write-downs, legal costs. D&A and sometimes SBC are added back because they are non-cash, not because they are non-recurring. EBITDA ignores capex, interest and debt maturities, so a company can post positive EBITDA for years and still go bankrupt.",
          keyPoints: [
            "Goodwill = purchase price - seller's book equity, first pass; it is impaired, never amortised.",
            "Other intangibles are amortised and hit pre-tax income.",
            "Add back non-recurring operating items; D&A and SBC are non-cash, not non-recurring.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "ib-accounting-2-1",
              prompt: "Goodwill is written down only through ___, never through amortisation.",
              options: ["impairment", "depreciation", "capex", "dividends"],
              answer: 0,
              explanation:
                "Goodwill stays on the balance sheet until the acquirer concludes the acquired business is worth less than it paid and impairs it.",
            },
            {
              kind: "numeric",
              id: "ib-accounting-2-2",
              prompt:
                "A buyer pays 1,000 for a company whose book equity is 600. First-pass goodwill?",
              answer: 400,
              explanation:
                "Goodwill = 1,000 - 600 = 400, the premium over book value (before any write-ups of specific assets).",
              aside: "goodwill = purchase price - seller's book equity",
            },
            {
              kind: "truefalse",
              id: "ib-accounting-2-3",
              prompt: "Goodwill is amortised over a fixed number of years like other intangibles.",
              answer: false,
              explanation:
                "Goodwill is tested for impairment, not amortised. Other acquired intangibles (customer lists, patents) are amortised over their lives.",
            },
            {
              kind: "choice",
              id: "ib-accounting-2-4",
              prompt: "When does goodwill on a balance sheet increase?",
              options: [
                "When the company makes an acquisition and pays above the fair value of net assets",
                "Every year, as the brand grows",
                "When the share price rises",
                "When the company spends on marketing",
              ],
              answer: 0,
              explanation:
                "Goodwill is only created in acquisitions. A company's own brand value, share price and marketing spend never create goodwill on its own balance sheet.",
            },
            {
              kind: "numeric",
              id: "ib-accounting-2-5",
              prompt:
                "Net income 50, tax 20, interest 30, depreciation 40, amortisation 10. What is EBITDA?",
              answer: 150,
              explanation: "Add everything back: 50 + 20 + 30 + 40 + 10 = 150. EBIT would be 100.",
            },
            {
              kind: "classify",
              id: "ib-accounting-2-6",
              prompt: "Should each item be added back to EBITDA as non-recurring, or left in?",
              buckets: ["Add back", "Leave in"],
              items: [
                { text: "Restructuring charge", bucket: 0 },
                { text: "Goodwill impairment", bucket: 0 },
                { text: "Regular salaries", bucket: 1 },
                { text: "Cost of goods sold", bucket: 1 },
                { text: "Disaster expense", bucket: 0 },
              ],
              explanation:
                "One-off items that hit operating income (restructuring, impairments, disasters, legal costs) are added back. Ordinary running costs stay in.",
            },
            {
              kind: "choice",
              id: "ib-accounting-2-7",
              prompt:
                "A company reports positive EBITDA every year yet goes bankrupt. Which explanation fits?",
              options: [
                "Heavy capex and interest that EBITDA ignores",
                "EBITDA must have been negative after all",
                "It paid too little tax",
                "Its depreciation was too low",
              ],
              answer: 0,
              explanation:
                "EBITDA excludes capex, interest and debt repayments. A company with heavy capex, unaffordable interest or a maturity it cannot refinance can fail with positive EBITDA.",
            },
            {
              kind: "truefalse",
              id: "ib-accounting-2-8",
              prompt:
                "D&A is added back to get EBITDA because it is non-cash, not because it is non-recurring.",
              answer: true,
              explanation:
                "Depreciation recurs every year. It is excluded because no cash leaves, which is a different reason from the one-off items added back as adjustments.",
            },
            {
              kind: "numeric",
              id: "ib-accounting-2-9",
              prompt: "EBITDA is 200, depreciation 30 and amortisation 20. What is EBIT?",
              answer: 150,
              explanation: "EBIT = EBITDA - D&A = 200 - 30 - 20 = 150.",
            },
            {
              kind: "choice",
              id: "ib-accounting-2-10",
              prompt: "How does amortisation of acquired intangibles differ from goodwill?",
              options: [
                "Intangibles are amortised each year and reduce pre-tax income; goodwill is only impaired",
                "Goodwill is amortised faster than intangibles",
                "Intangibles never change after the deal closes",
                "Amortisation is a cash cost while impairment is not",
              ],
              answer: 0,
              explanation:
                "Both are non-cash. The difference is timing: intangibles come down on a schedule through amortisation; goodwill comes down only when it is impaired.",
            },
          ],
        },
        {
          id: "ib-accounting-3",
          title: "Leases and quality of earnings",
          teach:
            "Both regimes put leases on the balance sheet; the income statements differ. IFRS 16 has one lessee model: every lease creates a lease liability and a right-of-use asset; the asset is depreciated and the liability accrues interest, both below EBITDA, so EBITDA rises by roughly the rent. US GAAP ASC 842 keeps operating leases: one straight-line lease cost in operating expenses, above EBITDA. Example: a five-year lease of 100 a year. Year 1 EBITDA is 200 under US GAAP and 300 under IFRS 16, total cost 500 under both. Never mix regimes in a peer group; for mixed groups use EBITDAR with lease liabilities in EV. Quality of earnings red flags: revenue pulled forward, operating costs capitalised (WorldCom), operating cash flow lagging net income, receivables outgrowing revenue, recurring one-off charges, a widening GAAP to non-GAAP gap.",
          keyPoints: [
            "IFRS 16: depreciation and interest below EBITDA, so EBITDA is higher than under an ASC 842 operating lease.",
            "Same rent, same total cost over the lease; only the timing and the line differ.",
            "Red flags: cash from operations lagging net income, receivables outgrowing revenue, repeated one-offs.",
          ],
          exercises: [
            {
              kind: "truefalse",
              id: "ib-accounting-3-1",
              prompt:
                "Under IFRS 16, a lessee's lease cost is split into depreciation of a right-of-use asset and interest on a lease liability.",
              answer: true,
              explanation:
                "IFRS 16 treats every lease like a loan-financed purchase: the asset is depreciated and the liability accrues interest, both below EBITDA.",
            },
            {
              kind: "fill",
              id: "ib-accounting-3-2",
              prompt:
                "Under US GAAP ASC 842, an operating lease's cost is a single straight-line charge sitting ___ EBITDA.",
              options: ["above", "below", "outside", "after"],
              answer: 0,
              explanation:
                "ASC 842 keeps the operating lease classification, with the lease cost in operating expenses, so it reduces EBITDA. Only finance leases follow the IFRS 16 pattern.",
            },
            {
              kind: "numeric",
              id: "ib-accounting-3-3",
              prompt:
                "Rent is 100 a year. EBITDA is 200 with the lease cost in operating expenses (US GAAP operating lease). What is EBITDA under IFRS 16 for the same lease?",
              answer: 300,
              explanation:
                "Under IFRS 16 the 100 of rent leaves operating costs and reappears as depreciation and interest below EBITDA, so EBITDA = 200 + 100 = 300.",
            },
            {
              kind: "choice",
              id: "ib-accounting-3-4",
              prompt:
                "Why is EBITDA higher under IFRS 16 than under a US GAAP operating lease for the same lease?",
              options: [
                "Rent is replaced by depreciation and interest, which sit below EBITDA",
                "IFRS 16 ignores the lease entirely",
                "The lease payments are lower under IFRS",
                "US GAAP adds the lease liability to EBITDA",
              ],
              answer: 0,
              explanation:
                "The cash paid is the same; what changes is the line it is booked on. Moving it below EBITDA lifts EBITDA by roughly the rent.",
            },
            {
              kind: "truefalse",
              id: "ib-accounting-3-5",
              prompt:
                "Over the whole life of the lease, total expense is higher under IFRS 16 than under ASC 842.",
              answer: false,
              explanation:
                "Total cost is the sum of the payments (500 in the example) under both. IFRS 16 front-loads it because interest is higher early; ASC 842 spreads it flat.",
            },
            {
              kind: "classify",
              id: "ib-accounting-3-6",
              prompt: "Quality of earnings: is each sign a red flag or reassuring?",
              buckets: ["Red flag", "Reassuring"],
              items: [
                { text: "Receivables growing faster than revenue", bucket: 0 },
                { text: "Operating cash flow consistently below net income", bucket: 0 },
                { text: "Operating cash flow tracking net income", bucket: 1 },
                { text: "Recurring one-off charges", bucket: 0 },
                { text: "Narrow gap between GAAP and non-GAAP earnings", bucket: 1 },
              ],
              explanation:
                "Good earnings turn into cash and do not rely on repeated exceptions. Receivables outrunning revenue and persistent one-offs suggest aggressive, if legal, accounting.",
            },
            {
              kind: "choice",
              id: "ib-accounting-3-7",
              prompt:
                "WorldCom booked 3.8 billion dollars of operating costs as capex. What did this do to its reported figures?",
              options: [
                "Raised earnings and operating cash flow",
                "Lowered earnings but raised cash",
                "Had no effect on earnings",
                "Raised reported debt",
              ],
              answer: 0,
              explanation:
                "Capitalising a cost moves it out of operating expenses (higher profit) and out of CFO into investing (higher operating cash flow). Total cash is unchanged.",
            },
            {
              kind: "match",
              id: "ib-accounting-3-8",
              prompt: "Match each lease term to its meaning.",
              pairs: [
                ["Right-of-use asset", "Lessee's asset for the leased item under IFRS 16"],
                ["Lease liability", "Present value of the unpaid lease payments"],
                ["EBITDAR", "EBITDA before rent, for mixed peer groups"],
                ["Low-value exemption", "IFRS 16 only, roughly 5,000 dollars when new"],
              ],
              explanation:
                "The asset and liability are the two sides of putting a lease on the balance sheet. EBITDAR neutralises the regime difference. ASC 842 has no low-value exemption.",
            },
            {
              kind: "truefalse",
              id: "ib-accounting-3-9",
              prompt:
                "The IFRS 16 expense pattern is front-loaded because interest on the lease liability is highest early in the lease.",
              answer: true,
              explanation:
                "The liability is largest at the start, so interest is highest then and falls as it is repaid, while depreciation is flat. ASC 842's operating lease cost is flat throughout.",
            },
            {
              kind: "choice",
              id: "ib-accounting-3-10",
              prompt:
                "Net income has grown 20% a year for three years while operating cash flow has been flat. The most likely reading is",
              options: [
                "Earnings quality deserves scrutiny: profit is not turning into cash",
                "The company is highly efficient with working capital",
                "Depreciation must be rising",
                "Nothing: net income and cash never move together",
              ],
              answer: 0,
              explanation:
                "Operating cash flow consistently lagging net income is a classic red flag: revenue may be pulled forward or costs capitalised. Healthy profit eventually shows up as cash.",
            },
          ],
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
          teach:
            "Equity value is what the shareholders' stake is worth: share price x diluted shares. It is a market value; shareholders' equity on the balance sheet is a book value, and the two are rarely equal. Enterprise value (EV) is the value of the whole operating business to every investor, debt holders and shareholders together. The simple bridge: EV = equity value + debt + preferred stock + minority interest - cash. Equity value cannot be negative, since there is no negative share price or share count, but EV can be: a company with a tiny market cap and a pile of cash, or a bank, can have an EV below zero. Example: market cap 50 billion, debt 5 billion, cash 30 billion gives an EV of 25 billion.",
          keyPoints: [
            "Equity value = share price x diluted shares; a market value, not book equity.",
            "EV = equity value + debt + preferred + minority interest - cash.",
            "Equity value is never negative; EV can be.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "ib-value-1-1",
              prompt: "Equity value equals the share price multiplied by the number of ___ shares.",
              options: ["diluted", "authorised", "treasury", "preferred"],
              answer: 0,
              explanation:
                "Diluted shares count options and convertibles that will become shares. Authorised shares are a legal ceiling, and treasury shares are ones the company has bought back.",
            },
            {
              kind: "truefalse",
              id: "ib-value-1-2",
              prompt:
                "Equity value and shareholders' equity on the balance sheet are the same number.",
              answer: false,
              explanation:
                "Equity value is a market value (price x shares). Shareholders' equity is the book value from the accounts. They can differ by orders of magnitude.",
            },
            {
              kind: "numeric",
              id: "ib-value-1-3",
              prompt: "Share price 20 and 50 million diluted shares. Equity value in millions?",
              answer: 1000,
              explanation: "Equity value = 20 x 50 million = 1,000 million.",
            },
            {
              kind: "numeric",
              id: "ib-value-1-4",
              prompt:
                "Equity value 1,000, debt 400, cash 100, no preferred stock or minority interest. Enterprise value?",
              answer: 1300,
              explanation: "EV = 1,000 + 400 - 100 = 1,300. Debt is added, cash subtracted.",
              aside: "EV = equity value + debt + preferred + minority interest - cash",
            },
            {
              kind: "choice",
              id: "ib-value-1-5",
              prompt: "Enterprise value represents",
              options: [
                "The value of the operating business to all investors, debt and equity",
                "The value to shareholders only",
                "The book value of total assets",
                "Market cap plus cash",
              ],
              answer: 0,
              explanation:
                "EV is capital-structure neutral: what the whole business is worth before deciding how it is financed. Equity value is the shareholders' slice of it.",
            },
            {
              kind: "classify",
              id: "ib-value-1-6",
              prompt:
                "In the simple bridge from equity value to EV, is each item added or subtracted?",
              buckets: ["Added", "Subtracted"],
              items: [
                { text: "Debt", bucket: 0 },
                { text: "Cash", bucket: 1 },
                { text: "Preferred stock", bucket: 0 },
                { text: "Minority interest", bucket: 0 },
              ],
              explanation:
                "Claims on the business from other investors (debt, preferred, minority holders) are added. Cash, a non-operating asset already in equity value, is subtracted.",
            },
            {
              kind: "numeric",
              id: "ib-value-1-7",
              prompt:
                "Market cap 50 billion, debt 5 billion, cash 30 billion. Enterprise value in billions?",
              answer: 25,
              explanation:
                "EV = 50 + 5 - 30 = 25 billion. A large cash pile pulls EV well below market cap.",
            },
            {
              kind: "truefalse",
              id: "ib-value-1-8",
              prompt:
                "A company can have a negative enterprise value but not a negative equity value.",
              answer: true,
              explanation:
                "Share price and share count are never negative, so equity value is not. EV = equity value + debt - cash can go below zero when cash is huge or the market cap tiny.",
            },
            {
              kind: "match",
              id: "ib-value-1-9",
              prompt: "Match each term to its meaning.",
              pairs: [
                ["Equity value", "Market value of the shareholders' stake"],
                ["Shareholders' equity", "Book value from the balance sheet"],
                ["Enterprise value", "Value of the operating business to all investors"],
                ["Net debt", "Debt minus cash"],
              ],
              explanation:
                "Equity value is market, shareholders' equity is book. EV adds the other investors' claims to equity value; net debt is the shorthand for debt less cash.",
            },
            {
              kind: "numeric",
              id: "ib-value-1-10",
              prompt:
                "EV 2,000, debt 600, cash 200, preferred stock 100, minority interest 50. Equity value?",
              answer: 1450,
              explanation:
                "Reverse the bridge: equity value = EV - debt - preferred - minority interest + cash = 2,000 - 600 - 100 - 50 + 200 = 1,450.",
              aside: "equity value = EV - debt - preferred - minority interest + cash",
            },
          ],
        },
        {
          id: "ib-value-2",
          title: "The bridge, item by item",
          teach:
            "Each bridge item has a reason. Debt is added because a buyer of the whole business must repay or assume it, and because the metrics paired with EV are before interest. Debt means interest-bearing obligations: bonds, term loans, drawn revolvers, finance leases. Payables, accruals and deferred revenue are operating liabilities and are left out. Preferred stock is added because its fixed dividend and senior claim make it debt-like. Minority interest is added because a parent owning over 50% consolidates 100% of the subsidiary's EBITDA, so the outsiders' slice of value must be in the numerator too. Equity method investments (20 to 50% stakes) are the mirror: their earnings are not in EBITDA, so their value is subtracted. Cash is subtracted because it is a non-operating asset; strictly only excess cash above the operating minimum, but give the simple formula first.",
          keyPoints: [
            "Add interest-bearing debt, preferred and minority interest; subtract cash.",
            "Operating liabilities (payables, accruals, deferred revenue) are not debt.",
            "Minority interest is added because EBITDA is consolidated at 100%; equity investments are subtracted.",
          ],
          exercises: [
            {
              kind: "classify",
              id: "ib-value-2-1",
              prompt: "Does each item count as debt in the EV bridge?",
              buckets: ["Debt", "Not debt"],
              items: [
                { text: "Bonds", bucket: 0 },
                { text: "Accounts payable", bucket: 1 },
                { text: "Drawn revolver", bucket: 0 },
                { text: "Deferred revenue", bucket: 1 },
                { text: "Term loan", bucket: 0 },
                { text: "Accrued expenses", bucket: 1 },
              ],
              explanation:
                "Interest-bearing obligations are debt. Payables, deferred revenue and accruals are operating liabilities already reflected in the operating metrics, so they stay out.",
            },
            {
              kind: "fill",
              id: "ib-value-2-2",
              prompt:
                "Preferred stock is added to enterprise value because its fixed dividend and senior claim make it ___-like.",
              options: ["debt", "cash", "equity", "asset"],
              answer: 0,
              explanation:
                "Preferred holders get a fixed payment ahead of common shareholders, much like lenders, so their claim is treated like debt in the bridge.",
            },
            {
              kind: "choice",
              id: "ib-value-2-3",
              prompt: "Why is minority interest added to enterprise value?",
              options: [
                "The parent consolidates 100% of the subsidiary's EBITDA, so EV must cover all of its value",
                "Minority holders must be bought out in any deal",
                "It is a form of debt",
                "It offsets the cash that is subtracted",
              ],
              answer: 0,
              explanation:
                "With a stake over 50% the parent reports all of the subsidiary's EBITDA. For EV/EBITDA to match numerator and denominator, the outsiders' share of value is added to EV.",
            },
            {
              kind: "truefalse",
              id: "ib-value-2-4",
              prompt: "Operating liabilities such as accounts payable are added to EV as debt.",
              answer: false,
              explanation:
                "Payables carry no interest and are part of running the business; the operating metrics already reflect them. Only interest-bearing debt is added.",
            },
            {
              kind: "numeric",
              id: "ib-value-2-5",
              prompt:
                "Equity value 800, bonds 300, drawn revolver 50, accounts payable 120, cash 150. Enterprise value?",
              answer: 1000,
              explanation:
                "EV = 800 + 300 + 50 - 150 = 1,000. The payables of 120 are an operating liability and are not added.",
            },
            {
              kind: "choice",
              id: "ib-value-2-6",
              prompt:
                "A company owns 30% of another company, accounted for by the equity method. In the bridge, that stake is",
              options: [
                "Subtracted from EV, because its earnings are not in consolidated EBITDA",
                "Added to EV like minority interest",
                "Ignored",
                "Added to debt",
              ],
              answer: 0,
              explanation:
                "An equity method stake is the mirror image of minority interest: its EBITDA is not consolidated, so its value must come out of EV to keep the multiple consistent.",
            },
            {
              kind: "match",
              id: "ib-value-2-7",
              prompt: "Match each bridge item to the reason for its treatment.",
              pairs: [
                ["Debt", "Added: a buyer of the business must repay it"],
                ["Minority interest", "Added: EBITDA is consolidated at 100%"],
                ["Equity investment", "Subtracted: its earnings are not in EBITDA"],
                ["Cash", "Subtracted: a non-operating asset"],
              ],
              explanation:
                "Each item is in or out of EV according to whether the operating metrics include the earnings it relates to.",
            },
            {
              kind: "truefalse",
              id: "ib-value-2-8",
              prompt:
                "The textbook reason for subtracting cash is that it is a non-operating asset already reflected in equity value.",
              answer: true,
              explanation:
                "Cash is not part of the operating business, so it comes out of EV. The intuitive version, that a buyer gets the seller's cash, lands in the same place.",
            },
            {
              kind: "numeric",
              id: "ib-value-2-9",
              prompt:
                "Equity value 1,200, debt 500, preferred 100, minority interest 80, equity method investments 120, cash 200. Enterprise value?",
              answer: 1560,
              explanation:
                "EV = 1,200 + 500 + 100 + 80 - 120 - 200 = 1,560. Investments and cash both come off.",
            },
            {
              kind: "choice",
              id: "ib-value-2-10",
              prompt:
                "EV/EBITDA is computed with consolidated EBITDA, but minority interest has been left out of EV. The multiple is",
              options: [
                "Understated, because the numerator misses value that the denominator includes",
                "Overstated",
                "Correct",
                "Unaffected, because minority interest nets to zero",
              ],
              answer: 0,
              explanation:
                "The denominator has 100% of the subsidiary's EBITDA but the numerator only the parent's share of its value, so the ratio is too low. Add the minority interest, or strip the subsidiary from both.",
            },
          ],
        },
        {
          id: "ib-value-3",
          title: "Diluted shares",
          teach:
            "Equity value uses diluted shares, because options and convertibles can become shares. The treasury stock method (TSM) handles options: assume in-the-money options are exercised, the company receives exercise price x options, and uses that cash to buy back shares at the current price; the net new shares are added. Example: 100 shares at 10, 10 options with a 5 strike. Proceeds 50 buy back 5 shares, so 10 - 5 = 5 net new shares, 105 diluted, equity value 1,050. With a 15 strike the options are out of the money and ignored. Convertible bonds use the if-converted method: if the conversion price is below the share price, count the bond as shares (face value / conversion price), with no cash coming in; if out of the money, count it as debt.",
          keyPoints: [
            "TSM: in-the-money options exercised, proceeds buy back shares at the current price, net new shares added.",
            "Net new shares = options x (1 - strike / price).",
            "In-the-money converts become shares (if-converted); out-of-the-money converts stay as debt.",
          ],
          exercises: [
            {
              kind: "truefalse",
              id: "ib-value-3-1",
              prompt: "Out-of-the-money options are ignored under the treasury stock method.",
              answer: true,
              explanation:
                "Nobody exercises an option whose strike is above the share price, so only in-the-money options add shares.",
            },
            {
              kind: "numeric",
              id: "ib-value-3-2",
              prompt:
                "100 shares, share price 10, 10 options with a strike of 5. Diluted share count under the treasury stock method?",
              answer: 105,
              explanation:
                "Proceeds = 10 x 5 = 50, which buys back 50 / 10 = 5 shares. Net new shares = 10 - 5 = 5. Diluted count = 105.",
              aside: "net new shares = options x (1 - strike / price)",
            },
            {
              kind: "numeric",
              id: "ib-value-3-3",
              prompt:
                "Same case: 100 shares at 10, 10 options with a 5 strike. Diluted equity value?",
              answer: 1050,
              explanation: "105 diluted shares x 10 = 1,050. Basic equity value was 1,000.",
            },
            {
              kind: "fill",
              id: "ib-value-3-4",
              prompt:
                "Under the treasury stock method, option proceeds are assumed to buy back shares at the ___ share price.",
              options: ["current", "exercise", "average", "book"],
              answer: 0,
              explanation:
                "The company is assumed to repurchase at the market price today, which is why only the gap between price and strike creates net dilution.",
            },
            {
              kind: "numeric",
              id: "ib-value-3-5",
              prompt:
                "15,000 options with a strike of 7 and a share price of 10. Net new shares under the treasury stock method?",
              answer: 4500,
              explanation:
                "Proceeds = 15,000 x 7 = 105,000, buying back 105,000 / 10 = 10,500 shares. Net new = 15,000 - 10,500 = 4,500.",
              aside: "net new shares = options x (1 - strike / price)",
            },
            {
              kind: "choice",
              id: "ib-value-3-6",
              prompt:
                "A convertible bond's conversion price is below the current share price. For diluted shares you should",
              options: [
                "Count it as new shares using the if-converted method",
                "Apply the treasury stock method",
                "Count its face value as debt",
                "Ignore it until it actually converts",
              ],
              answer: 0,
              explanation:
                "It is in the money, so treat it as converted: new shares = face value / conversion price. No cash comes in, so the treasury stock method does not apply.",
            },
            {
              kind: "numeric",
              id: "ib-value-3-7",
              prompt:
                "10 million of convertible bonds with 1,000 par each and a conversion price of 50. How many new shares if converted?",
              answer: 200000,
              explanation:
                "10,000,000 / 1,000 = 10,000 bonds. Each converts into 1,000 / 50 = 20 shares. 10,000 x 20 = 200,000 shares.",
            },
            {
              kind: "truefalse",
              id: "ib-value-3-8",
              prompt:
                "The treasury stock method is applied to convertible bonds because the company receives cash on conversion.",
              answer: false,
              explanation:
                "No cash comes in when a bond converts; the debt is simply exchanged for shares. That is why converts use the if-converted method, not TSM.",
            },
            {
              kind: "classify",
              id: "ib-value-3-9",
              prompt: "Is each instrument dilutive in the share count?",
              buckets: ["Dilutive", "Not dilutive"],
              items: [
                { text: "Options, strike 5, share price 10", bucket: 0 },
                { text: "Options, strike 15, share price 10", bucket: 1 },
                { text: "Convert, conversion price 50, share price 100", bucket: 0 },
                { text: "Convert, conversion price 120, share price 100", bucket: 1 },
              ],
              explanation:
                "In the money means strike or conversion price below the share price: dilutive. Out of the money: ignored (options) or counted as debt (converts).",
            },
            {
              kind: "numeric",
              id: "ib-value-3-10",
              prompt:
                "200 shares at a price of 20; 40 options with a strike of 15. Diluted equity value?",
              answer: 4200,
              explanation:
                "Proceeds 40 x 15 = 600 buy back 600 / 20 = 30 shares. Net new = 40 - 30 = 10. Diluted shares 210 x 20 = 4,200.",
              aside: "net new shares = options x (1 - strike / price)",
            },
          ],
        },
        {
          id: "ib-value-4",
          title: "EV events and matching multiples",
          teach:
            "Issue 200 of shares for cash: equity value up 200, cash up 200, EV unchanged. Pay a 100 dividend: equity value down 100, cash down 100, EV unchanged. Buy back 200 of shares with cash: EV unchanged. Issue 100 of equity to buy 100 of operating assets: EV up 100, because the operating business grew. Multiples must pair a value with a matching metric. If the metric is before interest (revenue, EBITDA, EBIT, unlevered FCF) it belongs to all investors, so pair it with EV. If it is after interest (net income, EPS, levered FCF, book equity) it belongs to shareholders, so pair it with equity value: P/E, P/BV. Equity value / EBITDA is apples to oranges. In practice use market value for equity and balance sheet values for the other bridge items.",
          keyPoints: [
            "Moving cash between equity, debt and the balance sheet leaves EV unchanged; buying operating assets raises it.",
            "Metrics before interest pair with EV; metrics after interest pair with equity value.",
            "Equity value / EBITDA is a mismatch.",
          ],
          exercises: [
            {
              kind: "choice",
              id: "ib-value-4-1",
              prompt: "A company issues 200 of new shares for cash. Effect on enterprise value?",
              options: [
                "Unchanged: equity value up 200, cash up 200",
                "Up 200",
                "Down 200",
                "Up 200 less the new cash",
              ],
              answer: 0,
              explanation:
                "Equity value rises 200 but so does cash, which is subtracted in the bridge. The operating business is the same, so EV is the same.",
            },
            {
              kind: "truefalse",
              id: "ib-value-4-2",
              prompt: "Paying a cash dividend of 100 reduces enterprise value by 100.",
              answer: false,
              explanation:
                "Equity value falls 100 and cash falls 100; the two cancel in the bridge. Cash is a non-core asset, so moving it to shareholders leaves EV alone.",
            },
            {
              kind: "classify",
              id: "ib-value-4-3",
              prompt: "Does each event change enterprise value?",
              buckets: ["EV changes", "EV unchanged"],
              items: [
                { text: "Issue 500 of debt and hold the cash", bucket: 1 },
                { text: "Buy back 200 of shares with cash", bucket: 1 },
                { text: "Issue 100 of equity to buy 100 of operating assets", bucket: 0 },
                { text: "Pay a 100 dividend", bucket: 1 },
              ],
              explanation:
                "Swapping cash for debt or equity leaves the operating business unchanged. Only spending on operating assets (or acquiring them) changes EV.",
            },
            {
              kind: "classify",
              id: "ib-value-4-4",
              prompt: "Which value does each metric pair with in a multiple?",
              buckets: ["Enterprise value", "Equity value"],
              items: [
                { text: "EBITDA", bucket: 0 },
                { text: "Net income", bucket: 1 },
                { text: "Revenue", bucket: 0 },
                { text: "EPS", bucket: 1 },
                { text: "Unlevered free cash flow", bucket: 0 },
                { text: "Book value of equity", bucket: 1 },
              ],
              explanation:
                "Before interest means available to all investors, so EV. After interest means it belongs to shareholders, so equity value (P/E, P/BV).",
            },
            {
              kind: "fill",
              id: "ib-value-4-5",
              prompt:
                "Metrics measured before interest belong to all investors, so they pair with ___.",
              options: ["enterprise value", "equity value", "market cap", "book equity"],
              answer: 0,
              explanation:
                "Revenue, EBITDA and EBIT are earned before lenders are paid, so the matching value is the one that includes lenders' claims: EV.",
            },
            {
              kind: "numeric",
              id: "ib-value-4-6",
              prompt:
                "Equity value 900, debt 400, cash 100. The company then issues 300 of debt and keeps the cash. New enterprise value?",
              answer: 1200,
              explanation:
                "Before: 900 + 400 - 100 = 1,200. After: debt 700, cash 400: 900 + 700 - 400 = 1,200. Unchanged.",
            },
            {
              kind: "choice",
              id: "ib-value-4-7",
              prompt:
                "Which multiple mixes an equity value with a pre-interest metric and is therefore wrong?",
              options: ["Equity value / EBITDA", "EV / EBITDA", "P / E", "EV / Revenue"],
              answer: 0,
              explanation:
                "EBITDA is before interest and belongs to all investors; equity value belongs to shareholders only. The other three pair consistently.",
            },
            {
              kind: "numeric",
              id: "ib-value-4-8",
              prompt: "EV 1,200 and EBITDA 150. EV/EBITDA?",
              answer: 8,
              unit: "x",
              explanation: "1,200 / 150 = 8.0x.",
            },
            {
              kind: "truefalse",
              id: "ib-value-4-9",
              prompt:
                "In practice, bankers use the market value of equity and balance sheet values for debt, cash and the other bridge items.",
              answer: true,
              explanation:
                "In theory every item should be at market value; in practice only equity is, because it is quoted daily and the rest are close to book.",
            },
            {
              kind: "numeric",
              id: "ib-value-4-10",
              prompt:
                "A company with EV 1,000 issues 100 of equity and spends all of it on new operating assets. New enterprise value?",
              answer: 1100,
              explanation:
                "Equity value up 100; the cash came in and went straight out into operating assets, so cash is unchanged. EV = 1,000 + 100 = 1,100.",
            },
          ],
        },
        {
          id: "ib-value-5",
          title: "Comps, precedents and the football field",
          teach:
            "The three main methods are comparable companies, precedent transactions and the DCF. Comps pick public peers by industry, size and geography, take a median multiple, and apply it to the target: a median 8x on 500 of EBITDA implies an EV of 4,000. Precedents do the same with past deals, usually from the last one or two years. Usually precedents come out higher because buyers pay a control premium, and the DCF is the most variable. Results go on a football field: a range for each method, never a point. By business: EV/EBITDA for asset-light companies, EV/EBIT where capex and D&A are large, P/E and P/BV for banks, EV/Revenue when EBITDA is negative, EV/EBITDAR for retail and airlines. Screen comparables on margins. Avoid a DCF for start-ups with unpredictable cash flows and for banks.",
          keyPoints: [
            "Comps and precedents: median multiple x the target's metric; precedents sit higher because of the control premium.",
            "Show a range on a football field, never a point.",
            "EV/EBITDA for asset-light, EV/EBIT for capital-intensive, P/E and P/BV for banks, revenue multiples when EBITDA is negative.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "ib-value-5-1",
              prompt:
                "The three main valuation methods are comparable companies, precedent transactions and the ___.",
              options: ["DCF", "LBO", "football field", "sum of the parts"],
              answer: 0,
              explanation:
                "Comps and precedents are relative methods; the DCF is the intrinsic one. The football field is how the three are displayed, and an LBO gives a floor rather than a main method.",
            },
            {
              kind: "numeric",
              id: "ib-value-5-2",
              prompt:
                "The median precedent EV/EBITDA is 8x and the target's EBITDA is 500. Implied enterprise value?",
              answer: 4000,
              explanation: "8 x 500 = 4,000. Apply the median multiple to the target's own metric.",
            },
            {
              kind: "choice",
              id: "ib-value-5-3",
              prompt:
                "Why do precedent transactions usually give a higher value than trading comps?",
              options: [
                "Buyers pay a control premium in a deal",
                "Precedents use forward multiples",
                "Trading comps ignore cash",
                "Precedents include synergies in the target's EBITDA",
              ],
              answer: 0,
              explanation:
                "A deal price includes a premium for control (and the hope of synergies) over the trading price, so deal multiples sit above trading multiples.",
            },
            {
              kind: "truefalse",
              id: "ib-value-5-4",
              prompt:
                "A football field shows each method's result as a range rather than a single point.",
              answer: true,
              explanation:
                "Each method is shown as a range (minimum, quartiles, median, maximum) so the reader sees where the methods overlap. A single point would overstate precision.",
            },
            {
              kind: "match",
              id: "ib-value-5-5",
              prompt: "Match each business to the multiple most often used for it.",
              pairs: [
                ["Bank", "P/E or P/BV"],
                ["Loss-making high-growth company", "EV/Revenue"],
                ["Capital-intensive manufacturer", "EV/EBIT"],
                ["Asset-light software company", "EV/EBITDA"],
                ["Retailer or airline", "EV/EBITDAR"],
              ],
              explanation:
                "Banks are valued on equity metrics; negative EBITDA forces a revenue multiple; heavy D&A makes EV/EBIT more honest; rent-heavy sectors add back rent.",
            },
            {
              kind: "choice",
              id: "ib-value-5-6",
              prompt: "Which selection criterion is always used when picking comparable companies?",
              options: ["Industry", "Share price", "Number of employees", "Founding year"],
              answer: 0,
              explanation:
                "Industry always, then financial size (revenue, EBITDA) and geography. Share price on its own says nothing about comparability.",
            },
            {
              kind: "numeric",
              id: "ib-value-5-7",
              prompt:
                "Comps give a median EV/EBITDA of 10x. Target EBITDA 120, debt 300, cash 100. Implied equity value?",
              answer: 1000,
              explanation: "EV = 10 x 120 = 1,200. Equity value = 1,200 - 300 + 100 = 1,000.",
            },
            {
              kind: "truefalse",
              id: "ib-value-5-8",
              prompt:
                "Two companies in the same sector trading at 8x and 16x EV/EBITDA can be compared directly whatever their margins.",
              answer: false,
              explanation:
                "A 40% margin business at 8x and a 10% margin business at 16x are not like for like. Screen comparables on margins; never try to normalise the multiples.",
            },
            {
              kind: "choice",
              id: "ib-value-5-9",
              prompt: "For which company is a DCF least appropriate?",
              options: [
                "A bank, where debt and working capital play a different role",
                "A mature utility with stable cash flows",
                "A consumer goods company with steady margins",
                "A listed industrial with ten years of history",
              ],
              answer: 0,
              explanation:
                "For banks, debt is raw material rather than financing, so free cash flow is ill-defined; use P/E, P/BV and a dividend discount model. Stable cash flows suit a DCF well.",
            },
            {
              kind: "numeric",
              id: "ib-value-5-10",
              prompt:
                "Sum of the parts: division A EBITDA 100 at 5x, division B EBITDA 50 at 8x, division C EBITDA 75 at 4x. Total enterprise value?",
              answer: 1200,
              explanation: "100 x 5 + 50 x 8 + 75 x 4 = 500 + 400 + 300 = 1,200.",
            },
          ],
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
          teach:
            "Money later is worth less than money now. The present value of C received in n years at rate r is C / (1 + r)^n: 100 in one year at 10% is worth 90.91 today. A perpetuity pays C every year forever and is worth C / r: 100 a year forever at 10% is 1,000, and at 20% it is 500. A growing perpetuity whose first payment is next year and grows at g is worth C / (r - g): 200 next year growing 4% a year at 10% is 200 / 0.06 = 3,333. The internal rate of return (IRR) is the rate that turns the start value into the end value: IRR = (end / start)^(1 / years) - 1, so 1,000 growing to 2,000 in five years is a 14.9% IRR.",
          keyPoints: [
            "PV = C / (1 + r)^n.",
            "Perpetuity = C / r; growing perpetuity = C / (r - g), with C the first payment next year.",
            "IRR with one entry and one exit = (end / start)^(1 / years) - 1.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "ib-dcf-1-1",
              prompt: "A fixed payment every year forever is called a ___ and is worth C / r.",
              options: ["perpetuity", "annuity", "dividend", "coupon"],
              answer: 0,
              explanation:
                "A perpetuity never ends, which is what makes the formula so short. An annuity is a fixed payment for a set number of years.",
            },
            {
              kind: "numeric",
              id: "ib-dcf-1-2",
              prompt: "What is 100 a year forever worth at a 10% discount rate?",
              answer: 1000,
              explanation: "Perpetuity value = C / r = 100 / 0.10 = 1,000.",
              aside: "perpetuity = C / r",
            },
            {
              kind: "numeric",
              id: "ib-dcf-1-3",
              prompt: "What is 100 a year forever worth at a 20% discount rate?",
              answer: 500,
              explanation: "100 / 0.20 = 500. Doubling the discount rate halves the value.",
              aside: "perpetuity = C / r",
            },
            {
              kind: "truefalse",
              id: "ib-dcf-1-4",
              prompt: "Raising the discount rate lowers the present value of a future cash flow.",
              answer: true,
              explanation:
                "A higher rate means a bigger denominator in C / (1 + r)^n, so the same future cash is worth less today.",
            },
            {
              kind: "numeric",
              id: "ib-dcf-1-5",
              prompt:
                "What is the present value of 100 received in one year at a 10% discount rate?",
              answer: 90.91,
              tolerance: 0.01,
              explanation: "PV = 100 / 1.10 = 90.91.",
              aside: "PV = C / (1 + r)^n",
            },
            {
              kind: "numeric",
              id: "ib-dcf-1-6",
              prompt:
                "A payment of 200 next year grows 4% a year forever; the discount rate is 10%. Present value?",
              answer: 3333.33,
              tolerance: 1,
              explanation:
                "Growing perpetuity = C / (r - g) = 200 / (0.10 - 0.04) = 200 / 0.06 = 3,333.33.",
              aside: "growing perpetuity = C / (r - g)",
            },
            {
              kind: "choice",
              id: "ib-dcf-1-7",
              prompt: "In the growing perpetuity formula C / (r - g), C is",
              options: [
                "The first payment, received one year from now",
                "The payment received today",
                "The total of all payments",
                "The payment in the final year",
              ],
              answer: 0,
              explanation:
                "The formula values a stream whose first payment arrives in one year. If you are given this year's payment, grow it once first: C = this year x (1 + g).",
            },
            {
              kind: "match",
              id: "ib-dcf-1-8",
              prompt: "Match each quantity to its formula.",
              pairs: [
                ["Present value of one cash flow", "C / (1 + r)^n"],
                ["Perpetuity", "C / r"],
                ["Growing perpetuity", "C / (r - g)"],
                ["IRR with one entry and one exit", "(end / start)^(1 / years) - 1"],
              ],
              explanation:
                "Each formula is the previous one with one more ingredient: time, then forever, then growth. IRR inverts the compounding.",
            },
            {
              kind: "numeric",
              id: "ib-dcf-1-9",
              prompt: "An investment of 1,000 grows to 2,000 in five years. IRR in %?",
              answer: 14.9,
              tolerance: 0.5,
              unit: "%",
              explanation: "IRR = (2,000 / 1,000)^(1 / 5) - 1 = 2^0.2 - 1 = 1.1487 - 1 = 14.9%.",
              aside: "IRR = (end / start)^(1 / years) - 1",
            },
            {
              kind: "numeric",
              id: "ib-dcf-1-10",
              prompt:
                "A perpetuity of 50 a year is worth 625. What discount rate does that imply, in %?",
              answer: 8,
              unit: "%",
              explanation: "Value = C / r, so r = C / value = 50 / 625 = 0.08 = 8%.",
            },
          ],
        },
        {
          id: "ib-dcf-2",
          title: "Cost of equity, cost of debt and CAPM",
          teach:
            "Investors demand a return for risk. Lenders are paid first and their interest is contractual and tax deductible, so the cost of debt is low. Shareholders are paid last with no guarantee, so the cost of equity is higher. CAPM gives it: cost of equity = risk-free rate + beta x equity risk premium. The risk-free rate is a 10-year government yield; beta measures how the stock moves with the market; the equity risk premium is the market's extra return over the risk-free rate. Smaller companies carry a size premium on top. The cost of debt comes from the yield on the company's bonds, peer yields, or the risk-free rate plus a credit spread. Replacing some equity with cheaper debt lowers WACC at first; at high leverage both costs rise, so WACC is U-shaped.",
          keyPoints: [
            "Cost of equity = risk-free rate + beta x equity risk premium.",
            "Debt is cheaper than equity: senior, contractual and tax deductible.",
            "WACC falls as moderate debt replaces equity, then rises: a U shape.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "ib-dcf-2-1",
              prompt: "Cost of equity = risk-free rate + ___ x equity risk premium.",
              options: ["beta", "WACC", "D/E", "tax rate"],
              answer: 0,
              explanation:
                "Beta scales the market's extra return to the stock's own sensitivity to the market. A beta of 1 earns exactly the equity risk premium over the risk-free rate.",
            },
            {
              kind: "truefalse",
              id: "ib-dcf-2-2",
              prompt: "The cost of equity is usually higher than the cost of debt.",
              answer: true,
              explanation:
                "Shareholders are paid last and nothing is promised to them, so they demand more. Lenders are senior, contractual and get a tax-deductible interest payment.",
            },
            {
              kind: "numeric",
              id: "ib-dcf-2-3",
              prompt: "Risk-free rate 4%, beta 1.2, equity risk premium 5.5%. Cost of equity in %?",
              answer: 10.6,
              tolerance: 0.01,
              unit: "%",
              explanation: "4% + 1.2 x 5.5% = 4% + 6.6% = 10.6%.",
              aside: "Ke = Rf + beta x ERP",
            },
            {
              kind: "choice",
              id: "ib-dcf-2-4",
              prompt: "Why is debt cheaper than equity for the company?",
              options: [
                "Debt is senior, its return is contractual, and interest is tax deductible",
                "Debt holders take more risk than shareholders",
                "Debt never has to be repaid",
                "Lenders are paid only after shareholders",
              ],
              answer: 0,
              explanation:
                "Lower risk for the lender means a lower required return, and the tax deduction on interest cuts the company's effective cost further.",
            },
            {
              kind: "numeric",
              id: "ib-dcf-2-5",
              prompt: "Risk-free rate 3%, beta 0.8, equity risk premium 6%. Cost of equity in %?",
              answer: 7.8,
              tolerance: 0.01,
              unit: "%",
              explanation: "3% + 0.8 x 6% = 3% + 4.8% = 7.8%.",
              aside: "Ke = Rf + beta x ERP",
            },
            {
              kind: "match",
              id: "ib-dcf-2-6",
              prompt: "Match each CAPM input to its description.",
              pairs: [
                ["Risk-free rate", "A 10-year government bond yield"],
                ["Beta", "How the stock moves with the market"],
                ["Equity risk premium", "Market return above the risk-free rate"],
                ["Size premium", "Extra return demanded of small companies"],
              ],
              explanation:
                "CAPM is a base rate (risk-free) plus a market premium scaled by beta; some banks add a size or industry premium on top.",
            },
            {
              kind: "choice",
              id: "ib-dcf-2-7",
              prompt:
                "A company moves from 20% to 30% debt in its capital structure. Most likely effect on WACC?",
              options: [
                "It probably falls, because 30% is still moderate and debt is cheaper",
                "It certainly rises, because risk rises",
                "It is unchanged, because capital structure never affects WACC",
                "It falls to zero",
              ],
              answer: 0,
              explanation:
                "Both the cost of debt and the cost of equity tick up with leverage, but at 30% the cheaper debt still dominates, so WACC most likely falls. Only at high leverage does the curve turn up.",
            },
            {
              kind: "truefalse",
              id: "ib-dcf-2-8",
              prompt:
                "A 500 million company should have a lower cost of equity than a 5 billion company in the same industry.",
              answer: false,
              explanation:
                "Smaller companies are riskier, so their cost of equity (and WACC, with the same capital structure) should be higher. Some banks add a size premium to CAPM for this.",
            },
            {
              kind: "choice",
              id: "ib-dcf-2-9",
              prompt: "Which is a valid way to estimate a company's cost of debt?",
              options: [
                "The yield on its traded bonds, or the risk-free rate plus a credit spread",
                "Its dividend yield",
                "Its beta times the equity risk premium",
                "Its net income divided by its debt",
              ],
              answer: 0,
              explanation:
                "Cost of debt is what lenders charge today: the yield on the company's bonds, peer medians, or risk-free plus a spread. The other options are equity measures.",
            },
            {
              kind: "numeric",
              id: "ib-dcf-2-10",
              prompt:
                "Risk-free rate 4% and equity risk premium 5%. What beta gives a cost of equity of 11.5%?",
              answer: 1.5,
              tolerance: 0.01,
              explanation: "11.5% = 4% + beta x 5%, so beta = (11.5 - 4) / 5 = 7.5 / 5 = 1.5.",
              aside: "Ke = Rf + beta x ERP",
            },
          ],
        },
        {
          id: "ib-dcf-3",
          title: "Beta and WACC",
          teach:
            "A comparable's observed beta reflects its own leverage, so unlever it, take the median across peers, and relever it at the target's capital structure. Unlevered beta = levered beta / (1 + (1 - t) x D/E); levered beta = unlevered beta x (1 + (1 - t) x D/E). More debt raises levered beta and the cost of equity. Example: peer beta 1.30, D/E 0.80, tax 25%: unlevered beta = 1.30 / (1 + 0.75 x 0.80) = 1.30 / 1.60 = 0.8125. WACC weights the costs by market-value capital structure: WACC = cost of equity x E/V + cost of debt x (1 - t) x D/V, plus cost of preferred x P/V if any. The (1 - t) applies only to debt, because interest is deductible and preferred dividends are not.",
          keyPoints: [
            "Unlevered beta = levered beta / (1 + (1 - t) x D/E); relever with the target's D/E.",
            "WACC = Ke x E/V + Kd x (1 - t) x D/V, with market-value weights.",
            "Only debt gets the (1 - t); preferred dividends are not deductible.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "ib-dcf-3-1",
              prompt:
                "Before using a peer's beta for a target, you ___ it to remove the effect of the peer's own leverage.",
              options: ["unlever", "relever", "annualise", "discount"],
              answer: 0,
              explanation:
                "Unlevering strips out financial risk, leaving business risk. Relevering then adds back the target's own financial risk.",
            },
            {
              kind: "numeric",
              id: "ib-dcf-3-2",
              prompt: "Peer levered beta 1.30, D/E 0.80, tax rate 25%. Unlevered beta?",
              answer: 0.8125,
              tolerance: 0.01,
              explanation: "1.30 / (1 + 0.75 x 0.80) = 1.30 / (1 + 0.60) = 1.30 / 1.60 = 0.8125.",
              aside: "unlevered beta = levered beta / (1 + (1 - t) x D/E)",
            },
            {
              kind: "numeric",
              id: "ib-dcf-3-3",
              prompt: "Unlevered beta 0.95, target D/E 0.1895, tax rate 34%. Levered beta?",
              answer: 1.07,
              tolerance: 0.01,
              explanation:
                "0.95 x (1 + 0.66 x 0.1895) = 0.95 x (1 + 0.1251) = 0.95 x 1.1251 = 1.069, about 1.07.",
              aside: "levered beta = unlevered beta x (1 + (1 - t) x D/E)",
            },
            {
              kind: "truefalse",
              id: "ib-dcf-3-4",
              prompt:
                "Adding debt raises a company's levered beta and therefore its cost of equity.",
              answer: true,
              explanation:
                "Leverage makes equity returns more volatile, which the relevering formula captures as a higher beta, and CAPM turns that into a higher cost of equity.",
            },
            {
              kind: "numeric",
              id: "ib-dcf-3-5",
              prompt:
                "60% equity at a 10% cost of equity, 40% debt at a 5% pre-tax cost, 25% tax rate. WACC in %?",
              answer: 7.5,
              tolerance: 0.01,
              unit: "%",
              explanation:
                "0.6 x 10% + 0.4 x 5% x (1 - 0.25) = 6% + 0.4 x 3.75% = 6% + 1.5% = 7.5%.",
              aside: "WACC = Ke x E/V + Kd x (1 - t) x D/V",
            },
            {
              kind: "choice",
              id: "ib-dcf-3-6",
              prompt: "Why does only the cost of debt get multiplied by (1 - tax rate) in WACC?",
              options: [
                "Interest is tax deductible; dividends on equity and preferred are not",
                "Debt is riskier than equity",
                "The tax rate only applies to lenders' income",
                "It converts a pre-tax yield into a book value",
              ],
              answer: 0,
              explanation:
                "The company deducts interest before tax, so its true cost of debt is the rate less the tax saved. Preferred dividends are paid out of after-tax profit, so no adjustment.",
            },
            {
              kind: "order",
              id: "ib-dcf-3-7",
              prompt: "Order the steps for estimating a target's beta from comparables.",
              steps: [
                "Find each comparable's levered beta",
                "Unlever each with its own D/E and tax rate",
                "Take the median unlevered beta",
                "Relever at the target's capital structure",
                "Plug the levered beta into CAPM",
              ],
              explanation:
                "Observed betas carry each peer's leverage, so they are unlevered individually, averaged, and relevered once for the target before CAPM.",
            },
            {
              kind: "numeric",
              id: "ib-dcf-3-8",
              prompt: "Unlevered beta 0.8125, target D/E 0.30, tax rate 21%. Relevered beta?",
              answer: 1.005,
              tolerance: 0.01,
              explanation:
                "0.8125 x (1 + 0.79 x 0.30) = 0.8125 x (1 + 0.237) = 0.8125 x 1.237 = 1.005.",
              aside: "levered beta = unlevered beta x (1 + (1 - t) x D/E)",
            },
            {
              kind: "truefalse",
              id: "ib-dcf-3-9",
              prompt: "WACC weights should be based on the book values of debt and equity.",
              answer: false,
              explanation:
                "Weights use market values: market cap for equity and the market (or close to book) value of debt. Book equity can be far from what investors have at stake.",
            },
            {
              kind: "numeric",
              id: "ib-dcf-3-10",
              prompt:
                "50% equity at 12%, 40% debt at 6% pre-tax, 10% preferred at 8%, tax rate 30%. WACC in %?",
              answer: 8.48,
              tolerance: 0.01,
              unit: "%",
              explanation:
                "0.5 x 12% = 6%. 0.4 x 6% x 0.7 = 1.68%. 0.1 x 8% = 0.8%, no tax adjustment. Total 6 + 1.68 + 0.8 = 8.48%.",
              aside: "WACC = Ke x E/V + Kd x (1 - t) x D/V + Kp x P/V",
            },
          ],
        },
        {
          id: "ib-dcf-4",
          title: "Walk me through a DCF",
          teach:
            "A DCF values a business from the cash it will generate. Project the financials for 5 to 10 years using revenue growth, margin and working capital assumptions, and get to unlevered free cash flow each year: UFCF = EBIT x (1 - tax rate) + D&A - capex - increase in net working capital. EBIT x (1 - t) is NOPAT: EBIT 250 at 26% tax gives NOPAT 185. Discount each year's UFCF at WACC, add the discounted terminal value to get enterprise value, bridge to equity value and divide by diluted shares for an implied price. Unlevered FCF (before interest) is discounted at WACC and gives EV; levered FCF (after interest) is discounted at the cost of equity and gives equity value. Debt repayments never appear in a DCF.",
          keyPoints: [
            "UFCF = EBIT x (1 - t) + D&A - capex - increase in NWC.",
            "Unlevered FCF at WACC gives EV; levered FCF at cost of equity gives equity value.",
            "Project 5 to 10 years, add a discounted terminal value, then bridge to equity value and a share price.",
          ],
          exercises: [
            {
              kind: "order",
              id: "ib-dcf-4-1",
              prompt: "Put the steps of a DCF in order.",
              steps: [
                "Project revenue, margins and working capital for 5 to 10 years",
                "Compute unlevered free cash flow each year",
                "Discount the cash flows at WACC",
                "Compute and discount the terminal value",
                "Sum to enterprise value",
                "Bridge to equity value and divide by diluted shares",
              ],
              explanation:
                "Project, convert to cash flow, discount, add the terminal value, then walk from EV to an implied share price.",
            },
            {
              kind: "fill",
              id: "ib-dcf-4-2",
              prompt: "Unlevered free cash flow is discounted at ___.",
              options: ["WACC", "the cost of equity", "the risk-free rate", "the cost of debt"],
              answer: 0,
              explanation:
                "Unlevered cash flow belongs to all investors, so it is discounted at the blended rate they all require, WACC, and gives enterprise value.",
            },
            {
              kind: "numeric",
              id: "ib-dcf-4-3",
              prompt: "EBIT 250 and a 26% tax rate. What is NOPAT?",
              answer: 185,
              explanation: "NOPAT = EBIT x (1 - t) = 250 x 0.74 = 185.",
              aside: "NOPAT = EBIT x (1 - t)",
            },
            {
              kind: "numeric",
              id: "ib-dcf-4-4",
              prompt:
                "NOPAT 185, D&A 20, capex 40, net working capital increases by 5. Unlevered free cash flow?",
              answer: 160,
              explanation:
                "185 + 20 - 40 - 5 = 160. D&A is added back, capex and the NWC build are subtracted.",
              aside: "UFCF = NOPAT + D&A - capex - increase in NWC",
            },
            {
              kind: "truefalse",
              id: "ib-dcf-4-5",
              prompt:
                "Levered free cash flow is discounted at the cost of equity and gives equity value directly.",
              answer: true,
              explanation:
                "Levered FCF is after interest, so it belongs to shareholders only; discount it at their required return and you get equity value with no bridge needed.",
            },
            {
              kind: "choice",
              id: "ib-dcf-4-6",
              prompt: "Which item does not belong in unlevered free cash flow?",
              options: ["Interest expense", "D&A", "Capex", "Change in working capital"],
              answer: 0,
              explanation:
                "Unlevered means before financing, so interest is excluded (it is captured in WACC instead). D&A, capex and working capital are operating items.",
            },
            {
              kind: "numeric",
              id: "ib-dcf-4-7",
              prompt:
                "EBIT 400, tax rate 25%, D&A 50, capex 80, net working capital falls by 10. Unlevered free cash flow?",
              answer: 280,
              explanation:
                "NOPAT = 400 x 0.75 = 300. UFCF = 300 + 50 - 80 + 10 = 280. A fall in NWC releases cash, so it is added.",
              aside: "UFCF = EBIT x (1 - t) + D&A - capex - increase in NWC",
            },
            {
              kind: "truefalse",
              id: "ib-dcf-4-8",
              prompt: "Debt principal repayments are subtracted in a levered DCF.",
              answer: false,
              explanation:
                "Repayments are financing flows and do not appear in any DCF. A levered DCF reflects debt only through the interest expense.",
            },
            {
              kind: "choice",
              id: "ib-dcf-4-9",
              prompt: "Why project only 5 to 10 years before switching to a terminal value?",
              options: [
                "Beyond that, cash flows cannot reasonably be predicted",
                "Companies rarely survive longer",
                "Discount factors become zero after ten years",
                "WACC is only valid for ten years",
              ],
              answer: 0,
              explanation:
                "The projection runs as far as the forecasts are credible; everything after is captured in one terminal value rather than a pretence of precision.",
            },
            {
              kind: "numeric",
              id: "ib-dcf-4-10",
              prompt:
                "Unlevered FCF is 100 next year and 110 the year after; WACC is 10%. Present value of the two cash flows?",
              answer: 181.82,
              tolerance: 0.1,
              explanation: "100 / 1.10 = 90.91; 110 / 1.10^2 = 110 / 1.21 = 90.91. Total 181.82.",
              aside: "PV = C / (1 + r)^n",
            },
          ],
        },
        {
          id: "ib-dcf-5",
          title: "Terminal value, mid-year and sensitivity",
          teach:
            "The terminal value captures everything after the projection. Gordon growth: TV = final year FCF x (1 + g) / (WACC - g), with g near long-run GDP, 2 to 3%, and over 5% aggressive. Exit multiple: TV = an LTM multiple x final-year EBITDA, trailing because it is applied to that year's actual figure. Example: FCF 100, g 2.5%, WACC 9%: TV = 102.5 / 0.065 = 1,577. The mid-year convention discounts each year's flow at period minus 0.5: 100 in year 1 at 10% is 100 / 1.1^0.5 = 95.35. Safer answer on timing: discount a Gordon growth TV at N - 0.5 and an exit-multiple TV at the full N, since the multiple is applied to year-end figures. If much more than 50% of EV comes from the TV, revisit the assumptions.",
          keyPoints: [
            "Gordon: TV = FCF x (1 + g) / (WACC - g); exit: TV = LTM multiple x final-year EBITDA.",
            "Mid-year convention: discount at period - 0.5.",
            "Safer answer: Gordon TV at N - 0.5, exit-multiple TV at N.",
            "Much more than 50% of EV from the TV means rethink the assumptions.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "ib-dcf-5-1",
              prompt: "Gordon growth terminal value = final year FCF x (1 + g) / (WACC - ___).",
              options: ["g", "t", "beta", "D/E"],
              answer: 0,
              explanation:
                "It is the growing perpetuity formula applied to the year after the projection: the denominator is the discount rate less the growth rate.",
            },
            {
              kind: "numeric",
              id: "ib-dcf-5-2",
              prompt:
                "Final year FCF 100, perpetual growth 2.5%, WACC 9%. Gordon growth terminal value?",
              answer: 1576.92,
              tolerance: 1,
              explanation: "TV = 100 x 1.025 / (0.09 - 0.025) = 102.5 / 0.065 = 1,576.9.",
              aside: "TV = FCF x (1 + g) / (WACC - g)",
            },
            {
              kind: "numeric",
              id: "ib-dcf-5-3",
              prompt: "Final year EBITDA 150 and an exit multiple of 8x. Terminal value?",
              answer: 1200,
              explanation: "TV = 8 x 150 = 1,200.",
              aside: "TV = exit multiple x final-year EBITDA",
            },
            {
              kind: "choice",
              id: "ib-dcf-5-4",
              prompt: "Which multiple should be used for an exit-multiple terminal value?",
              options: [
                "A trailing (LTM) multiple, because it is applied to the final year's actual figure",
                "A forward multiple, because the terminal value looks forward",
                "The entry multiple, always",
                "The P/E multiple",
              ],
              answer: 0,
              explanation:
                "The multiple is applied to the last projected year's EBITDA, which by then is a trailing number, so the multiple must be a trailing one too.",
            },
            {
              kind: "truefalse",
              id: "ib-dcf-5-5",
              prompt:
                "A terminal growth rate of 8% is reasonable for a mature company in a developed economy.",
              answer: false,
              explanation:
                "Perpetual growth should sit near long-run GDP or inflation, 2 to 3%; anything over 5% implies the company outgrows the economy forever.",
            },
            {
              kind: "numeric",
              id: "ib-dcf-5-6",
              prompt:
                "A Gordon growth terminal value of 1,577 and final year EBITDA of 150. Implied exit multiple?",
              answer: 10.5,
              tolerance: 0.05,
              unit: "x",
              explanation:
                "Implied multiple = TV / EBITDA = 1,577 / 150 = 10.5x. If comps trade at 8x, the growth assumption is too rich.",
              aside: "implied multiple = TV / final-year EBITDA",
            },
            {
              kind: "numeric",
              id: "ib-dcf-5-7",
              prompt:
                "Under the mid-year convention, what is the present value of 100 received in year 1 at a 10% discount rate?",
              answer: 95.35,
              tolerance: 0.05,
              explanation:
                "Discount at period 0.5: 100 / 1.10^0.5 = 100 / 1.0488 = 95.35, versus 90.91 at end-year.",
              aside: "PV = C / (1 + r)^(period - 0.5)",
            },
            {
              kind: "choice",
              id: "ib-dcf-5-8",
              prompt:
                "The terminal value makes up 85% of a DCF's enterprise value. What should you conclude?",
              options: [
                "The assumptions need rethinking; the value rests almost entirely on the terminal period",
                "The DCF is reliable because the terminal value is well specified",
                "The growth rate must be too low",
                "This is impossible in practice",
              ],
              answer: 0,
              explanation:
                "It is rare for the TV to be below 50%, but 80 to 90% means the projection period is barely contributing and the growth or multiple assumption deserves a hard look.",
            },
            {
              kind: "classify",
              id: "ib-dcf-5-9",
              prompt:
                "Is each pair of variables a standard DCF sensitivity table, or one to avoid?",
              buckets: ["Standard table", "Avoid"],
              items: [
                { text: "Exit multiple vs discount rate", bucket: 0 },
                { text: "Long-term growth vs discount rate", bucket: 0 },
                { text: "Exit multiple vs long-term growth", bucket: 1 },
                { text: "Revenue growth vs exit multiple", bucket: 0 },
              ],
              explanation:
                "Exit multiple and perpetual growth are two ways of setting the same terminal value, so a table of one against the other says nothing.",
            },
            {
              kind: "numeric",
              id: "ib-dcf-5-10",
              prompt:
                "An exit-multiple terminal value of 1,200, WACC 9%, final year FCF 100. Implied perpetual growth rate in %?",
              answer: 0.6,
              tolerance: 0.1,
              unit: "%",
              explanation:
                "g = (1,200 x 0.09 - 100) / (1,200 + 100) = (108 - 100) / 1,300 = 8 / 1,300 = 0.6%.",
              aside: "g = (TV x WACC - FCF) / (TV + FCF)",
            },
            {
              kind: "truefalse",
              id: "ib-dcf-5-11",
              prompt:
                "A 10% change in revenue usually moves a DCF value more than a 1% change in the discount rate.",
              answer: true,
              explanation:
                "Revenue compounds into every year's cash flow and into the terminal value, so a 10% move is large. Compare 1% with 1% and the discount rate usually matters more.",
            },
          ],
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
          teach:
            "Companies acquire for market share, faster growth, an undervalued seller, and above all synergies. Cost synergies (closing duplicate buildings, cutting overlapping staff) are taken seriously; revenue synergies are discounted, since nobody in M&A quite believes them. Strategic buyers can realise synergies, so they pay more than private equity. A buyer with unlimited resources prefers cash, then debt, then stock (most expensive, like the cost of equity), though it may use stock when its shares are richly valued. An all-stock deal exposes the seller to the buyer's share price; an exchange ratio fixes the number of shares rather than the value. A sell-side process runs from teaser and CIM through first-round indications, management presentations and second-round bids to exclusivity, confirmatory diligence, signing and closing. A fairness opinion says the price is fair from a financial point of view only.",
          keyPoints: [
            "Cost synergies are credible; revenue synergies are not.",
            "Preference with unlimited resources: cash, then debt, then stock.",
            "Sell-side: teaser, CIM, first-round IOIs, management presentations, second-round bids, exclusivity, diligence, signing.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "ib-ma-1-1",
              prompt:
                "Synergies from closing duplicate offices and removing overlapping staff are ___ synergies.",
              options: ["cost", "revenue", "financial", "tax"],
              answer: 0,
              explanation:
                "They reduce the combined cost base. Revenue synergies would be extra sales from cross-selling or new markets, which are far less certain.",
            },
            {
              kind: "truefalse",
              id: "ib-ma-1-2",
              prompt:
                "Cost synergies are generally treated as more reliable than revenue synergies.",
              answer: true,
              explanation:
                "Cutting a known cost is within management's control; selling more to the other side's customers is a hope, and bankers discount revenue synergies heavily.",
            },
            {
              kind: "choice",
              id: "ib-ma-1-3",
              prompt:
                "Why do strategic buyers usually pay more than private equity for the same target?",
              options: [
                "They can realise synergies with their existing business",
                "They have cheaper debt",
                "They do not need to earn a return",
                "They always pay with stock",
              ],
              answer: 0,
              explanation:
                "A strategic buyer can cut duplicated costs and cross-sell, so the target is worth more to it than on a standalone basis; a sponsor has no such overlap.",
            },
            {
              kind: "order",
              id: "ib-ma-1-4",
              prompt: "Order the stages of a sell-side process.",
              steps: [
                "Teaser and CIM sent to buyers",
                "First-round non-binding indications",
                "Management presentations and diligence",
                "Second-round bids and exclusivity",
                "Confirmatory diligence and signing",
                "Regulatory approvals and closing",
              ],
              explanation:
                "Marketing materials go out first, interest is narrowed over two rounds, one buyer gets exclusivity to confirm its diligence, then the deal is signed and closed.",
            },
            {
              kind: "classify",
              id: "ib-ma-1-5",
              prompt: "Which form of payment does each statement describe?",
              buckets: ["Cash", "Stock"],
              items: [
                { text: "Cheapest and least risky for the buyer", bucket: 0 },
                { text: "Exposes the seller to the buyer's share price", bucket: 1 },
                { text: "Most expensive, close to the cost of equity", bucket: 1 },
                { text: "Used when the buyer's shares are richly valued", bucket: 1 },
                { text: "Preferred by a buyer with unlimited resources", bucket: 0 },
              ],
              explanation:
                "Cash is cheapest and certain. Stock costs the buyer its earnings yield and shifts share-price risk onto the seller, but is attractive when the buyer's shares are expensive.",
            },
            {
              kind: "choice",
              id: "ib-ma-1-6",
              prompt: "An exchange ratio in an all-stock deal fixes",
              options: [
                "The number of buyer shares each seller share receives",
                "The dollar value each seller share receives",
                "The buyer's share price at closing",
                "The premium in percentage terms",
              ],
              answer: 0,
              explanation:
                "With a fixed exchange ratio the share count is set and the value floats with the buyer's price, which is what exposes the seller to that price.",
            },
            {
              kind: "match",
              id: "ib-ma-1-7",
              prompt: "Match each sell-side document or term to its description.",
              pairs: [
                ["Teaser", "One to two anonymous pages"],
                ["CIM", "Detailed 80 to 150 page information memorandum"],
                ["IOI", "First-round non-binding indication of interest"],
                ["Fairness opinion", "Bank's view that the price is financially fair"],
              ],
              explanation:
                "The teaser attracts interest without naming the company, the CIM gives the detail after an NDA, IOIs narrow the field, and the fairness opinion comes just before closing.",
            },
            {
              kind: "truefalse",
              id: "ib-ma-1-8",
              prompt:
                "A fairness opinion covers the legal and tax terms of a deal as well as the price.",
              answer: false,
              explanation:
                "It addresses financial fairness only: whether the price paid or received is fair from a financial point of view. Legal and tax matters are for the lawyers.",
            },
            {
              kind: "choice",
              id: "ib-ma-1-9",
              prompt:
                "What is the standard interview answer for why most acquisitions fail to create value?",
              options: [
                "Integration is hard and some deals are done for ego",
                "Interest rates rise after closing",
                "The seller's auditors object",
                "Synergies are always zero",
              ],
              answer: 0,
              explanation:
                "Combining two businesses is operationally difficult, and buyers often overpay for reasons that have little to do with synergies.",
            },
            {
              kind: "match",
              id: "ib-ma-1-10",
              prompt: "Match each takeover defence to what it does.",
              pairs: [
                ["Poison pill", "Rights plan that makes a takeover costly without board approval"],
                ["Staggered board", "Directors elected in classes, so no single-vote replacement"],
                ["White knight", "Friendly rival bidder"],
                ["Golden parachute", "Large executive payouts on a change of control"],
              ],
              explanation:
                "Pills and staggered boards raise the cost and time of a hostile bid; a white knight offers a friendlier buyer; parachutes make a change of control expensive.",
            },
          ],
        },
        {
          id: "ib-ma-2",
          title: "Accretion and dilution",
          teach:
            "A deal is accretive if the combined EPS beats the buyer's standalone EPS: accretion % = combined EPS / buyer's EPS - 1. One rule covers every payment mix: compare the seller's earnings yield at the price paid (seller's net income / equity purchase price) with the after-tax cost of what you pay with. Cost of cash = foregone interest rate x (1 - t); cost of debt = interest rate x (1 - t); cost of stock = 1 / buyer's P/E. If the seller's yield exceeds the cost, the deal is accretive. For all-stock deals this is the P/E rule: a buyer on a higher P/E than the seller's deal P/E is accretive. Accretion is an accounting outcome; a deal can be accretive and still destroy value if the premium exceeds the synergies.",
          keyPoints: [
            "Accretive if the seller's yield at the price paid exceeds the after-tax cost of the funding.",
            "Cost of cash or debt = rate x (1 - t); cost of stock = 1 / buyer's P/E.",
            "All-stock shortcut: buyer P/E above the deal P/E is accretive. Apply the premium to the seller's P/E first.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "ib-ma-2-1",
              prompt:
                "An all-stock deal is accretive when the buyer's P/E is ___ than the seller's P/E at the deal price.",
              options: ["higher", "lower", "more volatile", "more recent"],
              answer: 0,
              explanation:
                "A higher P/E means a lower earnings yield, so the buyer gives up less earnings per dollar of stock than it receives from the seller.",
            },
            {
              kind: "numeric",
              id: "ib-ma-2-2",
              prompt:
                "The buyer's P/E is 25x. What is its cost of stock, expressed as an earnings yield in %?",
              answer: 4,
              tolerance: 0.01,
              unit: "%",
              explanation: "Cost of stock = 1 / P/E = 1 / 25 = 0.04 = 4%.",
              aside: "cost of stock = 1 / buyer's P/E",
            },
            {
              kind: "numeric",
              id: "ib-ma-2-3",
              prompt:
                "The buyer borrows at 6% and its tax rate is 25%. After-tax cost of debt in %?",
              answer: 4.5,
              tolerance: 0.01,
              unit: "%",
              explanation: "6% x (1 - 0.25) = 6% x 0.75 = 4.5%.",
              aside: "after-tax cost of debt = rate x (1 - t)",
            },
            {
              kind: "truefalse",
              id: "ib-ma-2-4",
              prompt:
                "A buyer on a 25x P/E that pays all stock for a target at a 15x deal P/E makes an accretive deal.",
              answer: true,
              explanation:
                "Buyer's cost of stock is 1 / 25 = 4%; seller's yield is 1 / 15 = 6.7%. The buyer gets more earnings per dollar of stock than it gives up, so the deal is accretive. Reverse the P/Es and it is dilutive.",
            },
            {
              kind: "choice",
              id: "ib-ma-2-5",
              prompt:
                "A target earning net income of 10 is bought for 100, funded entirely with debt at 10% interest and a 40% tax rate. Accretive or dilutive?",
              options: [
                "Accretive: yield 10% beats the after-tax debt cost of 6%",
                "Dilutive: 10% interest equals the 10% yield",
                "Dilutive: debt-funded deals are always dilutive",
                "Cannot tell without the buyer's P/E",
              ],
              answer: 0,
              explanation:
                "Seller's yield = 10 / 100 = 10%. Cost of debt after tax = 10% x 0.6 = 6%. Yield beats cost, so accretive. The buyer's P/E only matters for the stock portion.",
            },
            {
              kind: "numeric",
              id: "ib-ma-2-6",
              prompt:
                "A target trades at 12x P/E and is bought at a 30% premium. What is the deal P/E, in x?",
              answer: 15.6,
              tolerance: 0.01,
              unit: "x",
              explanation:
                "12 x 1.30 = 15.6x. Compare the buyer's P/E with this, not with the 12x trading multiple.",
            },
            {
              kind: "numeric",
              id: "ib-ma-2-7",
              prompt:
                "Buyer: 10 shares, net income 10, EPS 1.00. It issues 6 new shares to buy a target with net income 10. Combined EPS?",
              answer: 1.25,
              tolerance: 0.01,
              explanation:
                "Combined net income 10 + 10 = 20 over 10 + 6 = 16 shares: 20 / 16 = 1.25.",
            },
            {
              kind: "numeric",
              id: "ib-ma-2-8",
              prompt: "Combined EPS is 1.25 against a standalone EPS of 1.00. Accretion in %?",
              answer: 25,
              tolerance: 0.1,
              unit: "%",
              explanation: "Accretion = 1.25 / 1.00 - 1 = 0.25 = 25%.",
              aside: "accretion % = combined EPS / standalone EPS - 1",
            },
            {
              kind: "truefalse",
              id: "ib-ma-2-9",
              prompt:
                "An EPS-accretive deal has, by definition, created value for the buyer's shareholders.",
              answer: false,
              explanation:
                "Accretion is an accounting outcome. A deal can be accretive and still destroy value if the premium paid exceeds the synergies actually achieved.",
            },
            {
              kind: "numeric",
              id: "ib-ma-2-10",
              prompt:
                "Target net income 90 million, funded entirely with 6% debt at a 25% tax rate. Maximum purchase price in millions at which the deal breaks even?",
              answer: 2000,
              explanation:
                "After-tax cost of debt = 6% x 0.75 = 4.5%. Break-even when yield equals cost: 90 / price = 0.045, so price = 90 / 0.045 = 2,000 million. Above that it is dilutive.",
              aside: "break-even price = seller's net income / after-tax cost of funding",
            },
            {
              kind: "classify",
              id: "ib-ma-2-11",
              prompt: "Which side of the accretion rule of thumb does each input belong to?",
              buckets: ["Seller's yield", "Cost of funding"],
              items: [
                { text: "Seller's net income / purchase price", bucket: 0 },
                { text: "Interest rate on new debt x (1 - t)", bucket: 1 },
                { text: "1 / buyer's P/E", bucket: 1 },
                { text: "Foregone interest on cash x (1 - t)", bucket: 1 },
              ],
              explanation:
                "The yield is what the buyer receives per dollar paid; the costs are what each dollar of cash, debt or stock gives up. Accretive when the yield is higher.",
            },
          ],
        },
        {
          id: "ib-ma-3",
          title: "Purchase price allocation and goodwill",
          teach:
            "On closing, the seller's assets and liabilities are added to the buyer's balance sheet and written up to fair value. Goodwill is the plug: equity purchase price minus the fair value of identifiable net assets. In a stock purchase the tax basis does not step up, so the extra book depreciation on write-ups is not deductible; a deferred tax liability of write-up x tax rate is created, and it increases goodwill. Example at 25% tax: price 2,000; net assets at book 800; write-ups 800; DTL 200; identifiable net assets 1,400; goodwill 600. An asset purchase steps up the tax basis, creates no DTL and lowers goodwill; sellers prefer stock deals, buyers prefer asset deals. Transaction fees are expensed; financing fees are capitalised and amortised. An earn-out defers part of the price until a target is hit.",
          keyPoints: [
            "Goodwill = purchase price - fair value of identifiable net assets, the balance sheet plug.",
            "DTL = write-up x tax rate; it raises goodwill in a stock purchase.",
            "Asset purchase: tax step-up, no DTL, lower goodwill; buyers prefer it, sellers prefer stock deals.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "ib-ma-3-1",
              prompt:
                "Goodwill is the ___ that makes the combined balance sheet balance after an acquisition.",
              options: ["plug", "asset write-up", "deferred tax liability", "premium"],
              answer: 0,
              explanation:
                "Whatever the buyer pays above the fair value of identifiable net assets has to sit somewhere on the asset side; goodwill is that residual.",
            },
            {
              kind: "numeric",
              id: "ib-ma-3-2",
              prompt:
                "A buyer pays 1,000 for a seller with assets 1,500, liabilities 600 and equity 900. Goodwill, with no write-ups?",
              answer: 100,
              explanation:
                "Goodwill = 1,000 - 900 = 100. The seller's assets and liabilities come across; the 100 plugs the gap left by paying more than book equity.",
              aside: "goodwill = purchase price - seller's book equity",
            },
            {
              kind: "numeric",
              id: "ib-ma-3-3",
              prompt:
                "Asset write-ups of 800 at a 25% tax rate in a stock purchase. Deferred tax liability created?",
              answer: 200,
              explanation:
                "DTL = 800 x 0.25 = 200. The write-ups raise book depreciation but not tax depreciation, so book tax falls below cash tax over time.",
              aside: "DTL = write-up x tax rate",
            },
            {
              kind: "numeric",
              id: "ib-ma-3-4",
              prompt:
                "Purchase price 2,000; net assets at book 800; write-ups 800; DTL 200. Goodwill?",
              answer: 600,
              explanation:
                "Identifiable net assets = 800 + 800 - 200 = 1,400. Goodwill = 2,000 - 1,400 = 600.",
              aside: "goodwill = price - (book net assets + write-ups - DTL)",
            },
            {
              kind: "truefalse",
              id: "ib-ma-3-5",
              prompt: "A deferred tax liability created on asset write-ups reduces goodwill.",
              answer: false,
              explanation:
                "The DTL is a liability, so it lowers identifiable net assets and therefore raises goodwill. In the example goodwill is 600 with the DTL and 400 without.",
            },
            {
              kind: "choice",
              id: "ib-ma-3-6",
              prompt:
                "Why is a deferred tax liability created on asset write-ups in a stock purchase?",
              options: [
                "The tax basis does not step up, so the extra book depreciation is not tax deductible",
                "The buyer pays extra tax at closing",
                "Write-ups are taxable income for the seller",
                "Goodwill is amortised for tax purposes",
              ],
              answer: 0,
              explanation:
                "Book depreciation rises with the write-up but cash tax is based on the old basis, so cash taxes exceed book taxes over time; the DTL records that future payment.",
            },
            {
              kind: "classify",
              id: "ib-ma-3-7",
              prompt: "Does each feature describe a stock purchase or an asset purchase?",
              buckets: ["Stock purchase", "Asset purchase"],
              items: [
                { text: "Buyer takes all assets and liabilities", bucket: 0 },
                { text: "Tax basis steps up to fair value", bucket: 1 },
                { text: "Deferred tax liability created on write-ups", bucket: 0 },
                { text: "Seller is taxed twice", bucket: 1 },
                { text: "Most common for public targets", bucket: 0 },
              ],
              explanation:
                "Stock deals are simpler and taxed once for the seller but give the buyer no step-up. Asset deals let the buyer pick assets and get a step-up, at the cost of double taxation for the seller.",
            },
            {
              kind: "truefalse",
              id: "ib-ma-3-8",
              prompt:
                "Transaction advisory fees are expensed, while financing fees are capitalised and amortised over the life of the debt.",
              answer: true,
              explanation:
                "Advisory and legal fees hit retained earnings at closing; the cost of raising the debt is spread over its life. Reversing the two is the common slip.",
            },
            {
              kind: "choice",
              id: "ib-ma-3-9",
              prompt: "An earn-out is",
              options: [
                "A deferred, contingent payment made if the seller hits a target after closing",
                "A fee paid to the bank on closing",
                "A clause letting the buyer walk away from the deal",
                "A dividend paid to the seller's shareholders at signing",
              ],
              answer: 0,
              explanation:
                "For example, 10 million more in three years if revenue reaches 100 million. It bridges a valuation gap and keeps the seller's management motivated.",
            },
            {
              kind: "numeric",
              id: "ib-ma-3-10",
              prompt:
                "Purchase price 2,000; net assets at book 800; write-ups 800; no DTL because it is an asset purchase. Goodwill?",
              answer: 400,
              explanation:
                "Identifiable net assets = 800 + 800 = 1,600. Goodwill = 2,000 - 1,600 = 400, lower than the 600 in the stock deal.",
            },
          ],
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
          teach:
            "In a leveraged buyout a sponsor buys a company with mostly debt, uses the company's cash flow to repay it over three to seven years, and sells at an exit multiple. Debt is not the sponsor's money, so a given exit value is spread over a smaller equity cheque, like a house bought with a mortgage. Sources and uses: entry at 10x EBITDA of 100 is 1,000; 5x debt is 500, so sponsor equity is 500. Tranches, from cheapest and most senior to dearest: revolver, term loan A, term loan B, senior notes, subordinated notes, mezzanine, equity. Bank debt is floating (a spread over SOFR or SONIA), amortising, prepayable, with maintenance covenants. High-yield notes are fixed rate, bullet, with incurrence covenants and call protection. PIK interest accrues to principal instead of being paid in cash.",
          keyPoints: [
            "Buy with mostly debt, repay from cash flow, exit at a multiple; leverage magnifies the equity return.",
            "Sponsor equity = purchase price - debt raised (plus fees).",
            "Seniority and cost: revolver, TLA, TLB, senior notes, subordinated, mezzanine, equity.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "ib-lbo-1-1",
              prompt:
                "In an LBO the company's own ___ is used to repay the acquisition debt over the holding period.",
              options: ["cash flow", "share capital", "goodwill", "revenue"],
              answer: 0,
              explanation:
                "The target services and repays the debt from the cash it generates, which is why stable cash flow is the first thing a sponsor looks for.",
            },
            {
              kind: "numeric",
              id: "ib-lbo-1-2",
              prompt: "EBITDA 100, entry at 10x, debt of 5x EBITDA. Sponsor equity?",
              answer: 500,
              explanation:
                "Purchase price = 10 x 100 = 1,000. Debt = 5 x 100 = 500. Equity = 1,000 - 500 = 500.",
              aside: "equity = purchase price - debt",
            },
            {
              kind: "order",
              id: "ib-lbo-1-3",
              prompt:
                "Order the tranches from most senior and cheapest to most junior and dearest.",
              steps: [
                "Revolver",
                "Term loan B",
                "Senior notes",
                "Subordinated notes",
                "Mezzanine",
                "Equity",
              ],
              explanation:
                "Secured bank debt comes first, then unsecured senior notes, then subordinated and mezzanine, with equity last in line and so demanding the highest return.",
            },
            {
              kind: "truefalse",
              id: "ib-lbo-1-4",
              prompt: "Bank debt such as a term loan is usually fixed rate with a bullet maturity.",
              answer: false,
              explanation:
                "Bank debt floats over a benchmark, amortises and can be prepaid. Fixed rate and bullet describe high-yield notes.",
            },
            {
              kind: "classify",
              id: "ib-lbo-1-5",
              prompt: "Does each feature describe bank debt or high-yield notes?",
              buckets: ["Bank debt", "High-yield notes"],
              items: [
                { text: "Floating rate over SOFR or SONIA", bucket: 0 },
                { text: "Fixed coupon, bullet maturity", bucket: 1 },
                { text: "Maintenance covenants", bucket: 0 },
                { text: "Incurrence covenants and call protection", bucket: 1 },
                { text: "Amortises and is prepayable", bucket: 0 },
              ],
              explanation:
                "Bank debt is cheaper, floating, amortising and tested against maintenance covenants. High-yield is fixed, bullet, protected from early repayment and limited only by incurrence tests.",
            },
            {
              kind: "choice",
              id: "ib-lbo-1-6",
              prompt: "Why does leverage raise the sponsor's return?",
              options: [
                "Exit value is spread over a smaller equity cheque, since debt is not the sponsor's money",
                "Debt is free",
                "Interest increases EBITDA",
                "Lenders share the upside with the sponsor",
              ],
              answer: 0,
              explanation:
                "Like a mortgage: the house's gain accrues to the small down payment, not to the lender, who only gets interest. The same exit equity on less invested equity is a higher return.",
            },
            {
              kind: "order",
              id: "ib-lbo-1-7",
              prompt: "Put the steps of an LBO model in order.",
              steps: [
                "Set purchase price, leverage and operating assumptions",
                "Build sources and uses to find sponsor equity",
                "Adjust the balance sheet for new debt, equity and goodwill",
                "Project cash flow and debt paydown",
                "Assume an exit and compute MOIC and IRR",
              ],
              explanation:
                "Assumptions, then the funding, then the opening balance sheet, then the projection, then the exit and returns.",
            },
            {
              kind: "numeric",
              id: "ib-lbo-1-8",
              prompt:
                "Purchase price 800. Debt raised: a 400 term loan and 150 of notes. Sponsor equity, ignoring fees?",
              answer: 250,
              explanation: "Total debt = 400 + 150 = 550. Equity = 800 - 550 = 250.",
              aside: "equity = purchase price - debt",
            },
            {
              kind: "fill",
              id: "ib-lbo-1-9",
              prompt: "PIK interest is not paid in cash; it ___ to the loan's principal.",
              options: ["accrues", "amortises", "defaults", "discounts"],
              answer: 0,
              explanation:
                "Payment-in-kind interest is expensed on the income statement and added back on the cash flow statement, with the balance of the loan growing instead.",
            },
            {
              kind: "choice",
              id: "ib-lbo-1-10",
              prompt:
                "A sponsor plans heavy capex and bolt-on acquisitions during the hold. Which debt suits it better?",
              options: [
                "Bank debt: cheaper and no incurrence covenants",
                "High-yield notes: no maintenance covenants",
                "Mezzanine: the cheapest tranche",
                "Equity: no covenants at all",
              ],
              answer: 0,
              explanation:
                "Incurrence covenants in high-yield notes restrict new debt and acquisitions. Bank debt has maintenance tests but leaves the company free to invest, and costs less.",
            },
          ],
        },
        {
          id: "ib-lbo-2",
          title: "LBO returns and the paper LBO",
          teach:
            "Returns come from three drivers: EBITDA growth, multiple expansion (exit above entry) and debt paydown; sponsors prefer the first and third and most target an IRR of about 20 to 25%. MOIC = cash out / cash in. With one entry and one exit, IRR = MOIC^(1 / years) - 1. Exact figures: 2x in 3 years is 26.0%; 2x in 5 years 14.9%; 3x in 5 years 24.6%. Mental shortcut: 100% / years, then about three quarters of that. Paper LBO: EBITDA 100, entry 10x = 1,000, 5x debt = 500, equity 500. EBITDA grows to 130; 200 of debt repaid, leaving 300; exit at 10x = 1,300; exit equity 1,000; MOIC 2.0x, about 15% over five years. Good candidates: stable cash flows, low capex, scope for cost cuts, hard assets, a clear exit, a sensible price.",
          keyPoints: [
            "Drivers: EBITDA growth, multiple expansion, debt paydown.",
            "IRR = MOIC^(1 / years) - 1; 2x in 3 years is 26%, 3x in 5 years is 25%.",
            "Exit equity = exit EV - remaining debt; MOIC = exit equity / entry equity.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "ib-lbo-2-1",
              prompt: "MOIC is total cash received divided by total cash ___.",
              options: ["invested", "borrowed", "earned", "distributed"],
              answer: 0,
              explanation:
                "Multiple of invested capital: what the sponsor gets back over what it put in. It ignores time, which is why IRR is reported alongside it.",
            },
            {
              kind: "numeric",
              id: "ib-lbo-2-2",
              prompt: "Entry equity 500 and exit equity 1,000. MOIC in x?",
              answer: 2,
              unit: "x",
              explanation: "MOIC = 1,000 / 500 = 2.0x.",
              aside: "MOIC = exit equity / entry equity",
            },
            {
              kind: "numeric",
              id: "ib-lbo-2-3",
              prompt: "A 2x return over 3 years. IRR in %?",
              answer: 26,
              tolerance: 1,
              unit: "%",
              explanation:
                "IRR = 2^(1 / 3) - 1 = 1.26 - 1 = 26.0%. The rule of thumb says about 25%; the exact figure is 26%.",
              aside: "IRR = MOIC^(1 / years) - 1",
            },
            {
              kind: "numeric",
              id: "ib-lbo-2-4",
              prompt: "A 3x return over 5 years. IRR in %?",
              answer: 24.6,
              tolerance: 1,
              unit: "%",
              explanation: "IRR = 3^(1 / 5) - 1 = 1.246 - 1 = 24.6%, the classic about 25%.",
              aside: "IRR = MOIC^(1 / years) - 1",
            },
            {
              kind: "match",
              id: "ib-lbo-2-5",
              prompt: "Match each return driver to how it works.",
              pairs: [
                ["EBITDA growth", "Higher exit EV from a bigger EBITDA"],
                ["Multiple expansion", "Exit multiple above the entry multiple"],
                ["Debt paydown", "Less debt to subtract at exit"],
                ["Dividend recap", "Equity returned early, lifting IRR"],
              ],
              explanation:
                "Exit equity = exit multiple x exit EBITDA - remaining debt, so each driver moves one term; a recap returns cash sooner, which helps IRR more than MOIC.",
            },
            {
              kind: "numeric",
              id: "ib-lbo-2-6",
              prompt:
                "EBITDA 100 bought at 10x with 5x debt. EBITDA grows to 130, 200 of debt is repaid, exit at 10x. Exit equity?",
              answer: 1000,
              explanation:
                "Exit EV = 10 x 130 = 1,300. Remaining debt = 500 - 200 = 300. Exit equity = 1,300 - 300 = 1,000, a 2.0x on 500 of entry equity.",
              aside: "exit equity = exit EV - remaining debt",
            },
            {
              kind: "numeric",
              id: "ib-lbo-2-7",
              prompt:
                "Same deal but the exit is at 8x: EBITDA 130, remaining debt 300, entry equity 500. MOIC in x?",
              answer: 1.48,
              tolerance: 0.01,
              unit: "x",
              explanation:
                "Exit EV = 8 x 130 = 1,040. Exit equity = 1,040 - 300 = 740. MOIC = 740 / 500 = 1.48x. Multiple contraction costs half the return.",
            },
            {
              kind: "choice",
              id: "ib-lbo-2-8",
              prompt: "Which variable usually has the biggest effect on LBO returns?",
              options: [
                "Purchase and exit multiples",
                "Revenue growth",
                "The revolver's commitment fee",
                "The tax rate",
              ],
              answer: 0,
              explanation:
                "Entry and exit multiples come first, then leverage, then growth and margins. Almost any deal works at the right price.",
            },
            {
              kind: "truefalse",
              id: "ib-lbo-2-9",
              prompt:
                "Deal A returns 2.5x in 3 years and Deal B returns 3.5x in 6 years, so Deal B has the higher IRR.",
              answer: false,
              explanation:
                "Deal A is about 36% a year (2.5^(1 / 3) - 1); Deal B is about 23% (3.5^(1 / 6) - 1). A bigger multiple over twice the time is a lower annual rate.",
            },
            {
              kind: "classify",
              id: "ib-lbo-2-10",
              prompt: "Is each trait attractive or unattractive in an LBO candidate?",
              buckets: ["Attractive", "Unattractive"],
              items: [
                { text: "Stable, predictable cash flows", bucket: 0 },
                { text: "Heavy ongoing capex needs", bucket: 1 },
                { text: "Scope for cost cuts", bucket: 0 },
                { text: "Hard assets to borrow against", bucket: 0 },
                { text: "Volatile, unproven revenue", bucket: 1 },
              ],
              explanation:
                "Debt has to be serviced every year, so predictable cash and low capex matter most; collateral and cost-cutting scope help; volatility is the enemy.",
            },
            {
              kind: "numeric",
              id: "ib-lbo-2-11",
              prompt: "A 2x return over 5 years. IRR in %?",
              answer: 14.9,
              tolerance: 1,
              unit: "%",
              explanation: "IRR = 2^(1 / 5) - 1 = 1.149 - 1 = 14.9%, the about 15% rule of thumb.",
              aside: "IRR = MOIC^(1 / years) - 1",
            },
          ],
        },
        {
          id: "ib-lbo-3",
          title: "Capital markets basics",
          teach:
            "A bond's price is the present value of its coupons and face value at the yield to maturity, so price and yield move in opposite directions. Above par means a yield below the coupon (a premium); below par, a yield above the coupon (a discount). The yield curve plots yield against maturity: normally upward sloping; inverted (long yields below short) is read as a recession signal. A convertible bond can be exchanged for a set number of shares, so investors accept a lower coupon; on conversion, debt falls and equity rises by the same amount with no cash moving. A buyback cuts the share count and raises EPS; dividends keep the count and are taxed as income. IPO pricing uses public comps: derive EV, back into equity value, subtract the IPO proceeds, divide by old plus new shares.",
          keyPoints: [
            "Bond price and yield move inversely; above par means yield below coupon.",
            "Yield curve: normal upward, inverted read as a recession signal, flat between.",
            "Conversion: debt down, equity up, no cash. Buybacks cut shares and lift EPS.",
          ],
          exercises: [
            {
              kind: "truefalse",
              id: "ib-lbo-3-1",
              prompt: "When a bond's yield rises, its price rises too.",
              answer: false,
              explanation:
                "The coupons are fixed, so a higher required yield can only be delivered by a lower price. Price and yield always move in opposite directions.",
            },
            {
              kind: "fill",
              id: "ib-lbo-3-2",
              prompt: "A bond trading above par has a yield to maturity ___ its coupon rate.",
              options: ["below", "above", "equal to", "twice"],
              answer: 0,
              explanation:
                "Paying more than face for the same coupons lowers the return, so the yield sits below the coupon. Below par is the reverse.",
            },
            {
              kind: "choice",
              id: "ib-lbo-3-3",
              prompt: "An inverted yield curve means",
              options: [
                "Long-term yields are below short-term yields, often read as a recession signal",
                "Short-term yields are below long-term yields",
                "Yields are the same at every maturity",
                "Bond prices have inverted relative to equities",
              ],
              answer: 0,
              explanation:
                "Normally longer maturities pay more. When they pay less, markets expect falling rates and inflation ahead, which is why inversion is read as a downturn signal.",
            },
            {
              kind: "numeric",
              id: "ib-lbo-3-4",
              prompt:
                "Profit is 1,000,000 with 100,000 shares. A buyback cuts the count to 80,000. New EPS?",
              answer: 12.5,
              explanation:
                "EPS = 1,000,000 / 80,000 = 12.50, up from 10.00. Same profit, fewer shares.",
            },
            {
              kind: "classify",
              id: "ib-lbo-3-5",
              prompt: "Does each statement describe a dividend or a buyback?",
              buckets: ["Dividend", "Buyback"],
              items: [
                { text: "Reduces the share count", bucket: 1 },
                { text: "Taxed as income when paid", bucket: 0 },
                { text: "Signals the shares are undervalued", bucket: 1 },
                { text: "Predictable income for shareholders", bucket: 0 },
                { text: "Lets each shareholder choose whether to sell", bucket: 1 },
              ],
              explanation:
                "Both return cash and reduce book equity. A buyback retires shares, is more tax-efficient and is optional for each holder; a dividend is steady, taxed as income and keeps the count.",
            },
            {
              kind: "choice",
              id: "ib-lbo-3-6",
              prompt: "A convertible bond converts into shares. What happens on the balance sheet?",
              options: [
                "Debt down, equity up by the same amount, no cash movement",
                "Cash down, debt down",
                "Debt down, cash up",
                "Equity down, debt up",
              ],
              answer: 0,
              explanation:
                "The lender becomes a shareholder: the liability is swapped for common stock and APIC. Nothing passes through the income statement or the cash balance.",
            },
            {
              kind: "numeric",
              id: "ib-lbo-3-7",
              prompt:
                "A one-year bond pays a 5% annual coupon on 1,000 face and the yield to maturity is 10%. Price?",
              answer: 954.55,
              tolerance: 0.05,
              explanation:
                "One payment of 1,050 in a year: 1,050 / 1.10 = 954.55. Yield above coupon, so the bond trades below par.",
              aside: "price = (coupon + face) / (1 + yield) for a one-year bond",
            },
            {
              kind: "truefalse",
              id: "ib-lbo-3-8",
              prompt:
                "Investors accept a lower coupon on a convertible bond than on straight debt because of the conversion option.",
              answer: true,
              explanation:
                "The right to convert into shares has value, so the holder gives up some coupon for it. The issuer gets cheaper, tax-deductible debt with dilution deferred.",
            },
            {
              kind: "order",
              id: "ib-lbo-3-9",
              prompt: "Order the steps of an IPO valuation.",
              steps: [
                "Value the company on public comps to get EV",
                "Bridge from EV to equity value",
                "Subtract the IPO proceeds (the new cash)",
                "Divide by old plus new shares for the offer price",
              ],
              explanation:
                "Only public comps apply (there is no deal). The new cash raised is removed so it is not valued twice, and the price is per share including the new shares.",
            },
            {
              kind: "choice",
              id: "ib-lbo-3-10",
              prompt:
                "A company's shares are richly valued and its cash flows are unpredictable. It most plausibly raises money by",
              options: ["Issuing equity", "Issuing debt", "A dividend recap", "Buying back shares"],
              answer: 0,
              explanation:
                "Expensive shares make equity cheap to issue, and unpredictable cash flows make fixed interest dangerous. Debt suits stable cash flows and a wish to avoid dilution.",
            },
            {
              kind: "numeric",
              id: "ib-lbo-3-11",
              prompt:
                "A convertible bond has 1,000 par and a conversion price of 25. How many shares does one bond convert into?",
              answer: 40,
              explanation: "Conversion ratio = par / conversion price = 1,000 / 25 = 40 shares.",
            },
          ],
        },
        {
          id: "ib-lbo-4",
          title: "Mixed review: the interview",
          teach:
            "This lesson is the interview. The questions come in the shape interviewers use, across the whole track, with no hint of which unit they belong to. Expect the three always-asked prompts: walk me through the statements and how they link, depreciation up by 10, and walk me through a DCF; then EV versus equity value, the three valuation methods, accretion/dilution and LBO returns. Answer in the order the method demands (describing the statements: income statement, balance sheet, cash flow statement; walking a change through: income statement, cash flow statement, balance sheet; a DCF: project, discount, terminal value, sum) and state your assumptions, especially the tax rate. When a question has a simple answer and a refinement (all cash versus excess cash, terminal value timing, leases in EV), give the simple answer first and then volunteer the refinement.",
          keyPoints: [
            "Three always-asked questions: statement links, depreciation up by 10, walk me through a DCF.",
            "State the tax rate and the sign of every change.",
            "Simple answer first, then the refinement.",
          ],
          exercises: [
            {
              kind: "order",
              id: "ib-lbo-4-1",
              prompt:
                "Walk me through the three statements (describe them, do not walk a change through): order the canonical answer, which ends with the cash flow statement tying cash back to the balance sheet.",
              steps: [
                "Income statement: revenue and expenses down to net income",
                "Balance sheet: assets equal liabilities plus equity",
                "Cash flow statement: net income, non-cash items, working capital",
                "Investing and financing flows, then the net change in cash",
              ],
              explanation:
                "The canonical answer names the income statement, the balance sheet and the cash flow statement in turn, ending with the cash that ties back to the balance sheet. (Walking a change through uses a different order: income statement, cash flow statement, balance sheet.)",
            },
            {
              kind: "numeric",
              id: "ib-lbo-4-2",
              prompt:
                "Depreciation rises by 10 at a 30% tax rate. Change in cash? (negative for a fall)",
              answer: 3,
              explanation:
                "Cash change = 10 x 0.30 = +3. Net income is down 7, and the 10 is added back.",
            },
            {
              kind: "numeric",
              id: "ib-lbo-4-3",
              prompt:
                "Depreciation rises by 10 at a 30% tax rate. Change in net income? (negative for a fall)",
              answer: -7,
              explanation:
                "Net income change = -10 x (1 - 0.30) = -7. Total assets fall 7 (PP&E -10, cash +3) and equity falls 7.",
            },
            {
              kind: "choice",
              id: "ib-lbo-4-4",
              prompt: "Which pairing of cash flow and discount rate is correct?",
              options: [
                "Unlevered FCF at WACC; levered FCF at the cost of equity",
                "Unlevered FCF at the cost of equity; levered FCF at WACC",
                "Both at WACC",
                "Both at the cost of debt",
              ],
              answer: 0,
              explanation:
                "Cash flow to all investors is discounted at the rate all investors require; cash flow to shareholders at the rate shareholders require. Mixing them misstates value.",
            },
            {
              kind: "numeric",
              id: "ib-lbo-4-5",
              prompt:
                "Equity value 3,000, debt 1,200, cash 400, minority interest 100. Enterprise value?",
              answer: 3900,
              explanation: "EV = 3,000 + 1,200 + 100 - 400 = 3,900.",
            },
            {
              kind: "classify",
              id: "ib-lbo-4-6",
              prompt: "Does each metric pair with enterprise value or with equity value?",
              buckets: ["Enterprise value", "Equity value"],
              items: [
                { text: "EBIT", bucket: 0 },
                { text: "Levered free cash flow", bucket: 1 },
                { text: "Revenue", bucket: 0 },
                { text: "Net income", bucket: 1 },
              ],
              explanation: "Before interest goes with EV; after interest goes with equity value.",
            },
            {
              kind: "numeric",
              id: "ib-lbo-4-7",
              prompt:
                "Risk-free 4%, beta 1.0, ERP 5%. Capital structure 50% equity, 50% debt at 6% pre-tax, tax 25%. WACC in %?",
              answer: 6.75,
              tolerance: 0.01,
              unit: "%",
              explanation:
                "Cost of equity = 4% + 1.0 x 5% = 9%. WACC = 0.5 x 9% + 0.5 x 6% x 0.75 = 4.5% + 2.25% = 6.75%.",
              aside: "WACC = Ke x E/V + Kd x (1 - t) x D/V",
            },
            {
              kind: "truefalse",
              id: "ib-lbo-4-8",
              prompt:
                "Precedent transactions usually give higher values than trading comps because of the control premium.",
              answer: true,
              explanation:
                "Deal prices include a premium for control, so transaction multiples sit above trading multiples. The DCF can land anywhere.",
            },
            {
              kind: "numeric",
              id: "ib-lbo-4-9",
              prompt:
                "A buyer on 20x P/E pays all stock for a target at a 25x deal P/E. Seller's yield minus buyer's cost of stock, in percentage points? (negative means dilutive)",
              answer: -1,
              tolerance: 0.01,
              explanation:
                "Seller's yield = 1 / 25 = 4%. Buyer's cost of stock = 1 / 20 = 5%. 4% - 5% = -1 point: the deal is dilutive.",
            },
            {
              kind: "numeric",
              id: "ib-lbo-4-10",
              prompt: "Sponsor equity 300 at entry; exit equity 962.5 after five years. MOIC in x?",
              answer: 3.21,
              tolerance: 0.02,
              unit: "x",
              explanation:
                "MOIC = 962.5 / 300 = 3.21x. The IRR would be 3.21^(1 / 5) - 1, about 26%.",
            },
            {
              kind: "choice",
              id: "ib-lbo-4-11",
              prompt:
                "An interviewer asks what cash to subtract in the EV bridge. The safest answer is",
              options: [
                "Subtract all cash, then note that strictly only excess cash should come off",
                "Subtract no cash, because cash is an operating asset",
                "Subtract only restricted cash",
                "Add cash, because a buyer receives it",
              ],
              answer: 0,
              explanation:
                "State the textbook formula first, then show you know the refinement: a company needs some cash to operate, and only the surplus is truly non-operating.",
            },
            {
              kind: "numeric",
              id: "ib-lbo-4-12",
              prompt:
                "Inventory that cost 30 is sold for 50 at a 40% tax rate. Change in cash? (negative for a fall)",
              answer: 42,
              explanation:
                "Profit 50 - 30 = 20; net income 20 x 0.6 = 12. Inventory falling by 30 releases cash: 12 + 30 = 42.",
            },
          ],
        },
      ],
    },
  ],
};
