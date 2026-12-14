"use client";

import { useMemo, useState } from "react";
import { buildHeatmap52Weeks } from "@/lib/analytics/stats";
import type { HeatmapCell } from "@/types/leetcode";

interface ActivityHeatmapProps {
  submissionCalendar: Record<string, number>;
}

const LEVEL_CLASSES: Record<HeatmapCell["level"], string> = {
  0: "bg-[#161c24]",
  1: "bg-emerald-900/90",
  2: "bg-emerald-700/90",
  3: "bg-emerald-500/90",
  4: "bg-emerald-400",
};

const DAY_LABELS: Record<number, string> = {
  0: "T2",
  2: "T4",
  4: "T6",
};

export function ActivityHeatmap({ submissionCalendar }: ActivityHeatmapProps) {
  const { weeks, monthLabels, activeDays } = useMemo(
    () => buildHeatmap52Weeks(submissionCalendar),
    [submissionCalendar]
  );

  const [hovered, setHovered] = useState<HeatmapCell | null>(null);

  const monthByWeek = useMemo(() => {
    const map = new Map<number, string>();
    for (const item of monthLabels) {
      map.set(item.weekIndex, item.label);
    }
    return map;
  }, [monthLabels]);

  return (
    <section className="rounded-xl border border-[#1f2933] bg-[#0e1319] overflow-hidden">
      {/* Window title bar */}
      <div className="flex items-center justify-between gap-3 border-b border-[#1b232d] px-4 py-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500/90" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/90" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/90" />
          </div>
          <span className="font-mono text-xs text-slate-400 truncate">
            activity.log -- {activeDays} ngày hoạt động / 52 tuần
          </span>
        </div>

        <span className="hidden sm:inline font-mono text-[11px] text-slate-500 shrink-0">
          {hovered
            ? `${hovered.date}: ${hovered.count} bài`
            : "di chuột vào ô để xem chi tiết"}
        </span>
      </div>

      {/* Heatmap grid */}
      <div className="p-4 overflow-x-auto dark-scrollbar">
        <div className="min-w-[660px]">
          {/* Month labels */}
          <div className="flex items-center mb-1.5 pl-7">
            <div className="grid grid-cols-52 gap-[3px] flex-1">
              {weeks.map((_, weekIdx) => (
                <div
                  key={weekIdx}
                  className="font-mono text-[10px] text-slate-500 leading-none whitespace-nowrap"
                >
                  {monthByWeek.get(weekIdx) ?? ""}
                </div>
              ))}
            </div>
          </div>

          {/* Grid rows */}
          <div className="flex items-start gap-2">
            {/* Weekday labels */}
            <div className="grid grid-rows-7 gap-[3px] w-5 shrink-0">
              {Array.from({ length: 7 }).map((_, dayIdx) => (
                <div
                  key={dayIdx}
                  className="h-[11px] font-mono text-[10px] text-slate-500 flex items-center justify-end pr-0.5 leading-none"
                >
                  {DAY_LABELS[dayIdx] ?? ""}
                </div>
              ))}
            </div>

            {/* 52 weeks x 7 days */}
            <div className="grid grid-cols-52 gap-[3px] flex-1">
              {weeks.map((week, wIdx) => (
                <div key={wIdx} className="grid grid-rows-7 gap-[3px]">
                  {week.map((cell) => (
                    <div
                      key={cell.date}
                      onMouseEnter={() => setHovered(cell)}
                      onMouseLeave={() => setHovered(null)}
                      title={`${cell.date}: ${cell.count} bài nộp`}
                      className={`h-[11px] w-[11px] rounded-[2px] ${LEVEL_CLASSES[cell.level]} transition-transform hover:scale-125`}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

