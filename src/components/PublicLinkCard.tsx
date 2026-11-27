import { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import type { LinkItem, ThemeButtonStyle } from '../types/models';
import { PlatformIcon } from './PlatformIcon';

interface PublicLinkCardProps {
  link: LinkItem;
  buttonStyle: ThemeButtonStyle;
  primaryColor: string;
  buttonColor: string;
  borderColor: string;
  onLinkClick?: (link: LinkItem) => void;
}

export function getButtonShapeClass(style: ThemeButtonStyle): string {
  switch (style) {
    case 'pill':
      return 'rounded-full';
    case 'square':
      return 'rounded-md';
    case 'shadow':
      return 'rounded-2xl shadow-md shadow-[#6EB4FF]/15';
    case 'outline':
      return 'rounded-2xl bg-transparent border-2';
    case 'rounded':
    default:
      return 'rounded-2xl';
  }
}

export function PublicLinkCard({
  link,
  buttonStyle,
  primaryColor,
  borderColor,
  onLinkClick,
}: PublicLinkCardProps) {
  const [copied, setCopied] = useState(false);

  const shapeClass = getButtonShapeClass(buttonStyle);
  const accent = link.color || primaryColor || '#6EB4FF';

  const handleCopy = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(link.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure on quick copy button
    }
  };

  return (
    <div className="group relative flex items-stretch">
      <a
        href={link.url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => onLinkClick?.(link)}
        className={`flex-1 flex items-center gap-3.5 px-4 py-3.5 pr-14 min-h-[60px] transition-all duration-150 ${shapeClass} ${
          buttonStyle === 'outline'
            ? 'bg-white/40 dark:bg-[#111C2E]/40 hover:bg-white dark:hover:bg-[#111C2E]'
            : 'bg-white dark:bg-[#111C2E] border shadow-xs hover:shadow-md hover:-translate-y-0.5'
        }`}
        style={{
          borderColor: buttonStyle === 'outline' ? accent : borderColor || undefined,
        }}
      >
        {link.thumbnail ? (
          <img
            src={link.thumbnail}
            alt={link.title}
            referrerPolicy="no-referrer"
            loading="lazy"
            className="w-11 h-11 rounded-xl object-cover shrink-0 border border-slate-200/70 dark:border-slate-700"
          />
        ) : (
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 text-white"
            style={{ backgroundColor: accent }}
          >
            <PlatformIcon name={link.icon} className="w-5 h-5" />
          </div>
        )}

        <div className="flex-1 min-w-0 text-left">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[15px] text-[#172B4D] dark:text-[#F1F5F9] truncate">
              {link.title}
            </span>
          </div>
          {link.description && (
            <p className="text-xs text-[#64748B] dark:text-slate-400 truncate mt-0.5">
              {link.description}
            </p>
          )}
        </div>

        <ExternalLink
          className="w-4 h-4 text-slate-400 group-hover:text-[#6EB4FF] transition-colors shrink-0 mr-1"
          aria-hidden="true"
        />
      </a>

      <button
        type="button"
        onClick={handleCopy}
        aria-label={`Copy URL for ${link.title}`}
        title={copied ? 'Copied!' : 'Copy link URL'}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-400 hover:text-[#172B4D] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
      >
        {copied ? (
          <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
        ) : (
          <Copy className="w-4 h-4" />
        )}
      </button>
    </div>
  );
}
