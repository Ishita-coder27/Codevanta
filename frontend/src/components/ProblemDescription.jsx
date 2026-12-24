import DifficultyBadge from "./DifficultyBadge";
import ProblemText from "./ProblemText";

function ProblemDescription({ problem }) {
  return (
    <div className="h-full overflow-y-auto custom-scrollbar p-6 bg-surface border-r border-line">
      {/* HEADER SECTION */}
      <div className="card p-6 mb-6">
        <div className="flex items-start justify-between mb-4">
          <h1 className="text-2xl font-bold text-fg">{problem.title}</h1>
          <DifficultyBadge level={problem.difficulty} />
        </div>
        {problem.tags && problem.tags.length > 0 && (
          <div className="flex gap-2 flex-wrap">
            {problem.tags.map((tag, idx) => (
              <span
                key={idx}
                className="px-2 py-1 bg-raised text-dim text-xs rounded border border-line"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-8">
        {/* DESCRIPTION TEXT */}
        <div className="prose prose-slate max-w-none">
          <p className="text-dim leading-relaxed text-sm whitespace-pre-wrap">
            <ProblemText text={problem.description} />
          </p>
        </div>

        {/* EXAMPLES SECTION */}
        <div>
          <h3 className="text-sm font-bold text-fg mb-4 uppercase tracking-wider">Examples</h3>
          <div className="space-y-4">
            {problem.examples.map((example, idx) => (
              <div key={idx} className="card p-4 rounded-xl border border-line bg-page">
                <div className="flex items-center gap-2 mb-3">
                  <span className="flex items-center justify-center size-5 rounded-full bg-accent-soft text-accent-ink text-xs font-bold">
                    {idx + 1}
                  </span>
                  <p className="font-medium text-fg text-sm">Example {idx + 1}</p>
                </div>
                
                <div className="space-y-2 font-mono text-xs">
                  <div className="flex gap-3">
                    <span className="text-accent-ink font-semibold min-w-[60px]">Input:</span>
                    <span className="text-dim">{example.input}</span>
                  </div>
                  <div className="flex gap-3">
                    <span className="text-good font-semibold min-w-[60px]">Output:</span>
                    <span className="text-dim">{example.output}</span>
                  </div>
                  {example.explanation && (
                    <div className="pt-2 mt-2 border-t border-line">
                      <p className="text-dim leading-relaxed">
                        <span className="text-dim font-semibold">Explanation:</span> {example.explanation}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* CONSTRAINTS */}
        <div>
           <h3 className="text-sm font-bold text-fg mb-4 uppercase tracking-wider">Constraints</h3>
           <div className="bg-bad-soft border border-bad rounded-xl p-4">
                <ul className="space-y-2">
                    {problem.constraints.map((constraint, idx) => (
                    <li key={idx} className="flex gap-2 text-sm text-dim font-mono">
                        <span className="text-bad">•</span>
                        <ProblemText text={constraint} />
                    </li>
                    ))}
                </ul>
           </div>
        </div>
      </div>
    </div>
  );
}

export default ProblemDescription;
