import type {
  AnalyticsEvent,
  DailyMetricPoint,
  DeviceCategory,
  LinkItem,
  TimeframeFilter,
} from '../types/models';

const VISITOR_STORAGE_KEY = 'lwv_anon_visitor_v1';
const VISITOR_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

export function formatDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatShortDateLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function detectDeviceCategory(userAgent: string, viewportWidth?: number): DeviceCategory {
  const ua = (userAgent || '').toLowerCase();
  if (/smart-tv|smarttv|googletv|appletv|hbbtv|tizen|web0s|netcast/.test(ua)) {
    return 'tv';
  }
  if (/ipad|tablet|playbook|silk|(android(?!.*mobi))/.test(ua)) {
    return 'tablet';
  }
  if (/mobi|iphone|ipod|android|blackberry|iemobile|opera mini/.test(ua)) {
    return 'mobile';
  }
  if (typeof viewportWidth === 'number') {
    if (viewportWidth < 640) return 'mobile';
    if (viewportWidth < 1024) return 'tablet';
  }
  return 'desktop';
}

export function extractReferrerDomain(referrer: string): string {
  if (!referrer) return 'direct';
  try {
    const parsed = new URL(referrer);
    return parsed.hostname.replace(/^www\./, '').slice(0, 120) || 'direct';
  } catch {
    return 'direct';
  }
}

export function getOrCreateAnonymousVisitorId(): string {
  try {
    const raw = window.localStorage.getItem(VISITOR_STORAGE_KEY);
    const now = Date.now();
    if (raw) {
      const parsed = JSON.parse(raw) as { id?: string; expiresAt?: number };
      if (parsed.id && typeof parsed.expiresAt === 'number' && parsed.expiresAt > now) {
        return parsed.id;
      }
    }
    const randomId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `v_${Math.random().toString(36).slice(2)}_${now.toString(36)}`;
    window.localStorage.setItem(
      VISITOR_STORAGE_KEY,
      JSON.stringify({ id: randomId, expiresAt: now + VISITOR_TTL_MS })
    );
    return randomId;
  } catch {
    return `ephemeral_${Date.now().toString(36)}`;
  }
}

export function getCutoffDateKey(timeframe: TimeframeFilter, now: Date = new Date()): string | null {
  if (timeframe === 'all') return null;
  const copy = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (timeframe === 'today') {
    return formatDateKey(copy);
  }
  const daysBack = timeframe === '7d' ? 6 : 29;
  copy.setDate(copy.getDate() - daysBack);
  return formatDateKey(copy);
}

export function filterEventsByTimeframe(
  events: AnalyticsEvent[],
  timeframe: TimeframeFilter,
  now: Date = new Date()
): AnalyticsEvent[] {
  const cutoff = getCutoffDateKey(timeframe, now);
  if (!cutoff) return events;
  return events.filter((ev) => ev.dateKey >= cutoff);
}

export function aggregateAnalytics(
  events: AnalyticsEvent[],
  timeframe: TimeframeFilter,
  links: LinkItem[],
  now: Date = new Date()
): {
  totalViews: number;
  uniqueVisitors: number;
  totalClicks: number;
  dailySeries: DailyMetricPoint[];
  topLinks: Array<{ linkId: string; title: string; clicks: number }>;
  deviceBreakdown: Record<DeviceCategory, number>;
  topReferrers: Array<{ domain: string; count: number }>;
} {
  const filtered = filterEventsByTimeframe(events, timeframe, now);

  let totalViews = 0;
  let totalClicks = 0;
  const uniqueVisitorSet = new Set<string>();
  const dayBuckets = new Map<
    string,
    { views: number; clicks: number; visitors: Set<string> }
  >();
  const linkClickCounts = new Map<string, { title: string; clicks: number }>();
  const deviceBreakdown: Record<DeviceCategory, number> = {
    mobile: 0,
    tablet: 0,
    desktop: 0,
    tv: 0,
  };
  const referrerCounts = new Map<string, number>();

  for (const ev of filtered) {
    if (!dayBuckets.has(ev.dateKey)) {
      dayBuckets.set(ev.dateKey, { views: 0, clicks: 0, visitors: new Set() });
    }
    const bucket = dayBuckets.get(ev.dateKey)!;

    if (ev.eventType === 'page_view') {
      totalViews += 1;
      bucket.views += 1;
      if (ev.anonymousVisitorId) {
        uniqueVisitorSet.add(ev.anonymousVisitorId);
        bucket.visitors.add(ev.anonymousVisitorId);
      }
      const dev = ev.deviceCategory || 'desktop';
      if (dev in deviceBreakdown) {
        deviceBreakdown[dev] += 1;
      }
      const ref = ev.referrerDomain || 'direct';
      referrerCounts.set(ref, (referrerCounts.get(ref) || 0) + 1);
    } else if (ev.eventType === 'link_click') {
      totalClicks += 1;
      bucket.clicks += 1;
      if (ev.linkId) {
        const matchedLink = links.find((l) => l.id === ev.linkId);
        const title = matchedLink?.title || ev.linkTitle || 'Untitled Link';
        const existing = linkClickCounts.get(ev.linkId);
        linkClickCounts.set(ev.linkId, {
          title,
          clicks: (existing?.clicks || 0) + 1,
        });
      }
    }
  }

  // Build continuous daily series for 7d or 30d or today
  const seriesKeys: string[] = [];
  if (timeframe === 'today') {
    seriesKeys.push(formatDateKey(now));
  } else if (timeframe === '7d' || timeframe === '30d') {
    const count = timeframe === '7d' ? 7 : 30;
    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      seriesKeys.push(formatDateKey(d));
    }
  } else {
    const sorted = Array.from(dayBuckets.keys()).sort();
    if (sorted.length === 0) {
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        seriesKeys.push(formatDateKey(d));
      }
    } else {
      seriesKeys.push(...sorted);
    }
  }

  const dailySeries: DailyMetricPoint[] = seriesKeys.map((dateKey) => {
    const bucket = dayBuckets.get(dateKey);
    return {
      dateKey,
      label: formatShortDateLabel(dateKey),
      views: bucket?.views || 0,
      uniqueVisitors: bucket?.visitors.size || 0,
      clicks: bucket?.clicks || 0,
    };
  });

  const topLinks = Array.from(linkClickCounts.entries())
    .map(([linkId, data]) => ({ linkId, title: data.title, clicks: data.clicks }))
    .sort((a, b) => b.clicks - a.clicks)
    .slice(0, 8);

  const topReferrers = Array.from(referrerCounts.entries())
    .map(([domain, count]) => ({ domain, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  return {
    totalViews,
    uniqueVisitors: uniqueVisitorSet.size,
    totalClicks,
    dailySeries,
    topLinks,
    deviceBreakdown,
    topReferrers,
  };
}
