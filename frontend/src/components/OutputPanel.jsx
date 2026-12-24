import RunResult from "./RunResult";

/** The result pane of a live session. */
export default function OutputPanel({ output, running }) {
  return <div className="h-full overflow-auto p-4"><RunResult output={output} running={running} /></div>;
}
