import type {
  Difficulty,
  LeetCodeStats,
  SubmissionItem,
  TrackerSnapshot,
} from "@/types/leetcode";
import type { QuestionMetadata } from "@/lib/leetcode/client";
import {
  getSupabaseConfigError,
  getSupabaseServerClient,
} from "./supabase";

interface ProfileRow {
  username: string;
  total_solved: number;
  easy_solved: number;
  medium_solved: number;
  hard_solved: number;
  submission_calendar: Record<string, number> | null;
  skipped_slugs: string[] | null;
  last_synced_at: string | null;
}

interface SubmissionRow {
  id: string;
  title: string;
  title_slug: string;
  lang: string;
  difficulty: Difficulty | null;
  topic_tags: string[] | null;
  submitted_at: number;
}

export function normalizeUsername(username: string): string {
  return username.trim();
}

export function mergeSubmissions(
  existing: SubmissionItem[],
  incoming: SubmissionItem[]
): SubmissionItem[] {
  const map = new Map<string, SubmissionItem>();

  for (const item of [...existing, ...incoming]) {
    const key = `${item.titleSlug}:${item.timestamp}`;
    if (!map.has(key)) {
      map.set(key, item);
    }
  }

  return Array.from(map.values())
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 200);
}

export async function getTrackerSnapshot(
  rawUsername: string
): Promise<TrackerSnapshot | null> {
  const username = normalizeUsername(rawUsername);
  if (!username) return null;

  const configError = getSupabaseConfigError();
  if (configError) {
    throw new Error(configError);
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return null;
  }

  const { data: profile, error: profileError } = await supabase
    .from("tracker_profiles")
    .select("*")
    .eq("username", username)
    .maybeSingle<ProfileRow>();

  if (profileError || !profile) {
    return null;
  }

  const { data: submissions } = await supabase
    .from("tracker_submissions")
    .select("id, title, title_slug, lang, difficulty, topic_tags, submitted_at")
    .eq("username", username)
    .order("submitted_at", { ascending: false })
    .limit(200)
    .returns<SubmissionRow[]>();

  return {
    username: profile.username,
    stats: {
      total: profile.total_solved,
      easy: profile.easy_solved,
      medium: profile.medium_solved,
      hard: profile.hard_solved,
    },
    submissionCalendar: profile.submission_calendar ?? {},
    recentSubmissions: (submissions ?? []).map((row) => ({
      id: row.id,
      title: row.title,
      titleSlug: row.title_slug,
      lang: row.lang,
      difficulty: row.difficulty ?? null,
      topicTags: row.topic_tags ?? [],
      timestamp: Number(row.submitted_at),
    })),
    lastSyncedAt: profile.last_synced_at,
    skippedSlugs: profile.skipped_slugs ?? [],
    storageMode: "supabase",
  };
}

export async function saveTrackerSync(params: {
  username: string;
  stats: LeetCodeStats;
  submissionCalendar: Record<string, number>;
  incomingSubmissions: SubmissionItem[];
}): Promise<TrackerSnapshot> {
  const username = normalizeUsername(params.username);
  const nowIso = new Date().toISOString();
  const configError = getSupabaseConfigError();
  if (configError) {
    throw new Error(configError);
  }

  const supabase = getSupabaseServerClient();

  if (!supabase) {
    return {
      username,
      stats: params.stats,
      submissionCalendar: params.submissionCalendar,
      recentSubmissions: mergeSubmissions([], params.incomingSubmissions),
      lastSyncedAt: nowIso,
      skippedSlugs: [],
      storageMode: "local",
    };
  }

  const { data: existingProfile } = await supabase
    .from("tracker_profiles")
    .select("skipped_slugs")
    .eq("username", username)
    .maybeSingle<{ skipped_slugs: string[] | null }>();

  const { error: upsertProfileError } = await supabase
    .from("tracker_profiles")
    .upsert(
      {
        username,
        total_solved: params.stats.total,
        easy_solved: params.stats.easy,
        medium_solved: params.stats.medium,
        hard_solved: params.stats.hard,
        submission_calendar: params.submissionCalendar,
        skipped_slugs: existingProfile?.skipped_slugs ?? [],
        last_synced_at: nowIso,
        updated_at: nowIso,
      },
      { onConflict: "username" }
    );

  if (upsertProfileError) {
    throw new Error(`Supabase profile error: ${upsertProfileError.message}`);
  }

  if (params.incomingSubmissions.length > 0) {
    const rows = params.incomingSubmissions.map((item) => ({
      id: `${username}:${item.titleSlug}:${item.timestamp}`,
      username,
      title: item.title,
      title_slug: item.titleSlug,
      lang: item.lang,
      difficulty: item.difficulty ?? null,
      topic_tags: item.topicTags ?? [],
      submitted_at: item.timestamp,
    }));

    const { error: upsertSubError } = await supabase
      .from("tracker_submissions")
      .upsert(rows, { onConflict: "id" });

    if (upsertSubError) {
      throw new Error(`Supabase submission error: ${upsertSubError.message}`);
    }
  }

  const saved = await getTrackerSnapshot(username);
  if (saved) {
    return saved;
  }

  return {
    username,
    stats: params.stats,
    submissionCalendar: params.submissionCalendar,
    recentSubmissions: params.incomingSubmissions,
    lastSyncedAt: nowIso,
    skippedSlugs: existingProfile?.skipped_slugs ?? [],
    storageMode: "supabase",
  };
}

export async function markSlugSkipped(
  rawUsername: string,
  slug: string
): Promise<string[] | null> {
  const username = normalizeUsername(rawUsername);
  const configError = getSupabaseConfigError();
  if (configError) {
    throw new Error(configError);
  }

  const supabase = getSupabaseServerClient();
  if (!supabase || !username || !slug) return null;

  const { data: profile } = await supabase
    .from("tracker_profiles")
    .select("skipped_slugs")
    .eq("username", username)
    .maybeSingle<{ skipped_slugs: string[] | null }>();

  if (!profile) return null;

  const current = new Set(profile.skipped_slugs ?? []);
  current.add(slug);
  const next = Array.from(current);

  await supabase
    .from("tracker_profiles")
    .update({ skipped_slugs: next, updated_at: new Date().toISOString() })
    .eq("username", username);

  return next;
}

export async function getKnownMetadataBySlugs(
  slugs: string[]
): Promise<Map<string, QuestionMetadata>> {
  const result = new Map<string, QuestionMetadata>();
  const uniqueSlugs = Array.from(new Set(slugs.filter(Boolean)));
  if (uniqueSlugs.length === 0) return result;

  if (getSupabaseConfigError()) return result;
  const supabase = getSupabaseServerClient();
  if (!supabase) return result;

  const { data } = await supabase
    .from("tracker_submissions")
    .select("title_slug, difficulty, topic_tags")
    .in("title_slug", uniqueSlugs)
    .not("difficulty", "is", null)
    .returns<
      Array<{
        title_slug: string;
        difficulty: Difficulty | null;
        topic_tags: string[] | null;
      }>
    >();

  for (const row of data ?? []) {
    if (!result.has(row.title_slug) && row.difficulty) {
      result.set(row.title_slug, {
        difficulty: row.difficulty,
        topicTags: row.topic_tags ?? [],
      });
    }
  }

  return result;
}

export async function getAllTrackedUsernames(): Promise<string[]> {
  const configError = getSupabaseConfigError();
  if (configError) {
    throw new Error(configError);
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("tracker_profiles")
    .select("username")
    .order("updated_at", { ascending: false })
    .returns<Array<{ username: string }>>();

  if (error) {
    throw new Error(`Supabase query error: ${error.message}`);
  }

  return (data ?? []).map((row) => row.username).filter(Boolean);
}

