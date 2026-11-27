import { useEffect, useState, type FormEvent } from 'react';
import { AlertTriangle, Check, Copy, Save, Upload } from 'lucide-react';
import { useAdminData } from '../../context/AdminDataContext';
import { useSiteData } from '../../context/SiteDataContext';
import {
  saveProfileSettings,
  uploadFileToFirebaseStorage,
} from '../../services/firestoreService';
import type { ProfileSettings } from '../../types/models';
import {
  buildPublicProfileUrl,
  isSafeHttpUrl,
  isValidSlug,
  normalizeSlug,
} from '../../utils/validation';

export function AdminProfilePage() {
  const { profile, general, refreshAdminData } = useAdminData();
  const { refreshPublicData } = useSiteData();

  const [form, setForm] = useState<ProfileSettings>(profile);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    setForm(profile);
  }, [profile]);

  const slugChanged = form.profileSlug.trim() !== profile.profileSlug;
  const slugValid = isValidSlug(form.profileSlug);
  const publicUrl = buildPublicProfileUrl(
    typeof window !== 'undefined' ? window.location.origin : 'https://linkwazzandvenn.vercel.app',
    general.customDomain,
    form.profileSlug
  );

  const handleAvatarUpload = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setSuccess(null);
    setUploading(true);
    setUploadPct(0);
    try {
      const { downloadUrl } = await uploadFileToFirebaseStorage(
        file,
        'profile',
        (pct) => setUploadPct(pct)
      );
      setForm((prev) => ({ ...prev, profileImage: downloadUrl }));
      setSuccess('Profile photo uploaded! Click Save Changes to publish it.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload profile photo.');
    } finally {
      setUploading(false);
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    } catch {
      setError('Could not copy URL automatically. Please copy it manually from the preview.');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!form.displayName.trim()) {
      setError('Display name is required.');
      return;
    }
    if (!form.username.trim()) {
      setError('Username is required.');
      return;
    }
    if (!isValidSlug(form.profileSlug)) {
      setError(
        'Profile slug may only contain lowercase letters, numbers, and single hyphens (e.g. wazz-and-venn).'
      );
      return;
    }
    if (form.profileImage && !isSafeHttpUrl(form.profileImage)) {
      setError('Profile image must be a valid http(s) URL or local asset path.');
      return;
    }

    setSaving(true);
    try {
      await saveProfileSettings(form);
      await Promise.all([refreshAdminData(), refreshPublicData()]);
      setSuccess('Profile changes saved and published to the public page.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-[#172B4D] dark:text-[#F1F5F9]">
          Profile &amp; Custom URL
        </h1>
        <p className="text-sm text-[#64748B] dark:text-slate-400 mt-0.5">
          Edit the shared Wazz &amp; Venn identity, SEO metadata, and public profile slug.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 px-4 py-3 text-sm text-rose-700 dark:text-rose-300"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300"
        >
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Avatar & Identity Card */}
        <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 p-5 sm:p-6 space-y-5">
          <h2 className="text-base font-semibold text-[#172B4D] dark:text-[#F1F5F9]">
            Shared Profile Identity
          </h2>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <img
              src={
                form.profileImage && isSafeHttpUrl(form.profileImage)
                  ? form.profileImage
                  : '/src/assets/images/wazz_venn_avatar_1795786181139.jpg'
              }
              alt={form.displayName}
              referrerPolicy="no-referrer"
              className="w-20 h-20 rounded-full object-cover border-2 border-[#D6E8FF] dark:border-slate-700 shrink-0"
            />
            <div className="flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#E6F2FF] dark:bg-slate-800 text-[#1D6FD8] dark:text-[#A8D5FF] text-xs font-semibold cursor-pointer hover:opacity-90">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploading ? `Uploading ${uploadPct}%...` : 'Upload Photo'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploading}
                    onChange={(e) => void handleAvatarUpload(e.target.files?.[0])}
                    className="sr-only"
                  />
                </label>
                <span className="text-xs text-[#64748B] dark:text-slate-400">
                  JPG, PNG, or WebP up to 5 MB
                </span>
              </div>
              <input
                type="url"
                value={form.profileImage}
                onChange={(e) => setForm({ ...form, profileImage: e.target.value })}
                placeholder="Or paste an image URL (https://...)"
                aria-label="Profile image URL"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F4F9FF]/50 dark:bg-slate-900 text-xs text-[#172B4D] dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="displayName" className="block text-xs font-semibold">
                Display Name
              </label>
              <input
                id="displayName"
                type="text"
                maxLength={80}
                value={form.displayName}
                onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="username" className="block text-xs font-semibold">
                Username
              </label>
              <input
                id="username"
                type="text"
                maxLength={50}
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="statusText" className="block text-xs font-semibold">
              Optional Status Line
            </label>
            <input
              id="statusText"
              type="text"
              maxLength={80}
              value={form.statusText}
              onChange={(e) => setForm({ ...form, statusText: e.target.value })}
              placeholder="e.g. Open for creative collabs"
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="bio" className="block text-xs font-semibold">
              Short Bio
            </label>
            <textarea
              id="bio"
              rows={2}
              maxLength={240}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="description" className="block text-xs font-semibold">
              Extended Description
            </label>
            <textarea
              id="description"
              rows={3}
              maxLength={600}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            />
          </div>
        </div>

        {/* Custom Profile Slug & URL */}
        <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#172B4D] dark:text-[#F1F5F9]">
            Custom Profile Slug
          </h2>
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Configure a clean shareable path (e.g. <span className="font-mono">/venn</span> or{' '}
            <span className="font-mono">/wazz-and-venn</span>). Root <span className="font-mono">/</span> always opens your shared profile.
          </p>

          <div className="space-y-1.5">
            <label htmlFor="profileSlug" className="block text-xs font-semibold">
              Profile Slug
            </label>
            <div className="flex items-center gap-2">
              <input
                id="profileSlug"
                type="text"
                maxLength={64}
                value={form.profileSlug}
                onChange={(e) =>
                  setForm({
                    ...form,
                    profileSlug: e.target.value.toLowerCase().replace(/\s+/g, '-'),
                  })
                }
                onBlur={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    profileSlug: normalizeSlug(e.target.value) || 'wazz-and-venn',
                  }))
                }
                className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono"
              />
              <button
                type="button"
                onClick={handleCopyUrl}
                className="min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#6EB4FF] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                {copiedUrl ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                {copiedUrl ? 'Copied' : 'Copy Profile URL'}
              </button>
            </div>
            <p className="text-xs text-[#64748B] dark:text-slate-400 break-all">
              Active Share URL: <span className="font-mono">{publicUrl}</span>
            </p>
            {!slugValid && (
              <p className="text-xs text-rose-600">
                Invalid slug. Use only lowercase letters, digits, and single hyphens.
              </p>
            )}
          </div>

          {slugChanged && (
            <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Heads up: Changing your profile slug means links pointing to the old slug{' '}
                <span className="font-mono">/{profile.profileSlug}</span> will show a moved-URL notice.
              </span>
            </div>
          )}
        </div>

        {/* SEO Metadata */}
        <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#172B4D] dark:text-[#F1F5F9]">
            SEO &amp; Social Preview Metadata
          </h2>

          <div className="space-y-1.5">
            <label htmlFor="seoTitle" className="block text-xs font-semibold">
              SEO Page Title
            </label>
            <input
              id="seoTitle"
              type="text"
              maxLength={120}
              value={form.seoTitle}
              onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="seoDescription" className="block text-xs font-semibold">
              SEO Meta Description
            </label>
            <textarea
              id="seoDescription"
              rows={2}
              maxLength={300}
              value={form.seoDescription}
              onChange={(e) => setForm({ ...form, seoDescription: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving || !slugValid}
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#6EB4FF] hover:bg-[#58A3F7] disabled:opacity-60 text-white font-semibold text-sm flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
