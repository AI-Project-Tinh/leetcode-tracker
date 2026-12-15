import type { Difficulty, LeetCodeStats, SubmissionItem } from "@/types/leetcode";

const LEETCODE_GRAPHQL_URL = "https://leetcode.com/graphql";

const USER_PROFILE_QUERY = `
  query getUserTrackerData($username: String!, $limit: Int!) {
    matchedUser(username: $username) {
      username
      submitStatsGlobal {
        acSubmissionNum {
          difficulty
          count
        }
      }
      userCalendar {
        submissionCalendar
      }
    }
    recentAcSubmissionList(username: $username, limit: $limit) {
      id
      title
      titleSlug
      timestamp
      lang
    }
  }
`;

interface GraphQLAcCount {
  difficulty: string;
  count: number;
}

interface GraphQLRecentAc {
  id: string;
  title: string;
  titleSlug: string;
  timestamp: string;
  lang: string;
}

interface GraphQLResponse {
  data?: {
    matchedUser: {
      username: string;
      submitStatsGlobal?: {
        acSubmissionNum?: GraphQLAcCount[];
      };
      userCalendar?: {
        submissionCalendar?: string;
      };
    } | null;
    recentAcSubmissionList?: GraphQLRecentAc[] | null;
  };
  errors?: Array<{ message?: string }>;
}

export interface FetchedLeetCodeProfile {
  username: string;
  stats: LeetCodeStats;
  submissionCalendar: Record<string, number>;
  recentSubmissions: SubmissionItem[];
}

export class LeetCodeFetchError extends Error {
  status: number;

  constructor(message: string, status = 500) {
    super(message);
    this.name = "LeetCodeFetchError";
    this.status = status;
  }
}

export interface QuestionMetadata {
  difficulty: Difficulty | null;
  topicTags: string[];
}

const QUESTION_DETAIL_QUERY = `
  query getQuestionDetail($titleSlug: String!) {
    question(titleSlug: $titleSlug) {
      difficulty
      topicTags {
        name
      }
    }
  }
`;

const VALID_DIFFICULTIES = new Set<Difficulty>(["Easy", "Medium", "Hard"]);

export async function fetchQuestionMetadata(
  titleSlug: string
): Promise<QuestionMetadata> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);

  try {
    const response = await fetch(LEETCODE_GRAPHQL_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Referer: `https://leetcode.com/problems/${encodeURIComponent(titleSlug)}/`,
        Origin: "https://leetcode.com",
      },
      body: JSON.stringify({
        query: QUESTION_DETAIL_QUERY,
        variables: { titleSlug },
      }),
      cache: "no-store",
      signal: controller.signal,
    });

    if (!response.ok) {
      return { difficulty: null, topicTags: [] };
    }

    const json = (await response.json()) as {
      data?: {
        question?: {
          difficulty?: string | null;
          topicTags?: Array<{ name?: string | null }> | null;
        } | null;
      };
    };

    const q = json.data?.question;
    if (!q) {
      return { difficulty: null, topicTags: [] };
    }

    const difficulty =
      q.difficulty && VALID_DIFFICULTIES.has(q.difficulty as Difficulty)
        ? (q.difficulty as Difficulty)
        : null;
    const topicTags = (q.topicTags ?? [])
      .map((t) => t.name?.trim())
      .filter((name): name is string => Boolean(name));

    return { difficulty, topicTags };
  } catch {
    return { difficulty: null, topicTags: [] };
  } finally {
    clearTimeout(timeout);
  }
}

export async function enrichSubmissionsWithMetadata(
  submissions: SubmissionItem[],
  knownBySlug?: Map<string, QuestionMetadata>
): Promise<SubmissionItem[]> {
  if (submissions.length === 0) return [];

  const metadataMap = new Map<string, QuestionMetadata>(knownBySlug);
  const missingSlugs = Array.from(
    new Set(
      submissions
        .map((s) => s.titleSlug)
        .filter((slug) => {
          const known = metadataMap.get(slug);
          return !known || !known.difficulty;
        })
    )
  );

  const BATCH_SIZE = 5;
  for (let i = 0; i < missingSlugs.length; i += BATCH_SIZE) {
    const batch = missingSlugs.slice(i, i + BATCH_SIZE);
    const results = await Promise.all(
      batch.map(async (slug) => ({
        slug,
        meta: await fetchQuestionMetadata(slug),
      }))
    );
    for (const { slug, meta } of results) {
      if (meta.difficulty || meta.topicTags.length > 0) {
        metadataMap.set(slug, meta);
      }
    }
  }

  return submissions.map((item) => {
    const meta = metadataMap.get(item.titleSlug);
    return {
      ...item,
      difficulty: item.difficulty ?? meta?.difficulty ?? null,
      topicTags:
        item.topicTags && item.topicTags.length > 0
          ? item.topicTags
          : meta?.topicTags ?? [],
    };
  });
}

export async function fetchLeetCodeUser(
  rawUsername: string
): Promise<FetchedLeetCodeProfile> {
  const username = rawUsername.trim();
  if (!username) {
    throw new LeetCodeFetchError("Vui lòng nhập username LeetCode.", 400);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const response = await fetch(LEETCODE_GRAPHQL_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Referer: `https://leetcode.com/u/${encodeURIComponent(username)}/`,
        Origin: "https://leetcode.com",
      },
      body: JSON.stringify({
        query: USER_PROFILE_QUERY,
        variables: { username, limit: 20 },
      }),
      cache: "no-store",
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new LeetCodeFetchError(
        `LeetCode phản hồi lỗi HTTP ${response.status}. Vui lòng thử lại sau.`,
        502
      );
    }

    const json = (await response.json()) as GraphQLResponse;
    const matchedUser = json.data?.matchedUser;

    if (!matchedUser) {
      throw new LeetCodeFetchError(
        `Không tìm thấy tài khoản LeetCode "${username}". Hãy kiểm tra lại chính tả.`,
        404
      );
    }

    const acList = matchedUser.submitStatsGlobal?.acSubmissionNum ?? [];
    const stats: LeetCodeStats = { total: 0, easy: 0, medium: 0, hard: 0 };

    for (const item of acList) {
      if (item.difficulty === "All") stats.total = item.count;
      if (item.difficulty === "Easy") stats.easy = item.count;
      if (item.difficulty === "Medium") stats.medium = item.count;
      if (item.difficulty === "Hard") stats.hard = item.count;
    }

    let submissionCalendar: Record<string, number> = {};
    const rawCalendar = matchedUser.userCalendar?.submissionCalendar;
    if (rawCalendar) {
      try {
        const parsed = JSON.parse(rawCalendar) as Record<string, number>;
        if (parsed && typeof parsed === "object") {
          submissionCalendar = parsed;
        }
      } catch {
        submissionCalendar = {};
      }
    }

    const recentSubmissions: SubmissionItem[] = (
      json.data?.recentAcSubmissionList ?? []
    ).map((sub) => ({
      id: sub.id || `${matchedUser.username}:${sub.titleSlug}:${sub.timestamp}`,
      title: sub.title,
      titleSlug: sub.titleSlug,
      lang: sub.lang || "unknown",
      timestamp: Number(sub.timestamp) || Math.floor(Date.now() / 1000),
    }));

    return {
      username: matchedUser.username,
      stats,
      submissionCalendar,
      recentSubmissions,
    };
  } catch (error) {
    if (error instanceof LeetCodeFetchError) {
      throw error;
    }
    if (error instanceof Error && error.name === "AbortError") {
      throw new LeetCodeFetchError(
        "Kết nối tới LeetCode bị quá thời gian. Vui lòng thử lại.",
        504
      );
    }
    throw new LeetCodeFetchError(
      "Không thể kết nối tới LeetCode GraphQL lúc này.",
      502
    );
  } finally {
    clearTimeout(timeout);
  }
}

