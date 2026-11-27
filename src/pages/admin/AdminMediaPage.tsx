import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Plus,
  Trash2,
  Upload,
  Video as VideoIcon,
  X,
  Youtube,
} from 'lucide-react';
import { useAdminData } from '../../context/AdminDataContext';
import { useSiteData } from '../../context/SiteDataContext';
import {
  createMediaItem,
  deleteMediaItem,
  reorderMediaBatch,
  updateMediaItem,
  uploadFileToFirebaseStorage,
} from '../../services/firestoreService';
import type { MediaItem, MediaSourceType, MediaType } from '../../types/models';
import {
  getSafeYouTubeEmbedUrl,
  getYouTubeThumbnailUrl,
  isSafeHttpUrl,
  validateMediaFile,
} from '../../utils/validation';

export function AdminMediaPage() {
  const { media, refreshAdminData } = useAdminData();
  const { refreshPublicData } = useSiteData();

  const [filterType, setFilterType] = useState<'all' | MediaType>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MediaItem | null>(null);

  const [mediaType, setMediaType] = useState<MediaType>('photo');
  const [sourceType, setSourceType] = useState<MediaSourceType>('upload');
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [isVisible, setIsVisible] = useState(true);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [uploadPct, setUploadPct] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sortedMedia = useMemo(
    () => [...media].sort((a, b) => a.order - b.order),
    [media]
  );

  const displayedMedia = useMemo(() => {
    if (filterType === 'all') return sortedMedia;
    return sortedMedia.filter((m) => m.type === filterType);
  }, [sortedMedia, filterType]);

  const openAddModal = (type: MediaType) => {
    setEditingItem(null);
    setMediaType(type);
    setSourceType(type === 'video' ? 'youtube' : 'upload');
    setTitle('');
    setCaption('');
    setExternalUrl('');
    setThumbnailUrl('');
    setIsVisible(true);
    setSelectedFile(null);
    setUploadPct(0);
    setError(null);
    setModalOpen(true);
  };

  const openEditModal = (item: MediaItem) => {
    setEditingItem(item);
    setMediaType(item.type);
    setSourceType(item.sourceType);
    setTitle(item.title);
    setCaption(item.caption || '');
    setExternalUrl(item.mediaUrl);
    setThumbnailUrl(item.thumbnailUrl || '');
    setIsVisible(item.isVisible);
    setSelectedFile(null);
    setUploadPct(0);
    setError(null);
    setModalOpen(true);
  };

  const handleFileChange = (file: File | undefined) => {
    setError(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    const validation = validateMediaFile(file, mediaType);
    if (!validation.valid) {
      setError(validation.error || 'Unsupported file.');
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
    if (!title) {
      setTitle(file.name.replace(/\.[^.]+$/, ''));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Title is required.');
      return;
    }

    setSaving(true);
    try {
      if (editingItem) {
        await updateMediaItem(editingItem.id, {
          type: editingItem.type,
          sourceType: editingItem.sourceType,
          title: title.trim(),
          caption: caption.trim(),
          storagePath: editingItem.storagePath || '',
          mediaUrl: editingItem.mediaUrl,
          thumbnailUrl: thumbnailUrl.trim() || editingItem.thumbnailUrl || '',
          order: editingItem.order,
          isVisible,
        });
      } else if (sourceType === 'upload') {
        if (!selectedFile) {
          throw new Error('Please choose a file to upload.');
        }
        const folder = mediaType === 'video' ? 'media/videos' : 'media/photos';
        // Upload must succeed completely before saving metadata to Firestore
        const { downloadUrl, storagePath } = await uploadFileToFirebaseStorage(
          selectedFile,
          folder,
          (pct) => setUploadPct(pct)
        );
        await createMediaItem({
          type: mediaType,
          sourceType: 'upload',
          title: title.trim(),
          caption: caption.trim(),
          storagePath,
          mediaUrl: downloadUrl,
          thumbnailUrl: mediaType === 'photo' ? downloadUrl : thumbnailUrl.trim(),
          order: sortedMedia.length,
          isVisible,
        });
      } else if (sourceType === 'youtube') {
        const embed = getSafeYouTubeEmbedUrl(externalUrl);
        if (!embed) {
          throw new Error(
            'Please provide a valid YouTube link (youtube.com/watch?v=..., youtu.be/..., or /shorts/...).'
          );
        }
        const autoThumb = getYouTubeThumbnailUrl(externalUrl) || '';
        await createMediaItem({
          type: 'video',
          sourceType: 'youtube',
          title: title.trim(),
          caption: caption.trim(),
          storagePath: '',
          mediaUrl: externalUrl.trim(),
          thumbnailUrl: thumbnailUrl.trim() || autoThumb,
          order: sortedMedia.length,
          isVisible,
        });
      } else {
        if (!isSafeHttpUrl(externalUrl)) {
          throw new Error('Please enter a valid http(s) media URL.');
        }
        await createMediaItem({
          type: mediaType,
          sourceType: 'external',
          title: title.trim(),
          caption: caption.trim(),
          storagePath: '',
          mediaUrl: externalUrl.trim(),
          thumbnailUrl:
            thumbnailUrl.trim() || (mediaType === 'photo' ? externalUrl.trim() : ''),
          order: sortedMedia.length,
          isVisible,
        });
      }

      await Promise.all([refreshAdminData(), refreshPublicData()]);
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save media item.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVisible = async (item: MediaItem) => {
    try {
      await updateMediaItem(item.id, { ...item, isVisible: !item.isVisible });
      await Promise.all([refreshAdminData(), refreshPublicData()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update visibility.');
    }
  };

  const handleDelete = async (item: MediaItem) => {
    try {
      await deleteMediaItem(item);
      await Promise.all([refreshAdminData(), refreshPublicData()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete media item.');
    }
  };

  const moveMedia = async (idx: number, delta: -1 | 1) => {
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= sortedMedia.length) return;
    const next = [...sortedMedia];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    await reorderMediaBatch(next);
    await Promise.all([refreshAdminData(), refreshPublicData()]);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#172B4D] dark:text-[#F1F5F9]">
            Media Library
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400 mt-0.5">
            Upload photos (JPG, PNG, WebP ≤ 5 MB), videos (MP4, WebM ≤ 25 MB), or add validated YouTube embeds.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openAddModal('photo')}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-700 hover:border-[#6EB4FF] text-sm font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 text-[#6EB4FF]" />
            Add Photo
          </button>
          <button
            type="button"
            onClick={() => openAddModal('video')}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#6EB4FF] hover:bg-[#58A3F7] text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Video
          </button>
        </div>
      </div>

      {error && !modalOpen && (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 px-4 py-3 text-sm text-rose-700 dark:text-rose-300"
        >
          {error}
        </div>
      )}

      <div className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800">
        {(['all', 'photo', 'video'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setFilterType(t)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer transition-colors ${
              filterType === t
                ? 'bg-[#6EB4FF] text-white'
                : 'text-[#64748B] dark:text-slate-400 hover:text-[#172B4D] dark:hover:text-white'
            }`}
          >
            {t === 'all' ? 'All Media' : t === 'photo' ? 'Photos' : 'Videos'}
          </button>
        ))}
      </div>

      {displayedMedia.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center">
          <p className="text-sm font-semibold text-[#172B4D] dark:text-[#F1F5F9]">
            No media items saved in Firestore yet
          </p>
          <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
            Upload a photo or video above to build your public gallery.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayedMedia.map((item) => {
            const idxInSorted = sortedMedia.findIndex((m) => m.id === item.id);
            const previewSrc =
              item.thumbnailUrl ||
              (item.type === 'photo' ? item.mediaUrl : getYouTubeThumbnailUrl(item.mediaUrl));

            return (
              <div
                key={item.id}
                className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 overflow-hidden flex flex-col"
              >
                <div className="relative aspect-video bg-slate-100 dark:bg-slate-900 flex items-center justify-center overflow-hidden">
                  {previewSrc && isSafeHttpUrl(previewSrc) ? (
                    <img
                      src={previewSrc}
                      alt={item.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <VideoIcon className="w-8 h-8 text-slate-400" />
                  )}
                  <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-slate-950/65 text-white text-[11px] font-medium capitalize">
                    {item.type} · {item.sourceType}
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-[#172B4D] dark:text-[#F1F5F9] truncate">
                      {item.title}
                    </h2>
                    {item.caption && (
                      <p className="text-xs text-[#64748B] dark:text-slate-400 line-clamp-2 mt-1">
                        {item.caption}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void moveMedia(idxInSorted, -1)}
                        disabled={idxInSorted === 0}
                        aria-label={`Move ${item.title} earlier`}
                        className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void moveMedia(idxInSorted, 1)}
                        disabled={idxInSorted === sortedMedia.length - 1}
                        aria-label={`Move ${item.title} later`}
                        className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void handleToggleVisible(item)}
                        aria-label={item.isVisible ? `Hide ${item.title}` : `Show ${item.title}`}
                        className={`min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg border cursor-pointer ${
                          item.isVisible
                            ? 'border-emerald-200 text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 dark:border-emerald-900'
                            : 'border-slate-200 dark:border-slate-700 text-slate-400'
                        }`}
                      >
                        {item.isVisible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        aria-label={`Edit ${item.title}`}
                        className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#6EB4FF] cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleDelete(item)}
                        aria-label={`Delete ${item.title}`}
                        className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 hover:border-rose-300 hover:text-rose-600 text-slate-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Media Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="media-modal-title"
          onClick={() => !saving && setModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <h2 id="media-modal-title" className="text-base font-bold">
                {editingItem
                  ? 'Edit Media Details'
                  : mediaType === 'photo'
                    ? 'Add Photo to Gallery'
                    : 'Add Video to Gallery'}
              </h2>
              <button
                type="button"
                disabled={saving}
                onClick={() => setModalOpen(false)}
                aria-label="Close media modal"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {error && (
                <div
                  role="alert"
                  className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300"
                >
                  {error}
                </div>
              )}

              {!editingItem && (
                <div className="space-y-2">
                  <span className="block text-xs font-semibold">Source</span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setSourceType('upload')}
                      className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                        sourceType === 'upload'
                          ? 'border-[#6EB4FF] bg-[#E6F2FF] dark:bg-[#6EB4FF]/15 text-[#1D6FD8] dark:text-[#A8D5FF]'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Upload File
                    </button>

                    {mediaType === 'video' && (
                      <button
                        type="button"
                        onClick={() => setSourceType('youtube')}
                        className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                          sourceType === 'youtube'
                            ? 'border-[#6EB4FF] bg-[#E6F2FF] dark:bg-[#6EB4FF]/15 text-[#1D6FD8] dark:text-[#A8D5FF]'
                            : 'border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <Youtube className="w-3.5 h-3.5" />
                        YouTube URL
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setSourceType('external')}
                      className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                        sourceType === 'external'
                          ? 'border-[#6EB4FF] bg-[#E6F2FF] dark:bg-[#6EB4FF]/15 text-[#1D6FD8] dark:text-[#A8D5FF]'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      External URL
                    </button>
                  </div>
                </div>
              )}

              {!editingItem && sourceType === 'upload' && (
                <div className="space-y-2">
                  <label className="block rounded-xl border-2 border-dashed border-[#A8D5FF] dark:border-slate-700 p-5 text-center cursor-pointer hover:border-[#6EB4FF] transition-colors">
                    <Upload className="w-6 h-6 text-[#6EB4FF] mx-auto mb-2" />
                    <span className="block text-sm font-medium">
                      {selectedFile ? selectedFile.name : `Choose ${mediaType} file`}
                    </span>
                    <span className="block text-xs text-[#64748B] dark:text-slate-400 mt-1">
                      {mediaType === 'photo'
                        ? 'JPG, JPEG, PNG, or WebP (max 5 MB)'
                        : 'MP4 or WebM (max 25 MB — use YouTube/External for larger videos)'}
                    </span>
                    <input
                      type="file"
                      accept={
                        mediaType === 'photo'
                          ? 'image/jpeg,image/png,image/webp'
                          : 'video/mp4,video/webm'
                      }
                      onChange={(e) => handleFileChange(e.target.files?.[0])}
                      className="sr-only"
                    />
                  </label>

                  {saving && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-medium">
                        <span>Uploading to Firebase Storage...</span>
                        <span className="tabular-nums">{uploadPct}%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-[#6EB4FF] transition-all"
                          style={{ width: `${uploadPct}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {!editingItem && sourceType !== 'upload' && (
                <div className="space-y-1.5">
                  <label htmlFor="media-url" className="block text-xs font-semibold">
                    {sourceType === 'youtube' ? 'YouTube Video URL' : 'Direct Media URL'}
                  </label>
                  <input
                    id="media-url"
                    type="url"
                    required
                    value={externalUrl}
                    onChange={(e) => setExternalUrl(e.target.value)}
                    placeholder={
                      sourceType === 'youtube'
                        ? 'https://www.youtube.com/watch?v=...'
                        : 'https://...'
                    }
                    className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="media-title" className="block text-xs font-semibold">
                  Title
                </label>
                <input
                  id="media-title"
                  type="text"
                  required
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Give this photo or video a title"
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="media-caption" className="block text-xs font-semibold">
                  Caption (Optional)
                </label>
                <textarea
                  id="media-caption"
                  rows={2}
                  maxLength={300}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>

              {mediaType === 'video' && (
                <div className="space-y-1.5">
                  <label htmlFor="media-thumb" className="block text-xs font-semibold">
                    Custom Thumbnail URL (Optional)
                  </label>
                  <input
                    id="media-thumb"
                    type="url"
                    value={thumbnailUrl}
                    onChange={(e) => setThumbnailUrl(e.target.value)}
                    placeholder="Auto-detected for YouTube if left blank"
                    className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                </div>
              )}

              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={isVisible}
                  onChange={(e) => setIsVisible(e.target.checked)}
                  className="w-4 h-4 accent-[#6EB4FF]"
                />
                <span>Visible in public gallery</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                  className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[42px] px-5 rounded-xl bg-[#6EB4FF] hover:bg-[#58A3F7] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                >
                  {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Add Media'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
