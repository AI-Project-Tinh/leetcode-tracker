import type { LeetCodeStats } from "@/types/leetcode";

interface StatsCardsProps {
  stats: LeetCodeStats;
}

export function StatsCards({ stats }: StatsCardsProps) {
  const cards = [
    {
      label: "Tổng số bài",
      value: stats.total,
      borderClass: "border-t-slate-400/70",
    },
    {
      label: "Easy",
      value: stats.easy,
      borderClass: "border-t-emerald-400/85",
    },
    {
      label: "Medium",
      value: stats.medium,
      borderClass: "border-t-amber-400/85",
    },
    {
      label: "Hard",
      value: stats.hard,
      borderClass: "border-t-rose-400/85",
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {cards.map((card) => (
        <div
          key={card.label}
          className={`rounded-lg border border-[#1f2933] border-t-2 ${card.borderClass} bg-[#0e1319] px-4 py-3.5 transition-colors hover:border-[#2c3947]`}
        >
          <div className="font-mono text-2xl font-bold text-white leading-tight">
            {card.value}
          </div>
          <div className="mt-1 text-xs text-slate-400">{card.label}</div>
        </div>
      ))}
    </div>
  );
}

