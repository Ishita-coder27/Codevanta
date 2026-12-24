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
 *     int, long, double, bool, string, char, any of those with [], ListNode, void
 * "void" functions change their first argument in place, so that is the result.
 */

const str = (value) => JSON.stringify(String(value));
const chr = (value) => (value === "'" ? "'\\''" : value === "\\" ? "'\\\\'" : `'${value}'`);
const isArray = (type) => type.endsWith("[]");
const base = (type) => type.replace("[]", "").replace("*", "");
const isList = (type) => base(type) === "ListNode";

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
        return `const ${a.name} = ${isList(a.type) ? `cvToList(${json}, ${cyclePos(test)})` : json};`;
      })
      .join(" ");
    const call = `${sig.functionName}(${args.map((a) => a.name).join(", ")})`;
    const result = sig.returnType === "void" ? `(${call}, cvArg0)` : call;
    const value = isList(sig.returnType) ? `cvFromList(${result})` : result;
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
      return `${a.name} = ${isList(a.type) ? `cv_to_list(${value}, ${cyclePos(test)})` : value}`;
    });
    lines.push(`cv_out = Solution().${sig.functionName}(${args.map((a) => a.name).join(", ")})`);
    if (sig.returnType === "void") lines.push("cv_out = cvArg0");
    if (isList(sig.returnType)) lines.push("cv_out = cv_from_list(cv_out)");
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
        const type = CPP_TYPES[base(a.type)];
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
      run = `${sig.functionName}(${passed.join(", ")}); ${isArray(first.type) ? `cvArray_${base(first.type)}(cvArg0, ${first.value.length})` : `cvPrint_${first.type}(cvArg0)`};`;
    } else if (isList(type)) {
      run = `struct ListNode* cvOut = ${sig.functionName}(${passed.join(", ")}); cvPrintList(cvOut);`;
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
        const type = JAVA_TYPES[base(a.type)];
        return isArray(a.type)
          ? `${type}[] ${a.name} = new ${type}[]{${literals(a.type, a.value)}};`
          : `${type} ${a.name} = ${literal(a.type, a.value)}${a.type === "long" ? "L" : ""};`;
      })
      .join(" ");
    const call = `new Solution().${sig.functionName}(${args.map((a) => a.name).join(", ")})`;
    const run = sig.returnType === "void" ? `${call}; Object out = cvArg0;` : `Object out = ${call};`;
    const value = isList(sig.returnType) ? "fromList((ListNode) out)" : "json(out)";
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

/** Compares the printed results with the expected ones, test by test. */
export function gradeOutput(output, tests, mark) {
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
    passed: actual.has(i) && same(actual.get(i), test.expectedOutput),
    input: JSON.stringify(test.input),
    expected: JSON.stringify(test.expectedOutput),
    actual: actual.has(i) ? JSON.stringify(actual.get(i)) : null,
  }));
}
