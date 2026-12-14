import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function HomePage() {
  return (
    <main className="relative flex-1 flex items-center justify-center px-6 py-16 overflow-hidden">
      {/* Subtle radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[360px] rounded-full bg-emerald-500/8 blur-[120px]"
      />

      <section className="relative z-10 w-full max-w-2xl rounded-xl border border-[#1f2833] bg-[#0e1319]/90 p-8 sm:p-11 shadow-2xl shadow-black/60">
        <p className="font-mono text-xs sm:text-sm text-emerald-400/85 tracking-wide mb-3">
          ~/leetcode $
        </p>

        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white mb-4">
          leetcode tracker
          <span className="terminal-cursor" aria-hidden="true" />
        </h1>

        <p className="text-sm sm:text-base text-slate-400 leading-relaxed mb-7 max-w-xl">
          Bảng điều khiển tối giản giúp bạn đồng bộ tiến độ giải bài trực tiếp từ
          LeetCode, theo dõi heatmap 52 tuần, giữ vững streak và nhận gợi ý bài
          luyện tập thông minh theo phân bổ độ khó.
        </p>

        <div className="flex flex-wrap items-center gap-2.5 mb-8">
          <span className="inline-flex items-center gap-2 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 font-mono text-xs text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Easy
          </span>
          <span className="inline-flex items-center gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-1 font-mono text-xs text-amber-300">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            Medium
          </span>
          <span className="inline-flex items-center gap-2 rounded-md border border-rose-500/40 bg-rose-500/10 px-3 py-1 font-mono text-xs text-rose-300">
            <span className="h-2 w-2 rounded-full bg-rose-400" />
            Hard
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-lg bg-[#56d3a5] hover:bg-[#6ee7b7] text-[#071310] font-semibold text-sm px-5 py-2.5 transition-colors"
          >
            Vào Dashboard
            <ArrowRight className="w-4 h-4" />
          </Link>
          <span className="font-mono text-xs text-slate-500">
            đồng bộ công khai · lưu lịch sử dài hạn
          </span>
        </div>
      </section>
    </main>
  );
}
