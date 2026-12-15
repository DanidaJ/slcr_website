"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Upload,
  Loader2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Pencil,
  X,
  ImageIcon,
} from "lucide-react";
import type { Workshop } from "@/lib/types";
import { fallbackYouTubeThumbnail, parseYouTubeId } from "@/lib/youtube";
import { useDialog } from "@/components/ui/DialogProvider";

type Status = { type: "idle" | "success" | "error"; message?: string };

const fieldClass =
  "w-full rounded-lg border border-navy/15 px-4 py-2.5 text-navy outline-none focus:border-gold focus:ring-2 focus:ring-gold/30 transition";

export default function WorkshopManager() {
  const { confirm, alert } = useDialog();
  const [list, setList] = useState<Workshop[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [editTarget, setEditTarget] = useState<Workshop | null>(null);

  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [channelName, setChannelName] = useState("");
  const [channelUrl, setChannelUrl] = useState("");
  const [publishedAt, setPublishedAt] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [file, setFile] = useState<File | null>(null);
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [thumbnailKey, setThumbnailKey] = useState<string | undefined>();
  const [youtubeThumbnail, setYoutubeThumbnail] = useState("");
  const [fetching, setFetching] = useState(false);
  const [fetchNote, setFetchNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<Status>({ type: "idle" });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const formTopRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<string | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);

  function setChosenFile(next: File | null) {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    const url = next ? URL.createObjectURL(next) : null;
    previewRef.current = url;
    setFile(next);
    setFilePreview(url);
  }

  useEffect(() => {
    return () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    };
  }, []);

  async function loadList() {
    setLoadingList(true);
    try {
      const res = await fetch("/api/workshops");
      const data = await res.json();
      setList(data.workshops ?? []);
    } finally {
      setLoadingList(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    fetch("/api/workshops")
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) setList(data.workshops ?? []);
      })
      .finally(() => {
        if (!cancelled) setLoadingList(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function resetForm() {
    setEditTarget(null);
    setYoutubeUrl("");
    setTitle("");
    setDescription("");
    setChannelName("");
    setChannelUrl("");
    setPublishedAt(new Date().toISOString().slice(0, 10));
    setChosenFile(null);
    setThumbnailUrl("");
    setThumbnailKey(undefined);
    setYoutubeThumbnail("");
    setFetchNote("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    setStatus({ type: "idle" });
  }

  function startEdit(item: Workshop) {
    setEditTarget(item);
    setYoutubeUrl(item.youtubeUrl);
    setTitle(item.title);
    setDescription(item.description);
    setChannelName(item.channelName);
    setChannelUrl(item.channelUrl);
    setPublishedAt(item.publishedAt.slice(0, 10));
    setChosenFile(null);
    setThumbnailUrl(item.thumbnailUrl);
    setThumbnailKey(item.thumbnailKey);
    setYoutubeThumbnail(
      item.thumbnailKey
        ? fallbackYouTubeThumbnail(item.youtubeId)
        : item.thumbnailUrl
    );
    setFetchNote("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    setStatus({ type: "idle" });
    formTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function fetchFromYouTube() {
    setFetchNote("");
    setStatus({ type: "idle" });
    if (!parseYouTubeId(youtubeUrl)) {
      setStatus({ type: "error", message: "Enter a YouTube video link." });
      return;
    }
    setFetching(true);
    try {
      const res = await fetch("/api/admin/workshops/youtube-meta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: youtubeUrl }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Could not read that YouTube link.");
      }
      setYoutubeUrl(data.youtubeUrl || youtubeUrl);
      if (data.title) setTitle(data.title);
      setChannelName(data.channelName || "");
      setChannelUrl(data.channelUrl || "");
      setYoutubeThumbnail(data.thumbnailUrl || "");
      const keptCustom = Boolean(file || thumbnailKey);
      if (!keptCustom && data.thumbnailUrl) {
        setThumbnailUrl(data.thumbnailUrl);
      }
      setFetchNote(
        data.warning ||
          (keptCustom
            ? "Title and channel were filled from the video. The custom thumbnail is unchanged."
            : "Title, channel, and thumbnail were filled from the video.")
      );
    } catch (err) {
      setStatus({
        type: "error",
        message: err instanceof Error ? err.message : "Could not reach YouTube.",
      });
    } finally {
      setFetching(false);
    }
  }

  function useYouTubeThumbnail() {
    const id = parseYouTubeId(youtubeUrl);
    const next =
      youtubeThumbnail || (id ? fallbackYouTubeThumbnail(id) : "");
    setChosenFile(null);
    setThumbnailKey(undefined);
    setThumbnailUrl(next);
    setYoutubeThumbnail(next);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function uploadThumbnail(image: File) {
    if (!image.type.startsWith("image/")) {
      throw new Error("Only image files are allowed.");
    }
    const presign = await fetch("/api/workshops/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ filename: image.name, contentType: image.type }),
    });
    if (!presign.ok) {
      const data = await presign.json().catch(() => ({}));
      throw new Error(data.error || "Could not start upload.");
    }
    const { uploadUrl, key, publicUrl } = await presign.json();
    const put = await fetch(uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": image.type },
      body: image,
    });
    if (!put.ok) throw new Error("Upload to storage failed.");
    return { key: key as string, publicUrl: publicUrl as string };
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus({ type: "idle" });

    if (!title.trim()) {
      setStatus({ type: "error", message: "Title is required." });
      return;
    }
    if (!parseYouTubeId(youtubeUrl)) {
      setStatus({ type: "error", message: "Enter a YouTube video link." });
      return;
    }

    setSubmitting(true);
    try {
      let imageUrl = thumbnailUrl;
      let imageKey = thumbnailKey;
      if (file) {
        const uploaded = await uploadThumbnail(file);
        imageUrl = uploaded.publicUrl;
        imageKey = uploaded.key;
      }

      const publishedIso = publishedAt
        ? new Date(`${publishedAt}T12:00:00`).toISOString()
        : new Date().toISOString();

      const payload = {
        title: title.trim(),
        description: description.trim(),
        youtubeUrl: youtubeUrl.trim(),
        channelName: channelName.trim(),
        channelUrl: channelUrl.trim(),
        thumbnailUrl: imageUrl,
        thumbnailKey: imageKey ?? "",
        publishedAt: publishedIso,
      };

      const res = await fetch(
        editTarget ? `/api/workshops/${editTarget._id}` : "/api/workshops",
        {
          method: editTarget ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Could not save the workshop.");
      }

      const message = editTarget ? "Workshop updated." : "Workshop published.";
      await loadList();
      resetForm();
      setStatus({ type: "success", message });
    } catch (err) {
      setStatus({
        type: "error",
        message: err instanceof Error ? err.message : "Something went wrong.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    const ok = await confirm({
      title: "Delete this workshop?",
      description: "This cannot be undone.",
      confirmLabel: "Delete",
    });
    if (!ok) return;
    if (editTarget?._id === id) resetForm();
    const res = await fetch(`/api/workshops/${id}`, { method: "DELETE" });
    if (res.ok) {
      setList((prev) => prev.filter((item) => item._id !== id));
    } else {
      alert({
        title: "Failed to delete workshop",
        description: "Something went wrong. Please try again.",
      });
    }
  }

  const isEditing = editTarget !== null;
  const previewSrc = filePreview || thumbnailUrl;
  const showingCustom = Boolean(file || thumbnailKey);

  return (
    <div className="min-h-screen bg-surface pt-28">
      <div className="max-w-5xl mx-auto px-5 sm:px-6 py-6">
        <h1 className="font-heading text-2xl font-extrabold text-navy">
          Workshops Admin
        </h1>
        <p className="text-sm text-navy/50">
          Publish a YouTube workshop for the public page
        </p>
      </div>

      <div className="max-w-5xl mx-auto px-5 sm:px-6 pb-12 space-y-8">
        <section
          ref={formTopRef}
          className={`rounded-2xl border bg-card p-6 sm:p-8 shadow-sm ${
            isEditing ? "border-gold/40" : "border-navy/10"
          }`}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-heading text-xl font-extrabold text-navy">
                {isEditing ? "Edit Workshop" : "Add Workshop"}
              </h2>
              <p className="mt-1 text-sm text-navy/55">
                {isEditing
                  ? `Editing: ${editTarget.title}`
                  : "Paste a YouTube link, then check the title and thumbnail. It appears on the public page when you publish."}
              </p>
            </div>
            {isEditing && (
              <button
                type="button"
                onClick={resetForm}
                className="flex items-center gap-1.5 text-sm text-navy/60 hover:text-navy transition-colors flex-shrink-0"
              >
                <X className="w-4 h-4" />
                Cancel
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="workshop-youtube"
                className="block text-sm font-medium text-navy/70 mb-1.5"
              >
                YouTube link
              </label>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  id="workshop-youtube"
                  value={youtubeUrl}
                  onChange={(e) => setYoutubeUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=…"
                  className={fieldClass}
                />
                <button
                  type="button"
                  onClick={fetchFromYouTube}
                  disabled={fetching || submitting}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-navy/20 px-4 py-2.5 text-sm font-semibold text-navy hover:border-gold hover:text-navy/80 disabled:opacity-50 transition-colors shrink-0"
                >
                  {fetching ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ExternalLink className="w-4 h-4" />
                  )}
                  Fetch from YouTube
                </button>
              </div>
              {fetchNote && (
                <p className="mt-2 text-sm text-navy/55">{fetchNote}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="workshop-title"
                className="block text-sm font-medium text-navy/70 mb-1.5"
              >
                Title
              </label>
              <input
                id="workshop-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className={fieldClass}
              />
            </div>

            <div>
              <label
                htmlFor="workshop-description"
                className="block text-sm font-medium text-navy/70 mb-1.5"
              >
                Description{" "}
                <span className="text-navy/40 font-normal">(optional)</span>
              </label>
              <textarea
                id="workshop-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                className={`${fieldClass} resize-y`}
                placeholder="Shown under the video on the watch page"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label
                  htmlFor="workshop-channel"
                  className="block text-sm font-medium text-navy/70 mb-1.5"
                >
                  Channel name
                </label>
                <input
                  id="workshop-channel"
                  value={channelName}
                  onChange={(e) => setChannelName(e.target.value)}
                  className={fieldClass}
                />
              </div>
              <div>
                <label
                  htmlFor="workshop-channel-url"
                  className="block text-sm font-medium text-navy/70 mb-1.5"
                >
                  Channel link
                </label>
                <input
                  id="workshop-channel-url"
                  value={channelUrl}
                  onChange={(e) => setChannelUrl(e.target.value)}
                  placeholder="https://www.youtube.com/@…"
                  className={fieldClass}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="workshop-date"
                className="block text-sm font-medium text-navy/70 mb-1.5"
              >
                Publish date
              </label>
              <input
                id="workshop-date"
                type="date"
                value={publishedAt}
                onChange={(e) => setPublishedAt(e.target.value)}
                className={`${fieldClass} max-w-xs`}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-navy/70 mb-1.5">
                Thumbnail
              </label>
              {previewSrc ? (
                <div className="mb-3 max-w-sm overflow-hidden rounded-xl border border-navy/10 bg-navy/5">
                  {/* Admin preview of a remote or just-chosen local file. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewSrc}
                    alt=""
                    className="aspect-video w-full object-cover"
                  />
                </div>
              ) : (
                <div className="mb-3 flex aspect-video max-w-sm items-center justify-center rounded-xl border border-dashed border-navy/15 bg-white text-navy/40">
                  <ImageIcon className="h-6 w-6" />
                </div>
              )}
              <label
                htmlFor="workshop-image-input"
                className="flex items-center gap-3 cursor-pointer rounded-lg border border-dashed border-navy/25 px-4 py-3 hover:border-gold transition-colors"
              >
                <Upload className="w-5 h-5 text-navy/50" />
                <span className="text-sm text-navy/70 truncate">
                  {file
                    ? file.name
                    : "Use a different image from this computer…"}
                </span>
              </label>
              <input
                id="workshop-image-input"
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(e) => setChosenFile(e.target.files?.[0] ?? null)}
                className="hidden"
              />
              <p className="mt-2 text-xs text-navy/45">
                Best size is 1280 × 720 pixels (16:9).
              </p>
              {showingCustom && (
                <button
                  type="button"
                  onClick={useYouTubeThumbnail}
                  className="mt-2 text-sm font-medium text-navy/60 hover:text-navy transition-colors"
                >
                  Use the YouTube thumbnail
                </button>
              )}
            </div>

            {status.type !== "idle" && (
              <div
                className={`flex items-center gap-2 text-sm ${
                  status.type === "success" ? "text-green-600" : "text-red-600"
                }`}
              >
                {status.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <AlertCircle className="w-4 h-4" />
                )}
                {status.message}
              </div>
            )}

            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-lg bg-navy px-6 py-2.5 text-white font-semibold hover:bg-navy-light disabled:opacity-50 transition-colors"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isEditing ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                {submitting
                  ? isEditing
                    ? "Saving…"
                    : "Publishing…"
                  : isEditing
                    ? "Save Changes"
                    : "Publish"}
              </button>
              {isEditing && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="inline-flex items-center gap-2 rounded-lg border border-navy/20 px-6 py-2.5 text-navy/70 font-semibold hover:bg-navy/5 transition-colors"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="rounded-2xl border border-navy/10 bg-card p-6 sm:p-8 shadow-sm">
          <h2 className="font-heading text-xl font-extrabold text-navy mb-4">
            Published Workshops
          </h2>

          {loadingList ? (
            <div className="flex items-center gap-2 text-navy/50 text-sm py-6">
              <Loader2 className="w-4 h-4 animate-spin" />
              Loading…
            </div>
          ) : list.length === 0 ? (
            <p className="text-sm text-navy/50 py-6">No workshops yet.</p>
          ) : (
            <ul className="divide-y divide-navy/10">
              {list.map((item) => (
                <li
                  key={item._id}
                  className={`flex items-center gap-4 py-3.5 ${
                    editTarget?._id === item._id
                      ? "bg-gold/5 -mx-2 px-2 rounded-lg"
                      : ""
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-navy font-medium truncate">{item.title}</p>
                    <p className="text-xs text-navy/50">
                      {new Date(item.publishedAt).toLocaleDateString("en-GB")}
                    </p>
                  </div>
                  <Link
                    href={`/educations/workshops/${item.slug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 text-sm text-navy/60 hover:text-gold transition-colors flex-shrink-0"
                  >
                    View
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    className="p-2 rounded-lg text-navy/50 hover:text-gold hover:bg-gold/10 transition-colors"
                    aria-label="Edit workshop"
                    title="Edit"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => item._id && handleDelete(item._id)}
                    className="p-2 rounded-lg text-red-500 hover:bg-red-50 transition-colors"
                    aria-label="Delete workshop"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
