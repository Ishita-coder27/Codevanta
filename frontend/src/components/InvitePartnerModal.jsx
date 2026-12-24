import DifficultyBadge from "./DifficultyBadge";
import { Check, Copy, Mail, X, Link, MessageCircle, MessageSquare } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";

function InvitePartnerModal({ isOpen, onClose, activeSessions }) {
  const [copiedId, setCopiedId] = useState(null);

  if (!isOpen) return null;

  const handleCopy = (sessionId) => {
    const inviteLink = `${window.location.origin}/session/${sessionId}`;
    navigator.clipboard.writeText(inviteLink);
    setCopiedId(sessionId);
    toast.success("Link copied to clipboard!");
    
    setTimeout(() => {
      setCopiedId(null);
    }, 2000);
  };

  const handleWhatsAppShare = (sessionId) => {
    const inviteLink = `${window.location.origin}/session/${sessionId}`;
    const message = `Hey! Join my coding session on CodeVanta: ${inviteLink}`;
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, "_blank");
  };

  const handleEmailShare = (sessionId) => {
    const inviteLink = `${window.location.origin}/session/${sessionId}`;
    const subject = "Join my CodeVanta Coding Session";
    const body = `Hi!\n\nI'd like to invite you to join my coding session on CodeVanta.\n\nClick here to join: ${inviteLink}\n\nSee you there!`;
    const mailtoUrl = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailtoUrl;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-raised transition-opacity" 
        onClick={onClose}
      />

      {/* Modal Content */}
      <div className="relative w-full max-w-2xl bg-surface border border-line rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-line bg-surface shrink-0">
          <div>
            <h3 className="text-xl font-bold text-fg">Invite a Partner</h3>
            <p className="text-sm text-dim mt-1">Share the link to start pair programming</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-dim hover:bg-raised hover:text-dim transition-colors"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto bg-page">
          {activeSessions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="size-16 rounded-2xl bg-surface border border-line shadow-sm flex items-center justify-center mb-4">
                <MessageSquare className="size-8 text-dim" />
              </div>
              <h3 className="text-lg font-bold mb-1 text-fg">No Active Sessions</h3>
              <p className="text-dim max-w-xs mx-auto">
                Create a session first to invite partners to join you!
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="space-y-4">
                {activeSessions.map((session) => (
                  <div
                    key={session._id}
                    className="p-4 rounded-xl bg-surface border border-line shadow-sm"
                  >
                    {/* Session Info */}
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h4 className="font-bold text-fg">{session.problem}</h4>
                        <div className="flex items-center gap-2 mt-1 text-xs text-dim">
                          <DifficultyBadge level={session.difficulty} />
                          <span>•</span>
                          <span>{session.participant ? "2/2" : "1/2"} participants</span>
                        </div>
                      </div>
                      <span className="px-2 py-1 text-xs font-bold rounded bg-good-soft text-good border border-good uppercase tracking-wider">
                        Active
                      </span>
                    </div>

                    {/* Link Display */}
                    <div className="flex items-center gap-2 p-2 rounded-lg bg-page border border-line mb-4">
                      <div className="p-1.5 rounded-md bg-surface border border-line text-dim shadow-sm">
                        <Link className="size-4" />
                      </div>
                      <div className="flex-1 text-sm text-dim truncate font-mono">
                        {`${window.location.origin}/session/${session._id}`}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        onClick={() => handleCopy(session._id)}
                        className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-medium transition-all shadow-sm ${
                          copiedId === session._id
                            ? "bg-good text-ink border border-good"
                            : "bg-surface border border-line text-fg hover:border-line hover:bg-page"
                        }`}
                      >
                        {copiedId === session._id ? (
                          <>
                            <Check className="size-4" />
                            Copied!
                          </>
                        ) : (
                          <>
                            <Copy className="size-4" />
                            Copy Link
                          </>
                        )}
                      </button>

                      <div className="grid grid-cols-2 gap-3">
                        <button
                          onClick={() => handleWhatsAppShare(session._id)}
                          className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-surface border border-line text-fg hover:bg-[#25D366] hover:text-ink hover:border-[#25D366] transition-all group shadow-sm"
                          title="Share via WhatsApp"
                        >
                          <MessageCircle className="size-4 text-[#25D366] group-hover:text-ink transition-colors" />
                        </button>

                        <button
                          onClick={() => handleEmailShare(session._id)}
                          className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-surface border border-line text-fg hover:bg-accent hover:text-ink hover:border-accent transition-all group shadow-sm"
                          title="Share via Email"
                        >
                          <Mail className="size-4 text-accent-ink group-hover:text-ink transition-colors" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-line bg-surface flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl text-sm font-medium text-dim hover:text-fg hover:bg-raised transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default InvitePartnerModal;
