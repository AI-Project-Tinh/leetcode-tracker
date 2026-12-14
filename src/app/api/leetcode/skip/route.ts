import { NextResponse } from "next/server";
import { markSlugSkipped } from "@/lib/storage/repository";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      username?: string;
      slug?: string;
    };

    const username = body.username?.trim() ?? "";
    const slug = body.slug?.trim() ?? "";

    if (!username || !slug) {
      return NextResponse.json(
        { error: "Thiếu username hoặc slug bài tập." },
        { status: 400 }
      );
    }

    const skippedSlugs = await markSlugSkipped(username, slug);
    return NextResponse.json({ skippedSlugs });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Không thể cập nhật gợi ý.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

