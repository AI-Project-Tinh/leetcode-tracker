import type { TrackerSnapshot } from "@/types/leetcode";

function buildSampleCalendar(): Record<string, number> {
  const calendar: Record<string, number> = {};
  const now = new Date();
  const offsets = [
    0, 1, 2, 3, 4, 8, 9, 10, 11, 14, 18, 22, 27, 33, 45, 52, 61, 75, 90, 110,
  ];

  for (const daysAgo of offsets) {
    const d = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() - daysAgo
      )
    );
    const ts = Math.floor(d.getTime() / 1000);
    calendar[String(ts)] = daysAgo < 5 ? 3 : daysAgo % 3 === 0 ? 2 : 1;
  }

  return calendar;
}

export function createSampleSnapshot(username = "demo_coder"): TrackerSnapshot {
  const nowSec = Math.floor(Date.now() / 1000);
  const day = 86400;

  return {
    username,
    stats: {
      total: 19,
      easy: 14,
      medium: 5,
      hard: 0,
    },
    submissionCalendar: buildSampleCalendar(),
    recentSubmissions: [
      {
        id: "sample-1",
        title: "Reverse Integer",
        titleSlug: "reverse-integer",
        lang: "java",
        timestamp: nowSec - 1 * day,
      },
      {
        id: "sample-2",
        title: "Zigzag Conversion",
        titleSlug: "zigzag-conversion",
        lang: "java",
        timestamp: nowSec - 2 * day,
      },
      {
        id: "sample-3",
        title: "Longest Palindromic Substring",
        titleSlug: "longest-palindromic-substring",
        lang: "java",
        timestamp: nowSec - 3 * day,
      },
      {
        id: "sample-4",
        title: "Longest Substring Without Repeating Characters",
        titleSlug: "longest-substring-without-repeating-characters",
        lang: "java",
        timestamp: nowSec - 4 * day,
      },
      {
        id: "sample-5",
        title: "Search Insert Position",
        titleSlug: "search-insert-position",
        lang: "java",
        timestamp: nowSec - 5 * day,
      },
      {
        id: "sample-6",
        title: "Two Sum",
        titleSlug: "two-sum",
        lang: "java",
        timestamp: nowSec - 5 * day - 3600,
      },
      {
        id: "sample-7",
        title: "Add Two Numbers",
        titleSlug: "add-two-numbers",
        lang: "java",
        timestamp: nowSec - 49 * day,
      },
    ],
    lastSyncedAt: new Date().toISOString(),
    skippedSlugs: [],
    isSample: true,
    storageMode: "local",
  };
}

