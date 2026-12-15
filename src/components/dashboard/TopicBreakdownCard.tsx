import type { TopicStat } from "@/types/leetcode";

interface TopicBreakdownCardProps {
  topics: TopicStat[];
  weakTopic: string | null;
}

export function TopicBreakdownCard({
  topics,
  weakTopic,
}: TopicBreakdownCardProps) {
  const topTopics = topics.slice(0, 8);
  const maxCount = topTopics[0]?.count ?? 1;

  return (
    <section className="rounded-xl border border-[#1f2933] bg-[#0e1319] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <p className="font-mono text-xs text-slate-400">
            {"// thống kê theo chủ đề"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Phân bổ dạng bài từ các bài AC đã lưu
          </p>
        </div>

        {weakTopic && (
          <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 font-mono text-[11px] text-amber-300">
            ít làm nhất: {weakTopic}
          </span>
        )}
      </div>

      {topTopics.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#1f2933] bg-[#0b1015] px-4 py-6 text-center text-xs text-slate-500">
          Chưa có dữ liệu chủ đề. Bấm{" "}
          <span className="text-emerald-400 font-medium">Đồng bộ ngay</span> để
          tải tag cho các bài gần đây.
        </div>
      ) : (
        <div className="space-y-3">
          {topTopics.map((item) => {
            const totalPct = Math.max(
              6,
              Math.round((item.count / maxCount) * 100)
            );
            const easyPct =
              item.count > 0 ? Math.round((item.easy / item.count) * 100) : 0;
            const medPct =
              item.count > 0 ? Math.round((item.medium / item.count) * 100) : 0;
            const hardPct = Math.max(0, 100 - easyPct - medPct);

            return (
              <div key={item.topic} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-200">
                    {item.topic}
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    {item.count} bài
                    <span className="ml-2 text-slate-500">
                      ({item.easy}E / {item.medium}M / {item.hard}H)
                    </span>
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#161e27]">
                  <div
                    className="flex h-full overflow-hidden rounded-full transition-all duration-300"
                    style={{ width: `${totalPct}%` }}
                  >
                    {item.easy > 0 && (
                      <div
                        className="bg-emerald-400/85"
                        style={{ width: `${easyPct}%` }}
                      />
                    )}
                    {item.medium > 0 && (
                      <div
                        className="bg-amber-400/85"
                        style={{ width: `${medPct}%` }}
                      />
                    )}
                    {item.hard > 0 && (
                      <div
                        className="bg-rose-400/85"
                        style={{ width: `${hardPct}%` }}
                      />
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
