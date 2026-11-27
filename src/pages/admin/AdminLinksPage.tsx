import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  GripVertical,
  Plus,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useAdminData } from '../../context/AdminDataContext';
import { useSiteData } from '../../context/SiteDataContext';
import {
  createLinkItem,
  deleteLinkItem,
  reorderLinksBatch,
  updateLinkItem,
} from '../../services/firestoreService';
import type { LinkCategory, LinkItem, LinkKind } from '../../types/models';
import { SOCIAL_PLATFORM_PRESETS } from '../../utils/defaultData';
import { isSafeExternalUrl, isSafeHttpUrl, normalizeExternalUrl } from '../../utils/validation';
import { AVAILABLE_ICON_NAMES, PlatformIcon } from '../../components/PlatformIcon';
import { PublicLinkCard } from '../../components/PublicLinkCard';

const CATEGORIES: LinkCategory[] = [
  'Social Media',
  'Websites',
  'Projects',
  'Gaming',
  'Other',
];

interface LinkFormState {
  kind: LinkKind;
  category: LinkCategory;
  platform: string;
  title: string;
  url: string;
  description: string;
  icon: string;
  thumbnail: string;
  color: string;
  isActive: boolean;
  isFeatured: boolean;
  startDate: string;
  endDate: string;
}

const EMPTY_FORM: LinkFormState = {
  kind: 'social',
  category: 'Social Media',
  platform: 'Instagram',
  title: 'Instagram',
  url: '',
  description: '',
  icon: 'Instagram',
  thumbnail: '',
  color: '#E1306C',
  isActive: true,
  isFeatured: false,
  startDate: '',
  endDate: '',
};

export function AdminLinksPage() {
  const { links, theme, refreshAdminData } = useAdminData();
  const { refreshPublicData } = useSiteData();

  const [filterKind, setFilterKind] = useState<'all' | LinkKind>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<LinkFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);

  const sortedLinks = useMemo(
    () => [...links].sort((a, b) => a.order - b.order),
    [links]
  );

  const displayedLinks = useMemo(() => {
    if (filterKind === 'all') return sortedLinks;
    return sortedLinks.filter((l) => l.kind === filterKind);
  }, [sortedLinks, filterKind]);

  const openCreateModal = (kind: LinkKind) => {
    setEditingId(null);
    setError(null);
    if (kind === 'social') {
      setForm({ ...EMPTY_FORM });
    } else {
      setForm({
        ...EMPTY_FORM,
        kind: 'custom',
        category: 'Websites',
        platform: 'Website',
        title: '',
        icon: 'Globe',
        color: '#6EB4FF',
      });
    }
    setModalOpen(true);
  };

  const openEditModal = (item: LinkItem) => {
    setEditingId(item.id);
    setError(null);
    setForm({
      kind: item.kind,
      category: item.category,
      platform: item.platform || 'Custom',
      title: item.title,
      url: item.url,
      description: item.description || '',
      icon: item.icon || 'Link2',
      thumbnail: item.thumbnail || '',
      color: item.color || '#6EB4FF',
      isActive: item.isActive,
      isFeatured: item.isFeatured,
      startDate: item.startDate || '',
      endDate: item.endDate || '',
    });
    setModalOpen(true);
  };

  const handlePlatformSelect = (platformName: string) => {
    const preset = SOCIAL_PLATFORM_PRESETS.find((p) => p.platform === platformName);
    if (preset) {
      setForm((prev) => ({
        ...prev,
        platform: preset.platform,
        icon: preset.icon,
        color: preset.color,
        title: prev.title || (preset.platform === 'Custom' ? '' : preset.platform),
      }));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const normalizedUrl = normalizeExternalUrl(form.url);
    if (!form.title.trim()) {
      setError('Link title is required.');
      return;
    }
    if (!normalizedUrl || !isSafeExternalUrl(normalizedUrl)) {
      setError('Please enter a valid http:// or https:// URL.');
      return;
    }
    if (form.thumbnail.trim() && !isSafeHttpUrl(form.thumbnail.trim())) {
      setError('Thumbnail URL must be a valid http(s) or local asset path.');
      return;
    }

    setSaving(true);
    try {
      const existing = editingId ? links.find((l) => l.id === editingId) : null;
      const payload = {
        kind: form.kind,
        category: form.category,
        platform: form.platform,
        title: form.title.trim(),
        url: normalizedUrl,
        description: form.description.trim(),
        icon: form.icon || 'Link2',
        thumbnail: form.thumbnail.trim(),
        color: form.color || '#6EB4FF',
        isActive: form.isActive,
        isFeatured: form.isFeatured,
        order: existing ? existing.order : sortedLinks.length,
        clicks: existing ? existing.clicks : 0,
        startDate: form.startDate,
        endDate: form.endDate,
      };

      if (editingId) {
        await updateLinkItem(editingId, payload);
      } else {
        await createLinkItem(payload);
      }
      await Promise.all([refreshAdminData(), refreshPublicData()]);
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save link.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: LinkItem) => {
    try {
      await updateLinkItem(item.id, { ...item, isActive: !item.isActive });
      await Promise.all([refreshAdminData(), refreshPublicData()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status.');
    }
  };

  const handleToggleFeatured = async (item: LinkItem) => {
    try {
      await updateLinkItem(item.id, { ...item, isFeatured: !item.isFeatured });
      await Promise.all([refreshAdminData(), refreshPublicData()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update featured state.');
    }
  };

  const handleDelete = async (item: LinkItem) => {
    try {
      await deleteLinkItem(item.id);
      await Promise.all([refreshAdminData(), refreshPublicData()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete link.');
    }
  };

  const moveItem = async (indexInSorted: number, delta: -1 | 1) => {
    const targetIdx = indexInSorted + delta;
    if (targetIdx < 0 || targetIdx >= sortedLinks.length) return;
    const next = [...sortedLinks];
    const [moved] = next.splice(indexInSorted, 1);
    next.splice(targetIdx, 0, moved);
    await reorderLinksBatch(next);
    await Promise.all([refreshAdminData(), refreshPublicData()]);
  };

  const handleDropOn = async (targetId: string) => {
    if (!dragId || dragId === targetId) return;
    const fromIdx = sortedLinks.findIndex((l) => l.id === dragId);
    const toIdx = sortedLinks.findIndex((l) => l.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const next = [...sortedLinks];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    setDragId(null);
    await reorderLinksBatch(next);
    await Promise.all([refreshAdminData(), refreshPublicData()]);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#172B4D] dark:text-[#F1F5F9]">
            Link Management
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400 mt-0.5">
            Drag and drop or use arrows to reorder. Highlight one link as Featured.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openCreateModal('social')}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-700 hover:border-[#6EB4FF] text-sm font-semibold text-[#172B4D] dark:text-slate-100 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 text-[#6EB4FF]" />
            Add Social Link
          </button>
          <button
            type="button"
            onClick={() => openCreateModal('custom')}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#6EB4FF] hover:bg-[#58A3F7] text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Custom Link
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 px-4 py-3 text-sm text-rose-700 dark:text-rose-300"
        >
          {error}
        </div>
      )}

      <div className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800">
        {(['all', 'social', 'custom'] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setFilterKind(k)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer transition-colors ${
              filterKind === k
                ? 'bg-[#6EB4FF] text-white'
                : 'text-[#64748B] dark:text-slate-400 hover:text-[#172B4D] dark:hover:text-white'
            }`}
          >
            {k === 'all' ? 'All Links' : k === 'social' ? 'Social Media' : 'Custom Links'}
          </button>
        ))}
      </div>

      {displayedLinks.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center">
          <p className="text-sm font-semibold text-[#172B4D] dark:text-[#F1F5F9]">
            No links in Firestore yet
          </p>
          <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
            Add a social or custom link above, or click Initialize Starter Data in the banner.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {displayedLinks.map((item) => {
            const idxInSorted = sortedLinks.findIndex((l) => l.id === item.id);
            return (
              <div
                key={item.id}
                draggable
                onDragStart={() => setDragId(item.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => void handleDropOn(item.id)}
                className={`rounded-2xl bg-white dark:bg-[#111C2E] border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                  dragId === item.id
                    ? 'border-[#6EB4FF] opacity-70'
                    : 'border-[#D6E8FF] dark:border-slate-800'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="hidden sm:flex text-slate-400 cursor-grab"
                    aria-hidden="true"
                  >
                    <GripVertical className="w-4 h-4" />
                  </span>
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: item.color || '#6EB4FF' }}
                  >
                    <PlatformIcon name={item.icon} className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-[#172B4D] dark:text-[#F1F5F9] truncate">
                        {item.title}
                      </span>
                      {item.isFeatured && (
                        <span className="text-[11px] font-semibold text-[#1D6FD8] dark:text-[#A8D5FF]">
                          · Featured
                        </span>
                      )}
                      {!item.isActive && (
                        <span className="text-[11px] font-medium text-slate-400">
                          · Hidden
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#64748B] dark:text-slate-400 truncate">
                      {item.category} · {item.url}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => void moveItem(idxInSorted, -1)}
                    disabled={idxInSorted === 0}
                    aria-label={`Move ${item.title} up`}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void moveItem(idxInSorted, 1)}
                    disabled={idxInSorted === sortedLinks.length - 1}
                    aria-label={`Move ${item.title} down`}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleToggleFeatured(item)}
                    aria-label={item.isFeatured ? `Unfeature ${item.title}` : `Feature ${item.title}`}
                    title="Toggle Featured Link"
                    className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border cursor-pointer ${
                      item.isFeatured
                        ? 'border-amber-300 bg-amber-50 dark:bg-amber-950/40 text-amber-600'
                        : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-amber-500'
                    }`}
                  >
                    <Star className={`w-4 h-4 ${item.isFeatured ? 'fill-current' : ''}`} />
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleToggleActive(item)}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                      item.isActive
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {item.isActive ? 'Active' : 'Inactive'}
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    aria-label={`Edit ${item.title}`}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#6EB4FF] text-[#172B4D] dark:text-slate-200 cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleDelete(item)}
                    aria-label={`Delete ${item.title}`}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 hover:border-rose-300 hover:text-rose-600 text-slate-400 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="link-modal-title"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 shadow-xl overflow-hidden my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <h2 id="link-modal-title" className="text-base font-bold">
                {editingId ? 'Edit Link' : form.kind === 'social' ? 'Add Social Link' : 'Add Custom Link'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close link editor"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="link-kind" className="block text-xs font-semibold">
                    Link Type
                  </label>
                  <select
                    id="link-kind"
                    value={form.kind}
                    onChange={(e) => setForm({ ...form, kind: e.target.value as LinkKind })}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  >
                    <option value="social">Social Media</option>
                    <option value="custom">Custom Link</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="link-category" className="block text-xs font-semibold">
                    Category
                  </label>
                  <select
                    id="link-category"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value as LinkCategory })}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {form.kind === 'social' && (
                <div className="space-y-1.5">
                  <label htmlFor="link-platform" className="block text-xs font-semibold">
                    Social Platform Preset
                  </label>
                  <select
                    id="link-platform"
                    value={form.platform}
                    onChange={(e) => handlePlatformSelect(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  >
                    {SOCIAL_PLATFORM_PRESETS.map((p) => (
                      <option key={p.platform} value={p.platform}>
                        {p.platform}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="link-title" className="block text-xs font-semibold">
                    Title
                  </label>
                  <input
                    id="link-title"
                    type="text"
                    required
                    maxLength={100}
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. Portfolio Website"
                    className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="link-url" className="block text-xs font-semibold">
                    Destination URL
                  </label>
                  <input
                    id="link-url"
                    type="url"
                    required
                    maxLength={1024}
                    value={form.url}
                    onChange={(e) => setForm({ ...form, url: e.target.value })}
                    placeholder="https://..."
                    className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="link-desc" className="block text-xs font-semibold">
                  Optional Description
                </label>
                <input
                  id="link-desc"
                  type="text"
                  maxLength={240}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Short description shown under the title"
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="link-icon" className="block text-xs font-semibold">
                    Icon
                  </label>
                  <select
                    id="link-icon"
                    value={form.icon}
                    onChange={(e) => setForm({ ...form, icon: e.target.value })}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  >
                    {AVAILABLE_ICON_NAMES.map((iconName) => (
                      <option key={iconName} value={iconName}>
                        {iconName}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="link-color" className="block text-xs font-semibold">
                    Button Accent Color
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="link-color"
                      type="color"
                      value={form.color}
                      onChange={(e) => setForm({ ...form, color: e.target.value })}
                      className="w-11 h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent cursor-pointer"
                    />
                    <input
                      type="text"
                      value={form.color}
                      onChange={(e) => setForm({ ...form, color: e.target.value })}
                      className="flex-1 min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="link-thumb" className="block text-xs font-semibold">
                    Thumbnail URL (Optional)
                  </label>
                  <input
                    id="link-thumb"
                    type="text"
                    value={form.thumbnail}
                    onChange={(e) => setForm({ ...form, thumbnail: e.target.value })}
                    placeholder="https://..."
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="link-start" className="block text-xs font-semibold">
                    Schedule Start (Optional)
                  </label>
                  <input
                    id="link-start"
                    type="datetime-local"
                    value={form.startDate}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="link-end" className="block text-xs font-semibold">
                    Schedule End (Optional)
                  </label>
                  <input
                    id="link-end"
                    type="datetime-local"
                    value={form.endDate}
                    onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    className="w-4 h-4 accent-[#6EB4FF]"
                  />
                  <span>Active on public page</span>
                </label>

                <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                    className="w-4 h-4 accent-[#6EB4FF]"
                  />
                  <span>Featured Link</span>
                </label>
              </div>

              {/* Live Link Card Preview */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <p className="text-xs font-semibold text-[#64748B] dark:text-slate-400">
                  Live Link Preview
                </p>
                <div className="p-3 rounded-xl bg-[#F4F9FF] dark:bg-slate-900/70">
                  <PublicLinkCard
                    link={{
                      id: 'preview',
                      kind: form.kind,
                      category: form.category,
                      title: form.title || 'Link Title Preview',
                      url: normalizeExternalUrl(form.url) || 'https://linkwazzandvenn.vercel.app',
                      description: form.description,
                      icon: form.icon,
                      thumbnail: form.thumbnail,
                      color: form.color,
                      isActive: form.isActive,
                      isFeatured: form.isFeatured,
                      order: 0,
                      clicks: 0,
                    }}
                    buttonStyle={theme.buttonStyle}
                    primaryColor={theme.primaryColor}
                    buttonColor={theme.buttonColor}
                    borderColor={theme.borderColor}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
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
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Link'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
