import type {
  Difficulty,
  DifficultyAnalysis,
  HeatmapCell,
  LeetCodeStats,
  SubmissionItem,
  TopicStat,
} from "@/types/leetcode";

const DAY_MS = 24 * 60 * 60 * 1000;

function toUtcDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Chuẩn hóa submissionCalendar (unix seconds -> count) thành map theo YYYY-MM-DD (UTC).
 */
export function normalizeCalendarByDay(
  submissionCalendar: Record<string, number>
): Map<string, number> {
  const byDay = new Map<string, number>();

  for (const [tsStr, count] of Object.entries(submissionCalendar)) {
    const tsSec = Number(tsStr);
    if (!Number.isFinite(tsSec) || count <= 0) continue;
    const key = toUtcDateKey(new Date(tsSec * 1000));
    byDay.set(key, (byDay.get(key) ?? 0) + count);
  }

  return byDay;
}

function getLevel(count: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0;
  if (count === 1) return 1;
  if (count <= 3) return 2;
  if (count <= 5) return 3;
  return 4;
}

export interface HeatmapGridData {
  weeks: HeatmapCell[][];
  monthLabels: Array<{ weekIndex: number; label: string }>;
  activeDays: number;
}

export function buildHeatmap52Weeks(
  submissionCalendar: Record<string, number>
): HeatmapGridData {
  const byDay = normalizeCalendarByDay(submissionCalendar);
  const now = new Date();
  const todayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );

  // Tìm ngày Thứ 2 đầu tiên sao cho đủ 52 tuần tính tới tuần chứa hôm nay
  const dayOfWeekMon0 = (todayUtc.getUTCDay() + 6) % 7; // Mon=0 .. Sun=6
  const endOfGrid = new Date(todayUtc.getTime() + (6 - dayOfWeekMon0) * DAY_MS);
  const startOfGrid = new Date(endOfGrid.getTime() - (52 * 7 - 1) * DAY_MS);

  const weeks: HeatmapCell[][] = [];
  const monthLabels: Array<{ weekIndex: number; label: string }> = [];
  let activeDays = 0;
  let lastMonth = -1;

  for (let w = 0; w < 52; w++) {
    const week: HeatmapCell[] = [];
    for (let d = 0; d < 7; d++) {
      const cellDate = new Date(startOfGrid.getTime() + (w * 7 + d) * DAY_MS);
      const dateKey = toUtcDateKey(cellDate);
      const isFuture = cellDate.getTime() > todayUtc.getTime();
      const count = isFuture ? 0 : byDay.get(dateKey) ?? 0;

      if (!isFuture && count > 0) {
        activeDays += 1;
      }

      if (d === 0) {
        const month = cellDate.getUTCMonth() + 1;
        if (month !== lastMonth) {
          monthLabels.push({ weekIndex: w, label: `Th${month}` });
          lastMonth = month;
        }
      }

      week.push({
        date: dateKey,
        count,
        level: getLevel(count),
      });
    }
    weeks.push(week);
  }

  return { weeks, monthLabels, activeDays };
}

export function calculateStreak(
  submissionCalendar: Record<string, number>
): number {
  const byDay = normalizeCalendarByDay(submissionCalendar);
  const now = new Date();
  const todayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );

  const todayKey = toUtcDateKey(todayUtc);
  const yesterdayUtc = new Date(todayUtc.getTime() - DAY_MS);
  const yesterdayKey = toUtcDateKey(yesterdayUtc);

  // Streak còn hiệu lực nếu hôm nay hoặc hôm qua có nộp bài
  let cursor: Date | null = null;
  if ((byDay.get(todayKey) ?? 0) > 0) {
    cursor = todayUtc;
  } else if ((byDay.get(yesterdayKey) ?? 0) > 0) {
    cursor = yesterdayUtc;
  }

  if (!cursor) return 0;

  let streak = 0;
  while (cursor) {
    const key = toUtcDateKey(cursor);
    if ((byDay.get(key) ?? 0) > 0) {
      streak += 1;
      cursor = new Date(cursor.getTime() - DAY_MS);
    } else {
      break;
    }
  }

  return streak;
}

export function analyzeDifficultyBalance(
  stats: LeetCodeStats,
  submissionCalendar: Record<string, number>
): DifficultyAnalysis {
  const streakDays = calculateStreak(submissionCalendar);
  const { activeDays } = buildHeatmap52Weeks(submissionCalendar);
  const total = Math.max(stats.total, stats.easy + stats.medium + stats.hard);

  let recommendedDifficulty: Difficulty = "Medium";
  let headline = "Tỉ lệ độ khó đang cân đối";
  let balanceNote =
    "giữ nhịp trộn cả 3 mức, ưu tiên Medium/Hard nhiều hơn khi thấy Easy đã quá quen.";

  if (total === 0) {
    recommendedDifficulty = "Easy";
    headline = "Bắt đầu khởi động nhẹ nhàng";
    balanceNote =
      "chưa ghi nhận bài AC nào, hãy bắt đầu với các bài Easy nền tảng để làm nóng tay.";
  } else {
    const easyRatio = stats.easy / total;
    const mediumRatio = stats.medium / total;
    const hardRatio = stats.hard / total;

    if (easyRatio > 0.65 && stats.medium < 25) {
      recommendedDifficulty = "Medium";
      headline = "Đang thiên nhiều về Easy";
      balanceNote =
        "tỉ lệ Easy đang cao, nên tăng dần bài Medium để rèn tư duy thuật toán phỏng vấn.";
    } else if (mediumRatio >= 0.4 && hardRatio < 0.08 && total >= 25) {
      recommendedDifficulty = "Hard";
      headline = "Sẵn sàng thử sức với Hard";
      balanceNote =
        "nền tảng Easy/Medium đã ổn định, thử thêm bài Hard để bứt phá giới hạn.";
    } else if (stats.easy < 10 && total < 15) {
      recommendedDifficulty = "Easy";
      headline = "Củng cố nền tảng Easy";
      balanceNote =
        "tiếp tục tích lũy thêm vài bài Easy cốt lõi trước khi tăng tốc lên Medium.";
    }
  }

  const streakText =
    streakDays > 0
      ? `Đang giữ streak ${streakDays} ngày, duy trì nhịp này.`
      : "Chưa có streak hôm nay — giải 1 bài để khởi động chuỗi ngày mới.";

  const description = `${stats.easy} Easy / ${stats.medium} Medium / ${stats.hard} Hard -- ${balanceNote} ${streakText}`;

  return {
    headline,
    description,
    recommendedDifficulty,
    streakDays,
    activeDays52Weeks: activeDays,
  };
}

export const CORE_TOPICS = [
  "Array",
  "Hash Table",
  "String",
  "Two Pointers",
  "Sliding Window",
  "Stack",
  "Binary Search",
  "Linked List",
  "Tree",
  "Graph",
  "Dynamic Programming",
  "Backtracking",
] as const;

export function computeTopicBreakdown(
  submissions: SubmissionItem[]
): TopicStat[] {
  const uniqueBySlug = new Map<string, SubmissionItem>();
  for (const item of submissions) {
    if (!uniqueBySlug.has(item.titleSlug)) {
      uniqueBySlug.set(item.titleSlug, item);
    }
  }

  const map = new Map<string, TopicStat>();

  for (const item of uniqueBySlug.values()) {
    const tags = item.topicTags ?? [];
    for (const rawTag of tags) {
      const topic = rawTag.trim();
      if (!topic) continue;

      const current = map.get(topic) ?? {
        topic,
        count: 0,
        easy: 0,
        medium: 0,
        hard: 0,
      };

      current.count += 1;
      if (item.difficulty === "Easy") current.easy += 1;
      else if (item.difficulty === "Medium") current.medium += 1;
      else if (item.difficulty === "Hard") current.hard += 1;

      map.set(topic, current);
    }
  }

  return Array.from(map.values()).sort(
    (a, b) => b.count - a.count || a.topic.localeCompare(b.topic)
  );
}

export function findWeakestCoreTopic(
  submissions: SubmissionItem[]
): string | null {
  const stats = computeTopicBreakdown(submissions);
  if (stats.length === 0) return null;

  const countByTopic = new Map(
    stats.map((s) => [s.topic.toLowerCase(), s.count])
  );

  let weakest: string | null = null;
  let minCount = Infinity;

  for (const topic of CORE_TOPICS) {
    const count = countByTopic.get(topic.toLowerCase()) ?? 0;
    if (count < minCount) {
      minCount = count;
      weakest = topic;
    }
  }

  return weakest;
}

