import { makeStarterCode } from "../../lib/starterCode.js";
import { BASICS } from "./basics.js";
import { CORE } from "./core.js";

/** The interview sheet: topics in learning order, easiest problems of each topic first. */
const BASICS_BY_TOPIC = {
  "Arrays": ["two-sum", "contains-duplicate", "best-time-to-buy-and-sell-stock", "move-zeroes", "remove-duplicates-from-sorted-array", "maximum-subarray"],
  "Strings": ["reverse-string"],
  "Stack": ["valid-parentheses"],
  "Binary Search": ["binary-search"],
  "Linked Lists": ["reverse-linked-list", "merge-two-sorted-lists", "linked-list-cycle"],
  "Maths and Bits": ["fizz-buzz", "palindrome-number", "single-number"],
};
const LEVEL = { Easy: 0, Medium: 1, Hard: 2 };

const parseSignature = (text) => {
  const [, functionName, params, returnType] = text.match(/^(\w+)\((.*)\): (.+)$/);
  const parameters = params.split(", ").map((p) => {
    const [name, type] = p.split(": ");
    return { name, type };
  });
  return { functionName, parameters, returnType };
};

const toProblem = (topic, [slug, title, difficulty, signature, description, constraints, examples, hidden, solve, anyOrder]) => {
  const functionSignature = parseSignature(signature);
  const names = functionSignature.parameters.map((p) => p.name);
  const input = (values) => Object.fromEntries(names.map((name, i) => [name, values[i]]));
  return {
    slug, title, difficulty, description, constraints, functionSignature, anyOrder, topic,
    tags: [topic],
    starterCode: makeStarterCode(functionSignature),
    examples: examples.map(([values, expected]) => ({
      input: names.map((name, i) => `${name} = ${JSON.stringify(values[i])}`).join(", "),
      output: JSON.stringify(expected),
    })),
    testCases: [
      ...examples.map(([values, expected]) => ({ input: input(values), expectedOutput: expected, hidden: false })),
      ...hidden.map((values) => ({ input: input(values), expectedOutput: solve(...structuredClone(values)), hidden: true })),
    ],
  };
};

/** Every problem on the sheet, in sheet order, ready to save. */
export const buildProblems = () => {
  const topics = [...Object.keys(CORE), "Maths and Bits"];
  const problems = topics.flatMap((topic) => {
    const basics = (BASICS_BY_TOPIC[topic] || []).map((slug) => {
      const problem = BASICS.find((p) => p.slug === slug);
      return { ...problem, topic, tags: [topic], ...(slug === "two-sum" && { anyOrder: "outer" }) };
    });
    return [...basics, ...(CORE[topic] || []).map((entry) => toProblem(topic, entry))]
      .map((problem, i) => ({ problem, i }))
      .sort((a, b) => LEVEL[a.problem.difficulty] - LEVEL[b.problem.difficulty] || a.i - b.i)
      .map(({ problem }) => problem);
  });
  return problems.map((problem, sheetOrder) => ({ ...problem, sheetOrder }));
};
