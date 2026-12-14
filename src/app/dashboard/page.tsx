import type { Metadata } from "next";
import { DashboardClient } from "@/components/dashboard/DashboardClient";

export const metadata: Metadata = {
  title: "Dashboard | leetcode tracker",
  description: "Theo dõi tiến độ LeetCode, heatmap 52 tuần và gợi ý bài luyện tập.",
};

export default function DashboardPage() {
  return <DashboardClient />;
}

