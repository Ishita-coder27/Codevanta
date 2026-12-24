// Runs a learner's JavaScript inside QuickJS (compiled to WebAssembly). The code
// has no access to Node, the network, files or environment variables. It lives in
// a worker thread so that a slow solution never blocks the rest of the server.
import { parentPort, workerData } from "node:worker_threads";
import { getQuickJS, shouldInterruptAfterDeadline } from "quickjs-emscripten";

const MAX_OUTPUT = 64 * 1024;

const { code, timeoutMs } = workerData;
const QuickJS = await getQuickJS();
const runtime = QuickJS.newRuntime();
runtime.setMemoryLimit(64 * 1024 * 1024);
runtime.setMaxStackSize(1024 * 1024);
const deadline = Date.now() + timeoutMs;
runtime.setInterruptHandler(shouldInterruptAfterDeadline(deadline));

const vm = runtime.newContext();
let output = "";

const log = vm.newFunction("log", (...args) => {
  if (output.length > MAX_OUTPUT) return;
  const text = args.map((arg) => {
    const value = vm.dump(arg);
    return typeof value === "string" ? value : JSON.stringify(value) ?? String(value);
  });
  output += `${text.join(" ")}\n`;
});
const consoleObject = vm.newObject();
for (const name of ["log", "error", "warn", "info"]) vm.setProp(consoleObject, name, log);
vm.setProp(vm.global, "console", consoleObject);

const result = vm.evalCode(code, "solution.js");
if (result.error) {
  const error = vm.dump(result.error);
  const timedOut = Date.now() >= deadline;
  parentPort.postMessage({
    kind: timedOut ? "timeout" : error?.name === "SyntaxError" ? "compile" : "runtime",
    output,
    error: error?.message ? `${error.name}: ${error.message}` : String(error),
  });
} else {
  parentPort.postMessage({ kind: "ok", output });
}
