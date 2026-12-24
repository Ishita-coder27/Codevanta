/**
 * Turns a learner's function into a complete program.
 *
 * The program calls the function once per test and prints one line for each:
 *     <marker><test number>|<result as JSON>
 * The results are compared with the expected output on our server (see
 * gradeOutput), so every language is judged by the same rules and the expected
 * answers never travel with the code.
 *
 * Types come from the problem's functionSignature:
 *     int, long, double, bool, string, char, any of those with [], int[][],
 *     ListNode, TreeNode, void
 * Trees are written level by level, with null for a missing child.
 * "void" functions change their first argument in place, so that is the result.
 */

const str = (value) => JSON.stringify(String(value));
const chr = (value) => (value === "'" ? "'\\''" : value === "\\" ? "'\\\\'" : `'${value}'`);
const isMatrix = (type) => type.endsWith("[][]");
const isArray = (type) => type.endsWith("[]") && !isMatrix(type);
const base = (type) => type.replaceAll("[]", "").replace("*", "");
const isList = (type) => base(type) === "ListNode";
const isTree = (type) => base(type) === "TreeNode";

const literal = (type, value) => {
  if (type === "string") return str(value);
  if (type === "char") return chr(String(value));
  if (type === "bool") return value ? "true" : "false";
  return String(value);
};
const literals = (type, values) => values.map((v) => literal(base(type), v)).join(", ");

// Linked lists can loop back: `pos` is the index the last node points to.
const cyclePos = (test) => (Number.isInteger(test.input?.pos) ? test.input.pos : -1);

const argsOf = (signature, test) =>
  signature.parameters.map((p, i) => ({
    type: p.type,
    name: `cvArg${i}`,
    value: test.input[p.name],
  }));

/* ------------------------------- JavaScript ------------------------------- */

function javascript(code, sig, tests, mark) {
  const runs = tests.map((test, i) => {
    const args = argsOf(sig, test);
    const decl = args
      .map((a) => {
        const json = JSON.stringify(a.value);
        if (isList(a.type)) return `const ${a.name} = cvToList(${json}, ${cyclePos(test)});`;
        if (isTree(a.type)) return `const ${a.name} = cvToTree(${json});`;
        return `const ${a.name} = ${json};`;
      })
      .join(" ");
    const call = `${sig.functionName}(${args.map((a) => a.name).join(", ")})`;
    const result = sig.returnType === "void" ? `(${call}, cvArg0)` : call;
    const value = isList(sig.returnType) ? `cvFromList(${result})` : isTree(sig.returnType) ? `cvFromTree(${result})` : result;
    return `(() => { ${decl} const cvOut = ${value}; console.log(${str(`${mark}${i}|`)} + JSON.stringify(cvOut === undefined ? null : cvOut)); })();`;
  });

  return `function ListNode(val, next) { this.val = val === undefined ? 0 : val; this.next = next === undefined ? null : next; }
function cvToList(values, pos) {
  const nodes = values.map((v) => new ListNode(v));
  nodes.forEach((n, i) => { n.next = nodes[i + 1] || null; });
  if (pos >= 0 && nodes.length) nodes[nodes.length - 1].next = nodes[pos];
  return nodes[0] || null;
}
function cvFromList(node) {
  const out = [];
  while (node && out.length < 10000) { out.push(node.val); node = node.next; }
  return out;
}
function TreeNode(val, left, right) { this.val = val === undefined ? 0 : val; this.left = left === undefined ? null : left; this.right = right === undefined ? null : right; }
function cvToTree(values) {
  const nodes = values.map((v) => (v === null ? null : new TreeNode(v)));
  let next = 1;
  for (const n of nodes) if (n) { n.left = nodes[next++] || null; n.right = nodes[next++] || null; }
  return nodes[0] || null;
}
function cvFromTree(root) {
  const out = [], queue = [root];
  for (let i = 0; i < queue.length && i < 20000; i++) { const n = queue[i]; out.push(n ? n.val : null); if (n) queue.push(n.left, n.right); }
  while (out.length && out[out.length - 1] === null) out.pop();
  return out;
}
${code}
;${runs.join("\n")}`;
}

/* --------------------------------- Python --------------------------------- */

function python(code, sig, tests, mark) {
  const runs = tests.map((test, i) => {
    const args = argsOf(sig, test);
    // JSON text is also a valid Python string literal once it is quoted.
    const lines = args.map((a) => {
      const value = `json.loads(${str(JSON.stringify(a.value))})`;
      if (isList(a.type)) return `${a.name} = cv_to_list(${value}, ${cyclePos(test)})`;
      return `${a.name} = ${isTree(a.type) ? `cv_to_tree(${value})` : value}`;
    });
    lines.push(`cv_out = Solution().${sig.functionName}(${args.map((a) => a.name).join(", ")})`);
    if (sig.returnType === "void") lines.push("cv_out = cvArg0");
    if (isList(sig.returnType)) lines.push("cv_out = cv_from_list(cv_out)");
    if (isTree(sig.returnType)) lines.push("cv_out = cv_from_tree(cv_out)");
    lines.push(`print("\\n" + ${str(`${mark}${i}|`)} + json.dumps(cv_out), flush=True)`);
    return lines.join("\n");
  });

  return `import json, math, collections, heapq, itertools, functools, bisect, re, string
from collections import defaultdict, deque, Counter, OrderedDict
from typing import *

class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def cv_to_list(values, pos):
    nodes = [ListNode(v) for v in values]
    for a, b in zip(nodes, nodes[1:]):
        a.next = b
    if pos >= 0 and nodes:
        nodes[-1].next = nodes[pos]
    return nodes[0] if nodes else None

def cv_from_list(node):
    out = []
    while node and len(out) < 10000:
        out.append(node.val)
        node = node.next
    return out

class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

def cv_to_tree(values):
    nodes = [None if v is None else TreeNode(v) for v in values]
    rest = iter(nodes[1:])
    for node in nodes:
        if node:
            node.left = next(rest, None)
            node.right = next(rest, None)
    return nodes[0] if nodes else None

def cv_from_tree(root):
    out, queue = [], deque([root])
    while queue and len(out) < 20000:
        node = queue.popleft()
        out.append(node.val if node else None)
        if node:
            queue.extend([node.left, node.right])
    while out and out[-1] is None:
        out.pop()
    return out

${code}

${runs.join("\n")}
`;
}

/* ----------------------------------- C++ ---------------------------------- */

const CPP_TYPES = { int: "int", long: "long long", double: "double", bool: "bool", string: "string", char: "char" };

function cpp(code, sig, tests, mark) {
  const runs = tests.map((test, i) => {
    const args = argsOf(sig, test);
    const decl = args
      .map((a) => {
        if (isList(a.type)) return `ListNode* ${a.name} = cvToList({${a.value.join(", ")}}, ${cyclePos(test)});`;
        if (isTree(a.type)) return `TreeNode* ${a.name} = cvToTree({${a.value.map((v) => (v === null ? "CV_NULL" : v)).join(", ")}});`;
        const type = CPP_TYPES[base(a.type)];
        if (isMatrix(a.type)) {
          return `vector<vector<${type}>> ${a.name} = {${a.value.map((row) => `vector<${type}>{${literals(a.type, row)}}`).join(", ")}};`;
        }
        return isArray(a.type)
          ? `vector<${type}> ${a.name} = {${literals(a.type, a.value)}};`
          : `${type} ${a.name} = ${literal(a.type, a.value)};`;
      })
      .join(" ");
    const call = `cvSolution.${sig.functionName}(${args.map((a) => a.name).join(", ")})`;
    const run = sig.returnType === "void" ? `${call}; string cvOut = cvJson(cvArg0);` : `string cvOut = cvJson(${call});`;
    return `    { Solution cvSolution; ${decl} ${run} cout << "\\n" << ${str(`${mark}${i}|`)} << cvOut << endl; }`;
  });

  return `#include <bits/stdc++.h>
using namespace std;
struct ListNode {
    int val; ListNode *next;
    ListNode() : val(0), next(nullptr) {}
    ListNode(int x) : val(x), next(nullptr) {}
    ListNode(int x, ListNode *next) : val(x), next(next) {}
};
struct TreeNode {
    int val; TreeNode *left; TreeNode *right;
    TreeNode() : val(0), left(nullptr), right(nullptr) {}
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
    TreeNode(int x, TreeNode *left, TreeNode *right) : val(x), left(left), right(right) {}
};
${code}
static ListNode* cvToList(vector<int> values, int pos) {
    vector<ListNode*> nodes;
    for (int v : values) nodes.push_back(new ListNode(v));
    for (size_t i = 1; i < nodes.size(); i++) nodes[i - 1]->next = nodes[i];
    if (pos >= 0 && !nodes.empty()) nodes.back()->next = nodes[pos];
    return nodes.empty() ? nullptr : nodes[0];
}
static const long long CV_NULL = LLONG_MIN;
static TreeNode* cvToTree(vector<long long> values) {
    vector<TreeNode*> nodes;
    for (long long v : values) nodes.push_back(v == CV_NULL ? nullptr : new TreeNode((int)v));
    size_t next = 1;
    for (TreeNode* n : nodes) if (n) {
        if (next < nodes.size()) n->left = nodes[next++];
        if (next < nodes.size()) n->right = nodes[next++];
    }
    return nodes.empty() ? nullptr : nodes[0];
}
static string cvJson(bool v) { return v ? "true" : "false"; }
static string cvJson(int v) { return to_string(v); }
static string cvJson(long long v) { return to_string(v); }
static string cvJson(double v) { ostringstream o; o << setprecision(10) << v; return o.str(); }
static string cvJson(const string& v) {
    string o = "\\"";
    for (char c : v) { if (c == '"' || c == '\\\\') o += '\\\\'; if (c == '\\n') o += "\\\\n"; else o += c; }
    return o + "\\"";
}
static string cvJson(char v) { return cvJson(string(1, v)); }
static string cvJson(ListNode* n) {
    string o = "[";
    for (int i = 0; n && i < 10000; i++, n = n->next) o += (i ? "," : "") + to_string(n->val);
    return o + "]";
}
static string cvJson(TreeNode* root) {
    vector<string> out; vector<TreeNode*> queue = {root};
    for (size_t i = 0; i < queue.size() && i < 20000; i++) {
        TreeNode* n = queue[i];
        out.push_back(n ? to_string(n->val) : "null");
        if (n) { TreeNode *l = n->left, *r = n->right; queue.push_back(l); queue.push_back(r); }
    }
    while (!out.empty() && out.back() == "null") out.pop_back();
    string o = "[";
    for (size_t i = 0; i < out.size(); i++) o += (i ? "," : "") + out[i];
    return o + "]";
}
template <typename T> static string cvJson(const vector<T>& v);
template <typename T> static string cvJson(const vector<T>& v) {
    string o = "[";
    for (size_t i = 0; i < v.size(); i++) o += (i ? "," : "") + cvJson((T)v[i]);
    return o + "]";
}
int main() {
${runs.join("\n")}
    return 0;
}
`;
}

/* ------------------------------------ C ----------------------------------- */

const C_TYPES = { int: "int", long: "long long", double: "double", bool: "bool", string: "char*", char: "char" };

function c(code, sig, tests, mark) {
  const runs = tests.map((test, i) => {
    const args = argsOf(sig, test);
    const passed = [];
    const decl = args
      .map((a) => {
        passed.push(a.name);
        if (isList(a.type)) {
          return `int ${a.name}V[] = {${[...a.value, 0].join(", ")}}; struct ListNode* ${a.name} = cvToList(${a.name}V, ${a.value.length}, ${cyclePos(test)});`;
        }
        if (isTree(a.type)) {
          return `long long ${a.name}V[] = {${[...a.value.map((v) => (v === null ? "CV_NULL" : v)), 0].join(", ")}}; struct TreeNode* ${a.name} = cvToTree(${a.name}V, ${a.value.length});`;
        }
        if (isMatrix(a.type)) {
          passed.push(String(a.value.length), `${a.name}Col`);
          const type = C_TYPES[base(a.type)];
          const rows = a.value.map((row, r) => `${type} ${a.name}R${r}[] = {${[literals(a.type, row), "0"].filter(Boolean).join(", ")}};`);
          return `${rows.join(" ")} ${type}* ${a.name}[] = {${[...a.value.map((_, r) => `${a.name}R${r}`), "NULL"].join(", ")}}; int ${a.name}Col[] = {${[...a.value.map((row) => row.length), 0].join(", ")}};`;
        }
        if (isArray(a.type)) {
          passed.push(String(a.value.length));
          // One spare element, because C has no zero-length arrays.
          const spare = base(a.type) === "string" ? '""' : "0";
          return `${C_TYPES[base(a.type)]} ${a.name}[] = {${[literals(a.type, a.value), spare].filter(Boolean).join(", ")}};`;
        }
        if (a.type === "string") return `char ${a.name}[] = ${str(a.value)};`;
        return `${C_TYPES[a.type]} ${a.name} = ${literal(a.type, a.value)};`;
      })
      .join(" ");

    const type = sig.returnType;
    let run;
    if (type === "void") {
      const first = args[0];
      run = `${sig.functionName}(${passed.join(", ")}); ${isMatrix(first.type) ? `cvPrintMatrix(cvArg0, ${first.value.length}, cvArg0Col)` : isArray(first.type) ? `cvArray_${base(first.type)}(cvArg0, ${first.value.length})` : `cvPrint_${first.type}(cvArg0)`};`;
    } else if (isList(type)) {
      run = `struct ListNode* cvOut = ${sig.functionName}(${passed.join(", ")}); cvPrintList(cvOut);`;
    } else if (isTree(type)) {
      run = `struct TreeNode* cvOut = ${sig.functionName}(${passed.join(", ")}); cvPrintTree(cvOut);`;
    } else if (isMatrix(type)) {
      run = `int cvSize = 0; int* cvCols = NULL; int** cvOut = ${sig.functionName}(${[...passed, "&cvSize", "&cvCols"].join(", ")}); cvPrintMatrix(cvOut, cvSize, cvCols);`;
    } else if (isArray(type)) {
      run = `int cvSize = 0; ${C_TYPES[base(type)]}* cvOut = ${sig.functionName}(${[...passed, "&cvSize"].join(", ")}); cvArray_${base(type)}(cvOut, cvSize);`;
    } else {
      run = `${C_TYPES[type]} cvOut = ${sig.functionName}(${passed.join(", ")}); cvPrint_${type}(cvOut);`;
    }
    // The marker is printed after the call, so the learner's own output stays separate.
    const [before, print] = [run.slice(0, run.lastIndexOf("; ") + 1), run.slice(run.lastIndexOf("; ") + 2)];
    return `    { ${decl} ${before} printf("\\n%s", ${str(`${mark}${i}|`)}); ${print} printf("\\n"); fflush(stdout); }`;
  });

  const arrays = Object.keys(C_TYPES)
    .map((t) => `static void cvArray_${t}(${C_TYPES[t]}* v, int n) { printf("["); for (int i = 0; v && i < n; i++) { if (i) printf(","); cvPrint_${t}(v[i]); } printf("]"); }`)
    .join("\n");

  return `#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdbool.h>
#include <limits.h>
#include <math.h>
#include <ctype.h>
struct ListNode { int val; struct ListNode *next; };
struct TreeNode { int val; struct TreeNode *left; struct TreeNode *right; };
${code}
static struct ListNode* cvToList(int* v, int n, int pos) {
    struct ListNode *head = NULL, *tail = NULL, *loop = NULL;
    for (int i = 0; i < n; i++) {
        struct ListNode* node = malloc(sizeof *node);
        node->val = v[i]; node->next = NULL;
        if (tail) tail->next = node; else head = node;
        tail = node;
        if (i == pos) loop = node;
    }
    if (tail) tail->next = loop;
    return head;
}
static void cvPrintList(struct ListNode* n) {
    printf("[");
    for (int i = 0; n && i < 10000; i++, n = n->next) printf(i ? ",%d" : "%d", n->val);
    printf("]");
}
static void cvPrint_int(int v) { printf("%d", v); }
static void cvPrint_long(long long v) { printf("%lld", v); }
static void cvPrint_double(double v) { printf("%.10g", v); }
static void cvPrint_bool(bool v) { printf(v ? "true" : "false"); }
static void cvPrint_string(char* v) {
    if (!v) { printf("null"); return; }
    putchar('"');
    for (; *v; v++) { if (*v == '"' || *v == '\\\\') putchar('\\\\'); if (*v == '\\n') printf("\\\\n"); else putchar(*v); }
    putchar('"');
}
static void cvPrint_char(char v) { char s[2] = {v, 0}; cvPrint_string(s); }
${arrays}
static void cvPrintMatrix(int** v, int n, int* cols) {
    printf("[");
    for (int i = 0; v && cols && i < n; i++) { if (i) printf(","); cvArray_int(v[i], cols[i]); }
    printf("]");
}
#define CV_NULL LLONG_MIN
static struct TreeNode* cvToTree(long long* v, int n) {
    struct TreeNode** nodes = calloc(n + 1, sizeof *nodes);
    for (int i = 0; i < n; i++) if (v[i] != CV_NULL) { nodes[i] = calloc(1, sizeof **nodes); nodes[i]->val = (int)v[i]; }
    for (int i = 0, next = 1; i < n; i++) if (nodes[i]) {
        if (next < n) nodes[i]->left = nodes[next++];
        if (next < n) nodes[i]->right = nodes[next++];
    }
    return nodes[0];
}
static void cvPrintTree(struct TreeNode* root) {
    static struct TreeNode* queue[20002];
    int size = 1, last = -1;
    queue[0] = root;
    for (int i = 0; i < size; i++) if (queue[i]) { last = i; if (size < 20000) { queue[size++] = queue[i]->left; queue[size++] = queue[i]->right; } }
    printf("[");
    for (int i = 0; i <= last; i++) { if (i) printf(","); if (queue[i]) printf("%d", queue[i]->val); else printf("null"); }
    printf("]");
}
int main(void) {
${runs.join("\n")}
    return 0;
}
`;
}

/* ---------------------------------- Java ---------------------------------- */

const JAVA_TYPES = { int: "int", long: "long", double: "double", bool: "boolean", string: "String", char: "char" };

function java(code, sig, tests, mark) {
  // Imports must come first in the file, and only one class per file may be public.
  const imports = [];
  const body = code
    .replace(/^\s*import\s+[\w.*\s]+;\s*$/gm, (line) => {
      imports.push(line.trim());
      return "";
    })
    .replace(/\bpublic\s+(?=(final\s+)?class\b)/g, "");

  const runs = tests.map((test, i) => {
    const args = argsOf(sig, test);
    const decl = args
      .map((a) => {
        if (isList(a.type)) return `ListNode ${a.name} = toList(new int[]{${a.value.join(", ")}}, ${cyclePos(test)});`;
        if (isTree(a.type)) return `TreeNode ${a.name} = toTree(new Integer[]{${a.value.map(String).join(", ")}});`;
        const type = JAVA_TYPES[base(a.type)];
        if (isMatrix(a.type)) return `${type}[][] ${a.name} = new ${type}[][]{${a.value.map((row) => `{${literals(a.type, row)}}`).join(", ")}};`;
        return isArray(a.type)
          ? `${type}[] ${a.name} = new ${type}[]{${literals(a.type, a.value)}};`
          : `${type} ${a.name} = ${literal(a.type, a.value)}${a.type === "long" ? "L" : ""};`;
      })
      .join(" ");
    const call = `new Solution().${sig.functionName}(${args.map((a) => a.name).join(", ")})`;
    const run = sig.returnType === "void" ? `${call}; Object out = cvArg0;` : `Object out = ${call};`;
    const value = isList(sig.returnType) ? "fromList((ListNode) out)" : isTree(sig.returnType) ? "fromTree((TreeNode) out)" : "json(out)";
    return `        { ${decl} ${run} System.out.println("\\n" + ${str(`${mark}${i}|`)} + ${value}); }`;
  });

  return `import java.util.*;
import java.util.function.*;
import java.util.stream.*;
${imports.join("\n")}
class ListNode {
    int val; ListNode next;
    ListNode() {}
    ListNode(int val) { this.val = val; }
    ListNode(int val, ListNode next) { this.val = val; this.next = next; }
}
class TreeNode {
    int val; TreeNode left; TreeNode right;
    TreeNode() {}
    TreeNode(int val) { this.val = val; }
    TreeNode(int val, TreeNode left, TreeNode right) { this.val = val; this.left = left; this.right = right; }
}
${body}
class Main {
    static ListNode toList(int[] values, int pos) {
        ListNode[] nodes = new ListNode[values.length];
        for (int i = 0; i < values.length; i++) nodes[i] = new ListNode(values[i]);
        for (int i = 1; i < values.length; i++) nodes[i - 1].next = nodes[i];
        if (pos >= 0 && values.length > 0) nodes[values.length - 1].next = nodes[pos];
        return values.length == 0 ? null : nodes[0];
    }
    static String fromList(ListNode n) {
        StringJoiner out = new StringJoiner(",", "[", "]");
        for (int i = 0; n != null && i < 10000; i++, n = n.next) out.add(String.valueOf(n.val));
        return out.toString();
    }
    static TreeNode toTree(Integer[] values) {
        TreeNode[] nodes = new TreeNode[values.length];
        for (int i = 0; i < values.length; i++) nodes[i] = values[i] == null ? null : new TreeNode(values[i]);
        int next = 1;
        for (TreeNode n : nodes) if (n != null) {
            if (next < nodes.length) n.left = nodes[next++];
            if (next < nodes.length) n.right = nodes[next++];
        }
        return nodes.length == 0 ? null : nodes[0];
    }
    static String fromTree(TreeNode root) {
        List<String> out = new ArrayList<>();
        List<TreeNode> queue = new ArrayList<>();
        queue.add(root);
        for (int i = 0; i < queue.size() && i < 20000; i++) {
            TreeNode n = queue.get(i);
            out.add(n == null ? "null" : String.valueOf(n.val));
            if (n != null) { queue.add(n.left); queue.add(n.right); }
        }
        while (!out.isEmpty() && out.get(out.size() - 1).equals("null")) out.remove(out.size() - 1);
        return "[" + String.join(",", out) + "]";
    }
    static String json(Object o) {
        if (o == null) return "null";
        if (o instanceof String || o instanceof Character)
            return "\\"" + o.toString().replace("\\\\", "\\\\\\\\").replace("\\"", "\\\\\\"").replace("\\n", "\\\\n") + "\\"";
        if (o.getClass().isArray()) {
            StringJoiner out = new StringJoiner(",", "[", "]");
            for (int i = 0; i < java.lang.reflect.Array.getLength(o); i++) out.add(json(java.lang.reflect.Array.get(o, i)));
            return out.toString();
        }
        if (o instanceof Collection) {
            StringJoiner out = new StringJoiner(",", "[", "]");
            for (Object x : (Collection<?>) o) out.add(json(x));
            return out.toString();
        }
        return String.valueOf(o);
    }
    public static void main(String[] args) {
${runs.join("\n")}
    }
}
`;
}

const GENERATORS = { javascript, python, cpp, c, java };

export function generateProgram(language, code, signature, tests, mark) {
  const generate = GENERATORS[language];
  if (!generate) throw new Error(`Unsupported language: ${language}`);
  return generate(code, signature, tests, mark);
}

/* --------------------------------- Grading -------------------------------- */

const same = (a, b) => {
  if (typeof a === "number" && typeof b === "number") return a === b || Math.abs(a - b) < 1e-6;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => same(x, b[i]));
  return a === b;
};

const byText = (a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1);

/** For answers whose order doesn't matter: "outer" for the list itself, "deep" for the lists in it too. */
const arrange = (value, anyOrder) => {
  if (!anyOrder || !Array.isArray(value)) return value;
  const items = anyOrder === "deep" ? value.map((v) => (Array.isArray(v) ? [...v].sort(byText) : v)) : [...value];
  return items.sort(byText);
};

/** Compares the printed results with the expected ones, test by test. */
export function gradeOutput(output, tests, mark, anyOrder) {
  const actual = new Map();
  for (const line of output.split("\n")) {
    if (!line.startsWith(mark)) continue;
    const rest = line.slice(mark.length);
    const bar = rest.indexOf("|");
    try {
      actual.set(Number(rest.slice(0, bar)), JSON.parse(rest.slice(bar + 1)));
    } catch {
      // A cut-off line counts as "no result".
    }
  }

  return tests.map((test, i) => ({
    ran: actual.has(i),
    passed: actual.has(i) && same(arrange(actual.get(i), anyOrder), arrange(test.expectedOutput, anyOrder)),
    input: JSON.stringify(test.input),
    expected: JSON.stringify(test.expectedOutput),
    actual: actual.has(i) ? JSON.stringify(actual.get(i)) : null,
  }));
}
