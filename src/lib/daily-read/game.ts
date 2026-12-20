export const RANKED_GUESSES = 6;
export type Mark = "exact" | "misplaced" | "absent";
export type Phase = "ranked" | "choice" | "practice" | "won" | "practised" | "revealed";
export type Action = "guess" | "hint" | "practice" | "reveal" | "publish";

export interface Progress {
  guesses: string[];
  phase: Phase;
  hintUsed: boolean;
  name?: string;
  cleared?: boolean;
  solvedAt?: Date;
}

export interface Score {
  name: string;
  attempts: number;
  hintUsed: boolean;
}

export interface GameView {
  day: string;
  revision: number;
  category: string;
  length: number;
  phase: Phase;
  rows: { word: string; marks: Mark[] }[];
  hint?: string;
  answer?: string;
  explanation?: string;
  name?: string;
  cleared?: boolean;
  scores: Score[];
}

const calendar = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Colombo", year: "numeric", month: "2-digit", day: "2-digit",
});

export function dayKey(now: Date) {
  return calendar.format(now);
}

export function dailyIndex(day: string, size: number) {
  return Math.floor(Date.parse(day) / 86_400_000) % size;
}

export function evaluateGuess(answer: string, guess: string): Mark[] {
  const remaining = new Map<string, number>();
  // Reserve exact matches before spending any copies on misplaced letters.
  for (let i = 0; i < answer.length; i++) {
    const letter = answer[i];
    if (guess[i] !== letter) remaining.set(letter, (remaining.get(letter) ?? 0) + 1);
  }
  return Array.from(guess, (letter, i) => {
    if (letter === answer[i]) return "exact";
    const count = remaining.get(letter) ?? 0;
    if (!count) return "absent";
    remaining.set(letter, count - 1);
    return "misplaced";
  });
}

export function advance(
  game: Progress,
  action: unknown,
  value: unknown,
  answer: string,
  dictionary: ReadonlySet<string>,
  now: Date
): Progress | string {
  const { phase, guesses } = game;
  if (action === "publish" && phase === "won" && !game.name && !game.cleared) {
    const name = typeof value === "string"
      ? value.replace(/\p{C}/gu, " ").replace(/\s+/g, " ").trim().slice(0, 24).trim()
      : "";
    return { ...game, name: name || "Anonymous" };
  }
  if (phase === "choice" && action === "practice") return { ...game, phase: "practice" };
  if ((phase === "choice" || phase === "practice") && action === "reveal") {
    return { ...game, phase: "revealed" };
  }
  if (phase !== "ranked" && phase !== "practice") return "This round is over.";
  if (action === "hint") return { ...game, hintUsed: true };
  if (action !== "guess") return "Invalid action.";
  if (typeof value !== "string" || value.length !== answer.length || !/^[a-z]+$/i.test(value)) {
    return `Enter ${answer.length} letters.`;
  }
  const word = value.toUpperCase();
  if (word !== answer && !dictionary.has(word)) return "Word not recognised. Try another.";
  if (guesses.includes(word)) return "You’ve already tried that word.";

  const next = { ...game, guesses: [...guesses, word] };
  if (word === answer) {
    return phase === "ranked"
      ? { ...next, phase: "won", solvedAt: now }
      : { ...next, phase: "practised" };
  }
  if (next.guesses.length === RANKED_GUESSES) next.phase = "choice";
  return next;
}
