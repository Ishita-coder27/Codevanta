import { CheckIcon, CopyIcon, MailIcon, XIcon, ShareIcon, KeyRound, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import axiosInstance from "../lib/axios";

function InviteToSessionModal({ isOpen, onClose, sessionId, joinCode: propJoinCode }) {
  const [copied, setCopied] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(false);

  // Fetch session details to get join code only if not provided as prop
  useEffect(() => {
    const fetchSession = async () => {
      if (!isOpen || !sessionId || propJoinCode) return;
      
      try {
        setLoading(true);
        const response = await axiosInstance.get(`/sessions/${sessionId}`);
        setSession(response.data.session);
      } catch (error) {
        console.error("Error fetching session:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchSession();
  }, [isOpen, sessionId, propJoinCode]);

  if (!isOpen) return null;

  const inviteLink = `${window.location.origin}/session/${sessionId}`;
  const joinCode = propJoinCode || session?.joinCode;

  const handleCopy = () => {
    navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    toast.success("Link copied to clipboard!");
    
    setTimeout(() => {
      setCopied(false);
    }, 2000);
  };

  const handleCopyCode = () => {
    if (!joinCode) return;
    navigator.clipboard.writeText(joinCode);
    setCopiedCode(true);
    toast.success("Code copied to clipboard!");
    
    setTimeout(() => {
      setCopiedCode(false);
    }, 2000);
  };

  const handleWhatsAppShare = () => {
    const codeText = joinCode ? ` or use code: ${joinCode}` : "";
    const message = `Hey! Join my coding session on CodeVanta: ${inviteLink}${codeText}`;
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, "_blank");
  };

  const handleEmailShare = () => {
    const codeText = joinCode ? `\n\nOr join using code: ${joinCode}` : "";
    const subject = "Join my CodeVanta Coding Session";
    const body = `Hi!\n\nI'd like to invite you to join my coding session on CodeVanta.\n\nClick here to join: ${inviteLink}${codeText}\n\nSee you there!`;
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

      <div className="relative w-full max-w-md bg-surface border border-line rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-line bg-surface">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-accent-soft flex items-center justify-center">
              <ShareIcon className="size-5 text-accent-ink" />
            </div>
            <h3 className="font-bold text-xl text-fg">Invite to Session</h3>
          </div>
          <button
            onClick={onClose}
            className="size-8 rounded-lg hover:bg-raised flex items-center justify-center transition-colors text-dim hover:text-fg"
          >
            <XIcon className="size-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="size-6 animate-spin text-accent-ink" />
            </div>
          ) : (
            <>
              <p className="text-sm text-dim">
                Share this link or code to invite someone to join your session
              </p>

              {/* Join Code Section */}
              {joinCode && (
                <div className="space-y-2">
                  <label className="text-xs font-medium text-dim uppercase tracking-wider flex items-center gap-1.5">
                    <KeyRound className="size-3.5" />
                    Join Code
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 bg-gradient-to-r from-accent to-accent border-2 border-accent px-4 py-3 rounded-xl">
                      <span className="text-2xl font-mono font-bold text-fg tracking-widest">
                        {joinCode}
                      </span>
                    </div>
                    <button
                      onClick={handleCopyCode}
                      className="px-4 py-3 rounded-xl bg-surface border-2 border-line hover:bg-page transition-all flex items-center justify-center"
                      title="Copy code"
                    >
                      {copiedCode ? (
                        <CheckIcon className="size-5 text-good" />
                      ) : (
                        <CopyIcon className="size-5 text-dim" />
                      )}
                    </button>
                  </div>
                </div>
              )}
              
              {/* Session Link */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-dim uppercase tracking-wider">
                  Invite Link
                </label>
                <div className="bg-page border border-line px-3 py-3 rounded-xl text-sm break-all font-mono text-fg">
                  {inviteLink}
                </div>
              </div>

              {/* Copy Link Button */}
              <button
                onClick={handleCopy}
                className="w-full px-5 py-3 text-sm font-semibold rounded-xl bg-gradient-to-r from-accent via-accent to-accent hover:from-accent hover:to-accent text-ink transition-all shadow-lg flex items-center justify-center gap-2"
              >
                {copied ? (
                  <>
                    <CheckIcon className="size-5" />
                    Copied!
                  </>
                ) : (
                  <>
                    <CopyIcon className="size-5" />
                    Copy Invite Link
                  </>
                )}
              </button>

              {/* Share Buttons */}
              <div className="pt-2 border-t border-line">
                <p className="text-xs text-dim mb-3 text-center">Or share via</p>
                <div className="flex items-center gap-3">
                  <button
                    onClick={handleWhatsAppShare}
                    className="flex-1 px-4 py-3 text-sm font-medium rounded-xl bg-[#25D366] text-ink hover:bg-[#20BA5A] transition-all flex items-center justify-center gap-2 shadow-sm hover:shadow-md"
                  >
                    <svg className="size-5" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.890-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                    </svg>
                    WhatsApp
                  </button>

                  <button
                    onClick={handleEmailShare}
                    className="flex-1 px-4 py-3 text-sm font-medium rounded-xl bg-accent text-ink hover:bg-accent transition-all flex items-center justify-center gap-2 shadow-sm hover:shadow-md"
                  >
                    <MailIcon className="size-5" />
                    Email
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default InviteToSessionModal;
