import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "leetcode tracker",
  description:
    "Theo dõi tiến độ giải LeetCode, streak 52 tuần và gợi ý bài luyện tập thông minh.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${geistSans.variable} ${geistMono.variable} h-full dark antialiased`}
    >
      <body className="min-h-full bg-[#0a0d12] text-[#e6edf3] flex flex-col selection:bg-emerald-400/25 selection:text-emerald-200">
        {children}
      </body>
    </html>
  );
}
