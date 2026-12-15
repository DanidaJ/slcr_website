"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  renderWeeklyReport,
  reportRange,
  type WeeklyReport,
} from "@/lib/weeklyReportRender";

type Props = {
  report: WeeklyReport;
  weekId: string;
  /** Items saved for this week, or null if never edited (seed from commits). */
  savedItems: string[] | null;
  prevWeekId: string;
  nextWeekId: string | null;
  inProgress: boolean;
};

const clean = (items: string[]) => items.map((x) => x.trim()).filter(Boolean);
const same = (a: string[], b: string[]) => JSON.stringify(clean(a)) === JSON.stringify(clean(b));

export default function ReportEditor({
  report,
  weekId,
  savedItems: initialSaved,
  prevWeekId,
  nextWeekId,
  inProgress,
}: Props) {
  const router = useRouter();
  const commitItems = useMemo(
    () => (report.commits.ok ? report.commits.data.map((c) => c.message) : []),
    [report]
  );

  const [saved, setSaved] = useState<string[] | null>(initialSaved);
  const [items, setItems] = useState<string[]>(initialSaved ?? commitItems);
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const baseline = saved ?? commitItems;
  const dirty = !same(items, baseline);

  // Warn before leaving with unsaved edits (week links are full page loads).
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Same renderer as the emailed draft. If commits failed to load and nothing
  // was saved/typed, pass null so the preview shows the error, not "no changes".
  const renderItems = saved === null && !report.commits.ok && clean(items).length === 0 ? null : clean(items);
  const preview = renderWeeklyReport(report, { workItems: renderItems, variant: "document" }).html;

  const update = (i: number, value: string) =>
    setItems((list) => list.map((x, j) => (j === i ? value : x)));
  const remove = (i: number) => setItems((list) => list.filter((_, j) => j !== i));
  const move = (i: number, by: -1 | 1) =>
    setItems((list) => {
      const j = i + by;
      if (j < 0 || j >= list.length) return list;
      const next = [...list];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  async function save() {
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch("/api/developer/report", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ week: weekId, workItems: items }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? `Save failed (${res.status})`);
      setSaved(data.workItems);
      setItems(data.workItems);
      setStatus({ kind: "ok", text: `Saved at ${new Date().toLocaleTimeString()}` });
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : "Save failed" });
    } finally {
      setBusy(false);
    }
  }

  async function resetToCommits() {
    if (!window.confirm("Discard the edited list for this week and go back to the commit messages?")) return;
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch(`/api/developer/report?week=${weekId}`, { method: "DELETE" });
      if (!res.ok) throw new Error(`Reset failed (${res.status})`);
      setSaved(null);
      setItems(commitItems);
      setStatus({ kind: "ok", text: "Reset to commit messages" });
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : "Reset failed" });
    } finally {
      setBusy(false);
    }
  }

  function exportPdf() {
    // The browser's "Save as PDF" uses the page title as the file name.
    const previous = document.title;
    document.title = `SLCR-website-report-${weekId}`;
    const restore = () => {
      document.title = previous;
      window.removeEventListener("afterprint", restore);
    };
    window.addEventListener("afterprint", restore);
    window.print();
  }

  async function signOut() {
    await fetch("/api/developer/auth", { method: "DELETE" });
    router.refresh();
  }

  const btn =
    "inline-flex items-center justify-center rounded-full px-4 py-2 text-sm font-semibold cursor-pointer transition disabled:opacity-50 disabled:cursor-not-allowed";

  return (
    <>
      <style>{`@media print { @page { margin: 14mm; } }`}</style>

      {/* Toolbar */}
      <header className="print:hidden bg-navy text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center gap-3">
          <div className="mr-auto">
            <p className="text-gold text-[11px] font-semibold tracking-[0.3em] uppercase">Developer portal</p>
            <h1 className="font-heading text-lg font-bold">Weekly report</h1>
          </div>
          <nav className="flex items-center gap-2 text-sm">
            <a href={`?week=${prevWeekId}`} className="rounded-full border border-white/30 px-3 py-1.5 hover:border-white/70">
              ‹ Previous
            </a>
            <span className="px-2 text-white/80">{reportRange(report)}</span>
            {nextWeekId ? (
              <a href={`?week=${nextWeekId}`} className="rounded-full border border-white/30 px-3 py-1.5 hover:border-white/70">
                Next ›
              </a>
            ) : (
              <span className="rounded-full border border-white/10 px-3 py-1.5 text-white/30">Next ›</span>
            )}
          </nav>
          <button onClick={signOut} className="text-sm text-white/70 hover:text-white cursor-pointer">
            Sign out
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 grid gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] print:block print:p-0 print:max-w-none">
        {/* Editor */}
        <section className="print:hidden lg:sticky lg:top-6 self-start bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
          {inProgress && (
            <p className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">
              This week is still in progress, so its figures are partial. Items you save here are used by
              Friday&apos;s email.
            </p>
          )}

          <div>
            <h2 className="font-heading text-base font-bold text-navy">Work completed</h2>
            <p className="text-xs text-gray-500 mt-1">
              {saved === null
                ? "Pre-filled from this week's commit messages. Not saved yet."
                : "Using your saved list for this week."}{" "}
              Write it the way the client should read it.
            </p>
          </div>

          <ol className="space-y-2">
            {items.map((item, i) => (
              <li key={i} className="flex gap-2 items-start">
                <span className="mt-2 w-5 shrink-0 text-right text-xs text-gray-400">{i + 1}.</span>
                <textarea
                  value={item}
                  onChange={(e) => update(i, e.target.value)}
                  rows={2}
                  maxLength={1000}
                  aria-label={`Work item ${i + 1}`}
                  className="flex-1 resize-y rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
                />
                <div className="flex flex-col text-gray-400">
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up" className="px-1 hover:text-navy disabled:opacity-30 cursor-pointer">↑</button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Move down" className="px-1 hover:text-navy disabled:opacity-30 cursor-pointer">↓</button>
                  <button type="button" onClick={() => remove(i)} aria-label="Remove item" className="px-1 hover:text-red-600 cursor-pointer">✕</button>
                </div>
              </li>
            ))}
          </ol>
          {items.length === 0 && (
            <p className="text-xs text-gray-500">No items. The report will say &quot;Routine monitoring only.&quot;</p>
          )}

          <button
            type="button"
            onClick={() => setItems((list) => [...list, ""])}
            className="w-full rounded-lg border border-dashed border-gray-300 py-2 text-sm text-gray-600 hover:border-navy hover:text-navy cursor-pointer"
          >
            + Add item
          </button>

          <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-100">
            <button onClick={save} disabled={busy || !dirty} className={`${btn} bg-navy text-white hover:bg-navy-light`}>
              {busy ? "Working…" : "Save"}
            </button>
            <button onClick={exportPdf} className={`${btn} bg-gold text-navy hover:bg-gold-light`}>
              Export PDF
            </button>
            {saved !== null && (
              <button onClick={resetToCommits} disabled={busy} className={`${btn} border border-gray-300 text-gray-600 hover:border-gray-500`}>
                Reset to commits
              </button>
            )}
          </div>
          {dirty && <p className="text-xs text-amber-700">Unsaved changes</p>}
          {status && (
            <p className={`text-xs ${status.kind === "ok" ? "text-green-700" : "text-red-600"}`}>{status.text}</p>
          )}

          {report.commits.ok && report.commits.data.length > 0 && (
            <details className="text-xs text-gray-600">
              <summary className="cursor-pointer select-none">Commits this week ({report.commits.data.length})</summary>
              <ul className="mt-2 space-y-1">
                {report.commits.data.map((c) => (
                  <li key={c.sha}>
                    <a href={c.url} target="_blank" rel="noreferrer" className="font-mono text-navy hover:underline">
                      {c.sha}
                    </a>{" "}
                    {c.message} <span className="text-gray-400">({c.author})</span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </section>

        {/* Preview — the only thing printed */}
        <section
          className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 print:border-0 print:rounded-none print:p-0"
          style={{ printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}
          // Built by renderWeeklyReport, which escapes every data value.
          dangerouslySetInnerHTML={{ __html: preview }}
        />
      </div>
    </>
  );
}
