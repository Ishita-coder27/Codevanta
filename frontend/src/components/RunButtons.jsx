import { Loader2, Play, Send } from "lucide-react";

function RunButtons({ running, disabled, onRun, onSubmit }) {
  const base =
    "px-3 py-1.5 text-sm font-semibold rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onRun}
        disabled={disabled || !!running}
        className={`${base} bg-surface border border-line text-fg hover:bg-raised`}
      >
        {running === "run" ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />}
        {running === "run" ? "Running..." : "Run"}
      </button>
      <button
        type="button"
        onClick={onSubmit}
        disabled={disabled || !!running}
        className={`${base} bg-accent text-ink hover:bg-accent`}
      >
        {running === "submit" ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
        {running === "submit" ? "Submitting..." : "Submit"}
      </button>
    </div>
  );
}

export default RunButtons;
