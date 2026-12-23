"use client";

import { Crown, Eye, Heart, History, Trophy, Upload } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useId, useMemo, useState } from "react";

import { AvatarWithFrame, resolveAvatarBadge } from "@/components/ui/AvatarWithFrame";
import { UserActionPopover } from "@/components/ui/UserActionPopover";
import {
  getAdultLeaderboard,
  getAdultLeaderboardPreviousWinners,
  rewriteAdultProxyUrl,
} from "@/lib/adult-api";
import type { AdultLeaderboardEntry, AdultLeaderboardPeriod } from "@/lib/adult-types";
import {
  normalizeNameTier,
  resolveNameTierClass,
  resolveRankBadgeLabel,
} from "@/lib/name-tier";

const PERIOD_TABS: Array<{ id: AdultLeaderboardPeriod; label: string }> = [
  { id: "day", label: "Ngày" },
  { id: "week", label: "Tuần" },
  { id: "month", label: "Tháng" },
  { id: "all", label: "Tất cả" },
];

const LAUREL_PALETTES = {
  1: {
    start: "#FFF3B0",
    mid: "#FFD700",
    end: "#B45309",
    stroke: "#78350F",
    glow: "rgba(255, 215, 0, 0.42)",
    ringClass: "border-amber-400/55 bg-amber-400/12 text-amber-400",
    pedestalClass:
      "border-amber-400/45 bg-gradient-to-b from-amber-400/18 via-surface to-surface",
  },
  2: {
    start: "#F8FAFC",
    mid: "#CBD5E1",
    end: "#64748B",
    stroke: "#334155",
    glow: "rgba(203, 213, 225, 0.36)",
    ringClass: "border-slate-300/50 bg-slate-300/12 text-slate-300",
    pedestalClass:
      "border-slate-300/40 bg-gradient-to-b from-slate-300/14 via-surface to-surface",
  },
  3: {
    start: "#FED7AA",
    mid: "#CD7F32",
    end: "#7C2D12",
    stroke: "#431407",
    glow: "rgba(205, 127, 50, 0.36)",
    ringClass: "border-orange-500/50 bg-orange-500/12 text-orange-400",
    pedestalClass:
      "border-orange-500/40 bg-gradient-to-b from-orange-500/14 via-surface to-surface",
  },
} as const;

type PodiumRank = 1 | 2 | 3;

function formatCompactCount(val: number): string {
  const num = Number.isFinite(val) ? Math.max(0, val) : 0;
  return num.toLocaleString("vi-VN");
}

function LaurelWreathSvg({ rank }: { rank: PodiumRank }) {
  const uid = useId().replace(/:/g, "");
  const gradId = `lb-laurel-${rank}-${uid}`;
  const palette = LAUREL_PALETTES[rank];

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 128 112"
      className="pointer-events-none absolute left-1/2 top-1/2 z-[2] h-[126%] w-[142%] -translate-x-1/2 -translate-y-[48%] overflow-visible"
      style={{ filter: `drop-shadow(0 0 8px ${palette.glow})` }}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={palette.start} />
          <stop offset="48%" stopColor={palette.mid} />
          <stop offset="100%" stopColor={palette.end} />
        </linearGradient>
      </defs>

      {/* Nhanh la nguyet que ben trai */}
      <g fill={`url(#${gradId})`} stroke={palette.stroke} strokeWidth="0.7" strokeLinejoin="round">
        <path d="M58 96 C46 96 34 89 27 78 C22 70 19 59 21 48 C23 36 29 25 38 18" fill="none" stroke={`url(#${gradId})`} strokeWidth="2.2" strokeLinecap="round" />
        <path d="M54 96 C46 91 40 94 38 100 C45 102 52 100 54 96 Z" />
        <path d="M44 92 C35 88 30 92 29 98 C36 99 42 97 44 92 Z" />
        <path d="M35 86 C26 83 22 87 22 93 C28 93 34 91 35 86 Z" />
        <path d="M28 77 C19 76 15 81 16 86 C22 86 27 83 28 77 Z" />
        <path d="M24 67 C14 67 11 72 13 77 C19 76 23 73 24 67 Z" />
        <path d="M21 56 C12 57 10 62 12 67 C18 65 21 62 21 56 Z" />
        <path d="M22 45 C13 46 11 51 14 55 C19 53 22 50 22 45 Z" />
        <path d="M25 35 C17 34 15 39 18 44 C23 43 25 39 25 35 Z" />
        <path d="M31 26 C24 24 22 28 24 33 C29 33 31 30 31 26 Z" />
        <path d="M38 18 C32 15 29 19 31 24 C36 24 38 22 38 18 Z" />
        {/* La trong tao do day */}
        <path d="M47 93 C44 85 48 80 53 80 C55 85 52 91 47 93 Z" />
        <path d="M36 85 C33 77 37 72 42 73 C44 78 41 83 36 85 Z" />
        <path d="M29 74 C27 66 32 62 36 64 C37 69 34 73 29 74 Z" />
        <path d="M25 61 C25 53 30 50 34 53 C34 58 30 61 25 61 Z" />
        <path d="M26 48 C27 40 32 38 36 42 C35 46 31 49 26 48 Z" />
        <path d="M31 35 C33 28 38 27 41 31 C39 35 35 37 31 35 Z" />
      </g>

      {/* Nhanh la nguyet que ben phai (doi xung) */}
      <g
        transform="translate(128, 0) scale(-1, 1)"
        fill={`url(#${gradId})`}
        stroke={palette.stroke}
        strokeWidth="0.7"
        strokeLinejoin="round"
      >
        <path d="M58 96 C46 96 34 89 27 78 C22 70 19 59 21 48 C23 36 29 25 38 18" fill="none" stroke={`url(#${gradId})`} strokeWidth="2.2" strokeLinecap="round" />
        <path d="M54 96 C46 91 40 94 38 100 C45 102 52 100 54 96 Z" />
        <path d="M44 92 C35 88 30 92 29 98 C36 99 42 97 44 92 Z" />
        <path d="M35 86 C26 83 22 87 22 93 C28 93 34 91 35 86 Z" />
        <path d="M28 77 C19 76 15 81 16 86 C22 86 27 83 28 77 Z" />
        <path d="M24 67 C14 67 11 72 13 77 C19 76 23 73 24 67 Z" />
        <path d="M21 56 C12 57 10 62 12 67 C18 65 21 62 21 56 Z" />
        <path d="M22 45 C13 46 11 51 14 55 C19 53 22 50 22 45 Z" />
        <path d="M25 35 C17 34 15 39 18 44 C23 43 25 39 25 35 Z" />
        <path d="M31 26 C24 24 22 28 24 33 C29 33 31 30 31 26 Z" />
        <path d="M38 18 C32 15 29 19 31 24 C36 24 38 22 38 18 Z" />
        <path d="M47 93 C44 85 48 80 53 80 C55 85 52 91 47 93 Z" />
        <path d="M36 85 C33 77 37 72 42 73 C44 78 41 83 36 85 Z" />
        <path d="M29 74 C27 66 32 62 36 64 C37 69 34 73 29 74 Z" />
        <path d="M25 61 C25 53 30 50 34 53 C34 58 30 61 25 61 Z" />
        <path d="M26 48 C27 40 32 38 36 42 C35 46 31 49 26 48 Z" />
        <path d="M31 35 C33 28 38 27 41 31 C39 35 35 37 31 35 Z" />
      </g>

      {/* Nut buoc nguyet que o day */}
      <circle cx="64" cy="98" r="4.2" fill={`url(#${gradId})`} stroke={palette.stroke} strokeWidth="0.9" />
    </svg>
  );
}

interface PodiumCardProps {
  entry: AdultLeaderboardEntry;
  place: PodiumRank;
}

function PodiumCard({ entry, place }: PodiumCardProps) {
  const palette = LAUREL_PALETTES[place];
  const tier = normalizeNameTier(entry.nameTier, entry.rank);
  const tierCls = resolveNameTierClass(tier);
  const avatarUrl = rewriteAdultProxyUrl(entry.avatarUrl) || null;
  const frameBadge = resolveAvatarBadge({
    vipActive: entry.vipActive,
    communityRole: entry.communityRole,
  });
  const avatarSize = place === 1 ? 68 : place === 2 ? 56 : 52;
  const pedestalHeight =
    place === 1
      ? "min-h-[252px] sm:min-h-[278px]"
      : place === 2
        ? "min-h-[224px] sm:min-h-[238px]"
        : "min-h-[212px] sm:min-h-[218px]";
  const orderClass =
    place === 1
      ? "col-span-2 order-1 sm:col-span-1 sm:order-2"
      : place === 2
        ? "order-2 sm:order-1"
        : "order-3";
  const channelHref = `/phim18/kenh/${encodeURIComponent(entry.handle || entry.userId)}`;

  return (
    <div
      className={`${orderClass} ${pedestalHeight} relative flex flex-col items-center justify-between overflow-visible rounded-2xl border p-4 text-center shadow-sm transition hover:border-brand/55 ${palette.pedestalClass}`}
    >
      <div className="flex w-full flex-col items-center">
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${palette.ringClass}`}
        >
          {place === 1 && <Crown className="size-3" />}
          <span>#{place}</span>
        </span>

        {/* Dem rong cho vong nguyet que va canh VIP/MOD */}
        <div className="relative mt-4 mb-3 flex items-center justify-center px-5 py-2">
          <UserActionPopover
            adultMode
            userId={entry.userId}
            handle={entry.handle}
            displayName={entry.displayName}
            avatarUrl={avatarUrl}
            vipActive={entry.vipActive}
            communityRole={entry.communityRole}
            triggerClassName="relative inline-flex items-center justify-center rounded-full transition hover:opacity-95 active:scale-[0.96]"
          >
            <span className="relative inline-flex items-center justify-center overflow-visible">
              <LaurelWreathSvg rank={place} />
              <AvatarWithFrame
                src={avatarUrl}
                alt={entry.displayName}
                fallbackText={entry.displayName}
                badge={frameBadge}
                containWings
                size={avatarSize}
              />
            </span>
          </UserActionPopover>
        </div>

        <Link
          href={channelHref}
          className={`mt-1 max-w-full truncate text-sm transition hover:underline ${tierCls || "font-bold text-fg"}`}
        >
          {entry.displayName}
        </Link>
        <span className="max-w-full truncate text-[11px] text-muted">
          @{entry.handle || entry.userId}
        </span>
      </div>

      <div className="mt-3 w-full space-y-2 border-t border-border pt-2.5">
        <div className="inline-flex items-center justify-center rounded-full border border-brand/35 bg-brand/12 px-3 py-1 font-mono text-xs font-extrabold text-brand">
          {formatCompactCount(entry.score)} điểm
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1" title="Video đã duyệt">
            <Upload className="size-3" />
            {formatCompactCount(entry.uploadCount)}
          </span>
          <span className="inline-flex items-center gap-1" title="Lượt xem">
            <Eye className="size-3" />
            {formatCompactCount(entry.viewCount)}
          </span>
          <span className="inline-flex items-center gap-1" title="Lượt thích">
            <Heart className="size-3 text-brand" />
            {formatCompactCount(entry.likeCount)}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function AdultLeaderboardPage() {
  const [period, setPeriod] = useState<AdultLeaderboardPeriod>("week");
  const [entries, setEntries] = useState<AdultLeaderboardEntry[]>([]);
  const [previousWinners, setPreviousWinners] = useState<AdultLeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [list, prev] = await Promise.all([
          getAdultLeaderboard(period, 100),
          period === "all"
            ? Promise.resolve([])
            : getAdultLeaderboardPreviousWinners(period).catch(() => []),
        ]);
        if (!cancelled) {
          setEntries(list);
          setPreviousWinners(prev);
        }
      } catch {
        if (!cancelled) {
          setEntries([]);
          setPreviousWinners([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [period]);

  const handleSelectPeriod = useCallback((next: AdultLeaderboardPeriod) => {
    setPeriod((cur) => {
      if (cur === next) return cur;
      setLoading(true);
      return next;
    });
  }, []);

  const top3 = useMemo(() => entries.slice(0, 3), [entries]);
  const rest = useMemo(() => entries.slice(3, 100), [entries]);
  const thirdPlaceScore = useMemo(() => (top3.length >= 3 ? top3[2].score : null), [top3]);

  const podiumOrdered = useMemo(() => {
    const items: Array<{ entry: AdultLeaderboardEntry; place: PodiumRank }> = [];
    if (top3[0]) items.push({ entry: top3[0], place: 1 });
    if (top3[1]) items.push({ entry: top3[1], place: 2 });
    if (top3[2]) items.push({ entry: top3[2], place: 3 });
    return items;
  }, [top3]);

  const activePeriodLabel = useMemo(
    () => PERIOD_TABS.find((t) => t.id === period)?.label ?? "Tuần",
    [period],
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-border bg-surface p-4 sm:p-5">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-extrabold text-fg sm:text-2xl">
            <Trophy className="size-5 shrink-0 text-brand" />
            <span>Bảng xếp hạng Uploader 18+</span>
          </h1>
          <p className="mt-1 text-xs text-muted">
            Top 100 người đóng góp nổi bật — Top 1, 2, 3 nhận vòng nguyệt quế và màu tên đặc quyền trên toàn khu vực 18+.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-full border border-border bg-canvas p-1">
          {PERIOD_TABS.map((tab) => {
            const active = period === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectPeriod(tab.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition active:scale-[0.96] ${
                  active
                    ? "bg-brand text-brand-fg shadow-sm"
                    : "text-muted hover:bg-surface-hover hover:text-fg"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-3">
            <div className="order-2 h-[224px] animate-pulse rounded-2xl border border-border bg-skeleton sm:order-1 sm:h-[238px]" />
            <div className="col-span-2 order-1 h-[252px] animate-pulse rounded-2xl border border-border bg-skeleton sm:col-span-1 sm:order-2 sm:h-[278px]" />
            <div className="order-3 h-[212px] animate-pulse rounded-2xl border border-border bg-skeleton sm:h-[218px]" />
          </div>
          <div className="space-y-2">
            {Array.from({ length: 5 }, (_, idx) => (
              <div key={idx} className="h-16 animate-pulse rounded-2xl border border-border bg-skeleton" />
            ))}
          </div>
        </div>
      ) : entries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
          <Trophy className="mx-auto mb-2 size-7 text-muted" />
          <p className="text-sm font-semibold text-fg">Chưa có dữ liệu bảng xếp hạng</p>
          <p className="mt-1 text-xs text-muted">
            Chưa ghi nhận lượt đăng hoặc tương tác trong kỳ {activePeriodLabel.toLowerCase()}.
          </p>
        </div>
      ) : (
        <>
          {/* Buc vinh danh Top 1 / 2 / 3 */}
          <section aria-label="Bục vinh danh Top 3" className="grid grid-cols-2 items-end gap-3 sm:grid-cols-3 sm:gap-4">
            {podiumOrdered.map(({ entry, place }) => (
              <PodiumCard key={`${period}-${entry.userId}-${place}`} entry={entry} place={place} />
            ))}
          </section>

          {/* Dai vinh danh Top 3 ky truoc (chi hien khi co du lieu that) */}
          {period !== "all" && previousWinners.length > 0 && (
            <section
              aria-label="Đoạt giải kỳ trước"
              className="rounded-2xl border border-border bg-surface p-3.5 sm:p-4"
            >
              <div className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted">
                <History className="size-3.5 text-brand" />
                <span>Đoạt giải kỳ trước</span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {previousWinners.slice(0, 3).map((winner, idx) => {
                  const place = (Math.min(3, Math.max(1, winner.rank || idx + 1))) as PodiumRank;
                  const palette = LAUREL_PALETTES[place];
                  const avatarUrl = rewriteAdultProxyUrl(winner.avatarUrl) || null;
                  const frameBadge = resolveAvatarBadge({
                    vipActive: winner.vipActive,
                    communityRole: winner.communityRole,
                  });
                  return (
                    <Link
                      key={`prev-${period}-${winner.userId}-${place}`}
                      href={`/phim18/kenh/${encodeURIComponent(winner.handle || winner.userId)}`}
                      className="flex min-w-0 items-center gap-2.5 rounded-xl border border-border bg-canvas px-3 py-2 transition hover:border-brand/45 hover:bg-surface-hover active:scale-[0.98]"
                    >
                      <span
                        className={`grid size-6 shrink-0 place-items-center rounded-full border text-[10px] font-extrabold ${palette.ringClass}`}
                      >
                        #{place}
                      </span>
                      <span className="shrink-0 overflow-visible px-0.5">
                        <AvatarWithFrame
                          src={avatarUrl}
                          alt={winner.displayName}
                          fallbackText={winner.displayName}
                          badge={frameBadge}
                          containWings
                          size={30}
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-bold text-fg">
                          {winner.displayName}
                        </span>
                        <span className="block truncate text-[10px] text-muted">
                          {formatCompactCount(winner.score)} điểm
                        </span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}

          {/* Danh sach Top 4 - 100 */}
          {rest.length > 0 && (
            <section aria-label="Danh sách Top 4 đến 100" className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-xs font-bold uppercase tracking-wider text-muted">
                  Bảng xếp hạng ({entries.length}/100)
                </h2>
                {thirdPlaceScore !== null && (
                  <span className="text-[11px] text-muted">
                    Mốc vào Top 3:{" "}
                    <strong className="font-mono text-fg">
                      {formatCompactCount(thirdPlaceScore)} điểm
                    </strong>
                  </span>
                )}
              </div>

              <div className="space-y-2">
                {rest.map((item) => {
                  const tier = normalizeNameTier(item.nameTier, item.rank);
                  const tierCls = resolveNameTierClass(tier);
                  const badgeLabel = resolveRankBadgeLabel(tier);
                  const avatarUrl = rewriteAdultProxyUrl(item.avatarUrl) || null;
                  const frameBadge = resolveAvatarBadge({
                    vipActive: item.vipActive,
                    communityRole: item.communityRole,
                  });
                  const gapToTop3 =
                    thirdPlaceScore !== null ? Math.max(0, thirdPlaceScore - item.score) : null;

                  return (
                    <div
                      key={`${period}-${item.userId}`}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-3.5 py-3 transition hover:border-brand/45 hover:bg-surface-hover sm:px-4"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-border bg-canvas font-mono text-xs font-extrabold text-fg">
                          #{item.rank}
                        </span>

                        <UserActionPopover
                          adultMode
                          userId={item.userId}
                          handle={item.handle}
                          displayName={item.displayName}
                          avatarUrl={avatarUrl}
                          vipActive={item.vipActive}
                          communityRole={item.communityRole}
                          triggerClassName="inline-flex min-w-0 items-center gap-2.5 rounded-xl px-1 transition hover:opacity-90 active:scale-[0.98]"
                        >
                          <span className="shrink-0 overflow-visible px-1">
                            <AvatarWithFrame
                              src={avatarUrl}
                              alt={item.displayName}
                              fallbackText={item.displayName}
                              badge={frameBadge}
                              containWings
                              size={36}
                            />
                          </span>
                          <span className="min-w-0 text-left">
                            <span className="flex items-center gap-2">
                              <span className={`truncate text-sm ${tierCls || "font-bold text-fg"}`}>
                                {item.displayName}
                              </span>
                              {badgeLabel && (
                                <span className="shrink-0 rounded-full border border-border bg-chip px-2 py-0.5 text-[10px] font-bold text-fg">
                                  {badgeLabel}
                                </span>
                              )}
                            </span>
                            <span className="block truncate text-[11px] text-muted">
                              @{item.handle || item.userId}
                            </span>
                          </span>
                        </UserActionPopover>
                      </div>

                      <Link
                        href={`/phim18/kenh/${encodeURIComponent(item.handle || item.userId)}`}
                        className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted transition hover:text-fg"
                      >
                        <span className="inline-flex items-center gap-1" title="Video đã duyệt">
                          <Upload className="size-3.5" />
                          <span>{formatCompactCount(item.uploadCount)}</span>
                        </span>
                        <span className="inline-flex items-center gap-1" title="Lượt xem">
                          <Eye className="size-3.5" />
                          <span>{formatCompactCount(item.viewCount)}</span>
                        </span>
                        <span className="inline-flex items-center gap-1" title="Lượt thích">
                          <Heart className="size-3.5 text-brand" />
                          <span>{formatCompactCount(item.likeCount)}</span>
                        </span>
                        <div className="flex flex-col items-end">
                          <span className="rounded-lg border border-border bg-canvas px-2.5 py-1 font-mono text-xs font-bold text-brand">
                            {formatCompactCount(item.score)} điểm
                          </span>
                          {gapToTop3 !== null && gapToTop3 > 0 && (
                            <span className="mt-0.5 text-[10px] text-muted">
                              Còn {formatCompactCount(gapToTop3)} điểm vào Top 3
                            </span>
                          )}
                        </div>
                      </Link>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
