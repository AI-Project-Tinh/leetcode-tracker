import { NextResponse } from "next/server";
import { fetchLeetCodeUser, LeetCodeFetchError } from "@/lib/leetcode/client";
import { saveTrackerSync } from "@/lib/storage/repository";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      username?: string;
    };
    const username = typeof body.username === "string" ? body.username.trim() : "";

    if (!username) {
      return NextResponse.json(
        { error: "Vui lòng nhập username LeetCode." },
        { status: 400 }
      );
    }

    const fetched = await fetchLeetCodeUser(username);
    const snapshot = await saveTrackerSync({
      username: fetched.username,
      stats: fetched.stats,
      submissionCalendar: fetched.submissionCalendar,
      incomingSubmissions: fetched.recentSubmissions,
    });

    return NextResponse.json({ snapshot });
  } catch (error) {
    if (error instanceof LeetCodeFetchError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }

    const message =
      error instanceof Error
        ? error.message
        : "Đã có lỗi xảy ra khi đồng bộ dữ liệu.";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}

