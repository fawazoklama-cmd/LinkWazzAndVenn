import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  Timestamp,
} from 'firebase/firestore';
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
} from 'firebase/storage';
import {
  db,
  handleFirestoreError,
  OperationType,
  storage,
} from '../lib/firebase';
import type {
  AnalyticsEvent,
  GeneralSettings,
  LinkItem,
  MediaItem,
  ProfileSettings,
  ThemeSettings,
} from '../types/models';
import {
  detectDeviceCategory,
  extractReferrerDomain,
  formatDateKey,
  getOrCreateAnonymousVisitorId,
} from '../utils/analyticsHelpers';
import {
  DEFAULT_GENERAL,
  DEFAULT_LINKS,
  DEFAULT_MEDIA,
  DEFAULT_PROFILE,
  DEFAULT_THEME,
} from '../utils/defaultData';
import {
  isSafeExternalUrl,
  isSafeHttpUrl,
  isValidSlug,
  validateMediaFile,
} from '../utils/validation';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'fawazoklama@gmail.com';

function tsToIso(val: unknown): string | undefined {
  if (!val) return undefined;
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return undefined;
}

export async function checkIsAdminUser(
  uid: string | undefined,
  email: string | null | undefined,
  emailVerified: boolean | undefined
): Promise<boolean> {
  if (!uid || !emailVerified) return false;
  if (email && email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
    return true;
  }
  try {
    const adminSnap = await getDoc(doc(db, 'admins', uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

export async function fetchPublicSiteData(): Promise<{
  profile: ProfileSettings;
  theme: ThemeSettings;
  general: GeneralSettings;
  links: LinkItem[];
  media: MediaItem[];
  isUsingSeedDefaults: boolean;
}> {
  let profile = { ...DEFAULT_PROFILE };
  let theme = { ...DEFAULT_THEME };
  let general = { ...DEFAULT_GENERAL };
  let hasSavedSettings = false;

  try {
    const [profileSnap, themeSnap, generalSnap] = await Promise.all([
      getDoc(doc(db, 'settings', 'profile')),
      getDoc(doc(db, 'settings', 'theme')),
      getDoc(doc(db, 'settings', 'general')),
    ]);

    if (profileSnap.exists()) {
      hasSavedSettings = true;
      const d = profileSnap.data();
      profile = {
        ...DEFAULT_PROFILE,
        ...d,
        updatedAt: tsToIso(d.updatedAt),
      } as ProfileSettings;
    }
    if (themeSnap.exists()) {
      hasSavedSettings = true;
      const d = themeSnap.data();
      theme = {
        ...DEFAULT_THEME,
        ...d,
        updatedAt: tsToIso(d.updatedAt),
      } as ThemeSettings;
    }
    if (generalSnap.exists()) {
      hasSavedSettings = true;
      const d = generalSnap.data();
      general = {
        ...DEFAULT_GENERAL,
        ...d,
        updatedAt: tsToIso(d.updatedAt),
      } as GeneralSettings;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'settings');
  }

  let links: LinkItem[] = [];
  try {
    const q = query(
      collection(db, 'links'),
      where('isActive', '==', true),
      limit(100)
    );
    const snap = await getDocs(q);
    links = snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          ...d,
          id: docSnap.id,
          createdAt: tsToIso(d.createdAt),
          updatedAt: tsToIso(d.updatedAt),
        } as LinkItem;
      })
      .sort((a, b) => a.order - b.order);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'links');
  }

  let media: MediaItem[] = [];
  try {
    const q = query(
      collection(db, 'media'),
      where('isVisible', '==', true),
      limit(100)
    );
    const snap = await getDocs(q);
    media = snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          ...d,
          id: docSnap.id,
          createdAt: tsToIso(d.createdAt),
          updatedAt: tsToIso(d.updatedAt),
        } as MediaItem;
      })
      .sort((a, b) => a.order - b.order);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'media');
  }

  const isUsingSeedDefaults = !hasSavedSettings && links.length === 0 && media.length === 0;

  return {
    profile,
    theme,
    general,
    links: isUsingSeedDefaults ? DEFAULT_LINKS : links,
    media: isUsingSeedDefaults ? DEFAULT_MEDIA : media,
    isUsingSeedDefaults,
  };
}

export async function fetchAdminSiteData(): Promise<{
  profile: ProfileSettings;
  theme: ThemeSettings;
  general: GeneralSettings;
  links: LinkItem[];
  media: MediaItem[];
  analytics: AnalyticsEvent[];
  isDatabaseSeeded: boolean;
}> {
  let profile = { ...DEFAULT_PROFILE };
  let theme = { ...DEFAULT_THEME };
  let general = { ...DEFAULT_GENERAL };
  let isDatabaseSeeded = false;

  try {
    const [profileSnap, themeSnap, generalSnap] = await Promise.all([
      getDoc(doc(db, 'settings', 'profile')),
      getDoc(doc(db, 'settings', 'theme')),
      getDoc(doc(db, 'settings', 'general')),
    ]);
    if (profileSnap.exists()) {
      isDatabaseSeeded = true;
      const d = profileSnap.data();
      profile = { ...DEFAULT_PROFILE, ...d, updatedAt: tsToIso(d.updatedAt) } as ProfileSettings;
    }
    if (themeSnap.exists()) {
      isDatabaseSeeded = true;
      const d = themeSnap.data();
      theme = { ...DEFAULT_THEME, ...d, updatedAt: tsToIso(d.updatedAt) } as ThemeSettings;
    }
    if (generalSnap.exists()) {
      isDatabaseSeeded = true;
      const d = generalSnap.data();
      general = { ...DEFAULT_GENERAL, ...d, updatedAt: tsToIso(d.updatedAt) } as GeneralSettings;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'settings');
  }

  let links: LinkItem[] = [];
  try {
    const snap = await getDocs(query(collection(db, 'links'), limit(200)));
    links = snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          ...d,
          id: docSnap.id,
          createdAt: tsToIso(d.createdAt),
          updatedAt: tsToIso(d.updatedAt),
        } as LinkItem;
      })
      .sort((a, b) => a.order - b.order);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'links');
  }

  let media: MediaItem[] = [];
  try {
    const snap = await getDocs(query(collection(db, 'media'), limit(200)));
    media = snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          ...d,
          id: docSnap.id,
          createdAt: tsToIso(d.createdAt),
          updatedAt: tsToIso(d.updatedAt),
        } as MediaItem;
      })
      .sort((a, b) => a.order - b.order);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'media');
  }

  let analytics: AnalyticsEvent[] = [];
  try {
    const snap = await getDocs(
      query(collection(db, 'analytics'), orderBy('timestamp', 'desc'), limit(1000))
    );
    analytics = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        eventType: d.eventType,
        dateKey: d.dateKey,
        linkId: d.linkId,
        linkTitle: d.linkTitle,
        anonymousVisitorId: d.anonymousVisitorId,
        deviceCategory: d.deviceCategory,
        referrerDomain: d.referrerDomain,
        timestamp: tsToIso(d.timestamp) || new Date().toISOString(),
      } as AnalyticsEvent;
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'analytics');
  }

  return {
    profile,
    theme,
    general,
    links,
    media,
    analytics,
    isDatabaseSeeded: isDatabaseSeeded || links.length > 0 || media.length > 0,
  };
}

export async function saveProfileSettings(profile: ProfileSettings): Promise<void> {
  if (!profile.displayName.trim() || profile.displayName.length > 80) {
    throw new Error('Display name must be between 1 and 80 characters.');
  }
  if (!profile.username.trim() || profile.username.length > 50) {
    throw new Error('Username must be between 1 and 50 characters.');
  }
  if (!isValidSlug(profile.profileSlug)) {
    throw new Error('Slug must use only lowercase letters, numbers, and single hyphens.');
  }
  if (profile.profileImage && !isSafeHttpUrl(profile.profileImage)) {
    throw new Error('Profile image URL must be a valid http(s) or local asset path.');
  }

  const payload = {
    displayName: profile.displayName.trim().slice(0, 80),
    username: profile.username.trim().slice(0, 50),
    bio: (profile.bio || '').trim().slice(0, 240),
    description: (profile.description || '').trim().slice(0, 600),
    statusText: (profile.statusText || '').trim().slice(0, 80),
    profileImage: (profile.profileImage || '').trim().slice(0, 1024),
    seoTitle: (profile.seoTitle || '').trim().slice(0, 120),
    seoDescription: (profile.seoDescription || '').trim().slice(0, 300),
    profileSlug: profile.profileSlug.trim().toLowerCase().slice(0, 64),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'settings', 'profile'), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/profile');
  }
}

export async function saveThemeSettings(theme: ThemeSettings): Promise<void> {
  if (theme.backgroundType === 'image' && theme.backgroundValue && !isSafeHttpUrl(theme.backgroundValue)) {
    throw new Error('Background image URL must be a valid http(s) URL.');
  }
  const payload = {
    primaryColor: theme.primaryColor.slice(0, 32),
    secondaryColor: theme.secondaryColor.slice(0, 32),
    backgroundColor: theme.backgroundColor.slice(0, 32),
    surfaceColor: theme.surfaceColor.slice(0, 32),
    textColor: theme.textColor.slice(0, 32),
    buttonColor: theme.buttonColor.slice(0, 32),
    borderColor: theme.borderColor.slice(0, 32),
    fontFamily: theme.fontFamily,
    buttonStyle: theme.buttonStyle,
    backgroundType: theme.backgroundType,
    backgroundValue: (theme.backgroundValue || '').slice(0, 1024),
    layoutWidth: theme.layoutWidth,
    avatarSize: theme.avatarSize,
    linkSpacing: theme.linkSpacing,
    galleryLayout: theme.galleryLayout,
    profileAlign: theme.profileAlign,
    themeMode: theme.themeMode,
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'settings', 'theme'), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/theme');
  }
}

export async function saveGeneralSettings(general: GeneralSettings): Promise<void> {
  if (general.customDomain.trim() && !isSafeExternalUrl(general.customDomain.trim())) {
    throw new Error('Custom domain must start with https:// or http://.');
  }
  const payload = {
    siteName: (general.siteName || 'LinkWazzAndVenn').trim().slice(0, 80),
    tagline: (general.tagline || '').trim().slice(0, 140),
    customDomain: (general.customDomain || '').trim().slice(0, 255),
    maintenanceMode: Boolean(general.maintenanceMode),
    maintenanceMessage: (general.maintenanceMessage || '').trim().slice(0, 300),
    showSearchBar: Boolean(general.showSearchBar),
    showPhotoGallery: Boolean(general.showPhotoGallery),
    showVideoGallery: Boolean(general.showVideoGallery),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'settings', 'general'), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/general');
  }
}

export async function createLinkItem(input: Omit<LinkItem, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  if (!input.title.trim()) throw new Error('Link title is required.');
  if (!isSafeExternalUrl(input.url)) throw new Error('Link URL must be a valid http(s) URL.');
  if (input.thumbnail && !isSafeHttpUrl(input.thumbnail)) {
    throw new Error('Thumbnail must be a valid http(s) or local asset URL.');
  }

  const payload = {
    kind: input.kind,
    category: input.category,
    title: input.title.trim().slice(0, 100),
    url: input.url.trim().slice(0, 1024),
    description: (input.description || '').trim().slice(0, 240),
    platform: (input.platform || '').trim().slice(0, 60),
    icon: (input.icon || 'Link2').trim().slice(0, 60),
    thumbnail: (input.thumbnail || '').trim().slice(0, 1024),
    color: (input.color || '#6EB4FF').trim().slice(0, 32),
    isActive: Boolean(input.isActive),
    isFeatured: Boolean(input.isFeatured),
    order: Number.isFinite(input.order) ? Math.max(0, Math.min(10000, input.order)) : 0,
    clicks: Number.isFinite(input.clicks) ? Math.max(0, input.clicks) : 0,
    startDate: (input.startDate || '').trim().slice(0, 40),
    endDate: (input.endDate || '').trim().slice(0, 40),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const docRef = await addDoc(collection(db, 'links'), payload);
    return docRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'links');
  }
}

export async function updateLinkItem(
  linkId: string,
  input: Omit<LinkItem, 'id' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  if (!input.title.trim()) throw new Error('Link title is required.');
  if (!isSafeExternalUrl(input.url)) throw new Error('Link URL must be a valid http(s) URL.');
  if (input.thumbnail && !isSafeHttpUrl(input.thumbnail)) {
    throw new Error('Thumbnail must be a valid http(s) or local asset URL.');
  }

  const payload = {
    kind: input.kind,
    category: input.category,
    title: input.title.trim().slice(0, 100),
    url: input.url.trim().slice(0, 1024),
    description: (input.description || '').trim().slice(0, 240),
    platform: (input.platform || '').trim().slice(0, 60),
    icon: (input.icon || 'Link2').trim().slice(0, 60),
    thumbnail: (input.thumbnail || '').trim().slice(0, 1024),
    color: (input.color || '#6EB4FF').trim().slice(0, 32),
    isActive: Boolean(input.isActive),
    isFeatured: Boolean(input.isFeatured),
    order: Number.isFinite(input.order) ? Math.max(0, Math.min(10000, input.order)) : 0,
    clicks: Number.isFinite(input.clicks) ? Math.max(0, input.clicks) : 0,
    startDate: (input.startDate || '').trim().slice(0, 40),
    endDate: (input.endDate || '').trim().slice(0, 40),
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, 'links', linkId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `links/${linkId}`);
  }
}

export async function deleteLinkItem(linkId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'links', linkId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `links/${linkId}`);
  }
}

export async function reorderLinksBatch(orderedLinks: LinkItem[]): Promise<void> {
  try {
    const batch = writeBatch(db);
    orderedLinks.forEach((link, idx) => {
      batch.update(doc(db, 'links', link.id), {
        order: idx,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'links');
  }
}

export async function uploadFileToFirebaseStorage(
  file: File,
  folder: 'media/photos' | 'media/videos' | 'profile',
  onProgress: (percent: number) => void
): Promise<{ downloadUrl: string; storagePath: string }> {
  const mediaType = folder === 'media/videos' ? 'video' : 'photo';
  const validation = validateMediaFile(file, mediaType);
  if (!validation.valid) {
    throw new Error(validation.error || 'Invalid file.');
  }

  const safeExt = (file.name.split('.').pop() || 'bin')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 8);
  const uniqueName = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${safeExt}`;
  const storagePath = `${folder}/${uniqueName}`;
  const storageRef = ref(storage, storagePath);

  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type,
    });

    task.on(
      'state_changed',
      (snapshot) => {
        if (snapshot.totalBytes > 0) {
          const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          onProgress(pct);
        }
      },
      (err) => {
        reject(
          new Error(
            err.message ||
              'Failed to upload file to Firebase Storage. Check Storage rules and free-tier quota.'
          )
        );
      },
      async () => {
        try {
          const downloadUrl = await getDownloadURL(task.snapshot.ref);
          resolve({ downloadUrl, storagePath });
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

export async function createMediaItem(
  input: Omit<MediaItem, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  if (!input.title.trim()) throw new Error('Media title is required.');
  if (!isSafeHttpUrl(input.mediaUrl)) throw new Error('Media URL must be valid http(s) or local asset.');

  const payload = {
    type: input.type,
    sourceType: input.sourceType,
    title: input.title.trim().slice(0, 120),
    caption: (input.caption || '').trim().slice(0, 300),
    storagePath: (input.storagePath || '').trim().slice(0, 512),
    mediaUrl: input.mediaUrl.trim().slice(0, 1024),
    thumbnailUrl: (input.thumbnailUrl || '').trim().slice(0, 1024),
    order: Number.isFinite(input.order) ? Math.max(0, Math.min(10000, input.order)) : 0,
    isVisible: Boolean(input.isVisible),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const docRef = await addDoc(collection(db, 'media'), payload);
    return docRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'media');
  }
}

export async function updateMediaItem(
  mediaId: string,
  input: Omit<MediaItem, 'id' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  if (!input.title.trim()) throw new Error('Media title is required.');
  if (!isSafeHttpUrl(input.mediaUrl)) throw new Error('Media URL must be valid http(s) or local asset.');

  const payload = {
    type: input.type,
    sourceType: input.sourceType,
    title: input.title.trim().slice(0, 120),
    caption: (input.caption || '').trim().slice(0, 300),
    storagePath: (input.storagePath || '').trim().slice(0, 512),
    mediaUrl: input.mediaUrl.trim().slice(0, 1024),
    thumbnailUrl: (input.thumbnailUrl || '').trim().slice(0, 1024),
    order: Number.isFinite(input.order) ? Math.max(0, Math.min(10000, input.order)) : 0,
    isVisible: Boolean(input.isVisible),
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, 'media', mediaId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `media/${mediaId}`);
  }
}

export async function deleteMediaItem(item: MediaItem): Promise<void> {
  try {
    await deleteDoc(doc(db, 'media', item.id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `media/${item.id}`);
  }

  if (item.storagePath) {
    try {
      await deleteObject(ref(storage, item.storagePath));
    } catch (err) {
      // Log storage cleanup issue without crashing if file was already removed
      console.warn('Storage file cleanup warning:', err);
    }
  }
}

export async function reorderMediaBatch(orderedMedia: MediaItem[]): Promise<void> {
  try {
    const batch = writeBatch(db);
    orderedMedia.forEach((m, idx) => {
      batch.update(doc(db, 'media', m.id), {
        order: idx,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'media');
  }
}

export async function seedInitialContentToFirestore(): Promise<void> {
  try {
    const batch = writeBatch(db);

    batch.set(doc(db, 'settings', 'profile'), {
      ...DEFAULT_PROFILE,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'settings', 'theme'), {
      ...DEFAULT_THEME,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'settings', 'general'), {
      ...DEFAULT_GENERAL,
      updatedAt: serverTimestamp(),
    });

    DEFAULT_LINKS.forEach((link) => {
      const { id, ...rest } = link;
      batch.set(doc(db, 'links', id), {
        ...rest,
        description: rest.description || '',
        platform: rest.platform || '',
        thumbnail: rest.thumbnail || '',
        color: rest.color || '#6EB4FF',
        startDate: '',
        endDate: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    DEFAULT_MEDIA.forEach((m) => {
      const { id, ...rest } = m;
      batch.set(doc(db, 'media', id), {
        ...rest,
        caption: rest.caption || '',
        storagePath: rest.storagePath || '',
        thumbnailUrl: rest.thumbnailUrl || '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'seed');
  }
}

let lastTrackedViewTimestamp = 0;

export async function trackPageView(): Promise<void> {
  if (typeof window === 'undefined') return;
  if (window.location.pathname.startsWith('/admin')) return;

  const now = Date.now();
  if (now - lastTrackedViewTimestamp < 15000) return; // Prevent rapid duplicate tracking
  lastTrackedViewTimestamp = now;

  try {
    const payload = {
      eventType: 'page_view',
      dateKey: formatDateKey(),
      anonymousVisitorId: getOrCreateAnonymousVisitorId().slice(0, 80),
      deviceCategory: detectDeviceCategory(
        navigator.userAgent,
        window.innerWidth
      ),
      referrerDomain: extractReferrerDomain(document.referrer),
      timestamp: serverTimestamp(),
    };
    await addDoc(collection(db, 'analytics'), payload);
  } catch (err) {
    // Non-blocking analytics failure should not interrupt public browsing
    console.warn('Analytics page_view skipped:', err);
  }
}

export async function trackLinkClick(linkId: string, linkTitle: string): Promise<void> {
  if (typeof window === 'undefined') return;
  if (window.location.pathname.startsWith('/admin')) return;

  try {
    const payload = {
      eventType: 'link_click',
      dateKey: formatDateKey(),
      linkId: linkId.slice(0, 128),
      linkTitle: linkTitle.slice(0, 120),
      anonymousVisitorId: getOrCreateAnonymousVisitorId().slice(0, 80),
      deviceCategory: detectDeviceCategory(
        navigator.userAgent,
        window.innerWidth
      ),
      referrerDomain: extractReferrerDomain(document.referrer),
      timestamp: serverTimestamp(),
    };
    await addDoc(collection(db, 'analytics'), payload);
  } catch (err) {
    console.warn('Analytics link_click skipped:', err);
  }
}
