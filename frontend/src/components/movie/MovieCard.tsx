"use client";

import Link from "next/link";
import { memo, useCallback, useMemo, type FocusEvent, type ReactNode } from "react";

import { useOptionalSiteRuntime } from "@/components/ads/SiteRuntimeProvider";
import { SaveButton } from "@/components/library/SaveButton";
import { Thumb } from "@/components/movie/Thumb";
import { PlayIcon } from "@/components/ui/icons";
import {
  badgeLabel,
  getBestMovieImage,
  getFallbackMovieImage,
  relativeTime,
} from "@/lib/format";
import { movieInfoHref, watchEpisodeHref } from "@/lib/movie-routes";
import type { MovieSummary } from "@/lib/types";

export type MovieCardVariant = "landscape" | "portrait" | "featured-portrait" | "short";

interface MovieCardProps {
  movie: MovieSummary;
  /** Nguon dang xem, gan vao link de trang chi tiet doc dung nguon. */
  provider?: string;
  /** Uu tien tai anh cho vai card dau tien de cai thien LCP. */
  priority?: boolean;
  /** Dong phu thay cho dong thoi gian cap nhat, vi du "Dang xem tap 5". */
  footnote?: string;
  /** Nut phu hien o goc duoi the, vi du nut xoa khoi thu vien. */
  action?: ReactNode;
  /** Bien the khung hinh: ngang 16:9, doc 2:3, hoac doc noi bat co thu hang. */
  variant?: MovieCardVariant;
  /** Thu hang hien thi o goc duoi trai cho bien the featured-portrait. */
  rank?: number;
  /** Nhan de cu ngan o muc Top 10 (tooltip). */
  rankNote?: string | null;
  /** Phan tram tien do xem (1..99) de hien vong tron SVG goc tren phai. */
  progressPercent?: number | null;
  /** Mo thang trang xem tap dau tien thay vi trang gioi thieu (dung cho Phim Ngan). */
  directWatch?: boolean;
  /** Goi khi ca anh chinh va du phong deu loi de khoi phuc snapshot tu nguon. */
  onImageExhausted?: () => void;
}

const RING_RADIUS = 15;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const SIZES_BY_VARIANT: Record<MovieCardVariant, string> = {
  landscape: "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1536px) 33vw, 25vw",
  portrait: "(max-width: 640px) 45vw, (max-width: 1024px) 25vw, 185px",
  "featured-portrait": "(max-width: 640px) 55vw, (max-width: 1024px) 30vw, 240px",
  short: "(max-width: 640px) 45vw, (max-width: 1024px) 25vw, (max-width: 1536px) 20vw, 185px",
};

function resolveAudioKind(lang?: string): "sub" | "dub" | "voiceover" | null {
  const raw = (lang ?? "").trim().toLowerCase();
  if (!raw) return null;
  if (raw.includes("lồng tiếng") || raw.includes("long tieng")) return "dub";
  if (raw.includes("thuyết minh") || raw.includes("thuyet minh")) return "voiceover";
  if (raw.includes("vietsub") || raw.includes("phụ đề") || raw.includes("phu de")) return "sub";
  return null;
}

interface Top10Pill {
  key: string;
  label: string;
  className: string;
}

function buildTop10PastelPills(lang?: string | null, badge?: string | null): Top10Pill[] {
  const pills: Top10Pill[] = [];
  const rawLang = (lang ?? "").trim().toLowerCase();

  if (rawLang.includes("vietsub") || rawLang.includes("phụ đề") || rawLang.includes("phu de")) {
    pills.push({ key: "vs", label: "VS", className: "bg-[#A7F3D0] text-emerald-950" });
  }
  if (rawLang.includes("song ngữ") || rawLang.includes("song ngu")) {
    pills.push({ key: "sn", label: "SN", className: "bg-[#F5CAE3] text-pink-950" });
  } else if (rawLang.includes("lồng tiếng") || rawLang.includes("long tieng")) {
    pills.push({ key: "lt", label: "LT", className: "bg-[#F5CAE3] text-pink-950" });
  }
  if (rawLang.includes("thuyết minh") || rawLang.includes("thuyet minh")) {
    pills.push({ key: "tm", label: "TM", className: "bg-[#C084FC] text-purple-950" });
  }

  const trimmedBadge = (badge ?? "").trim();
  const normBadge = trimmedBadge.toLowerCase();
  const badgeIsAudioOnly =
    normBadge === "vietsub" ||
    normBadge === "thuyết minh" ||
    normBadge === "thuyet minh" ||
    normBadge === "lồng tiếng" ||
    normBadge === "long tieng" ||
    normBadge === "phụ đề" ||
    normBadge === "phu de" ||
    normBadge === "song ngữ" ||
    normBadge === "song ngu";

  if (trimmedBadge && !badgeIsAudioOnly) {
    const isFull = /^(full|hoàn tất|hoan tat)\b/i.test(trimmedBadge);
    pills.push({
      key: "ep",
      label: isFull ? "Full" : trimmedBadge,
      className: "bg-black/85 text-white",
    });
  } else if (pills.length === 0 && lang?.trim()) {
    pills.push({ key: "lang", label: lang.trim(), className: "bg-black/85 text-white" });
  }

  return pills;
}

/**
 * The phim OTT Dark Cinematic voi 4 bien the (landscape, portrait, featured-portrait, short).
 * Khong gan video preview tren trang chinh (preview chi giu lai tren /phim18).
 */
function MovieCardInner({
  movie,
  provider,
  priority = false,
  footnote,
  action,
  variant = "portrait",
  rank,
  rankNote,
  progressPercent,
  directWatch = false,
  onImageExhausted,
}: MovieCardProps) {
  const runtime = useOptionalSiteRuntime();
  const source = provider ?? movie.provider;
  const movieOverride = runtime?.movieOverrides[`${source}:${movie.slug}`];
  const displayName = movieOverride?.customTitle?.trim() || movie.name;
  const customPoster = movieOverride?.customPoster?.trim() || null;

  const safeSlug = movie.slug?.trim();
  const infoHref = safeSlug ? movieInfoHref(safeSlug, source) : "/phimhay";
  const href =
    directWatch && safeSlug
      ? watchEpisodeHref({ slug: safeSlug, episodeSlug: "tap-1", provider: source })
      : infoHref;

  const isShort = variant === "short";
  const isPortrait = variant === "portrait" || variant === "featured-portrait" || isShort;
  const isFeatured = variant === "featured-portrait";
  const imageVariant = isShort ? "portrait" : variant;
  const defaultImage = getBestMovieImage(movie, imageVariant);
  const imageSrc = customPoster || defaultImage;
  const fallbackSrc = customPoster ? defaultImage : getFallbackMovieImage(movie, imageVariant);

  const badge = movieOverride?.badge?.trim() || badgeLabel(movie);
  const rawScore = movie.tmdb?.voteAverage ?? movie.imdb?.voteAverage ?? 0;
  const scoreText = rawScore > 0 ? rawScore.toFixed(1) : null;
  const durationText = movie.time?.trim() || null;
  const countryName = movie.countries?.[0]?.name?.trim() || null;
  const hasProgress =
    typeof progressPercent === "number" &&
    Number.isFinite(progressPercent) &&
    progressPercent >= 1 &&
    progressPercent <= 99;
  const clampedProgress = hasProgress ? Math.round(progressPercent) : 0;
  const trimmedLang = movie.lang?.trim() || "";
  const audioKind = resolveAudioKind(trimmedLang);
  const updated = footnote ?? relativeTime(movie.modifiedAt, runtime?.nowMs);

  const effectiveMovie: MovieSummary = useMemo(
    () =>
      displayName !== movie.name || customPoster
        ? {
            ...movie,
            name: displayName,
            posterUrl: customPoster || movie.posterUrl,
            thumbUrl: customPoster || movie.thumbUrl,
          }
        : movie,
    [customPoster, displayName, movie],
  );

  const handleTvFocus = useCallback((event: FocusEvent<HTMLAnchorElement>) => {
    if (typeof document !== "undefined" && document.documentElement.dataset.device === "tv") {
      event.currentTarget.scrollIntoView({ inline: "center", block: "nearest" });
    }
  }, []);

  const isTop10Architectural = isFeatured && rank !== undefined;
  const showBottomLeftDuration =
    !isTop10Architectural && rank === undefined && !movieOverride?.hidden && Boolean(durationText);
  const normBadge = badge?.trim().toLowerCase() ?? "";
  const normDuration = durationText?.trim().toLowerCase() ?? "";
  // Tranh lap lai chuoi thoi luong (vd "97 phut") o ca goc trai va goc phai poster.
  const badgeDuplicatesDuration =
    showBottomLeftDuration &&
    Boolean(normBadge && normDuration) &&
    (normBadge === normDuration || normBadge.includes(normDuration));
  const showBottomRightBadge = Boolean(badge) && !badgeDuplicatesDuration;

  const top10Pills = useMemo(
    () => (isTop10Architectural ? buildTop10PastelPills(trimmedLang, badge) : []),
    [badge, isTop10Architectural, trimmedLang],
  );

  const cardFrameClass = isTop10Architectural
    ? "border-border/70 hover:border-brand/70"
    : "border-border hover:border-brand/55 group-hover:shadow-xl group-hover:shadow-black/50";
  const posterAspectClass = isFeatured
    ? "aspect-[2/3]"
    : isShort
      ? "aspect-[4/5]"
      : isPortrait
        ? "aspect-[2/3]"
        : "aspect-video";

  const top10SlantClass =
    isTop10Architectural && rank !== undefined
      ? rank % 2 === 1
        ? "top10-slant-odd"
        : "top10-slant-even"
      : "";

  const articleClass = isTop10Architectural
    ? "motion-card seasonal-movie-card group flex h-full flex-col transition-transform duration-200 ease-[var(--ease-out)]"
    : `motion-card seasonal-movie-card group flex h-full flex-col overflow-hidden rounded-[var(--ux-radius-card,0.3125rem)] border bg-surface transition-[transform,border-color,box-shadow] duration-200 ease-[var(--ease-out)] ${cardFrameClass}`;

  const posterClass = isTop10Architectural
    ? `relative w-full shrink-0 ${posterAspectClass}`
    : `relative w-full shrink-0 overflow-hidden bg-surface-strong/40 ${posterAspectClass}`;

  const thumbWrapperClass = isTop10Architectural
    ? `absolute inset-0 transform-gpu overflow-hidden bg-surface-strong/40 ${top10SlantClass}`
    : "absolute inset-0";

  return (
    <article className={articleClass}>
      <div className={posterClass}>
        <div className={thumbWrapperClass}>
          <Thumb
            src={imageSrc}
            fallbackSrc={fallbackSrc}
            alt={displayName}
            priority={priority}
            objectPosition={isPortrait ? "top" : "center"}
            expectedAspect={isPortrait ? "portrait" : "landscape"}
            onExhausted={onImageExhausted}
            sizes={SIZES_BY_VARIANT[variant]}
            className="transform-gpu transition-transform duration-300 ease-[var(--ease-out)] group-hover:scale-[1.04]"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent opacity-75 transition-opacity duration-300 ease-[var(--ease-out)] group-hover:opacity-95"
          />
        </div>

        <Link
          href={href}
          prefetch={false}
          tabIndex={-1}
          aria-hidden="true"
          className="absolute inset-0"
        />

        {/* Nut Play nho noi o giua khi hover */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 scale-90 place-items-center rounded-full bg-gradient-to-r from-sky-400 to-blue-600 text-white opacity-0 shadow-[0_0_20px_rgba(37,99,235,0.6)] transition-[transform,opacity] duration-300 ease-[var(--ease-out)] group-hover:scale-100 group-hover:opacity-100"
        >
          <PlayIcon width={20} height={20} />
        </span>

        {movieOverride?.hidden && (
          <span className="pointer-events-none absolute bottom-2 left-2.5 z-10 rounded bg-red-600/85 px-1.5 py-0.5 text-[10px] font-bold text-white">
            Đang ẩn
          </span>
        )}

        {movie.quality && (
          <span className="pointer-events-none absolute left-2 top-2 rounded-[4px] bg-gradient-to-r from-sky-400 to-blue-600 px-1.5 py-[3px] text-[10px] font-bold leading-none uppercase tracking-wider text-white shadow-sm shadow-blue-500/30">
            {movie.quality}
          </span>
        )}

        {hasProgress ? (
          <div className="absolute right-2 top-2 z-10 flex items-center gap-1.5">
            <SaveButton movie={effectiveMovie} className="!opacity-100" />
            <div
              role="progressbar"
              aria-valuenow={clampedProgress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Đã xem ${clampedProgress}%`}
              className="pointer-events-none relative grid size-9 shrink-0 place-items-center rounded-full bg-black/80 sm:size-[38px]"
            >
              <svg
                viewBox="0 0 36 36"
                aria-hidden="true"
                className="absolute inset-0 size-full -rotate-90"
              >
                <circle
                  cx="18"
                  cy="18"
                  r={RING_RADIUS}
                  fill="none"
                  stroke="rgba(255,255,255,0.2)"
                  strokeWidth="2.8"
                />
                <circle
                  cx="18"
                  cy="18"
                  r={RING_RADIUS}
                  fill="none"
                  className="stroke-brand"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeDasharray={RING_CIRCUMFERENCE}
                  strokeDashoffset={RING_CIRCUMFERENCE * (1 - clampedProgress / 100)}
                />
              </svg>
              <span className="relative text-[9px] font-bold leading-none tabular-nums text-white sm:text-[10px]">
                {clampedProgress}%
              </span>
            </div>
          </div>
        ) : (
          <SaveButton movie={effectiveMovie} className="absolute right-2.5 top-2.5" />
        )}

        {rank !== undefined && !isTop10Architectural && (
          <span
            aria-label={`Hạng ${rank}`}
            className="pointer-events-none absolute bottom-1.5 left-2.5 select-none font-serif text-4xl font-black leading-none tracking-tighter text-brand drop-shadow-[0_3px_10px_rgba(0,0,0,0.95)] sm:text-5xl"
          >
            {rank}
          </span>
        )}

        {showBottomLeftDuration && durationText && (
          <span className="pointer-events-none absolute bottom-1.5 left-1.5 max-w-[40%] truncate rounded-[4px] border border-white/10 bg-black/80 px-1.5 py-[2px] text-[10px] font-medium leading-tight tabular-nums text-white/95 sm:bottom-2 sm:left-2 sm:max-w-none sm:py-0.5">
            {durationText}
          </span>
        )}

        {!isTop10Architectural && (scoreText || showBottomRightBadge) && (
          <div className="pointer-events-none absolute bottom-1.5 right-1.5 flex max-w-[56%] items-center gap-0.5 sm:bottom-2 sm:right-2 sm:max-w-[65%] sm:gap-1">
            {showBottomRightBadge && badge && (
              <span className="midnight-poster-badge min-w-0 truncate rounded-[4px] border border-white/15 bg-black/85 px-1 py-[2px] text-[10px] font-semibold leading-tight text-white sm:px-1.5 sm:py-0.5">
                {badge}
              </span>
            )}
            {scoreText && (
              <span className="shrink-0 rounded-[4px] border border-amber-400/25 bg-black/85 px-1 py-[2px] text-[10px] font-bold leading-tight tabular-nums text-amber-400 sm:px-1.5 sm:py-0.5">
                ★ {scoreText}
              </span>
            )}
          </div>
        )}

        {isTop10Architectural && top10Pills.length > 0 && (
          <div className="pointer-events-none absolute bottom-0 left-1/2 z-10 flex max-w-[calc(100%-0.5rem)] -translate-x-1/2 items-stretch overflow-hidden rounded-t-md shadow-sm">
            {top10Pills.map((pill) => (
              <span
                key={pill.key}
                className={`whitespace-nowrap px-2 py-0.5 text-[10px] font-extrabold leading-tight tracking-tight ${pill.key === "ep" ? "min-w-0 truncate" : "shrink-0"} ${pill.className}`}
              >
                {pill.label}
              </span>
            ))}
          </div>
        )}
      </div>

      <div
        className={
          isTop10Architectural
            ? "flex flex-1 items-start gap-2 px-0.5 pb-1 pt-2.5"
            : "flex flex-1 items-start gap-2.5 p-2.5"
        }
      >
        {isTop10Architectural && (
          <span
            data-rank={rank}
            aria-label={`Hạng ${rank}`}
            title={rankNote || undefined}
            className="top10-stroke-num shrink-0 select-none pr-1 text-[44px] font-black italic leading-none tracking-tighter tabular-nums transition-transform duration-300 ease-[var(--ease-out)] group-hover:scale-105 sm:text-[50px]"
          >
            {rank}
          </span>
        )}
        <div className="flex min-w-0 flex-1 flex-col self-stretch">
          <h3 className="line-clamp-2-title text-sm font-bold leading-5 text-fg transition-colors duration-200 group-hover:text-brand">
            <Link
              href={href}
              prefetch={false}
              data-tv-focus="true"
              onFocus={handleTvFocus}
            >
              {displayName}
            </Link>
          </h3>

          {movie.originName && (
            <p className="mt-0.5 truncate text-xs italic text-muted">{movie.originName}</p>
          )}

          {!isTop10Architectural && (
            <div
              className="mt-auto space-y-1 pt-1.5 text-[11px] leading-tight text-muted/85"
              suppressHydrationWarning
            >
              {(movie.year || scoreText || countryName) && (
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                  {movie.year && <span className="tabular-nums">{movie.year}</span>}
                  {scoreText && (
                    <span className="font-semibold tabular-nums text-amber-400">★ {scoreText}</span>
                  )}
                  {countryName && (
                    <span className="inline-flex items-center rounded-[4px] border border-border/80 bg-surface-strong/70 px-1.5 py-[1px] text-[10px] font-medium leading-tight text-muted">
                      {countryName}
                    </span>
                  )}
                </div>
              )}
              {(trimmedLang || updated) && (
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                  {trimmedLang ? (
                    <span data-lang-kind={audioKind ?? undefined} className="midnight-lang-pill shrink-0">
                      {trimmedLang}
                    </span>
                  ) : (
                    <span />
                  )}
                  {updated && (
                    <span className="truncate text-muted/75">{updated}</span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {action && <div className="shrink-0">{action}</div>}
      </div>
    </article>
  );
}

export const MovieCard = memo(MovieCardInner);
