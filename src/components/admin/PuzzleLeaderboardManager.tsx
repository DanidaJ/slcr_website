"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Trophy,
} from "lucide-react";
import type { XrayScore } from "@/lib/types";
import { useDialog } from "@/components/ui/DialogProvider";

type Status = { type: "idle" | "success" | "error"; message?: string };

/** Matches TOP_N in the public leaderboard route. */
const PUBLIC_ROWS = 10;

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return minutes > 0
    ? `${minutes}m ${String(seconds).padStart(2, "0")}s`
    : `${seconds}s`;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function PuzzleLeaderboardManager() {
  const { confirm } = useDialog();
  const [scores, setScores] = useState<XrayScore[]>([]);
  const [loading, setLoading] = useState(true);
  const [resetting, setResetting] = useState(false);
  const [status, setStatus] = useState<Status>({ type: "idle" });

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/xray-game/leaderboard", { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error("Could not load scores.");
        return res.json();
      })
      .then((data) => {
        setScores((data.scores as XrayScore[]) ?? []);
        setLoading(false);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setStatus({
          type: "error",
          message:
            error instanceof Error ? error.message : "Something went wrong.",
        });
        setLoading(false);
      });
    return () => controller.abort();
  }, []);

  async function handleReset() {
    const ok = await confirm({
      title: "Reset the puzzle leaderboard?",
      description: `All ${scores.length} stored ${
        scores.length === 1 ? "score" : "scores"
      } will be permanently deleted. This cannot be undone.`,
      confirmLabel: "Reset scores",
      destructive: true,
    });
    if (!ok) return;

    setResetting(true);
    setStatus({ type: "idle" });
    try {
      const res = await fetch("/api/admin/xray-game/leaderboard", {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not reset scores.");

      setScores([]);
      setStatus({
        type: "success",
        message: `Leaderboard reset — ${data.deleted ?? 0} ${
          data.deleted === 1 ? "score" : "scores"
        } removed.`,
      });
    } catch (error) {
      setStatus({
        type: "error",
        message:
          error instanceof Error ? error.message : "Something went wrong.",
      });
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="min-h-screen bg-surface pt-28">
      <div className="max-w-3xl mx-auto px-5 sm:px-6 py-6">
        <div className="flex items-center gap-3">
          <Trophy className="w-6 h-6 text-navy/60" />
          <div>
            <h1 className="font-heading text-2xl font-extrabold text-navy">
              Puzzle Leaderboard
            </h1>
            <p className="text-sm text-navy/50">
              Times from the Röntgen portrait puzzle on the home page
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-5 sm:px-6 pb-12">
        <section className="rounded-2xl border border-navy/10 bg-card p-6 sm:p-8 shadow-sm">
          {loading ? (
            <div className="flex items-center gap-2 text-navy/50 text-sm py-8 justify-center">
              <Loader2 className="w-4 h-4 animate-spin" />
              Loading…
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-navy/60">
                  {scores.length === 0
                    ? "No scores stored."
                    : `${scores.length} stored ${
                        scores.length === 1 ? "score" : "scores"
                      } · the fastest ${PUBLIC_ROWS} are shown publicly`}
                </p>
                <button
                  type="button"
                  onClick={handleReset}
                  disabled={resetting || scores.length === 0}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-red-200 text-red-700 text-sm font-medium hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  {resetting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <RotateCcw className="w-4 h-4" />
                  )}
                  Reset leaderboard
                </button>
              </div>

              {status.type !== "idle" && (
                <div
                  className={`mt-5 flex items-center gap-2 text-sm rounded-lg px-4 py-3 ${
                    status.type === "success"
                      ? "bg-emerald-50 text-emerald-800"
                      : "bg-red-50 text-red-800"
                  }`}
                >
                  {status.type === "success" ? (
                    <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  )}
                  {status.message}
                </div>
              )}

              {scores.length > 0 && (
                <ol className="mt-5 divide-y divide-navy/10 overflow-hidden rounded-lg border border-navy/10">
                  {scores.map((row, i) => (
                    <li
                      key={row._id ?? i}
                      className={`flex items-center gap-3 px-4 py-2.5 text-sm ${
                        i < PUBLIC_ROWS ? "bg-white" : "bg-navy/[0.02]"
                      }`}
                    >
                      <span
                        className={`w-6 flex-shrink-0 text-xs font-bold ${
                          i === 0 ? "text-gold" : "text-navy/35"
                        }`}
                      >
                        {i + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-navy/85">
                          {row.name}
                        </span>
                        <span className="block text-xs text-navy/40">
                          {formatDate(row.createdAt)}
                        </span>
                      </span>
                      <span className="flex-shrink-0 text-right">
                        <span className="block font-semibold tabular-nums text-navy">
                          {formatTime(row.seconds)}
                        </span>
                        <span className="block text-xs text-navy/40">
                          {row.moves} moves
                        </span>
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
