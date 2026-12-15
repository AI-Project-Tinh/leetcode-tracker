"use client";

import { useMemo } from "react";
import { CheckCircle2, Clock, FileText } from "lucide-react";
import type { ProblemNote } from "@/types/leetcode";

interface SpacedRepetitionCardProps {
  notes: Record<string, ProblemNote>;
  onOpenNote: (note: ProblemNote) => void;
  onMarkReviewed: (note: ProblemNote) => void;
}

function getReviewStatus(nextReviewAt: string | null): {
  isDue: boolean;
  label: string;
  sortWeight: number;
} {
  if (!nextReviewAt) {
    return { isDue: true, label: "Cần ôn ngay", sortWeight: 0 };
  }
  const targetMs = new Date(nextReviewAt).getTime();
  if (Number.isNaN(targetMs)) {
    return { isDue: true, label: "Cần ôn ngay", sortWeight: 0 };
  }
  const diffMs = targetMs - Date.now();
  if (diffMs <= 0) {
    return { isDue: true, label: "Đến hạn ôn", sortWeight: diffMs };
  }
  const daysLeft = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
  return {
    isDue: false,
    label: `Còn ${daysLeft} ngày`,
    sortWeight: diffMs,
  };
}

export function SpacedRepetitionCard({
  notes,
  onOpenNote,
  onMarkReviewed,
}: SpacedRepetitionCardProps) {
  const reviewList = useMemo(() => {
    return Object.values(notes)
      .filter((n) => n.needsReview)
      .map((note) => ({
        note,
        status: getReviewStatus(note.nextReviewAt),
      }))
      .sort((a, b) => a.status.sortWeight - b.status.sortWeight);
  }, [notes]);

  const dueCount = reviewList.filter((item) => item.status.isDue).length;

  return (
    <section className="rounded-xl border border-[#1f2933] bg-[#0e1319] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
        <div>
          <p className="font-mono text-xs text-sky-400/90">
            {"// ôn tập ngắt quãng (spaced repetition)"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Đánh dấu bài chật vật ở cột bên phải để hệ thống nhắc ôn lại theo
            chu kỳ 3 → 7 → 14 ngày
          </p>
        </div>

        {dueCount > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-md border border-rose-500/40 bg-rose-500/15 px-2.5 py-1 font-mono text-[11px] font-medium text-rose-300">
            <Clock className="w-3 h-3" />
            {dueCount} bài đến hạn
          </span>
        )}
      </div>

      {reviewList.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#1f2933] bg-[#0b1015] px-4 py-5 text-center text-xs text-slate-500">
          Chưa có bài nào trong danh sách ôn tập. Bấm nút{" "}
          <span className="text-sky-400 font-medium">Ghi chú / Ôn tập</span>{" "}
          trên bất kỳ bài giải nào để thêm vào lịch nhắc.
        </div>
      ) : (
        <div className="space-y-2 max-h-64 overflow-y-auto pr-1 dark-scrollbar">
          {reviewList.map(({ note, status }) => (
            <div
              key={note.titleSlug}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-lg border border-[#1d2631] bg-[#111821] px-3.5 py-2.5"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <a
                    href={`https://leetcode.com/problems/${note.titleSlug}/`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-medium text-slate-100 hover:text-emerald-400 transition-colors truncate"
                  >
                    {note.title || note.titleSlug}
                  </a>
                  <span
                    className={`rounded border px-1.5 py-0.5 font-mono text-[10px] leading-none ${
                      status.isDue
                        ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                        : "border-slate-700 bg-slate-800/80 text-slate-300"
                    }`}
                  >
                    {status.label}
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">
                    chu kỳ {note.reviewIntervalDays}d
                  </span>
                </div>
                {note.noteMarkdown.trim() && (
                  <p className="mt-1 text-xs text-slate-400 truncate">
                    {note.noteMarkdown.replace(/[#`*>\-]/g, "").trim()}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenNote(note)}
                  className="inline-flex items-center gap-1 rounded border border-[#263241] bg-[#0e1319] hover:bg-[#16202c] px-2.5 py-1 text-[11px] text-slate-300 transition-colors cursor-pointer"
                >
                  <FileText className="w-3 h-3 text-sky-400" />
                  Ghi chú
                </button>
                <button
                  type="button"
                  onClick={() => onMarkReviewed(note)}
                  className="inline-flex items-center gap-1 rounded border border-emerald-500/30 bg-emerald-500/15 hover:bg-emerald-500/25 px-2.5 py-1 text-[11px] font-medium text-emerald-300 transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-3 h-3" />
                  Đã ôn
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
