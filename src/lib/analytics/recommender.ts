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
  weakTopic?: string | null;
  excludeSlug?: string;
  seedOffset?: number;
}

function matchesWeakTopic(problem: CuratedProblem, weakTopic?: string | null) {
  if (!weakTopic) return false;
  const pTopic = problem.topic.toLowerCase();
  const target = weakTopic.toLowerCase();
  if (target === "tree") {
    return pTopic.includes("tree");
  }
  if (target === "graph") {
    return pTopic.includes("graph") || pTopic.includes("topological");
  }
  if (target === "dynamic programming") {
    return pTopic.includes("dynamic programming") || pTopic.includes("dp");
  }
  return pTopic.includes(target);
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

  // 1. Ưu tiên đúng độ khó mục tiêu VÀ thuộc chủ đề đang yếu
  let pool = CURATED_PROBLEMS.filter(
    (p) =>
      p.difficulty === input.targetDifficulty &&
      isAvailable(p) &&
      matchesWeakTopic(p, input.weakTopic)
  );

  // 2. Nếu hết, ưu tiên đúng độ khó mục tiêu
  if (pool.length === 0) {
    pool = CURATED_PROBLEMS.filter(
      (p) => p.difficulty === input.targetDifficulty && isAvailable(p)
    );
  }

  // 3. Nếu hết, ưu tiên chủ đề đang yếu ở bất kỳ độ khó nào chưa làm
  if (pool.length === 0 && input.weakTopic) {
    pool = CURATED_PROBLEMS.filter(
      (p) => isAvailable(p) && matchesWeakTopic(p, input.weakTopic)
    );
  }

  // 4. Nếu vẫn hết, mở rộng sang các bài còn lại chưa làm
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

