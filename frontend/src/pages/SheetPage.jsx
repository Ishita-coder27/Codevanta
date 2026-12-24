import Headline from "../suite/Headline";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Check, Star } from "lucide-react";
import toast from "react-hot-toast";
import axiosInstance from "../lib/axios";
import DashboardLayout from "../components/DashboardLayout";
import DifficultyBadge from "../components/DifficultyBadge";

const FILTERS = [
  { id: "all", label: "Everything", keep: () => true },
  { id: "todo", label: "Not solved", keep: (p) => !p.solved },
  { id: "starred", label: "Starred", keep: (p) => p.starred },
];

const cheer = (solved, total) => {
  if (solved === 0) return "Every sheet starts with one. Two Sum is a good first pick.";
  if (solved === total) return "The whole sheet. You're ready for anything they ask.";
  if (solved >= total / 2) return "More than halfway. Most people never get this far.";
  return "Nice. A problem a day gets you through this.";
};

export default function SheetPage() {
  const [topics, setTopics] = useState(null);
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    axiosInstance
      .get("/sheet")
      .then(({ data }) => active && setTopics(data.topics))
      .catch((err) => active && setError(err.response?.data?.message || "We couldn't load the sheet. Please try again."));
    return () => { active = false; };
  }, []);

  const star = async (slug, starred) => {
    const mark = (value) =>
      setTopics((all) => all.map((t) => ({ ...t, problems: t.problems.map((p) => (p.slug === slug ? { ...p, starred: value } : p)) })));
    mark(starred);
    try {
      await axiosInstance.put("/sheet/star", { slug, starred });
    } catch {
      mark(!starred);
      toast.error("That star didn't save. Please try again.");
    }
  };

  const all = topics?.flatMap((t) => t.problems) || [];
  const solved = all.filter((p) => p.solved).length;
  const next = all.find((p) => p.tried && !p.solved) || all.find((p) => !p.solved);
  const { keep } = FILTERS.find((f) => f.id === filter);
  const shown = (topics || []).map((t) => ({ ...t, visible: t.problems.filter(keep) })).filter((t) => t.visible.length);

  return (
    <DashboardLayout>
      <header className="sheet-head">
        <suite-signal mood={solved ? "happy" : "idle"} style={{ "--size": "88px" }} aria-hidden="true" />
        <div>
          <h1 className="s-display"><Headline>The interview sheet</Headline></h1>
          {topics && (
            <>
              <p className="s-muted">{cheer(solved, all.length)}</p>
              <div className="s-meter" role="progressbar" aria-label="Problems solved" aria-valuenow={solved} aria-valuemin={0} aria-valuemax={all.length}>
                <span style={{ width: `${(solved / all.length) * 100}%` }} />
              </div>
            </>
          )}
        </div>
        {topics && (
          <div className="sheet-count">
            <p className="s-display"><count-up value={solved} /><span>/{all.length}</span></p>
            {next && <Link className="s-btn small" to={`/problem/${next.slug}`}>{next.tried ? "Finish" : "Next"}: {next.title}</Link>}
          </div>
        )}
      </header>

      {error && <p role="alert" className="s-card text-bad">{error}</p>}
      {!topics && !error && <p className="s-muted">Loading the sheet...</p>}

      {topics && (
        <div className="segments" role="group" aria-label="Show">
          {FILTERS.map(({ id, label }) => (
            <button key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>
              {label}
            </button>
          ))}
        </div>
      )}
      {topics && !shown.length && (
        <p className="s-card">{filter === "starred" ? "Star a problem to keep it here for later." : "Nothing left. You solved them all!"}</p>
      )}

      <div className="space-y-4">
        {shown.map(({ name, problems, visible }) => {
          const done = problems.filter((p) => p.solved).length;
          return (
            <details key={`${name}-${filter}`} className="sheet-topic" open={filter !== "all" || problems.some((p) => p.slug === next?.slug)}>
              <summary>
                <span className="s-display">{name}</span>
                <span className="s-meter" aria-hidden="true"><span style={{ width: `${(done / problems.length) * 100}%` }} /></span>
                <span className="tabular-nums">{done}/{problems.length}</span>
              </summary>
              <ul>
                {visible.map((p, i) => (
                  <li key={p.slug} className={p.solved ? "solved" : ""} style={{ "--i": i }}>
                    <span className="sheet-tick" aria-label={p.solved ? "Solved" : p.tried ? "Tried" : "Not started"} role="img">
                      {p.solved ? <Check className="size-4" /> : p.tried ? "…" : ""}
                    </span>
                    <Link to={`/problem/${p.slug}`}>{p.title}</Link>
                    <DifficultyBadge level={p.difficulty} />
                    <button
                      className={p.starred ? "starred" : ""}
                      aria-pressed={p.starred}
                      aria-label={`${p.starred ? "Unstar" : "Star"} ${p.title}`}
                      onClick={() => star(p.slug, !p.starred)}
                    >
                      <Star className="size-5" />
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          );
        })}
      </div>
    </DashboardLayout>
  );
}
