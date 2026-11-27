import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowUp,
  ArrowUpRight,
  Image as ImageIcon,
  Moon,
  Play,
  QrCode,
  Search,
  Share2,
  Shield,
  Sun,
  Video as VideoIcon,
  Wrench,
  X,
} from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { useAuth } from '../context/AuthContext';
import { trackLinkClick, trackPageView } from '../services/firestoreService';
import type { LinkCategory, LinkItem, MediaItem } from '../types/models';
import {
  buildPublicProfileUrl,
  getYouTubeThumbnailUrl,
  isLinkScheduledActive,
  isSafeHttpUrl,
} from '../utils/validation';
import { PlatformIcon } from '../components/PlatformIcon';
import { PublicLinkCard } from '../components/PublicLinkCard';
import { QrCodeModal } from '../components/QrCodeModal';
import { ShareModal } from '../components/ShareModal';
import { PhotoLightboxModal, VideoPlayerModal } from '../components/MediaModals';

const ALL_CATEGORIES: Array<'All' | LinkCategory> = [
  'All',
  'Social Media',
  'Websites',
  'Projects',
  'Gaming',
  'Other',
];

export function PublicProfilePage() {
  const { slug } = useParams<{ slug?: string }>();
  const {
    profile,
    theme,
    general,
    links,
    media,
    loading,
    error,
    isDarkMode,
    toggleDarkMode,
  } = useSiteData();
  const { isAdmin } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | LinkCategory>('All');
  const [qrOpen, setQrOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [activeVideo, setActiveVideo] = useState<MediaItem | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [shareToast, setShareToast] = useState<string | null>(null);

  const isSlugMismatch =
    Boolean(slug) &&
    slug !== profile.profileSlug &&
    slug !== 'wazz-and-venn';

  useEffect(() => {
    if (!loading && !error && !general.maintenanceMode && !isSlugMismatch) {
      void trackPageView();
    }
  }, [loading, error, general.maintenanceMode, isSlugMismatch]);

  const publicUrl = useMemo(() => {
    const origin =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://linkwazzandvenn.vercel.app';
    return buildPublicProfileUrl(origin, general.customDomain, profile.profileSlug);
  }, [general.customDomain, profile.profileSlug]);

  const activeLinks = useMemo(() => {
    return links
      .filter((l) => isLinkScheduledActive(l))
      .sort((a, b) => a.order - b.order);
  }, [links]);

  const featuredLink = useMemo(() => {
    return activeLinks.find((l) => l.isFeatured) || null;
  }, [activeLinks]);

  const filteredLinks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeLinks.filter((link) => {
      if (featuredLink && link.id === featuredLink.id && selectedCategory === 'All' && !q) {
        return false;
      }
      if (selectedCategory !== 'All' && link.category !== selectedCategory) {
        return false;
      }
      if (q) {
        const hay = `${link.title} ${link.description || ''} ${link.platform || ''} ${link.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activeLinks, featuredLink, selectedCategory, searchQuery]);

  const socialLinks = useMemo(() => {
    return filteredLinks.filter((l) => l.kind === 'social');
  }, [filteredLinks]);

  const customLinks = useMemo(() => {
    return filteredLinks.filter((l) => l.kind === 'custom');
  }, [filteredLinks]);

  const visibleCategories = useMemo(() => {
    const used = new Set(activeLinks.map((l) => l.category));
    return ALL_CATEGORIES.filter((cat) => cat === 'All' || used.has(cat));
  }, [activeLinks]);

  const visiblePhotos = useMemo(() => {
    return media
      .filter((m) => m.isVisible && m.type === 'photo' && isSafeHttpUrl(m.mediaUrl))
      .sort((a, b) => a.order - b.order);
  }, [media]);

  const visibleVideos = useMemo(() => {
    return media
      .filter((m) => m.isVisible && m.type === 'video' && isSafeHttpUrl(m.mediaUrl))
      .sort((a, b) => a.order - b.order);
  }, [media]);

  const handleLinkClick = (link: LinkItem) => {
    void trackLinkClick(link.id, link.title);
  };

  const handleQuickShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${profile.displayName} | ${general.siteName}`,
          text: `Check out ${profile.displayName}'s links!`,
          url: publicUrl,
        });
        return;
      } catch {
        // Fallback to ShareModal if user dismissed or Web Share failed
      }
    }
    try {
      await navigator.clipboard.writeText(publicUrl);
      setShareToast('Profile URL copied to clipboard!');
      setTimeout(() => setShareToast(null), 2600);
    } catch {
      setShareOpen(true);
    }
  };

  const widthClass =
    theme.layoutWidth === 'compact'
      ? 'max-w-xl'
      : theme.layoutWidth === 'wide'
        ? 'max-w-5xl'
        : 'max-w-3xl';

  const avatarSizeClass =
    theme.avatarSize === 'sm'
      ? 'w-20 h-20'
      : theme.avatarSize === 'lg'
        ? 'w-32 h-32'
        : 'w-26 h-26';

  const linkGapClass =
    theme.linkSpacing === 'tight'
      ? 'space-y-2'
      : theme.linkSpacing === 'relaxed'
        ? 'space-y-4'
        : 'space-y-3';

  const fontStack = `'${theme.fontFamily}', 'Plus Jakarta Sans', system-ui, sans-serif`;

  const backgroundStyle = useMemo(() => {
    if (isDarkMode) return undefined;
    if (theme.backgroundType === 'solid') {
      return { backgroundColor: theme.backgroundColor || '#F4F9FF' };
    }
    if (theme.backgroundType === 'image' && isSafeHttpUrl(theme.backgroundValue)) {
      return {
        backgroundImage: `linear-gradient(to bottom, rgba(244,249,255,0.86), rgba(244,249,255,0.96)), url("${theme.backgroundValue}")`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      };
    }
    return {
      background:
        theme.backgroundValue ||
        'linear-gradient(160deg, #F4F9FF 0%, #E6F2FF 55%, #FFFFFF 100%)',
    };
  }, [isDarkMode, theme]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4F9FF] dark:bg-[#0B1220] flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-xl space-y-5 animate-pulse">
          <div className="mx-auto w-24 h-24 rounded-full bg-[#A8D5FF]/50 dark:bg-slate-800" />
          <div className="mx-auto h-6 w-48 rounded-lg bg-[#A8D5FF]/40 dark:bg-slate-800" />
          <div className="mx-auto h-4 w-72 rounded-lg bg-slate-200 dark:bg-slate-800" />
          <div className="h-16 w-full rounded-2xl bg-white dark:bg-slate-900" />
          <div className="h-16 w-full rounded-2xl bg-white dark:bg-slate-900" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#F4F9FF] dark:bg-[#0B1220] flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 p-6 text-center shadow-sm">
          <h1 className="text-lg font-semibold text-[#172B4D] dark:text-[#F1F5F9]">
            Unable to load profile
          </h1>
          <p className="mt-2 text-sm text-[#64748B] dark:text-slate-400">{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2.5 rounded-xl bg-[#6EB4FF] text-white text-sm font-medium cursor-pointer"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (isSlugMismatch) {
    return (
      <div className="min-h-screen bg-[#F4F9FF] dark:bg-[#0B1220] flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 p-7 text-center shadow-sm">
          <h1 className="text-xl font-bold text-[#172B4D] dark:text-[#F1F5F9]">
            Profile URL Updated
          </h1>
          <p className="mt-2 text-sm text-[#64748B] dark:text-slate-400">
            The link <span className="font-mono">/{slug}</span> is no longer active. Visit {profile.displayName}&apos;s current page below.
          </p>
          <Link
            to="/"
            className="mt-5 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#6EB4FF] hover:bg-[#58A3F7] text-white text-sm font-medium transition-colors"
          >
            Go to Current Profile
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  if (general.maintenanceMode) {
    return (
      <div className="min-h-screen bg-[#F4F9FF] dark:bg-[#0B1220] flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 w-12 h-12 rounded-2xl bg-[#E6F2FF] dark:bg-slate-800 flex items-center justify-center text-[#6EB4FF]">
            <Wrench className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-[#172B4D] dark:text-[#F1F5F9]">
            {general.siteName} is Updating
          </h1>
          <p className="mt-2 text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
            {general.maintenanceMessage}
          </p>
          <Link
            to="/admin"
            className="mt-6 inline-flex items-center gap-1.5 text-xs font-medium text-[#6EB4FF] hover:underline"
          >
            <Shield className="w-3.5 h-3.5" />
            Owner Admin Login
          </Link>
        </div>
      </div>
    );
  }

  const currentYear = new Date().getFullYear();

  return (
    <div
      className="min-h-screen bg-[#F4F9FF] dark:bg-[#0B1220] text-[#172B4D] dark:text-[#F1F5F9] transition-colors duration-200"
      style={{
        fontFamily: fontStack,
        ...backgroundStyle,
      }}
    >
      {/* Compact Sticky Header */}
      <header className="sticky top-0 z-30 backdrop-blur-md bg-[#F4F9FF]/80 dark:bg-[#0B1220]/80 border-b border-[#D6E8FF]/70 dark:border-slate-800/80">
        <div className={`mx-auto ${widthClass} px-4 sm:px-6 h-14 flex items-center justify-between gap-4`}>
          <a
            href="#top"
            className="text-base font-bold tracking-tight text-[#172B4D] dark:text-[#F1F5F9] whitespace-nowrap shrink-0 flex items-center gap-2"
          >
            <span
              className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs font-bold shadow-xs"
              style={{ backgroundColor: theme.primaryColor || '#6EB4FF' }}
            >
              WV
            </span>
            <span>{general.siteName || 'LinkWazzAndVenn'}</span>
          </a>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#172B4D] dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 border border-transparent hover:border-[#D6E8FF] dark:hover:border-slate-700 transition-colors cursor-pointer"
            >
              {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setQrOpen(true)}
              aria-label="Open QR Code"
              className="min-h-[40px] min-w-[40px] sm:px-3 flex items-center justify-center gap-1.5 rounded-xl text-sm font-medium text-[#172B4D] dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 border border-transparent hover:border-[#D6E8FF] dark:hover:border-slate-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <QrCode className="w-4 h-4" />
              <span className="hidden sm:inline">QR Code</span>
            </button>

            <button
              type="button"
              onClick={handleQuickShare}
              aria-label="Share Profile"
              className="min-h-[40px] px-3.5 flex items-center justify-center gap-1.5 rounded-xl text-sm font-semibold text-white shadow-xs transition-opacity hover:opacity-95 cursor-pointer whitespace-nowrap"
              style={{ backgroundColor: theme.primaryColor === '#6EB4FF' ? '#2574DB' : theme.primaryColor || '#2574DB' }}
            >
              <Share2 className="w-4 h-4" />
              <span>Share</span>
            </button>
          </div>
        </div>
      </header>

      {shareToast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-40 px-4 py-2.5 rounded-xl bg-[#172B4D] text-white text-sm font-medium shadow-lg flex items-center gap-2"
        >
          <span>{shareToast}</span>
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className="underline text-[#A8D5FF] text-xs cursor-pointer"
          >
            Options
          </button>
        </div>
      )}

      {/* Main Public Content */}
      <main id="top" className={`mx-auto ${widthClass} px-4 sm:px-6 pt-8 pb-16 space-y-10`}>
        {/* Profile Section */}
        <section
          aria-label="Profile"
          className={`flex flex-col ${
            theme.profileAlign === 'left' ? 'items-start text-left' : 'items-center text-center'
          }`}
        >
          <div className="relative">
            {profile.profileImage && isSafeHttpUrl(profile.profileImage) && !avatarFailed ? (
              <img
                src={profile.profileImage}
                alt={profile.displayName}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className={`${avatarSizeClass} rounded-full object-cover border-4 border-white dark:border-[#111C2E] shadow-md`}
              />
            ) : (
              <div
                className={`${avatarSizeClass} rounded-full flex items-center justify-center text-white text-2xl font-bold border-4 border-white dark:border-[#111C2E] shadow-md`}
                style={{ backgroundColor: theme.primaryColor || '#6EB4FF' }}
              >
                W&amp;V
              </div>
            )}
          </div>

          <h1 className="mt-4 text-2xl sm:text-3xl font-bold tracking-tight text-[#172B4D] dark:text-[#F1F5F9] [text-wrap:balance]">
            {profile.displayName}
          </h1>

          <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2 text-sm text-[#64748B] dark:text-slate-400">
            <span className="font-medium text-[#172B4D]/80 dark:text-slate-300">
              {profile.username}
            </span>
            {profile.statusText && (
              <>
                <span aria-hidden="true">·</span>
                <span>{profile.statusText}</span>
              </>
            )}
          </div>

          {profile.bio && (
            <p className="mt-3 max-w-xl text-[15px] sm:text-base text-[#172B4D]/90 dark:text-slate-200 leading-relaxed">
              {profile.bio}
            </p>
          )}

          {profile.description && (
            <p className="mt-1.5 max-w-xl text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
              {profile.description}
            </p>
          )}
        </section>

        {/* Featured Link */}
        {featuredLink && (
          <section aria-label="Featured Link">
            <a
              href={featuredLink.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => handleLinkClick(featuredLink)}
              className="group block rounded-2xl overflow-hidden bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 shadow-sm hover:shadow-md transition-all duration-150"
            >
              {featuredLink.thumbnail && isSafeHttpUrl(featuredLink.thumbnail) && (
                <div className="relative aspect-[16/7] w-full overflow-hidden bg-[#E6F2FF] dark:bg-slate-900">
                  <img
                    src={featuredLink.thumbnail}
                    alt={featuredLink.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-slate-950/15 to-transparent" />
                  <span className="absolute top-3 left-3 text-xs font-semibold text-white bg-slate-950/55 backdrop-blur-sm px-2.5 py-1 rounded-lg">
                    Featured
                  </span>
                </div>
              )}
              <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: featuredLink.color || theme.primaryColor || '#6EB4FF' }}
                  >
                    <PlatformIcon name={featuredLink.icon} className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-[#172B4D] dark:text-[#F1F5F9] line-clamp-2 sm:truncate">
                      {featuredLink.title}
                    </h2>
                    {featuredLink.description && (
                      <p className="text-sm text-[#64748B] dark:text-slate-400 line-clamp-2 mt-0.5">
                        {featuredLink.description}
                      </p>
                    )}
                  </div>
                </div>
                <span
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-white shrink-0 flex items-center gap-1 whitespace-nowrap"
                  style={{ backgroundColor: theme.primaryColor === '#6EB4FF' ? '#2574DB' : theme.primaryColor || '#2574DB' }}
                >
                  Open
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </a>
          </section>
        )}

        {/* Search & Category Controls */}
        {(general.showSearchBar || visibleCategories.length > 2) && activeLinks.length > 0 && (
          <section aria-label="Filter Links" className="space-y-3">
            {general.showSearchBar && (
              <div className="relative">
                <Search
                  className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search links by title or category..."
                  aria-label="Search links"
                  className="w-full min-h-[44px] pl-10 pr-10 py-2.5 rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 text-sm text-[#172B4D] dark:text-[#F1F5F9] placeholder:text-[#64748B]/70 focus:outline-none focus:ring-2 focus:ring-[#6EB4FF]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}

            {visibleCategories.length > 2 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {visibleCategories.map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'text-white shadow-xs'
                          : 'bg-white/80 dark:bg-[#111C2E] text-[#64748B] dark:text-slate-300 border border-[#D6E8FF] dark:border-slate-800 hover:text-[#172B4D] dark:hover:text-white'
                      }`}
                      style={
                        active
                          ? { backgroundColor: theme.primaryColor === '#6EB4FF' ? '#2574DB' : theme.primaryColor || '#2574DB' }
                          : undefined
                      }
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Social Media Links */}
        {socialLinks.length > 0 && (
          <section aria-labelledby="social-links-heading" className="space-y-3.5">
            <div className="flex items-center justify-between">
              <h2
                id="social-links-heading"
                className="text-sm font-semibold text-[#64748B] dark:text-slate-400 tracking-wide"
              >
                Socials
              </h2>
              <span className="text-xs text-[#64748B] dark:text-slate-500 tabular-nums">
                {socialLinks.length} active
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {socialLinks.map((link) => (
                <PublicLinkCard
                  key={link.id}
                  link={link}
                  buttonStyle={theme.buttonStyle}
                  primaryColor={theme.primaryColor}
                  buttonColor={theme.buttonColor}
                  borderColor={theme.borderColor}
                  onLinkClick={handleLinkClick}
                />
              ))}
            </div>
          </section>
        )}

        {/* Custom Links */}
        {customLinks.length > 0 && (
          <section aria-labelledby="custom-links-heading" className="space-y-3.5">
            <div className="flex items-center justify-between">
              <h2
                id="custom-links-heading"
                className="text-sm font-semibold text-[#64748B] dark:text-slate-400 tracking-wide"
              >
                Links &amp; Projects
              </h2>
              <span className="text-xs text-[#64748B] dark:text-slate-500 tabular-nums">
                {customLinks.length} links
              </span>
            </div>

            <div className={linkGapClass}>
              {customLinks.map((link) => (
                <PublicLinkCard
                  key={link.id}
                  link={link}
                  buttonStyle={theme.buttonStyle}
                  primaryColor={theme.primaryColor}
                  buttonColor={theme.buttonColor}
                  borderColor={theme.borderColor}
                  onLinkClick={handleLinkClick}
                />
              ))}
            </div>
          </section>
        )}

        {/* Empty Search State */}
        {filteredLinks.length === 0 && !featuredLink && (
          <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 p-8 text-center">
            <p className="text-sm font-medium text-[#172B4D] dark:text-[#F1F5F9]">
              No matching links found
            </p>
            <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
              Try clearing your search or switching back to All categories.
            </p>
            {(searchQuery || selectedCategory !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                }}
                className="mt-3 px-4 py-2 rounded-xl bg-[#6EB4FF] text-white text-xs font-medium cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        )}

        {/* Photo Gallery */}
        {general.showPhotoGallery && visiblePhotos.length > 0 && (
          <section aria-labelledby="photo-gallery-heading" className="space-y-3.5">
            <div className="flex items-center justify-between">
              <h2
                id="photo-gallery-heading"
                className="text-sm font-semibold text-[#64748B] dark:text-slate-400 flex items-center gap-2"
              >
                <ImageIcon className="w-4 h-4 text-[#6EB4FF]" aria-hidden="true" />
                Photo Gallery
              </h2>
              <span className="text-xs text-[#64748B] dark:text-slate-500 tabular-nums">
                {visiblePhotos.length} photos
              </span>
            </div>

            <div
              className={
                theme.galleryLayout === 'bento'
                  ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5'
                  : 'grid grid-cols-2 sm:grid-cols-3 gap-3.5'
              }
            >
              {visiblePhotos.map((photo, idx) => (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className={`group relative overflow-hidden rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 text-left cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#6EB4FF] ${
                    theme.galleryLayout === 'bento' && idx === 0 && visiblePhotos.length >= 3
                      ? 'sm:col-span-2 lg:col-span-1'
                      : ''
                  }`}
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-900">
                    <img
                      src={photo.mediaUrl}
                      alt={photo.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>
                  {(photo.title || photo.caption) && (
                    <div className="p-3">
                      <p className="text-sm font-semibold text-[#172B4D] dark:text-[#F1F5F9] truncate">
                        {photo.title}
                      </p>
                      {photo.caption && (
                        <p className="text-xs text-[#64748B] dark:text-slate-400 line-clamp-2 mt-0.5">
                          {photo.caption}
                        </p>
                      )}
                    </div>
                  )}
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Video Gallery */}
        {general.showVideoGallery && visibleVideos.length > 0 && (
          <section aria-labelledby="video-gallery-heading" className="space-y-3.5">
            <div className="flex items-center justify-between">
              <h2
                id="video-gallery-heading"
                className="text-sm font-semibold text-[#64748B] dark:text-slate-400 flex items-center gap-2"
              >
                <VideoIcon className="w-4 h-4 text-[#6EB4FF]" aria-hidden="true" />
                Video Gallery
              </h2>
              <span className="text-xs text-[#64748B] dark:text-slate-500 tabular-nums">
                {visibleVideos.length} videos
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {visibleVideos.map((vid) => {
                const thumb =
                  vid.thumbnailUrl ||
                  (vid.sourceType === 'youtube' ? getYouTubeThumbnailUrl(vid.mediaUrl) : null);
                return (
                  <button
                    key={vid.id}
                    type="button"
                    onClick={() => setActiveVideo(vid)}
                    className="group rounded-2xl overflow-hidden bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 text-left cursor-pointer hover:shadow-md transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#6EB4FF]"
                  >
                    <div className="relative aspect-video w-full bg-slate-900 flex items-center justify-center overflow-hidden">
                      {thumb && isSafeHttpUrl(thumb) ? (
                        <img
                          src={thumb}
                          alt={vid.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-[#6EB4FF]/30 to-[#172B4D]/80 flex items-center justify-center">
                          <VideoIcon className="w-10 h-10 text-white/70" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-slate-950/30 group-hover:bg-slate-950/20 transition-colors flex items-center justify-center">
                        <span className="w-12 h-12 rounded-full bg-white/95 text-[#172B4D] flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
                          <Play className="w-5 h-5 fill-current ml-0.5" />
                        </span>
                      </div>
                    </div>
                    <div className="p-3.5">
                      <p className="text-sm font-semibold text-[#172B4D] dark:text-[#F1F5F9] truncate">
                        {vid.title}
                      </p>
                      {vid.caption && (
                        <p className="text-xs text-[#64748B] dark:text-slate-400 line-clamp-2 mt-0.5">
                          {vid.caption}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#D6E8FF]/80 dark:border-slate-800/80 bg-white/60 dark:bg-[#0B1220]">
        <div className={`mx-auto ${widthClass} px-4 sm:px-6 py-7 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B] dark:text-slate-400`}>
          <div className="flex flex-col sm:flex-row items-center gap-2 text-center sm:text-left">
            <span className="font-semibold text-[#172B4D] dark:text-[#F1F5F9]">
              {general.siteName || 'LinkWazzAndVenn'}
            </span>
            <span className="hidden sm:inline" aria-hidden="true">·</span>
            <span>&copy; {currentYear} LinkWazzAndVenn. All rights reserved.</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="px-3 py-1.5 rounded-lg hover:bg-white dark:hover:bg-slate-800 text-[#172B4D] dark:text-slate-200 font-medium transition-colors cursor-pointer"
            >
              Share
            </button>
            <a
              href="#top"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg hover:bg-white dark:hover:bg-slate-800 text-[#172B4D] dark:text-slate-200 font-medium transition-colors"
            >
              <ArrowUp className="w-3.5 h-3.5" />
              Top
            </a>
            <Link
              to={isAdmin ? '/admin' : '/admin/login'}
              className="px-3 py-1.5 rounded-lg hover:bg-white dark:hover:bg-slate-800 text-[#64748B] hover:text-[#172B4D] dark:hover:text-white transition-colors"
            >
              {isAdmin ? 'Dashboard' : 'Admin'}
            </Link>
          </div>
        </div>
      </footer>

      {/* Interactive Modals */}
      <QrCodeModal
        isOpen={qrOpen}
        onClose={() => setQrOpen(false)}
        publicUrl={publicUrl}
        displayName={profile.displayName}
      />

      <ShareModal
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        publicUrl={publicUrl}
        displayName={profile.displayName}
      />

      <PhotoLightboxModal
        photos={visiblePhotos}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={(idx) => setLightboxIndex(idx)}
      />

      <VideoPlayerModal
        video={activeVideo}
        onClose={() => setActiveVideo(null)}
      />
    </div>
  );
}
