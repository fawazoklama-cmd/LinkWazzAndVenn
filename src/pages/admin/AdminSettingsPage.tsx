import { useEffect, useState, type FormEvent } from 'react';
import { Download, QrCode, Save, Wrench } from 'lucide-react';
import { useAdminData } from '../../context/AdminDataContext';
import { useSiteData } from '../../context/SiteDataContext';
import { saveGeneralSettings } from '../../services/firestoreService';
import type { GeneralSettings } from '../../types/models';
import { formatDateKey } from '../../utils/analyticsHelpers';
import { buildPublicProfileUrl, createSafeBackupPayload, isSafeExternalUrl } from '../../utils/validation';
import { QrCodeModal } from '../../components/QrCodeModal';

export function AdminSettingsPage() {
  const { general, profile, theme, links, media, refreshAdminData } = useAdminData();
  const { refreshPublicData } = useSiteData();

  const [form, setForm] = useState<GeneralSettings>(general);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [qrOpen, setQrOpen] = useState(false);

  useEffect(() => {
    setForm(general);
  }, [general]);

  const publicUrl = buildPublicProfileUrl(
    typeof window !== 'undefined' ? window.location.origin : 'https://linkwazzandvenn.vercel.app',
    form.customDomain,
    profile.profileSlug
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!form.siteName.trim()) {
      setError('Site name is required.');
      return;
    }
    if (form.customDomain.trim() && !isSafeExternalUrl(form.customDomain.trim())) {
      setError('Custom domain URL must start with https:// or http://.');
      return;
    }

    setSaving(true);
    try {
      await saveGeneralSettings(form);
      await Promise.all([refreshAdminData(), refreshPublicData()]);
      setSuccess('General settings updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save general settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleExportBackup = () => {
    const payload = createSafeBackupPayload({
      profile,
      theme,
      general: form,
      links,
      media,
    });
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `linkwazzandvenn-backup-${formatDateKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-[#172B4D] dark:text-[#F1F5F9]">
          Website Settings &amp; Backup
        </h1>
        <p className="text-sm text-[#64748B] dark:text-slate-400 mt-0.5">
          Manage domain preferences, section visibility, maintenance mode, QR codes, and JSON backups.
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}
      {success && (
        <div role="status" className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-semibold">General Configuration</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="siteName" className="block text-xs font-semibold">
                Website Name
              </label>
              <input
                id="siteName"
                type="text"
                maxLength={80}
                value={form.siteName}
                onChange={(e) => setForm({ ...form, siteName: e.target.value })}
                className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="tagline" className="block text-xs font-semibold">
                Tagline
              </label>
              <input
                id="tagline"
                type="text"
                maxLength={140}
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="customDomain" className="block text-xs font-semibold">
              Primary Custom Domain URL (Optional)
            </label>
            <input
              id="customDomain"
              type="url"
              maxLength={255}
              value={form.customDomain}
              onChange={(e) => setForm({ ...form, customDomain: e.target.value })}
              placeholder="https://linkwazzandvenn.vercel.app"
              className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            />
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              Used as the canonical share URL and QR code target when set.
            </p>
          </div>

          <div className="space-y-2.5 pt-2">
            <p className="text-xs font-semibold">Public Section Visibility</p>
            <div className="flex flex-wrap gap-5">
              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.showSearchBar}
                  onChange={(e) => setForm({ ...form, showSearchBar: e.target.checked })}
                  className="w-4 h-4 accent-[#6EB4FF]"
                />
                <span>Show Link Search Bar</span>
              </label>

              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.showPhotoGallery}
                  onChange={(e) => setForm({ ...form, showPhotoGallery: e.target.checked })}
                  className="w-4 h-4 accent-[#6EB4FF]"
                />
                <span>Show Photo Gallery</span>
              </label>

              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.showVideoGallery}
                  onChange={(e) => setForm({ ...form, showVideoGallery: e.target.checked })}
                  className="w-4 h-4 accent-[#6EB4FF]"
                />
                <span>Show Video Gallery</span>
              </label>
            </div>
          </div>
        </div>

        {/* Maintenance Mode */}
        <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Wrench className="w-5 h-5 text-[#6EB4FF]" />
              <div>
                <h2 className="text-base font-semibold">Maintenance Mode</h2>
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  Temporarily display a maintenance notice to public visitors while editing.
                </p>
              </div>
            </div>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.maintenanceMode}
                onChange={(e) => setForm({ ...form, maintenanceMode: e.target.checked })}
                className="w-5 h-5 accent-[#6EB4FF]"
              />
              <span className="text-xs font-semibold">
                {form.maintenanceMode ? 'Enabled' : 'Disabled'}
              </span>
            </label>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="maintenanceMessage" className="block text-xs font-semibold">
              Maintenance Message
            </label>
            <textarea
              id="maintenanceMessage"
              rows={2}
              maxLength={300}
              value={form.maintenanceMessage}
              onChange={(e) => setForm({ ...form, maintenanceMessage: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#6EB4FF] hover:bg-[#58A3F7] disabled:opacity-60 text-white font-semibold text-sm flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>

      {/* QR Code & JSON Backup Tools */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 p-5 space-y-3">
          <h2 className="text-base font-semibold">Public QR Code</h2>
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Generate, customize colors, and download PNG/SVG QR codes pointing to your public page.
          </p>
          <button
            type="button"
            onClick={() => setQrOpen(true)}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-[#D6E8FF] dark:border-slate-700 hover:border-[#6EB4FF] text-sm font-semibold flex items-center gap-2 cursor-pointer"
          >
            <QrCode className="w-4 h-4 text-[#6EB4FF]" />
            Open QR Generator
          </button>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 p-5 space-y-3">
          <h2 className="text-base font-semibold">Export JSON Backup</h2>
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Download profile, theme, links, and media metadata as JSON. Auth credentials are never exported.
          </p>
          <button
            type="button"
            onClick={handleExportBackup}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-[#D6E8FF] dark:border-slate-700 hover:border-[#6EB4FF] text-sm font-semibold flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#6EB4FF]" />
            Export Backup JSON
          </button>
        </div>
      </div>

      <QrCodeModal
        isOpen={qrOpen}
        onClose={() => setQrOpen(false)}
        publicUrl={publicUrl}
        displayName={profile.displayName}
      />
    </div>
  );
}
