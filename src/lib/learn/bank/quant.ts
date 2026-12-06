// Copied from simplytk.com (src/lib/learn-bank/quant.ts); keep the two in step.
import type { Track } from "../engine";

/**
 * The quant trading and research track: counting, probability, expected
 * value, distributions and waiting times, games and random walks, betting
 * and market making, then statistics and options, ending in a mixed review.
 * Every number here is re-derived from
 * docs/technicals-learning-research-notes/quant_canon.md.
 */
export const QUANT_TRACK: Track = {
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
          teach:
            "If one choice has m options and the next, independent choice has n, there are m x n combined outcomes: two dice give 6 x 6 = 36 ordered outcomes and a four-digit PIN has 10^4 = 10,000. Arranging n distinct things in a row has n x (n - 1) x ... x 1 = n! ways, so 5! = 120. If you only arrange k of them, stop after k factors: gold, silver and bronze among 8 runners go 8 x 7 x 6 = 336 ways. Around a round table only relative position matters, so fix one person and arrange the rest: (n - 1)!. Interviewers also expect quick arithmetic all the way through, so keep shortcuts ready, like 48 x 25 = 4,800 / 4 = 1,200.",
          keyPoints: [
            "Independent choices multiply: m x n outcomes.",
            "n distinct things in a row: n! orderings; k of them in order: n x (n - 1) x ... for k factors.",
            "A round table of n has (n - 1)! seatings.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "quant-counting-1-1",
              prompt:
                "The rule that m options followed by n independent options gives m x n outcomes is the ___ rule.",
              options: ["multiplication", "addition", "complement", "conditional"],
              answer: 0,
              explanation:
                "Independent choices multiply. Addition is for mutually exclusive alternatives (either this or that), not for choices made one after another.",
            },
            {
              kind: "numeric",
              id: "quant-counting-1-2",
              prompt:
                "Two fair dice are rolled. How many equally likely ordered outcomes are there?",
              answer: 36,
              explanation:
                "6 options for the first die times 6 for the second: 6 x 6 = 36. Ordered means (1, 2) and (2, 1) count separately.",
            },
            {
              kind: "numeric",
              id: "quant-counting-1-3",
              prompt: "What is 5 factorial, written 5!?",
              answer: 120,
              explanation:
                "5! = 5 x 4 x 3 x 2 x 1 = 120, the number of ways to line up five distinct things.",
            },
            {
              kind: "numeric",
              id: "quant-counting-1-4",
              prompt: "How many four-digit PINs are there if each digit can be 0 to 9?",
              answer: 10000,
              explanation:
                "Each of the four positions has 10 options and the choices are independent: 10 x 10 x 10 x 10 = 10^4 = 10,000.",
            },
            {
              kind: "choice",
              id: "quant-counting-1-5",
              prompt:
                "Eight runners finish a race. In how many ways can gold, silver and bronze be awarded?",
              options: ["336", "56", "24", "512"],
              answer: 0,
              explanation:
                "8 choices for gold, then 7 for silver, then 6 for bronze: 8 x 7 x 6 = 336. 56 is 8 choose 3, which ignores which medal each gets; 512 is 8^3, which lets one runner win twice.",
            },
            {
              kind: "truefalse",
              id: "quant-counting-1-6",
              prompt:
                "Six people can be seated around a round table in 6! = 720 distinct ways, counting only relative positions.",
              answer: false,
              explanation:
                "Rotating everyone one seat gives the same arrangement, so fix one person and arrange the other five: 5! = 120. The 720 count treats each arrangement as 6 different ones.",
            },
            {
              kind: "numeric",
              id: "quant-counting-1-7",
              prompt: "Mental arithmetic: 48 x 25.",
              answer: 1200,
              explanation:
                "Multiplying by 25 is multiplying by 100 and dividing by 4: 4,800 / 4 = 1,200.",
            },
            {
              kind: "match",
              id: "quant-counting-1-8",
              prompt: "Match each count to its value.",
              pairs: [
                ["Ways to arrange 4 books on a shelf", "24"],
                ["Ordered outcomes of three coin flips", "8"],
                ["Seatings of 4 people round a table", "6"],
                ["Three-digit codes from digits 1 to 5", "125"],
              ],
              explanation: "4! = 24; 2 x 2 x 2 = 8; (4 - 1)! = 6; 5 x 5 x 5 = 125.",
            },
            {
              kind: "numeric",
              id: "quant-counting-1-9",
              prompt:
                "A licence plate is two letters (26 options each) followed by three digits, repeats allowed. How many plates are possible?",
              answer: 676000,
              explanation:
                "26 x 26 = 676 letter pairs, 10 x 10 x 10 = 1,000 digit triples, and the choices multiply: 676 x 1,000 = 676,000.",
            },
            {
              kind: "numeric",
              id: "quant-counting-1-10",
              prompt:
                "Six people sit in a row. In how many orderings do two particular people sit next to each other?",
              answer: 240,
              explanation:
                "Glue the pair into one block: 5 things to arrange, 5! = 120, and the pair can sit in 2 orders inside the block: 120 x 2 = 240. As a fraction of 6! = 720 that is 1/3, which is the general 2/n with n = 6.",
            },
          ],
        },
        {
          id: "quant-counting-2",
          title: "Combinations and repeated letters",
          teach:
            "When order does not matter, divide the ordered count by the k! orderings of the chosen set: C(n, k) = n! / (k! (n - k)!), read 'n choose k'. C(10, 3) = 10 x 9 x 8 / 6 = 120, C(6, 3) = 20, C(100, 2) = 4,950, and a five-card poker hand from 52 cards is C(52, 5) = 2,598,960. Symmetry: C(n, k) = C(n, n - k), since choosing who is in is the same as choosing who is out. Pascal's rule: C(n, k) = C(n - 1, k - 1) + C(n - 1, k). Handshakes: n people all shaking hands once make C(n, 2) = n (n - 1) / 2 handshakes, 45 for 10 people. Arrangements of a word with repeated letters divide out each repeat: MISSISSIPPI has 11! / (4! 4! 2!) = 34,650 arrangements.",
          keyPoints: [
            "C(n, k) = n! / (k! (n - k)!) counts unordered selections.",
            "C(n, k) = C(n, n - k); handshakes among n people: n (n - 1) / 2.",
            "Repeated letters: divide n! by the factorial of each repeat count.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "quant-counting-2-1",
              prompt:
                "The number of ways to pick k items from n when order does not matter is C(n, k), read 'n ___ k'.",
              options: ["choose", "permute", "times", "over"],
              answer: 0,
              explanation:
                "C(n, k) is 'n choose k'. Permutations are the ordered count, and are larger by a factor of k!.",
            },
            {
              kind: "numeric",
              id: "quant-counting-2-2",
              prompt: "How many ways can 3 people be chosen from 6?",
              answer: 20,
              explanation: "C(6, 3) = 6 x 5 x 4 / (3 x 2 x 1) = 120 / 6 = 20.",
            },
            {
              kind: "numeric",
              id: "quant-counting-2-3",
              prompt: "C(10, 3) = ?",
              answer: 120,
              explanation:
                "10 x 9 x 8 = 720 ordered triples, divided by the 3! = 6 orderings of each triple: 120.",
            },
            {
              kind: "choice",
              id: "quant-counting-2-4",
              prompt:
                "Ten people each shake hands exactly once with everyone else. How many handshakes?",
              options: ["45", "90", "100", "50"],
              answer: 0,
              explanation:
                "A handshake is an unordered pair: C(10, 2) = 10 x 9 / 2 = 45. 90 counts each handshake from both sides (n (n - 1)); 100 is n^2, which includes shaking your own hand.",
            },
            {
              kind: "truefalse",
              id: "quant-counting-2-5",
              prompt: "C(20, 3) is equal to C(20, 17).",
              answer: true,
              explanation:
                "Choosing 3 to include is the same as choosing 17 to exclude: C(n, k) = C(n, n - k). Both equal 1,140.",
            },
            {
              kind: "numeric",
              id: "quant-counting-2-6",
              prompt: "Mental arithmetic: 35 squared.",
              answer: 1225,
              explanation:
                "A number ending in 5: multiply the tens digit by one more than itself and append 25. 3 x 4 = 12, so 35^2 = 1,225.",
            },
            {
              kind: "numeric",
              id: "quant-counting-2-7",
              prompt: "How many distinct arrangements are there of the letters of BANANA?",
              answer: 60,
              explanation:
                "Six letters with A repeated 3 times and N twice: 6! / (3! 2!) = 720 / 12 = 60. Without dividing out the repeats you would count 720.",
            },
            {
              kind: "classify",
              id: "quant-counting-2-8",
              prompt: "Does the order of selection matter in each count?",
              buckets: ["Order matters", "Order does not matter"],
              items: [
                { text: "A 3-person committee from 9", bucket: 1 },
                { text: "First and second prize among 9", bucket: 0 },
                { text: "5 lottery numbers from 49", bucket: 1 },
                { text: "Ranking your top 3 films", bucket: 0 },
                { text: "2 toppings for a pizza", bucket: 1 },
              ],
              explanation:
                "Committees, lottery tickets and toppings are sets (combinations). Prizes and rankings assign distinct positions, so they are ordered (permutations).",
            },
            {
              kind: "numeric",
              id: "quant-counting-2-9",
              prompt: "Using Pascal's rule or directly: C(7, 3) = ?",
              answer: 35,
              explanation:
                "Directly: 7 x 6 x 5 / 6 = 35. By Pascal: C(6, 2) + C(6, 3) = 15 + 20 = 35.",
            },
            {
              kind: "numeric",
              id: "quant-counting-2-10",
              prompt:
                "A desk of 2 analysts and 3 traders is picked from 4 analysts and 6 traders. How many different desks are possible?",
              answer: 120,
              explanation:
                "Choose the analysts and the traders separately, then multiply: C(4, 2) x C(6, 3) = 6 x 20 = 120.",
            },
          ],
        },
        {
          id: "quant-counting-3",
          title: "Stars and bars, overlaps and pigeonholes",
          teach:
            "Three more tools. Stars and bars: n identical balls go into k boxes in C(n + k - 1, k - 1) ways, so 10 balls into 3 boxes gives C(12, 2) = 66; if no box may be empty it is C(n - 1, k - 1) = C(9, 2) = 36. Identical is the key word: 3^10 counts distinguishable balls. Inclusion-exclusion fixes double counting: |A or B| = |A| + |B| - |A and B|; with three sets add the singles, subtract the pairs, add back the triple. Pigeonhole: n + 1 objects in n boxes force a box with two, so 13 people always include two who share a birth month. Lattice paths from (0, 0) to (m, n) by unit steps right and up number C(m + n, m), and the Catalan numbers 1, 1, 2, 5, 14, 42 count the paths that never go above the diagonal, and the ways to balance n pairs of brackets.",
          keyPoints: [
            "n identical balls in k boxes: C(n + k - 1, k - 1); none empty: C(n - 1, k - 1).",
            "Two sets: add both, subtract the overlap. Three: singles minus pairs plus the triple.",
            "Catalan numbers 1, 1, 2, 5, 14, 42 count balanced brackets and paths under the diagonal.",
          ],
          exercises: [
            {
              kind: "truefalse",
              id: "quant-counting-3-1",
              prompt: "Among any 13 people, at least two share a birth month.",
              answer: true,
              explanation:
                "13 people into 12 months: by the pigeonhole principle some month holds at least two. With 12 people it could fail.",
            },
            {
              kind: "numeric",
              id: "quant-counting-3-2",
              prompt:
                "In how many ways can 10 identical sweets be shared among 3 children, if a child may get none?",
              answer: 66,
              explanation: "Stars and bars: C(10 + 3 - 1, 3 - 1) = C(12, 2) = 12 x 11 / 2 = 66.",
            },
            {
              kind: "choice",
              id: "quant-counting-3-3",
              prompt: "Why is 3^10 the wrong count for 10 identical balls placed into 3 boxes?",
              options: [
                "It treats the balls as distinguishable",
                "It forbids empty boxes",
                "It counts each arrangement three times",
                "It only allows one ball per box",
              ],
              answer: 0,
              explanation:
                "3^10 gives each of 10 labelled balls its own choice of box. With identical balls only the counts per box matter, which is the stars-and-bars number 66.",
            },
            {
              kind: "numeric",
              id: "quant-counting-3-4",
              prompt: "How many integers from 1 to 100 are divisible by 2 or by 5?",
              answer: 60,
              explanation:
                "50 are divisible by 2, 20 by 5, and 10 by both (multiples of 10) were counted twice: 50 + 20 - 10 = 60.",
            },
            {
              kind: "fill",
              id: "quant-counting-3-5",
              prompt:
                "Lattice paths from (0, 0) to (n, n) that never go above the diagonal are counted by the ___ numbers.",
              options: ["Catalan", "Fibonacci", "triangular", "Bernoulli"],
              answer: 0,
              explanation:
                "Catalan numbers C(2n, n) / (n + 1): 1, 1, 2, 5, 14, 42. The same numbers count balanced bracket strings and the ballot orderings.",
            },
            {
              kind: "match",
              id: "quant-counting-3-6",
              prompt: "Match each bracket question to its count.",
              pairs: [
                ["Balanced strings of 2 bracket pairs", "2"],
                ["Balanced strings of 3 bracket pairs", "5"],
                ["Balanced strings of 4 bracket pairs", "14"],
                ["Balanced strings of 5 bracket pairs", "42"],
              ],
              explanation:
                "Catalan numbers for n = 2, 3, 4, 5. Check n = 3: ((())), (()()), (())(), ()(()), ()()().",
            },
            {
              kind: "numeric",
              id: "quant-counting-3-7",
              prompt: "Mental arithmetic: 23 x 17.",
              answer: 391,
              explanation:
                "Both are 3 away from 20, so use the difference of squares: 20^2 - 3^2 = 400 - 9 = 391.",
            },
            {
              kind: "numeric",
              id: "quant-counting-3-8",
              prompt:
                "How many lattice paths run from (0, 0) to (3, 3) using unit steps right or up?",
              answer: 20,
              explanation:
                "Every path is 6 steps of which 3 are 'right': C(6, 3) = 20. Only 5 of them (the Catalan count) stay on or below the diagonal.",
            },
            {
              kind: "numeric",
              id: "quant-counting-3-9",
              prompt: "10 identical balls into 3 boxes with no box left empty. How many ways?",
              answer: 36,
              explanation:
                "Give each box one ball first, then distribute the remaining 7 freely: C(7 + 2, 2) = C(9, 2) = 36.",
            },
            {
              kind: "numeric",
              id: "quant-counting-3-10",
              prompt: "How many integers from 1 to 100 are divisible by 2, 3 or 5?",
              answer: 74,
              explanation:
                "Singles 50 + 33 + 20 = 103; pairs (by 6, 10, 15) 16 + 10 + 6 = 32; triple (by 30) 3. Total 103 - 32 + 3 = 74.",
            },
          ],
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
          teach:
            "With equally likely outcomes, probability is counting: P(event) = favourable outcomes / total outcomes. Two fair dice give 36 ordered outcomes; six of them sum to 7, so P(sum = 7) = 6/36 = 1/6, the most likely sum, while a 2 or a 12 each need one outcome, 1/36. 'At least one' questions go through the complement: P(at least one) = 1 - P(none). P(at least one 6 in two rolls) = 1 - (5/6)^2 = 11/36, not 2/6: adding the two probabilities double counts the double six. De Mere's bet, at least one 6 in four rolls, wins with probability 1 - (5/6)^4 = 0.518, so it is favourable. Probabilities over the whole sample space add to 1, and no probability is above 1 or below 0.",
          keyPoints: [
            "Equally likely outcomes: count favourable over total.",
            "At least one = 1 minus none. Never add probabilities of events that can overlap.",
            "Two dice: 7 is the most likely sum (6/36); 2 and 12 are 1/36 each.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "quant-probability-1-1",
              prompt: "P(at least one success) = 1 - P(___).",
              options: ["no successes", "every success", "exactly one success", "two successes"],
              answer: 0,
              explanation:
                "'At least one' and 'none' are complements, so their probabilities add to 1. That is why P(none) is the thing to compute.",
            },
            {
              kind: "numeric",
              id: "quant-probability-1-2",
              prompt: "Two fair dice are rolled. P(sum = 7), as a number out of 36.",
              answer: 6,
              explanation:
                "The pairs (1,6), (2,5), (3,4), (4,3), (5,2), (6,1) sum to 7: 6 of the 36 ordered outcomes, so 6/36 = 1/6.",
            },
            {
              kind: "numeric",
              id: "quant-probability-1-3",
              prompt: "Two fair dice. P(sum is 10 or more), as a number out of 36.",
              answer: 6,
              explanation:
                "Sum 10 has 3 outcomes, 11 has 2, 12 has 1: 3 + 2 + 1 = 6, so 6/36 = 1/6.",
            },
            {
              kind: "choice",
              id: "quant-probability-1-4",
              prompt: "A fair die is rolled twice. What is P(at least one 6)?",
              options: ["11/36", "2/6", "1/36", "1/6"],
              answer: 0,
              explanation:
                "P(no 6 in two rolls) = (5/6)^2 = 25/36, so P(at least one) = 11/36. Adding 1/6 + 1/6 = 2/6 = 12/36 counts the double six twice.",
            },
            {
              kind: "truefalse",
              id: "quant-probability-1-5",
              prompt: "Rolling two fair dice, a sum of 12 is exactly as likely as a sum of 2.",
              answer: true,
              explanation:
                "Each needs a single outcome, (6,6) or (1,1): 1/36 each. The distribution of the sum is symmetric about 7.",
            },
            {
              kind: "numeric",
              id: "quant-probability-1-6",
              prompt: "Three fair coins are flipped. P(at least one head), as a number out of 8.",
              answer: 7,
              explanation:
                "Only TTT has no head, 1 of the 8 outcomes, so P(at least one head) = 1 - 1/8 = 7/8.",
            },
            {
              kind: "order",
              id: "quant-probability-1-7",
              prompt: "Put the steps in order to find P(at least one 6 in four rolls).",
              steps: [
                "Name the complement: no 6 on any of the four rolls",
                "P(no 6 on one roll) = 5/6",
                "Independent rolls multiply: (5/6)^4 = 0.482",
                "Subtract from 1: P(at least one 6) = 0.518",
              ],
              explanation:
                "Complement, per-roll probability, multiply across independent rolls, subtract from 1. The answer is just over a half, so the bet is favourable.",
            },
            {
              kind: "numeric",
              id: "quant-probability-1-8",
              prompt: "Mental arithmetic: 1/6 as a decimal, to three decimal places.",
              answer: 0.167,
              tolerance: 0.001,
              explanation:
                "1/6 = 0.1666..., which rounds to 0.167. Worth memorising with 1/7 = 0.142857 and 1/8 = 0.125.",
            },
            {
              kind: "choice",
              id: "quant-probability-1-9",
              prompt:
                "De Mere's first bet: at least one 6 in four rolls of a die. Its probability and verdict?",
              options: [
                "0.518, favourable",
                "0.667, favourable",
                "0.482, unfavourable",
                "0.500, fair",
              ],
              answer: 0,
              explanation:
                "1 - (5/6)^4 = 1 - 625/1296 = 0.518. The 0.667 comes from adding 1/6 four times, which overcounts rolls with more than one 6; 0.482 is the probability of no 6.",
            },
            {
              kind: "numeric",
              id: "quant-probability-1-10",
              prompt:
                "A fair die is rolled three times. P(at least one 6), to three decimal places.",
              answer: 0.421,
              tolerance: 0.002,
              explanation:
                "P(no 6 in three rolls) = (5/6)^3 = 125/216 = 0.579, so P(at least one) = 91/216 = 0.421.",
            },
          ],
        },
        {
          id: "quant-probability-2",
          title: "Conditional probability and independence",
          teach:
            "Conditioning shrinks the sample space. P(A | B) = P(A and B) / P(B): keep only the outcomes where B happened and ask what fraction of those are A. Given that at least one die shows a 6, 11 outcomes remain, and two of them, (6,1) and (1,6), sum to 7, so the answer is 2/11. Given that the first die is a 6, six outcomes remain and one sums to 7: 1/6. The wording changes the answer. Independent events satisfy P(A and B) = P(A) P(B), equivalently P(A | B) = P(A): knowing B tells you nothing. Mutually exclusive is the opposite: if A rules out B, knowing A moves P(B) to zero, so exclusive events with positive probability are never independent. Multiply probabilities only for independent events; otherwise chain the conditionals: P(two aces in two cards) = 4/52 x 3/51 = 1/221.",
          keyPoints: [
            "P(A | B) = P(A and B) / P(B): restrict to B, then count.",
            "Independent: P(A and B) = P(A) P(B). Mutually exclusive events are never independent.",
            "Without replacement, chain the conditional probabilities.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "quant-probability-2-1",
              prompt: "P(A | B) = P(A and B) / ___.",
              options: ["P(B)", "P(A)", "P(A or B)", "1 - P(B)"],
              answer: 0,
              explanation:
                "Conditioning on B rescales by P(B) so that the probabilities within B add to 1.",
            },
            {
              kind: "truefalse",
              id: "quant-probability-2-2",
              prompt:
                "Two events that cannot both happen, each with positive probability, are independent.",
              answer: false,
              explanation:
                "If A happens, B is impossible, so P(B | A) = 0 is not P(B). Mutually exclusive is the strongest form of dependence, not independence.",
            },
            {
              kind: "numeric",
              id: "quant-probability-2-3",
              prompt:
                "Two dice. Given that at least one shows a 6, P(sum = 7), as a number out of 11.",
              answer: 2,
              explanation:
                "11 outcomes contain a 6 (six with the first die 6, five more with the second). Of those, (6,1) and (1,6) sum to 7: 2/11.",
            },
            {
              kind: "numeric",
              id: "quant-probability-2-4",
              prompt:
                "Two dice. Given that the first die shows a 6, P(sum = 7), as a number out of 6.",
              answer: 1,
              explanation:
                "Only the second die is free: six outcomes, and only (6,1) sums to 7. 1/6, not 2/11: the condition is different.",
            },
            {
              kind: "choice",
              id: "quant-probability-2-5",
              prompt:
                "Two cards are drawn without replacement from a 52-card deck. P(both are aces)?",
              options: ["1/221", "1/169", "1/13", "2/52"],
              answer: 0,
              explanation:
                "4/52 for the first ace, then 3/51 for the second: 12/2652 = 1/221. 1/169 = (1/13)^2 assumes replacement.",
            },
            {
              kind: "classify",
              id: "quant-probability-2-6",
              prompt: "Independent or not?",
              buckets: ["Independent", "Not independent"],
              items: [
                { text: "Two rolls of a fair die", bucket: 0 },
                { text: "Two cards drawn without replacement", bucket: 1 },
                { text: "Two flips of a fair coin", bucket: 0 },
                { text: "The first die and the sum of two dice", bucket: 1 },
                { text: "A die showing 6 and the same die showing 1", bucket: 1 },
              ],
              explanation:
                "Separate rolls and flips share nothing. Drawing without replacement changes the deck; the sum contains the first die; and a 6 and a 1 on one roll are mutually exclusive, so dependent.",
            },
            {
              kind: "numeric",
              id: "quant-probability-2-7",
              prompt:
                "A card is drawn and set aside unseen, then a second card is drawn. P(the second card is an ace), as a number out of 13.",
              answer: 1,
              explanation:
                "By symmetry the second card is a uniformly random card: 4/52 = 1/13. The trap is 3/51, which assumes the first card was an ace.",
            },
            {
              kind: "numeric",
              id: "quant-probability-2-8",
              prompt: "Mental arithmetic: 8 / 0.4.",
              answer: 20,
              explanation:
                "Move the decimal point in both numbers: 80 / 4 = 20. Dividing by a number below 1 makes the result bigger, not smaller.",
            },
            {
              kind: "truefalse",
              id: "quant-probability-2-9",
              prompt:
                "If P(A) = 0.5, P(B) = 0.4 and P(A and B) = 0.2, then A and B are independent.",
              answer: true,
              explanation:
                "P(A) P(B) = 0.5 x 0.4 = 0.2 = P(A and B), which is the definition of independence.",
            },
            {
              kind: "numeric",
              id: "quant-probability-2-10",
              prompt:
                "Two cards drawn without replacement. P(both are the same suit), as a number out of 51.",
              answer: 12,
              explanation:
                "Whatever the first card is, 12 of the remaining 51 cards share its suit: 12/51.",
            },
          ],
        },
        {
          id: "quant-probability-3",
          title: "Total probability and Bayes",
          teach:
            "When an event can happen by several routes, add the routes weighted by their probabilities: P(B) = P(B | A) P(A) + P(B | not A) P(not A), the law of total probability. Bayes then flips the conditioning: P(A | B) = P(B | A) P(A) / P(B). The trap is swapping the two: a test positive in 99% of the sick (P(+ | D)) does not make a positive person 99% likely to be sick (P(D | +)). Natural frequencies keep it safe. Prevalence 1%, sensitivity 99%, false positive rate 5%, 10,000 people: 100 are sick and 99 test positive; 9,900 are well and 495 test positive; so a positive is sick with probability 99/594 = 1/6, about 17%. The base rate dominates when the disease is rare. Cut the false positive rate to 1% and the answer becomes 99/198 = 1/2.",
          keyPoints: [
            "Total probability: add each route, weighted by how likely the route is.",
            "Bayes: P(A | B) = P(B | A) P(A) / P(B). Never swap P(A | B) and P(B | A).",
            "Work in counts out of 10,000: sick positives over all positives.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "quant-probability-3-1",
              prompt: "P(A | B) = P(B | A) P(A) / P(B) is ___ theorem.",
              options: ["Bayes'", "Pascal's", "Jensen's", "Wald's"],
              answer: 0,
              explanation:
                "Bayes' theorem turns P(B | A) into P(A | B) using the prior P(A) and the total probability P(B).",
            },
            {
              kind: "truefalse",
              id: "quant-probability-3-2",
              prompt:
                "A test that detects 99% of people with a disease means that someone who tests positive has a 99% chance of having it.",
              answer: false,
              explanation:
                "99% is P(positive | disease). P(disease | positive) depends on the base rate and the false positives; with a rare disease it can be far lower (1/6 in the lesson example).",
            },
            {
              kind: "numeric",
              id: "quant-probability-3-3",
              prompt:
                "Prevalence 1%, sensitivity 99%, false positive rate 5%, 10,000 people tested. How many healthy people test positive?",
              answer: 495,
              explanation:
                "9,900 people are healthy and 5% of them test positive: 0.05 x 9,900 = 495. Only 99 of the 100 sick do.",
            },
            {
              kind: "numeric",
              id: "quant-probability-3-4",
              prompt:
                "Same test (prevalence 1%, sensitivity 99%, false positive rate 5%). P(disease | positive), to two decimal places.",
              answer: 0.17,
              tolerance: 0.01,
              explanation:
                "Sick positives 99, healthy positives 495: 99 / (99 + 495) = 99/594 = 1/6 = 0.167.",
            },
            {
              kind: "choice",
              id: "quant-probability-3-5",
              prompt:
                "Same disease (prevalence 1%, sensitivity 99%) but the false positive rate is cut to 1%. P(disease | positive)?",
              options: ["50%", "99%", "17%", "1%"],
              answer: 0,
              explanation:
                "Per 10,000: 99 sick positives and 0.01 x 9,900 = 99 healthy positives, so 99/198 = 1/2. Cutting the false positive rate from 5% to 1% triples the answer.",
            },
            {
              kind: "order",
              id: "quant-probability-3-6",
              prompt: "Order the steps of a natural-frequency Bayes calculation.",
              steps: [
                "Start with a round population, say 10,000",
                "Split it into sick and well using the prevalence",
                "Apply the test rates to each group to count positives",
                "Divide sick positives by all positives",
              ],
              explanation:
                "Counts avoid the fallacy: the final fraction is sick positives over every positive, which is P(disease | positive).",
            },
            {
              kind: "numeric",
              id: "quant-probability-3-7",
              prompt:
                "Machine A makes 60% of parts with 2% defective; machine B makes 40% with 5% defective. P(a random part is defective), in %.",
              answer: 3.2,
              tolerance: 0.05,
              unit: "%",
              explanation: "Total probability: 0.6 x 2% + 0.4 x 5% = 1.2% + 2.0% = 3.2%.",
            },
            {
              kind: "numeric",
              id: "quant-probability-3-8",
              prompt:
                "Same factory. A part is found defective. P(it came from machine B), to two decimal places.",
              answer: 0.63,
              tolerance: 0.01,
              explanation:
                "Bayes: the B route contributes 2.0% of the 3.2% total, so 2.0 / 3.2 = 0.625. B makes fewer parts but more of the defects.",
            },
            {
              kind: "numeric",
              id: "quant-probability-3-9",
              prompt: "Mental arithmetic: 16% of 25.",
              answer: 4,
              explanation: "a% of b equals b% of a, so 16% of 25 = 25% of 16 = 4.",
            },
            {
              kind: "choice",
              id: "quant-probability-3-10",
              prompt:
                "A bag holds a fair coin and a double-headed coin. You pick one at random, flip it, and see heads. P(you hold the double-headed coin)?",
              options: ["2/3", "1/2", "3/4", "1/3"],
              answer: 0,
              explanation:
                "P(heads) = 1/2 x 1 + 1/2 x 1/2 = 3/4. The double-headed route gives 1/2 of that: (1/2) / (3/4) = 2/3. The 1/2 answer ignores that heads is twice as likely from the rigged coin.",
            },
          ],
        },
        {
          id: "quant-probability-4",
          title: "How was the information obtained?",
          teach:
            "The same fact carries different information depending on how you learned it, so interviewers state the procedure; ask for it when they do not. Two children: four equally likely orders BB, BG, GB, GG. A family drawn from those with at least one boy excludes only GG, so P(both boys) = 1/3. 'The older is a boy' leaves BB and BG: 1/2. A random child who turns out to be a boy: 1/2 again, since a BB family shows a boy twice as often. Monty Hall: you pick one of three doors; the host, who knows where the car is, always opens a goat door among the other two. Your door stays at 1/3, so switching wins 2/3. A random host who happened to show a goat leaves 1/2. Bertrand's box (GG, SS, GS): a gold coin drawn from a random box has a gold partner with probability 2/3, because GG yields gold twice as often as GS.",
          keyPoints: [
            "Ask how the information was obtained before you count.",
            "At least one boy (as a filter): 1/3. Older is a boy, or a random child is a boy: 1/2.",
            "Monty Hall with a knowing host: switch wins 2/3. Random host who got lucky: 1/2.",
          ],
          exercises: [
            {
              kind: "truefalse",
              id: "quant-probability-4-1",
              prompt:
                "A family is drawn at random from all two-child families that have at least one boy. P(both are boys) = 1/3.",
              answer: true,
              explanation:
                "The filter removes only GG, leaving BB, BG and GB equally likely, and one of the three is BB.",
            },
            {
              kind: "choice",
              id: "quant-probability-4-2",
              prompt:
                "Three doors, one car. You pick one; the host, who knows where the car is, always opens a goat door among the other two. P(switching wins)?",
              options: ["2/3", "1/2", "1/3", "It depends on which door the host opened"],
              answer: 0,
              explanation:
                "Your first pick is right 1/3 of the time and the host's action cannot change that; the other 2/3 of the time the car is behind the one door he left closed.",
            },
            {
              kind: "truefalse",
              id: "quant-probability-4-3",
              prompt:
                "With the standard knowing host, Monty's action gives you no information, so the two closed doors are equally likely to hide the car.",
              answer: false,
              explanation:
                "The host's choice is constrained: he must avoid the car. That funnels the 2/3 probability from the two doors you did not pick onto the one he leaves shut.",
            },
            {
              kind: "numeric",
              id: "quant-probability-4-4",
              prompt:
                "100 doors, one car. You pick one; the host, who knows, opens 98 goat doors. P(switching wins), to two decimal places.",
              answer: 0.99,
              tolerance: 0.01,
              explanation:
                "Your door is right with probability 1/100; the remaining 99/100 sits entirely on the one door the host left closed.",
            },
            {
              kind: "choice",
              id: "quant-probability-4-5",
              prompt:
                "Monty Fall: the host opens one of the other two doors at random and it happens to show a goat. P(switching wins)?",
              options: ["1/2", "2/3", "1/3", "1"],
              answer: 0,
              explanation:
                "A random host could have revealed the car; that he did not is evidence that cuts the 'car elsewhere' cases symmetrically. The two closed doors are now equally likely.",
            },
            {
              kind: "match",
              id: "quant-probability-4-6",
              prompt: "Match each two-child setup to P(both boys).",
              pairs: [
                ["Family drawn from those with at least one boy", "1/3"],
                ["Told the older child is a boy", "1/2"],
                ["No information about the children", "1/4"],
              ],
              explanation:
                "Filter on at least one boy: 3 cases, 1 wins. Older is a boy: 2 cases, 1 wins. Nothing known: 4 cases, 1 wins.",
            },
            {
              kind: "numeric",
              id: "quant-probability-4-7",
              prompt:
                "Bertrand's box: boxes GG, SS and GS. You pick a box at random, draw one of its coins at random, and it is gold. P(the other coin is gold), to two decimal places.",
              answer: 0.67,
              tolerance: 0.01,
              explanation:
                "P(gold) = 1/3 x 1 + 1/3 x 1/2 = 1/2; the GG box supplies 1/3 of it: (1/3) / (1/2) = 2/3.",
            },
            {
              kind: "numeric",
              id: "quant-probability-4-8",
              prompt: "Mental arithmetic: 7/9 x 3/14, to three decimal places.",
              answer: 0.167,
              tolerance: 0.001,
              explanation:
                "Cancel before multiplying: 7 with 14 gives 1/2, 3 with 9 gives 1/3, so 1/6 = 0.167.",
            },
            {
              kind: "choice",
              id: "quant-probability-4-9",
              prompt:
                "A different host only offers you a switch when your first pick is the car. He offers. Should you switch?",
              options: [
                "Never: switching always loses",
                "Always: switching wins 2/3",
                "It is a coin flip either way",
                "Switch only if he opened a goat door",
              ],
              answer: 0,
              explanation:
                "The offer itself is the information: it only happens when you already hold the car. The host's rule, not the doors, sets the answer.",
            },
            {
              kind: "numeric",
              id: "quant-probability-4-10",
              prompt:
                "Each child is one of 14 equally likely (sex, weekday) types. Among families with at least one Tuesday-born boy (selected on that fact), P(both boys), as a number out of 27.",
              answer: 13,
              explanation:
                "14 x 14 = 196 ordered pairs; 13 x 13 = 169 have no Tuesday boy, leaving 27. Boy-boy pairs: 7 x 7 = 49, of which 6 x 6 = 36 have no Tuesday boy, leaving 13. So 13/27.",
            },
          ],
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
          teach:
            "A random variable X is a number that depends on the outcome. Its expected value E[X] = sum of x times P(X = x) is a probability-weighted average. A fair die has E[X] = (1 + 2 + 3 + 4 + 5 + 6) / 6 = 21/6 = 3.5, which no roll ever shows: an expected value need not be a possible outcome. The fair value of a game that pays the roll in pounds is 3.50, the price at which neither side gains on average. Pay the sum of two dice: 7. A game paying 10 on a 6 and nothing otherwise is worth 10/6 = 1.67. When an interviewer asks what you would pay, compute the expectation first, then say whether you would pay less for the risk. Decimals to have ready: 1/6 = 0.1667, 1/7 = 0.142857, 1/8 = 0.125.",
          keyPoints: [
            "E[X] = sum of value times probability.",
            "A fair die is worth 3.5; the sum of two dice 7; three dice 10.5.",
            "Fair value is the price at which the expected profit is zero.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "quant-expectation-1-1",
              prompt: "E[X] is the sum over every value x of x times ___.",
              options: ["P(X = x)", "x", "Var(X)", "1/n"],
              answer: 0,
              explanation:
                "Each value is weighted by its probability. Dividing by n is only right when every value is equally likely.",
            },
            {
              kind: "numeric",
              id: "quant-expectation-1-2",
              prompt: "Expected value of one roll of a fair die.",
              answer: 3.5,
              explanation: "(1 + 2 + 3 + 4 + 5 + 6) / 6 = 21/6 = 3.5.",
            },
            {
              kind: "truefalse",
              id: "quant-expectation-1-3",
              prompt: "The expected value of a random variable must be one of its possible values.",
              answer: false,
              explanation:
                "A die's expectation is 3.5 and a die never shows 3.5. The expectation is a weighted average, not a typical outcome.",
            },
            {
              kind: "numeric",
              id: "quant-expectation-1-4",
              prompt:
                "A game pays 10 if a fair die shows a 6 and nothing otherwise. Fair value, to two decimal places.",
              answer: 1.67,
              tolerance: 0.01,
              explanation: "10 x 1/6 + 0 x 5/6 = 10/6 = 1.667.",
            },
            {
              kind: "numeric",
              id: "quant-expectation-1-5",
              prompt: "A game pays the sum of two fair dice in pounds. Fair value in pounds.",
              answer: 7,
              explanation: "Each die is worth 3.5 and expectations add: 3.5 + 3.5 = 7.",
            },
            {
              kind: "choice",
              id: "quant-expectation-1-6",
              prompt: "A fair coin pays +100 on heads and -50 on tails. Expected value?",
              options: ["+25", "+50", "0", "+75"],
              answer: 0,
              explanation:
                "0.5 x 100 + 0.5 x (-50) = 50 - 25 = +25. Worth playing once; whether to play big depends on the loss you can bear.",
            },
            {
              kind: "numeric",
              id: "quant-expectation-1-7",
              prompt:
                "A bet pays 5 with probability 0.3, pays 1 with probability 0.5, and otherwise loses 10. Expected value, to two decimal places.",
              answer: 0,
              tolerance: 0.01,
              explanation:
                "0.3 x 5 + 0.5 x 1 + 0.2 x (-10) = 1.5 + 0.5 - 2 = 0. A fair bet, with a nasty tail.",
            },
            {
              kind: "match",
              id: "quant-expectation-1-8",
              prompt: "Match each game to its fair value.",
              pairs: [
                ["Pays the roll of one die", "3.5"],
                ["Pays the sum of two dice", "7"],
                ["Pays 1 if a fair coin shows heads", "0.5"],
                ["Pays the sum of three dice", "10.5"],
              ],
              explanation: "3.5 per die, added up; the coin pays 1 half the time.",
            },
            {
              kind: "numeric",
              id: "quant-expectation-1-9",
              prompt: "Mental arithmetic: 2/7 as a decimal, to three decimal places.",
              answer: 0.286,
              tolerance: 0.001,
              explanation:
                "1/7 = 0.142857 repeating, so 2/7 = 0.285714, which rounds to 0.286. The sevenths cycle the same six digits.",
            },
            {
              kind: "numeric",
              id: "quant-expectation-1-10",
              prompt:
                "A game pays the roll of a die in pounds, except that a roll of 1 pays nothing. Fair value, to two decimal places.",
              answer: 3.33,
              tolerance: 0.01,
              explanation:
                "(0 + 2 + 3 + 4 + 5 + 6) / 6 = 20/6 = 3.33. Removing the 1 takes 1/6 off the 3.5.",
            },
          ],
        },
        {
          id: "quant-expectation-2",
          title: "Linearity and indicators",
          teach:
            "E[X + Y] = E[X] + E[Y] always, whether or not X and Y are independent. That turns hard counting questions into easy ones: write the count as a sum of indicator variables, each 1 if its event happens and 0 otherwise, and E[indicator] = P(event). Expected 6s in 10 rolls: 10 x 1/6 = 5/3. Expected adjacent HH pairs in 10 flips: 9 pairs, each HH with probability 1/4, so 9/4 = 2.25, even though the pairs overlap. Expected fixed points of a random shuffle of n cards: n x 1/n = 1 for every n. Expected distinct faces in n rolls: each face appears with probability 1 - (5/6)^n, so 6 (1 - (5/6)^n), about 3.99 for n = 6. Products are different: E[XY] = E[X] E[Y] only when X and Y are independent, so the product of two dice is worth 3.5 x 3.5 = 12.25.",
          keyPoints: [
            "Expectations add with no independence needed.",
            "Expected count = sum of the probabilities of each event (indicators).",
            "E[XY] = E[X] E[Y] needs independence.",
          ],
          exercises: [
            {
              kind: "truefalse",
              id: "quant-expectation-2-1",
              prompt: "E[X + Y] = E[X] + E[Y] holds only when X and Y are independent.",
              answer: false,
              explanation:
                "Linearity of expectation never needs independence. That is what makes indicator arguments work even when the events overlap.",
            },
            {
              kind: "fill",
              id: "quant-expectation-2-2",
              prompt:
                "A variable that equals 1 if an event happens and 0 otherwise is an ___ variable, and its expectation is the event's probability.",
              options: ["indicator", "binomial", "uniform", "continuous"],
              answer: 0,
              explanation:
                "E[indicator] = 1 x P(event) + 0 x P(not) = P(event). Adding indicators gives an expected count.",
            },
            {
              kind: "numeric",
              id: "quant-expectation-2-3",
              prompt: "Expected number of 6s in 10 rolls of a fair die, to two decimal places.",
              answer: 1.67,
              tolerance: 0.01,
              explanation:
                "Ten indicators, each with mean 1/6: 10/6 = 1.667. No binomial formula needed.",
            },
            {
              kind: "numeric",
              id: "quant-expectation-2-4",
              prompt:
                "A fair coin is flipped 10 times. Expected number of adjacent HH pairs (positions 1-2, 2-3, ..., 9-10).",
              answer: 2.25,
              explanation:
                "9 adjacent pairs, each HH with probability 1/4: 9/4 = 2.25. The pairs overlap, and linearity does not care.",
            },
            {
              kind: "choice",
              id: "quant-expectation-2-5",
              prompt:
                "A deck of 52 cards is shuffled. Expected number of cards that end in their original position?",
              options: ["1", "52", "1/52", "It grows with the size of the deck"],
              answer: 0,
              explanation:
                "52 indicators, each card back in place with probability 1/52: 52 x 1/52 = 1. The answer is 1 for any deck size.",
            },
            {
              kind: "numeric",
              id: "quant-expectation-2-6",
              prompt:
                "A fair die is rolled 6 times. Expected number of distinct faces seen, to two decimal places.",
              answer: 3.99,
              tolerance: 0.01,
              aside: "P(a given face appears) = 1 - (5/6)^6 = 0.665",
              explanation:
                "Six faces, each present with probability 0.665: 6 x 0.665 = 3.99. Not 6: repeats are likely.",
            },
            {
              kind: "numeric",
              id: "quant-expectation-2-7",
              prompt: "Expected value of the product of two fair dice, to two decimal places.",
              answer: 12.25,
              tolerance: 0.01,
              explanation: "The dice are independent, so E[XY] = E[X] E[Y] = 3.5 x 3.5 = 12.25.",
            },
            {
              kind: "classify",
              id: "quant-expectation-2-8",
              prompt: "Does the identity hold always, or only for independent X and Y?",
              buckets: ["Always true", "Needs independence"],
              items: [
                { text: "E[X + Y] = E[X] + E[Y]", bucket: 0 },
                { text: "E[XY] = E[X] E[Y]", bucket: 1 },
                { text: "E[3X] = 3 E[X]", bucket: 0 },
                { text: "E[X - Y] = E[X] - E[Y]", bucket: 0 },
              ],
              explanation:
                "Sums, differences and scalings are linear and always hold. Products of expectations need independence (or at least zero correlation).",
            },
            {
              kind: "numeric",
              id: "quant-expectation-2-9",
              prompt: "Mental arithmetic: 37 x 24.",
              answer: 888,
              explanation:
                "37 x 25 = 925, minus one 37 gives 888. Or 37 x 20 + 37 x 4 = 740 + 148 = 888.",
            },
            {
              kind: "numeric",
              id: "quant-expectation-2-10",
              prompt:
                "A fair die is rolled 12 times. Expected number of rolls (among rolls 2 to 12) that show the same face as the roll just before, to two decimal places.",
              answer: 1.83,
              tolerance: 0.01,
              explanation: "11 comparisons, each a match with probability 1/6: 11/6 = 1.833.",
            },
          ],
        },
        {
          id: "quant-expectation-3",
          title: "Variance, standard deviation and correlation",
          teach:
            "Variance measures spread: Var(X) = E[(X - mu)^2] = E[X^2] - (E[X])^2, and SD is its square root, in the units of X. For a die, E[X^2] = (1 + 4 + 9 + 16 + 25 + 36) / 6 = 91/6, so Var = 91/6 - 49/4 = 35/12 = 2.92 and SD = 1.71. Scaling: Var(aX + b) = a^2 Var(X). Independent variances add: the sum of two dice has variance 35/6 = 5.83 (SD 2.42) and three dice 35/4 = 8.75 (SD 2.96). In general Var(X + Y) = Var(X) + Var(Y) + 2 Cov(X, Y), with Cov(X, Y) = E[XY] - E[X] E[Y] and correlation rho = Cov / (SD(X) SD(Y)), always between -1 and 1. Zero correlation is weaker than independence: X uniform on {-1, 0, 1} and Y = X^2 have rho = 0, yet Y is a function of X.",
          keyPoints: [
            "Var(X) = E[X^2] - (E[X])^2; a die has variance 35/12.",
            "Var(aX + b) = a^2 Var(X); independent variances add, even for X - Y.",
            "Uncorrelated does not mean independent.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "quant-expectation-3-1",
              prompt: "Var(X) = E[X^2] - ___.",
              options: ["(E[X])^2", "E[X]", "2 E[X]", "SD(X)"],
              answer: 0,
              explanation:
                "Mean of the square minus the square of the mean. By Jensen the first is at least the second, so variance is never negative.",
            },
            {
              kind: "numeric",
              id: "quant-expectation-3-2",
              prompt: "Variance of one roll of a fair die, to two decimal places.",
              answer: 2.92,
              tolerance: 0.01,
              explanation: "E[X^2] = 91/6 = 15.167; (E[X])^2 = 12.25; difference 2.917 = 35/12.",
            },
            {
              kind: "truefalse",
              id: "quant-expectation-3-3",
              prompt: "If two random variables are uncorrelated, they must be independent.",
              answer: false,
              explanation:
                "Independence implies zero correlation, not the reverse. X uniform on {-1, 0, 1} and Y = X^2 are uncorrelated (E[XY] = E[X^3] = 0), yet Y is determined by X.",
            },
            {
              kind: "numeric",
              id: "quant-expectation-3-4",
              prompt: "Var(X) = 4. What is Var(3X + 2)?",
              answer: 36,
              explanation:
                "Adding a constant does nothing; scaling by 3 multiplies variance by 3^2 = 9: 9 x 4 = 36.",
            },
            {
              kind: "choice",
              id: "quant-expectation-3-5",
              prompt: "Variance of the sum of three fair dice?",
              options: ["8.75", "26.25", "2.92", "10.5"],
              answer: 0,
              explanation:
                "Independent variances add: 3 x 35/12 = 35/4 = 8.75. 26.25 is 9 x 35/12, the variance of three times one die, which is a different thing; 10.5 is the mean.",
            },
            {
              kind: "numeric",
              id: "quant-expectation-3-6",
              prompt: "Standard deviation of the sum of two fair dice, to two decimal places.",
              answer: 2.42,
              tolerance: 0.01,
              explanation: "Var = 2 x 35/12 = 35/6 = 5.833; sqrt(5.833) = 2.415.",
            },
            {
              kind: "numeric",
              id: "quant-expectation-3-7",
              prompt: "Var(X) = 9, Var(Y) = 16, Cov(X, Y) = 6. Var(X + Y)?",
              answer: 37,
              explanation: "Var(X + Y) = Var(X) + Var(Y) + 2 Cov = 9 + 16 + 12 = 37.",
            },
            {
              kind: "numeric",
              id: "quant-expectation-3-8",
              prompt: "Mental arithmetic: 53 squared.",
              answer: 2809,
              explanation: "(50 + 3)^2 = 2500 + 2 x 50 x 3 + 9 = 2500 + 300 + 9 = 2,809.",
            },
            {
              kind: "choice",
              id: "quant-expectation-3-9",
              prompt: "X and Y are independent with Var(X) = 4 and Var(Y) = 9. What is Var(X - Y)?",
              options: ["13", "-5", "5", "25"],
              answer: 0,
              explanation:
                "Var(X - Y) = Var(X) + (-1)^2 Var(Y) = 4 + 9 = 13. Subtracting a noisy thing adds noise; variance is never negative.",
            },
            {
              kind: "numeric",
              id: "quant-expectation-3-10",
              prompt:
                "X is one fair die and S = X + Y is the sum with a second independent die. Correlation between X and S, to two decimal places.",
              answer: 0.71,
              tolerance: 0.01,
              aside: "Cov(X, X + Y) = Var(X) + Cov(X, Y)",
              explanation:
                "Cov(X, S) = Var(X) = 35/12; SD(X) = sqrt(35/12), SD(S) = sqrt(35/6). rho = sqrt((35/12) / (35/6)) = sqrt(1/2) = 0.707.",
            },
          ],
        },
        {
          id: "quant-expectation-4",
          title: "Max, min and Jensen",
          teach:
            "For the larger of two dice, P(max <= k) = (k/6)^2, so P(max = k) = (2k - 1)/36: probabilities 1, 3, 5, 7, 9, 11 out of 36. E[max] = (1 + 6 + 15 + 28 + 45 + 66) / 36 = 161/36 = 4.47. Symmetry gives the min for free: max + min = X + Y, so E[min] = 7 - 4.47 = 2.53. The tail-sum formula, E[X] = sum over k >= 1 of P(X >= k), does the same job for any non-negative integer variable; for n dice it gives E[max] = 6 - sum from k = 1 to 5 of (k/6)^n, which is 4.96 for n = 3. Jensen's inequality in one line: for a convex function such as the square, E[X^2] >= (E[X])^2, with equality only if X is constant. A game paying the square of a die is worth 91/6 = 15.17, not 3.5^2 = 12.25.",
          keyPoints: [
            "P(max of two dice = k) = (2k - 1)/36; E[max] = 161/36 = 4.47.",
            "E[max] + E[min] = E[X] + E[Y], so E[min] = 7 - 4.47 = 2.53.",
            "Jensen: E[X^2] >= (E[X])^2. The square of a die is worth 15.17, not 12.25.",
          ],
          exercises: [
            {
              kind: "numeric",
              id: "quant-expectation-4-1",
              prompt: "Two fair dice. P(the larger of the two is a 6), as a number out of 36.",
              answer: 11,
              explanation:
                "Outcomes with at least one 6: 36 - 25 = 11, so 11/36. Equivalently (2 x 6 - 1)/36.",
            },
            {
              kind: "numeric",
              id: "quant-expectation-4-2",
              prompt: "Expected value of the larger of two fair dice, to two decimal places.",
              answer: 4.47,
              tolerance: 0.01,
              explanation:
                "(1 x 1 + 2 x 3 + 3 x 5 + 4 x 7 + 5 x 9 + 6 x 11) / 36 = 161/36 = 4.472.",
            },
            {
              kind: "numeric",
              id: "quant-expectation-4-3",
              prompt: "Expected value of the smaller of two fair dice, to two decimal places.",
              answer: 2.53,
              tolerance: 0.01,
              explanation: "max + min = X + Y, so E[min] = 7 - 161/36 = 91/36 = 2.528.",
            },
            {
              kind: "choice",
              id: "quant-expectation-4-4",
              prompt: "A game pays the square of a fair die roll in pounds. Fair value?",
              options: ["15.17", "12.25", "3.50", "21.00"],
              answer: 0,
              explanation:
                "E[X^2] = (1 + 4 + 9 + 16 + 25 + 36) / 6 = 91/6 = 15.17. Squaring the mean, 3.5^2 = 12.25, is the Jensen trap.",
            },
            {
              kind: "truefalse",
              id: "quant-expectation-4-5",
              prompt: "For any random variable X, E[X^2] is at least (E[X])^2.",
              answer: true,
              explanation:
                "The difference is Var(X), which is never negative. Jensen's inequality says the same for any convex function.",
            },
            {
              kind: "numeric",
              id: "quant-expectation-4-6",
              prompt: "Expected value of the largest of three fair dice, to two decimal places.",
              answer: 4.96,
              tolerance: 0.01,
              aside: "E[max of n dice] = 6 - sum from k = 1 to 5 of (k/6)^n",
              explanation: "(1 + 8 + 27 + 64 + 125) / 216 = 225/216 = 1.042; 6 - 1.042 = 4.958.",
            },
            {
              kind: "match",
              id: "quant-expectation-4-7",
              prompt: "Match each quantity to its value.",
              pairs: [
                ["E[sum of two dice]", "7"],
                ["Variance of one fair die", "35/12"],
                ["E[larger of two dice]", "161/36"],
                ["Expected 6s in 12 rolls", "2"],
              ],
              explanation: "3.5 + 3.5; 91/6 - 49/4; the tail or direct sum; 12 x 1/6.",
            },
            {
              kind: "numeric",
              id: "quant-expectation-4-8",
              prompt: "Two fair dice. P(the larger is 4 or less), as a number out of 36.",
              answer: 16,
              explanation: "Both dice must be 4 or less: (4/6)^2 = 16/36.",
            },
            {
              kind: "numeric",
              id: "quant-expectation-4-9",
              prompt: "Mental arithmetic: 1/12 as a decimal, to three decimal places.",
              answer: 0.083,
              tolerance: 0.001,
              explanation: "1/12 = 0.08333..., which rounds to 0.083. Half of 1/6.",
            },
            {
              kind: "numeric",
              id: "quant-expectation-4-10",
              prompt:
                "You pay 4.50 to roll two dice and receive the larger roll in pounds. Expected profit, to two decimal places (negative for a loss).",
              answer: -0.03,
              tolerance: 0.01,
              explanation:
                "E[max] = 161/36 = 4.472; minus the 4.50 stake gives -0.028. Slightly unfavourable, though 4.5 looks like a fair guess.",
            },
          ],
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
          teach:
            "A Bernoulli trial succeeds with probability p. The number of successes in n independent trials is Binomial(n, p): mean np, variance np(1 - p), P(k successes) = C(n, k) p^k (1 - p)^(n - k). The number of trials until the first success is Geometric(p) with mean 1/p: 6 rolls on average for a 6, 2 flips for a head. First-step check: E = 1 + (5/6) E gives E = 6. Three 6s, not necessarily in a row, take 3 x 6 = 18 rolls (negative binomial, mean r/p). Geometric waits are memoryless: ten rolls without a 6 change nothing about the wait ahead. Coupon collector: to see all six faces, the k-th new face arrives at rate (7 - k)/6, so the expected total is 6/6 + 6/5 + 6/4 + 6/3 + 6/2 + 6/1 = 14.7. P(exactly 50 heads in 100 flips) is only about 0.08.",
          keyPoints: [
            "Binomial(n, p): mean np, variance np(1 - p).",
            "Trials to the first success: mean 1/p; to the r-th success: r/p. Memoryless.",
            "All six faces take 6 (1 + 1/2 + 1/3 + 1/4 + 1/5 + 1/6) = 14.7 rolls.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "quant-distributions-1-1",
              prompt:
                "The number of trials up to and including the first success is a ___ random variable.",
              options: ["geometric", "binomial", "Poisson", "normal"],
              answer: 0,
              explanation:
                "Geometric(p): P(first success on trial k) = (1 - p)^(k - 1) p, with mean 1/p. The binomial counts successes in a fixed number of trials.",
            },
            {
              kind: "numeric",
              id: "quant-distributions-1-2",
              prompt: "Expected number of rolls of a fair die until the first 6.",
              answer: 6,
              explanation:
                "Geometric with p = 1/6: mean 1/p = 6. Check: E = 1 + (5/6) E, so E/6 = 1.",
            },
            {
              kind: "numeric",
              id: "quant-distributions-1-3",
              prompt: "A fair coin is flipped 100 times. Variance of the number of heads.",
              answer: 25,
              explanation: "Binomial variance np(1 - p) = 100 x 0.5 x 0.5 = 25, so the SD is 5.",
            },
            {
              kind: "numeric",
              id: "quant-distributions-1-4",
              prompt:
                "Expected number of rolls until you have seen three 6s in total (not necessarily consecutive).",
              answer: 18,
              explanation:
                "Three geometric waits of mean 6 each, added by linearity: 18. The negative binomial mean r/p.",
            },
            {
              kind: "truefalse",
              id: "quant-distributions-1-5",
              prompt: "After ten rolls with no 6, a 6 is now more likely on the next roll.",
              answer: false,
              explanation:
                "Each roll is independent: still 1/6. The geometric wait is memoryless; the die does not owe you anything.",
            },
            {
              kind: "choice",
              id: "quant-distributions-1-6",
              prompt: "A fair coin is flipped 100 times. P(exactly 50 heads)?",
              options: ["About 0.08", "0.5", "About 0.25", "About 0.02"],
              answer: 0,
              explanation:
                "C(100, 50) / 2^100 = 0.0796, close to 1/sqrt(50 pi). The most likely single count is still unlikely because the mass is spread over many counts.",
            },
            {
              kind: "numeric",
              id: "quant-distributions-1-7",
              prompt:
                "Expected number of rolls of a fair die until every face has appeared, to one decimal place.",
              answer: 14.7,
              tolerance: 0.1,
              explanation:
                "1 + 6/5 + 6/4 + 6/3 + 6/2 + 6/1 = 1 + 1.2 + 1.5 + 2 + 3 + 6 = 14.7. The last face is the slow one.",
            },
            {
              kind: "numeric",
              id: "quant-distributions-1-8",
              prompt: "A fair coin is flipped 4 times. P(exactly 2 heads), as a number out of 16.",
              answer: 6,
              explanation: "C(4, 2) = 6 of the 16 sequences have exactly two heads: 6/16 = 3/8.",
            },
            {
              kind: "match",
              id: "quant-distributions-1-9",
              prompt: "Match each distribution to its mean.",
              pairs: [
                ["Binomial(n, p)", "np"],
                ["Geometric(p), trials to first success", "1/p"],
                ["Negative binomial, trials to r-th success", "r/p"],
                ["Uniform on 1, 2, ..., n", "(n + 1)/2"],
              ],
              explanation:
                "np successes; 1/p trials per success, r/p for r of them; the discrete uniform averages its endpoints.",
            },
            {
              kind: "numeric",
              id: "quant-distributions-1-10",
              prompt: "Mental arithmetic: 115 squared.",
              answer: 13225,
              explanation: "Ends in 5: 11 x 12 = 132, then append 25: 13,225.",
            },
          ],
        },
        {
          id: "quant-distributions-2",
          title: "Pattern waiting times",
          teach:
            "How many flips until HH? Name the states and condition on the next flip. With no progress (E0), a T wastes the flip and an H moves you to E1: E0 = 1 + E0/2 + E1/2, so E0 = 2 + E1. From E1, an H finishes and a T drops you back: E1 = 1 + E0/2. Solving gives E0 = 6. HT takes only 4, because after an H another H loses no progress. The shortcut is Conway's overlap rule: E[T] = sum of 2^k over every length k at which the pattern's last k letters equal its first k. HH overlaps at k = 1 and 2: 2 + 4 = 6. HT only at k = 2: 4. HTH: 2 + 8 = 10. HHH: 2 + 4 + 8 = 14. HHT and HTT: 8. For a die, two 6s in a row take 6 + 36 = 42 rolls. Arriving sooner on average is not winning a race: head to head, HHT beats HTH 2 times in 3.",
          keyPoints: [
            "First-step analysis: one equation per state, condition on the next flip.",
            "Overlap rule: add 2^k for each self-overlap of length k. HH 6, HT 4, HTH 10, HHH 14, HHT 8.",
            "n heads in a row: 2^(n + 1) - 2. Two 6s in a row: 42.",
          ],
          exercises: [
            {
              kind: "numeric",
              id: "quant-distributions-2-1",
              prompt: "Expected number of fair coin flips until two heads in a row (HH).",
              answer: 6,
              explanation:
                "E0 = 2 + E1 and E1 = 1 + E0/2 give E0 = 3 + E0/2, so E0 = 6. Overlap rule: 2 + 4.",
            },
            {
              kind: "numeric",
              id: "quant-distributions-2-2",
              prompt:
                "Expected number of fair coin flips until a head immediately followed by a tail (HT).",
              answer: 4,
              explanation:
                "Wait 2 flips for the first H, then 2 more for a T; an extra H in between costs no progress. Overlap rule: 2^2 = 4.",
            },
            {
              kind: "choice",
              id: "quant-distributions-2-3",
              prompt: "Why does HT arrive sooner on average than HH?",
              options: [
                "A failed attempt at HT keeps its progress; a failed attempt at HH loses it",
                "HT can occur in more orderings than HH",
                "HH is less likely than HT in any given pair of flips",
                "They do not differ; both take 4 flips",
              ],
              answer: 0,
              explanation:
                "After an H, a second H leaves you still holding an H for HT, but a T after an H sends the HH hunt back to zero. Both patterns have probability 1/4 per pair.",
            },
            {
              kind: "numeric",
              id: "quant-distributions-2-4",
              prompt: "Mental arithmetic: 2^10.",
              answer: 1024,
              explanation:
                "2^10 = 1,024, about a thousand. Useful for every 'n flips' denominator.",
            },
            {
              kind: "numeric",
              id: "quant-distributions-2-5",
              prompt: "Expected number of fair coin flips until the pattern HTH.",
              answer: 10,
              aside: "Overlap rule: add 2^k for each k where the last k letters equal the first k",
              explanation:
                "HTH overlaps itself at k = 1 (H) and k = 3 (the whole pattern): 2 + 8 = 10.",
            },
            {
              kind: "truefalse",
              id: "quant-distributions-2-6",
              prompt:
                "Every three-flip pattern takes 8 flips on average to appear, because each specific triple has probability 1/8.",
              answer: false,
              explanation:
                "HHT takes 8, HTH 10 and HHH 14. The per-triple probability is the same, but patterns that overlap themselves waste progress on failure.",
            },
            {
              kind: "numeric",
              id: "quant-distributions-2-7",
              prompt: "Expected number of rolls of a fair die until two 6s in a row.",
              answer: 42,
              explanation:
                "The same overlap rule with base 6: 6 + 36 = 42. First-step check: E0 = 1 + (5/6) E0 + (1/6) E1, E1 = 1 + (5/6) E0, giving E0 = 42.",
            },
            {
              kind: "order",
              id: "quant-distributions-2-8",
              prompt: "Order the first-step analysis for E[flips until HH].",
              steps: [
                "Define E0 (no progress) and E1 (just flipped an H)",
                "Write E0 = 1 + E0/2 + E1/2, so E0 = 2 + E1",
                "Write E1 = 1 + 0/2 + E0/2 and substitute it into E0 = 2 + E1",
                "Solve E0 = 3 + E0/2 to get E0 = 6",
              ],
              explanation:
                "Name the states, write one equation per state by conditioning on the next flip, then solve.",
            },
            {
              kind: "match",
              id: "quant-distributions-2-9",
              prompt: "Match each pattern to its expected number of flips.",
              pairs: [
                ["HH", "6"],
                ["HHT", "8"],
                ["HTH", "10"],
                ["HHH", "14"],
              ],
              explanation:
                "Overlaps: HH at 1 and 2; HHT none but the whole; HTH at 1 and 3; HHH at 1, 2 and 3.",
            },
            {
              kind: "numeric",
              id: "quant-distributions-2-10",
              prompt: "Expected number of fair coin flips until four heads in a row.",
              answer: 30,
              explanation:
                "2 + 4 + 8 + 16 = 30, or 2^5 - 2. Each extra head in the run roughly doubles the wait.",
            },
          ],
        },
        {
          id: "quant-distributions-3",
          title: "Rare events, uniforms and the birthday problem",
          teach:
            "When n is large and p small, Binomial(n, p) is close to Poisson with lambda = np. A 1-in-1,000 event over 1,000 trials: P(at least one) = 1 - 0.999^1000 = 1 - e^(-1) = 0.63, not 'certain'. The same approximation, ln(1 - x) = -x for small x, cracks the birthday problem: P(no shared birthday among n people) = e^(-n(n - 1)/730), which is 0.50 at n = 23 (exactly 50.7% for a share); a share is about 70% at 30 and 97% at 50. Half of 365 is the wrong instinct, and sharing your own birthday needs 253 people. Continuous uniforms are areas: two people arrive uniformly within an hour and each waits 15 minutes; they miss in two triangles of side 45, so P(meet) = 1 - (45/60)^2 = 7/16. A stick broken at two uniform points forms a triangle with probability 1/4. The exponential is the continuous memoryless wait.",
          keyPoints: [
            "Rare events: P(at least one) = 1 - e^(-np). For np = 1 that is 0.63.",
            "Birthday: 23 people for 50%, 30 for 70%, 50 for 97%.",
            "Uniform problems are areas: meeting 7/16, broken stick triangle 1/4.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "quant-distributions-3-1",
              prompt:
                "For large n and small p, Binomial(n, p) is well approximated by the ___ distribution with mean np.",
              options: ["Poisson", "normal", "geometric", "uniform"],
              answer: 0,
              explanation:
                "Poisson(lambda = np) handles rare-event counts; the normal is the approximation when np is large.",
            },
            {
              kind: "truefalse",
              id: "quant-distributions-3-2",
              prompt:
                "A 1-in-1,000 event tried 1,000 times is almost certain to happen at least once.",
              answer: false,
              explanation:
                "P(never) = 0.999^1000 = e^(-1) = 0.37, so it happens at least once with probability only 0.63. 'Expected count 1' is not 'certain'.",
            },
            {
              kind: "numeric",
              id: "quant-distributions-3-3",
              prompt:
                "A 1-in-1,000 event is tried 1,000 times. P(it happens at least once), to two decimal places.",
              answer: 0.63,
              tolerance: 0.01,
              explanation:
                "1 - 0.999^1000 = 1 - e^(-1.0005) = 0.632. Poisson(1) gives the same 1 - e^(-1).",
            },
            {
              kind: "choice",
              id: "quant-distributions-3-4",
              prompt:
                "How many people in a room make it 50% likely that some two share a birthday?",
              options: ["23", "183", "253", "50"],
              answer: 0,
              explanation:
                "23: e^(-23 x 22/730) = e^(-0.693) = 0.50. 183 is half of 365 and answers nothing; 253 is how many you need for someone to share your birthday.",
            },
            {
              kind: "numeric",
              id: "quant-distributions-3-5",
              prompt:
                "Using P(no share) = e^(-n(n - 1)/730), estimate P(some pair shares a birthday) among 30 people, to one decimal place.",
              answer: 0.7,
              tolerance: 0.05,
              explanation:
                "30 x 29 / 730 = 1.19; e^(-1.19) = 0.30; so P(share) = 0.70 (the exact answer is 0.706).",
            },
            {
              kind: "numeric",
              id: "quant-distributions-3-6",
              prompt:
                "Two people each arrive at a uniformly random time within an hour and wait 15 minutes. P(they meet), as a number out of 16.",
              answer: 7,
              explanation:
                "They miss when the gap exceeds 15: two triangles of side 45 in the 60 x 60 square, area fraction (45/60)^2 = 9/16. Meet: 7/16.",
            },
            {
              kind: "numeric",
              id: "quant-distributions-3-7",
              prompt:
                "Same meeting problem but each waits only 10 minutes. P(they meet), as a number out of 36.",
              answer: 11,
              explanation: "Miss fraction (50/60)^2 = 25/36, so meet 11/36.",
            },
            {
              kind: "numeric",
              id: "quant-distributions-3-8",
              prompt:
                "A stick is broken at two independent uniform points. P(the three pieces form a triangle), to two decimal places.",
              answer: 0.25,
              tolerance: 0.01,
              explanation:
                "A triangle needs every piece shorter than 1/2. In the (x, y) square that region is a quarter of the area: 1/4.",
            },
            {
              kind: "classify",
              id: "quant-distributions-3-9",
              prompt: "Which distributions are memoryless?",
              buckets: ["Memoryless", "Not memoryless"],
              items: [
                { text: "Geometric", bucket: 0 },
                { text: "Exponential", bucket: 0 },
                { text: "Binomial", bucket: 1 },
                { text: "Uniform on [0, 1]", bucket: 1 },
                { text: "Normal", bucket: 1 },
              ],
              explanation:
                "Only the geometric (discrete) and the exponential (continuous) satisfy P(X > s + t | X > s) = P(X > t). A uniform wait that has lasted a while must end soon.",
            },
            {
              kind: "numeric",
              id: "quant-distributions-3-10",
              prompt:
                "Events arrive as Poisson with mean 2 over an hour. P(at least one event in the hour), to two decimal places.",
              answer: 0.86,
              tolerance: 0.01,
              aside: "P(k) = e^(-lambda) lambda^k / k!; e^(-2) = 0.135",
              explanation: "P(zero) = e^(-2) = 0.135, so P(at least one) = 0.865.",
            },
          ],
        },
        {
          id: "quant-distributions-4",
          title: "The normal, the CLT and the law of large numbers",
          teach:
            "The normal N(mu, sigma^2) is the bell curve: 68% of outcomes lie within one SD of the mean, 95% within two (1.96 exactly), 99.7% within three. A z-score is (x - mu)/sigma. The central limit theorem says a sum of many independent similar terms is approximately normal with mean n mu and variance n sigma^2: 100 fair flips give heads with mean 50 and SD sqrt(100 x 0.25) = 5, so 60 heads is z = 2. The sum of n dice is roughly N(3.5n, 35n/12). The law of large numbers says the sample mean converges to mu by dilution, not compensation: after ten heads in a row tails are not 'due', the next flip is still 1/2, and the surplus of heads is never cancelled, only swamped. The SD of the sum grows like sqrt(n), so the total drifts from n mu while the average settles.",
          keyPoints: [
            "68 / 95 / 99.7 within 1, 2, 3 SDs; 1.96 for a two-sided 95%.",
            "CLT: sums are normal with mean n mu and SD sigma sqrt(n).",
            "LLN works by dilution. Nothing is ever 'due'.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "quant-distributions-4-1",
              prompt:
                "About ___% of a normal distribution lies within one standard deviation of the mean.",
              options: ["68", "95", "50", "99.7"],
              answer: 0,
              explanation: "68% within one SD, 95% within two, 99.7% within three.",
            },
            {
              kind: "numeric",
              id: "quant-distributions-4-2",
              prompt:
                "A fair coin is flipped 100 times. Standard deviation of the number of heads.",
              answer: 5,
              explanation: "sqrt(np(1 - p)) = sqrt(100 x 0.5 x 0.5) = sqrt(25) = 5.",
            },
            {
              kind: "numeric",
              id: "quant-distributions-4-3",
              prompt: "60 heads in 100 fair flips. z-score of that count.",
              answer: 2,
              explanation:
                "(60 - 50) / 5 = 2. Two SDs above the mean, which is the edge of the 95% band.",
            },
            {
              kind: "truefalse",
              id: "quant-distributions-4-4",
              prompt:
                "After ten heads in a row, a tail is more likely than a head on the next flip of a fair coin.",
              answer: false,
              explanation:
                "The gambler's fallacy. The next flip is 1/2; the law of large numbers works by diluting the ten heads among thousands of later flips, not by compensating for them.",
            },
            {
              kind: "choice",
              id: "quant-distributions-4-5",
              prompt:
                "Which statement is what the law of large numbers actually says about fair coin flips?",
              options: [
                "The proportion of heads converges to 1/2",
                "Heads minus tails converges to 0",
                "A run of heads is later balanced by a run of tails",
                "The number of heads stays within a fixed distance of n/2",
              ],
              answer: 0,
              explanation:
                "Only the average converges. Heads minus tails has SD sqrt(n), which grows without bound.",
            },
            {
              kind: "numeric",
              id: "quant-distributions-4-6",
              prompt:
                "100 fair dice are rolled and summed. Standard deviation of the sum, to one decimal place.",
              answer: 17.1,
              tolerance: 0.1,
              explanation:
                "Variance 100 x 35/12 = 291.7; sqrt(291.7) = 17.08. The SD of a sum grows like sqrt(n).",
            },
            {
              kind: "match",
              id: "quant-distributions-4-7",
              prompt: "Match each z threshold to the two-sided coverage of a normal.",
              pairs: [
                ["1.00", "68%"],
                ["1.645", "90%"],
                ["1.96", "95%"],
                ["2.576", "99%"],
              ],
              explanation:
                "The standard table: 1 SD for 68%, 1.645 for 90%, 1.96 for 95%, 2.576 for 99%.",
            },
            {
              kind: "numeric",
              id: "quant-distributions-4-8",
              prompt:
                "Mental arithmetic: sqrt(252), to one decimal place (the annualisation factor for daily data).",
              answer: 15.9,
              tolerance: 0.1,
              explanation: "16^2 = 256, so sqrt(252) is just under 16: 15.87.",
            },
            {
              kind: "numeric",
              id: "quant-distributions-4-9",
              prompt:
                "Daily returns are normal with mean 0 and SD 1%. P(a day's return is below -2%), in %, to one decimal place.",
              answer: 2.3,
              tolerance: 0.3,
              unit: "%",
              explanation:
                "-2% is z = -2. 95.45% lies within two SDs, so each tail holds (100 - 95.45) / 2 = 2.3%.",
            },
            {
              kind: "numeric",
              id: "quant-distributions-4-10",
              prompt:
                "400 independent bets each have mean 0.1 and SD 1. Standard deviation of the total.",
              answer: 20,
              explanation:
                "Variance 400 x 1 = 400, SD 20. The mean of the total is 40, twice the SD: the edge outgrows the noise with volume.",
            },
          ],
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
          teach:
            "Decide from the end backwards. Roll a die; keep it or roll once more and keep the second roll. The second roll is worth 3.5 on average, so keep a 4, 5 or 6 and re-roll a 1, 2 or 3: value = (4 + 5 + 6)/6 + (3/6)(3.5) = 2.5 + 1.75 = 4.25. With three rolls the continuation is worth 4.25, so keep only a 5 or 6: (5 + 6)/6 + (4/6)(4.25) = 11/6 + 17/6 = 14/3 = 4.67. Four rolls: 4.94; five: 5.13. Do not confuse this with 'best of three rolls', whose value is the expected maximum, 4.96. The secretary problem is the same idea with unknown values: skip the first n/e (about 37%) candidates, then take the first that beats everything seen; P(choosing the best) tends to 1/e = 0.37. For n = 10 the exact best rule skips 3 and succeeds with probability 0.399.",
          keyPoints: [
            "Value the last roll, then work backwards: keep a roll above the continuation value.",
            "Re-roll once: 4.25 (keep 4, 5, 6). Three rolls: 14/3 = 4.67 (keep 5, 6).",
            "Secretary problem: skip about 37%, then take the first record; success about 1/e.",
          ],
          exercises: [
            {
              kind: "numeric",
              id: "quant-games-1-1",
              prompt:
                "Roll a die; you may keep it or roll once more and take the second roll. Fair value under the best strategy, to two decimal places.",
              answer: 4.25,
              tolerance: 0.01,
              explanation:
                "Keep 4, 5, 6 (average 5, probability 1/2), re-roll otherwise (worth 3.5): 0.5 x 5 + 0.5 x 3.5 = 4.25.",
            },
            {
              kind: "choice",
              id: "quant-games-1-2",
              prompt: "In the re-roll-once game, which first rolls should you keep?",
              options: ["4, 5 or 6", "5 or 6 only", "6 only", "3, 4, 5 or 6"],
              answer: 0,
              explanation:
                "Keep anything worth more than the re-roll, which is worth 3.5. A 3 is below that, a 4 above it.",
            },
            {
              kind: "numeric",
              id: "quant-games-1-3",
              prompt:
                "Same game with up to three rolls (stop after any roll, keep the last). Fair value, to two decimal places.",
              answer: 4.67,
              tolerance: 0.01,
              explanation:
                "The two remaining rolls are worth 4.25, so keep only 5 or 6: 11/6 + (4/6) x 4.25 = 1.833 + 2.833 = 4.667 = 14/3.",
            },
            {
              kind: "truefalse",
              id: "quant-games-1-4",
              prompt: "With three rolls available, you should keep a first roll of 4.",
              answer: false,
              explanation:
                "A 4 is below the 4.25 you expect from playing on with two rolls, so roll again. With only one roll left you would keep it.",
            },
            {
              kind: "fill",
              id: "quant-games-1-5",
              prompt:
                "Solving a stopping game from its last decision back to the first is called ___ induction.",
              options: ["backward", "forward", "mathematical", "Bayesian"],
              answer: 0,
              explanation:
                "Each stage's value depends on the value of what follows, so you must value the end first and walk back.",
            },
            {
              kind: "choice",
              id: "quant-games-1-6",
              prompt:
                "A friend values the three-roll game at 4.96. Which game did they actually solve?",
              options: [
                "Best of three: the expected maximum of three dice",
                "The two-roll game",
                "The sum of three dice divided by two",
                "The median of three dice",
              ],
              answer: 0,
              explanation:
                "4.96 = E[max of three dice], where you see all three and keep the best. In the stopping game you cannot go back to an earlier roll.",
            },
            {
              kind: "numeric",
              id: "quant-games-1-7",
              prompt:
                "Secretary problem with many candidates and the optimal skip-then-take rule. P(you pick the very best), to two decimal places.",
              answer: 0.37,
              tolerance: 0.01,
              explanation:
                "The limit is 1/e = 0.368. Skip the first 37%, then take the first candidate better than everyone seen so far.",
            },
            {
              kind: "order",
              id: "quant-games-1-8",
              prompt: "Order the steps to value the three-roll stopping game.",
              steps: [
                "Value the final roll alone: 3.5",
                "Value two rolls: keep 4, 5, 6, worth 4.25",
                "On the first roll keep only what beats 4.25: a 5 or 6",
                "Compute 11/6 + (4/6)(4.25) = 4.67",
              ],
              explanation:
                "Backward induction: the value of each stage is built from the value of the stage after it.",
            },
            {
              kind: "numeric",
              id: "quant-games-1-9",
              prompt: "Mental arithmetic: 1.44 / 1.2.",
              answer: 1.2,
              tolerance: 0.001,
              explanation: "Move the point: 14.4 / 12 = 1.2. Check: 1.2 x 1.2 = 1.44.",
            },
            {
              kind: "numeric",
              id: "quant-games-1-10",
              prompt: "The stopping game with up to four rolls. Fair value, to two decimal places.",
              answer: 4.94,
              tolerance: 0.01,
              aside: "Continuation value with three rolls left: 14/3 = 4.667; keep a 5 or 6",
              explanation: "11/6 + (4/6)(14/3) = 33/18 + 56/18 = 89/18 = 4.944.",
            },
          ],
        },
        {
          id: "quant-games-2",
          title: "Fair games, martingales and gambler's ruin",
          teach:
            "A martingale is a fair game: given everything so far, the expected next value equals the current value. Optional stopping says that if you stop at a bounded time your expected wealth is what you started with, so no betting system turns a fair game into a winner; doubling after each loss only works with an unbounded bankroll. Gambler's ruin: start with i units, bet 1 unit at a time, stop at 0 or at N. In the fair case optional stopping gives i = N x P(reach N), so P(reach N) = i/N and P(ruin) = (N - i)/N: 10 against 10 is 50/50, and 10 against 90 reaches 100 only 10% of the time. The expected number of bets in the fair case is i(N - i): 100 for 10 against 10. Against an infinitely rich opponent a fair game ends in ruin with probability 1, though the expected time to get there is infinite.",
          keyPoints: [
            "Martingale: expected next value equals the current value. No system beats a fair game.",
            "Fair gambler's ruin: P(reach N from i) = i/N; expected duration i(N - i).",
            "Against the house with unlimited funds, ruin is certain even in a fair game.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "quant-games-2-1",
              prompt:
                "A process whose expected next value, given the past, equals its current value is a ___.",
              options: ["martingale", "arbitrage", "Poisson process", "geometric series"],
              answer: 0,
              explanation:
                "That is the definition of a fair game. A fair coin's running total is the standard example.",
            },
            {
              kind: "numeric",
              id: "quant-games-2-2",
              prompt:
                "Fair game, 1-unit bets. You have 10, your opponent has 10, play until someone is broke. P(you win everything), to two decimal places.",
              answer: 0.5,
              tolerance: 0.01,
              explanation: "i/N = 10/20 = 0.5. Symmetric stakes, symmetric chances.",
            },
            {
              kind: "numeric",
              id: "quant-games-2-3",
              prompt:
                "Fair game, 1-unit bets. You have 10, your opponent has 90. P(you reach 100 before going broke), to two decimal places.",
              answer: 0.1,
              tolerance: 0.01,
              explanation:
                "i/N = 10/100 = 0.1. Optional stopping: your expected final wealth must still be 10, and 100 x 0.1 = 10.",
            },
            {
              kind: "numeric",
              id: "quant-games-2-4",
              prompt:
                "Fair game, 10 against 10, 1-unit bets. Expected number of bets until someone is broke.",
              answer: 100,
              explanation: "i(N - i) = 10 x 10 = 100.",
            },
            {
              kind: "truefalse",
              id: "quant-games-2-5",
              prompt:
                "Doubling your stake after every loss makes a fair coin game profitable on average.",
              answer: false,
              explanation:
                "With any finite bankroll the expected profit is zero (optional stopping); the system just trades many small wins for a rare ruinous loss.",
            },
            {
              kind: "choice",
              id: "quant-games-2-6",
              prompt:
                "You play a fair coin game with fixed stakes, forever, against a casino with unlimited funds. P(you eventually go broke)?",
              options: ["1", "1/2", "It depends on your starting wealth", "0"],
              answer: 0,
              explanation:
                "Ruin is certain for any finite start: in the formula (N - i)/N, let the opponent's N go to infinity. Only the expected time is infinite.",
            },
            {
              kind: "numeric",
              id: "quant-games-2-7",
              prompt:
                "Fair game, 1-unit bets. You have 20 and your opponent 30. Expected number of bets until someone is broke.",
              answer: 600,
              explanation: "i(N - i) with i = 20, N = 50: 20 x 30 = 600.",
            },
            {
              kind: "classify",
              id: "quant-games-2-8",
              prompt: "Is the running total a fair game (martingale)?",
              buckets: ["Martingale (fair)", "Not fair"],
              items: [
                { text: "Fair coin, +1 or -1 per flip", bucket: 0 },
                { text: "55% coin at even money", bucket: 1 },
                { text: "Casino game with a house edge", bucket: 1 },
                { text: "Die rolls minus 3.5 each", bucket: 0 },
              ],
              explanation:
                "Fair means expected change zero per step. A 55% coin drifts up, a house edge drifts down; subtracting 3.5 from each die roll centres it on zero.",
            },
            {
              kind: "numeric",
              id: "quant-games-2-9",
              prompt: "Mental arithmetic: 97 x 103.",
              answer: 9991,
              explanation: "Difference of squares around 100: 100^2 - 3^2 = 10,000 - 9 = 9,991.",
            },
            {
              kind: "numeric",
              id: "quant-games-2-10",
              prompt:
                "Fair game, 1-unit bets. You start with 25 and stop at 0 or 100. P(ruin), to two decimal places.",
              answer: 0.75,
              tolerance: 0.01,
              explanation: "P(reach 100) = 25/100 = 0.25, so P(ruin) = 0.75.",
            },
          ],
        },
        {
          id: "quant-games-3",
          title: "Biased walks, matching and the prisoners",
          teach:
            "With a house edge the walk is biased: win 1 with probability p, lose with q = 1 - p, set r = q/p, and P(reach N before 0 from i) = (1 - r^i)/(1 - r^N). At p = 0.49 with 10 against 10 that is 0.40: a 1% edge turns 50/50 into 40/60. Against an infinite opponent with p > 1/2 your ruin probability is (q/p)^i; with p <= 1/2 it is 1. Fair walk facts: from 0, the expected time to exit (-a, a) is a^2, and P(hit +a before -b) = b/(a + b). Matching: shuffle n letters into n envelopes; P(no match) tends to 1/e = 0.37 (9/24 for n = 4) and the expected number of matches is 1 for every n. St Petersburg (win 2^k when the first head is flip k) has infinite expectation, yet nobody pays much: EV ignores variance, finite banks and utility. 100 prisoners, 50 boxes each: follow the cycle from your own number; all survive if no cycle exceeds 50, about 31%.",
          keyPoints: [
            "Biased ruin: P(reach N) = (1 - r^i)/(1 - r^N), r = q/p. A 1% edge: 50/50 becomes 40/60.",
            "Fair walk: exit time from (-a, a) is a^2; P(+a before -b) = b/(a + b).",
            "No match among n envelopes tends to 1/e; expected matches = 1. Prisoners: about 31%.",
          ],
          exercises: [
            {
              kind: "numeric",
              id: "quant-games-3-1",
              prompt:
                "A fair +1/-1 walk starts at 0 and stops at +5 or -5. Expected number of steps.",
              answer: 25,
              explanation:
                "Exit time from (-a, a) is a^2 = 25. Same as gambler's ruin with 5 against 5: i(N - i) = 5 x 5.",
            },
            {
              kind: "numeric",
              id: "quant-games-3-2",
              prompt:
                "A fair +1/-1 walk starts at 0. P(it hits +3 before -7), to two decimal places.",
              answer: 0.7,
              tolerance: 0.01,
              explanation:
                "P(hit +a before -b) = b/(a + b) = 7/10. The nearer barrier is the likelier one.",
            },
            {
              kind: "choice",
              id: "quant-games-3-3",
              prompt:
                "You win each 1-unit bet with probability 0.49. You have 10, the opponent 10. P(you reach 20) is closest to?",
              options: ["0.40", "0.49", "0.50", "0.25"],
              answer: 0,
              explanation:
                "r = 0.51/0.49 = 1.041; (1 - r^10)/(1 - r^20) = (1 - 1.49)/(1 - 2.23) = 0.40. The edge compounds over the many bets it takes to finish.",
            },
            {
              kind: "numeric",
              id: "quant-games-3-4",
              prompt:
                "You win each even-money bet with probability 0.55 and play fixed 1-unit stakes forever against unlimited funds, starting with 1 unit. P(ruin), to two decimal places.",
              answer: 0.82,
              tolerance: 0.01,
              aside: "P(ruin from i) = (q/p)^i when p > 1/2",
              explanation:
                "(0.45/0.55)^1 = 0.818. One unit of bankroll is not much protection even with a real edge.",
            },
            {
              kind: "truefalse",
              id: "quant-games-3-5",
              prompt:
                "A fair +1/-1 walk from 0 reaches +1 with probability 1, and the expected time to get there is finite.",
              answer: false,
              explanation:
                "It does reach +1 eventually with probability 1, but the expected hitting time is infinite: a few very long excursions below zero dominate the average.",
            },
            {
              kind: "numeric",
              id: "quant-games-3-6",
              prompt:
                "Four letters are put into four addressed envelopes at random. P(no letter is in its own envelope), as a number out of 24.",
              answer: 9,
              explanation:
                "Derangements of 4: D_4 = 9 of the 24 orderings, so 9/24 = 0.375, already close to 1/e.",
            },
            {
              kind: "choice",
              id: "quant-games-3-7",
              prompt:
                "The St Petersburg game pays 2^k if the first head is on flip k. What is wrong with 'pay any price, the EV is infinite'?",
              options: [
                "EV ignores variance, a finite bank and diminishing utility; the practical value is modest",
                "The EV is actually 2, so pay at most 2",
                "The game is unfavourable because tails come first half the time",
                "The expected value is undefined, so nothing can be said",
              ],
              answer: 0,
              explanation:
                "Each term 2^k x 2^(-k) = 1 and the sum diverges, but a bank capped at 2^30 makes the EV about 31, and the payoff is almost always tiny.",
            },
            {
              kind: "choice",
              id: "quant-games-3-8",
              prompt:
                "100 prisoners, 100 boxes, 50 openings each, using the follow-your-own-number cycle strategy. P(all survive)?",
              options: ["About 31%", "About 50%", "(1/2)^100", "About 63%"],
              answer: 0,
              explanation:
                "They fail only if the permutation has a cycle longer than 50: P = 1/51 + ... + 1/100 = 0.69, so success is 0.31. Guessing independently gives (1/2)^100.",
            },
            {
              kind: "match",
              id: "quant-games-3-9",
              prompt: "Match each fact to its value.",
              pairs: [
                ["P(no match), many envelopes", "1/e"],
                ["Expected matches, any n", "1"],
                ["P(all 100 prisoners survive)", "About 0.31"],
                ["Fair walk exit time from (-a, a)", "a^2"],
              ],
              explanation:
                "Derangements tend to 1/e; indicators give 1; the cycle argument gives 1 - (H_100 - H_50); the symmetric walk's exit time is a^2.",
            },
            {
              kind: "numeric",
              id: "quant-games-3-10",
              prompt:
                "p = 0.55 even money, fixed stakes against unlimited funds, bankroll 10. P(ruin), in %, to the nearest whole number.",
              answer: 13,
              tolerance: 1,
              unit: "%",
              aside: "(q/p)^10 with q/p = 0.818; 0.818^10 = e^(-2.007)",
              explanation:
                "e^(-2) = 0.135, so about 13%. Doubling the bankroll to 20 squares this to 1.8%: ruin risk falls exponentially in bankroll.",
            },
          ],
        },
        {
          id: "quant-games-4",
          title: "Brainteasers: the key idea",
          teach:
            "Interviewers want the key idea, then the answer, then a check. Lightbulbs: 100 bulbs start off and person k toggles every k-th bulb; a bulb is toggled once per divisor, only perfect squares have an odd number of divisors, so 10 stay on. Balance scale: each weighing has three outcomes, so n weighings resolve 3^n balls, and 8 or 9 balls with one heavier need 2. Eggs: t drops with 2 eggs cover 1 + t + t(t - 1)/2 floors; 14 covers 106, 13 only 92, so 14 drops for 100 floors. Bridge (1, 2, 5, 10 minutes, two at a time): send the two slowest together, 17 minutes. Ropes burning unevenly in 60 minutes: lit at both ends one takes exactly 30, so 45 is rope A at both ends plus rope B's second end lit when A dies. Five pirates, 100 coins: 98, 0, 1, 0, 1 by backward induction. Mutilated chessboard: 30 squares of one colour against 32, so dominoes cannot cover it. 100 coins with 10 heads up, blindfolded: take any 10 and flip them all, and both piles hold the same number of heads. Poisoned wine, 1,000 bottles: 10 testers, binary encoding.",
          keyPoints: [
            "Lightbulbs: 10 on (the squares). Balls: 3 outcomes per weighing, so 3^n balls.",
            "Eggs: 14 drops (1 + 14 + 91 = 106 floors). Bridge: 17 minutes. Ropes: both ends halves the time.",
            "Pirates: 98, 0, 1, 0, 1. Chessboard and coins: an invariant. Wine: 10 testers, binary.",
          ],
          exercises: [
            {
              kind: "numeric",
              id: "quant-games-4-1",
              prompt:
                "100 bulbs start off. Person k (k = 1 to 100) toggles every k-th bulb. How many bulbs are on at the end?",
              answer: 10,
              explanation:
                "A bulb ends on if its number has an odd number of divisors, which only perfect squares do: 1, 4, 9, ..., 100. Ten of them.",
            },
            {
              kind: "choice",
              id: "quant-games-4-2",
              prompt: "Why do exactly the perfect squares stay on in the lightbulb puzzle?",
              options: [
                "Divisors pair up (d with m/d) except a square root, so only squares have an odd count",
                "Squares are toggled exactly twice",
                "Squares are toggled only once, by person 1",
                "Only primes are toggled an even number of times",
              ],
              answer: 0,
              explanation:
                "Bulb 12 is toggled by 1, 2, 3, 4, 6, 12 (six times, off). Bulb 9 by 1, 3, 9 (three times, on): the 3 pairs with itself.",
            },
            {
              kind: "numeric",
              id: "quant-games-4-3",
              prompt:
                "8 identical-looking balls, one slightly heavier, a balance scale. Minimum number of weighings that always finds it.",
              answer: 2,
              explanation:
                "Weigh 3 against 3. Balanced: it is one of the other 2, one more weighing. Unbalanced: it is in the heavier 3, weigh 1 against 1. Binary-search thinking gives the wrong 3.",
            },
            {
              kind: "numeric",
              id: "quant-games-4-4",
              prompt:
                "With 3 weighings on a balance scale, what is the largest number of balls (exactly one heavier) among which you can always find the heavy one?",
              answer: 27,
              explanation:
                "Each weighing has three outcomes (left, right, balanced), so n weighings distinguish 3^n cases: 27.",
            },
            {
              kind: "numeric",
              id: "quant-games-4-5",
              prompt:
                "Two eggs, 100 floors, find the highest safe floor. Minimum number of drops in the worst case.",
              answer: 14,
              explanation:
                "t drops cover 1 + t + t(t - 1)/2 floors: 13 gives 92, 14 gives 106. Drop from 14, then 27, 39, ... so that each break leaves the same worst case.",
            },
            {
              kind: "numeric",
              id: "quant-games-4-6",
              prompt:
                "Four people cross a bridge at night taking 1, 2, 5 and 10 minutes; at most two cross at once with the one torch, at the slower pace. Minimum total minutes.",
              answer: 17,
              explanation:
                "1 and 2 cross (2), 1 returns (1), 5 and 10 cross (10), 2 returns (2), 1 and 2 cross (2): 17. Escorting everyone with the fastest costs 19.",
            },
            {
              kind: "choice",
              id: "quant-games-4-7",
              prompt:
                "Two ropes each burn in 60 minutes but unevenly along their length. To measure 45 minutes, the key idea is?",
              options: [
                "A rope lit at both ends burns out in exactly 30 minutes whatever its density",
                "Cut each rope in half and burn the halves",
                "Burn both ropes from one end and stop at three quarters of the way",
                "Lighting one rope at both ends measures 15 minutes directly",
              ],
              answer: 0,
              explanation:
                "Light A at both ends and B at one end. When A dies (30 minutes), light B's other end: its remaining 30 minutes of rope burns in 15. Total 45.",
            },
            {
              kind: "match",
              id: "quant-games-4-8",
              prompt: "Match each puzzle to its key idea.",
              pairs: [
                ["100 lightbulbs", "Divisors pair up except for a square root"],
                ["Mutilated chessboard", "Colour invariant: 30 of one colour, 32 of the other"],
                ["Pirate game", "Backward induction, buy the cheapest votes"],
                ["Egg drop", "Decreasing gaps keep the worst case equal"],
                ["Bridge at night", "Send the two slowest across together"],
              ],
              explanation:
                "State the idea first; the number follows from it, and the interviewer can see you did not just memorise the answer.",
            },
            {
              kind: "truefalse",
              id: "quant-games-4-9",
              prompt:
                "In the five-pirate game (100 coins, majority with the proposer's casting vote), the proposer keeps 98 coins and gives 1 each to the third and fifth pirates.",
              answer: true,
              explanation:
                "Work back from two pirates: each round the proposer buys the pirates who would get nothing in the next round, at one coin each. 98, 0, 1, 0, 1.",
            },
            {
              kind: "classify",
              id: "quant-games-4-10",
              prompt: "Which key idea cracks each puzzle?",
              buckets: ["Invariant or parity", "Information per step"],
              items: [
                { text: "Mutilated chessboard", bucket: 0 },
                { text: "8 balls and a balance", bucket: 1 },
                { text: "100 coins, 10 heads, split blindfolded", bucket: 0 },
                { text: "Poisoned wine, 1,000 bottles", bucket: 1 },
              ],
              explanation:
                "Chessboard and coins rest on something that cannot change (colour count, the flip turning h heads into 10 - h). Balls and wine ask how many cases each test can separate.",
            },
          ],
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
          teach:
            "A bet that pays b to 1 (stake 1, win b) with win probability p has EV = pb - q per unit staked, q = 1 - p. It is fair when pb = q, that is b = q/p: fair odds for a 25% event are 3 to 1. Decimal odds d return d per unit staked including the stake, so implied probability = 1/d and profit per unit = d - 1; decimal 2.50 implies 40%, not 28.6% (that would be 2.5 to 1 fractional). Fractional a/b means d = 1 + a/b. American +150 means win 150 on a 100 stake (d = 2.50, implied 40%); -200 means stake 200 to win 100 (d = 1.50, implied 66.7%, a favourite). Two sides at 1.91 each imply 52.4% + 52.4% = 104.7%; the 4.7% excess is the bookmaker's overround, and betting a true 50% event at 1.91 has EV = 0.5 x 0.91 - 0.5 = -0.045 per unit.",
          keyPoints: [
            "EV per unit = pb - q; fair when b = q/p.",
            "Decimal odds d: implied probability 1/d. American -A is a favourite, implied A/(A + 100).",
            "Overround = sum of implied probabilities - 1; it is the bookmaker's margin.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "quant-betting-1-1",
              prompt: "The sum of a bookmaker's implied probabilities minus 1 is the ___.",
              options: ["overround", "edge", "spread", "Kelly fraction"],
              answer: 0,
              explanation:
                "Fair prices would sum to exactly 100%; the excess is the bookmaker's margin, also called the vig.",
            },
            {
              kind: "numeric",
              id: "quant-betting-1-2",
              prompt: "Implied probability of decimal odds 2.50, in %.",
              answer: 40,
              unit: "%",
              explanation:
                "1/2.5 = 0.40. The 2.50 includes the returned stake, so the profit is 1.5 to 1, not 2.5 to 1.",
            },
            {
              kind: "numeric",
              id: "quant-betting-1-3",
              prompt: "Fair odds for an event with probability 25%, expressed as b in 'b to 1'.",
              answer: 3,
              explanation: "b = q/p = 0.75/0.25 = 3. Check: 0.25 x 3 - 0.75 = 0.",
            },
            {
              kind: "choice",
              id: "quant-betting-1-4",
              prompt: "What does an American price of -200 mean?",
              options: [
                "A favourite: stake 200 to win 100, implied 66.7%",
                "A 2-to-1 underdog",
                "Implied probability 33.3%",
                "Decimal odds 3.00",
              ],
              answer: 0,
              explanation:
                "Negative American odds are favourites: implied A/(A + 100) = 200/300 = 66.7%, decimal 1.50.",
            },
            {
              kind: "numeric",
              id: "quant-betting-1-5",
              prompt:
                "A bet pays 3 to 1 and wins with probability 0.3. EV per unit staked, to two decimal places.",
              answer: 0.2,
              tolerance: 0.01,
              explanation: "pb - q = 0.3 x 3 - 0.7 = 0.9 - 0.7 = 0.20.",
            },
            {
              kind: "truefalse",
              id: "quant-betting-1-6",
              prompt:
                "Decimal odds of 2.50 mean you win 2.5 for every 1 staked, so the implied probability is 1/3.5 = 28.6%.",
              answer: false,
              explanation:
                "Decimal odds include the stake: you receive 2.5 in total, a profit of 1.5. Implied probability is 1/2.5 = 40%.",
            },
            {
              kind: "numeric",
              id: "quant-betting-1-7",
              prompt:
                "A bookmaker prices both sides of a coin flip at decimal 1.91. Overround, in %, to one decimal place.",
              answer: 4.7,
              tolerance: 0.1,
              unit: "%",
              explanation:
                "1/1.91 = 0.5236 per side; the two sum to 1.047, so the overround is 4.7%.",
            },
            {
              kind: "match",
              id: "quant-betting-1-8",
              prompt: "Match each price to its implied probability.",
              pairs: [
                ["Decimal 4.00", "25%"],
                ["Fractional 1/1 (evens)", "50%"],
                ["American +400", "20%"],
                ["American -150", "60%"],
              ],
              explanation: "1/4; 1/(1 + 1); 100/(400 + 100); 150/(150 + 100).",
            },
            {
              kind: "numeric",
              id: "quant-betting-1-9",
              prompt: "Mental arithmetic: 1/1.91, to three decimal places.",
              answer: 0.524,
              tolerance: 0.001,
              explanation:
                "1.91 x 0.52 = 0.993, and 1.91 x 0.524 = 1.001, so 0.5236 rounds to 0.524.",
            },
            {
              kind: "numeric",
              id: "quant-betting-1-10",
              prompt:
                "You bet 1 unit on a true 50% event at decimal 1.91. EV, to three decimal places (negative for a loss).",
              answer: -0.045,
              tolerance: 0.002,
              explanation:
                "Win 0.91 with probability 0.5, lose 1 with probability 0.5: 0.455 - 0.5 = -0.045.",
            },
          ],
        },
        {
          id: "quant-betting-2",
          title: "Kelly, variance and risk of ruin",
          teach:
            "EV says whether; variance and bankroll say how much. A unit bet at b to 1 has E[X^2] = p b^2 + q, so Var = p b^2 + q - (pb - q)^2. A 55% even-money bet: EV 0.10, Var 0.99, SD 0.995. Over n bets the edge grows like n and the noise like sqrt(n): after 100 bets mean 10, SD 9.95, P(behind) = P(Z < -1.0) = 16%; after 400, mean 40, SD 19.9, P(behind) = 2%. Kelly sizing maximises long-run growth: bet the fraction f = p - q/b of your bankroll, the edge divided by the odds, and nothing if pb <= q. A 60% coin at even money gives f = 0.2 and about 2% growth per bet; half Kelly keeps about three quarters of the growth at a quarter of the variance; roughly twice Kelly gives zero or negative growth. With fixed stakes and p > 1/2, ruin against the house has probability (q/p)^B for bankroll B: about 1.8% for p = 0.55, B = 20.",
          keyPoints: [
            "Edge grows like n, noise like sqrt(n): small edges need volume.",
            "Kelly: f = p - q/b. 60% at even money: 0.2. Over-betting destroys growth.",
            "Fixed stakes, p > 1/2: P(ruin) = (q/p)^bankroll.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "quant-betting-2-1",
              prompt: "The Kelly fraction is the bet's ___ divided by the odds b.",
              options: ["edge", "variance", "bankroll", "probability"],
              answer: 0,
              aside: "f = p - q/b = (pb - q)/b",
              explanation:
                "The edge pb - q over the odds b. Betting 'p of your bankroll' ignores the odds and is wrong except at even money.",
            },
            {
              kind: "numeric",
              id: "quant-betting-2-2",
              prompt:
                "A coin lands heads 60% of the time and pays even money. Kelly fraction of bankroll, to two decimal places.",
              answer: 0.2,
              tolerance: 0.01,
              explanation: "f = p - q/b = 0.6 - 0.4/1 = 0.2.",
            },
            {
              kind: "truefalse",
              id: "quant-betting-2-3",
              prompt:
                "Kelly says to bet a fraction p of your bankroll whenever the win probability p is above one half.",
              answer: false,
              explanation:
                "f = p - q/b depends on the odds. At even money with p = 0.55 the answer is 0.10, not 0.55.",
            },
            {
              kind: "choice",
              id: "quant-betting-2-4",
              prompt: "What happens to long-run growth if you bet about twice the Kelly fraction?",
              options: [
                "Roughly zero or slightly negative growth, with far more variance",
                "Growth doubles",
                "Growth is unchanged but variance doubles",
                "Growth is higher as long as the edge is positive",
              ],
              answer: 0,
              explanation:
                "Growth peaks at Kelly and falls on either side; at twice Kelly the 60% coin gives -0.25% per bet. Positive EV does not mean bet as much as possible.",
            },
            {
              kind: "numeric",
              id: "quant-betting-2-5",
              prompt:
                "A 55% even-money bet with a unit stake. Variance of the payoff, to two decimal places.",
              answer: 0.99,
              tolerance: 0.01,
              explanation: "E[X^2] = 0.55 x 1 + 0.45 x 1 = 1; EV = 0.10; Var = 1 - 0.01 = 0.99.",
            },
            {
              kind: "numeric",
              id: "quant-betting-2-6",
              prompt:
                "100 independent 55% even-money unit bets: mean profit 10, SD 9.95. P(you are behind after 100 bets), in %, to the nearest whole number.",
              answer: 16,
              tolerance: 1,
              unit: "%",
              aside: "P(Z < -1) = 0.16",
              explanation:
                "z = -10/9.95 = -1.0, so about 16%. After 400 bets the mean is 40 against SD 19.9 (z = -2), and P(behind) drops to 2%.",
            },
            {
              kind: "choice",
              id: "quant-betting-2-7",
              prompt: "Compared with full Kelly, betting half Kelly gives?",
              options: [
                "About three quarters of the growth with about a quarter of the variance",
                "Half the growth and half the variance",
                "The same growth with less variance",
                "Lower growth and higher variance",
              ],
              answer: 0,
              explanation:
                "Growth is a concave curve in f near the peak, so halving f loses only a quarter of the growth, while variance scales with f^2.",
            },
            {
              kind: "numeric",
              id: "quant-betting-2-8",
              prompt:
                "Mental arithmetic: a price rises 20% then falls 20%. Overall change in %, negative for a fall.",
              answer: -4,
              unit: "%",
              explanation:
                "1.2 x 0.8 = 0.96, a 4% loss. Successive percentage changes multiply; they do not cancel.",
            },
            {
              kind: "numeric",
              id: "quant-betting-2-9",
              prompt:
                "p = 0.55 even money, fixed unit stakes against unlimited funds, bankroll 20 units. P(ruin), in %, to one decimal place.",
              answer: 1.8,
              tolerance: 0.2,
              unit: "%",
              aside: "(q/p)^20 = 0.818^20 = e^(-4.01); e^(-4) = 0.0183",
              explanation:
                "About 1.8%. With a bankroll of 10 it would be e^(-2) = 13.5%: each extra 10 units multiplies the ruin risk by 0.135.",
            },
            {
              kind: "numeric",
              id: "quant-betting-2-10",
              prompt:
                "A bet wins 3 units with probability 0.3 and otherwise loses the 1 unit staked. Kelly fraction, to two decimal places.",
              answer: 0.07,
              tolerance: 0.01,
              explanation:
                "f = p - q/b = 0.3 - 0.7/3 = 0.3 - 0.233 = 0.067. Positive edge (0.9 - 0.7 = 0.2) but long odds mean a small stake.",
            },
          ],
        },
        {
          id: "quant-betting-3",
          title: "Making a market",
          teach:
            "A market maker quotes a bid (where they buy) and an ask or offer (where they sell); the counterparty 'hits the bid' or 'lifts the offer'. Spread = ask - bid, mid = (bid + ask)/2. Long: you own it and gain if it rises. Short: you have sold it and gain if it falls. In the game you quote on an unknown quantity such as the sum of two dice: centre on the expected value (7, SD 2.4), set a spread that matches your uncertainty, say 6 bid / 8 ask, and state a size. If an uninformed interviewer buys at 8 you expect +1 on that lot and are short one: skew up to 7 / 9 to attract a seller. Two buys in a row is a signal: skew more, widen, cut size. Quoting tight on what you barely know gets you picked off. After a reveal, fair value jumps at once: one die shown as 6 moves the two-dice value to 9.5.",
          keyPoints: [
            "Bid is where you buy, ask is where you sell; spread = ask - bid.",
            "Centre on expected value, width from uncertainty, and say your size.",
            "Traded against? Skew toward the flow, widen, cut size. A reveal moves fair value at once.",
          ],
          exercises: [
            {
              kind: "match",
              id: "quant-betting-3-1",
              prompt: "Match each market making term to its meaning.",
              pairs: [
                ["Bid", "Price at which the market maker buys"],
                ["Ask (offer)", "Price at which the market maker sells"],
                ["Spread", "Ask minus bid"],
                ["Short", "You have sold it and gain if it falls"],
                ["Skew", "Shift both quotes to attract offsetting flow"],
              ],
              explanation:
                "The counterparty hits your bid (you buy) or lifts your offer (you sell); the spread is your compensation for standing there.",
            },
            {
              kind: "numeric",
              id: "quant-betting-3-2",
              prompt: "You quote 6 bid / 8 ask on the sum of two dice. What is your mid?",
              answer: 7,
              explanation: "(6 + 8)/2 = 7, which is also the fair value E[sum].",
            },
            {
              kind: "numeric",
              id: "quant-betting-3-3",
              prompt:
                "Market 6 / 8 on the sum of two dice. A counterparty with no information buys one lot at 8. Your expected profit on that lot.",
              answer: 1,
              explanation:
                "You sold at 8 something worth 7 on average: 8 - 7 = +1. You are now short one lot.",
            },
            {
              kind: "choice",
              id: "quant-betting-3-4",
              prompt:
                "You have just sold one lot at 8 (market was 6 / 8) and are short. What do you do with your quotes?",
              options: [
                "Skew up to 7 / 9 so a seller is more likely to hit your bid",
                "Keep 6 / 8 so your average price stays good",
                "Lower the ask to 7 to sell more",
                "Pull both quotes and stop trading",
              ],
              answer: 0,
              explanation:
                "Short, you want to buy back: raise the bid toward fair value and the ask away from it. Standing still leaves a stale quote for an informed buyer.",
            },
            {
              kind: "truefalse",
              id: "quant-betting-3-5",
              prompt: "A market maker who starts flat and whose bid is hit is now long.",
              answer: true,
              explanation:
                "Hitting the bid means the counterparty sold to you at your bid price, so you bought and hold the position.",
            },
            {
              kind: "numeric",
              id: "quant-betting-3-6",
              prompt:
                "Two dice. One die is revealed as a 6. New fair value of the sum, to one decimal place.",
              answer: 9.5,
              tolerance: 0.01,
              explanation:
                "6 + E[other die] = 6 + 3.5 = 9.5. Fair value moves immediately and completely; the SD drops to 1.71, so the spread can narrow.",
            },
            {
              kind: "numeric",
              id: "quant-betting-3-7",
              prompt:
                "Market 6 / 8. The interviewer had already seen that one die is a 6 and buys at 8. Your expected P&L on that lot, to one decimal place (negative for a loss).",
              answer: -1.5,
              tolerance: 0.01,
              explanation:
                "You sold at 8 something now worth 9.5: 8 - 9.5 = -1.5. Being picked off is exactly this.",
            },
            {
              kind: "choice",
              id: "quant-betting-3-8",
              prompt:
                "The counterparty keeps buying from you, trade after trade, while your quotes stand still. What does that suggest and what do you do?",
              options: [
                "Adverse selection: they may be informed; skew toward the flow, widen, trade smaller",
                "Your quotes are too wide; tighten to win more flow",
                "Nothing; a run of buys is random",
                "Lower your ask so they fill faster",
              ],
              answer: 0,
              explanation:
                "Repeated one-directional flow against a static quote is the warning sign. A stale quote is a free option for the informed side.",
            },
            {
              kind: "numeric",
              id: "quant-betting-3-9",
              prompt:
                "You are asked to make a market on the sum of three dice. Where should you centre it, to one decimal place?",
              answer: 10.5,
              tolerance: 0.01,
              explanation:
                "E[sum] = 3 x 3.5 = 10.5, SD 2.96. An opening of 9.5 / 11.5 in one lot is reasonable.",
            },
            {
              kind: "order",
              id: "quant-betting-3-10",
              prompt: "Order one round of the market making game.",
              steps: [
                "Estimate fair value and its uncertainty",
                "Quote a bid and an ask around it, with a size",
                "The interviewer trades; note direction and size",
                "Skew, widen or cut size, and re-centre after any reveal",
              ],
              explanation:
                "Model first, calculate second, then react. The grade is on process: centring, width, reaction, and explaining it aloud.",
            },
          ],
        },
        {
          id: "quant-betting-4",
          title: "Adverse selection and arbitrage-free quotes",
          teach:
            "Why widen when unsure? Two-point model: V is 90 or 110 with equal probability. A fraction a of counterparties are informed (buy only if V = 110, sell only if V = 90); the rest trade at random. A buy raises P(V = 110) to (1 + a)/2, so the zero-profit ask is E[V | buy] = 100 + 10a, the bid is 100 - 10a and the spread is 20a: 95 / 105 for a = 0.5. Spread scales with the informed share and with the size of the uncertainty; quote tighter and you lose on average. Quotes on parts and a total must agree: with 3 / 4 on each of two dice, your bid on the total must not exceed 4 + 4 = 8 and your ask must not fall below 3 + 3 = 6, or the interviewer trades the legs against you for a riskless profit. Fermi markets want a structured estimate, a wide market in small size, and tightening as anchors arrive. State an inventory limit up front.",
          keyPoints: [
            "Two-point model: ask = 100 + 10a, bid = 100 - 10a, spread = 20a.",
            "Bid on a total <= sum of asks on parts; ask on a total >= sum of bids on parts.",
            "Fermi markets: reasoned estimate, wide and small, tighten as information arrives.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "quant-betting-4-1",
              prompt:
                "Losing money to counterparties who know more than you do is called ___ selection.",
              options: ["adverse", "natural", "inventory", "informed"],
              answer: 0,
              explanation:
                "Informed traders only trade when your quote is wrong for them, so the trades you get are biased against you.",
            },
            {
              kind: "numeric",
              id: "quant-betting-4-2",
              prompt:
                "Two-point model, V = 90 or 110 equally likely, informed share a = 0.25. Zero-profit ask price, to one decimal place.",
              answer: 102.5,
              tolerance: 0.01,
              explanation:
                "P(V = 110 | buy) = (1 + 0.25)/2 = 0.625; E[V | buy] = 90 + 20 x 0.625 = 102.5, or 100 + 10 x 0.25.",
            },
            {
              kind: "numeric",
              id: "quant-betting-4-3",
              prompt: "Same model with a = 0.5. Zero-profit spread.",
              answer: 10,
              explanation: "Spread = 20a = 10: quotes 95 / 105.",
            },
            {
              kind: "numeric",
              id: "quant-betting-4-4",
              prompt:
                "Same model with a = 0.4. P(V = 110 | the counterparty buys), to two decimal places.",
              answer: 0.7,
              tolerance: 0.01,
              explanation:
                "(1 + a)/2 = 1.4/2 = 0.70. Every buy is 40% surely informed and 60% a coin flip.",
            },
            {
              kind: "truefalse",
              id: "quant-betting-4-5",
              prompt:
                "In the two-point model, doubling the share of informed traders doubles the zero-profit spread.",
              answer: true,
              explanation:
                "Spread = 20a is linear in a. It is also linear in the gap between the two possible values.",
            },
            {
              kind: "numeric",
              id: "quant-betting-4-6",
              prompt:
                "You quote 3 / 4 on die A and 3 / 4 on die B. What is the highest bid you can show on A + B without being arbitraged?",
              answer: 8,
              explanation:
                "Bid on the total must not exceed the sum of your asks on the parts: 4 + 4 = 8. Any higher and they buy the parts from you and sell you the total.",
            },
            {
              kind: "choice",
              id: "quant-betting-4-7",
              prompt:
                "You quote 3 / 4 on each of two dice and a 9 bid on their total. What does a sharp interviewer do?",
              options: [
                "Buys both dice from you at 4 each and sells you the total at 9, locking in 1",
                "Nothing; the quotes are consistent",
                "Sells you both dice at 3 and buys the total at 9",
                "Buys the total at 9 and sells you the dice at 4",
              ],
              answer: 0,
              explanation:
                "They pay 8 for the parts and receive 9 for the total; the positions cancel and 1 is riskless profit. Keep bid(total) <= 8 and ask(total) >= 6.",
            },
            {
              kind: "classify",
              id: "quant-betting-4-8",
              prompt: "Good practice or classic error in the market making game?",
              buckets: ["Good practice", "Classic error"],
              items: [
                { text: "Quote tight to look confident", bucket: 1 },
                { text: "Widen when the counterparty keeps buying", bucket: 0 },
                { text: "Move the mid but not the width on informed flow", bucket: 1 },
                { text: "State a position limit before you start", bucket: 0 },
                { text: "Stay anchored to your first estimate after a reveal", bucket: 1 },
                { text: "Re-centre immediately after a reveal", bucket: 0 },
              ],
              explanation:
                "Width should match what you know; informed flow calls for width and size cuts as well as a skew; a reveal changes fair value at once.",
            },
            {
              kind: "choice",
              id: "quant-betting-4-9",
              prompt:
                "Asked to make a market on an unknown quantity (a Fermi question), which opening is best?",
              options: [
                "A reasoned point estimate, a wide market in small size, tightening as anchors arrive",
                "A tight market, to show confidence",
                "Refuse to quote until given data",
                "Quote only the side you feel sure about",
              ],
              answer: 0,
              explanation:
                "The width should match your real 90% interval; the interviewer checks that it does and that you move toward the trades.",
            },
            {
              kind: "numeric",
              id: "quant-betting-4-10",
              prompt:
                "Two-point model with V = 80 or 120 equally likely and informed share a = 0.3. Zero-profit ask price.",
              answer: 106,
              explanation:
                "P(V = 120 | buy) = (1 + 0.3)/2 = 0.65; E[V | buy] = 80 + 40 x 0.65 = 106. The gap of 40 doubles the sensitivity to a.",
            },
          ],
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
          teach:
            "The sample mean is x bar = (1/n) sum of x_i. The sample variance divides the squared deviations by n - 1, not n, because the deviations are measured from x bar, which is closer to the data than the true mean; dividing by n is biased low. The standard error of the mean is s/sqrt(n): four times the data halves the noise. A 95% confidence interval is x bar plus or minus 1.96 SE, read as a procedure: in 95% of repeated samples the interval covers the true mean; it is not 'a 95% chance the mean is in here'. For a proportion the SE is sqrt(p(1 - p)/n): a poll of 1,000 at 50% has SE 0.0158, a margin of about 3.1%. Trading example: 100 daily returns with SD 1% give SE 0.1%, so a mean of 0.05% a day is only 0.5 SE from zero; its annualised Sharpe is (0.0005/0.01) x sqrt(252) = 0.79.",
          keyPoints: [
            "Sample variance divides by n - 1.",
            "SE = s/sqrt(n); 95% CI = estimate plus or minus 1.96 SE.",
            "A CI is a statement about the procedure, not a probability for the parameter.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "quant-stats-1-1",
              prompt:
                "The sample variance divides the sum of squared deviations from the sample mean by ___.",
              options: ["n - 1", "n", "n + 1", "sqrt(n)"],
              answer: 0,
              explanation:
                "Bessel's correction. Deviations from x bar are a little too small on average, and n - 1 makes the estimate unbiased.",
            },
            {
              kind: "numeric",
              id: "quant-stats-1-2",
              prompt: "Data: 2, 4, 6, 8. Sample mean.",
              answer: 5,
              explanation: "(2 + 4 + 6 + 8)/4 = 20/4 = 5.",
            },
            {
              kind: "numeric",
              id: "quant-stats-1-3",
              prompt:
                "Data: 2, 4, 6, 8. Sample variance (dividing by n - 1), to two decimal places.",
              answer: 6.67,
              tolerance: 0.01,
              explanation:
                "Deviations -3, -1, 1, 3; squares 9 + 1 + 1 + 9 = 20; 20/3 = 6.67. Dividing by 4 would give 5, biased low.",
            },
            {
              kind: "choice",
              id: "quant-stats-1-4",
              prompt: "To halve the standard error of a mean, how much more data do you need?",
              options: [
                "Four times as much",
                "Twice as much",
                "sqrt(2) times as much",
                "Eight times as much",
              ],
              answer: 0,
              explanation: "SE falls with sqrt(n), so halving it needs n multiplied by 4.",
            },
            {
              kind: "truefalse",
              id: "quant-stats-1-5",
              prompt:
                "A 95% confidence interval of (3.1, 4.9) means there is a 95% probability that the true mean lies between 3.1 and 4.9.",
              answer: false,
              explanation:
                "The true mean is fixed; the interval is random. 95% of intervals built this way cover it. The probability statement belongs to the procedure, not to this interval.",
            },
            {
              kind: "numeric",
              id: "quant-stats-1-6",
              prompt:
                "A poll of 1,000 people finds 50% support. Standard error of the proportion, in %, to one decimal place.",
              answer: 1.6,
              tolerance: 0.1,
              unit: "%",
              explanation:
                "sqrt(0.5 x 0.5 / 1000) = sqrt(0.00025) = 0.0158, so 1.6%, and the 95% margin is about 3.1%.",
            },
            {
              kind: "numeric",
              id: "quant-stats-1-7",
              prompt:
                "Sample mean 10, sample SD 4, n = 64. Upper end of the 95% confidence interval, to two decimal places.",
              answer: 10.98,
              tolerance: 0.01,
              explanation: "SE = 4/8 = 0.5; 10 + 1.96 x 0.5 = 10.98.",
            },
            {
              kind: "numeric",
              id: "quant-stats-1-8",
              prompt:
                "A strategy returns 0.05% a day on average with daily SD 1%. Annualised Sharpe ratio (daily ratio times sqrt(252) = 15.87), to two decimal places.",
              answer: 0.79,
              tolerance: 0.01,
              explanation: "0.0005/0.01 = 0.05; 0.05 x 15.87 = 0.79.",
            },
            {
              kind: "classify",
              id: "quant-stats-1-9",
              prompt: "Does each change shrink the standard error of the mean?",
              buckets: ["Shrinks the SE", "Does not"],
              items: [
                { text: "Collect four times as much data", bucket: 0 },
                { text: "Report a 90% interval instead of 95%", bucket: 1 },
                { text: "Reduce the SD of each observation", bucket: 0 },
                { text: "Quote the mean to more decimal places", bucket: 1 },
              ],
              explanation:
                "SE = s/sqrt(n) only moves with s or n. A 90% interval is narrower but the SE is the same; decimal places are cosmetic.",
            },
            {
              kind: "numeric",
              id: "quant-stats-1-10",
              prompt:
                "400 daily returns, sample SD 2%, mean 0.1% a day. How many standard errors is the mean from zero?",
              answer: 1,
              tolerance: 0.01,
              explanation:
                "SE = 2%/sqrt(400) = 2%/20 = 0.1%; 0.1/0.1 = 1 SE. Not close to significant despite a good-looking return.",
            },
          ],
        },
        {
          id: "quant-stats-2",
          title: "Tests, regression and the overfitting trap",
          teach:
            "A test fixes a null H0 and computes a p-value: the probability of data at least this extreme if H0 were true, not the probability that H0 is true. Reject when p < alpha, usually 0.05. A Type I error rejects a true null (probability alpha); a Type II error fails to reject a false one (beta), and power = 1 - beta. Detecting a 55% coin at 95% confidence with 80% power takes about 600 flips, and the sample needed scales with 1/edge^2. Twenty independent tests at 0.05 on true nulls give P(at least one false positive) = 1 - 0.95^20 = 0.64: keeping the best of many backtests is that error. OLS fits y = alpha + beta x with beta = Sxy/Sxx and alpha = y bar - beta x bar; R^2 = rho^2, and an asset's market beta is this slope on market returns. A uniform Beta(1, 1) prior on a coin plus 7 heads in 10 flips gives posterior Beta(8, 4), mean 8/12.",
          keyPoints: [
            "p-value = P(data at least this extreme | H0). Type I = alpha, power = 1 - beta.",
            "Required sample scales with 1/edge^2; 20 tests at 5% give a 64% chance of a false positive.",
            "OLS slope = Sxy/Sxx; R^2 = rho^2. Beta(a, b) prior plus h heads, t tails gives Beta(a + h, b + t).",
          ],
          exercises: [
            {
              kind: "fill",
              id: "quant-stats-2-1",
              prompt: "Rejecting a null hypothesis that is actually true is a Type ___ error.",
              options: ["I", "II", "III", "zero"],
              answer: 0,
              explanation:
                "Type I is the false alarm, with probability alpha. Type II is the miss: failing to reject a false null.",
            },
            {
              kind: "truefalse",
              id: "quant-stats-2-2",
              prompt:
                "A p-value of 0.04 means there is a 4% chance that the null hypothesis is true.",
              answer: false,
              explanation:
                "It means data at least this extreme would arise 4% of the time if the null were true. P(H0 | data) needs a prior, which a p-value does not have.",
            },
            {
              kind: "numeric",
              id: "quant-stats-2-3",
              prompt: "A coin shows 60 heads in 100 flips. z-score under the null of a fair coin.",
              answer: 2,
              explanation:
                "Mean 50, SD sqrt(100 x 0.25) = 5: z = (60 - 50)/5 = 2.0. Two-sided p is about 0.05, so borderline, not decisive.",
            },
            {
              kind: "choice",
              id: "quant-stats-2-4",
              prompt: "A test fails to reject H0 at the 5% level. What can you conclude?",
              options: [
                "The data are not strong enough to reject H0; it may still be false",
                "H0 is true",
                "H1 is true with probability 95%",
                "The test had no power",
              ],
              answer: 0,
              explanation:
                "Absence of evidence is not evidence of absence. With a small sample the power may be low, so a real effect goes undetected.",
            },
            {
              kind: "numeric",
              id: "quant-stats-2-5",
              prompt:
                "You run 20 independent tests at alpha = 0.05 and every null is true. P(at least one false positive), to two decimal places.",
              answer: 0.64,
              tolerance: 0.01,
              explanation:
                "1 - 0.95^20 = 1 - 0.358 = 0.64. Testing many strategies and keeping the best has the same problem.",
            },
            {
              kind: "numeric",
              id: "quant-stats-2-6",
              prompt:
                "OLS on x = 1, 2, 3, 4, 5 and y = 2, 4, 5, 4, 5: Sxx = 10, Sxy = 6. Slope beta, to two decimal places.",
              answer: 0.6,
              tolerance: 0.01,
              explanation: "beta = Sxy/Sxx = 6/10 = 0.6.",
            },
            {
              kind: "numeric",
              id: "quant-stats-2-7",
              prompt:
                "The correlation between x and y is 0.7746. R^2 of the simple regression of y on x, to two decimal places.",
              answer: 0.6,
              tolerance: 0.01,
              explanation:
                "In simple regression R^2 = rho^2 = 0.7746^2 = 0.60. R^2 is not rho itself.",
            },
            {
              kind: "match",
              id: "quant-stats-2-8",
              prompt: "Match each term to its meaning.",
              pairs: [
                ["p-value", "P(data at least this extreme | H0 true)"],
                ["Power", "P(reject H0 | H0 false)"],
                ["Type II error", "Failing to reject a false null"],
                ["alpha", "P(reject H0 | H0 true)"],
                ["Market beta", "Cov(asset, market) / Var(market)"],
              ],
              explanation:
                "Power is 1 - beta where beta is the Type II rate; alpha is the Type I rate; beta in finance is the OLS slope on market returns.",
            },
            {
              kind: "choice",
              id: "quant-stats-2-9",
              prompt:
                "About 600 flips detect a 55% coin at 95% confidence with 80% power. Roughly how many flips does a 51% coin need?",
              options: ["About 15,000", "About 3,000", "About 1,200", "About 600"],
              answer: 0,
              explanation:
                "The edge falls from 5% to 1%, a factor of 5, and the required n scales with 1/edge^2: 25 x 600 = 15,000. Small edges need large samples.",
            },
            {
              kind: "numeric",
              id: "quant-stats-2-10",
              prompt:
                "A coin has a uniform Beta(1, 1) prior. You see 7 heads and 3 tails. Posterior mean of P(heads), to two decimal places.",
              answer: 0.67,
              tolerance: 0.01,
              aside:
                "Beta(a, b) prior + h heads, t tails = Beta(a + h, b + t), mean (a + h)/(a + b + h + t)",
              explanation:
                "Posterior Beta(8, 4), mean 8/12 = 0.667. The sample frequency 0.7 is pulled toward 0.5 by the prior; a Beta(10, 10) prior would give 17/30 = 0.57.",
            },
            {
              kind: "choice",
              id: "quant-stats-2-11",
              prompt:
                "A strategy's backtest Sharpe is 3.0 but out of sample it is 0.2. The most likely explanation?",
              options: [
                "Overfitting: the model fit noise in the backtest data",
                "Too much regularisation",
                "The sample variance used n instead of n - 1",
                "The model was not flexible enough",
              ],
              answer: 0,
              explanation:
                "A flexible model has low bias and high variance; it fits the training noise and generalises badly. Cures: more data, simpler models, regularisation, honest held-out tests.",
            },
          ],
        },
        {
          id: "quant-stats-3",
          title: "Options: payoffs, parity and replication",
          teach:
            "A call pays max(S_T - K, 0) at expiry, a put max(K - S_T, 0), and a straddle (call plus put at one strike) |S_T - K|. Before expiry a call is worth more than S - K: time value. Put-call parity (European, no dividends): C - P = S - K e^(-rT), because a long call plus a short put pays S_T - K, the same as owning the stock and borrowing K e^(-rT). With S = 100, K = 95, r = 0 and C = 10, P = 10 - 100 + 95 = 5; a violation is an arbitrage. Both calls and puts rise with volatility: the payoff is convex, so more dispersion raises the expectation (Jensen). One-step binomial, r = 0: S = 100 goes to 120 or 80 and a K = 100 call pays 20 or 0. Replicate with D shares and B cash: 120D + B = 20, 80D + B = 0, so D = 0.5, B = -40, cost 50 - 40 = 10. The real up-probability never appears: the hedge removes the risk.",
          keyPoints: [
            "Call: max(S - K, 0). Put: max(K - S, 0). Straddle: |S - K|.",
            "Parity: C - P = S - K e^(-rT). Both calls and puts rise with volatility.",
            "Binomial price = cost of the replicating portfolio; real-world probabilities drop out.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "quant-stats-3-1",
              prompt: "The relation C - P = S - K e^(-rT) for European options is called ___.",
              options: [
                "put-call parity",
                "the Black-Scholes formula",
                "Jensen's inequality",
                "the binomial formula",
              ],
              answer: 0,
              explanation:
                "Call minus put replicates a forward on the stock; the two sides must cost the same or there is an arbitrage.",
            },
            {
              kind: "numeric",
              id: "quant-stats-3-2",
              prompt: "A call with strike 100 expires with the stock at 115. Payoff.",
              answer: 15,
              explanation: "max(115 - 100, 0) = 15.",
            },
            {
              kind: "numeric",
              id: "quant-stats-3-3",
              prompt:
                "S = 100, K = 95, r = 0, one year. The call trades at 10. Put price by parity.",
              answer: 5,
              explanation: "P = C - S + K = 10 - 100 + 95 = 5.",
            },
            {
              kind: "choice",
              id: "quant-stats-3-4",
              prompt: "Volatility rises with everything else unchanged. Effect on option prices?",
              options: [
                "Both calls and puts become more valuable",
                "Calls rise, puts fall",
                "Both fall",
                "No change, because the expected stock price is unchanged",
              ],
              answer: 0,
              explanation:
                "Both payoffs are convex: more dispersion makes the big outcomes bigger while the floor at zero stays. Jensen's inequality, not a view on direction.",
            },
            {
              kind: "truefalse",
              id: "quant-stats-3-5",
              prompt:
                "A one-year call with strike 110 on a stock trading at 100 is worth zero, because S - K is negative.",
              answer: false,
              explanation:
                "The stock may rise above 110 within the year, so the call has time value. Only at expiry does the value fall to max(S - K, 0).",
            },
            {
              kind: "numeric",
              id: "quant-stats-3-6",
              prompt:
                "One-step binomial, r = 0: S = 100 moves to 120 or 80, call strike 100. Number of shares in the replicating portfolio (the delta), to two decimal places.",
              answer: 0.5,
              tolerance: 0.01,
              explanation:
                "Subtract the two state equations: 40D = 20 - 0, so D = 0.5. Delta is the payoff range over the price range.",
            },
            {
              kind: "numeric",
              id: "quant-stats-3-7",
              prompt: "Same tree (120 or 80, K = 100, r = 0). Price of the call.",
              answer: 10,
              explanation:
                "D = 0.5 and B = -40 (borrow 40). Cost today 100 x 0.5 - 40 = 10. Risk-neutral check: q = 0.5, 0.5 x 20 = 10.",
            },
            {
              kind: "choice",
              id: "quant-stats-3-8",
              prompt:
                "In the same tree, the interviewer says the stock actually goes up 90% of the time. The call price is?",
              options: ["Still 10", "18", "Between 10 and 18", "Cannot be determined"],
              answer: 0,
              explanation:
                "The replicating portfolio matches the payoff in both states whatever their probabilities, so any other price is an arbitrage. 0.9 x 20 = 18 is the trap.",
            },
            {
              kind: "numeric",
              id: "quant-stats-3-9",
              prompt: "A straddle with strike 100 expires with the stock at 92. Payoff.",
              answer: 8,
              explanation: "|92 - 100| = 8: the put pays 8, the call pays 0.",
            },
            {
              kind: "order",
              id: "quant-stats-3-10",
              prompt: "Order the replication argument for the one-step binomial call.",
              steps: [
                "Write the call payoff in each state: 20 up, 0 down",
                "Solve 120D + B = 20 and 80D + B = 0 for D and B",
                "Price today = 100D + B = 50 - 40 = 10",
                "Any other price is an arbitrage against the replicating portfolio",
              ],
              explanation:
                "Payoffs, hedge, cost, no-arbitrage. The up-move probability is never used.",
            },
            {
              kind: "numeric",
              id: "quant-stats-3-11",
              prompt:
                "Same tree (120 or 80, K = 100) but a one-period simple rate of 5%. Call price, to two decimal places.",
              answer: 11.9,
              tolerance: 0.02,
              aside: "q = (1 + r - d)/(u - d); C = q x 20 / (1 + r)",
              explanation:
                "q = (1.05 - 0.8)/(1.2 - 0.8) = 0.625; C = 0.625 x 20 / 1.05 = 12.5/1.05 = 11.90. Replication agrees: D = 0.5, B = -38.10, cost 11.90.",
            },
          ],
        },
        {
          id: "quant-stats-4",
          title: "Options: Greeks and volatility",
          teach:
            "Delta = dC/dS is the hedge ratio: a call's delta lies between 0 and 1, a put's between -1 and 0, put delta = call delta - 1, and an at-the-money call is about 0.5. Having sold 100 ATM calls on 100 shares each, hold about 5,000 shares. Gamma is how fast delta moves; long options are long gamma, so re-hedging buys low and sells high, paid for by theta (time decay); the short side has the mirror image. Vega is sensitivity to implied volatility, positive for long options, largest at the money and long dated. Black-Scholes inputs: S, K, T, r, sigma and dividend yield; only sigma is unobserved, so options are quoted in implied vol, the sigma that matches the market price, while realised vol is the past sample SD of returns, annualised by sqrt(252). Rules of thumb: ATM call about 0.4 S sigma sqrt(T), straddle about 0.8 S sigma sqrt(T), and annual vol / 16 is daily vol.",
          keyPoints: [
            "Delta is the hedge ratio; put delta = call delta - 1; ATM call about 0.5.",
            "Long options: long gamma, long vega, pay theta.",
            "ATM call about 0.4 S sigma sqrt(T); daily vol = annual vol / 16.",
          ],
          exercises: [
            {
              kind: "fill",
              id: "quant-stats-4-1",
              prompt:
                "The sensitivity of an option's price to a small move in the underlying is its ___.",
              options: ["delta", "gamma", "vega", "theta"],
              answer: 0,
              explanation:
                "Delta = dC/dS, the number of shares that hedges one option. Gamma is delta's own sensitivity.",
            },
            {
              kind: "numeric",
              id: "quant-stats-4-2",
              prompt:
                "A call has delta 0.6. Delta of the put with the same strike and expiry (negative).",
              answer: -0.4,
              tolerance: 0.01,
              explanation:
                "Put delta = call delta - 1 = 0.6 - 1 = -0.4, from differentiating put-call parity.",
            },
            {
              kind: "numeric",
              id: "quant-stats-4-3",
              prompt:
                "You have sold 100 at-the-money calls (delta 0.5), each on 100 shares. How many shares do you hold to be delta neutral?",
              answer: 5000,
              explanation:
                "100 contracts x 100 shares x 0.5 = 5,000 shares long against the short calls.",
            },
            {
              kind: "choice",
              id: "quant-stats-4-4",
              prompt: "What does being long gamma mean in practice?",
              options: [
                "Delta rises as the stock rises, so re-hedging buys low and sells high",
                "You collect time decay every day",
                "Your delta never changes",
                "You lose when realised moves exceed what you paid for",
              ],
              answer: 0,
              explanation:
                "Long gamma profits when realised volatility exceeds implied, and pays theta for the privilege. The short side has the mirror image.",
            },
            {
              kind: "numeric",
              id: "quant-stats-4-5",
              prompt:
                "At-the-money call, S = 100, sigma = 20%, T = 1 year, r = 0. Approximate value by the 0.4 S sigma sqrt(T) rule.",
              answer: 8,
              tolerance: 0.01,
              explanation: "0.4 x 100 x 0.2 x 1 = 8. The exact Black-Scholes value is 7.96.",
            },
            {
              kind: "numeric",
              id: "quant-stats-4-6",
              prompt: "Annual volatility is 32%. Daily volatility by the 16 rule, in %.",
              answer: 2,
              tolerance: 0.01,
              unit: "%",
              explanation: "Divide by sqrt(252), about 16: 32/16 = 2% a day.",
            },
            {
              kind: "match",
              id: "quant-stats-4-7",
              prompt: "Match each Greek to what it measures.",
              pairs: [
                ["Delta", "Hedge ratio, dC/dS"],
                ["Gamma", "Rate of change of delta"],
                ["Theta", "Time decay, negative for long options"],
                ["Vega", "Sensitivity to implied volatility"],
              ],
              explanation:
                "Delta hedges, gamma is the curvature that makes the hedge drift, theta is what you pay for gamma, vega is the vol exposure.",
            },
            {
              kind: "truefalse",
              id: "quant-stats-4-8",
              prompt:
                "Implied volatility is the volatility the stock actually showed over the past month.",
              answer: false,
              explanation:
                "That is realised volatility. Implied vol is the sigma that makes the model price match the market price: forward looking, what the market charges.",
            },
            {
              kind: "numeric",
              id: "quant-stats-4-9",
              prompt:
                "Straddle approximation 0.8 S sigma sqrt(T): S = 50, sigma = 40%, T = 0.25 years. Value, to one decimal place.",
              answer: 8,
              tolerance: 0.05,
              explanation:
                "0.8 x 50 x 0.4 x sqrt(0.25) = 0.8 x 50 x 0.4 x 0.5 = 8.0, the expected absolute move.",
            },
            {
              kind: "classify",
              id: "quant-stats-4-10",
              prompt: "Which Black-Scholes inputs can you read directly off a screen?",
              buckets: ["Observable", "Not observable"],
              items: [
                { text: "Spot price S", bucket: 0 },
                { text: "Strike K", bucket: 0 },
                { text: "Time to expiry T", bucket: 0 },
                { text: "Volatility sigma", bucket: 1 },
                { text: "Risk-free rate r", bucket: 0 },
              ],
              explanation:
                "Only sigma is not observable, which is why option prices are quoted as implied volatilities.",
            },
          ],
        },
        {
          id: "quant-stats-5",
          title: "Mixed review: the interview round",
          teach:
            "Interviewers open with a dice or coin expectation, push into conditional probability, then switch to a bet or a market. Jane Street says the loop feels like a conversation: state the method, compute, sanity check, and correct yourself out loud. The habits from this track: for 'at least one', use the complement; for an expected count, indicators; for 'given that', shrink the sample space and ask how the information was obtained; for a waiting time, first-step analysis or the overlap rule; for a bet, EV first, then variance, bankroll and Kelly; for a market, centre on fair value, set width from uncertainty, and move when traded against. Say the number, then say why it could be wrong. This lesson mixes the whole track in the shape the questions are actually asked.",
          keyPoints: [
            "Method, number, sanity check, out loud.",
            "Complement, indicators, condition, first-step, EV then variance, fair value then width.",
            "Ask how the information was obtained before you answer a conditional question.",
          ],
          exercises: [
            {
              kind: "numeric",
              id: "quant-stats-5-1",
              prompt: "Expected value of the sum of two fair dice.",
              answer: 7,
              explanation: "3.5 + 3.5 = 7, by linearity.",
            },
            {
              kind: "numeric",
              id: "quant-stats-5-2",
              prompt:
                "Two dice. Given that at least one die shows a 6, P(the sum is 7), as a number out of 11.",
              answer: 2,
              explanation:
                "11 outcomes contain a 6; only (6,1) and (1,6) sum to 7. The 1/6 answer belongs to 'the first die is a 6'.",
            },
            {
              kind: "choice",
              id: "quant-stats-5-3",
              prompt:
                "A disease has prevalence 1%; the test has sensitivity 99% and a 5% false positive rate. P(disease | positive)?",
              options: ["About 17%", "99%", "95%", "50%"],
              answer: 0,
              explanation:
                "Per 10,000: 99 true positives against 495 false positives, 99/594 = 1/6. The base rate dominates.",
            },
            {
              kind: "numeric",
              id: "quant-stats-5-4",
              prompt:
                "Roll a die; keep it or roll once more and take the second roll. Value under the best strategy, to two decimal places.",
              answer: 4.25,
              tolerance: 0.01,
              explanation: "Keep 4, 5, 6; otherwise take the 3.5 re-roll: 2.5 + 1.75 = 4.25.",
            },
            {
              kind: "numeric",
              id: "quant-stats-5-5",
              prompt:
                "A coin lands heads 55% of the time and pays even money. Kelly fraction, to two decimal places.",
              answer: 0.1,
              tolerance: 0.01,
              explanation: "f = p - q/b = 0.55 - 0.45 = 0.10 of bankroll per bet.",
            },
            {
              kind: "choice",
              id: "quant-stats-5-6",
              prompt:
                "You quote 6 / 8 on the sum of two dice and the interviewer buys at 8 twice in a row. Best response?",
              options: [
                "Skew up and widen, cut size, and suspect the buyer knows something",
                "Keep 6 / 8 so your average sale price stays good",
                "Lower the ask to 7 to sell a third lot",
                "Tighten to 7 / 8 to win the flow",
              ],
              answer: 0,
              explanation:
                "Two buys into a static quote is the adverse selection signal. You are short two lots of something that may be worth more than 8.",
            },
            {
              kind: "numeric",
              id: "quant-stats-5-7",
              prompt:
                "Expected number of rolls of a fair die until all six faces have appeared, to one decimal place.",
              answer: 14.7,
              tolerance: 0.1,
              explanation: "6/6 + 6/5 + 6/4 + 6/3 + 6/2 + 6/1 = 14.7.",
            },
            {
              kind: "truefalse",
              id: "quant-stats-5-8",
              prompt: "E[X + Y] = E[X] + E[Y] holds even when X and Y are dependent.",
              answer: true,
              explanation:
                "Linearity of expectation never needs independence, which is why indicator arguments work for overlapping events.",
            },
            {
              kind: "numeric",
              id: "quant-stats-5-9",
              prompt:
                "Fair game, 1-unit bets, you have 30 and the opponent 70. P(you reach 100 before going broke), to two decimal places.",
              answer: 0.3,
              tolerance: 0.01,
              explanation: "i/N = 30/100 = 0.30 by optional stopping.",
            },
            {
              kind: "match",
              id: "quant-stats-5-10",
              prompt: "Match each question to the tool that answers it.",
              pairs: [
                ["At least one 6 in four rolls", "Complement: 1 - (5/6)^4"],
                ["Expected fixed points of a shuffle", "Indicators and linearity"],
                ["Flips until HTH", "Overlap rule: 2 + 8"],
                ["Size a 60% even-money bet", "Kelly: p - q/b"],
                ["Why calls and puts both rise with vol", "Convexity (Jensen)"],
              ],
              explanation:
                "Naming the tool before computing is most of what the interviewer is listening for.",
            },
            {
              kind: "numeric",
              id: "quant-stats-5-11",
              prompt:
                "One-step binomial, r = 0: the stock goes from 100 to 120 or 80. Price of a call with strike 100.",
              answer: 10,
              explanation:
                "Replicate with 0.5 shares and -40 cash: 50 - 40 = 10. The real up-probability is irrelevant.",
            },
            {
              kind: "numeric",
              id: "quant-stats-5-12",
              prompt:
                "Roll a die. A first-roll 6 pays 12; any other first roll pays its face, or you may roll again once and take the second roll's face value (a second-roll 6 pays 6). Fair value under optimal play, to two decimal places.",
              answer: 5.25,
              tolerance: 0.01,
              explanation:
                "The re-roll pays plain faces, so it is worth 3.5: keep a 4 or 5 and re-roll 1, 2, 3. (12 + 4 + 5)/6 + (3/6)(3.5) = 3.5 + 1.75 = 5.25.",
            },
          ],
        },
      ],
    },
  ],
};
