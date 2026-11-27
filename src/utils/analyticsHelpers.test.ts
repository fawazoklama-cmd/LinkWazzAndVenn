import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateAnalytics,
  detectDeviceCategory,
  extractReferrerDomain,
  formatDateKey,
} from './analyticsHelpers';
import { DEFAULT_LINKS } from './defaultData';
import type { AnalyticsEvent } from '../types/models';

test('device category and referrer domain helpers classify safely', () => {
  assert.equal(
    detectDeviceCategory('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile'),
    'mobile'
  );
  assert.equal(
    detectDeviceCategory('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) Tablet'),
    'tablet'
  );
  assert.equal(
    detectDeviceCategory('Mozilla/5.0 (SMART-TV; Linux; Tizen 6.0)'),
    'tv'
  );
  assert.equal(
    detectDeviceCategory('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36'),
    'desktop'
  );
  assert.equal(extractReferrerDomain('https://www.instagram.com/wazz'), 'instagram.com');
  assert.equal(extractReferrerDomain(''), 'direct');
});

test('analytics aggregation calculates views, unique visitors, clicks, and top links accurately', () => {
  const now = new Date('2026-11-27T12:00:00');
  const todayKey = formatDateKey(now);
  const events: AnalyticsEvent[] = [
    {
      eventType: 'page_view',
      dateKey: todayKey,
      anonymousVisitorId: 'v1',
      deviceCategory: 'mobile',
      referrerDomain: 'instagram.com',
      timestamp: now.toISOString(),
    },
    {
      eventType: 'page_view',
      dateKey: todayKey,
      anonymousVisitorId: 'v1',
      deviceCategory: 'mobile',
      referrerDomain: 'instagram.com',
      timestamp: now.toISOString(),
    },
    {
      eventType: 'page_view',
      dateKey: todayKey,
      anonymousVisitorId: 'v2',
      deviceCategory: 'desktop',
      referrerDomain: 'direct',
      timestamp: now.toISOString(),
    },
    {
      eventType: 'link_click',
      dateKey: todayKey,
      linkId: 'social-instagram',
      linkTitle: 'Instagram',
      anonymousVisitorId: 'v1',
      deviceCategory: 'mobile',
      referrerDomain: 'direct',
      timestamp: now.toISOString(),
    },
  ];

  const summary = aggregateAnalytics(events, 'today', DEFAULT_LINKS, now);
  assert.equal(summary.totalViews, 3);
  assert.equal(summary.uniqueVisitors, 2);
  assert.equal(summary.totalClicks, 1);
  assert.equal(summary.topLinks[0]?.linkId, 'social-instagram');
  assert.equal(summary.topLinks[0]?.clicks, 1);
  assert.equal(summary.deviceBreakdown.mobile, 2);
  assert.equal(summary.deviceBreakdown.desktop, 1);
});
