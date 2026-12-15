import type { CuratedProblem, DifficultyAnalysis } from "@/types/leetcode";

interface PracticeSuggestionCardProps {
  analysis: DifficultyAnalysis;
  problem: CuratedProblem;
  weakTopic?: string | null;
  onChangeSuggestion: () => void;
}

export function PracticeSuggestionCard({
  analysis,
  problem,
  weakTopic,
  onChangeSuggestion,
}: PracticeSuggestionCardProps) {
  return (
    <section className="rounded-xl border border-emerald-400/50 bg-[#0d141a] p-5 shadow-lg shadow-black/25">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <p className="font-mono text-xs text-emerald-400/90">
          {"// gợi ý luyện tập"}
        </p>
        {weakTopic && (
          <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
            ưu tiên chủ đề yếu: {weakTopic}
          </span>
        )}
      </div>

      <h2 className="text-base sm:text-lg font-semibold text-white mb-1.5">
        {analysis.headline}
      </h2>

      <p className="text-xs sm:text-sm text-slate-400 leading-relaxed mb-4">
        {analysis.description}
      </p>

      <div className="rounded-lg border border-[#1f2a35] bg-[#111821] px-4 py-3.5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="text-sm sm:text-base font-semibold text-white truncate">
              {problem.title}
            </div>
            <div className="mt-0.5 font-mono text-xs text-slate-400">
              {problem.difficulty} · AC {problem.acceptanceRate}% · {problem.topic}
            </div>
          </div>

          <a
            href={`https://leetcode.com/problems/${problem.titleSlug}/`}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 font-mono text-xs text-emerald-400 hover:text-emerald-300 transition-colors pt-0.5"
          >
            làm ngay →
          </a>
        </div>

        <button
          type="button"
          onClick={onChangeSuggestion}
          className="mt-3 text-xs text-slate-400 hover:text-slate-200 underline underline-offset-4 decoration-slate-600 hover:decoration-slate-400 transition-colors cursor-pointer"
        >
          Đã làm bài này rồi, gợi ý bài khác
        </button>
      </div>
    </section>
  );
}

