import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { MediaItem } from '../types/models';
import { getSafeYouTubeEmbedUrl, isSafeHttpUrl } from '../utils/validation';

interface PhotoLightboxModalProps {
  photos: MediaItem[];
  activeIndex: number | null;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
}

export function PhotoLightboxModal({
  photos,
  activeIndex,
  onClose,
  onNavigate,
}: PhotoLightboxModalProps) {
  const isOpen = activeIndex !== null && photos[activeIndex] !== undefined;
  const activePhoto = isOpen ? photos[activeIndex!] : null;

  useEffect(() => {
    if (!isOpen || activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && photos.length > 1) {
        onNavigate((activeIndex - 1 + photos.length) % photos.length);
      }
      if (e.key === 'ArrowRight' && photos.length > 1) {
        onNavigate((activeIndex + 1) % photos.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, activeIndex, photos.length, onClose, onNavigate]);

  if (!isOpen || !activePhoto || activeIndex === null) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/90 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Photo preview: ${activePhoto.title}`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl flex items-center justify-between text-white mb-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0">
          <h3 className="text-base font-semibold truncate">{activePhoto.title}</h3>
          {activePhoto.caption && (
            <p className="text-xs text-slate-300 truncate">{activePhoto.caption}</p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close photo lightbox"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0 ml-4"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div
        className="relative w-full max-w-4xl flex items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        {photos.length > 1 && (
          <button
            type="button"
            onClick={() => onNavigate((activeIndex - 1 + photos.length) % photos.length)}
            aria-label="Previous photo"
            className="absolute left-2 z-10 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-slate-900/70 hover:bg-slate-900 text-white transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        )}

        <img
          src={activePhoto.mediaUrl}
          alt={activePhoto.title}
          referrerPolicy="no-referrer"
          className="max-h-[78vh] w-auto max-w-full rounded-2xl object-contain bg-slate-900/40"
        />

        {photos.length > 1 && (
          <button
            type="button"
            onClick={() => onNavigate((activeIndex + 1) % photos.length)}
            aria-label="Next photo"
            className="absolute right-2 z-10 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-slate-900/70 hover:bg-slate-900 text-white transition-colors cursor-pointer"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        )}
      </div>

      {photos.length > 1 && (
        <p className="mt-3 text-xs text-slate-400 tabular-nums">
          {activeIndex + 1} / {photos.length}
        </p>
      )}
    </div>
  );
}

interface VideoPlayerModalProps {
  video: MediaItem | null;
  onClose: () => void;
}

export function VideoPlayerModal({ video, onClose }: VideoPlayerModalProps) {
  useEffect(() => {
    if (!video) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [video, onClose]);

  if (!video) return null;

  const youtubeEmbed =
    video.sourceType === 'youtube' ? getSafeYouTubeEmbedUrl(video.mediaUrl) : null;
  const isDirectVideo =
    video.sourceType !== 'youtube' && isSafeHttpUrl(video.mediaUrl);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Video player: ${video.title}`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-2xl bg-[#111C2E] border border-slate-800 overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 text-white">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold truncate">{video.title}</h3>
            {video.caption && (
              <p className="text-xs text-slate-400 truncate">{video.caption}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close video player"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-slate-800 text-slate-300 transition-colors cursor-pointer shrink-0 ml-4"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="aspect-video w-full bg-black flex items-center justify-center">
          {youtubeEmbed ? (
            <iframe
              src={youtubeEmbed}
              title={video.title}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : isDirectVideo ? (
            <video
              src={video.mediaUrl}
              controls
              playsInline
              autoPlay
              className="w-full h-full object-contain"
            />
          ) : (
            <p className="text-sm text-slate-400 px-6 text-center">
              This video URL could not be validated for safe playback.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
