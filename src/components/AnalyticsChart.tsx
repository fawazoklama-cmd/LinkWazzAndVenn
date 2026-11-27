import { useState } from 'react';
import type { DailyMetricPoint } from '../types/models';

interface AnalyticsChartProps {
  series: DailyMetricPoint[];
}

export function AnalyticsChart({ series }: AnalyticsChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const hasAnyActivity = series.some((pt) => pt.views > 0 || pt.clicks > 0);
  const maxValue = Math.max(
    4,
    ...series.map((pt) => Math.max(pt.views, pt.clicks))
  );

  if (!hasAnyActivity) {
    return (
      <div className="h-60 flex flex-col items-center justify-center text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl px-4">
        <p className="text-sm font-medium text-[#172B4D] dark:text-slate-200">
          No visitor activity recorded for this period yet
        </p>
        <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400 max-w-sm">
          Views and link clicks from your public LinkWazzAndVenn page will appear here automatically.
        </p>
      </div>
    );
  }

  const width = 760;
  const height = 240;
  const padLeft = 40;
  const padRight = 16;
  const padTop = 18;
  const padBottom = 34;
  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const groupWidth = plotWidth / Math.max(1, series.length);
  const barWidth = Math.min(18, Math.max(6, groupWidth * 0.28));

  const yTicks = [0, Math.round(maxValue / 2), maxValue];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-[#172B4D] dark:text-slate-200 font-medium">
            <span className="w-3 h-3 rounded-xs bg-[#6EB4FF]" />
            Page Views
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#172B4D] dark:text-slate-200 font-medium">
            <span className="w-3 h-3 rounded-xs bg-[#172B4D] dark:bg-[#A8D5FF]" />
            Link Clicks
          </span>
        </div>

        {hoverIdx !== null && series[hoverIdx] && (
          <div className="text-xs text-[#64748B] dark:text-slate-300 tabular-nums font-medium">
            {series[hoverIdx].label}: {series[hoverIdx].views} views ·{' '}
            {series[hoverIdx].uniqueVisitors} visitors · {series[hoverIdx].clicks} clicks
          </div>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[420px] h-60 select-none"
          role="img"
          aria-label="Daily page views and link clicks chart"
        >
          {yTicks.map((tick) => {
            const y = padTop + plotHeight - (tick / maxValue) * plotHeight;
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="currentColor"
                  className="text-slate-200 dark:text-slate-800"
                  strokeDasharray="3 3"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-[#64748B] dark:fill-slate-400 text-[11px] font-mono"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {series.map((pt, idx) => {
            const cx = padLeft + idx * groupWidth + groupWidth / 2;
            const viewsH = (pt.views / maxValue) * plotHeight;
            const clicksH = (pt.clicks / maxValue) * plotHeight;
            const showLabel =
              series.length <= 10 || idx % Math.ceil(series.length / 8) === 0 || idx === series.length - 1;

            return (
              <g
                key={pt.dateKey}
                onMouseEnter={() => setHoverIdx(idx)}
                onMouseLeave={() => setHoverIdx(null)}
              >
                <rect
                  x={cx - groupWidth / 2}
                  y={padTop}
                  width={groupWidth}
                  height={plotHeight}
                  fill="transparent"
                />
                <rect
                  x={cx - barWidth - 1.5}
                  y={padTop + plotHeight - viewsH}
                  width={barWidth}
                  height={Math.max(2, viewsH)}
                  rx={4}
                  className="fill-[#6EB4FF] transition-opacity"
                  opacity={hoverIdx === null || hoverIdx === idx ? 1 : 0.45}
                />
                <rect
                  x={cx + 1.5}
                  y={padTop + plotHeight - clicksH}
                  width={barWidth}
                  height={Math.max(2, clicksH)}
                  rx={4}
                  className="fill-[#172B4D] dark:fill-[#A8D5FF] transition-opacity"
                  opacity={hoverIdx === null || hoverIdx === idx ? 1 : 0.45}
                />
                {showLabel && (
                  <text
                    x={cx}
                    y={height - 10}
                    textAnchor="middle"
                    className="fill-[#64748B] dark:fill-slate-400 text-[10px]"
                  >
                    {pt.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
