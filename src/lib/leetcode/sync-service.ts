import {
  enrichSubmissionsWithMetadata,
  fetchLeetCodeUser,
} from "@/lib/leetcode/client";
import {
  getKnownMetadataBySlugs,
  saveTrackerSync,
} from "@/lib/storage/repository";
import type { TrackerSnapshot } from "@/types/leetcode";

/**
 * Đồng bộ dữ liệu LeetCode của một user, tự động bổ sung difficulty & topicTags
 * cho các bài chưa có metadata trong Supabase trước khi lưu.
 */
export async function syncUserProfile(
  username: string
): Promise<TrackerSnapshot> {
  const fetched = await fetchLeetCodeUser(username);
  const slugs = fetched.recentSubmissions.map((item) => item.titleSlug);
  const knownBySlug = await getKnownMetadataBySlugs(slugs);
  const enrichedSubmissions = await enrichSubmissionsWithMetadata(
    fetched.recentSubmissions,
    knownBySlug
  );

  return saveTrackerSync({
    username: fetched.username,
    stats: fetched.stats,
    submissionCalendar: fetched.submissionCalendar,
    incomingSubmissions: enrichedSubmissions,
  });
}
