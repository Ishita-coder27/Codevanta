import RunValue from "./RunValue";

const SEARCHING = 14; // cells to show while the number of tests isn't known yet
const LOOK = { Accepted: "good", "Time Limit Exceeded": "warn", "Compilation Error": "warn", "Runtime Error": "warn" };

/** Which tests passed, in order. Hidden tests come without their results, so the known failure is placed and the rest go last. */
function marksOf({ passedCount = 0, totalCount = 0, testCaseResults = [], failedTestIndex = -1 }) {
  if (testCaseResults.length === totalCount) return testCaseResults.map((test) => test.passed);
  const failed = new Set(failedTestIndex >= 0 ? [failedTestIndex] : []);
  for (let i = totalCount - 1; failed.size < totalCount - passedCount; i--) failed.add(i);
  return Array.from({ length: totalCount }, (_, i) => !failed.has(i));
}

/** What running the code did: one cell per test, checked one after another, then the details. */
export default function RunResult({ output, running, testCount }) {
  if (running) {
    return (
      <div className="run" role="status">
        <div className="run-cells searching" aria-hidden="true">
          {Array.from({ length: testCount || SEARCHING }, (_, i) => <span key={i} style={{ "--i": i }} />)}
        </div>
        <p className="s-muted">{running === "submit" ? "Checking every test..." : "Running the example tests..."}</p>
      </div>
    );
  }
  if (!output) return <p className="s-muted">Press Run to try the example tests, or Submit to check every test.</p>;

  const { status, passedCount = 0, totalCount = 0, testCaseResults = [], errorMessage, runtime, failedTestIndex = -1, expectedOutput, actualOutput } = output;
  const marks = marksOf(output);
  // Submitting also runs hidden tests. The first one that failed is worth showing.
  const hidden = failedTestIndex >= 0 && testCaseResults.length < totalCount && testCaseResults.every((test) => test.passed) && expectedOutput != null;
  const look = LOOK[status] || "bad";

  return (
    <div className="run" key={JSON.stringify([status, passedCount, runtime])}>
      <header className={`run-head ${look}`}>
        <strong role="status">{status}</strong>
        {totalCount > 0 && (
          <>
            <div className="run-cells" aria-hidden="true">{marks.map((passed, i) => <span key={i} className={passed ? "pass" : "fail"} style={{ "--i": i }} />)}</div>
            <span>{passedCount} of {totalCount} tests passed{runtime > 0 && `, ${Math.round(runtime)} ms`}</span>
          </>
        )}
      </header>
      {errorMessage && <pre className="run-error">{errorMessage}</pre>}
      {testCaseResults.length > 0 && (
        <ol className="run-tests">
          {testCaseResults.map((test, i) => (
            <li key={i} className={test.passed ? "pass" : "fail"} style={{ "--i": i }}>
              <RunValue label="Input" value={test.input} />
              <RunValue label="Expected" value={test.expected} />
              {!test.passed && test.actual != null && <RunValue label="Yours" value={test.actual} />}
            </li>
          ))}
        </ol>
      )}
      {hidden && (
        <div className="run-hidden">
          <p>Hidden test {failedTestIndex + 1} failed</p>
          <RunValue label="Expected" value={expectedOutput} />
          {actualOutput != null && <RunValue label="Yours" value={actualOutput} />}
        </div>
      )}
    </div>
  );
}
