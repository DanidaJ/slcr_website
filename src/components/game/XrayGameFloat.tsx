"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronRight, Gamepad2, Puzzle, ScanText, X, LoaderCircle } from "lucide-react";
import { SHOW_DAILY_READ } from "@/lib/gameFlags";

const DailyReadGame = dynamic(() => import("./DailyReadGame"), {
  ssr: false,
  loading: () => <p role="status" className="p-8 text-center">Loading Daily Read…</p>,
});

// Keeps the board, timer and leaderboard out of the homepage bundle until asked for.
const XrayPuzzleGame = dynamic(() => import("./XrayPuzzleGame"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center gap-2 py-20 text-sm text-navy/45">
      <LoaderCircle className="h-4 w-4 animate-spin" />
      Loading puzzle…
    </div>
  ),
});

/** `createPortal` has no server equivalent, so the portal waits for the client. */
const noopSubscribe = () => () => {};

const NUDGE_STORAGE_KEY = "slcr:puzzle-nudge-dismissed";
/** Covers storage failures (private mode) so the nudge still closes for this visit. */
let nudgeDismissedInMemory = false;
const nudgeListeners = new Set<() => void>();

function subscribeNudge(listener: () => void) {
  nudgeListeners.add(listener);
  // Dismissing in one tab hides it in the others too.
  window.addEventListener("storage", listener);
  return () => {
    nudgeListeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function readNudgeDismissed(): boolean {
  if (nudgeDismissedInMemory) return true;
  try {
    return localStorage.getItem(NUDGE_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function dismissNudge() {
  nudgeDismissedInMemory = true;
  try {
    localStorage.setItem(NUDGE_STORAGE_KEY, "1");
  } catch {
    // The in-memory flag already hides it.
  }
  nudgeListeners.forEach((listener) => listener());
}

export default function XrayGameFloat({
  openOnLoad = false,
}: {
  /** Set by the `/puzzle-game` share link. */
  openOnLoad?: boolean;
}) {
  const [screen, setScreen] = useState<"games" | "portrait" | "daily" | null>(
    openOnLoad ? "portrait" : null
  );
  const open = screen !== null;
  const gamesDialog = useRef<HTMLDialogElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
  // Treated as dismissed on the server so the nudge only ever appears after hydration.
  const nudgeDismissed = useSyncExternalStore(
    subscribeNudge,
    readNudgeDismissed,
    () => true
  );
  const reduceMotion = useReducedMotion();
  const showNudge = !nudgeDismissed && !open;

  // Opening the puzzle means the nudge has done its job.
  const openGame = () => {
    setScreen(SHOW_DAILY_READ ? "games" : "portrait");
    dismissNudge();
  };

  // Arriving on the share link counts as having found the puzzle.
  useEffect(() => {
    if (openOnLoad) dismissNudge();
  }, [openOnLoad]);

  // Behind the share link is just the home page, so once the puzzle closes
  // the address bar should say so too.
  const closeGame = useCallback(() => {
    setScreen(null);
    launcher.current?.focus({ preventScroll: true });
    if (openOnLoad && window.location.pathname !== "/") {
      window.history.replaceState(null, "", "/");
    }
  }, [openOnLoad]);

  // Escape to close, and hold the page still behind the dialog.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (screen === "portrait" && e.key === "Escape") closeGame();
    };
    window.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, screen, closeGame]);

  useEffect(() => {
    const dialog = gamesDialog.current;
    if (!dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [screen]);

  return (
    <>
      {/* Sits beside BackToTop, clear of the Quick Links panel and its popover. */}
      <div className="fixed bottom-5 right-20 sm:bottom-8 sm:right-24 z-40">
        <AnimatePresence>
          {showNudge && (
            <motion.div
              key="puzzle-nudge"
              initial={{ opacity: 0, x: 12, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{
                opacity: 0,
                x: 8,
                scale: 0.95,
                transition: { duration: 0.15 },
              }}
              transition={{ duration: 0.3, ease: "easeOut", delay: 1.4 }}
              className="absolute inset-y-0 right-full mr-3 flex items-center"
            >
              <motion.div
                animate={reduceMotion ? undefined : { x: [0, -5, 0] }}
                transition={{
                  duration: 1.2,
                  ease: "easeInOut",
                  repeat: Infinity,
                  repeatDelay: 2,
                }}
                className="relative flex w-max max-w-[calc(100vw-9.5rem)] items-center gap-1 rounded-xl bg-gold py-1.5 pl-3 pr-1.5 text-navy-dark shadow-lg shadow-navy-dark/30"
              >
                <button
                  type="button"
                  onClick={openGame}
                  className="min-w-0 cursor-pointer text-left"
                >
                  <span className="block text-xs font-bold leading-tight sm:text-sm">
                    {SHOW_DAILY_READ ? "Play a game" : "Play the puzzle!"}
                  </span>
                  <span className="block text-[11px] leading-tight text-navy-dark/70">
                    {SHOW_DAILY_READ ? "Daily Read or portrait puzzle" : "Rebuild Röntgen's portrait"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={dismissNudge}
                  aria-label={SHOW_DAILY_READ ? "Dismiss games suggestion" : "Dismiss puzzle suggestion"}
                  className="flex h-6 w-6 flex-shrink-0 cursor-pointer items-center justify-center rounded-md text-navy-dark/60 transition-colors hover:bg-navy-dark/10 hover:text-navy-dark"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
                {/* Arrow pointing at the puzzle button. */}
                <span
                  aria-hidden="true"
                  className="absolute -right-1 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rotate-45 bg-gold"
                />
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {showNudge && !reduceMotion && (
          <motion.span
            aria-hidden="true"
            initial={{ opacity: 0, scale: 1 }}
            animate={{ opacity: [0.7, 0], scale: [1, 1.7] }}
            transition={{
              duration: 1.6,
              ease: "easeOut",
              repeat: Infinity,
              delay: 1.4,
            }}
            className="pointer-events-none absolute inset-0 rounded-full bg-gold"
          />
        )}

        <motion.button
          ref={launcher}
          type="button"
          onClick={openGame}
          aria-label={SHOW_DAILY_READ ? "Games" : "Play the Röntgen portrait puzzle"}
          aria-haspopup="dialog"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.25, delay: 0.6 }}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.94 }}
          className="group relative flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-navy text-gold shadow-lg shadow-navy-dark/40 transition-colors hover:bg-navy-light sm:h-12 sm:w-12"
        >
          {SHOW_DAILY_READ ? <Gamepad2 className="h-5 w-5" /> : <Puzzle className="h-5 w-5" />}
          {!showNudge && (
            <span className="pointer-events-none absolute right-full mr-3 hidden whitespace-nowrap rounded-md bg-navy px-2.5 py-1.5 text-xs font-semibold text-white opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100 lg:block">
              {SHOW_DAILY_READ ? "Games" : "Röntgen Puzzle"}
            </span>
          )}
        </motion.button>
      </div>

      {SHOW_DAILY_READ && (screen === "games" || screen === "daily") && (
        <dialog
          ref={gamesDialog}
          aria-label={screen === "daily" ? "Daily Read" : "Games"}
          onCancel={closeGame}
          onClick={(event) => {
            if (event.target === event.currentTarget) closeGame();
          }}
          className="fixed inset-0 m-auto max-h-[94dvh] w-[calc(100%-1.5rem)] max-w-md rounded-2xl bg-white text-navy shadow-2xl backdrop:bg-navy-dark/60 backdrop:backdrop-blur-sm"
        >
          <div>
            <header className="flex items-center justify-between border-b border-navy/10 px-4 py-2">
              <h2 className="font-heading text-lg font-bold">
                {screen === "daily" ? "Daily Read" : "Games"}
              </h2>
              <button type="button" onClick={closeGame} aria-label="Close games" className="rounded-lg p-2 hover:bg-navy/5">
                <X size={20} />
              </button>
            </header>
            {screen === "daily" ? <DailyReadGame /> : (
              <div className="grid gap-3 p-4">
                {([
                  ["daily", ScanText, "Daily Read", "A new radiology word every day"],
                  ["portrait", Puzzle, "Röntgen Portrait Puzzle", "Rebuild the portrait against the clock"],
                ] as const).map(([id, Icon, title, description]) => (
                  <button key={id} type="button" onClick={() => setScreen(id)}
                    className="flex items-center gap-3 rounded-xl border border-navy/15 p-3 text-left hover:border-gold hover:bg-gold/5">
                    <Icon className="size-10 shrink-0 rounded-lg bg-navy p-2 text-gold" />
                    <span className="flex-1">
                      <strong className="block">{title}</strong>
                      <span className="text-sm text-navy/70">{description}</span>
                    </span>
                    <ChevronRight size={18} />
                  </button>
                ))}
              </div>
            )}
          </div>
        </dialog>
      )}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {screen === "portrait" && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="fixed inset-0 z-[200] flex items-center justify-center bg-navy-dark/60 px-4 py-6 backdrop-blur-sm"
                onClick={closeGame}
              >
                <motion.div
                  initial={{ opacity: 0, y: 12, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 12, scale: 0.98 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="xray-game-title"
                  onClick={(e) => e.stopPropagation()}
                  className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-navy/10 bg-white shadow-2xl shadow-navy-dark/40"
                >
                  <div className="flex items-start justify-between gap-4 border-b border-navy/10 px-5 py-4 sm:px-6">
                    <div className="min-w-0">
                      <h2
                        id="xray-game-title"
                        className="font-heading text-base font-bold text-navy sm:text-lg"
                      >
                        🧩 Röntgen Portrait Puzzle
                      </h2>
                      <p className="mt-0.5 text-xs text-navy/55 sm:text-sm">
                        Piece together Wilhelm Conrad Röntgen, who discovered
                        X-rays on 8 November 1895.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={closeGame}
                      aria-label="Close puzzle"
                      className="-mr-1 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg text-navy/50 transition-colors hover:bg-navy/5 hover:text-navy"
                    >
                      <X className="h-4.5 w-4.5" />
                    </button>
                  </div>

                  <div className="overflow-y-auto px-5 py-5 sm:px-6 sm:py-6">
                    <XrayPuzzleGame />
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
