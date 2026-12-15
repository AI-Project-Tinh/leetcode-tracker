export type Difficulty = "Easy" | "Medium" | "Hard";

export interface LeetCodeStats {
  total: number;
  easy: number;
  medium: number;
  hard: number;
}

export interface SubmissionItem {
  id: string;
  title: string;
  titleSlug: string;
  lang: string;
  timestamp: number; // Unix seconds
  difficulty?: Difficulty | null;
  topicTags?: string[];
}

export interface CuratedProblem {
  title: string;
  titleSlug: string;
  difficulty: Difficulty;
  acceptanceRate: number;
  topic: string;
}

export interface DifficultyAnalysis {
  headline: string;
  description: string;
  recommendedDifficulty: Difficulty;
  streakDays: number;
  activeDays52Weeks: number;
}

export interface ProblemNote {
  titleSlug: string;
  title: string;
  difficulty?: Difficulty | null;
  noteMarkdown: string;
  needsReview: boolean;
  reviewIntervalDays: number;
  nextReviewAt: string | null; // ISO string
  lastReviewedAt: string | null; // ISO string
  updatedAt: string; // ISO string
}

export interface TopicStat {
  topic: string;
  count: number;
  easy: number;
  medium: number;
  hard: number;
}

export interface TrackerSnapshot {
  username: string;
  stats: LeetCodeStats;
  submissionCalendar: Record<string, number>;
  recentSubmissions: SubmissionItem[];
  lastSyncedAt: string | null; // ISO string
  skippedSlugs: string[];
  problemNotes?: Record<string, ProblemNote>;
  isSample?: boolean;
  storageMode?: "supabase" | "local";
}

export interface HeatmapCell {
  date: string; // YYYY-MM-DD
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

