import { useEffect, useState } from 'react';
import { Check, Copy, Share2, X } from 'lucide-react';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  publicUrl: string;
  displayName: string;
}

export function ShareModal({
  isOpen,
  onClose,
  publicUrl,
  displayName,
}: ShareModalProps) {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const shareMessage = `Check out ${displayName}'s links! ${publicUrl}`;

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCopy = async () => {
    setCopyFailed(false);
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopyFailed(true);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${displayName} | LinkWazzAndVenn`,
          text: `Check out ${displayName}'s links!`,
          url: publicUrl,
        });
        onClose();
      } catch {
        // User cancelled or share failed; modal stays open for manual copy
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Share2 className="w-5 h-5 text-[#6EB4FF]" aria-hidden="true" />
            <h2
              id="share-modal-title"
              className="text-base font-semibold text-[#172B4D] dark:text-[#F1F5F9]"
            >
              Share Profile
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Share modal"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-sm text-[#64748B] dark:text-slate-400">
            {shareMessage}
          </p>

          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={publicUrl}
              onFocus={(e) => e.currentTarget.select()}
              aria-label="Public profile URL"
              className="flex-1 min-w-0 px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F4F9FF] dark:bg-slate-900 text-[#172B4D] dark:text-slate-100"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#2574DB] hover:bg-[#1D62BF] text-white font-medium text-sm flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Copy URL
                </>
              )}
            </button>
          </div>

          {copyFailed && (
            <p className="text-xs text-amber-600 dark:text-amber-400">
              Clipboard access was blocked by the browser. Select the URL above and press Ctrl+C / Cmd+C to copy manually.
            </p>
          )}

          {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
            <button
              type="button"
              onClick={handleNativeShare}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#6EB4FF] text-sm font-medium text-[#172B4D] dark:text-slate-200 flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              Open System Share Sheet
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
