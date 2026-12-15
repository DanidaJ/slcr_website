const YOUTUBE_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "application/json,image/avif,image/webp,image/*,*/*;q=0.8",
};

const VIDEO_ID = /^[\w-]{11}$/;

/** Pull a YouTube video id out of a watch, share, embed, or shorts link. */
export function parseYouTubeId(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;
  if (VIDEO_ID.test(raw)) return raw;

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^www\./, "").toLowerCase();
  if (host === "youtu.be") {
    const id = url.pathname.split("/").filter(Boolean)[0] ?? "";
    return VIDEO_ID.test(id) ? id : null;
  }

  const youtubeHost =
    host === "youtube.com" ||
    host === "m.youtube.com" ||
    host === "music.youtube.com" ||
    host === "youtube-nocookie.com";
  if (!youtubeHost) return null;

  if (url.pathname === "/watch") {
    const id = url.searchParams.get("v") ?? "";
    return VIDEO_ID.test(id) ? id : null;
  }

  const [kind, id = ""] = url.pathname.split("/").filter(Boolean);
  if (kind && ["embed", "shorts", "live", "v"].includes(kind) && VIDEO_ID.test(id)) {
    return id;
  }
  return null;
}

export function canonicalYouTubeUrl(id: string): string {
  return `https://www.youtube.com/watch?v=${id}`;
}

export function fallbackYouTubeThumbnail(id: string): string {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

function maxResThumbnail(id: string): string {
  return `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
}

/** Prefer the 1280×720 frame, then the smaller image YouTube always has. */
export async function bestYouTubeThumbnail(id: string): Promise<string> {
  const maxres = maxResThumbnail(id);
  try {
    const res = await fetch(maxres, {
      cache: "no-store",
      headers: YOUTUBE_HEADERS,
    });
    const bytes = res.ok ? (await res.arrayBuffer()).byteLength : 0;
    if (res.ok && bytes > 4000) return maxres;
  } catch {
    // The smaller thumbnail below is always available for a public video id.
  }
  return fallbackYouTubeThumbnail(id);
}

function isYouTubeImage(url: string): boolean {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    return host === "i.ytimg.com" || host === "img.youtube.com";
  } catch {
    return false;
  }
}

/** Keep an uploaded image, a fetched YouTube image, or look one up. */
export async function resolveThumbnailUrl(
  youtubeId: string,
  thumbnailUrl: string,
  thumbnailKey?: string
): Promise<string> {
  if (thumbnailKey && thumbnailUrl) return thumbnailUrl;
  if (isYouTubeImage(thumbnailUrl)) return thumbnailUrl;
  return bestYouTubeThumbnail(youtubeId);
}

export type YouTubeMeta = {
  youtubeId: string;
  youtubeUrl: string;
  title: string;
  channelName: string;
  channelUrl: string;
  thumbnailUrl: string;
  warning?: string;
};

/** Title, channel, and thumbnail from YouTube's public oEmbed endpoint. */
export async function fetchYouTubeMeta(input: string): Promise<YouTubeMeta | null> {
  const youtubeId = parseYouTubeId(input);
  if (!youtubeId) return null;

  const youtubeUrl = canonicalYouTubeUrl(youtubeId);
  const thumbnailUrl = await bestYouTubeThumbnail(youtubeId);
  const base: YouTubeMeta = {
    youtubeId,
    youtubeUrl,
    title: "",
    channelName: "",
    channelUrl: "",
    thumbnailUrl,
  };

  try {
    const endpoint = `https://www.youtube.com/oembed?url=${encodeURIComponent(youtubeUrl)}&format=json`;
    const res = await fetch(endpoint, {
      cache: "no-store",
      headers: YOUTUBE_HEADERS,
    });
    if (!res.ok) {
      return {
        ...base,
        warning:
          "Could not read the video details. Enter the title yourself. You can still save this link.",
      };
    }
    const data = (await res.json()) as {
      title?: string;
      author_name?: string;
      author_url?: string;
    };
    return {
      ...base,
      title: data.title?.trim() ?? "",
      channelName: data.author_name?.trim() ?? "",
      channelUrl: data.author_url?.trim() ?? "",
    };
  } catch {
    return {
      ...base,
      warning:
        "Could not reach YouTube. Enter the title yourself. You can still save this link.",
    };
  }
}
