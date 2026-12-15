"use client";

import { useState, type ReactNode } from "react";
import { X, Save, Clock } from "lucide-react";
import type { Difficulty, ProblemNote } from "@/types/leetcode";

interface ProblemNoteModalProps {
  isOpen: boolean;
  title: string;
  titleSlug: string;
  difficulty?: Difficulty | null;
  initialNote?: ProblemNote | null;
  isSaving: boolean;
  errorMessage?: string | null;
  onClose: () => void;
  onSave: (payload: {
    titleSlug: string;
    title: string;
    difficulty?: Difficulty | null;
    noteMarkdown: string;
    needsReview: boolean;
    reviewIntervalDays: number;
  }) => void;
}

const INTERVAL_OPTIONS = [
  { days: 3, label: "3 ngày" },
  { days: 7, label: "7 ngày" },
  { days: 14, label: "14 ngày" },
];

function renderInlineMarkdown(text: string): ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
      return (
        <code
          key={idx}
          className="rounded bg-slate-800 px-1 py-0.5 font-mono text-[11px] text-emerald-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("**") && part.endsWith("**") && part.length >= 4) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function SimpleMarkdownPreview({ content }: { content: string }) {
  if (!content.trim()) {
    return (
      <p className="text-xs italic text-slate-500">
        Chưa có nội dung ghi chú.
      </p>
    );
  }

  const lines = content.split("\n");
  return (
    <div className="space-y-1.5 text-xs leading-relaxed text-slate-300">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1.5" />;
        if (trimmed.startsWith("### ")) {
          return (
            <h4 key={idx} className="text-xs font-semibold text-emerald-300">
              {renderInlineMarkdown(trimmed.slice(4))}
            </h4>
          );
        }
        if (trimmed.startsWith("## ") || trimmed.startsWith("# ")) {
          const text = trimmed.replace(/^#+\s*/, "");
          return (
            <h3 key={idx} className="text-sm font-semibold text-white">
              {renderInlineMarkdown(text)}
            </h3>
          );
        }
        if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="text-emerald-400">•</span>
              <span>{renderInlineMarkdown(trimmed.slice(2))}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineMarkdown(line)}</p>;
      })}
    </div>
  );
}

export function ProblemNoteModal({
  isOpen,
  title,
  titleSlug,
  difficulty,
  initialNote,
  isSaving,
  errorMessage,
  onClose,
  onSave,
}: ProblemNoteModalProps) {
  const [noteMarkdown, setNoteMarkdown] = useState(
    initialNote?.noteMarkdown ?? ""
  );
  const [needsReview, setNeedsReview] = useState(
    initialNote?.needsReview ?? true
  );
  const [reviewIntervalDays, setReviewIntervalDays] = useState(
    initialNote?.reviewIntervalDays ?? 3
  );
  const [tab, setTab] = useState<"write" | "preview">("write");

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-xl border border-[#24303e] bg-[#0d1218] p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="min-w-0">
            <p className="font-mono text-[11px] text-sky-400">
              {"// ghi chú & ôn tập"}
            </p>
            <h3 className="mt-0.5 text-base font-semibold text-white truncate">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-[#18212c] hover:text-white transition-colors cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Spaced Repetition Toggle */}
        <div className="mb-4 rounded-lg border border-[#1d2631] bg-[#111821] p-3.5">
          <div className="flex items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={needsReview}
                onChange={(e) => setNeedsReview(e.target.checked)}
                className="h-4 w-4 rounded border-slate-600 bg-[#0b1015] accent-emerald-400"
              />
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              Đánh dấu cần ôn lại (Spaced Repetition)
            </label>
          </div>

          {needsReview && (
            <div className="mt-3 flex items-center gap-2 flex-wrap">
              <span className="text-[11px] text-slate-400">Nhắc lại sau:</span>
              {INTERVAL_OPTIONS.map((opt) => (
                <button
                  key={opt.days}
                  type="button"
                  onClick={() => setReviewIntervalDays(opt.days)}
                  className={`rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer ${
                    reviewIntervalDays === opt.days
                      ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                      : "border-[#263241] bg-[#0e1319] text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Markdown Tabs */}
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-medium text-slate-300">
            Ghi chú nhanh (Markdown)
          </span>
          <div className="flex rounded-md border border-[#1f2933] bg-[#0b1015] p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setTab("write")}
              className={`rounded px-2.5 py-0.5 cursor-pointer transition-colors ${
                tab === "write"
                  ? "bg-[#1a2330] text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Viết
            </button>
            <button
              type="button"
              onClick={() => setTab("preview")}
              className={`rounded px-2.5 py-0.5 cursor-pointer transition-colors ${
                tab === "preview"
                  ? "bg-[#1a2330] text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Xem trước
            </button>
          </div>
        </div>

        {tab === "write" ? (
          <textarea
            value={noteMarkdown}
            onChange={(e) => setNoteMarkdown(e.target.value)}
            rows={6}
            placeholder={
              "- Ý tưởng: dùng HashMap lưu complement\n- Độ phức tạp: `O(N)` time, `O(N)` space\n- Lưu ý edge case: mảng rỗng hoặc phần tử trùng"
            }
            className="w-full rounded-lg border border-[#1f2933] bg-[#0a0f14] p-3 font-mono text-xs text-slate-200 placeholder:text-slate-600 focus:border-emerald-500/60 focus:outline-none"
          />
        ) : (
          <div className="min-h-[146px] max-h-60 overflow-y-auto rounded-lg border border-[#1f2933] bg-[#0a0f14] p-3">
            <SimpleMarkdownPreview content={noteMarkdown} />
          </div>
        )}

        {errorMessage && (
          <p className="mt-2.5 text-xs text-rose-400">{errorMessage}</p>
        )}

        <div className="mt-4 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#242f3c] bg-[#0e1319] hover:bg-[#151c25] px-3.5 py-2 text-xs font-medium text-slate-300 transition-colors cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={() =>
              onSave({
                titleSlug,
                title,
                difficulty,
                noteMarkdown,
                needsReview,
                reviewIntervalDays,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#56d3a5] hover:bg-[#6ee7b7] disabled:opacity-60 px-4 py-2 text-xs font-semibold text-[#071310] transition-colors cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {isSaving ? "Đang lưu..." : "Lưu ghi chú"}
          </button>
        </div>
      </div>
    </div>
  );
}
