import { NextResponse } from "next/server";
import { getTrackerSnapshot } from "@/lib/storage/repository";
import { isSupabaseConfigured } from "@/lib/storage/supabase";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const username = searchParams.get("username")?.trim() ?? "";

  if (!username) {
    return NextResponse.json(
      { error: "Thiếu tham số username." },
      { status: 400 }
    );
  }

  try {
    const snapshot = await getTrackerSnapshot(username);
    return NextResponse.json({
      snapshot,
      supabaseConfigured: isSupabaseConfigured(),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Không thể tải dữ liệu.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

