"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  Loader2,
  Maximize,
  Minimize,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";

const MINI_WIDTH = 384;
const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;

type YTPlayer = {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getVideoLoadedFraction: () => number;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  setVolume: (volume: number) => void;
  getVolume: () => number;
  setPlaybackRate: (rate: number) => void;
  getPlayerState: () => number;
  destroy: () => void;
};

type YTEvent = { target: YTPlayer; data: number };

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement,
        options: {
          videoId: string;
          width?: string;
          height?: string;
          playerVars?: Record<string, number | string>;
          events?: {
            onReady?: (event: YTEvent) => void;
            onStateChange?: (event: YTEvent) => void;
            onError?: () => void;
          };
        }
      ) => YTPlayer;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiReady: Promise<void> | null = null;

function loadYouTubeApi(): Promise<void> {
  if (window.YT?.Player) return Promise.resolve();
  if (apiReady) return apiReady;
  apiReady = new Promise((resolve) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      resolve();
    };
    if (!document.querySelector("script[src='https://www.youtube.com/iframe_api']")) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      document.body.appendChild(script);
    }
  });
  return apiReady;
}

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${minutes}:${String(secs).padStart(2, "0")}`;
}

function miniPlacement() {
  const vw = window.innerWidth;
  const width = Math.min(MINI_WIDTH, Math.max(200, vw * 0.55));
  const right = vw >= 640 ? 32 : 20;
  const buttonBottom = vw >= 640 ? 32 : 20;
  const buttonSize = vw >= 640 ? 48 : 44;
  return { width, right, bottom: buttonBottom + buttonSize + 12 };
}

type WorkshopPlayerProps = {
  videoId: string;
  title: string;
  poster: string;
};

const iconButton =
  "flex h-8 w-8 items-center justify-center rounded-full text-white/90 hover:bg-white/15 hover:text-white transition-colors";

export default function WorkshopPlayer({
  videoId,
  title,
  poster,
}: WorkshopPlayerProps) {
  const slotRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const scrubbingRef = useRef(false);
  const rateRef = useRef(1);
  const volumeRef = useRef(100);
  const dockedRef = useRef(false);
  const dismissedRef = useRef(false);

  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(100);
  const [rate, setRate] = useState(1);
  const [speedOpen, setSpeedOpen] = useState(false);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [playbackError, setPlaybackError] = useState(false);
  const [scrolledPast, setScrolledPast] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [placeholderHeight, setPlaceholderHeight] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [miniBox, setMiniBox] = useState({ width: 320, right: 20, bottom: 88 });

  const docked = scrolledPast && !dismissed && !isFullscreen;

  useEffect(() => {
    const measure = () => setMiniBox(miniPlacement());
    const frameId = window.requestAnimationFrame(measure);
    window.addEventListener("resize", measure);
    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("resize", measure);
    };
  }, []);

  useEffect(() => {
    const update = () => {
      if (document.fullscreenElement) return;
      const slot = slotRef.current;
      const frame = frameRef.current;
      if (!slot || !frame) return;
      const rect = slot.getBoundingClientRect();
      const navbar = 112;
      const past =
        rect.top < navbar &&
        rect.bottom < Math.max(navbar + 48, window.innerHeight * 0.45);
      if (!past) {
        dismissedRef.current = false;
        dockedRef.current = false;
        setScrolledPast(false);
        setDismissed(false);
        setPlaceholderHeight(0);
        return;
      }
      if (!dismissedRef.current && !dockedRef.current && frame) {
        setPlaceholderHeight(frame.offsetHeight);
        dockedRef.current = true;
        setSpeedOpen(false);
      }
      setScrolledPast(true);
    };
    const frameId = window.requestAnimationFrame(update);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  useEffect(() => {
    const onFullscreen = () => {
      setIsFullscreen(document.fullscreenElement === frameRef.current);
    };
    document.addEventListener("fullscreenchange", onFullscreen);
    return () => document.removeEventListener("fullscreenchange", onFullscreen);
  }, []);

  useEffect(() => {
    if (!started || !hostRef.current) return;
    const host = hostRef.current;
    const mount = document.createElement("div");
    mount.className = "h-full w-full";
    host.appendChild(mount);
    let cancelled = false;
    let created: YTPlayer | null = null;

    loadYouTubeApi().then(() => {
      if (cancelled || !window.YT || !mount.isConnected) return;
      created = new window.YT.Player(mount, {
        videoId,
        width: "100%",
        height: "100%",
        playerVars: {
          autoplay: 1,
          controls: 0,
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
          disablekb: 1,
          fs: 0,
          iv_load_policy: 3,
          origin: window.location.origin,
        },
        events: {
          onReady: (event) => {
            playerRef.current = event.target;
            event.target.setPlaybackRate(rateRef.current);
            event.target.playVideo();
            window.setTimeout(() => {
              const state = event.target.getPlayerState();
              if (state !== 1 && state !== 3) {
                event.target.mute();
                event.target.playVideo();
                setMuted(true);
                setAudioBlocked(true);
              }
            }, 500);
          },
          onStateChange: (event) => {
            setPlaying(event.data === 1);
            setWaiting(event.data === 3);
            if (event.data === 1) setPlaybackError(false);
          },
          onError: () => setPlaybackError(true),
        },
      });
    });

    return () => {
      cancelled = true;
      playerRef.current = null;
      try {
        created?.destroy();
      } catch {
        // The iframe is already gone when the page unmounts.
      }
      host.replaceChildren();
    };
  }, [started, videoId]);

  useEffect(() => {
    if (!started) return;
    const id = window.setInterval(() => {
      const player = playerRef.current;
      if (!player?.getCurrentTime) return;
      try {
        if (!scrubbingRef.current) setCurrentTime(player.getCurrentTime() || 0);
        setDuration(player.getDuration() || 0);
        setBuffered(player.getVideoLoadedFraction?.() || 0);
      } catch {
        // The player can disappear between ticks while the page changes.
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [started]);

  const togglePlay = useCallback(() => {
    const player = playerRef.current;
    if (!player) {
      setStarted(true);
      return;
    }
    if (player.getPlayerState() === 1) player.pauseVideo();
    else player.playVideo();
  }, []);

  const seekBy = useCallback((delta: number) => {
    const player = playerRef.current;
    if (!player?.getCurrentTime) return;
    const length = player.getDuration() || 0;
    const next = Math.min(
      length || Number.POSITIVE_INFINITY,
      Math.max(0, player.getCurrentTime() + delta)
    );
    player.seekTo(next, true);
    setCurrentTime(next);
  }, []);

  const seekToRatio = useCallback((ratio: number) => {
    const player = playerRef.current;
    const length = player?.getDuration() || duration;
    if (!player || !length) return;
    const next = Math.min(1, Math.max(0, ratio)) * length;
    player.seekTo(next, true);
    setCurrentTime(next);
  }, [duration]);

  const toggleMute = useCallback(() => {
    const player = playerRef.current;
    if (!player) return;
    if (player.isMuted() || player.getVolume() === 0) {
      const restore = volumeRef.current || 100;
      player.unMute();
      player.setVolume(restore);
      setVolume(restore);
      setMuted(false);
      setAudioBlocked(false);
      return;
    }
    volumeRef.current = player.getVolume() || volumeRef.current;
    player.mute();
    setMuted(true);
  }, []);

  const changeVolume = useCallback((next: number) => {
    const player = playerRef.current;
    volumeRef.current = next || 100;
    setVolume(next);
    setMuted(next === 0);
    if (!player) return;
    player.setVolume(next);
    if (next === 0) player.mute();
    else {
      player.unMute();
      setAudioBlocked(false);
    }
  }, []);

  const changeRate = useCallback((next: number) => {
    rateRef.current = next;
    setRate(next);
    playerRef.current?.setPlaybackRate(next);
    setSpeedOpen(false);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const frame = frameRef.current;
    if (!frame) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
      return;
    }
    frame.requestFullscreen?.().catch(() => {});
  }, []);

  const closeMini = useCallback(() => {
    playerRef.current?.pauseVideo();
    setPlaying(false);
    dismissedRef.current = true;
    dockedRef.current = false;
    setDismissed(true);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (["INPUT", "TEXTAREA", "SELECT", "BUTTON", "A"].includes(target.tagName) ||
          target.isContentEditable)
      ) {
        return;
      }
      switch (event.key) {
        case " ":
        case "k":
        case "K":
          event.preventDefault();
          togglePlay();
          break;
        case "m":
        case "M":
          toggleMute();
          break;
        case "f":
        case "F":
          toggleFullscreen();
          break;
        case "ArrowLeft":
          event.preventDefault();
          seekBy(-10);
          break;
        case "ArrowRight":
          event.preventDefault();
          seekBy(10);
          break;
        default:
          return;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [togglePlay, toggleMute, toggleFullscreen, seekBy]);

  const progress = duration ? (currentTime / duration) * 100 : 0;

  const playButton = (
    <button
      type="button"
      onClick={togglePlay}
      aria-label={playing ? "Pause" : "Play"}
      className={iconButton}
    >
      {playing ? (
        <Pause className="h-4 w-4" fill="currentColor" />
      ) : (
        <Play className="ml-0.5 h-4 w-4" fill="currentColor" />
      )}
    </button>
  );

  const skipButtons = (
    <>
      <button
        type="button"
        onClick={() => seekBy(-10)}
        aria-label="Back 10 seconds"
        title="Back 10 seconds"
        className="flex h-8 items-center gap-0.5 rounded-full px-1.5 text-white/90 hover:bg-white/15 hover:text-white transition-colors"
      >
        <SkipBack className="h-4 w-4" />
        <span className="text-[10px] font-semibold tabular-nums">10</span>
      </button>
      <button
        type="button"
        onClick={() => seekBy(10)}
        aria-label="Forward 10 seconds"
        title="Forward 10 seconds"
        className="flex h-8 items-center gap-0.5 rounded-full px-1.5 text-white/90 hover:bg-white/15 hover:text-white transition-colors"
      >
        <span className="text-[10px] font-semibold tabular-nums">10</span>
        <SkipForward className="h-4 w-4" />
      </button>
    </>
  );

  const frame = (
    <div
      ref={frameRef}
      className={`overflow-hidden bg-navy text-white ${
        docked
          ? "fixed z-50 rounded-xl shadow-2xl shadow-navy-dark/40 ring-1 ring-white/10"
          : "relative rounded-xl shadow-sm ring-1 ring-navy/10"
      } ${isFullscreen ? "flex h-full flex-col rounded-none" : ""}`}
      style={
        docked
          ? {
              width: miniBox.width,
              right: miniBox.right,
              bottom: miniBox.bottom,
            }
          : undefined
      }
    >
      <div
        className={`relative overflow-hidden bg-black ${
          isFullscreen ? "min-h-0 flex-1" : "aspect-video"
        } ${isFullscreen ? "" : "rounded-t-xl"}`}
      >
        {poster && !started ? (
          <Image
            src={poster}
            alt=""
            fill
            priority
            sizes={docked ? "384px" : "(max-width: 896px) 100vw, 896px"}
            className="object-cover"
          />
        ) : null}
        <div
          ref={hostRef}
          className="absolute inset-0 [&_iframe]:pointer-events-none [&_iframe]:absolute [&_iframe]:inset-0 [&_iframe]:h-full [&_iframe]:w-full"
        />
        <button
          type="button"
          onClick={togglePlay}
          aria-hidden="true"
          tabIndex={-1}
          className="absolute inset-0 z-10"
        />
        {waiting && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-white/80" />
          </div>
        )}
        {!playing && !waiting && !playbackError && !(audioBlocked && muted) && (
          <span
            className={`pointer-events-none absolute left-1/2 top-1/2 z-20 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-gold text-navy shadow-xl ${
              docked ? "h-11 w-11" : "h-16 w-16 sm:h-20 sm:w-20"
            }`}
          >
            <Play
              className={docked ? "ml-0.5 h-5 w-5" : "ml-1 h-7 w-7 sm:h-8 sm:w-8"}
              fill="currentColor"
            />
          </span>
        )}
        {audioBlocked && muted && (
          <button
            type="button"
            onClick={toggleMute}
            className="absolute left-1/2 top-1/2 z-30 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full bg-gold px-4 py-2 text-sm font-semibold text-navy shadow-lg"
          >
            <Volume2 className="h-4 w-4" />
            Tap for sound
          </button>
        )}
        {playbackError && (
          <p className="absolute inset-x-4 top-1/2 z-20 -translate-y-1/2 text-center text-sm text-white/80">
            This video can&apos;t be played here. Use the title above to open it
            on YouTube.
          </p>
        )}
        {docked && (
          <button
            type="button"
            onClick={closeMini}
            aria-label="Close mini player"
            title="Close"
            className={`${iconButton} absolute right-2 top-2 z-30 bg-black/50`}
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {docked ? (
        <div className="flex items-center gap-1 px-1.5 py-1.5">
          {playButton}
          {skipButtons}
        </div>
      ) : (
        <div className="rounded-b-xl px-2 pb-2 pt-2 sm:px-3 sm:pb-2.5">
          <div
            ref={progressRef}
            role="slider"
            tabIndex={0}
            aria-label="Seek"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration)}
            aria-valuenow={Math.round(currentTime)}
            onPointerDown={(event) => {
              if (!duration) return;
              const rect = event.currentTarget.getBoundingClientRect();
              scrubbingRef.current = true;
              event.currentTarget.setPointerCapture(event.pointerId);
              seekToRatio((event.clientX - rect.left) / rect.width);
            }}
            onPointerMove={(event) => {
              if (!scrubbingRef.current || !duration) return;
              const rect = event.currentTarget.getBoundingClientRect();
              seekToRatio((event.clientX - rect.left) / rect.width);
            }}
            onPointerUp={(event) => {
              scrubbingRef.current = false;
              event.currentTarget.releasePointerCapture(event.pointerId);
            }}
            className="group relative flex h-4 w-full cursor-pointer items-center touch-none"
          >
            <div className="relative h-1 w-full rounded-full bg-white/25">
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-white/35"
                style={{ width: `${buffered * 100}%` }}
              />
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-gold"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-1 sm:gap-1.5">
            {playButton}
            {skipButtons}
            <div className="flex items-center">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? "Unmute" : "Mute"}
                className={iconButton}
              >
                {muted || volume === 0 ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={muted ? 0 : volume}
                aria-label="Volume"
                onChange={(event) => changeVolume(Number(event.target.value))}
                className="h-1 w-16 cursor-pointer accent-gold sm:w-20"
              />
            </div>
            <span className="px-1 text-[11px] font-medium tabular-nums text-white/80 sm:text-xs">
              {formatTime(currentTime)}
              <span className="text-white/45"> / {formatTime(duration)}</span>
            </span>
            <div className="ml-auto flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSpeedOpen((open) => !open)}
                aria-label="Playback speed"
                aria-expanded={speedOpen}
                className="rounded-full px-2 py-1 text-xs font-semibold tabular-nums text-white/90 hover:bg-white/15"
              >
                {rate}x
              </button>
              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? "Exit full screen" : "Full screen"}
                className={iconButton}
              >
                {isFullscreen ? (
                  <Minimize className="h-4 w-4" />
                ) : (
                  <Maximize className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
          {speedOpen && (
            <div className="mt-1 flex flex-wrap gap-1">
              {SPEEDS.map((speed) => (
                <button
                  key={speed}
                  type="button"
                  onClick={() => changeRate(speed)}
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${
                    speed === rate
                      ? "bg-gold text-navy"
                      : "bg-white/10 text-white/85 hover:bg-white/15"
                  }`}
                >
                  {speed}x
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      <span className="sr-only">{title}</span>
    </div>
  );

  return (
    <div
      ref={slotRef}
      style={
        docked && placeholderHeight ? { height: placeholderHeight } : undefined
      }
    >
      {frame}
    </div>
  );
}
