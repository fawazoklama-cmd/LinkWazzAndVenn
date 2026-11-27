import type {
  BackupExportData,
  GeneralSettings,
  LinkItem,
  MediaItem,
  ProfileSettings,
  ThemeSettings,
} from '../types/models';

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
] as const;

export const ALLOWED_VIDEO_MIME_TYPES = [
  'video/mp4',
  'video/webm',
] as const;

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_VIDEO_BYTES = 25 * 1024 * 1024; // 25 MB (free-tier friendly)

const SLUG_REGEX = /^[a-z0-9-]+$/;
const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

export function isValidSlug(slug: string): boolean {
  const trimmed = slug.trim();
  if (!trimmed || trimmed.length > 64) return false;
  if (trimmed.startsWith('-') || trimmed.endsWith('-')) return false;
  if (trimmed.includes('--')) return false;
  return SLUG_REGEX.test(trimmed);
}

export function normalizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

export function isSafeHttpUrl(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (trimmed.length > 1024) return false;
  // Allow relative local assets like /src/assets/images/...
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/assets/')) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeExternalUrl(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (trimmed.length > 1024) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function normalizeExternalUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    // Reject non-http(s) schemes like javascript: or data:
    return '';
  }
  return `https://${trimmed}`;
}

export function extractYouTubeVideoId(rawUrl: string): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    let id: string | null = null;
    if (host === 'youtu.be') {
      id = parsed.pathname.slice(1).split('/')[0] || null;
    } else if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      if (parsed.pathname === '/watch') {
        id = parsed.searchParams.get('v');
      } else if (parsed.pathname.startsWith('/embed/')) {
        id = parsed.pathname.split('/embed/')[1]?.split('/')[0] || null;
      } else if (parsed.pathname.startsWith('/shorts/')) {
        id = parsed.pathname.split('/shorts/')[1]?.split('/')[0] || null;
      }
    }

    if (id && /^[a-zA-Z0-9_-]{11}$/.test(id)) {
      return id;
    }
    return null;
  } catch {
    return null;
  }
}

export function getSafeYouTubeEmbedUrl(rawUrl: string): string | null {
  const id = extractYouTubeVideoId(rawUrl);
  if (!id) return null;
  return `https://www.youtube-nocookie.com/embed/${id}`;
}

export function getYouTubeThumbnailUrl(rawUrl: string): string | null {
  const id = extractYouTubeVideoId(rawUrl);
  if (!id) return null;
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

export function validateMediaFile(
  file: { type: string; size: number; name?: string },
  mediaType: 'photo' | 'video'
): { valid: boolean; error?: string } {
  if (mediaType === 'photo') {
    const allowed = ALLOWED_IMAGE_MIME_TYPES as readonly string[];
    if (!allowed.includes(file.type.toLowerCase())) {
      return {
        valid: false,
        error: 'Unsupported image format. Please use JPG, JPEG, PNG, or WebP.',
      };
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return {
        valid: false,
        error: 'Image exceeds the 5 MB upload limit. Please compress or choose a smaller file.',
      };
    }
    return { valid: true };
  }

  const allowedVideo = ALLOWED_VIDEO_MIME_TYPES as readonly string[];
  if (!allowedVideo.includes(file.type.toLowerCase())) {
    return {
      valid: false,
      error: 'Unsupported video format. Please upload MP4 or WebM, or use a YouTube link.',
    };
  }
  if (file.size > MAX_VIDEO_BYTES) {
    return {
      valid: false,
      error:
        'Video exceeds the 25 MB limit for Firebase Storage free tier. Please compress it or add a YouTube / external video link instead.',
    };
  }
  return { valid: true };
}

export function isLinkScheduledActive(
  link: Pick<LinkItem, 'isActive' | 'startDate' | 'endDate' | 'url'>,
  now: Date = new Date()
): boolean {
  if (!link.isActive) return false;
  if (!link.url || !isSafeExternalUrl(link.url)) return false;

  const nowMs = now.getTime();
  if (link.startDate) {
    const startMs = Date.parse(link.startDate);
    if (!Number.isNaN(startMs) && nowMs < startMs) return false;
  }
  if (link.endDate) {
    const endMs = Date.parse(link.endDate);
    if (!Number.isNaN(endMs) && nowMs > endMs) return false;
  }
  return true;
}

export function isValidHexColor(color: string): boolean {
  return HEX_COLOR_REGEX.test(color.trim());
}

export function buildPublicProfileUrl(
  baseOrigin: string,
  customDomain: string,
  profileSlug: string
): string {
  const cleanCustom = customDomain.trim().replace(/\/+$/, '');
  const origin =
    cleanCustom && isSafeExternalUrl(cleanCustom) ? cleanCustom : baseOrigin.replace(/\/+$/, '');
  const slug = profileSlug.trim();
  if (!slug || slug === 'wazz-and-venn') {
    return `${origin}/`;
  }
  return `${origin}/${slug}`;
}

export function createSafeBackupPayload(input: {
  profile: ProfileSettings;
  theme: ThemeSettings;
  general: GeneralSettings;
  links: LinkItem[];
  media: MediaItem[];
}): BackupExportData {
  // Explicitly whitelist only non-sensitive public/content configuration fields
  return {
    exportedAt: new Date().toISOString(),
    version: 1,
    profile: {
      displayName: input.profile.displayName,
      username: input.profile.username,
      bio: input.profile.bio,
      description: input.profile.description,
      statusText: input.profile.statusText,
      profileImage: input.profile.profileImage,
      seoTitle: input.profile.seoTitle,
      seoDescription: input.profile.seoDescription,
      profileSlug: input.profile.profileSlug,
    },
    theme: { ...input.theme },
    general: { ...input.general },
    links: input.links.map((l) => ({ ...l })),
    media: input.media.map((m) => ({ ...m })),
  };
}
