"use client";

import { useState, type FormEvent } from "react";
import { X, Loader2 } from "lucide-react";

interface SettingsModalProps {
  isOpen: boolean;
  initialUsername: string;
  isFirstVisit: boolean;
  isSyncing: boolean;
  storageMode?: "supabase" | "local";
  errorMessage: string | null;
  onClose: () => void;
  onSubmitUsername: (username: string) => Promise<void>;
  onUseSampleData: () => void;
}

export function SettingsModal({
  isOpen,
  initialUsername,
  isFirstVisit,
  isSyncing,
  storageMode,
  errorMessage,
  onClose,
  onSubmitUsername,
  onUseSampleData,
}: SettingsModalProps) {
  const [username, setUsername] = useState(initialUsername);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!username.trim() || isSyncing) return;
    await onSubmitUsername(username.trim());
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-[#25313f] bg-[#0e141b] p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="font-mono text-xs text-emerald-400">
              ~/leetcode/settings $
            </p>
            <h2
              id="settings-modal-title"
              className="text-lg font-semibold text-white mt-0.5"
            >
              {isFirstVisit ? "Nhập tài khoản LeetCode" : "Cài đặt đồng bộ"}
            </h2>
          </div>

          {!isFirstVisit && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <p className="text-xs sm:text-sm text-slate-400 leading-relaxed mb-4">
          Nhập username công khai trên LeetCode để đồng bộ số bài AC, heatmap
          52 tuần và danh sách bài giải gần đây.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="leetcode-username-input"
              className="block font-mono text-xs text-slate-300 mb-1.5"
            >
              LeetCode Username
            </label>
            <input
              id="leetcode-username-input"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="ví dụ: Tinh2007"
              autoFocus
              className="w-full rounded-lg border border-[#263241] bg-[#090d12] px-3.5 py-2.5 font-mono text-sm text-white placeholder:text-slate-600 focus:border-emerald-400 focus:outline-none"
            />
          </div>

          {errorMessage && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              {errorMessage}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={onUseSampleData}
              disabled={isSyncing}
              className="text-xs text-slate-400 hover:text-slate-200 underline underline-offset-4 cursor-pointer"
            >
              Xem thử với dữ liệu mẫu
            </button>

            <div className="flex items-center gap-2.5">
              {!isFirstVisit && (
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSyncing}
                  className="rounded-lg border border-[#263241] px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-[#161e28] transition-colors cursor-pointer"
                >
                  Hủy
                </button>
              )}

              <button
                type="submit"
                disabled={!username.trim() || isSyncing}
                className="inline-flex items-center gap-2 rounded-lg bg-[#56d3a5] hover:bg-[#6ee7b7] disabled:opacity-50 px-4 py-2 text-xs font-semibold text-[#071310] transition-colors cursor-pointer"
              >
                {isSyncing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {isSyncing ? "Đang đồng bộ..." : "Lưu & Đồng bộ"}
              </button>
            </div>
          </div>
        </form>

        <div className="mt-5 border-t border-[#1b232d] pt-3 flex items-center justify-between font-mono text-[11px] text-slate-500">
          <span>
            Lưu trữ:{" "}
            {storageMode === "supabase"
              ? "Supabase (Cloud DB)"
              : "Trình duyệt (Local Fallback)"}
          </span>
          <span>GraphQL Public API</span>
        </div>
      </div>
    </div>
  );
}

