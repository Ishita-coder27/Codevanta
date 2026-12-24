import { Code2, Clock, Calendar, CheckCircle2, Trophy, ArrowRight, Zap } from "lucide-react";
import DifficultyBadge from "./DifficultyBadge";
import { formatDistanceToNow } from "date-fns";
import { useNavigate } from "react-router";

function RecentSessions({ sessions = [], isLoading, compact = false }) {
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <div className="card p-8 flex justify-center bg-surface border-line">
        <div className="size-8 rounded-full border-2 border-[var(--accent-primary)]/30 border-t-[var(--accent-primary)] animate-spin" />
      </div>
    );
  }

  if (sessions.length === 0) {
    return (
      <div className="card p-8 text-center space-y-4 bg-surface border-line">
        <div className="size-16 mx-auto rounded-full bg-page flex items-center justify-center">
          <Clock className="size-8 text-dim" />
        </div>
        <div className="space-y-1">
          <p className="font-semibold text-fg">No recent history</p>
          <p className="text-sm text-dim">Your completed sessions will appear here.</p>
        </div>
      </div>
    );
  }

  // If compact mode (for dashboard list view if needed, though DashboardPage implements its own table now)
  if (compact) {
    return (
      <div className="space-y-3">
        {sessions.slice(0, 5).map((session) => (
          <div
            key={session._id}
            className="group flex items-center gap-3 p-3 rounded-lg bg-surface border border-line hover:border-accent hover:bg-accent-soft transition-all cursor-pointer shadow-sm"
            onClick={() => navigate(`/session/${session._id}`)}
          >
            <div className={`size-10 rounded-lg flex items-center justify-center shrink-0 ${
              session.status === "completed" 
                ? "bg-good-soft text-good" 
                : "bg-accent-soft text-accent-ink"
            }`}>
              {session.status === "completed" ? (
                <CheckCircle2 className="size-5" />
              ) : (
                <Zap className="size-5" />
              )}
            </div>
            
            <div className="flex-1 min-w-0">
              <h4 className="font-medium text-sm text-fg truncate group-hover:text-accent-ink transition-colors">
                {session.problem}
              </h4>
              <p className="text-xs text-dim truncate">
                {formatDistanceToNow(new Date(session.createdAt), { addSuffix: true })}
              </p>
            </div>
            
            <ArrowRight className="size-4 text-dim opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all" />
          </div>
        ))}
      </div>
    );
  }

  // Full view (grid layout for History Page)
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {sessions.map((session) => (
        <div
          key={session._id}
          className="card p-6 flex flex-col h-full group hover:shadow-md hover:border-accent transition-all bg-surface"
          onClick={() => navigate(`/session/${session._id}`)}
        >
          {/* Header */}
          <div className="flex items-start justify-between mb-4">
            <div className={`size-12 rounded-xl flex items-center justify-center shrink-0 ${
              session.status === "completed"
                ? "bg-good-soft text-good"
                : "bg-accent-soft text-accent-ink"
            }`}>
              {session.status === "completed" ? (
                <Trophy className="size-6" />
              ) : (
                <Zap className="size-6" />
              )}
            </div>
            <DifficultyBadge level={session.difficulty} />
          </div>

          {/* Content */}
          <div className="flex-1 mb-6">
            <h3 className="font-bold text-lg mb-2 text-fg group-hover:text-accent-ink transition-colors line-clamp-1">
              {session.problem}
            </h3>
            <div className="flex flex-col gap-2 text-sm text-dim">
              <div className="flex items-center gap-2">
                <Calendar className="size-4" />
                <span>{new Date(session.createdAt).toLocaleDateString()}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="size-4" />
                <span>{formatDistanceToNow(new Date(session.createdAt), { addSuffix: true })}</span>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="pt-4 border-t border-line flex items-center justify-between mt-auto">
            <span className={`text-xs font-semibold uppercase tracking-wider ${
              session.status === "completed" ? "text-good" : "text-accent-ink"
            }`}>
              {session.status}
            </span>
            <button className="text-sm font-medium text-dim group-hover:text-accent-ink transition-colors flex items-center gap-1">
              Details <ArrowRight className="size-3" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

export default RecentSessions;
