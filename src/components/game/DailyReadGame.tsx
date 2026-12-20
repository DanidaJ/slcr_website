"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeftRight, Check, CircleHelp, Delete, Lightbulb, Minus, Trophy, X } from "lucide-react";
import { dayKey, RANKED_GUESSES, type Action, type GameView, type Mark, type Score } from "@/lib/daily-read/game";

const marks = {
  exact: { style: "bg-emerald-700 text-white", Icon: Check, label: "Correct position" },
  misplaced: { style: "bg-yellow-300 text-navy", Icon: ArrowLeftRight, label: "Wrong position" },
  absent: { style: "bg-slate-600 text-white", Icon: Minus, label: "No copy left" },
};
const primary = "rounded-lg bg-navy px-3 py-2 font-semibold text-white hover:bg-navy-light disabled:opacity-50";
const secondary = "rounded-lg border border-navy/20 px-3 py-2 font-semibold hover:bg-surface disabled:opacity-50";
const endpoint = "/api/daily-read";

function Tile({ letter, mark }: { letter?: string; mark?: Mark }) {
  const feedback = mark && marks[mark];
  return (
    <span
      className={`relative grid aspect-square w-full place-items-center rounded-md text-xl font-bold ${
        feedback ? feedback.style : letter ? "border-2 border-navy" : "border border-navy/20"
      }`}
    >
      {letter}
      {feedback && <>
        <feedback.Icon aria-hidden className="absolute right-0.5 bottom-0 size-2.5" strokeWidth={3} />
        <span className="sr-only"> {feedback.label}. </span>
      </>}
    </span>
  );
}

function Panel({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" aria-label={title} title={title} aria-haspopup="dialog"
        className="rounded-lg p-2 hover:bg-navy/5" onClick={() => ref.current?.showModal()}>
        {icon}
      </button>
      <dialog ref={ref} aria-label={title}
        className="fixed inset-0 m-auto max-h-[88dvh] w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-white text-navy shadow-xl backdrop:bg-navy-dark/60"
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            event.currentTarget.close();
          }
        }}
        onClick={(event) => { if (event.target === ref.current) ref.current?.close(); }}>
        <div className="space-y-3 p-5 text-left text-sm leading-relaxed">
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-lg font-bold">{title}</h3>
            <button type="button" className="rounded-lg p-2 hover:bg-surface"
              onClick={() => ref.current?.close()} aria-label={`Close ${title}`}>
              <X size={18} />
            </button>
          </div>
          {children}
        </div>
      </dialog>
    </>
  );
}

function Help() {
  return (
    <Panel title="How to play" icon={<CircleHelp size={20} />}>
      <p>Find today’s radiology term in six guesses. Use the category and letter count. Type an English word or medical term and press Enter.</p>
      {(["exact", "misplaced", "absent"] as const).map((mark, i) => (
        <div key={mark} className="flex items-center gap-3">
          <div className="w-10"><Tile letter={"CTP"[i]} mark={mark} /></div>
          <span>{["Green · Right letter, right place", "Yellow · Right letter, wrong place", "Gray · Absent or an extra copy"][i]}</span>
        </div>
      ))}
      <p>Each letter counts once per copy, with green matches first. Invalid and repeated guesses cost nothing.</p>
      <p>Using the hint is recorded. The Top 10 ranks fewer guesses first, then no hint, then earlier solves.</p>
      <p>After six misses, practise without a limit or reveal the answer. Neither counts towards the Top 10.</p>
      <p className="text-navy/70">One ranked game per browser. A new word arrives at midnight in Sri Lanka.</p>
    </Panel>
  );
}

function Scores({ scores }: { scores: Score[] }) {
  return (
    <section className="space-y-2 text-sm">
      {scores.length ? (
        <table className="w-full text-left tabular-nums">
          <thead className="text-navy/70">
            <tr><th className="pr-2">#</th><th>Player</th><th className="text-center">Tries</th><th className="text-right">Hint</th></tr>
          </thead>
          <tbody>
            {scores.map((score, i) => (
              <tr key={i} className="border-t border-navy/10">
                <td className="py-2 pr-2">{i + 1}</td>
                <td className="max-w-32 break-words font-medium">{score.name}</td>
                <td className="text-center">{score.attempts}</td>
                <td className="text-right">{score.hintUsed ? "Yes" : "No"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <p>No scores yet today.</p>}
      <p className="text-xs text-navy/70">Fewest guesses first, then no hint, then earliest solve.</p>
    </section>
  );
}

function Keyboard({ game, disabled, press }: {
  game: GameView; disabled: boolean; press: (key: string) => void;
}) {
  const keys = new Map<string, Mark>();
  const priority = { absent: 1, misplaced: 2, exact: 3 };
  for (const { word, marks } of game.rows) {
    marks.forEach((mark, i) => {
      const previous = keys.get(word[i]);
      if (!previous || priority[mark] > priority[previous]) keys.set(word[i], mark);
    });
  }
  return (
    <div className="space-y-1">
      {["QWERTYUIOP".split(""), "ASDFGHJKL".split(""), ["Enter", ..."ZXCVBNM", "Backspace"]].map((row, i) => (
        <div key={i} className={`flex gap-1 ${i === 1 ? "px-[5%]" : ""}`}>
          {row.map((key) => {
            const mark = keys.get(key);
            return (
              <button key={key} type="button" disabled={disabled}
                aria-label={mark ? `${key}, ${marks[mark].label}` : key}
                onClick={() => press(key)}
                className={`grid h-[clamp(2.5rem,5.6dvh,3rem)] min-w-0 touch-manipulation place-items-center rounded-md font-bold hover:brightness-95 active:scale-95 disabled:opacity-70 ${
                  key.length > 1 ? "flex-[1.6] bg-navy text-xs text-white" : `flex-1 ${mark ? marks[mark].style : "bg-slate-200"}`
                }`}>
                {key === "Backspace" ? <Delete size={18} /> : key}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export default function DailyReadGame() {
  const [game, setGame] = useState<GameView>();
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  const [retry, setRetry] = useState(0);
  const board = useRef<HTMLDivElement>(null);
  const day = game?.day;

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(endpoint, { signal: controller.signal, cache: "no-store" });
        if (!response.ok) throw new Error();
        setGame(await response.json());
        setDraft("");
        setError("");
      } catch {
        if (!controller.signal.aborted) setError("Couldn’t load today’s challenge.");
      } finally {
        if (!controller.signal.aborted) setBusy(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [retry]);

  useEffect(() => {
    if (!day) return;
    const checkDay = () => {
      if (dayKey(new Date()) > day) setRetry((n) => n + 1);
    };
    const timer = window.setInterval(checkDay, 30_000);
    window.addEventListener("focus", checkDay);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", checkDay);
    };
  }, [day]);

  async function send(action: Action, value?: string) {
    if (!game || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(endpoint, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, value, day: game.day, revision: game.revision }),
      });
      if (response.status === 409) {
        setRetry((n) => n + 1);
        return;
      }
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Please try again.");
        return;
      }
      setGame(data);
      if (action === "guess") setDraft("");
    } catch {
      setError("Connection interrupted. Try again to sync your game.");
    } finally {
      setBusy(false);
    }
  }

  const playing = game?.phase === "ranked" || game?.phase === "practice";
  function press(key: string) {
    if (!playing || busy || !game) return;
    board.current?.focus({ preventScroll: true });
    setError("");
    if (key === "Enter") {
      if (draft.length === game.length) void send("guess", draft);
      else setError(`Enter ${game.length} letters.`);
    } else if (key === "Backspace") {
      setDraft((text) => text.slice(0, -1));
    } else if (/^[a-z]$/i.test(key)) {
      setDraft((text) => text.length < game.length ? text + key.toUpperCase() : text);
    }
  }

  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (!playing || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
      if (document.querySelector("dialog[open] dialog[open]")) return;
      if (event.key === "Enter" && event.target instanceof HTMLButtonElement) return;
      if (!/^(?:[a-z]|Enter|Backspace)$/i.test(event.key)) return;
      event.preventDefault();
      press(event.key);
    }
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  });

  if (!game) return (
    <div className="space-y-3 p-8 text-center" role="status">
      <p>{busy ? "Loading today’s challenge…" : error}</p>
      {!busy && <button type="button" className={primary} onClick={() => { setBusy(true); setRetry(retry + 1); }}>Retry</button>}
    </div>
  );

  const { phase, rows, length } = game;
  const total = Math.max(RANKED_GUESSES, rows.length + Number(playing));
  const start = total - RANKED_GUESSES;
  const tileSize = game.hint ? "clamp(2rem, 5.6dvh, 3rem)" : "clamp(2.25rem, 6.4dvh, 3.25rem)";
  return (
    <div className="space-y-3 px-3 pt-2 pb-4 sm:px-5" aria-busy={busy}>
      <div className="flex items-center justify-between gap-1">
        <div>
          <h3 className="font-bold">{game.category}</h3>
          <p className="text-sm text-navy/70">
            {length} letters · {phase === "practice" ? `Practice · ${rows.length} tried` :
              phase === "ranked" ? `Guess ${rows.length + 1} of ${RANKED_GUESSES}` : `${rows.length} ${rows.length === 1 ? "guess" : "guesses"}`}
          </p>
        </div>
        <div className="flex shrink-0 items-center">
          {playing && !game.hint && (
            <button type="button" onClick={() => send("hint")} disabled={busy}
              className="mr-1 flex items-center gap-1 rounded-lg bg-gold/20 px-2 py-2 text-sm font-semibold hover:bg-gold/35 disabled:opacity-50">
              <Lightbulb size={16} /> Hint
            </button>
          )}
          <Panel title="Today’s Top 10" icon={<Trophy size={19} />}><Scores scores={game.scores} /></Panel>
          <Help />
        </div>
      </div>
      {game.hint && <p role="status" className="rounded-lg bg-gold/15 px-3 py-2 text-sm"><strong>Hint:</strong> {game.hint}</p>}
      <div ref={board} tabIndex={-1} aria-label="Guess history" role="group"
        className="mx-auto grid gap-1 outline-none"
        style={{ gridTemplateColumns: `repeat(${length}, minmax(0, 1fr))`, maxWidth: `calc(${length} * ${tileSize} + ${(length - 1) * 4}px)` }}>
        {Array.from({ length: game.answer ? rows.length - start : RANKED_GUESSES }, (_, i) => {
          const row = rows[start + i];
          const active = playing && start + i === rows.length;
          return Array.from({ length }, (_, j) => (
            <div key={`${i}-${j}`} className={active ? "rounded-md ring-1 ring-navy/60" : ""}>
              <Tile letter={active ? draft[j] : row?.word[j]} mark={row?.marks[j]} />
            </div>
          ));
        })}
      </div>
      {error && <p role="alert" className="text-center text-sm font-medium text-red-700">{error}</p>}
      {playing && <Keyboard game={game} press={press} disabled={busy} />}
      {(phase === "choice" || phase === "practice") && (
        <div className="space-y-2 text-center text-sm">
          {phase === "choice" && <p>Six guesses used. Keep practising without a score or see the answer.</p>}
          <div className="flex flex-wrap justify-center gap-2">
            {phase === "choice" && <button className={primary} disabled={busy} onClick={() => send("practice")}>Keep practising</button>}
            <button className={secondary} disabled={busy} onClick={() => send("reveal")}>Reveal answer</button>
          </div>
        </div>
      )}
      {game.answer && <>
        <div role="status" className="space-y-1 rounded-xl bg-surface p-3 text-sm">
          <h3 className="font-bold">{phase === "won" ? "Solved" : phase === "practised" ? "Solved in practice" : "Answer"} · {game.answer}</h3>
          <p>{game.explanation}</p>
        </div>
        {phase === "won" && !game.name && !game.cleared && (
          <form className="space-y-2 text-sm" onSubmit={(event) => {
            event.preventDefault();
            void send("publish", String(new FormData(event.currentTarget).get("name") ?? ""));
          }}>
            <label htmlFor="daily-name" className="font-semibold">Post your score to the public leaderboard</label>
            <div className="mt-1 flex gap-2">
              <input id="daily-name" name="name" maxLength={24} placeholder="Anonymous (optional name)" className="min-w-0 flex-1 rounded-lg border border-navy/25 px-2 text-base" />
              <button disabled={busy} className={primary}>Post score</button>
            </div>
          </form>
        )}
        {game.name && <p role="status" className="break-words text-sm">Score posted as <strong>{game.name}</strong>.</p>}
        <h3 className="font-bold">Today’s Top 10</h3>
        <Scores scores={game.scores} />
      </>}
      <p className="text-center text-xs text-navy/65">New word at midnight · Sri Lanka time</p>
    </div>
  );
}
