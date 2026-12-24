import { Loader2, CheckCircle2, XCircle } from "lucide-react";

function OutputPanel({ output, testResults, isRunning }) {
  // Use testResults if available, otherwise fall back to output
  const data = testResults || output;
  
  // Handle new online judge result format
  const status = data?.status;
  const passedCount = data?.passed || data?.passedCount || 0;
  const totalCount = data?.total || data?.totalCount || 0;
  const results = data?.testCaseResults || data?.results || [];
  const errorMessage = data?.errorMessage || data?.error;
  const runtime = data?.runtime;
  const simpleOutput = data?.output;

  // Find first failed test
  const failedTest = results.find(r => !r.passed);
  const failedTestIndex = failedTest ? results.indexOf(failedTest) : null;

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-end px-4 py-3 border-b border-line bg-page">
        {isRunning && (
          <div className="flex items-center gap-2 text-sm text-dim">
            <Loader2 className="size-4 animate-spin" />
            Running...
          </div>
        )}
      </div>

      <div className="flex-1 overflow-auto p-4">
        {status ? (
          <div className="space-y-4">
            {/* Status Badge */}
            <div className={`p-4 rounded-lg border-2 ${
              status === "Accepted" ? "bg-good-soft border-good" :
              status === "Wrong Answer" ? "bg-bad-soft border-bad" :
              status === "Runtime Error" ? "bg-accent-soft border-accent" :
              status === "Compilation Error" ? "bg-warn-soft border-warn" :
              "bg-accent-soft border-accent"
            }`}>
              <div className="flex items-center gap-2 mb-2">
                {status === "Accepted" ? (
                  <CheckCircle2 className="size-6 text-good" />
                ) : (
                  <XCircle className="size-6 text-bad" />
                )}
                <span className="text-lg font-bold">{status}</span>
              </div>
              <div className="text-sm font-medium">
                Test Cases Passed: {passedCount} / {totalCount}
              </div>
              {runtime > 0 && (
                <div className="text-xs text-dim mt-1">
                  Runtime: {runtime}ms
                </div>
              )}
            </div>

            {/* Error or Failed Test Details */}
            {status !== "Accepted" && (
              <div className="p-4 bg-page rounded-lg border border-line">
                {errorMessage ? (
                  <div>
                    <h4 className="text-sm font-semibold text-bad mb-2">Error Message:</h4>
                    <pre className="text-xs bg-bad-soft p-3 rounded text-bad overflow-x-auto">{errorMessage}</pre>
                  </div>
                ) : failedTest ? (
                  <div className="space-y-3">
                    <h4 className="text-sm font-semibold text-fg">Failed at Test Case {failedTestIndex + 1}</h4>
                    <div>
                      <span className="text-xs font-medium text-dim">Input:</span>
                      <pre className="mt-1 p-2 bg-surface rounded text-xs text-fg">{failedTest.input}</pre>
                    </div>
                    <div>
                      <span className="text-xs font-medium text-dim">Expected:</span>
                      <pre className="mt-1 p-2 bg-surface rounded text-xs text-fg">{failedTest.expected}</pre>
                    </div>
                    <div>
                      <span className="text-xs font-medium text-dim">Your Output:</span>
                      <pre className="mt-1 p-2 bg-bad-soft rounded text-xs text-bad">{failedTest.actual ?? "No result"}</pre>
                    </div>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        ) : errorMessage ? (
          <div className="space-y-3">
            <div className="p-4 bg-bad-soft rounded-lg border-2 border-bad">
              <div className="flex items-center gap-2 mb-2">
                <XCircle className="size-6 text-bad" />
                <span className="text-lg font-bold text-bad">Error</span>
              </div>
            </div>
            <div className="p-4 bg-page rounded-lg border border-line">
              <h4 className="text-sm font-semibold text-bad mb-2">Error Message:</h4>
              <pre className="text-xs bg-bad-soft p-3 rounded text-bad overflow-x-auto whitespace-pre-wrap">{errorMessage}</pre>
            </div>
            {simpleOutput && (
              <div className="p-4 bg-page rounded-lg border border-line">
                <h4 className="text-sm font-semibold text-fg mb-2">Output:</h4>
                <pre className="text-xs bg-surface p-3 rounded text-fg overflow-x-auto whitespace-pre-wrap">{simpleOutput}</pre>
              </div>
            )}
          </div>
        ) : simpleOutput ? (
          <div className="space-y-3">
            <div className="p-4 bg-good-soft rounded-lg border-2 border-good">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-6 text-good" />
                <span className="text-lg font-bold text-good">Success</span>
              </div>
            </div>
            <div className="p-4 bg-page rounded-lg border border-line">
              <h4 className="text-sm font-semibold text-fg mb-2">Output:</h4>
              <pre className="text-sm text-fg font-mono bg-surface p-3 rounded overflow-x-auto whitespace-pre-wrap">{simpleOutput}</pre>
            </div>
          </div>
        ) : (
          <p className="text-sm text-dim">
            {isRunning ? "Running your code..." : "Press Run to try the example tests, or Submit to check every test."}
          </p>
        )}
      </div>
    </div>
  );
}

export default OutputPanel;
