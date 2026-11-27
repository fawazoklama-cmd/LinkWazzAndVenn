import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Eye,
  Image as ImageIcon,
  Link2,
  MousePointerClick,
  Users,
  Video as VideoIcon,
} from 'lucide-react';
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

export function AdminOverviewPage() {
  const { links, media, analytics, loading } = useAdminData();
  const [timeframe, setTimeframe] = useState<TimeframeFilter>('7d');

  const summary = useMemo(
    () => aggregateAnalytics(analytics, timeframe, links),
    [analytics, timeframe, links]
  );

  const activeLinkCount = useMemo(() => links.filter((l) => l.isActive).length, [links]);
  const photoCount = useMemo(() => media.filter((m) => m.type === 'photo').length, [media]);
  const videoCount = useMemo(() => media.filter((m) => m.type === 'video').length, [media]);

  const kpis = [
    {
      label: 'Unique Visitors (Est.)',
      value: summary.uniqueVisitors,
      icon: Users,
    },
    {
      label: 'Page Views',
      value: summary.totalViews,
      icon: Eye,
    },
    {
      label: 'Link Clicks',
      value: summary.totalClicks,
      icon: MousePointerClick,
    },
    {
      label: 'Active Links',
      value: activeLinkCount,
      icon: Link2,
    },
    {
      label: 'Photos',
      value: photoCount,
      icon: ImageIcon,
    },
    {
      label: 'Videos',
      value: videoCount,
      icon: VideoIcon,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#172B4D] dark:text-[#F1F5F9]">
            Dashboard Overview
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400 mt-0.5">
            Monitor visitors, clicks, and manage your shared Wazz &amp; Venn page.
          </p>
        </div>

        <div
          role="group"
          aria-label="Analytics timeframe"
          className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 self-start"
        >
          {TIMEFRAMES.map((tf) => {
            const active = timeframe === tf.id;
            return (
              <button
                key={tf.id}
                type="button"
                onClick={() => setTimeframe(tf.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#6EB4FF] text-white'
                    : 'text-[#64748B] dark:text-slate-400 hover:text-[#172B4D] dark:hover:text-white'
                }`}
              >
                {tf.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 p-4 space-y-2"
            >
              <div className="flex items-center justify-between text-[#64748B] dark:text-slate-400">
                <span className="text-xs font-medium truncate">{kpi.label}</span>
                <Icon className="w-4 h-4 text-[#6EB4FF] shrink-0" aria-hidden="true" />
              </div>
              <p className="text-2xl font-bold text-[#172B4D] dark:text-[#F1F5F9] tabular-nums">
                {loading ? '—' : kpi.value.toLocaleString()}
              </p>
            </div>
          );
        })}
      </div>

      {/* Chart + Top Links Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#172B4D] dark:text-[#F1F5F9]">
              Visitor &amp; Click Activity
            </h2>
            <Link
              to="/admin/analytics"
              className="text-xs font-medium text-[#6EB4FF] hover:underline inline-flex items-center gap-1"
            >
              Detailed Report
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <AnalyticsChart series={summary.dailySeries} />
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#172B4D] dark:text-[#F1F5F9]">
              Top Clicked Links
            </h2>
            <Link
              to="/admin/links"
              className="text-xs font-medium text-[#6EB4FF] hover:underline"
            >
              Manage Links
            </Link>
          </div>

          {summary.topLinks.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#64748B] dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl px-4">
              No link clicks recorded in this period yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {summary.topLinks.slice(0, 6).map((item) => (
                <div
                  key={item.linkId}
                  className="py-2.5 flex items-center justify-between gap-3 text-sm"
                >
                  <span className="font-medium text-[#172B4D] dark:text-slate-200 truncate">
                    {item.title}
                  </span>
                  <span className="font-mono text-xs font-semibold text-[#1D6FD8] dark:text-[#A8D5FF] tabular-nums shrink-0">
                    {item.clicks} clicks
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link
          to="/admin/links"
          className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 p-4 hover:border-[#6EB4FF] transition-colors flex items-center justify-between"
        >
          <div>
            <h3 className="text-sm font-semibold text-[#172B4D] dark:text-[#F1F5F9]">
              Manage Links
            </h3>
            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
              Add social accounts, custom URLs, or set featured link
            </p>
          </div>
          <ArrowRight className="w-4 h-4 text-[#6EB4FF]" />
        </Link>

        <Link
          to="/admin/media"
          className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 p-4 hover:border-[#6EB4FF] transition-colors flex items-center justify-between"
        >
          <div>
            <h3 className="text-sm font-semibold text-[#172B4D] dark:text-[#F1F5F9]">
              Media Library
            </h3>
            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
              Upload photos, videos, or embed YouTube reels
            </p>
          </div>
          <ArrowRight className="w-4 h-4 text-[#6EB4FF]" />
        </Link>

        <Link
          to="/admin/theme"
          className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#D6E8FF] dark:border-slate-800 p-4 hover:border-[#6EB4FF] transition-colors flex items-center justify-between"
        >
          <div>
            <h3 className="text-sm font-semibold text-[#172B4D] dark:text-[#F1F5F9]">
              Customize Theme
            </h3>
            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
              Adjust colors, typography, button styles &amp; live preview
            </p>
          </div>
          <ArrowRight className="w-4 h-4 text-[#6EB4FF]" />
        </Link>
      </div>
    </div>
  );
}
