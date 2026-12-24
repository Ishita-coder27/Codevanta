import { randomBytes } from "node:crypto";
import { Worker } from "node:worker_threads";
import { generateProgram, gradeOutput } from "./codeWrappers.js";
import { ENV } from "./env.js";

/**
 * Where code runs:
 * - JavaScript runs on this server, in a sealed WebAssembly sandbox.
 * - Other languages run on Compiler Explorer (godbolt.org), a free public service.
 * - If PISTON_API_URL is set, everything runs on your own Piston server instead.
 *
 * Every runner answers { kind, output, error }, where kind is one of
 * "ok" | "compile" | "runtime" | "timeout". It throws RunnerUnavailable when the
 * service itself is the problem, so learners aren't blamed for an outage.
 */

const JS_TIMEOUT_MS = 5000;
const HTTP_TIMEOUT_MS = 30000;

export class RunnerUnavailable extends Error {}

const BUSY_WAITS_MS = [1500, 4000]; // the public service limits how fast one server may ask
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function postJson(url, body) {
  const { host } = new URL(url);
  for (let attempt = 0; ; attempt++) {
    let response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(HTTP_TIMEOUT_MS),
      });
      if (response.ok) return await response.json();
    } catch (error) {
      throw new RunnerUnavailable(`${host}: ${error.message}`);
    }
    if (response.status !== 429 || attempt === BUSY_WAITS_MS.length) {
      throw new RunnerUnavailable(`${host} answered ${response.status}`);
    }
    await wait(BUSY_WAITS_MS[attempt]);
  }
}

/* --------------------------- JavaScript sandbox --------------------------- */

function runInSandbox(code) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./jsSandbox.worker.js", import.meta.url), {
      workerData: { code, timeoutMs: JS_TIMEOUT_MS },
      env: {},
    });
    // Backup in case the sandbox itself gets stuck.
    const timer = setTimeout(() => finish(resolve, { kind: "timeout", output: "" }), JS_TIMEOUT_MS + 3000);
    const finish = (settle, value) => {
      clearTimeout(timer);
      worker.terminate();
      settle(value);
    };
    worker.once("message", (result) => finish(resolve, result));
    worker.once("error", (error) => finish(reject, new RunnerUnavailable(`sandbox: ${error.message}`)));
  });
}

/* ---------------------------- Compiler Explorer --------------------------- */

const COMPILERS = {
  cpp: { id: "g132", lang: "c++", args: "-std=c++20 -O1" },
  c: { id: "cg132", lang: "c", args: "-std=c17 -O1 -lm" },
  python: { id: "python312", lang: "python", args: "" },
  java: { id: "java2100", lang: "java", args: "" },
};

// eslint-disable-next-line no-control-regex
const ANSI = /\u001b\[[0-9;]*[A-Za-z]/g;
const joinLines = (lines) => (lines || []).map((l) => l.text).join("\n").replace(ANSI, "").trim();

async function runOnCompilerExplorer(language, code) {
  const compiler = COMPILERS[language];
  const data = await postJson(`https://godbolt.org/api/compiler/${compiler.id}/compile`, {
    source: code,
    lang: compiler.lang,
    options: {
      userArguments: compiler.args,
      executeParameters: { args: "", stdin: "" },
      compilerOptions: { executorRequest: true },
      filters: { execute: true },
    },
  });

  if (data.didExecute === false) {
    const message = joinLines(data.buildResult?.stderr) || joinLines(data.stderr);
    return { kind: data.buildResult?.timedOut ? "timeout" : "compile", output: "", error: message };
  }
  const output = joinLines(data.stdout);
  if (data.timedOut) return { kind: "timeout", output };
  if (data.code !== 0) return { kind: "runtime", output, error: joinLines(data.stderr) };
  return { kind: "ok", output };
}

/* --------------------------- Your own Piston ------------------------------ */

const PISTON_LANGUAGES = { javascript: "javascript", python: "python", java: "java", cpp: "c++", c: "c" };
const EXTENSIONS = { javascript: "js", python: "py", java: "java", cpp: "cpp", c: "c" };

async function runOnPiston(language, code) {
  const data = await postJson(`${ENV.PISTON_API_URL.replace(/\/+$/, "")}/execute`, {
    language: PISTON_LANGUAGES[language],
    version: "*",
    files: [{ name: `Main.${EXTENSIONS[language]}`, content: code }],
  });
  if (data.compile && data.compile.code !== 0) {
    return { kind: "compile", output: "", error: data.compile.stderr || data.compile.output };
  }
  const { stdout = "", stderr = "", code: exitCode, signal } = data.run;
  if (signal === "SIGKILL") return { kind: "timeout", output: stdout };
  if (exitCode !== 0) return { kind: "runtime", output: stdout, error: stderr };
  return { kind: "ok", output: stdout };
}

export function executeCode(language, code) {
  if (!PISTON_LANGUAGES[language]) throw new Error(`Unsupported language: ${language}`);
  if (ENV.PISTON_API_URL) return runOnPiston(language, code);
  return language === "javascript" ? runInSandbox(code) : runOnCompilerExplorer(language, code);
}

const FAILURES = {
  compile: { status: "Compilation Error", message: "Your code did not compile" },
  runtime: { status: "Runtime Error", message: "Your code stopped with an error" },
  timeout: { status: "Time Limit Exceeded", message: "Your code took too long to finish" },
};

/** Runs a learner's function against the test cases and gives the verdict. */
export async function executeWithWrapper(language, userCode, functionSignature, testCases, anyOrder) {
  // A fresh marker per run, so printed text can't be mistaken for a result.
  const mark = `@@${randomBytes(8).toString("hex")}|`;
  const program = generateProgram(language, userCode, functionSignature, testCases, mark);
  const run = await executeCode(language, program);
  const results = gradeOutput(run.output || "", testCases, mark, anyOrder);

  const passedCount = results.filter((r) => r.passed).length;
  const failedTestIndex = results.findIndex((r) => !r.passed);
  const verdict = { passedCount, totalCount: testCases.length, testCaseResults: results };

  // A wrong answer that was printed before a crash is the more useful message.
  const firstFailure = results[failedTestIndex];
  if (run.kind !== "ok" && !firstFailure?.ran) {
    const { status, message } = FAILURES[run.kind];
    return {
      ...verdict,
      status,
      failedTestIndex: run.kind === "compile" ? null : failedTestIndex,
      expectedOutput: null,
      actualOutput: null,
      errorMessage: (run.error || message).slice(0, 4000),
    };
  }
  if (failedTestIndex === -1) {
    return { ...verdict, status: "Accepted", failedTestIndex: null, expectedOutput: null, actualOutput: null, errorMessage: null };
  }
  return {
    ...verdict,
    status: firstFailure.ran ? "Wrong Answer" : "Runtime Error",
    failedTestIndex,
    expectedOutput: firstFailure.expected,
    actualOutput: firstFailure.actual,
    errorMessage: firstFailure.ran ? null : "Your code ended before it returned a result",
  };
}
