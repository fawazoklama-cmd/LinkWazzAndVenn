import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, QrCode, X } from 'lucide-react';

interface QrCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  publicUrl: string;
  displayName: string;
}

const COLOR_PRESETS = [
  { label: 'Sky Navy', fg: '#172B4D', bg: '#FFFFFF' },
  { label: 'Sky Blue', fg: '#1D6FD8', bg: '#F4F9FF' },
  { label: 'Midnight', fg: '#F1F5F9', bg: '#0B1220' },
  { label: 'Slate Ink', fg: '#0F172A', bg: '#E6F2FF' },
];

export function QrCodeModal({
  isOpen,
  onClose,
  publicUrl,
  displayName,
}: QrCodeModalProps) {
  const [fgColor, setFgColor] = useState('#172B4D');
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [pngDataUrl, setPngDataUrl] = useState<string>('');
  const [svgMarkup, setSvgMarkup] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);

  useEffect(() => {
    if (!isOpen || !publicUrl) return;
    let active = true;

    const generate = async () => {
      try {
        const [png, svg] = await Promise.all([
          QRCode.toDataURL(publicUrl, {
            width: 512,
            margin: 2,
            color: { dark: fgColor, light: bgColor },
            errorCorrectionLevel: 'M',
          }),
          QRCode.toString(publicUrl, {
            type: 'svg',
            width: 512,
            margin: 2,
            color: { dark: fgColor, light: bgColor },
            errorCorrectionLevel: 'M',
          }),
        ]);
        if (active) {
          setPngDataUrl(png);
          setSvgMarkup(svg);
        }
      } catch (err) {
        console.error('QR generation failed:', err);
      }
    };

    void generate();
    return () => {
      active = false;
    };
  }, [isOpen, publicUrl, fgColor, bgColor]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleDownloadPng = () => {
    if (!pngDataUrl) return;
    const a = document.createElement('a');
    a.href = pngDataUrl;
    a.download = 'linkwazzandvenn-qr.png';
    a.click();
  };

  const handleDownloadSvg = () => {
    if (!svgMarkup) return;
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'linkwazzandvenn-qr.svg';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyUrl = async () => {
    setCopyError(false);
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopyError(true);
    }
  };

  const isLowContrast = fgColor.toLowerCase() === bgColor.toLowerCase();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <QrCode className="w-5 h-5 text-[#6EB4FF]" aria-hidden="true" />
            <h2
              id="qr-modal-title"
              className="text-base font-semibold text-[#172B4D] dark:text-[#F1F5F9]"
            >
              QR Code · {displayName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR Code modal"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div className="flex flex-col items-center">
            <div
              className="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm"
              style={{ backgroundColor: bgColor }}
            >
              {pngDataUrl ? (
                <img
                  src={pngDataUrl}
                  alt={`QR Code for ${displayName}`}
                  className="w-48 h-48 object-contain"
                />
              ) : (
                <div className="w-48 h-48 flex items-center justify-center text-xs text-slate-400">
                  Generating QR...
                </div>
              )}
            </div>
            <p className="mt-2.5 text-xs text-[#64748B] dark:text-slate-400 text-center break-all max-w-xs">
              {publicUrl}
            </p>
            {isLowContrast && (
              <p className="mt-1.5 text-xs text-amber-600 dark:text-amber-400 font-medium">
                Warning: Choose contrasting colors so scanners can read this QR code reliably.
              </p>
            )}
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-medium text-[#64748B] dark:text-slate-400">
              <span>Color Presets</span>
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1 cursor-pointer">
                  <span>QR</span>
                  <input
                    type="color"
                    value={fgColor}
                    onChange={(e) => setFgColor(e.target.value)}
                    aria-label="QR foreground color"
                    className="w-6 h-6 rounded border border-slate-200 dark:border-slate-700 cursor-pointer bg-transparent"
                  />
                </label>
                <label className="flex items-center gap-1 cursor-pointer">
                  <span>BG</span>
                  <input
                    type="color"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                    aria-label="QR background color"
                    className="w-6 h-6 rounded border border-slate-200 dark:border-slate-700 cursor-pointer bg-transparent"
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {COLOR_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setFgColor(preset.fg);
                    setBgColor(preset.bg);
                  }}
                  className="px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-[#172B4D] dark:text-slate-200 hover:border-[#6EB4FF] transition-colors flex flex-col items-center gap-1 cursor-pointer"
                >
                  <span
                    className="w-5 h-5 rounded-md border border-slate-300"
                    style={{
                      background: `linear-gradient(135deg, ${preset.fg} 50%, ${preset.bg} 50%)`,
                    }}
                  />
                  <span className="truncate w-full text-center">{preset.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#2574DB] hover:bg-[#1D62BF] text-white font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              Download PNG
            </button>
            <button
              type="button"
              onClick={handleDownloadSvg}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[#172B4D] dark:text-slate-100 font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              Download SVG
            </button>
          </div>

          <div className="pt-1 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={handleCopyUrl}
              className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#6EB4FF] text-sm font-medium text-[#172B4D] dark:text-slate-200 flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  Profile URL Copied
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Copy Profile URL
                </>
              )}
            </button>
            {copyError && (
              <div className="mt-2">
                <p className="text-xs text-amber-600 dark:text-amber-400 mb-1">
                  Automatic clipboard copy is unavailable. Select and copy manually:
                </p>
                <input
                  type="text"
                  readOnly
                  value={publicUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  aria-label="Profile URL for manual copy"
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-[#172B4D] dark:text-slate-200"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
