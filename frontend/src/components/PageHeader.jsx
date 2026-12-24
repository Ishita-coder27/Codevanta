import DifficultyBadge from "./DifficultyBadge";
import { ArrowLeftIcon, ShareIcon, LogOutIcon, PhoneOffIcon } from "lucide-react";

function PageHeader({ 
  title, 
  subtitle, 
  onBack, 
  difficulty,
  status,
  isHost,
  onInvite,
  onEndSession,
  isLoading
}) {
  return (
    <div className="h-16 border-b border-line flex items-center justify-between px-6 bg-surface z-10">
      <div className="flex items-center gap-4">
        <button 
          onClick={onBack}
          className="p-2 hover:bg-raised rounded-lg transition-colors text-dim hover:text-fg"
        >
          <ArrowLeftIcon className="size-5" />
        </button>
        <div>
          <h1 className="font-bold text-lg leading-tight truncate max-w-md text-fg">
            {title}
          </h1>
          {subtitle && (
            <div className="flex items-center gap-2 text-xs text-dim">
              <span>{subtitle}</span>
              {status && (
                <>
                  <span className="w-1 h-1 bg-raised rounded-full"></span>
                  <span className={status.isOnline ? "text-good font-medium" : "text-warn font-medium"}>
                    {status.text}
                  </span>
                </>
              )}
            </div>
          )}
        </div>
        <DifficultyBadge level={difficulty} />
      </div>

      <div className="flex items-center gap-3">
        {isHost && onInvite && (
          <button
            onClick={onInvite}
            className="btn-secondary py-2 px-3 text-sm h-9 border-line hover:bg-raised"
          >
            <ShareIcon className="size-4" />
            <span className="hidden sm:inline">Invite</span>
          </button>
        )}
        
        {isHost && onEndSession && (
          <button
            onClick={onEndSession}
            disabled={isLoading}
            className="btn-secondary py-2 px-3 text-sm h-9 border-line hover:bg-bad-soft hover:border-bad text-bad disabled:opacity-50"
          >
            <PhoneOffIcon className="size-4" />
            <span className="hidden sm:inline">End Session</span>
          </button>
        )}
      </div>
    </div>
  );
}

export default PageHeader;
