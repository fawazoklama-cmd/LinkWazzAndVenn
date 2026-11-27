import { useMemo, useState } from 'react';
import { Globe, Monitor, Smartphone, Tablet, Tv } from 'lucide-react';
import { useAdminData } from '../../context/AdminDataContext';
import type { TimeframeFilter } from '../../types/models';
import { aggregateAnalytics } from '../../utils/analyticsHelpers';
import { AnalyticsChart } from '../../components/AnalyticsChart';

const TIMEFRAMES: Array<{ id: TimeframeFilter; label: string }> = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: 'Last 7 Days' },
  { id: '30d', label: 'Last 30 Days' },
  { id: 'all', label: 'All Time' },
];

export function AdminAnalyticsPage() {
  const { analytics, links } = useAdminData();
  const [timeframe, setTimeframe] = useState<TimeframeFilter>('7d');

  const summary = useMemo(
    () => aggregateAnalytics(analytics, timeframe, links),
    [analytics, timeframe, links]
  );

  const deviceEntries = [
    { label: 'Mobile', count: summary.deviceBreakdown.mobile, icon: Smartphone },
    { label: 'Desktop', count: summary.deviceBreakdown.desktop, icon: Monitor },
    { label: 'Tablet', count: summary.deviceBreakdown.tablet, icon: Tablet },
    { label: 'Smart TV', count: summary.deviceBreakdown.tv, icon: Tv },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#172B4D] dark:text-[#F1F5F9]">
            Visitor &amp; Click Analytics
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400 mt-0.5">
            Privacy-respecting traffic metrics. Unique visitors are estimated using short-lived anonymous browser identifiers without collecting IP addresses.
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 self-start">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf.id}
              type="button"
              onClick={() => setTimeframe(tf.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                timeframe === tf.id
                  ? 'bg-[#6EB4FF] text-white'
                  : 'text-[#64748B] dark:text-slate-400 hover:text-[#172B4D] dark:hover:text-white'
              }`}
            >
              {tf.label}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Totals */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 p-5">
          <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
            Total Page Views
          </p>
          <p className="mt-1 text-3xl font-bold tabular-nums">{summary.totalViews}</p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 p-5">
          <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
            Unique Visitors (Estimated)
          </p>
          <p className="mt-1 text-3xl font-bold tabular-nums">{summary.uniqueVisitors}</p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 p-5">
          <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
            Total Link Clicks
          </p>
          <p className="mt-1 text-3xl font-bold tabular-nums">{summary.totalClicks}</p>
        </div>
      </div>

      {/* Daily Chart */}
      <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 p-5 space-y-4">
        <h2 className="text-base font-semibold">Views &amp; Clicks Per Day</h2>
        <AnalyticsChart series={summary.dailySeries} />
      </div>

      {/* Breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 p-5 space-y-3">
          <h2 className="text-base font-semibold">Most Popular Links</h2>
          {summary.topLinks.length === 0 ? (
            <p className="text-xs text-[#64748B] dark:text-slate-400 py-6 text-center">
              No link clicks recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {summary.topLinks.map((item) => (
                <div key={item.linkId} className="py-2.5 flex items-center justify-between text-sm">
                  <span className="truncate font-medium">{item.title}</span>
                  <span className="font-mono text-xs text-[#1D6FD8] dark:text-[#A8D5FF] tabular-nums">
                    {item.clicks}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 p-5 space-y-3">
          <h2 className="text-base font-semibold">Device Categories</h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {deviceEntries.map((dev) => {
              const Icon = dev.icon;
              return (
                <div key={dev.label} className="py-2.5 flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 font-medium">
                    <Icon className="w-4 h-4 text-[#6EB4FF]" aria-hidden="true" />
                    {dev.label}
                  </span>
                  <span className="font-mono text-xs tabular-nums">{dev.count}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 p-5 space-y-3">
          <h2 className="text-base font-semibold">Traffic Sources</h2>
          {summary.topReferrers.length === 0 ? (
            <p className="text-xs text-[#64748B] dark:text-slate-400 py-6 text-center">
              No referral sources recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {summary.topReferrers.map((ref) => (
                <div key={ref.domain} className="py-2.5 flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 font-medium truncate">
                    <Globe className="w-4 h-4 text-[#6EB4FF] shrink-0" aria-hidden="true" />
                    <span className="truncate">{ref.domain}</span>
                  </span>
                  <span className="font-mono text-xs tabular-nums">{ref.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
