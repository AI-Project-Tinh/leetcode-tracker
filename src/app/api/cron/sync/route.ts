import { NextResponse } from "next/server";
import { syncUserProfile } from "@/lib/leetcode/sync-service";
import { getAllTrackedUsernames } from "@/lib/storage/repository";

function isAuthorizedCron(request: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) {
    return true;
  }
  const authHeader = request.headers.get("authorization");
  return authHeader === `Bearer ${secret}`;
}

async function handleCronSync(request: Request) {
  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const usernames = await getAllTrackedUsernames();
    if (usernames.length === 0) {
      return NextResponse.json({
        ok: true,
        syncedCount: 0,
        message: "Chưa có tài khoản nào trong tracker_profiles để đồng bộ.",
        results: [],
      });
    }

    const results: Array<{
      username: string;
      status: "ok" | "error";
      totalSolved?: number;
      error?: string;
    }> = [];

    for (const username of usernames) {
      try {
        const snapshot = await syncUserProfile(username);
        results.push({
          username,
          status: "ok",
          totalSolved: snapshot.stats.total,
        });
      } catch (error) {
        results.push({
          username,
          status: "error",
          error: error instanceof Error ? error.message : "Sync failed",
        });
      }
    }

    const syncedCount = results.filter((r) => r.status === "ok").length;

    return NextResponse.json({
      ok: true,
      syncedCount,
      totalProfiles: usernames.length,
      syncedAt: new Date().toISOString(),
      results,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Đã có lỗi xảy ra khi chạy cron sync.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function GET(request: Request) {
  return handleCronSync(request);
}

export async function POST(request: Request) {
  return handleCronSync(request);
}
