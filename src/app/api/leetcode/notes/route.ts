import { NextResponse } from "next/server";
import { upsertProblemNote } from "@/lib/storage/repository";
import type { Difficulty } from "@/types/leetcode";

const DAY_MS = 24 * 60 * 60 * 1000;

function getNextReviewInterval(currentDays: number): number {
  if (currentDays < 7) return 7;
  if (currentDays < 14) return 14;
  return 14;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      username?: string;
      titleSlug?: string;
      title?: string;
      difficulty?: Difficulty | null;
      noteMarkdown?: string;
      needsReview?: boolean;
      reviewIntervalDays?: number;
      nextReviewAt?: string | null;
      lastReviewedAt?: string | null;
      markReviewedDone?: boolean;
    };

    const username = typeof body.username === "string" ? body.username.trim() : "";
    const titleSlug =
      typeof body.titleSlug === "string" ? body.titleSlug.trim() : "";

    if (!username || !titleSlug) {
      return NextResponse.json(
        { error: "Thiếu username hoặc titleSlug." },
        { status: 400 }
      );
    }

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const baseInterval =
      typeof body.reviewIntervalDays === "number" && body.reviewIntervalDays > 0
        ? Math.round(body.reviewIntervalDays)
        : 3;

    let needsReview = Boolean(body.needsReview);
    let reviewIntervalDays = baseInterval;
    let nextReviewAt: string | null = body.nextReviewAt ?? null;
    let lastReviewedAt: string | null = body.lastReviewedAt ?? null;

    if (body.markReviewedDone) {
      needsReview = true;
      reviewIntervalDays = getNextReviewInterval(baseInterval);
      nextReviewAt = new Date(
        nowMs + reviewIntervalDays * DAY_MS
      ).toISOString();
      lastReviewedAt = nowIso;
    } else if (needsReview) {
      if (!nextReviewAt) {
        nextReviewAt = new Date(
          nowMs + reviewIntervalDays * DAY_MS
        ).toISOString();
      }
    } else {
      nextReviewAt = null;
    }

    const result = await upsertProblemNote({
      username,
      titleSlug,
      title: typeof body.title === "string" ? body.title : titleSlug,
      difficulty: body.difficulty ?? null,
      noteMarkdown:
        typeof body.noteMarkdown === "string" ? body.noteMarkdown : "",
      needsReview,
      reviewIntervalDays,
      nextReviewAt,
      lastReviewedAt,
    });

    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Không thể lưu ghi chú bài toán.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
