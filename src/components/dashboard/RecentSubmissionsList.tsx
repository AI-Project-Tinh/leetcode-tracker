import { BookOpen } from "lucide-react";
import type { Difficulty, ProblemNote, SubmissionItem } from "@/types/leetcode";

interface RecentSubmissionsListProps {
  submissions: SubmissionItem[];
  problemNotes?: Record<string, ProblemNote>;
  onOpenNote?: (item: SubmissionItem) => void;
}

function getDifficultyBadgeClass(difficulty: Difficulty): string {
  switch (difficulty) {
    case "Easy":
      return "border-emerald-500/30 bg-emerald-500/15 text-emerald-300";
    case "Medium":
      return "border-amber-500/30 bg-amber-500/15 text-amber-300";
    case "Hard":
      return "border-rose-500/30 bg-rose-500/15 text-rose-300";
  }
}

function getLangDotColor(lang: string): string {
  const normalized = lang.toLowerCase();
  if (normalized.includes("java")) return "bg-amber-400";
  if (normalized.includes("python")) return "bg-sky-400";
  if (normalized.includes("cpp") || normalized.includes("c++"))
    return "bg-indigo-400";
  if (normalized.includes("typescript")) return "bg-blue-400";
  if (normalized.includes("javascript")) return "bg-yellow-300";
  if (normalized.includes("go")) return "bg-cyan-400";
  if (normalized.includes("rust")) return "bg-orange-400";
  return "bg-emerald-400";
}

function formatDateVi(timestampSec: number): string {
  const date = new Date(timestampSec * 1000);
  const d = date.getDate();
  const m = date.getMonth() + 1;
  const y = date.getFullYear();
  return `${d}/${m}/${y}`;
}

export function RecentSubmissionsList({
  submissions,
  problemNotes = {},
  onOpenNote,
}: RecentSubmissionsListProps) {
  return (
    <aside className="flex flex-col">
      <div className="mb-3">
        <h2 className="text-sm font-medium text-slate-200">bài giải gần đây</h2>
        <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
          tích lũy tự động mỗi ngày lúc 23:30 (LeetCode công khai tối đa 20 bài
          AC gần nhất mỗi lần đồng bộ)
        </p>
      </div>

      {submissions.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#1f2933] bg-[#0e1319]/60 px-4 py-8 text-center text-xs text-slate-500">
          Chưa có bài AC nào được ghi nhận.
        </div>
      ) : (
        <div className="space-y-2.5 max-h-[620px] overflow-y-auto pr-1 dark-scrollbar">
          {submissions.map((item) => {
            const tags = item.topicTags ?? [];
            const visibleTags = tags.slice(0, 2);
            const remainingTagsCount = tags.length - visibleTags.length;
            const note = problemNotes[item.titleSlug];
            const hasNote = Boolean(note?.noteMarkdown?.trim());
            const needsReview = Boolean(note?.needsReview);

            return (
              <div
                key={item.id}
                className="rounded-lg border border-[#1d2631] bg-[#0e1319] px-4 py-3 hover:border-emerald-500/40 hover:bg-[#121922] transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <a
                    href={`https://leetcode.com/problems/${item.titleSlug}/`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-medium text-slate-100 hover:text-emerald-300 leading-snug transition-colors"
                  >
                    {item.title}
                  </a>
                  {item.difficulty && (
                    <span
                      className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-medium leading-none ${getDifficultyBadgeClass(
                        item.difficulty
                      )}`}
                    >
                      {item.difficulty}
                    </span>
                  )}
                </div>

                {visibleTags.length > 0 && (
                  <div className="mt-2 flex flex-wrap items-center gap-1">
                    {visibleTags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded border border-slate-700/60 bg-slate-800/70 px-1.5 py-0.5 text-[10px] text-slate-300"
                      >
                        {tag}
                      </span>
                    ))}
                    {remainingTagsCount > 0 && (
                      <span className="text-[10px] text-slate-500">
                        +{remainingTagsCount}
                      </span>
                    )}
                  </div>
                )}

                <div className="mt-2.5 flex items-center justify-between gap-2 font-mono text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className={`h-2 w-2 rounded-full ${getLangDotColor(
                        item.lang
                      )}`}
                    />
                    {item.lang}
                  </span>

                  <div className="flex items-center gap-2.5">
                    {onOpenNote && (
                      <button
                        type="button"
                        onClick={() => onOpenNote(item)}
                        className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] transition-colors cursor-pointer ${
                          needsReview
                            ? "border-amber-500/40 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25"
                            : hasNote
                            ? "border-sky-500/40 bg-sky-500/15 text-sky-300 hover:bg-sky-500/25"
                            : "border-[#253140] bg-[#131b24] text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        <BookOpen className="w-2.5 h-2.5" />
                        {needsReview ? "Cần ôn" : hasNote ? "Ghi chú" : "Ôn tập"}
                      </button>
                    )}
                    <span className="text-slate-500">
                      {formatDateVi(item.timestamp)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </aside>
  );
}

