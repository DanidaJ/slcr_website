import assert from "node:assert/strict";
import test from "node:test";
import { advance, dailyIndex, dayKey, evaluateGuess, type Progress } from "./game";

const now = new Date("2026-12-20T18:30:00Z");
const misses = ["BRAIN", "HEART", "LIVER", "SLICE", "JOINT", "SPINE"];
const dictionary = new Set(misses);
const start: Progress = { phase: "ranked", guesses: [], hintUsed: false };

test("Colombo midnight changes the day; the schedule cycles only after 60 days", () => {
  assert.equal(dayKey(new Date(now.getTime() - 1)), "2026-12-20");
  assert.equal(dayKey(now), "2026-12-21");
  const indices = Array.from({ length: 61 }, (_, i) =>
    dailyIndex(dayKey(new Date(now.getTime() + i * 86400000)), 60));
  assert.equal(new Set(indices.slice(0, 60)).size, 60);
  assert.equal(indices[0], indices[60]);
});

test("exact letters take priority and misplaced copies cannot be reused", () => {
  assert.deepEqual(evaluateGuess("BRAIN", "ARRAY"), ["misplaced", "exact", "absent", "absent", "absent"]);
  assert.deepEqual(evaluateGuess("VOXEL", "LEVEL"), ["absent", "absent", "misplaced", "exact", "exact"]);
  assert.deepEqual(evaluateGuess("EDEMA", "GEESE"), ["absent", "misplaced", "exact", "absent", "absent"]);
});

function move(game: Progress, action: string, value?: string) {
  const result = advance(game, action, value, "VOXEL", dictionary, now);
  assert.ok(typeof result !== "string", String(result));
  return result;
}

test("bad guesses don't count; a hinted sixth-guess win can publish once", () => {
  const game = move({ ...start, guesses: misses.slice(0, 5) }, "hint");
  for (const guess of ["", "ZZZZZ", "BRAIN"]) {
    assert.equal(typeof advance(game, "guess", guess, "VOXEL", dictionary, now), "string");
  }
  const won = move(game, "guess", "voxel");
  assert.equal(won.phase, "won");
  assert.equal(won.hintUsed, true);
  assert.equal(won.solvedAt, now);
  const published = move(won, "publish", " Test\nPlayer ");
  assert.equal(published.name, "Test Player");
  assert.equal(typeof advance(published, "publish", "Again", "VOXEL", dictionary, now), "string");
  const cleared = { ...won, cleared: true };
  assert.equal(typeof advance(cleared, "publish", "Again", "VOXEL", dictionary, now), "string");
  assert.equal(typeof advance(cleared, "guess", "VOXEL", "VOXEL", dictionary, now), "string");
});

test("after six misses only practice or reveal is available; neither can rank", () => {
  const choice = misses.reduce((game, word) => move(game, "guess", word), start);
  assert.equal(choice.phase, "choice");
  assert.equal(typeof advance(choice, "guess", "VOXEL", "VOXEL", dictionary, now), "string");
  const practice = move(choice, "practice");
  const solved = move(practice, "guess", "VOXEL");
  assert.equal(solved.phase, "practised");
  for (const game of [solved, move(choice, "reveal"), move(practice, "reveal")]) {
    assert.equal(typeof advance(game, "publish", "Name", "VOXEL", dictionary, now), "string");
  }
});
