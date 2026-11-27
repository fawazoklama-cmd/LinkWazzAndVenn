import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { fetchPublicSiteData } from '../services/firestoreService';
import type {
  GeneralSettings,
  LinkItem,
  MediaItem,
  ProfileSettings,
  ThemeSettings,
} from '../types/models';
import {
  DEFAULT_GENERAL,
  DEFAULT_LINKS,
  DEFAULT_MEDIA,
  DEFAULT_PROFILE,
  DEFAULT_THEME,
} from '../utils/defaultData';
import { buildPublicProfileUrl } from '../utils/validation';

interface SiteDataContextValue {
  profile: ProfileSettings;
  theme: ThemeSettings;
  general: GeneralSettings;
  links: LinkItem[];
  media: MediaItem[];
  loading: boolean;
  error: string | null;
  isUsingSeedDefaults: boolean;
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  setThemePreview: (previewTheme: ThemeSettings | null) => void;
  refreshPublicData: () => Promise<void>;
}

const SiteDataContext = createContext<SiteDataContextValue | null>(null);

const THEME_OVERRIDE_KEY = 'lwv_color_mode_override';

export function SiteDataProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<ProfileSettings>(DEFAULT_PROFILE);
  const [theme, setTheme] = useState<ThemeSettings>(DEFAULT_THEME);
  const [themePreview, setThemePreview] = useState<ThemeSettings | null>(null);
  const [general, setGeneral] = useState<GeneralSettings>(DEFAULT_GENERAL);
  const [links, setLinks] = useState<LinkItem[]>(DEFAULT_LINKS);
  const [media, setMedia] = useState<MediaItem[]>(DEFAULT_MEDIA);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isUsingSeedDefaults, setIsUsingSeedDefaults] = useState(true);

  const [modeOverride, setModeOverride] = useState<'light' | 'dark' | null>(() => {
    try {
      const saved = window.localStorage.getItem(THEME_OVERRIDE_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // Ignore storage access errors
    }
    return null;
  });

  const activeTheme = themePreview || theme;

  const isDarkMode = (() => {
    if (modeOverride) return modeOverride === 'dark';
    if (activeTheme.themeMode === 'dark') return true;
    if (activeTheme.themeMode === 'light') return false;
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  })();

  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDarkMode]);

  const toggleDarkMode = useCallback(() => {
    const next = isDarkMode ? 'light' : 'dark';
    setModeOverride(next);
    try {
      window.localStorage.setItem(THEME_OVERRIDE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
  }, [isDarkMode]);

  const refreshPublicData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPublicSiteData();
      setProfile(data.profile);
      setTheme(data.theme);
      setGeneral(data.general);
      setLinks(data.links);
      setMedia(data.media);
      setIsUsingSeedDefaults(data.isUsingSeedDefaults);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load LinkWazzAndVenn data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshPublicData();
  }, [refreshPublicData]);

  // Keep document title, SEO meta tags, and canonical URL synced
  useEffect(() => {
    const seoTitle = profile.seoTitle || `${profile.displayName} | All Our Links`;
    const seoDesc =
      profile.seoDescription ||
      profile.bio ||
      "Explore Wazz & Venn's social media, projects, photos, videos, and more in one place.";
    document.title = seoTitle;

    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute('content', content);
    };

    setMeta('meta[name="description"]', seoDesc);
    setMeta('meta[property="og:title"]', seoTitle);
    setMeta('meta[property="og:description"]', seoDesc);
    setMeta('meta[name="twitter:title"]', seoTitle);
    setMeta('meta[name="twitter:description"]', seoDesc);

    if (typeof window !== 'undefined') {
      const canonicalUrl = buildPublicProfileUrl(
        window.location.origin,
        general.customDomain,
        profile.profileSlug
      );
      let linkTag = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
      if (!linkTag) {
        linkTag = document.createElement('link');
        linkTag.rel = 'canonical';
        document.head.appendChild(linkTag);
      }
      linkTag.href = canonicalUrl;
    }
  }, [profile, general]);

  return (
    <SiteDataContext.Provider
      value={{
        profile,
        theme: activeTheme,
        general,
        links,
        media,
        loading,
        error,
        isUsingSeedDefaults,
        isDarkMode,
        toggleDarkMode,
        setThemePreview,
        refreshPublicData,
      }}
    >
      {children}
    </SiteDataContext.Provider>
  );
}

export function useSiteData() {
  const ctx = useContext(SiteDataContext);
  if (!ctx) throw new Error('useSiteData must be used inside SiteDataProvider');
  return ctx;
}
