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
import type { Score } from "@/lib/daily-read/game";
import { SHOW_DAILY_READ } from "@/lib/gameFlags";
import { useDialog } from "@/components/ui/DialogProvider";

type Status = { type: "idle" | "success" | "error"; message?: string };
type Row = XrayScore | (Score & { createdAt: string });
const games = { "xray-game": "Portrait Puzzle", "daily-read": "Daily Read" };
type Game = keyof typeof games;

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
  const [game, setGame] = useState<Game>("xray-game");
  return (
    <div className="min-h-screen bg-surface pt-28">
      <div className="mx-auto max-w-3xl px-5 pt-6 pb-12 sm:px-6">
        <div className="mb-5 flex items-center gap-3">
          <Trophy className="h-6 w-6 text-navy/60" />
          <h1 className="font-heading text-2xl font-extrabold text-navy">
            Game Leaderboards
          </h1>
        </div>
        {SHOW_DAILY_READ && (
          <div
            role="group"
            aria-label="Choose a game"
            className="mb-5 flex gap-1 rounded-xl border border-navy/10 bg-white p-1"
          >
            {(Object.keys(games) as Game[]).map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={game === id}
                onClick={() => setGame(id)}
                className={`flex-1 rounded-lg px-2 py-2.5 text-sm font-semibold transition-colors ${
                  game === id
                    ? "bg-navy text-white"
                    : "text-navy/75 hover:bg-surface"
                }`}
              >
                {games[id]}
              </button>
            ))}
          </div>
        )}
        <Leaderboard key={game} game={game} />
      </div>
    </div>
  );
}

function Leaderboard({ game }: { game: Game }) {
  const { confirm } = useDialog();
  const daily = game === "daily-read";
  const endpoint = `/api/admin/${game}/leaderboard`;
  const [scores, setScores] = useState<Row[]>([]);
  const [day, setDay] = useState("");
  const [loading, setLoading] = useState(true);
  const [resetting, setResetting] = useState(false);
  const [status, setStatus] = useState<Status>({ type: "idle" });

  useEffect(() => {
    const controller = new AbortController();
    fetch(endpoint, { signal: controller.signal, cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error("Could not load scores.");
        return res.json();
      })
      .then((data) => {
        setScores(data.scores ?? []);
        setDay(data.day ?? "");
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
  }, [endpoint]);

  async function handleReset() {
    const ok = await confirm({
      title: `Reset ${games[game]} scores?`,
      description: daily
        ? `Remove all published Daily Read scores for ${day} (Sri Lanka). Players keep their progress and cannot replay for rank. Portrait Puzzle scores are unaffected.`
        : "Permanently delete all Portrait Puzzle scores. This cannot be undone.",
      confirmLabel: "Reset scores",
      destructive: true,
    });
    if (!ok) return;

    setResetting(true);
    setStatus({ type: "idle" });
    try {
      const res = await fetch(daily ? `${endpoint}?day=${day}` : endpoint, {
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
    <section className="rounded-2xl border border-navy/10 bg-card p-4 sm:p-8 shadow-sm">
      <h2 className="font-heading text-lg font-bold text-navy">
        {daily ? "Daily Read" : "Röntgen Portrait Puzzle"}
      </h2>
      <p className="mt-1 mb-5 text-sm text-navy/70">
        {daily
          ? `${day ? `${day} · Sri Lanka · ` : ""}Fewest guesses, then no hint, then earliest solve.`
          : "All-time scores, fastest first."}
      </p>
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
                  } · the top ${PUBLIC_ROWS} are shown publicly`}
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
                  key={"_id" in row ? row._id : i}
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
                    <span className="block text-xs text-navy/65">
                      {formatDate(row.createdAt)}
                    </span>
                  </span>
                  <span className="flex-shrink-0 text-right">
                    <span className="block font-semibold tabular-nums text-navy">
                      {"attempts" in row
                        ? `${row.attempts} ${row.attempts === 1 ? "guess" : "guesses"}`
                        : formatTime(row.seconds)}
                    </span>
                    <span className="block text-xs text-navy/65">
                      {"hintUsed" in row
                        ? `Hint: ${row.hintUsed ? "Yes" : "No"}`
                        : `${row.moves} moves`}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </section>
  );
}
