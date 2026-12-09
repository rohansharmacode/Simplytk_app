import {
  admissionsSetMinutes,
  buildAdmissionsSet,
  buildStudyPlan,
  filterQuestions,
  formatClock,
  allAdmissionsBanks,
  markAdmissionsSet,
  parseAdmissionsProgress,
  recordAdmissionsAnswer,
  STARTER_CHECK_QUESTIONS,
  summariseTopics,
  topicStatus,
  type AdmissionsProgress,
} from "@/lib/admissions/practice";
import {
  ADMISSIONS_MODULES,
  admissionsModule,
  type AdmissionsQuestion,
} from "@/lib/admissions/types";
import { ADMISSIONS_TESTS } from "@/lib/universities/imperial";

const banks = allAdmissionsBanks();

describe("the ESAT and TMUA question banks", () => {
  it("gives every question a unique id with its module's prefix", () => {
    const seen = new Set<string>();
    for (const module of ADMISSIONS_MODULES) {
      for (const question of banks[module.id]) {
        expect(question.id).toMatch(new RegExp(`^${module.idPrefix}-\\d{3}$`));
        expect(seen.has(question.id)).toBe(false);
        seen.add(question.id);
      }
    }
  });

  it("holds every question to the shape the pages rely on", () => {
    for (const module of ADMISSIONS_MODULES) {
      for (const question of banks[module.id]) {
        expect(module.topics).toContain(question.topic);
        expect([1, 2, 3, 4, 5]).toContain(question.difficulty);
        expect(question.stem.trim().length).toBeGreaterThan(15);
        expect(question.options.length).toBeGreaterThanOrEqual(4);
        expect(question.options.length).toBeLessThanOrEqual(8);
        expect(new Set(question.options.map((option) => option.trim())).size).toBe(
          question.options.length,
        );
        expect(Number.isInteger(question.answer)).toBe(true);
        expect(question.answer).toBeGreaterThanOrEqual(0);
        expect(question.answer).toBeLessThan(question.options.length);
        expect(question.solution.length).toBeGreaterThanOrEqual(2);
        for (const step of question.solution) expect(step.trim()).not.toBe("");
      }
    }
  });

  it("covers every topic, with enough questions for a paper-length set", () => {
    for (const module of ADMISSIONS_MODULES) {
      const bank = banks[module.id];
      expect(bank.length).toBeGreaterThanOrEqual(module.paperQuestions);
      for (const topic of module.topics) {
        const count = bank.filter((question) => question.topic === topic).length;
        expect(count).toBeGreaterThanOrEqual(3);
      }
      expect(
        bank.filter((question) => question.difficulty === 5).length).toBeGreaterThanOrEqual(5);
    }
  });

  it("does not let the right answer sit in one place", () => {
    for (const module of ADMISSIONS_MODULES) {
      const bank = banks[module.id];
      const counts = new Map<number, number>();
      for (const question of bank)
        counts.set(question.answer, (counts.get(question.answer) ?? 0) + 1);
      expect(Math.max(...counts.values()) / bank.length).toBeLessThanOrEqual(0.4);
    }
  });

  // docs/universities.md: nothing is presented as a real test question, and
  // the questions are plain text with no markup the page would print raw.
  it("never claims to be a real question and carries no markup", () => {
    for (const module of ADMISSIONS_MODULES) {
      for (const question of banks[module.id]) {
        const text = [question.stem, ...question.options, ...question.solution].join("\n");
        expect(text).not.toMatch(/past paper|real question|UAT-UK|specimen/i);
        expect(text).not.toMatch(/\\frac|\\sqrt|\$\$|\*\*|<\/?[a-z]+>/);
        expect(text).not.toMatch(/the diagram|shown in the figure/i);
      }
    }
  });

  it("matches the paper lengths the facts file gives for each test", () => {
    const papers = ADMISSIONS_TESTS.flatMap((test) => test.papers);
    for (const module of ADMISSIONS_MODULES) {
      const paper = papers.find((entry) => entry.name.startsWith(module.name));
      expect(paper).toBeDefined();
      expect(paper?.questions).toBe(module.paperQuestions);
      expect(paper?.minutes).toBe(module.paperMinutes);
    }
  });
});

describe("building and marking a set", () => {
  const module = admissionsModule("esat_maths1");
  const bank = banks.esat_maths1;

  it("builds the same set from the same seed, and a different one from another", () => {
    const ids = (seed: number) =>
      buildAdmissionsSet(module, bank, "paper", seed).map((question) => question.id);
    expect(ids(7)).toEqual(ids(7));
    expect(ids(7)).not.toEqual(ids(8));
  });

  it("sizes each kind of set and never repeats a question", () => {
    const check = buildAdmissionsSet(module, bank, "check", 1);
    const paper = buildAdmissionsSet(module, bank, "paper", 1);
    const hardest = buildAdmissionsSet(module, bank, "hardest", 1);
    expect(check).toHaveLength(STARTER_CHECK_QUESTIONS);
    expect(paper).toHaveLength(module.paperQuestions);
    expect(hardest.every((question) => question.difficulty === 5)).toBe(true);
    for (const set of [check, paper, hardest]) {
      expect(new Set(set.map((question) => question.id)).size).toBe(set.length);
    }
  });

  it("touches every topic in a starter check", () => {
    for (const entry of ADMISSIONS_MODULES) {
      const set = buildAdmissionsSet(entry, banks[entry.id], "check", 3);
      const topics = new Set(set.map((question) => question.topic));
      expect(topics.size).toBe(Math.min(entry.topics.length, STARTER_CHECK_QUESTIONS));
    }
  });

  it("times a set at the paper's pace", () => {
    expect(admissionsSetMinutes(module, 27)).toBe(40);
    expect(admissionsSetMinutes(module, 10)).toBe(15);
    expect(admissionsSetMinutes(admissionsModule("tmua_paper1"), 20)).toBe(75);
    expect(admissionsSetMinutes(admissionsModule("tmua_paper1"), 10)).toBe(38);
    expect(admissionsSetMinutes(module, 1)).toBe(5);
  });

  it("marks right, wrong and blank, by topic", () => {
    const set = buildAdmissionsSet(module, bank, "check", 5);
    const answers = set.map((question, index) =>
      index === 0
        ? null
        : index === 1
          ? (question.answer + 1) % question.options.length
          : question.answer,
    );
    const mark = markAdmissionsSet(module, set, answers);
    expect(mark.total).toBe(10);
    expect(mark.answered).toBe(9);
    expect(mark.correct).toBe(8);
    expect(mark.byTopic.reduce((sum, topic) => sum + topic.total, 0)).toBe(10);
    expect(mark.byTopic.reduce((sum, topic) => sum + topic.correct, 0)).toBe(8);
  });

  it("formats the clock", () => {
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(65)).toBe("1:05");
    expect(formatClock(75 * 60)).toBe("1:15:00");
    expect(formatClock(-4)).toBe("0:00");
  });
});

describe("progress and the study plan", () => {
  const module = admissionsModule("esat_maths1");
  const bank = banks.esat_maths1;
  const inTopic = (topic: string): AdmissionsQuestion[] =>
    bank.filter((question) => question.topic === topic);

  it("counts attempts and keeps only the latest result", () => {
    let progress: AdmissionsProgress = {};
    progress = recordAdmissionsAnswer(progress, "EM1-001", false, 1);
    progress = recordAdmissionsAnswer(progress, "EM1-001", true, 2);
    expect(progress["EM1-001"]).toEqual({ attempts: 2, correct: 1, lastCorrect: true, at: 2 });
  });

  it("survives whatever is in storage", () => {
    expect(parseAdmissionsProgress(null)).toEqual({});
    expect(parseAdmissionsProgress("not json")).toEqual({});
    expect(parseAdmissionsProgress("[1,2]")).toEqual({});
    expect(
      parseAdmissionsProgress(
        JSON.stringify({
          good: { attempts: 1, correct: 1, lastCorrect: true, at: 5 },
          bad: { attempts: 1, correct: 4, lastCorrect: true, at: 5 },
          worse: "x",
        }),
      )).toEqual({ good: { attempts: 1, correct: 1, lastCorrect: true, at: 5 } });
  });

  it("grades a topic from what was tried", () => {
    expect(topicStatus(6, 0, 0)).toBe("new");
    expect(topicStatus(6, 4, 1)).toBe("weak");
    expect(topicStatus(6, 4, 2)).toBe("building");
    expect(topicStatus(6, 2, 2)).toBe("building");
    expect(topicStatus(6, 5, 4)).toBe("secure");
    expect(topicStatus(2, 2, 2)).toBe("secure");
  });

  it("puts weak topics first and secure ones last", () => {
    let progress: AdmissionsProgress = {};
    for (const question of inTopic("Algebra").slice(0, 3)) {
      progress = recordAdmissionsAnswer(progress, question.id, false, 1);
    }
    for (const question of inTopic("Number").slice(0, 4)) {
      progress = recordAdmissionsAnswer(progress, question.id, true, 1);
    }
    const [first, second] = inTopic("Geometry");
    progress = recordAdmissionsAnswer(progress, first.id, true, 1);
    progress = recordAdmissionsAnswer(progress, second.id, false, 1);

    const plan = buildStudyPlan(summariseTopics(module, bank, progress));
    expect(plan[0]).toMatchObject({ topic: "Algebra", status: "weak" });
    expect(plan[1]).toMatchObject({ topic: "Geometry", status: "building" });
    expect(plan.at(-1)).toMatchObject({ topic: "Number", status: "secure" });
    expect(plan).toHaveLength(module.topics.length);
    for (const step of plan) expect(step.action).not.toBe("");
  });

  it("filters by topic, difficulty and what was got wrong", () => {
    const [first, second] = inTopic("Algebra");
    let progress: AdmissionsProgress = {};
    progress = recordAdmissionsAnswer(progress, first.id, false, 1);
    progress = recordAdmissionsAnswer(progress, second.id, true, 1);
    expect(
      filterQuestions(bank, progress, { topic: "Algebra", show: "wrong" }).map((q) => q.id)).toEqual([first.id]);
    expect(filterQuestions(bank, progress, { topic: "Algebra", show: "new" })).toHaveLength(
      inTopic("Algebra").length - 2,
    );
    expect(
      filterQuestions(bank, progress, { difficulty: 5 }).every((q) => q.difficulty === 5)).toBe(true);
  });
});

// docs/universities.md, "Rules the section keeps": the practice pages never
// predict a score, never call a set a mock paper, and say they are independent.
