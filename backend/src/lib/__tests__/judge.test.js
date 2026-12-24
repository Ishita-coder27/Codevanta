// Correct and wrong solutions, in every language, against real problem shapes.
//   npm test                   JavaScript only (runs offline)
//   JUDGE_ONLINE=1 npm test    all languages (uses the public runner)
import { test } from "node:test";
import assert from "node:assert/strict";
import { executeWithWrapper } from "../codeExecutor.js";

const online = process.env.JUDGE_ONLINE === "1";

const P = {
  twoSum: {
    sig: { functionName: "twoSum", returnType: "int[]", parameters: [{ name: "nums", type: "int[]" }, { name: "target", type: "int" }] },
    tests: [{ input: { nums: [2, 7, 11, 15], target: 9 }, expectedOutput: [0, 1] }, { input: { nums: [3, 2, 4], target: 6 }, expectedOutput: [1, 2] }],
    code: {
      javascript: "var twoSum = function(nums, target) { for (let i=0;i<nums.length;i++) for (let j=i+1;j<nums.length;j++) if (nums[i]+nums[j]===target) return [i,j]; };",
      python: "class Solution:\n    def twoSum(self, nums: List[int], target: int) -> List[int]:\n        for i in range(len(nums)):\n            for j in range(i+1, len(nums)):\n                if nums[i]+nums[j]==target: return [i,j]",
      cpp: "class Solution {\npublic:\n vector<int> twoSum(vector<int>& nums, int target) { for(int i=0;i<(int)nums.size();i++) for(int j=i+1;j<(int)nums.size();j++) if(nums[i]+nums[j]==target) return {i,j}; return {}; }\n};",
      c: "int* twoSum(int* nums, int numsSize, int target, int* returnSize) { int* r=malloc(8); *returnSize=2; for(int i=0;i<numsSize;i++) for(int j=i+1;j<numsSize;j++) if(nums[i]+nums[j]==target){r[0]=i;r[1]=j;return r;} *returnSize=0; return r; }",
      java: "class Solution { public int[] twoSum(int[] nums, int target) { for(int i=0;i<nums.length;i++) for(int j=i+1;j<nums.length;j++) if(nums[i]+nums[j]==target) return new int[]{i,j}; return new int[0]; } }",
    },
  },
  reverseString: {
    sig: { functionName: "reverseString", returnType: "void", parameters: [{ name: "s", type: "char[]" }] },
    tests: [{ input: { s: ["h", "e", "l", "o"] }, expectedOutput: ["o", "l", "e", "h"] }, { input: { s: ["'", "\\"] }, expectedOutput: ["\\", "'"] }],
    code: {
      javascript: "var reverseString = function(s) { s.reverse(); };",
      python: "class Solution:\n    def reverseString(self, s: List[str]) -> None:\n        s.reverse()",
      cpp: "class Solution {\npublic:\n void reverseString(vector<char>& s) { reverse(s.begin(), s.end()); }\n};",
      c: "void reverseString(char* s, int sSize) { for(int i=0,j=sSize-1;i<j;i++,j--){char t=s[i];s[i]=s[j];s[j]=t;} }",
      java: "class Solution { public void reverseString(char[] s) { for(int i=0,j=s.length-1;i<j;i++,j--){char t=s[i];s[i]=s[j];s[j]=t;} } }",
    },
  },
  fizzBuzz: {
    sig: { functionName: "fizzBuzz", returnType: "string[]", parameters: [{ name: "n", type: "int" }] },
    tests: [{ input: { n: 5 }, expectedOutput: ["1", "2", "Fizz", "4", "Buzz"] }],
    code: {
      javascript: "var fizzBuzz = function(n) { return Array.from({length:n},(_, i)=>{i++; return (i%3?'':'Fizz')+(i%5?'':'Buzz')||String(i)}); };",
      python: "class Solution:\n    def fizzBuzz(self, n: int) -> List[str]:\n        return [('Fizz' if i%3==0 else '')+('Buzz' if i%5==0 else '') or str(i) for i in range(1,n+1)]",
      cpp: "class Solution {\npublic:\n vector<string> fizzBuzz(int n) { vector<string> r; for(int i=1;i<=n;i++){ string s; if(i%3==0)s+=\"Fizz\"; if(i%5==0)s+=\"Buzz\"; r.push_back(s.empty()?to_string(i):s);} return r; }\n};",
      c: "char** fizzBuzz(int n, int* returnSize) { char** r=malloc(n*sizeof(char*)); *returnSize=n; for(int i=1;i<=n;i++){ r[i-1]=malloc(12); if(i%15==0)strcpy(r[i-1],\"FizzBuzz\"); else if(i%3==0)strcpy(r[i-1],\"Fizz\"); else if(i%5==0)strcpy(r[i-1],\"Buzz\"); else sprintf(r[i-1],\"%d\",i);} return r; }",
      java: "import java.util.List;\nclass Solution { public List<String> fizzBuzz(int n) { List<String> r=new ArrayList<>(); for(int i=1;i<=n;i++) r.add(i%15==0?\"FizzBuzz\":i%3==0?\"Fizz\":i%5==0?\"Buzz\":\"\"+i); return r; } }",
    },
  },
  isValid: {
    sig: { functionName: "isValid", returnType: "bool", parameters: [{ name: "s", type: "string" }] },
    tests: [{ input: { s: "()" }, expectedOutput: true }, { input: { s: "(]" }, expectedOutput: false }],
    code: {
      javascript: "var isValid = function(s) { return s === '()'; };",
      python: "class Solution:\n    def isValid(self, s: str) -> bool:\n        return s == '()'",
      cpp: "class Solution {\npublic:\n bool isValid(string s) { return s == \"()\"; }\n};",
      c: "bool isValid(char* s) { return strcmp(s, \"()\") == 0; }",
      java: "class Solution { public boolean isValid(String s) { return s.equals(\"()\"); } }",
    },
  },
  reverseList: {
    sig: { functionName: "reverseList", returnType: "ListNode", parameters: [{ name: "head", type: "ListNode" }] },
    tests: [{ input: { head: [1, 2, 3] }, expectedOutput: [3, 2, 1] }, { input: { head: [] }, expectedOutput: [] }],
    code: {
      javascript: "var reverseList = function(head) { let p=null; while(head){const n=head.next; head.next=p; p=head; head=n;} return p; };",
      python: "class Solution:\n    def reverseList(self, head: Optional[ListNode]) -> Optional[ListNode]:\n        p=None\n        while head: head.next, p, head = p, head, head.next\n        return p",
      cpp: "class Solution {\npublic:\n ListNode* reverseList(ListNode* head) { ListNode* p=nullptr; while(head){auto n=head->next; head->next=p; p=head; head=n;} return p; }\n};",
      c: "struct ListNode* reverseList(struct ListNode* head) { struct ListNode* p=NULL; while(head){struct ListNode* n=head->next; head->next=p; p=head; head=n;} return p; }",
      java: "class Solution { public ListNode reverseList(ListNode head) { ListNode p=null; while(head!=null){ListNode n=head.next; head.next=p; p=head; head=n;} return p; } }",
    },
  },
  hasCycle: {
    sig: { functionName: "hasCycle", returnType: "bool", parameters: [{ name: "head", type: "ListNode" }] },
    tests: [{ input: { head: [3, 2, 0, -4], pos: 1 }, expectedOutput: true }, { input: { head: [1], pos: -1 }, expectedOutput: false }],
    code: {
      javascript: "var hasCycle = function(head) { const s=new Set(); while(head){ if(s.has(head)) return true; s.add(head); head=head.next;} return false; };",
      python: "class Solution:\n    def hasCycle(self, head: Optional[ListNode]) -> bool:\n        seen=set()\n        while head:\n            if head in seen: return True\n            seen.add(head); head=head.next\n        return False",
      cpp: "class Solution {\npublic:\n bool hasCycle(ListNode *head) { auto s=head,f=head; while(f&&f->next){s=s->next;f=f->next->next;if(s==f)return true;} return false; }\n};",
      c: "bool hasCycle(struct ListNode *head) { struct ListNode *s=head,*f=head; while(f&&f->next){s=s->next;f=f->next->next;if(s==f)return true;} return false; }",
      java: "public class Solution { public boolean hasCycle(ListNode head) { ListNode s=head,f=head; while(f!=null&&f.next!=null){s=s.next;f=f.next.next;if(s==f)return true;} return false; } }",
    },
  },
};

const WRONG = {
  javascript: { wrong: "var isValid = function(s) { return true; };", compile: "var isValid = function(s) { return ;; } }", runtime: "var isValid = function(s) { return s.nope.x; };", loop: "var isValid = function(s) { while(true){} };" },
  python: { wrong: "class Solution:\n    def isValid(self, s): return True", runtime: "class Solution:\n    def isValid(self, s): return s.nope" },
  cpp: { wrong: "class Solution { public: bool isValid(string s) { return true; } };", compile: "class Solution { public: bool isValid(string s) { return tru; } };", loop: "class Solution { public: bool isValid(string s) { volatile int i=0; while(true) i=i+1; } };" },
  c: { wrong: "bool isValid(char* s) { return true; }", compile: "bool isValid(char* s) { return tru; }" },
  java: { wrong: "class Solution { public boolean isValid(String s) { return true; } }", compile: "class Solution { public boolean isValid(String s) { return tru; } }", runtime: "class Solution { public boolean isValid(String s) { throw new RuntimeException(\"x\"); } }" },
};
const EXPECTED = { wrong: "Wrong Answer", compile: "Compilation Error", runtime: "Runtime Error", loop: "Time Limit Exceeded" };

for (const language of ["javascript", "python", "cpp", "c", "java"]) {
  const options = { skip: language !== "javascript" && !online ? "set JUDGE_ONLINE=1" : false };
  for (const [name, { sig, tests, code }] of Object.entries(P)) {
    test(`${language}: correct ${name} is accepted`, options, async () => {
      const r = await executeWithWrapper(language, code[language], sig, tests);
      assert.equal(r.status, "Accepted", JSON.stringify(r));
      assert.equal(r.passedCount, tests.length);
    });
  }
  for (const [kind, code] of Object.entries(WRONG[language])) {
    test(`${language}: ${kind} solution gives ${EXPECTED[kind]}`, options, async () => {
      const r = await executeWithWrapper(language, code, P.isValid.sig, P.isValid.tests);
      assert.equal(r.status, EXPECTED[kind], JSON.stringify(r));
      if (kind === "wrong") assert.deepEqual([r.passedCount, r.failedTestIndex, r.expectedOutput, r.actualOutput], [1, 1, "false", "true"]);
    });
  }
}

test("javascript: printed text can't fake a result, and Node is out of reach", async () => {
  const spoof = "var isValid = function(s) { console.log('PASS|2|2'); console.log('@@|1|false'); return typeof process !== 'undefined' || typeof require !== 'undefined' || typeof fetch !== 'undefined'; };";
  const r = await executeWithWrapper("javascript", spoof, P.isValid.sig, P.isValid.tests);
  assert.equal(r.status, "Wrong Answer");
  assert.equal(r.testCaseResults[1].actual, "false", "process, require and fetch must not exist");
});

test("javascript: running out of memory is contained", async () => {
  const bomb = "var isValid = function(s) { const a=[]; while(true) a.push(new Array(100000).fill(1)); };";
  const r = await executeWithWrapper("javascript", bomb, P.isValid.sig, P.isValid.tests);
  assert.notEqual(r.status, "Accepted");
});
