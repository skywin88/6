"use client";

import type Hls from "hls.js";
import {
  BadgeCheck,
  Bookmark,
  Flag,
  Lock,
  Send,
  ThumbsDown,
  ThumbsUp,
  UserCheck,
  UserPlus,
  Video,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState, type FormEvent } from "react";

import { formatDurationClock } from "@/components/adult/AdultVideoCard";
import { PlacementSlot } from "@/components/ads/PlacementSlot";
import { AvatarWithFrame, resolveAvatarBadge } from "@/components/ui/AvatarWithFrame";
import { UserActionPopover } from "@/components/ui/UserActionPopover";
import { ExitWatchModal } from "@/components/watch/ExitWatchModal";
import { useExitWatchGuard } from "@/hooks/useExitWatchGuard";
import {
  AdultApiError,
  getAdultPlaybackStream,
  listAdultComments,
  postAdultComment,
  rewriteAdultProxyUrl,
  sendAdultHeartbeat,
  submitAdultReport,
  toggleAdultChannelSubscribe,
  toggleAdultReaction,
} from "@/lib/adult-api";
import type { AdultComment, AdultPlaybackData, AdultVideoItem } from "@/lib/adult-types";
import { resolveNameTierClass, resolveRankBadgeLabel } from "@/lib/name-tier";
import type { AdultPublicSeoDetail } from "@/lib/seo";

const REPORT_REASONS = [
  { code: "csam_minor", label: "Nghi vấn người chưa đủ 18 tuổi" },
  { code: "non_consensual", label: "Quay lén / Phát tán không đồng thuận" },
  { code: "dmca_copyright", label: "Vi phạm bản quyền (DMCA)" },
  { code: "broken_stream", label: "Lỗi phát video / Âm thanh" },
  { code: "other", label: "Vi phạm quy định khác" },
] as const;

const ACTION_PILL_BASE =
  "inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-xs font-medium transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.96] motion-reduce:transition-none";

const ACTION_PILL_IDLE =
  "border-border bg-chip text-fg hover:border-brand/40 hover:bg-chip-hover";

function resolveQualityBadge(video: AdultVideoItem): string | null {
  if (video.height >= 2160) return "4K";
  if (video.height >= 1080) return "FHD";
  if (video.height >= 720) return "HD";
  return null;
}

function formatCompactViews(count: number): string {
  const safe = Math.max(0, Math.floor(count || 0));
  if (safe >= 1_000_000) {
    return `${(safe / 1_000_000).toFixed(safe >= 10_000_000 ? 0 : 1).replace(/\.0$/, "")}M`;
  }
  if (safe >= 1_000) {
    return `${(safe / 1_000).toFixed(safe >= 10_000 ? 0 : 1).replace(/\.0$/, "")}K`;
  }
  return safe.toLocaleString("vi-VN");
}

function AdultRelatedVideoCard({ video }: { video: AdultVideoItem }) {
  const watchHref =
    video.type === "REELS"
      ? `/phim18/clip-ngan?slug=${encodeURIComponent(video.slug)}`
      : `/phim18/xem/${encodeURIComponent(video.slug)}`;
  const poster = video.thumbUrl || video.posterUrl || "";
  const durationLabel = video.durationSec > 0 ? formatDurationClock(video.durationSec) : null;
  const qualityBadge = resolveQualityBadge(video);
  const uploaderLabel =
    video.uploaderName?.trim() || (video.uploaderHandle ? `@${video.uploaderHandle}` : "Thành viên");

  return (
    <Link
      href={watchHref}
      prefetch={false}
      className="group flex gap-2.5 rounded-xl border border-border bg-surface/70 p-2 transition-[transform,border-color,background-color] duration-150 ease-[var(--ease-out)] hover:border-brand/50 hover:bg-surface-hover active:scale-[0.98] motion-reduce:transition-none"
    >
      <div className="relative aspect-video w-36 shrink-0 overflow-hidden rounded-lg border border-border/60 bg-black sm:w-40 lg:w-36 xl:w-40">
        {poster ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={poster}
            alt={video.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 ease-[var(--ease-out)] group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full w-full place-items-center bg-surface text-muted">
            <Video className="size-5 opacity-60" />
          </div>
        )}
        {qualityBadge && (
          <span className="pointer-events-none absolute right-1.5 top-1.5 rounded bg-black/80 px-1 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
            {qualityBadge}
          </span>
        )}
        {durationLabel && (
          <span className="pointer-events-none absolute bottom-1.5 right-1.5 rounded bg-black/85 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-white">
            {durationLabel}
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
        <h3 className="line-clamp-2 text-xs font-semibold leading-snug text-fg transition-colors duration-150 group-hover:text-brand">
          {video.title}
        </h3>
        <div className="mt-1.5 space-y-0.5 text-[11px] text-muted">
          <p className="truncate">{uploaderLabel}</p>
          <p className="tabular-nums">{formatCompactViews(video.viewCount ?? 0)} lượt xem</p>
        </div>
      </div>
    </Link>
  );
}

function AdultWatchPageSkeleton() {
  return (
    <div className="mx-auto max-w-[1440px]">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-4">
          <div className="aspect-video max-h-[72vh] w-full animate-pulse rounded-2xl border border-border bg-skeleton" />
          <div className="h-32 animate-pulse rounded-2xl border border-border bg-skeleton" />
          <div className="h-44 animate-pulse rounded-2xl border border-border bg-skeleton" />
        </div>
        <div className="space-y-2.5">
          <div className="h-5 w-32 animate-pulse rounded-md bg-skeleton" />
          <div className="h-24 animate-pulse rounded-xl border border-border bg-skeleton" />
          <div className="h-24 animate-pulse rounded-xl border border-border bg-skeleton" />
          <div className="h-24 animate-pulse rounded-xl border border-border bg-skeleton" />
        </div>
      </div>
    </div>
  );
}

export function AdultWatchClient({ seoFallback }: { seoFallback?: AdultPublicSeoDetail | null }) {
  return (
    <Suspense fallback={<AdultWatchPageSkeleton />}>
      <AdultWatchContent seoFallback={seoFallback} />
    </Suspense>
  );
}

function AdultWatchContent({ seoFallback }: { seoFallback?: AdultPublicSeoDetail | null }) {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const slug = decodeURIComponent(params?.slug ?? "");
  const epParam = searchParams.get("ep")?.trim() || "";

  const [playback, setPlayback] = useState<AdultPlaybackData | null>(null);
  const [comments, setComments] = useState<AdultComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [episodeSwitching, setEpisodeSwitching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);

  const [liked, setLiked] = useState(false);
  const [disliked, setDisliked] = useState(false);
  const [favorited, setFavorited] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [dislikeCount, setDislikeCount] = useState(0);
  const [subscribed, setSubscribed] = useState(false);
  const [subBusy, setSubBusy] = useState(false);

  const [commentText, setCommentText] = useState("");
  const [commentBusy, setCommentBusy] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<string>(REPORT_REASONS[0].code);
  const [reportDetail, setReportDetail] = useState("");
  const [reportBusy, setReportBusy] = useState(false);
  const [reportNotice, setReportNotice] = useState<string | null>(null);

  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const lastHeartbeatAtRef = useRef(0);
  const initialSeekDoneRef = useRef(false);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    initialSeekDoneRef.current = false;

    async function init() {
      try {
        const [pb, cmts] = await Promise.all([
          getAdultPlaybackStream(slug, epParam || undefined),
          listAdultComments(slug).catch(() => []),
        ]);
        if (cancelled) return;
        setPlayback(pb);
        setLiked(Boolean(pb.liked ?? pb.video.isLiked));
        setDisliked(Boolean(pb.disliked ?? pb.video.isDisliked));
        setFavorited(Boolean(pb.favorited ?? pb.video.isFavorited));
        setLikeCount(pb.video.likeCount ?? 0);
        setDislikeCount(pb.video.dislikeCount ?? 0);
        setComments(cmts);
        setError(null);
        setErrorCode(null);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof AdultApiError ? err.message : "Không tải được luồng phát video 18+.",
          );
          setErrorCode(err instanceof AdultApiError ? err.code : null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
          setEpisodeSwitching(false);
        }
      }
    }

    void init();
    return () => {
      cancelled = true;
    };
  }, [epParam, slug]);

  const refreshSignedUrl = useCallback(async () => {
    if (!slug) return;
    try {
      const pb = await getAdultPlaybackStream(slug, epParam || undefined);
      setPlayback(pb);
    } catch {
      // Bo qua loi gia han stream neu tab dang an.
    }
  }, [epParam, slug]);

  // Tu dong gia han URL stream ky 5 phut truoc khi het han (moi 4 phut).
  useEffect(() => {
    if (!playback?.streamUrl) return;
    const timer = setInterval(() => {
      void refreshSignedUrl();
    }, 240_000);
    return () => clearInterval(timer);
  }, [playback?.streamUrl, refreshSignedUrl]);

  useEffect(() => {
    const video = videoElRef.current;
    const url = playback?.streamUrl || playback?.video?.hlsMasterUrl || "";
    if (!video || !url) return;

    let cancelled = false;
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const resumeSec = playback?.progressSec ?? playback?.video?.progressSec ?? 0;

    const attachNative = () => {
      video.src = url;
      if (!initialSeekDoneRef.current && resumeSec > 3) {
        initialSeekDoneRef.current = true;
        video.currentTime = resumeSec;
      }
    };

    if (url.includes(".m3u8")) {
      if (video.canPlayType("application/vnd.apple.mpegurl") !== "") {
        attachNative();
      } else {
        void import("hls.js")
          .then(({ default: Hls }) => {
            if (cancelled) return;
            if (!Hls.isSupported()) {
              attachNative();
              return;
            }
            const hls = new Hls({
              enableWorker: true,
              maxBufferLength: 30,
            });
            hlsRef.current = hls;
            hls.loadSource(url);
            hls.attachMedia(video);
            hls.on(Hls.Events.MANIFEST_PARSED, () => {
              if (!initialSeekDoneRef.current && resumeSec > 3) {
                initialSeekDoneRef.current = true;
                video.currentTime = resumeSec;
              }
            });
          })
          .catch(() => {
            if (!cancelled) attachNative();
          });
      }
    } else {
      attachNative();
    }

    return () => {
      cancelled = true;
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      video.pause();
      video.removeAttribute("src");
      video.load();
    };
  }, [playback?.progressSec, playback?.streamUrl, playback?.video?.hlsMasterUrl, playback?.video?.progressSec]);

  const flushHeartbeat = useCallback(
    (force = false) => {
      const video = videoElRef.current;
      if (!video || !slug) return;
      const now = Date.now();
      if (!force && now - lastHeartbeatAtRef.current < 15_000) return;
      lastHeartbeatAtRef.current = now;
      void sendAdultHeartbeat(slug, {
        progressSec: Math.floor(video.currentTime || 0),
        durationSec: Math.floor(video.duration || playback?.video?.durationSec || 0),
        watchDeltaSec: 15,
      }).catch(() => undefined);
    },
    [playback?.video?.durationSec, slug],
  );

  const flushHeartbeatRef = useRef(flushHeartbeat);
  useEffect(() => {
    flushHeartbeatRef.current = flushHeartbeat;
  }, [flushHeartbeat]);

  const handleBeforeLeave = useCallback(() => {
    flushHeartbeatRef.current(true);
  }, []);

  const exitGuard = useExitWatchGuard({
    enabled: Boolean(playback?.video) && !loading && !error,
    onBeforeLeave: handleBeforeLeave,
  });

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flushHeartbeatRef.current(true);
    };
    const onPageHide = () => flushHeartbeatRef.current(true);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      flushHeartbeatRef.current(true);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, []);

  useEffect(() => {
    if (!reportOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setReportOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [reportOpen]);

  const handleReaction = useCallback(
    async (action: "like" | "dislike" | "favorite") => {
      if (!slug) return;
      try {
        const res = await toggleAdultReaction(slug, action);
        if (typeof res.liked === "boolean") setLiked(res.liked);
        if (typeof res.disliked === "boolean") setDisliked(res.disliked);
        if (typeof res.favorited === "boolean") setFavorited(res.favorited);
        if (typeof res.likeCount === "number") setLikeCount(res.likeCount);
        if (typeof res.dislikeCount === "number") setDislikeCount(res.dislikeCount);
      } catch {
        // Bo qua loi reaction tam thoi.
      }
    },
    [slug],
  );

  const handlePostComment = useCallback(
    async (event: FormEvent) => {
      event.preventDefault();
      if (!slug || !commentText.trim() || commentBusy) return;
      setCommentBusy(true);
      try {
        const created = await postAdultComment(slug, commentText.trim());
        setComments((prev) => [created, ...prev]);
        setCommentText("");
      } catch {
        // Bo qua loi gui binh luan.
      } finally {
        setCommentBusy(false);
      }
    },
    [commentBusy, commentText, slug],
  );

  const reportVideoId = playback?.video?.id;
  const handleSubmitReport = useCallback(
    async (event: FormEvent) => {
      event.preventDefault();
      if (!reportVideoId || reportBusy) return;
      setReportBusy(true);
      try {
        await submitAdultReport({
          targetType: "video",
          targetId: String(reportVideoId),
          reasonCode: reportReason,
          detail: reportDetail.trim() || "Báo cáo từ trang xem video 18+",
        });
        setReportNotice("Đã gửi báo cáo tới bộ phận kiểm duyệt 18+.");
        setReportDetail("");
        setReportOpen(false);
      } catch (err) {
        setReportNotice(err instanceof AdultApiError ? err.message : "Không gửi được báo cáo.");
      } finally {
        setReportBusy(false);
      }
    },
    [reportBusy, reportDetail, reportReason, reportVideoId],
  );

  const episodes = playback?.video?.episodes ?? [];
  const activeEpisodeSlug = epParam || playback?.currentEpisodeSlug || episodes[0]?.slug || "";
  const activeEpisode = episodes.find((ep) => ep.slug === activeEpisodeSlug);

  const handleSelectEpisode = useCallback(
    (epSlug: string) => {
      if (!slug || !epSlug || epSlug === activeEpisodeSlug) return;
      setEpisodeSwitching(true);
      router.replace(
        `/phim18/xem/${encodeURIComponent(slug)}?ep=${encodeURIComponent(epSlug)}`,
        { scroll: false },
      );
    },
    [activeEpisodeSlug, router, slug],
  );

  if (loading) {
    return <AdultWatchPageSkeleton />;
  }

  if (error || !playback?.video) {
    if (errorCode === "AGE_18_REQUIRED") {
      return (
        <div className="mx-auto max-w-lg rounded-2xl border border-amber-500/40 bg-surface p-6 text-center shadow-2xl shadow-black/40">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl border border-amber-500/40 bg-amber-500/15 text-amber-400">
            <Lock className="size-6" />
          </span>
          <h1 className="mt-4 text-base font-bold text-fg">
            Video riêng tư · Yêu cầu tài khoản đủ 18 tuổi
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            {error || "Video này chỉ cho phép thành viên đã đăng nhập và cập nhật ngày sinh đủ 18 tuổi xem."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <Link
              href="/phim18/tai-khoan"
              className="inline-flex h-10 items-center rounded-full bg-brand px-5 text-xs font-bold text-brand-fg transition-[transform,filter] duration-150 ease-[var(--ease-out)] hover:brightness-110 active:scale-[0.96] motion-reduce:transition-none"
            >
              Xác minh độ tuổi &gt;= 18 ngay
            </Link>
            <Link
              href="/phim18"
              className="inline-flex h-10 items-center rounded-full border border-border bg-chip px-4 text-xs font-semibold text-fg transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-chip-hover active:scale-[0.96] motion-reduce:transition-none"
            >
              Về trang chủ 18+
            </Link>
          </div>
        </div>
      );
    }
    if (seoFallback) {
      return (
        <article className="mx-auto max-w-2xl space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-xl shadow-black/25">
          <span className="inline-flex rounded-full border border-red-500/35 bg-red-500/15 px-2.5 py-0.5 text-[11px] font-bold text-red-400">
            18+ · {seoFallback.type === "HENTAI" ? "Hentai" : seoFallback.type === "REELS" ? "Reels" : "VuaPhimX"}
          </span>
          <h1 className="text-xl font-bold text-fg">{seoFallback.title}</h1>
          {seoFallback.description && (
            <p className="text-sm leading-relaxed text-muted">{seoFallback.description}</p>
          )}
          {seoFallback.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {seoFallback.tags.map((tag) => (
                <span key={tag} className="rounded-full border border-border bg-chip px-2.5 py-0.5 text-[11px] text-muted">
                  #{tag}
                </span>
              ))}
            </div>
          )}
          <div className="pt-2">
            <Link
              href={`/login?next=${encodeURIComponent(`/phim18/xem/${seoFallback.slug}`)}`}
              className="inline-flex h-10 items-center rounded-full bg-brand px-5 text-xs font-bold text-brand-fg transition-[transform,filter] duration-150 ease-[var(--ease-out)] hover:brightness-110 active:scale-[0.96] motion-reduce:transition-none"
            >
              Đăng nhập &amp; xác nhận đủ 18 tuổi để xem phim
            </Link>
          </div>
        </article>
      );
    }
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-red-500/35 bg-surface p-6 text-center shadow-xl shadow-black/25">
        <h1 className="text-base font-bold text-fg">Không phát được video</h1>
        <p className="mt-2 text-xs text-red-400">{error || "Video không tồn tại hoặc đã bị ẩn."}</p>
        <Link
          href="/phim18"
          className="mt-4 inline-flex h-9 items-center rounded-full bg-brand px-4 text-xs font-bold text-brand-fg transition-[transform,filter] duration-150 ease-[var(--ease-out)] hover:brightness-110 active:scale-[0.96] motion-reduce:transition-none"
        >
          Về trang chủ 18+
        </Link>
      </div>
    );
  }

  const video = playback.video;
  const videoBadgeMeta = video as typeof video & {
    uploaderVipActive?: boolean;
    uploaderCommunityRole?: string | null;
    vipActive?: boolean;
    communityRole?: string | null;
  };
  const uploaderVipActive = videoBadgeMeta.uploaderVipActive ?? videoBadgeMeta.vipActive;
  const uploaderCommunityRole =
    videoBadgeMeta.uploaderCommunityRole ?? videoBadgeMeta.communityRole;
  const uploaderFrameBadge = resolveAvatarBadge({
    vipActive: uploaderVipActive,
    communityRole: uploaderCommunityRole,
  });
  const tierClass = resolveNameTierClass(video.uploaderNameTier);
  const tierBadge = resolveRankBadgeLabel(video.uploaderNameTier);
  const uploaderChannelKey = video.uploaderHandle?.trim() || video.uploaderUserId?.trim() || "";
  const uploaderHandle = video.uploaderHandle?.trim() || "";
  const uploaderDisplayName =
    video.uploaderName?.trim() || (uploaderHandle ? `@${uploaderHandle}` : "Thành viên");
  const relatedVideos = playback.related ?? [];

  return (
    <div className="mx-auto max-w-[1440px]">
      {/* Bo cuc PC 2 cot dong bo voi trang xem phim chinh */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        {/* Cot trai: Player + tap + thong tin kenh & hanh dong + mo ta + binh luan */}
        <div className="min-w-0 space-y-5">
          <div className="relative aspect-video max-h-[72vh] w-full overflow-hidden rounded-2xl border border-border bg-black shadow-2xl shadow-black/40">
            <video
              ref={videoElRef}
              controls
              playsInline
              poster={video.posterUrl || video.thumbUrl || undefined}
              onTimeUpdate={() => flushHeartbeat(false)}
              onPause={() => flushHeartbeat(true)}
              className="h-full w-full bg-black object-contain"
            />
          </div>

          {episodes.length > 1 && (
            <section
              aria-label="Danh sách tập"
              className="rounded-2xl border border-border bg-surface/75 p-4"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Danh sách tập ({episodes.length})
                </h2>
                {activeEpisode?.name && (
                  <span className="text-xs font-semibold text-brand">
                    Đang phát: {activeEpisode.name}
                  </span>
                )}
              </div>
              <div className="grid max-h-[260px] grid-cols-3 gap-2 overflow-y-auto pr-0.5 sm:grid-cols-6 md:grid-cols-8">
                {episodes.map((ep, idx) => {
                  const isActive = ep.slug === activeEpisodeSlug;
                  const label = ep.name?.trim() || `Tập ${String(idx + 1).padStart(2, "0")}`;
                  return (
                    <button
                      key={ep.slug}
                      type="button"
                      disabled={episodeSwitching && !isActive}
                      aria-pressed={isActive}
                      onClick={() => handleSelectEpisode(ep.slug)}
                      className={`h-9 cursor-pointer truncate rounded-lg border px-2.5 text-xs tabular-nums transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.96] motion-reduce:transition-none ${
                        isActive
                          ? "active-border-beam border-brand/70 bg-brand font-bold text-brand-fg"
                          : "border-border bg-chip font-medium text-fg hover:border-brand/50 hover:bg-chip-hover"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Tieu de, kenh dang tai & hang nut hanh dong dong bo */}
          <section className="space-y-4 rounded-2xl border border-border bg-surface/75 p-4 sm:p-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex h-5 shrink-0 items-center rounded-md border border-red-500/35 bg-red-500/15 px-1.5 text-[10px] font-bold uppercase tracking-wider text-red-400">
                  18+
                </span>
                <span className="text-xs text-muted tabular-nums">
                  {(video.viewCount ?? 0).toLocaleString("vi-VN")} lượt xem
                </span>
                {video.durationSec > 0 && (
                  <span className="text-xs text-muted tabular-nums">
                    · {formatDurationClock(video.durationSec)}
                  </span>
                )}
              </div>
              <h1 className="text-lg font-bold leading-snug tracking-tight text-fg sm:text-xl">
                {video.title}
              </h1>
            </div>

            {/* Hang kenh dang tai + nut Dang ky kenh can doi */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              {uploaderChannelKey ? (
                <UserActionPopover
                  adultMode
                  userId={video.uploaderUserId}
                  handle={video.uploaderHandle}
                  displayName={uploaderDisplayName}
                  avatarUrl={rewriteAdultProxyUrl(video.uploaderAvatarUrl) || null}
                  vipActive={uploaderVipActive}
                  communityRole={uploaderCommunityRole}
                  triggerClassName="group inline-flex min-w-0 items-center gap-2.5 rounded-xl transition-opacity duration-150 hover:opacity-90"
                >
                  <AvatarWithFrame
                    src={rewriteAdultProxyUrl(video.uploaderAvatarUrl) || null}
                    alt={uploaderDisplayName}
                    fallbackText={uploaderDisplayName}
                    badge={uploaderFrameBadge}
                    containWings
                    size={38}
                  />
                  <span className="min-w-0 leading-tight">
                    <span className="flex items-center gap-1">
                      <span
                        className={`truncate text-sm group-hover:underline ${
                          tierClass || "font-semibold text-fg"
                        }`}
                      >
                        {uploaderDisplayName}
                      </span>
                      {video.trustedUploader === true && (
                        <BadgeCheck
                          className="size-4 shrink-0 text-brand"
                          aria-label="Đã xác thực"
                        />
                      )}
                      {tierBadge && (
                        <span className="shrink-0 text-[10px] font-bold text-muted">
                          · {tierBadge}
                        </span>
                      )}
                    </span>
                    {uploaderHandle && (
                      <span className="block truncate text-[11px] text-muted">
                        @{uploaderHandle}
                      </span>
                    )}
                  </span>
                </UserActionPopover>
              ) : (
                <div className="inline-flex min-w-0 items-center gap-2.5">
                  <AvatarWithFrame
                    src={rewriteAdultProxyUrl(video.uploaderAvatarUrl) || null}
                    alt={uploaderDisplayName}
                    fallbackText={uploaderDisplayName}
                    badge={uploaderFrameBadge}
                    containWings
                    size={38}
                  />
                  <span className="flex min-w-0 items-center gap-1">
                    <span className={`truncate text-sm ${tierClass || "font-semibold text-fg"}`}>
                      {uploaderDisplayName}
                    </span>
                    {video.trustedUploader === true && (
                      <BadgeCheck
                        className="size-4 shrink-0 text-brand"
                        aria-label="Đã xác thực"
                      />
                    )}
                    {tierBadge && (
                      <span className="shrink-0 text-[10px] font-bold text-muted">
                        · {tierBadge}
                      </span>
                    )}
                  </span>
                </div>
              )}

              {uploaderChannelKey && (
                <button
                  type="button"
                  disabled={subBusy}
                  onClick={() => {
                    if (!uploaderChannelKey || subBusy) return;
                    setSubBusy(true);
                    void toggleAdultChannelSubscribe(uploaderChannelKey, !subscribed)
                      .then((res) => setSubscribed(res.subscribed))
                      .catch(() => undefined)
                      .finally(() => setSubBusy(false));
                  }}
                  className={`inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 self-start whitespace-nowrap rounded-full border px-4 text-xs font-semibold transition-[transform,background-color,border-color,color,filter] duration-150 ease-[var(--ease-out)] active:scale-[0.96] disabled:opacity-60 motion-reduce:transition-none sm:self-auto ${
                    subscribed
                      ? "border-emerald-500/45 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/20"
                      : "border-brand/70 bg-brand text-brand-fg hover:brightness-110"
                  }`}
                >
                  {subscribed ? <UserCheck className="size-3.5" /> : <UserPlus className="size-3.5" />}
                  <span>{subscribed ? "Đã đăng ký" : "Đăng ký kênh"}</span>
                </button>
              )}
            </div>

            {/* Hang 5 nut thao tac dong deu chieu cao & bo goc */}
            <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-3.5">
              <button
                type="button"
                aria-pressed={liked}
                onClick={() => void handleReaction("like")}
                className={`${ACTION_PILL_BASE} ${
                  liked ? "border-brand/60 bg-brand/15 text-brand" : ACTION_PILL_IDLE
                }`}
              >
                <ThumbsUp className={`size-3.5 ${liked ? "fill-current" : ""}`} />
                <span>Thích</span>
                <span className="tabular-nums opacity-85">{likeCount}</span>
              </button>

              <button
                type="button"
                aria-pressed={disliked}
                onClick={() => void handleReaction("dislike")}
                className={`${ACTION_PILL_BASE} ${
                  disliked ? "border-fg/35 bg-surface-strong text-fg" : ACTION_PILL_IDLE
                }`}
              >
                <ThumbsDown className={`size-3.5 ${disliked ? "fill-current" : ""}`} />
                <span>Không thích</span>
                <span className="tabular-nums opacity-85">{dislikeCount}</span>
              </button>

              <button
                type="button"
                aria-pressed={favorited}
                onClick={() => void handleReaction("favorite")}
                className={`${ACTION_PILL_BASE} ${
                  favorited ? "border-brand/60 bg-brand/15 text-brand" : ACTION_PILL_IDLE
                }`}
              >
                <Bookmark className={`size-3.5 ${favorited ? "fill-current" : ""}`} />
                <span>{favorited ? "Đã lưu" : "Lưu"}</span>
              </button>

              <Link
                href={`/phim18/xem-chung?video=${encodeURIComponent(video.slug)}`}
                className={`${ACTION_PILL_BASE} border-brand/35 bg-brand/10 text-brand hover:bg-brand/20`}
              >
                <Video className="size-3.5" />
                <span>Xem chung</span>
              </Link>

              <button
                type="button"
                onClick={() => setReportOpen(true)}
                className={`${ACTION_PILL_BASE} border-border bg-chip text-muted hover:border-red-500/45 hover:bg-red-500/10 hover:text-red-400`}
              >
                <Flag className="size-3.5" />
                <span>Báo cáo</span>
              </button>
            </div>

            {reportNotice && (
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs text-fg">
                {reportNotice}
              </div>
            )}

            {video.description && (
              <p className="whitespace-pre-line border-t border-border/70 pt-3.5 text-xs leading-relaxed text-muted sm:text-[13px]">
                {video.description}
              </p>
            )}
          </section>

          <PlacementSlot placement="watch_below_player" />

          {/* Binh luan */}
          <section className="space-y-4 rounded-2xl border border-border bg-surface/75 p-4 sm:p-5">
            <h2 className="text-sm font-bold text-fg">
              Bình luận <span className="font-medium text-muted tabular-nums">({comments.length})</span>
            </h2>
            <form onSubmit={handlePostComment} className="flex gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Chia sẻ cảm nhận của bạn..."
                className="h-10 min-w-0 flex-1 rounded-full border border-border bg-canvas px-4 text-xs text-fg placeholder:text-muted outline-none transition-colors duration-150 focus:border-brand sm:text-[13px]"
              />
              <button
                type="submit"
                disabled={commentBusy || !commentText.trim()}
                className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-brand px-4 text-xs font-bold text-brand-fg transition-[transform,filter,opacity] duration-150 ease-[var(--ease-out)] hover:brightness-110 active:scale-[0.96] disabled:opacity-50 motion-reduce:transition-none"
              >
                <Send className="size-3.5" />
                <span>Gửi</span>
              </button>
            </form>

            {comments.length === 0 ? (
              <p className="text-xs text-muted">Chưa có bình luận nào.</p>
            ) : (
              <div className="space-y-2.5">
                {comments.map((cmt) => {
                  const cmtAvatarUrl = rewriteAdultProxyUrl(cmt.avatarUrl) || null;
                  const cmtBadgeMeta = cmt as typeof cmt & {
                    vipActive?: boolean;
                    communityRole?: string | null;
                  };
                  return (
                    <div
                      key={String(cmt.id)}
                      className="rounded-xl border border-border bg-canvas/55 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <UserActionPopover
                          adultMode
                          userId={cmt.userId}
                          handle={cmt.userHandle}
                          displayName={cmt.userName}
                          avatarUrl={cmtAvatarUrl}
                          vipActive={cmtBadgeMeta.vipActive}
                          communityRole={cmtBadgeMeta.communityRole}
                          triggerClassName="inline-flex min-w-0 items-center gap-2 rounded-full transition-opacity duration-150 hover:opacity-90"
                        >
                          <AvatarWithFrame
                            src={cmtAvatarUrl}
                            alt={cmt.userName}
                            fallbackText={cmt.userName}
                            badge={resolveAvatarBadge({
                              vipActive: cmtBadgeMeta.vipActive,
                              communityRole: cmtBadgeMeta.communityRole,
                            })}
                            containWings
                            size={26}
                          />
                          <span
                            className={`truncate text-xs ${
                              resolveNameTierClass(cmt.nameTier) || "font-semibold text-fg"
                            }`}
                          >
                            {cmt.userName}
                          </span>
                        </UserActionPopover>
                        <span className="shrink-0 text-[10px] text-muted tabular-nums">
                          {new Date(cmt.createdAt).toLocaleDateString("vi-VN")}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-fg/85">{cmt.content}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Cot phai: Video de xuat lien quan */}
        <aside className="min-w-0 space-y-3 lg:sticky lg:top-20">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-fg">Đề xuất liên quan</h2>
            {relatedVideos.length > 0 && (
              <span className="text-xs text-muted tabular-nums">{relatedVideos.length} video</span>
            )}
          </div>
          {relatedVideos.length === 0 ? (
            <div className="rounded-xl border border-border bg-surface/60 px-4 py-6 text-center text-xs text-muted">
              Chưa có video đề xuất.
            </div>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2 lg:max-h-[calc(100vh-7.5rem)] lg:grid-cols-1 lg:overflow-y-auto lg:pr-1">
              {relatedVideos.map((item) => (
                <AdultRelatedVideoCard key={String(item.id)} video={item} />
              ))}
            </div>
          )}
        </aside>
      </div>

      <ExitWatchModal
        open={exitGuard.promptOpen}
        onStay={exitGuard.stay}
        onLeave={exitGuard.confirmLeave}
      />

      {/* Modal bao cao vi pham */}
      {reportOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="adult-report-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <button
            type="button"
            aria-label="Đóng hộp thoại báo cáo"
            onClick={() => setReportOpen(false)}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity duration-150 ease-[var(--ease-out)] motion-reduce:transition-none"
          />
          <form
            onSubmit={handleSubmitReport}
            className="motion-modal-in relative z-10 w-full max-w-md space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-2xl shadow-black/50"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 id="adult-report-title" className="text-sm font-bold text-fg">
                Báo cáo vi phạm{" "}
                <span className="ml-1 inline-flex rounded border border-red-500/35 bg-red-500/15 px-1.5 py-0.5 text-[10px] font-bold text-red-400">
                  18+
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="cursor-pointer rounded-full px-2.5 py-1 text-xs font-medium text-muted transition-colors duration-150 hover:bg-chip-hover hover:text-fg"
              >
                Đóng
              </button>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-fg/90">Lý do</label>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="h-10 w-full rounded-xl border border-border bg-canvas px-3 text-xs text-fg outline-none transition-colors duration-150 focus:border-brand"
              >
                {REPORT_REASONS.map((r) => (
                  <option key={r.code} value={r.code}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-fg/90">
                Mô tả chi tiết
              </label>
              <textarea
                rows={3}
                value={reportDetail}
                onChange={(e) => setReportDetail(e.target.value)}
                placeholder="Cung cấp thêm thông tin để kiểm duyệt viên xử lý nhanh..."
                className="w-full rounded-xl border border-border bg-canvas p-3 text-xs text-fg placeholder:text-muted outline-none transition-colors duration-150 focus:border-brand"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="h-9 cursor-pointer rounded-full border border-border bg-chip px-4 text-xs font-semibold text-fg transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-chip-hover active:scale-[0.96] motion-reduce:transition-none"
              >
                Huỷ
              </button>
              <button
                type="submit"
                disabled={reportBusy}
                className="h-9 cursor-pointer rounded-full bg-red-600 px-4 text-xs font-semibold text-white transition-[transform,background-color,opacity] duration-150 ease-[var(--ease-out)] hover:bg-red-500 active:scale-[0.96] disabled:opacity-50 motion-reduce:transition-none"
              >
                {reportBusy ? "Đang gửi..." : "Gửi báo cáo"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}