import { useEffect, useState } from 'react';
import { RotateCcw, Save, X } from 'lucide-react';
import { useAdminData } from '../../context/AdminDataContext';
import { useSiteData } from '../../context/SiteDataContext';
import { saveThemeSettings } from '../../services/firestoreService';
import type {
  ThemeAvatarSize,
  ThemeBackgroundType,
  ThemeButtonStyle,
  ThemeFontFamily,
  ThemeGalleryLayout,
  ThemeLayoutWidth,
  ThemeLinkSpacing,
  ThemeMode,
  ThemeProfileAlign,
  ThemeSettings,
} from '../../types/models';
import { DEFAULT_THEME } from '../../utils/defaultData';
import { PublicLinkCard } from '../../components/PublicLinkCard';

export function AdminThemePage() {
  const { theme, profile, links, refreshAdminData } = useAdminData();
  const { refreshPublicData, setThemePreview } = useSiteData();

  const [draft, setDraft] = useState<ThemeSettings>(theme);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    setDraft(theme);
  }, [theme]);

  useEffect(() => {
    setThemePreview(draft);
    return () => setThemePreview(null);
  }, [draft, setThemePreview]);

  const handleSave = async () => {
    setError(null);
    setSuccess(null);
    setSaving(true);
    try {
      await saveThemeSettings(draft);
      await Promise.all([refreshAdminData(), refreshPublicData()]);
      setSuccess('Theme settings saved to Firestore.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save theme settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setDraft({ ...DEFAULT_THEME });
    setSuccess(null);
    setError(null);
  };

  const handleCancel = () => {
    setDraft(theme);
    setSuccess(null);
    setError(null);
  };

  const previewFont = `'${draft.fontFamily}', 'Plus Jakarta Sans', system-ui, sans-serif`;
  const previewLinks = links.slice(0, 2);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#172B4D] dark:text-[#F1F5F9]">
            Theme Customization
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400 mt-0.5">
            Preview changes live before saving them to Firestore.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCancel}
            className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <X className="w-4 h-4" />
            Cancel
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Theme
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="min-h-[40px] px-4 rounded-xl bg-[#6EB4FF] hover:bg-[#58A3F7] disabled:opacity-60 text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Theme'}
          </button>
        </div>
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

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Controls Column */}
        <div className="xl:col-span-7 space-y-5">
          {/* Colors */}
          <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 p-5 space-y-4">
            <h2 className="text-base font-semibold">Colors</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {(
                [
                  ['primaryColor', 'Primary Accent'],
                  ['secondaryColor', 'Secondary Accent'],
                  ['backgroundColor', 'Background'],
                  ['surfaceColor', 'Card Surface'],
                  ['textColor', 'Text Color'],
                  ['buttonColor', 'Button Accent'],
                  ['borderColor', 'Border Color'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="space-y-1.5 block">
                  <span className="block text-xs font-medium text-[#64748B] dark:text-slate-400">
                    {label}
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={draft[key]}
                      onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                      className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer bg-transparent"
                    />
                    <input
                      type="text"
                      value={draft[key]}
                      onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                      className="w-full min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono"
                    />
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Background & Mode */}
          <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 p-5 space-y-4">
            <h2 className="text-base font-semibold">Background &amp; Appearance Mode</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="bg-type" className="block text-xs font-semibold">
                  Background Type
                </label>
                <select
                  id="bg-type"
                  value={draft.backgroundType}
                  onChange={(e) =>
                    setDraft({ ...draft, backgroundType: e.target.value as ThemeBackgroundType })
                  }
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                >
                  <option value="solid">Solid Color</option>
                  <option value="gradient">Gradient</option>
                  <option value="image">Background Image URL</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="theme-mode" className="block text-xs font-semibold">
                  Default Color Mode
                </label>
                <select
                  id="theme-mode"
                  value={draft.themeMode}
                  onChange={(e) => setDraft({ ...draft, themeMode: e.target.value as ThemeMode })}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                >
                  <option value="light">Light Mode</option>
                  <option value="dark">Dark Mode</option>
                  <option value="system">System Preference</option>
                </select>
              </div>
            </div>

            {draft.backgroundType !== 'solid' && (
              <div className="space-y-1.5">
                <label htmlFor="bg-value" className="block text-xs font-semibold">
                  {draft.backgroundType === 'gradient'
                    ? 'CSS Gradient Value'
                    : 'Background Image URL'}
                </label>
                <input
                  id="bg-value"
                  type="text"
                  value={draft.backgroundValue}
                  onChange={(e) => setDraft({ ...draft, backgroundValue: e.target.value })}
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono"
                />
              </div>
            )}
          </div>

          {/* Typography, Buttons & Layout */}
          <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 p-5 space-y-4">
            <h2 className="text-base font-semibold">Typography, Buttons &amp; Layout</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="font-family" className="block text-xs font-semibold">
                  Font Family
                </label>
                <select
                  id="font-family"
                  value={draft.fontFamily}
                  onChange={(e) =>
                    setDraft({ ...draft, fontFamily: e.target.value as ThemeFontFamily })
                  }
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                >
                  <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                  <option value="Outfit">Outfit</option>
                  <option value="DM Sans">DM Sans</option>
                  <option value="Poppins">Poppins</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="button-style" className="block text-xs font-semibold">
                  Button Style
                </label>
                <select
                  id="button-style"
                  value={draft.buttonStyle}
                  onChange={(e) =>
                    setDraft({ ...draft, buttonStyle: e.target.value as ThemeButtonStyle })
                  }
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                >
                  <option value="rounded">Rounded</option>
                  <option value="pill">Pill</option>
                  <option value="square">Square</option>
                  <option value="shadow">Soft Shadow</option>
                  <option value="outline">Outline</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="layout-width" className="block text-xs font-semibold">
                  Content Width
                </label>
                <select
                  id="layout-width"
                  value={draft.layoutWidth}
                  onChange={(e) =>
                    setDraft({ ...draft, layoutWidth: e.target.value as ThemeLayoutWidth })
                  }
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                >
                  <option value="compact">Compact (576px)</option>
                  <option value="standard">Standard (768px)</option>
                  <option value="wide">Wide (1024px)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="avatar-size" className="block text-xs font-semibold">
                  Profile Photo Size
                </label>
                <select
                  id="avatar-size"
                  value={draft.avatarSize}
                  onChange={(e) =>
                    setDraft({ ...draft, avatarSize: e.target.value as ThemeAvatarSize })
                  }
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                >
                  <option value="sm">Small</option>
                  <option value="md">Medium</option>
                  <option value="lg">Large</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="link-spacing" className="block text-xs font-semibold">
                  Link Spacing
                </label>
                <select
                  id="link-spacing"
                  value={draft.linkSpacing}
                  onChange={(e) =>
                    setDraft({ ...draft, linkSpacing: e.target.value as ThemeLinkSpacing })
                  }
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                >
                  <option value="tight">Tight</option>
                  <option value="normal">Normal</option>
                  <option value="relaxed">Relaxed</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="gallery-layout" className="block text-xs font-semibold">
                  Gallery Shape
                </label>
                <select
                  id="gallery-layout"
                  value={draft.galleryLayout}
                  onChange={(e) =>
                    setDraft({ ...draft, galleryLayout: e.target.value as ThemeGalleryLayout })
                  }
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                >
                  <option value="bento">Bento Grid</option>
                  <option value="grid">Uniform Grid</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="profile-align" className="block text-xs font-semibold">
                  Profile Alignment
                </label>
                <select
                  id="profile-align"
                  value={draft.profileAlign}
                  onChange={(e) =>
                    setDraft({ ...draft, profileAlign: e.target.value as ThemeProfileAlign })
                  }
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                >
                  <option value="center">Centered</option>
                  <option value="left">Left Aligned</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Live Preview Column */}
        <div className="xl:col-span-5 xl:sticky xl:top-20">
          <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-[#64748B] dark:text-slate-400">
              <span>Live Public Preview</span>
              <span>{draft.fontFamily} · {draft.buttonStyle}</span>
            </div>

            <div
              className="rounded-2xl border border-slate-200 dark:border-slate-800 p-6 min-h-[420px] space-y-5 overflow-hidden"
              style={{
                fontFamily: previewFont,
                background:
                  draft.backgroundType === 'solid'
                    ? draft.backgroundColor
                    : draft.backgroundType === 'gradient'
                      ? draft.backgroundValue
                      : draft.backgroundColor,
                color: draft.textColor,
              }}
            >
              <div
                className={`flex flex-col ${
                  draft.profileAlign === 'left' ? 'items-start text-left' : 'items-center text-center'
                }`}
              >
                <img
                  src={profile.profileImage || '/src/assets/images/wazz_venn_avatar_1795786181139.jpg'}
                  alt={profile.displayName}
                  referrerPolicy="no-referrer"
                  className={`rounded-full object-cover border-2 border-white shadow-sm ${
                    draft.avatarSize === 'sm'
                      ? 'w-14 h-14'
                      : draft.avatarSize === 'lg'
                        ? 'w-24 h-24'
                        : 'w-18 h-18'
                  }`}
                />
                <h3 className="mt-3 text-lg font-bold">{profile.displayName}</h3>
                <p className="text-xs opacity-75">{profile.username}</p>
                <p className="mt-2 text-xs opacity-90 max-w-xs">{profile.bio}</p>
              </div>

              <div
                className={
                  draft.linkSpacing === 'tight'
                    ? 'space-y-2'
                    : draft.linkSpacing === 'relaxed'
                      ? 'space-y-4'
                      : 'space-y-3'
                }
              >
                {(previewLinks.length > 0
                  ? previewLinks
                  : [
                      {
                        id: 'p1',
                        kind: 'custom' as const,
                        category: 'Websites' as const,
                        title: 'Wazz & Venn Studio',
                        url: 'https://linkwazzandvenn.vercel.app',
                        description: 'Explore our projects',
                        icon: 'Globe',
                        color: draft.primaryColor,
                        isActive: true,
                        isFeatured: false,
                        order: 0,
                        clicks: 0,
                      },
                      {
                        id: 'p2',
                        kind: 'social' as const,
                        category: 'Social Media' as const,
                        title: 'Instagram',
                        url: 'https://instagram.com',
                        description: '@wazzandvenn',
                        icon: 'Instagram',
                        color: draft.buttonColor,
                        isActive: true,
                        isFeatured: false,
                        order: 1,
                        clicks: 0,
                      },
                    ]
                ).map((link) => (
                  <PublicLinkCard
                    key={link.id}
                    link={link}
                    buttonStyle={draft.buttonStyle}
                    primaryColor={draft.primaryColor}
                    buttonColor={draft.buttonColor}
                    borderColor={draft.borderColor}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
