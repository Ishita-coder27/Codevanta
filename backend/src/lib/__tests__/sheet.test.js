// Checks the interview sheet: answers, starter code and the judge.
//   npm test                   reference solutions in JavaScript (runs offline)
//   JUDGE_ONLINE=1 npm test    also compiles every function shape in C, C++, Java and Python
import { test } from "node:test";
import assert from "node:assert/strict";
import { executeWithWrapper } from "../codeExecutor.js";
import { CORE, fromTree, height, inorder, toTree } from "../../data/problems/core.js";
import { buildProblems } from "../../data/problems/index.js";

const problems = buildProblems();
const online = process.env.JUDGE_ONLINE === "1";
const helpers = Object.entries({ toTree, fromTree, inorder, height }).map(([name, fn]) => `const ${name} = ${fn};`).join("\n");

const inBatches = async (items, size, run) => {
  const queue = [...items];
  await Promise.all(Array.from({ length: size }, async () => { while (queue.length) await run(queue.shift()); }));
};

test("every problem is complete and unique", () => {
  assert.equal(problems.length, 75);
  assert.equal(new Set(problems.map((p) => p.slug)).size, 75);
  assert.equal(new Set(problems.map((p) => p.title)).size, 75);
  for (const p of problems) {
    assert.deepEqual(Object.keys(p.starterCode).sort(), ["c", "cpp", "java", "javascript", "python"], p.slug);
    assert.ok(p.testCases.some((t) => t.hidden) && p.testCases.filter((t) => !t.hidden).length >= 2, p.slug);
    assert.ok(p.testCases.every((t) => t.expectedOutput !== undefined), p.slug);
  }
});

// The reference solutions work on plain arrays, so nodes are converted on the way in and out.
const asSolution = (problem, solve) => {
  const { functionName, parameters, returnType } = problem.functionSignature;
  const names = parameters.map((p) => p.name);
  const args = parameters.map(({ name, type }) =>
    type === "ListNode" ? `cvFromList(${name})` : type === "TreeNode" ? `cvFromTree(${name})` : name
  );
  const call = `(${solve})(${args.join(", ")})`;
  const result =
    returnType === "ListNode" ? `return cvToList(${call}, -1);` :
    returnType === "TreeNode" ? `return cvToTree(${call});` :
    returnType === "void" ? `const out = ${call}; out.forEach((x, i) => { ${names[0]}[i] = x; });` :
    `return ${call};`;
  return `${helpers}\nvar ${functionName} = function(${names.join(", ")}) { ${result} };`;
};

test("reference solutions match the examples and pass the judge", async () => {
  await inBatches(Object.values(CORE).flat(), 6, async (entry) => {
    const problem = problems.find((p) => p.slug === entry[0]);
    const r = await executeWithWrapper("javascript", asSolution(problem, entry[8]), problem.functionSignature, problem.testCases, problem.anyOrder);
    assert.equal(r.status, "Accepted", `${problem.slug}: ${JSON.stringify(r).slice(0, 400)}`);
  });
});

test("answers in another order are accepted only where the problem allows it", async () => {
  const run = (slug, code) => {
    const p = problems.find((x) => x.slug === slug);
    return executeWithWrapper("javascript", code, p.functionSignature, p.testCases.slice(0, 1), p.anyOrder);
  };
  assert.equal((await run("subsets", "var subsets = () => [[3,2,1],[2,3],[3,1],[3],[2,1],[2],[1],[]];")).status, "Accepted");
  assert.equal((await run("permutations", "var permute = () => [[3,2,1],[3,1,2],[2,3,1],[2,1,3],[1,3,2],[1,3,2]];")).status, "Wrong Answer");
  assert.equal((await run("spiral-matrix", "var spiralOrder = () => [9,8,7,6,5,4,3,2,1];")).status, "Wrong Answer");
});

const EMPTY = { int: "0", long: "0", double: "0", bool: "false" };
const fill = (language, code, returnType) => {
  if (returnType === "void" || language === "python") return code;
  const value = language === "cpp" ? "{}" : language === "c" ? "0" : EMPTY[returnType] || "null";
  return code.replace(/\{\n +\n/, `{\n return ${value};\n`);
};
const shapes = [...new Map(problems.map((p) => [`${p.functionSignature.parameters.map((x) => x.type)} ${p.functionSignature.returnType}`, p])).values()];

const TREES = {
  python: ["class Solution:\n    def invertTree(self, root):\n        if root: root.left, root.right = self.invertTree(root.right), self.invertTree(root.left)\n        return root",
    "class Solution:\n    def levelOrder(self, root):\n        out, level = [], [root] if root else []\n        while level:\n            out.append([n.val for n in level])\n            level = [c for n in level for c in (n.left, n.right) if c]\n        return out"],
  cpp: ["class Solution {\npublic:\n TreeNode* invertTree(TreeNode* root) { if (root) { swap(root->left, root->right); invertTree(root->left); invertTree(root->right); } return root; }\n};",
    "class Solution {\npublic:\n vector<vector<int>> levelOrder(TreeNode* root) { vector<vector<int>> out; vector<TreeNode*> level; if (root) level.push_back(root); while (!level.empty()) { vector<int> row; vector<TreeNode*> next; for (auto n : level) { row.push_back(n->val); if (n->left) next.push_back(n->left); if (n->right) next.push_back(n->right); } out.push_back(row); level = next; } return out; }\n};"],
  java: ["class Solution { public TreeNode invertTree(TreeNode root) { if (root != null) { TreeNode l = invertTree(root.left); root.left = invertTree(root.right); root.right = l; } return root; } }",
    "class Solution { public int[][] levelOrder(TreeNode root) { List<int[]> out = new ArrayList<>(); List<TreeNode> level = new ArrayList<>(); if (root != null) level.add(root); while (!level.isEmpty()) { out.add(level.stream().mapToInt(n -> n.val).toArray()); List<TreeNode> next = new ArrayList<>(); for (TreeNode n : level) { if (n.left != null) next.add(n.left); if (n.right != null) next.add(n.right); } level = next; } return out.toArray(new int[0][]); } }"],
  c: ["struct TreeNode* invertTree(struct TreeNode* root) { if (root) { struct TreeNode* l = invertTree(root->left); root->left = invertTree(root->right); root->right = l; } return root; }",
    "int** levelOrder(struct TreeNode* root, int* returnSize, int** returnColumnSizes) { struct TreeNode* q[5000]; int head = 0, tail = 0; if (root) q[tail++] = root; int** out = malloc(2000 * sizeof(int*)); *returnColumnSizes = malloc(2000 * sizeof(int)); *returnSize = 0; while (head < tail) { int n = tail - head; out[*returnSize] = malloc(n * sizeof(int)); (*returnColumnSizes)[*returnSize] = n; for (int i = 0; i < n; i++) { struct TreeNode* t = q[head++]; out[*returnSize][i] = t->val; if (t->left) q[tail++] = t->left; if (t->right) q[tail++] = t->right; } (*returnSize)++; } return out; }"],
};

for (const language of ["python", "cpp", "c", "java"]) {
  const options = { skip: online ? false : "set JUDGE_ONLINE=1" };

  test(`${language}: every function shape compiles and runs`, options, async () => {
    // Slowly: the public runner limits how fast one computer may ask.
    await inBatches(shapes, 2, async (p) => {
      const code = fill(language, p.starterCode[language], p.functionSignature.returnType);
      const r = await executeWithWrapper(language, code, p.functionSignature, p.testCases, p.anyOrder);
      assert.ok(["Wrong Answer", "Accepted"].includes(r.status), `${p.slug}: ${r.status} ${r.errorMessage}`);
      assert.ok(r.testCaseResults.every((t) => t.ran), p.slug);
    });
  });

  test(`${language}: tree and grid solutions are accepted`, options, async () => {
    for (const [i, slug] of ["invert-binary-tree", "binary-tree-level-order-traversal"].entries()) {
      const p = problems.find((x) => x.slug === slug);
      const r = await executeWithWrapper(language, TREES[language][i], p.functionSignature, p.testCases, p.anyOrder);
      assert.equal(r.status, "Accepted", `${slug}: ${JSON.stringify(r).slice(0, 500)}`);
    }
  });
}
