import { CURATED_PROBLEMS } from "@/data/curated-problems";
import type {
  CuratedProblem,
  Difficulty,
  SubmissionItem,
} from "@/types/leetcode";

export interface RecommendationInput {
  targetDifficulty: Difficulty;
  recentSubmissions: SubmissionItem[];
  skippedSlugs: string[];
  excludeSlug?: string;
  seedOffset?: number;
}

export function pickRecommendedProblem(
  input: RecommendationInput
): CuratedProblem {
  const solvedSlugs = new Set(
    input.recentSubmissions.map((item) => item.titleSlug.toLowerCase())
  );
  const skipped = new Set(input.skippedSlugs.map((s) => s.toLowerCase()));

  const isAvailable = (p: CuratedProblem) => {
    const slug = p.titleSlug.toLowerCase();
    if (solvedSlugs.has(slug)) return false;
    if (skipped.has(slug)) return false;
    if (input.excludeSlug && slug === input.excludeSlug.toLowerCase()) {
      return false;
    }
    return true;
  };

  // 1. Ưu tiên đúng độ khó mục tiêu
  let pool = CURATED_PROBLEMS.filter(
    (p) => p.difficulty === input.targetDifficulty && isAvailable(p)
  );

  // 2. Nếu hết bài ở độ khó mục tiêu, mở rộng sang các độ khó còn lại chưa làm
  if (pool.length === 0) {
    pool = CURATED_PROBLEMS.filter(isAvailable);
  }

  // 3. Nếu người dùng đã làm/bỏ qua toàn bộ danh sách, bỏ qua skippedSlugs
  if (pool.length === 0) {
    pool = CURATED_PROBLEMS.filter(
      (p) =>
        !solvedSlugs.has(p.titleSlug.toLowerCase()) &&
        p.titleSlug.toLowerCase() !== input.excludeSlug?.toLowerCase()
    );
  }

  // 4. Fallback cuối cùng
  if (pool.length === 0) {
    pool = CURATED_PROBLEMS;
  }

  const index = Math.abs(input.seedOffset ?? 0) % pool.length;
  return pool[index];
}

