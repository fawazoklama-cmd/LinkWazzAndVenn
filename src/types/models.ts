export type LinkKind = 'social' | 'custom';

export type LinkCategory =
  | 'Social Media'
  | 'Websites'
  | 'Projects'
  | 'Gaming'
  | 'Other';

export type SocialPlatform =
  | 'Instagram'
  | 'TikTok'
  | 'YouTube'
  | 'Discord'
  | 'Facebook'
  | 'X'
  | 'Threads'
  | 'GitHub'
  | 'Telegram'
  | 'WhatsApp'
  | 'Spotify'
  | 'Twitch'
  | 'Pinterest'
  | 'LinkedIn'
  | 'Website'
  | 'Custom';

export interface ProfileSettings {
  displayName: string;
  username: string;
  bio: string;
  description: string;
  statusText: string;
  profileImage: string;
  seoTitle: string;
  seoDescription: string;
  profileSlug: string;
  updatedAt?: string;
}

export type ThemeFontFamily =
  | 'Plus Jakarta Sans'
  | 'Outfit'
  | 'DM Sans'
  | 'Poppins';

export type ThemeButtonStyle =
  | 'rounded'
  | 'pill'
  | 'square'
  | 'shadow'
  | 'outline';

export type ThemeBackgroundType = 'solid' | 'gradient' | 'image';
export type ThemeLayoutWidth = 'compact' | 'standard' | 'wide';
export type ThemeAvatarSize = 'sm' | 'md' | 'lg';
export type ThemeLinkSpacing = 'tight' | 'normal' | 'relaxed';
export type ThemeGalleryLayout = 'grid' | 'bento';
export type ThemeProfileAlign = 'center' | 'left';
export type ThemeMode = 'light' | 'dark' | 'system';

export interface ThemeSettings {
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  buttonColor: string;
  borderColor: string;
  fontFamily: ThemeFontFamily;
  buttonStyle: ThemeButtonStyle;
  backgroundType: ThemeBackgroundType;
  backgroundValue: string;
  layoutWidth: ThemeLayoutWidth;
  avatarSize: ThemeAvatarSize;
  linkSpacing: ThemeLinkSpacing;
  galleryLayout: ThemeGalleryLayout;
  profileAlign: ThemeProfileAlign;
  themeMode: ThemeMode;
  updatedAt?: string;
}

export interface GeneralSettings {
  siteName: string;
  tagline: string;
  customDomain: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  showSearchBar: boolean;
  showPhotoGallery: boolean;
  showVideoGallery: boolean;
  updatedAt?: string;
}

export interface LinkItem {
  id: string;
  kind: LinkKind;
  category: LinkCategory;
  title: string;
  url: string;
  description?: string;
  platform?: string;
  icon: string;
  thumbnail?: string;
  color?: string;
  isActive: boolean;
  isFeatured: boolean;
  order: number;
  clicks: number;
  startDate?: string;
  endDate?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type MediaType = 'photo' | 'video';
export type MediaSourceType = 'upload' | 'youtube' | 'external';

export interface MediaItem {
  id: string;
  type: MediaType;
  sourceType: MediaSourceType;
  title: string;
  caption?: string;
  storagePath?: string;
  mediaUrl: string;
  thumbnailUrl?: string;
  order: number;
  isVisible: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type DeviceCategory = 'mobile' | 'tablet' | 'desktop' | 'tv';

export interface AnalyticsEvent {
  id?: string;
  eventType: 'page_view' | 'link_click';
  dateKey: string;
  linkId?: string;
  linkTitle?: string;
  anonymousVisitorId: string;
  deviceCategory: DeviceCategory;
  referrerDomain: string;
  timestamp: string;
}

export type TimeframeFilter = 'today' | '7d' | '30d' | 'all';

export interface DailyMetricPoint {
  dateKey: string;
  label: string;
  views: number;
  uniqueVisitors: number;
  clicks: number;
}

export interface BackupExportData {
  exportedAt: string;
  version: number;
  profile: ProfileSettings;
  theme: ThemeSettings;
  general: GeneralSettings;
  links: LinkItem[];
  media: MediaItem[];
}
