/** One labelled value of a test, as code. */
export default function RunValue({ label, value }) {
  return (
    <div className="run-value">
      <span>{label}</span>
      <pre>{typeof value === "object" ? JSON.stringify(value) : String(value)}</pre>
    </div>
  );
}
