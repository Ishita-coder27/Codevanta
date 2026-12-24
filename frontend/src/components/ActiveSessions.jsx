import {
  ArrowRight,
  Code2,
  Crown,
  Users,
  Loader2,
  Clock,
  Sparkles,
  Copy,
  CheckCircle
} from "lucide-react";
import { Link } from "react-router";
import DifficultyBadge from "./DifficultyBadge";
import { useState } from "react";

function ActiveSessions({ sessions = [], isLoading, isUserInSession }) {
  const [copiedCode, setCopiedCode] = useState(null);

  const handleCopyCode = async (code, sessionId) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(sessionId);
      setTimeout(() => setCopiedCode(null), 2000);
    } catch (error) {
      console.error("Failed to copy code:", error);
    }
  };

  if (isLoading) {
    return (
      <div className="card p-12 flex flex-col items-center justify-center gap-4 min-h-[200px] bg-surface border-line">
        <Loader2 className="size-8 animate-spin text-[var(--accent-primary)]" />
        <p className="text-[var(--text-secondary)] text-sm animate-pulse">Scanning active sessions...</p>
      </div>
    );
  }

  if (sessions.length === 0) {
    return (
      <div className="card p-12 flex flex-col items-center justify-center text-center gap-6 min-h-[200px] bg-surface border-line">
        <div className="size-16 rounded-full bg-page flex items-center justify-center">
          <Sparkles className="size-8 text-dim" />
        </div>
        <div>
          <h3 className="text-lg font-semibold mb-1 text-fg">No Active Sessions</h3>
          <p className="text-dim text-sm max-w-sm mx-auto">
            It's quiet right now. Why not start a new session?
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3">
      {sessions.map((session) => (
        <div
          key={session._id}
          className="card p-4 group transition-all duration-200 hover:border-accent hover:shadow-md bg-surface border-line"
        >
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            
            {/* Session Info */}
            <div className="flex items-start gap-4 flex-1 w-full">
              <div className="relative shrink-0">
                <div className="size-12 rounded-lg bg-page border border-line flex items-center justify-center group-hover:bg-accent-soft transition-colors">
                  <Code2 className="size-6 text-dim group-hover:text-accent-ink transition-colors" />
                </div>
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-semibold text-base text-fg truncate group-hover:text-[var(--accent-primary)] transition-colors">
                    {session.problem}
                  </h3>
                  <DifficultyBadge level={session.difficulty} />
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-dim">
                  <div className="flex items-center gap-1" title="Host">
                    <Crown className="size-3 text-warn" />
                    <span className="font-medium">
                      {session.host?.name || "Host"}
                    </span>
                  </div>

                  <div className="w-1 h-1 rounded-full bg-raised" />

                  <div className="flex items-center gap-1" title="Participants">
                    <Users className="size-3" />
                    <span>
                      {session.participant ? "2/2" : "1/2"}
                    </span>
                  </div>

                  <div className="w-1 h-1 rounded-full bg-raised" />

                  <div className="flex items-center gap-1" title="Created">
                    <Clock className="size-3" />
                    <span>Now</span>
                  </div>

                  {session.joinCode && (
                    <>
                      <div className="w-1 h-1 rounded-full bg-raised" />
                      <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-accent-soft border border-accent">
                        <span className="font-mono font-semibold text-accent-ink text-[11px] tracking-wide">
                          {session.joinCode}
                        </span>
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            handleCopyCode(session.joinCode, session._id);
                          }}
                          className="p-0.5 rounded hover:bg-accent-soft transition-colors"
                          title="Copy join code"
                        >
                          {copiedCode === session._id ? (
                            <CheckCircle className="size-3 text-good" />
                          ) : (
                            <Copy className="size-3 text-accent-ink" />
                          )}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Action Button */}
            <div className="w-full sm:w-auto mt-2 sm:mt-0">
              {session.participant && !isUserInSession(session) ? (
                <button
                  disabled
                  className="w-full sm:w-auto px-4 py-2 rounded-lg bg-page text-dim text-xs font-semibold uppercase tracking-wider cursor-not-allowed border border-line flex items-center justify-center gap-2"
                >
                  Full
                </button>
              ) : (
                <Link
                  to={`/session/${session._id}`}
                  className="btn-primary w-full sm:w-auto py-2 px-4 text-xs uppercase tracking-wider font-bold shadow-none hover:shadow-lg "
                >
                  {isUserInSession(session) ? "Rejoin" : "Join"}
                </Link>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default ActiveSessions;
