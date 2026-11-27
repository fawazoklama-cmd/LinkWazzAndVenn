import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { fetchAdminSiteData } from '../services/firestoreService';
import type {
  AnalyticsEvent,
  GeneralSettings,
  LinkItem,
  MediaItem,
  ProfileSettings,
  ThemeSettings,
} from '../types/models';
import {
  DEFAULT_GENERAL,
  DEFAULT_PROFILE,
  DEFAULT_THEME,
} from '../utils/defaultData';

interface AdminDataContextValue {
  profile: ProfileSettings;
  theme: ThemeSettings;
  general: GeneralSettings;
  links: LinkItem[];
  media: MediaItem[];
  analytics: AnalyticsEvent[];
  isDatabaseSeeded: boolean;
  loading: boolean;
  error: string | null;
  refreshAdminData: () => Promise<void>;
}

const AdminDataContext = createContext<AdminDataContextValue | null>(null);

export function AdminDataProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<ProfileSettings>(DEFAULT_PROFILE);
  const [theme, setTheme] = useState<ThemeSettings>(DEFAULT_THEME);
  const [general, setGeneral] = useState<GeneralSettings>(DEFAULT_GENERAL);
  const [links, setLinks] = useState<LinkItem[]>([]);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsEvent[]>([]);
  const [isDatabaseSeeded, setIsDatabaseSeeded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshAdminData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminSiteData();
      setProfile(data.profile);
      setTheme(data.theme);
      setGeneral(data.general);
      setLinks(data.links);
      setMedia(data.media);
      setAnalytics(data.analytics);
      setIsDatabaseSeeded(data.isDatabaseSeeded);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAdminData();
  }, [refreshAdminData]);

  return (
    <AdminDataContext.Provider
      value={{
        profile,
        theme,
        general,
        links,
        media,
        analytics,
        isDatabaseSeeded,
        loading,
        error,
        refreshAdminData,
      }}
    >
      {children}
    </AdminDataContext.Provider>
  );
}

export function useAdminData() {
  const ctx = useContext(AdminDataContext);
  if (!ctx) throw new Error('useAdminData must be used inside AdminDataProvider');
  return ctx;
}
