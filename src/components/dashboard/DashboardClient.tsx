"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { RefreshCw, Settings } from "lucide-react";
import { createSampleSnapshot } from "@/data/mock-data";
import {
  analyzeDifficultyBalance,
  computeTopicBreakdown,
  findWeakestCoreTopic,
} from "@/lib/analytics/stats";
import { pickRecommendedProblem } from "@/lib/analytics/recommender";
import type {
  Difficulty,
  ProblemNote,
  SubmissionItem,
  TrackerSnapshot,
} from "@/types/leetcode";
import { StatsCards } from "./StatsCards";
import { PracticeSuggestionCard } from "./PracticeSuggestionCard";
import { ActivityHeatmap } from "./ActivityHeatmap";
import { RecentSubmissionsList } from "./RecentSubmissionsList";
import { SettingsModal } from "./SettingsModal";
import { TopicBreakdownCard } from "./TopicBreakdownCard";
import { SpacedRepetitionCard } from "./SpacedRepetitionCard";
import { ProblemNoteModal } from "./ProblemNoteModal";

const STORAGE_KEY = "leetcode_tracker_snapshot_v1";
const STORAGE_EVENT = "leetcode-tracker-storage-change";

function subscribeStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(STORAGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(STORAGE_EVENT, callback);
  };
}

function getClientStorageSnapshot(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function getServerStorageSnapshot(): string | null {
  return null;
}

const emptySubscribe = () => () => {};

function formatSyncTime(isoString: string | null): string {
  if (!isoString) return "chưa đồng bộ";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "chưa đồng bộ";

  const pad = (n: number) => String(n).padStart(2, "0");
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(
    date.getSeconds()
  )}`;
  const day = `${pad(date.getDate())}/${pad(
    date.getMonth() + 1
  )}/${date.getFullYear()}`;
  return `${time} ${day}`;
}

function mergeLocalSubmissions(
  existing: TrackerSnapshot["recentSubmissions"],
  incoming: TrackerSnapshot["recentSubmissions"]
) {
  const map = new Map<string, TrackerSnapshot["recentSubmissions"][number]>();
  for (const item of [...existing, ...incoming]) {
    const key = `${item.titleSlug}:${item.timestamp}`;
    if (!map.has(key)) {
      map.set(key, item);
    }
  }
  return Array.from(map.values())
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 200);
}

export function DashboardClient() {
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const rawSnapshot = useSyncExternalStore(
    subscribeStorage,
    getClientStorageSnapshot,
    getServerStorageSnapshot
  );

  const snapshot = useMemo<TrackerSnapshot | null>(() => {
    if (!rawSnapshot) return null;
    try {
      const parsed = JSON.parse(rawSnapshot) as TrackerSnapshot;
      return parsed?.username ? parsed : null;
    } catch {
      return null;
    }
  }, [rawSnapshot]);

  const [manualSettingsOpen, setManualSettingsOpen] = useState(false);
  const isSettingsOpen = manualSettingsOpen || (hydrated && !snapshot);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [suggestionOffset, setSuggestionOffset] = useState(0);
  const [noteTarget, setNoteTarget] = useState<{
    titleSlug: string;
    title: string;
    difficulty?: Difficulty | null;
  } | null>(null);
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);

  const persistSnapshot = useCallback((next: TrackerSnapshot) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(STORAGE_EVENT));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const snapshotUsername = snapshot?.username ?? null;
  const snapshotIsSample = snapshot?.isSample ?? true;

  useEffect(() => {
    if (!hydrated || !snapshotUsername || snapshotIsSample) return;

    fetch(
      `/api/leetcode/profile?username=${encodeURIComponent(snapshotUsername)}`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { snapshot?: TrackerSnapshot | null } | null) => {
        if (data?.snapshot) {
          persistSnapshot(data.snapshot);
        }
      })
      .catch(() => {
        // Keep cached snapshot if offline
      });
  }, [hydrated, snapshotUsername, snapshotIsSample, persistSnapshot]);

  const syncUsername = useCallback(
    async (targetUsername: string, closeModalOnSuccess = false) => {
      setIsSyncing(true);
      setSyncError(null);
      setBannerError(null);

      try {
        const res = await fetch("/api/leetcode/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: targetUsername }),
        });

        const payload = (await res.json()) as {
          snapshot?: TrackerSnapshot;
          error?: string;
        };

        if (!res.ok || !payload.snapshot) {
          throw new Error(
            payload.error || "Không thể đồng bộ dữ liệu từ LeetCode."
          );
        }

        let nextSnapshot = payload.snapshot;

        // Nếu đang ở chế độ local fallback (chưa cấu hình Supabase), tự cộng dồn lịch sử cùng username
        if (
          nextSnapshot.storageMode === "local" &&
          snapshot &&
          !snapshot.isSample &&
          snapshot.username.toLowerCase() ===
            nextSnapshot.username.toLowerCase()
        ) {
          nextSnapshot = {
            ...nextSnapshot,
            recentSubmissions: mergeLocalSubmissions(
              snapshot.recentSubmissions,
              nextSnapshot.recentSubmissions
            ),
            skippedSlugs: snapshot.skippedSlugs,
          };
        }

        persistSnapshot(nextSnapshot);
        if (closeModalOnSuccess) {
          setManualSettingsOpen(false);
        }
      } catch (error) {
        const msg =
          error instanceof Error ? error.message : "Lỗi đồng bộ không xác định.";
        setSyncError(msg);
        if (!closeModalOnSuccess) {
          setBannerError(msg);
        }
      } finally {
        setIsSyncing(false);
      }
    },
    [persistSnapshot, snapshot]
  );

  const handleUseSample = useCallback(() => {
    const sample = createSampleSnapshot("Tinh2007");
    persistSnapshot(sample);
    setSyncError(null);
    setBannerError(null);
    setManualSettingsOpen(false);
  }, [persistSnapshot]);

  const activeData = hydrated
    ? snapshot ?? createSampleSnapshot("guest")
    : null;

  const analysis = useMemo(
    () =>
      activeData
        ? analyzeDifficultyBalance(
            activeData.stats,
            activeData.submissionCalendar
          )
        : null,
    [activeData]
  );

  const topicBreakdown = useMemo(
    () =>
      activeData ? computeTopicBreakdown(activeData.recentSubmissions) : [],
    [activeData]
  );

  const weakTopic = useMemo(
    () =>
      activeData ? findWeakestCoreTopic(activeData.recentSubmissions) : null,
    [activeData]
  );

  const recommendedProblem = useMemo(
    () =>
      activeData && analysis
        ? pickRecommendedProblem({
            targetDifficulty: analysis.recommendedDifficulty,
            recentSubmissions: activeData.recentSubmissions,
            skippedSlugs: activeData.skippedSlugs,
            weakTopic,
            seedOffset: suggestionOffset,
          })
        : null,
    [activeData, analysis, weakTopic, suggestionOffset]
  );

  const handleChangeSuggestion = useCallback(() => {
    if (!recommendedProblem) return;
    const slug = recommendedProblem.titleSlug;
    setSuggestionOffset((prev) => prev + 1);

    if (!snapshot) return;

    const nextSkipped = Array.from(new Set([...snapshot.skippedSlugs, slug]));
    const updated: TrackerSnapshot = {
      ...snapshot,
      skippedSlugs: nextSkipped,
    };
    persistSnapshot(updated);

    if (!snapshot.isSample && snapshot.storageMode === "supabase") {
      fetch("/api/leetcode/skip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: snapshot.username, slug }),
      }).catch(() => {
        // Non-blocking background sync
      });
    }
  }, [persistSnapshot, recommendedProblem, snapshot]);

  const handleOpenNoteFromSubmission = useCallback((item: SubmissionItem) => {
    setNoteError(null);
    setNoteTarget({
      titleSlug: item.titleSlug,
      title: item.title,
      difficulty: item.difficulty ?? null,
    });
  }, []);

  const handleOpenNoteFromReview = useCallback((note: ProblemNote) => {
    setNoteError(null);
    setNoteTarget({
      titleSlug: note.titleSlug,
      title: note.title || note.titleSlug,
      difficulty: note.difficulty ?? null,
    });
  }, []);

  const saveNoteRequest = useCallback(
    async (payload: {
      titleSlug: string;
      title: string;
      difficulty?: Difficulty | null;
      noteMarkdown: string;
      needsReview: boolean;
      reviewIntervalDays: number;
      markReviewedDone?: boolean;
    }) => {
      if (!activeData) return;
      setIsSavingNote(true);
      setNoteError(null);

      try {
        const res = await fetch("/api/leetcode/notes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            username: activeData.username,
            ...payload,
          }),
        });

        const data = (await res.json()) as {
          note?: ProblemNote;
          error?: string;
        };

        if (!res.ok || !data.note) {
          throw new Error(data.error || "Không thể lưu ghi chú.");
        }

        const baseSnapshot = snapshot ?? activeData;
        const nextSnapshot: TrackerSnapshot = {
          ...baseSnapshot,
          problemNotes: {
            ...(baseSnapshot.problemNotes ?? {}),
            [data.note.titleSlug]: data.note,
          },
        };
        persistSnapshot(nextSnapshot);
        if (!payload.markReviewedDone) {
          setNoteTarget(null);
        }
      } catch (error) {
        const msg =
          error instanceof Error ? error.message : "Lỗi lưu ghi chú.";
        setNoteError(msg);
        if (payload.markReviewedDone) {
          setBannerError(msg);
        }
      } finally {
        setIsSavingNote(false);
      }
    },
    [activeData, persistSnapshot, snapshot]
  );

  const handleMarkReviewedDone = useCallback(
    (note: ProblemNote) => {
      saveNoteRequest({
        titleSlug: note.titleSlug,
        title: note.title,
        difficulty: note.difficulty ?? null,
        noteMarkdown: note.noteMarkdown,
        needsReview: true,
        reviewIntervalDays: note.reviewIntervalDays,
        markReviewedDone: true,
      });
    },
    [saveNoteRequest]
  );

  return (
    <div className="min-h-screen bg-[#0a0d12] text-[#e6edf3]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
          <div>
            <Link
              href="/"
              className="inline-block font-mono text-xs text-slate-400 hover:text-emerald-400 transition-colors"
            >
              ~/leetcode $
            </Link>

            <div className="mt-1 flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                {hydrated && snapshot ? snapshot.username : "..."}
                <span className="terminal-cursor" aria-hidden="true" />
              </h1>

              {snapshot?.isSample && (
                <span className="rounded border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] text-amber-300">
                  dữ liệu mẫu
                </span>
              )}
            </div>

            <p className="mt-1 font-mono text-xs text-slate-500">
              đồng bộ lần cuối{" "}
              {hydrated && snapshot
                ? formatSyncTime(snapshot.lastSyncedAt)
                : "--:--:--"}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (!snapshot || snapshot.isSample) {
                  setManualSettingsOpen(true);
                } else {
                  syncUsername(snapshot.username, false);
                }
              }}
              disabled={isSyncing}
              className="inline-flex items-center gap-2 rounded-lg bg-[#56d3a5] hover:bg-[#6ee7b7] disabled:opacity-60 px-4 py-2 text-xs sm:text-sm font-semibold text-[#071310] transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin" : ""}`}
              />
              {isSyncing ? "Đang đồng bộ..." : "Đồng bộ ngay"}
            </button>

            <button
              type="button"
              onClick={() => {
                setSyncError(null);
                setManualSettingsOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#242f3c] bg-[#0e1319] hover:bg-[#151c25] px-4 py-2 text-xs sm:text-sm font-medium text-slate-300 transition-colors cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5 text-slate-400" />
              Cài đặt
            </button>
          </div>
        </header>

        {bannerError && (
          <div className="mb-5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
            {bannerError}
          </div>
        )}

        {/* Main 2-column grid */}
        {activeData && analysis && recommendedProblem ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left column */}
            <div className="lg:col-span-8 space-y-5">
              <StatsCards stats={activeData.stats} />

              <PracticeSuggestionCard
                analysis={analysis}
                problem={recommendedProblem}
                weakTopic={weakTopic}
                onChangeSuggestion={handleChangeSuggestion}
              />

              <SpacedRepetitionCard
                notes={activeData.problemNotes ?? {}}
                onOpenNote={handleOpenNoteFromReview}
                onMarkReviewed={handleMarkReviewedDone}
              />

              <ActivityHeatmap
                submissionCalendar={activeData.submissionCalendar}
              />

              <TopicBreakdownCard
                topics={topicBreakdown}
                weakTopic={weakTopic}
              />
            </div>

            {/* Right column */}
            <div className="lg:col-span-4">
              <RecentSubmissionsList
                submissions={activeData.recentSubmissions}
                problemNotes={activeData.problemNotes ?? {}}
                onOpenNote={handleOpenNoteFromSubmission}
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-pulse">
            <div className="lg:col-span-8 space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-20 rounded-lg border border-[#1f2933] bg-[#0e1319]"
                  />
                ))}
              </div>
              <div className="h-44 rounded-xl border border-[#1f2933] bg-[#0e1319]" />
              <div className="h-44 rounded-xl border border-[#1f2933] bg-[#0e1319]" />
            </div>
            <div className="lg:col-span-4 space-y-2.5">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-16 rounded-lg border border-[#1f2933] bg-[#0e1319]"
                />
              ))}
            </div>
          </div>
        )}
      </div>

      <SettingsModal
        key={`${isSettingsOpen}-${snapshot?.username ?? "empty"}`}
        isOpen={isSettingsOpen}
        initialUsername={
          snapshot && !snapshot.isSample ? snapshot.username : ""
        }
        isFirstVisit={!snapshot}
        isSyncing={isSyncing}
        storageMode={snapshot?.storageMode}
        errorMessage={syncError}
        onClose={() => setManualSettingsOpen(false)}
        onSubmitUsername={(username) => syncUsername(username, true)}
        onUseSampleData={handleUseSample}
      />

      <ProblemNoteModal
        key={noteTarget?.titleSlug ?? "closed"}
        isOpen={Boolean(noteTarget)}
        title={noteTarget?.title ?? ""}
        titleSlug={noteTarget?.titleSlug ?? ""}
        difficulty={noteTarget?.difficulty ?? null}
        initialNote={
          noteTarget ? activeData?.problemNotes?.[noteTarget.titleSlug] : null
        }
        isSaving={isSavingNote}
        errorMessage={noteError}
        onClose={() => setNoteTarget(null)}
        onSave={(payload) => saveNoteRequest(payload)}
      />
    </div>
  );
}
