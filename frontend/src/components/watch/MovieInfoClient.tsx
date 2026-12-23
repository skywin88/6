"use client";

import { ArrowUpDown, Loader2, MessageSquare, Share2, Star, Tv } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";

import { PlacementSlot } from "@/components/ads/PlacementSlot";
import { useSiteRuntime } from "@/components/ads/SiteRuntimeProvider";
import { SaveButton } from "@/components/library/SaveButton";
import { Thumb } from "@/components/movie/Thumb";
import { CreateRoomModal } from "@/components/room/CreateRoomModal";
import { CheckIcon, PlayIcon, ThinWatchTogetherIcon } from "@/components/ui/icons";
import { MovieRatingWidget } from "@/components/watch/CommunityWidgets";
import { MovieComments } from "@/components/watch/MovieComments";
import { MovieGallery, type GalleryImage } from "@/components/watch/MovieGallery";
import {
  getBestMovieImage,
  getFallbackMovieImage,
  ratingLabel,
  statusLabel,
  stripHtml,
} from "@/lib/format";
import { useWatchHistory } from "@/lib/library";
import {
  episodeSlugOf,
  movieInfoHref,
  neutralServerLabel,
  watchEpisodeHref,
} from "@/lib/movie-routes";
import { pickPreferredServerIndex } from "@/lib/stream";
import type { MovieDetail } from "@/lib/types";

type RoPhimTabId = "episodes" | "gallery" | "cast" | "related";

interface MovieInfoClientProps {
  movie: MovieDetail;
  backdropUrl?: string | null;
  tmdbImages?: GalleryImage[];
  cast?: ReactNode;
  related?: ReactNode;
}

const BACKDROP_VERTICAL_VEIL_STYLE: CSSProperties = {
  background:
    "linear-gradient(to bottom, color-mix(in srgb, var(--canvas) 42%, transparent) 0%, transparent 18%, transparent 62%, color-mix(in srgb, var(--canvas) 52%, transparent) 84%, var(--canvas) 100%)",
};

const BACKDROP_HORIZONTAL_VEIL_STYLE: CSSProperties = {
  background:
    "linear-gradient(to right, var(--canvas) 0%, color-mix(in srgb, var(--canvas) 28%, transparent) 12%, transparent 30%, transparent 70%, color-mix(in srgb, var(--canvas) 28%, transparent) 88%, var(--canvas) 100%)",
};

const BACKDROP_VIGNETTE_STYLE: CSSProperties = {
  background:
    "radial-gradient(ellipse 95% 88% at 50% 34%, transparent 56%, color-mix(in srgb, var(--canvas) 34%, transparent) 100%)",
};

const ACTION_ITEM_CLASS =
  "group inline-flex min-w-[58px] shrink-0 flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-1 text-fg/90 transition-[transform,color] duration-150 ease-[var(--ease-out)] hover:text-brand active:scale-[0.96] motion-reduce:transition-none";

const ACTION_ICON_RING_CLASS =
  "grid size-10 place-items-center rounded-full border border-border bg-chip text-fg transition-[border-color,background-color,color] duration-150 ease-[var(--ease-out)] group-hover:border-brand/50 group-hover:bg-chip-hover group-hover:text-brand";

function MetaRow({
  label,
  value,
  pill = false,
}: {
  label: string;
  value: string | null | undefined;
  pill?: boolean;
}) {
  if (!value) return null;
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="shrink-0 pt-0.5 text-muted">{label}</dt>
      <dd className="min-w-0 text-right font-medium text-fg">
        {pill ? (
          <span className="inline-flex rounded-full border border-border/80 bg-chip px-2.5 py-0.5 text-[11px] font-medium text-fg">
            {value}
          </span>
        ) : (
          value
        )}
      </dd>
    </div>
  );
}

/** Trang thong tin phim (/phim/[slug]) phong cach RoPhim: backdrop full-bleed, the noi 2 cot, action bar vang am va tab gach chan. */
export function MovieInfoClient({
  movie,
  backdropUrl = null,
  tmdbImages,
  cast,
  related,
}: MovieInfoClientProps) {
  const router = useRouter();
  const { movieOverrides } = useSiteRuntime();
  const movieOverride = movieOverrides[`${movie.provider}:${movie.slug}`];
  const displayMovieName = movieOverride?.customTitle?.trim() || movie.name;
  const customPoster = movieOverride?.customPoster?.trim() || null;

  const servers = useMemo(
    () => movie.servers.filter((server) => server.episodes.length > 0),
    [movie.servers],
  );
  const defaultServerIndex = useMemo(
    () => pickPreferredServerIndex(servers, movie.provider),
    [servers, movie.provider],
  );
  const { entryFor } = useWatchHistory();
  const saved = entryFor(movie.slug, movie.provider);

  const [pickedServer, setPickedServer] = useState<number | null>(null);
  const [newestFirst, setNewestFirst] = useState(false);
  const [activeTab, setActiveTab] = useState<RoPhimTabId>("episodes");
  const [descExpanded, setDescExpanded] = useState(false);
  const [createRoomOpen, setCreateRoomOpen] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const shareTimerRef = useRef<number | null>(null);
  const tabListRef = useRef<HTMLDivElement>(null);
  const tabIndicatorRef = useRef<HTMLSpanElement>(null);
  const tabButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(
    () => () => {
      if (shareTimerRef.current) window.clearTimeout(shareTimerRef.current);
    },
    [],
  );

  const activeServerIndex = useMemo(() => {
    if (pickedServer !== null && servers[pickedServer]) return pickedServer;
    if (saved && servers[saved.serverIndex]) return saved.serverIndex;
    return defaultServerIndex;
  }, [pickedServer, servers, saved, defaultServerIndex]);
  const activeServer = servers[activeServerIndex];
  const displayedEpisodes = useMemo(() => {
    const eps = activeServer?.episodes ?? [];
    const mapped = eps.map((episode, originalIndex) => ({ episode, originalIndex }));
    return newestFirst ? [...mapped].reverse() : mapped;
  }, [activeServer?.episodes, newestFirst]);

  const resumeTarget = useMemo(() => {
    if (servers.length === 0) return null;
    if (saved) {
      const srvIdx = servers[saved.serverIndex] ? saved.serverIndex : defaultServerIndex;
      const eps = servers[srvIdx]?.episodes ?? [];
      const epIdx = eps[saved.episodeIndex] ? saved.episodeIndex : 0;
      const ep = eps[epIdx];
      if (ep) return { serverIndex: srvIdx, episodeIndex: epIdx, episode: ep, resuming: true };
    }
    const ep = servers[defaultServerIndex]?.episodes[0];
    return ep ? { serverIndex: defaultServerIndex, episodeIndex: 0, episode: ep, resuming: false } : null;
  }, [servers, saved, defaultServerIndex]);

  const watchNowHref = useMemo(() => {
    if (!resumeTarget) return null;
    return watchEpisodeHref({
      slug: movie.slug,
      episodeSlug: episodeSlugOf(resumeTarget.episode, resumeTarget.episodeIndex),
      provider: movie.provider,
      serverIndex: resumeTarget.serverIndex,
    });
  }, [resumeTarget, movie.slug, movie.provider]);

  const heroBackdrop = useMemo(
    () => customPoster || backdropUrl || getBestMovieImage(movie, "landscape"),
    [customPoster, backdropUrl, movie],
  );
  const landscapeFallback = useMemo(() => getFallbackMovieImage(movie, "landscape"), [movie]);
  const portraitSrc = useMemo(
    () => customPoster || getBestMovieImage(movie, "portrait"),
    [customPoster, movie],
  );
  const portraitFallback = useMemo(() => getFallbackMovieImage(movie, "portrait"), [movie]);

  const tmdbScore = useMemo(() => ratingLabel("TMDB", movie.tmdb), [movie.tmdb]);
  const imdbScore = useMemo(() => ratingLabel("IMDb", movie.imdb), [movie.imdb]);
  const primaryScore = useMemo(() => {
    const raw = movie.tmdb?.voteAverage ?? movie.imdb?.voteAverage ?? 0;
    return raw > 0 ? raw.toFixed(1) : null;
  }, [movie.tmdb?.voteAverage, movie.imdb?.voteAverage]);

  const statusText = statusLabel(movie.status);
  const episodeCountText =
    movie.episodeCurrent && movie.episodeTotal
      ? `${movie.episodeCurrent} / ${movie.episodeTotal}`
      : (movie.episodeCurrent ?? movie.episodeTotal);
  const rowOneStatusPill =
    movie.episodeCurrent?.trim() || (movie.tmdb?.season ? `Phần ${movie.tmdb.season}` : null);
  const { isOngoing, ongoingLabel } = useMemo(() => {
    const statusNorm = movie.status?.trim().toLowerCase() ?? "";
    const epCurrentNorm = movie.episodeCurrent?.trim().toLowerCase() ?? "";
    const completed =
      statusNorm === "completed" ||
      statusNorm === "hoàn tất" ||
      epCurrentNorm.includes("hoàn tất") ||
      epCurrentNorm.includes("full");
    if (completed) {
      return { isOngoing: false, ongoingLabel: "" };
    }
    const ongoing =
      statusNorm === "ongoing" ||
      statusNorm === "trailer" ||
      epCurrentNorm.includes("tập") ||
      Boolean(statusNorm && statusNorm !== "completed");
    if (!ongoing) {
      return { isOngoing: false, ongoingLabel: "" };
    }
    const label =
      statusNorm === "trailer"
        ? "Sắp chiếu"
        : episodeCountText
          ? `Đang chiếu: ${episodeCountText}`
          : (statusText ?? "Đang cập nhật");
    return { isOngoing: true, ongoingLabel: label };
  }, [movie.status, movie.episodeCurrent, episodeCountText, statusText]);

  const galleryImages = useMemo<GalleryImage[]>(() => {
    if (tmdbImages?.length) return tmdbImages;
    const seen = new Set<string>();
    return [backdropUrl, movie.thumbUrl, movie.posterUrl].flatMap((raw, idx) => {
      const url = raw?.trim();
      if (!url || seen.has(url)) return [];
      seen.add(url);
      return [{ url, label: `${movie.name} — ${["Ảnh nền", "Ảnh ngang", "Poster"][idx]}` }];
    });
  }, [tmdbImages, backdropUrl, movie.name, movie.thumbUrl, movie.posterUrl]);

  const tabs = useMemo<Array<{ id: RoPhimTabId; label: string; count?: number }>>(
    () => [
      { id: "episodes", label: "Tập phim", count: activeServer?.episodes.length || undefined },
      { id: "gallery", label: "Gallery", count: galleryImages.length || undefined },
      { id: "cast", label: "Diễn viên" },
      { id: "related", label: "Đề xuất" },
    ],
    [activeServer?.episodes.length, galleryImages.length],
  );

  const syncTabIndicator = useCallback(() => {
    const btn = tabButtonRefs.current[activeTab];
    const bar = tabIndicatorRef.current;
    if (!btn || !bar) return;
    bar.style.transform = `translate3d(${btn.offsetLeft}px, 0, 0) scaleX(${btn.offsetWidth})`;
  }, [activeTab]);

  useLayoutEffect(() => {
    syncTabIndicator();
  }, [syncTabIndicator, tabs]);

  useEffect(() => {
    const listEl = tabListRef.current;
    if (!listEl) return;
    const onResize = () => syncTabIndicator();
    window.addEventListener("resize", onResize);
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(onResize);
      observer.observe(listEl);
    }
    return () => {
      window.removeEventListener("resize", onResize);
      observer?.disconnect();
    };
  }, [syncTabIndicator]);

  const handleTabKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      const currentIdx = tabs.findIndex((item) => item.id === activeTab);
      if (currentIdx < 0) return;
      let nextIdx = -1;
      if (event.key === "ArrowRight") nextIdx = (currentIdx + 1) % tabs.length;
      else if (event.key === "ArrowLeft") nextIdx = (currentIdx - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") nextIdx = 0;
      else if (event.key === "End") nextIdx = tabs.length - 1;
      if (nextIdx < 0) return;
      event.preventDefault();
      const next = tabs[nextIdx];
      setActiveTab(next.id);
      const nextBtn = tabButtonRefs.current[next.id];
      nextBtn?.focus();
      nextBtn?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
    },
    [activeTab, tabs],
  );

  const scrollToComments = useCallback(() => {
    setActiveTab("episodes");
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.getElementById("movie-comments-section")?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    });
  }, []);

  const plainContent = useMemo(() => stripHtml(movie.content), [movie.content]);
  const isLongDescription = plainContent.length > 220;

  const openCreateRoom = useCallback(() => setCreateRoomOpen(true), []);
  const closeCreateRoom = useCallback(() => setCreateRoomOpen(false), []);
  const handleRoomCreated = useCallback(
    (roomId: string) => {
      setCreateRoomOpen(false);
      router.push(`/xem-chung/${roomId}`);
    },
    [router],
  );

  const handleShare = useCallback(() => {
    if (typeof window === "undefined" || !navigator.clipboard) return;
    const shareUrl = `${window.location.origin}${movieInfoHref(movie.slug, movie.provider)}`;
    void navigator.clipboard
      .writeText(shareUrl)
      .then(() => {
        setCopiedShare(true);
        if (shareTimerRef.current) window.clearTimeout(shareTimerRef.current);
        shareTimerRef.current = window.setTimeout(() => setCopiedShare(false), 2000);
      })
      .catch(() => undefined);
  }, [movie.slug, movie.provider]);

  const toggleEpisodeSort = useCallback(() => setNewestFirst((prev) => !prev), []);
  const ratingText = [tmdbScore, imdbScore].filter(Boolean).join(" · ") || null;
  const resumeLabel =
    resumeTarget?.resuming &&
    resumeTarget.episode.name &&
    (servers[resumeTarget.serverIndex]?.episodes.length ?? 0) > 1
      ? `Xem tiếp · ${resumeTarget.episode.name}`
      : "Xem Ngay";

  const actionBar = (
    <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-border/80 bg-canvas/45 p-3.5 backdrop-blur-[1px] sm:gap-4 sm:p-5 md:justify-start">
      {watchNowHref ? (
        <Link
          href={watchNowHref}
          data-tv-focus="true"
          className="inline-flex h-12 w-full max-w-[280px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-brand px-7 text-sm font-bold text-brand-fg shadow-lg shadow-amber-500/20 transition-[transform,filter,box-shadow] duration-150 ease-[var(--ease-out)] hover:brightness-110 active:scale-[0.96] motion-reduce:transition-none sm:h-[52px] sm:w-auto sm:max-w-[240px]"
        >
          <PlayIcon width={18} height={18} className="shrink-0" />
          <span className="truncate">{resumeLabel}</span>
        </Link>
      ) : (
        <button
          type="button"
          disabled
          className="inline-flex h-12 w-full max-w-[280px] shrink-0 cursor-not-allowed items-center justify-center gap-2 whitespace-nowrap rounded-full border border-border bg-chip px-7 text-sm font-semibold text-muted opacity-70 sm:h-[52px] sm:w-auto sm:max-w-[240px]"
        >
          <PlayIcon width={18} height={18} className="shrink-0" />
          <span>Đang cập nhật</span>
        </button>
      )}

      <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2.5 md:justify-start">
        <div className="inline-flex min-w-[58px] shrink-0 flex-col items-center justify-center gap-1 px-1.5 py-1">
          <SaveButton
            movie={movie}
            variant="heart"
            className="size-10! border-border! bg-chip! text-fg! backdrop-blur-none! hover:border-rose-400/50! hover:bg-chip-hover! active:scale-[0.96]!"
          />
          <span className="text-[11px] font-medium leading-none text-muted">
            Yêu thích
          </span>
        </div>

        <button
          type="button"
          data-tv-focus="true"
          onClick={openCreateRoom}
          className={ACTION_ITEM_CLASS}
        >
          <span className={ACTION_ICON_RING_CLASS}>
            <ThinWatchTogetherIcon width={17} height={17} className="shrink-0 text-brand" />
          </span>
          <span className="text-[11px] font-medium leading-none text-muted group-hover:text-fg">
            Xem chung
          </span>
        </button>

        <button
          type="button"
          data-tv-focus="true"
          onClick={handleShare}
          className={ACTION_ITEM_CLASS}
        >
          <span className={ACTION_ICON_RING_CLASS}>
            {copiedShare ? (
              <CheckIcon width={17} height={17} className="shrink-0 text-brand" />
            ) : (
              <Share2 className="size-4 shrink-0" aria-hidden="true" />
            )}
          </span>
          <span className="text-[11px] font-medium leading-none text-muted group-hover:text-fg">
            {copiedShare ? "Đã chép" : "Chia sẻ"}
          </span>
        </button>

        <button
          type="button"
          data-tv-focus="true"
          onClick={scrollToComments}
          className={ACTION_ITEM_CLASS}
        >
          <span className={ACTION_ICON_RING_CLASS}>
            <MessageSquare className="size-4 shrink-0" aria-hidden="true" />
          </span>
          <span className="text-[11px] font-medium leading-none text-muted group-hover:text-fg">
            Bình luận
          </span>
        </button>
      </div>

      <button
        type="button"
        data-tv-focus="true"
        onClick={scrollToComments}
        aria-label="Đi tới đánh giá phim"
        className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-brand/40 bg-brand/15 px-3.5 text-xs font-bold text-brand transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-brand/25 active:scale-[0.96] motion-reduce:transition-none md:ml-auto"
      >
        <Star className="size-3.5 fill-current" aria-hidden="true" />
        <span className="tabular-nums">
          {primaryScore ? `${primaryScore} · Đánh giá` : "Đánh giá"}
        </span>
      </button>
    </div>
  );

  return (
    <div className="min-w-0 overflow-x-clip pb-14">
      {/* Anh nen full-bleed sang ro voi gradient nhe 4 canh hoa vao nen canvas */}
      <section className="relative h-[320px] w-full overflow-hidden bg-canvas sm:h-[400px] lg:h-[480px] xl:h-[520px]">
        {heroBackdrop && (
          <Thumb
            src={heroBackdrop}
            fallbackSrc={landscapeFallback}
            alt=""
            sizes="100vw"
            priority
            className="pointer-events-none object-cover object-center opacity-95"
          />
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={BACKDROP_VIGNETTE_STYLE}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={BACKDROP_HORIZONTAL_VEIL_STYLE}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={BACKDROP_VERTICAL_VEIL_STYLE}
        />
      </section>

      {/* The thong tin noi chong len canh duoi backdrop (bo backdrop-blur-md de nhe GPU) */}
      <div className="relative z-10 mx-auto -mt-24 max-w-[1440px] px-4 sm:-mt-32 sm:px-6 lg:px-10">
        <div className="seasonal-frost-panel overflow-hidden rounded-2xl border border-border bg-surface/95 shadow-2xl shadow-black/45 sm:rounded-3xl">
          <div className="grid grid-cols-1 md:grid-cols-[270px_minmax(0,1fr)] lg:grid-cols-[300px_minmax(0,1fr)]">
            {/* Cot trai: Poster + Tieu de + 2 hang badge + Pill cam + Tom tat + Thong so */}
            <aside className="flex flex-col border-b border-border p-5 md:border-b-0 md:border-r lg:p-6">
              <div className="mx-auto w-[156px] max-w-[260px] shrink-0 sm:w-[196px] md:mx-0 md:w-full">
                <div className="relative aspect-[2/3] w-full overflow-hidden rounded-2xl border border-white/10 bg-surface-strong/40 shadow-2xl shadow-black/50">
                  <Thumb
                    src={portraitSrc}
                    fallbackSrc={portraitFallback}
                    alt={displayMovieName}
                    sizes="(max-width: 768px) 196px, 260px"
                    objectPosition="top"
                    expectedAspect="portrait"
                    priority
                  />
                </div>
              </div>

              <div className="mt-4 min-w-0 text-center md:text-left">
                <h1 className="text-xl font-bold leading-snug tracking-tight text-fg sm:text-2xl">
                  {displayMovieName}
                </h1>
                {movie.originName && movie.originName !== displayMovieName && (
                  <p className="mt-1 text-xs italic text-brand sm:text-sm">{movie.originName}</p>
                )}

                {/* Hang 1 badge: chat luong, nam, so tap / mua, ngon ngu */}
                {(movie.quality || movie.year || rowOneStatusPill || movie.lang) && (
                  <ul className="mt-3 flex flex-wrap justify-center gap-1.5 md:justify-start">
                    {movie.quality && (
                      <li className="rounded-full bg-brand px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide text-brand-fg shadow-sm">
                        {movie.quality}
                      </li>
                    )}
                    {movie.year && (
                      <li className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#0f172a] tabular-nums shadow-sm">
                        {movie.year}
                      </li>
                    )}
                    {rowOneStatusPill && (
                      <li className="rounded-full border border-border bg-chip px-2.5 py-1 text-[11px] font-semibold text-fg">
                        {rowOneStatusPill}
                      </li>
                    )}
                    {movie.lang && (
                      <li className="rounded-full border border-border/80 bg-chip px-2.5 py-1 text-[11px] font-medium text-fg/90">
                        {movie.lang}
                      </li>
                    )}
                  </ul>
                )}

                {/* Hang 2 badge: the loai */}
                {movie.categories.length > 0 && (
                  <div className="mt-2 flex flex-wrap justify-center gap-1.5 md:justify-start">
                    {movie.categories.map((category, idx) => (
                      <Link
                        key={`${category.slug}-${idx}`}
                        href={`/the-loai/${category.slug}`}
                        className="rounded-full border border-border/70 bg-surface-strong/75 px-2.5 py-1 text-[11px] font-medium text-fg/90 transition-[transform,color,border-color] duration-150 ease-[var(--ease-out)] hover:border-brand/50 hover:text-brand active:scale-[0.96] motion-reduce:transition-none"
                      >
                        {category.name}
                      </Link>
                    ))}
                  </div>
                )}

                {/* Pill trang thai cam ho phach cho phim dang chieu / cap nhat */}
                {isOngoing && (
                  <div className="mt-3 flex justify-center md:justify-start">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ff8300]/25 bg-[#ff83001a] px-3.5 py-1.5 text-xs font-medium text-[#ff8300]">
                      <Loader2
                        className="size-3.5 shrink-0 animate-spin motion-reduce:animate-none"
                        aria-hidden="true"
                      />
                      <span>{ongoingLabel}</span>
                    </span>
                  </div>
                )}
              </div>

              {/* Mobile: dua Xem Ngay + 4 nut hanh dong len tren Gioi thieu va thong so */}
              <div className="mt-5 md:hidden">{actionBar}</div>

              <div className="mt-5 border-t border-border/80 pt-4 text-left">
                <h2 className="mb-1.5 text-xs font-bold uppercase tracking-wider text-fg">
                  Giới thiệu:
                </h2>
                {plainContent ? (
                  <>
                    <p
                      className={`text-xs leading-relaxed text-muted sm:text-[13px] ${
                        descExpanded ? "text-fg/85" : "line-clamp-3-desc"
                      }`}
                    >
                      {plainContent}
                    </p>
                    {isLongDescription && (
                      <button
                        type="button"
                        onClick={() => setDescExpanded((prev) => !prev)}
                        className="mt-1.5 text-xs font-semibold text-brand transition-colors hover:underline"
                      >
                        {descExpanded ? "Thu gọn" : "Xem thêm"}
                      </button>
                    )}
                  </>
                ) : (
                  <p className="text-xs text-muted">Hiện chưa có mô tả nội dung cho phim này.</p>
                )}
              </div>

              <dl className="mt-5 space-y-2.5 border-t border-border/80 pt-4 text-xs sm:text-[13px]">
                {movie.countries.length > 0 && (
                  <div className="flex items-start justify-between gap-3">
                    <dt className="shrink-0 pt-0.5 text-muted">Quốc gia</dt>
                    <dd className="flex flex-wrap justify-end gap-1 text-right text-fg">
                      {movie.countries.map((country, idx) => (
                        <Link
                          key={`${country.slug}-${idx}`}
                          href={`/quoc-gia/${country.slug}`}
                          className="rounded-full border border-border/80 bg-chip px-2.5 py-0.5 text-[11px] font-medium text-fg transition-[transform,border-color,color] duration-150 ease-[var(--ease-out)] hover:border-brand/50 hover:text-brand active:scale-[0.96] motion-reduce:transition-none"
                        >
                          {country.name}
                        </Link>
                      ))}
                    </dd>
                  </div>
                )}
                <MetaRow label="Số tập" value={episodeCountText} />
                <MetaRow label="Thời lượng" value={movie.time} pill />
                {movie.directors.length > 0 && (
                  <MetaRow label="Đạo diễn" value={movie.directors.join(", ")} />
                )}
                <MetaRow label="Đánh giá" value={ratingText} />
              </dl>
            </aside>

            {/* Cot phai: Thanh kinh hanh dong + Tab gach chan + Noi dung tab */}
            <div className="flex min-w-0 flex-col p-5 lg:p-7">
              {/* Desktop: thanh kinh sieu nhe (1px blur) giu CTA khoa chieu rong o man 1920px */}
              <div className="hidden md:block">{actionBar}</div>

              {/* Thanh tab gach chan vang */}
              <div
                ref={tabListRef}
                role="tablist"
                aria-label="Chi tiết phim"
                onKeyDown={handleTabKeyDown}
                className="no-scrollbar relative mt-6 flex items-center gap-6 overflow-x-auto border-b border-border"
              >
                {tabs.map((tab) => {
                  const selected = tab.id === activeTab;
                  return (
                    <button
                      key={tab.id}
                      ref={(el) => {
                        tabButtonRefs.current[tab.id] = el;
                      }}
                      type="button"
                      role="tab"
                      id={`detail-tab-${tab.id}`}
                      aria-selected={selected}
                      aria-controls={`detail-panel-${tab.id}`}
                      tabIndex={selected ? 0 : -1}
                      data-tv-focus="true"
                      onClick={() => {
                        setActiveTab(tab.id);
                        tabButtonRefs.current[tab.id]?.scrollIntoView({
                          block: "nearest",
                          inline: "nearest",
                          behavior: "smooth",
                        });
                      }}
                      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap pb-3 text-sm font-semibold transition-[transform,color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:outline-none focus-visible:text-brand motion-reduce:transition-none ${
                        selected ? "text-brand" : "text-muted hover:text-fg"
                      }`}
                    >
                      <span>{tab.label}</span>
                      {typeof tab.count === "number" && tab.count > 0 && (
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums ${
                            selected ? "bg-brand/20 text-brand" : "bg-chip text-muted"
                          }`}
                        >
                          {tab.count}
                        </span>
                      )}
                    </button>
                  );
                })}
                <span
                  ref={tabIndicatorRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0 left-0 h-[2.5px] w-px origin-left rounded-full bg-brand transition-transform duration-200 ease-[var(--ease-out)] motion-reduce:transition-none"
                />
              </div>

              {/* Noi dung tab */}
              <div
                role="tabpanel"
                id={`detail-panel-${activeTab}`}
                aria-labelledby={`detail-tab-${activeTab}`}
                className="min-w-0 flex-1 pt-6"
              >
                {activeTab === "episodes" && (
                  <div className="motion-fade-up space-y-6">
                    {servers.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-border bg-canvas/35 px-5 py-10 text-center text-sm text-muted">
                        Phim này hiện chưa có tập phim nào được cập nhật.
                      </div>
                    ) : (
                      <>
                        {/* Cac ban chieu */}
                        <div>
                          <h2 className="mb-3 text-base font-bold text-fg">Các bản chiếu</h2>
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                            {servers.map((server, index) => {
                              const selected = index === activeServerIndex;
                              const firstEp = server.episodes[0];
                              const serverWatchHref = firstEp
                                ? watchEpisodeHref({
                                    slug: movie.slug,
                                    episodeSlug: episodeSlugOf(firstEp, 0),
                                    provider: movie.provider,
                                    serverIndex: index,
                                  })
                                : null;
                              const serverLabel = neutralServerLabel(server.serverName, index);
                              return (
                                <div
                                  key={`${server.serverName}-${index}`}
                                  className={`group relative flex items-center gap-2.5 overflow-hidden rounded-xl border p-3 transition-[border-color,background-color,box-shadow] duration-150 ease-[var(--ease-out)] ${
                                    selected
                                      ? "active-border-beam border-brand/45 bg-brand/10"
                                      : "border-border bg-canvas/55 hover:border-brand/40 hover:bg-surface-hover/70"
                                  }`}
                                >
                                  <button
                                    type="button"
                                    data-tv-focus="true"
                                    onClick={() => setPickedServer(index)}
                                    aria-pressed={selected}
                                    className="flex min-w-0 flex-1 items-center gap-3 text-left transition-transform duration-150 ease-[var(--ease-out)] active:scale-[0.97] motion-reduce:transition-none"
                                  >
                                    <span
                                      className={`grid size-10 shrink-0 place-items-center rounded-lg border transition-colors ${
                                        selected
                                          ? "border-brand/40 bg-brand/15 text-brand"
                                          : "border-border bg-chip text-muted group-hover:text-fg"
                                      }`}
                                    >
                                      <Tv className="size-4" aria-hidden="true" />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                      <p
                                        className={`truncate text-sm font-bold ${
                                          selected ? "text-brand" : "text-fg"
                                        }`}
                                      >
                                        {serverLabel}
                                      </p>
                                      <span className="mt-1 inline-flex rounded-full border border-border/70 bg-chip px-2 py-0.5 text-[11px] font-semibold leading-none text-muted tabular-nums">
                                        {server.episodes.length} tập
                                      </span>
                                    </div>
                                  </button>
                                  {serverWatchHref && (
                                    <Link
                                      href={serverWatchHref}
                                      data-tv-focus="true"
                                      className="inline-flex h-8 shrink-0 items-center justify-center rounded-full bg-brand/95 px-3 text-xs font-bold text-brand-fg transition-[transform,filter] duration-150 ease-[var(--ease-out)] hover:brightness-110 active:scale-[0.96] motion-reduce:transition-none"
                                    >
                                      Xem ngay
                                    </Link>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Danh sach tap */}
                        <div>
                          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <h2 className="text-sm font-bold uppercase tracking-wider text-fg">
                                Danh sách tập
                                <span className="ml-2 text-xs font-medium normal-case tracking-normal text-muted tabular-nums">
                                  ({activeServer?.episodes.length ?? 0} tập)
                                </span>
                              </h2>
                              {servers.length > 1 && activeServer && (
                                <span className="rounded-full border border-brand/30 bg-brand/10 px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                                  {neutralServerLabel(activeServer.serverName, activeServerIndex)}
                                </span>
                              )}
                            </div>

                            {(activeServer?.episodes.length ?? 0) > 1 && (
                              <button
                                type="button"
                                data-tv-focus="true"
                                aria-pressed={newestFirst}
                                onClick={toggleEpisodeSort}
                                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-border bg-chip px-3 text-xs font-medium text-fg transition-[transform,border-color,color,background-color] duration-150 ease-[var(--ease-out)] hover:border-brand/60 hover:bg-chip-hover hover:text-brand active:scale-[0.96] motion-reduce:transition-none"
                              >
                                <ArrowUpDown className="size-3.5 shrink-0" aria-hidden="true" />
                                <span>{newestFirst ? "Mới nhất trước" : "Cũ nhất trước"}</span>
                              </button>
                            )}
                          </div>

                          <ul className="grid max-h-[420px] grid-cols-3 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-4 sm:gap-3 md:grid-cols-5 lg:grid-cols-6">
                            {displayedEpisodes.map(({ episode, originalIndex }) => {
                              const isWatching =
                                saved !== null &&
                                saved.serverIndex === activeServerIndex &&
                                saved.episodeIndex === originalIndex;
                              const href = watchEpisodeHref({
                                slug: movie.slug,
                                episodeSlug: episodeSlugOf(episode, originalIndex),
                                provider: movie.provider,
                                serverIndex: activeServerIndex,
                              });
                              return (
                                <li key={`${episode.slug ?? originalIndex}-${originalIndex}`}>
                                  <Link
                                    href={href}
                                    data-tv-focus="true"
                                    aria-current={isWatching ? "true" : undefined}
                                    className={`flex h-11 min-h-[44px] w-full items-center justify-start gap-2 rounded-lg border px-3 text-xs font-medium transition-[transform,border-color,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.96] motion-reduce:transition-none sm:h-12 ${
                                      isWatching
                                        ? "active-border-beam border-brand/70 bg-brand font-bold text-brand-fg shadow-sm shadow-amber-500/20"
                                        : "border-border bg-surface-hover/70 text-fg hover:border-brand/70 hover:text-brand"
                                    }`}
                                  >
                                    <PlayIcon
                                      width={12}
                                      height={12}
                                      className={`shrink-0 ${isWatching ? "opacity-100" : "opacity-60"}`}
                                    />
                                    <span className="truncate">
                                      {episode.name ?? `Tập ${originalIndex + 1}`}
                                    </span>
                                  </Link>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      </>
                    )}

                    <PlacementSlot placement="sidebar_banner" />

                    {/* Binh luan & Danh gia ngay ben duoi */}
                    <div id="movie-comments-section" className="scroll-mt-24 space-y-4 border-t border-border/80 pt-6">
                      <MovieRatingWidget
                        provider={movie.provider}
                        slug={movie.slug}
                        movieName={displayMovieName}
                      />
                      <MovieComments
                        movieProvider={movie.provider}
                        movieSlug={movie.slug}
                        movieName={displayMovieName}
                      />
                    </div>
                  </div>
                )}

                {activeTab === "gallery" && (
                  <div className="motion-fade-up">
                    <MovieGallery images={galleryImages} />
                  </div>
                )}

                {activeTab === "cast" && (
                  <div className="motion-fade-up">
                    {cast ? (
                      <div className="[&>section]:mt-0">{cast}</div>
                    ) : (
                      <p className="rounded-2xl border border-dashed border-border bg-canvas/35 px-5 py-10 text-center text-sm text-muted">
                        Chưa có thông tin diễn viên cho phim này.
                      </p>
                    )}
                  </div>
                )}

                {activeTab === "related" && (
                  <div className="motion-fade-up">
                    {related ? (
                      <div className="[&>section]:border-0 [&>section]:bg-transparent [&>section]:p-0">
                        {related}
                      </div>
                    ) : (
                      <p className="rounded-2xl border border-dashed border-border bg-canvas/35 px-5 py-10 text-center text-sm text-muted">
                        Chưa có phim đề xuất tương tự.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <CreateRoomModal
        open={createRoomOpen}
        movieSlug={movie.slug}
        provider={movie.provider}
        movieName={displayMovieName}
        posterUrl={movie.posterUrl ?? movie.thumbUrl}
        serverIndex={resumeTarget?.serverIndex ?? defaultServerIndex}
        episodeIndex={resumeTarget?.episodeIndex ?? 0}
        episodeName={resumeTarget?.episode.name ?? null}
        onClose={closeCreateRoom}
        onCreated={handleRoomCreated}
      />
    </div>
  );
}
