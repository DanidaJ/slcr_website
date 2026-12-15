import type { Workshop } from "@/lib/types";
import {
  canonicalYouTubeUrl,
  parseYouTubeId,
  resolveThumbnailUrl,
} from "@/lib/youtube";

export type WorkshopWrite = {
  title: string;
  description: string;
  youtubeId: string;
  youtubeUrl: string;
  channelName: string;
  channelUrl: string;
  thumbnailUrl: string;
  thumbnailKey?: string;
  publishedAt: string;
};

type WorkshopBody = Partial<Workshop>;

/** Validate an admin create/update payload. Description may be empty. */
export async function readWorkshopWrite(
  body: WorkshopBody
): Promise<{ ok: true; value: WorkshopWrite } | { ok: false; error: string }> {
  const title = body.title?.trim() ?? "";
  if (!title) return { ok: false, error: "Title is required." };

  const youtubeId = parseYouTubeId(body.youtubeUrl ?? "");
  if (!youtubeId) {
    return { ok: false, error: "Enter a valid YouTube video link." };
  }

  const rawKey = body.thumbnailKey?.trim() ?? "";
  if (rawKey && !rawKey.startsWith("workshops/")) {
    return { ok: false, error: "Thumbnail upload was not accepted." };
  }
  const thumbnailKey = rawKey || undefined;
  const requestedThumb = body.thumbnailUrl?.trim() ?? "";
  if (thumbnailKey && !requestedThumb) {
    return { ok: false, error: "Thumbnail image is missing." };
  }

  const thumbnailUrl = await resolveThumbnailUrl(
    youtubeId,
    requestedThumb,
    thumbnailKey
  );

  return {
    ok: true,
    value: {
      title,
      description: body.description?.trim() ?? "",
      youtubeId,
      youtubeUrl: canonicalYouTubeUrl(youtubeId),
      channelName: body.channelName?.trim() ?? "",
      channelUrl: body.channelUrl?.trim() ?? "",
      thumbnailUrl,
      thumbnailKey,
      publishedAt: body.publishedAt?.trim() || new Date().toISOString(),
    },
  };
}
