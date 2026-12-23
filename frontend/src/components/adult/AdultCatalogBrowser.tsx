"use client";

import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

import { AdultVideoCard } from "@/components/adult/AdultVideoCard";
import { listAdultCatalog, listAdultCategories } from "@/lib/adult-api";
import type { AdultCategory, AdultVideoItem, AdultVideoType } from "@/lib/adult-types";

export interface AdultCatalogBrowserProps {
  title: string;
  subtitle: string;
  fixedType?: AdultVideoType | "ALL";
  fixedCategorySlug?: string;
  cardOrientation?: "landscape" | "portrait";
}

type SortOption = "latest" | "views" | "likes";

const TYPE_OPTIONS: Array<{ value: AdultVideoType | "ALL"; label: string }> = [
  { value: "ALL", label: "Tất cả" },
  { value: "MOVIE_18", label: "Video dài" },
  { value: "REELS", label: "Reels" },
  { value: "HENTAI", label: "Hentai" },
];

const SORT_OPTIONS: Array<{ value: SortOption; label: string }> = [
  { value: "latest", label: "Mới nhất" },
  { value: "views", label: "Xem nhiều" },
  { value: "likes", label: "Yêu thích nhất" },
];

function buildPageNumbers(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const pages: Array<number | "ellipsis"> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push("ellipsis");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

export function AdultCatalogBrowser({
  title,
  subtitle,
  fixedType = "ALL",
  fixedCategorySlug,
  cardOrientation = "landscape",
}: AdultCatalogBrowserProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlQuery = (searchParams.get("q") ?? "").trim();
  const isTypeLocked = fixedType !== "ALL";
  const isPortraitGrid = cardOrientation === "portrait";

  const [categories, setCategories] = useState<AdultCategory[]>([]);
  const [selectedType, setSelectedType] = useState<AdultVideoType | "ALL">(fixedType);
  const [selectedCategory, setSelectedCategory] = useState<string>(fixedCategorySlug ?? "");
  const [sort, setSort] = useState<SortOption>("latest");
  const [page, setPage] = useState(1);

  // Trang thai bang loc thu gon: thao tac tren draft, chi ap dung khi bam Loc ket qua.
  const [filterOpen, setFilterOpen] = useState(false);
  const [draftType, setDraftType] = useState<AdultVideoType | "ALL">(fixedType);
  const [draftCategory, setDraftCategory] = useState<string>(fixedCategorySlug ?? "");
  const [draftSort, setDraftSort] = useState<SortOption>("latest");

  const [items, setItems] = useState<AdultVideoItem[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const effectiveType = isTypeLocked ? fixedType : selectedType;
  const effectiveCategory = fixedCategorySlug || selectedCategory;

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (!isTypeLocked && selectedType !== "ALL") count += 1;
    if (!fixedCategorySlug && selectedCategory !== "") count += 1;
    if (sort !== "latest") count += 1;
    return count;
  }, [fixedCategorySlug, isTypeLocked, selectedCategory, selectedType, sort]);

  const hasAnyFilterOrSearch = activeFilterCount > 0 || urlQuery.length > 0;

  const pageNumbers = useMemo(() => buildPageNumbers(page, totalPages), [page, totalPages]);

  const gridClassName = isPortraitGrid
    ? "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
    : "grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4";

  useEffect(() => {
    let cancelled = false;
    void listAdultCategories()
      .then((cats) => {
        if (!cancelled) {
          setCategories(cats.filter((c) => c.enabled));
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const res = await listAdultCatalog({
          type: effectiveType,
          category: effectiveCategory || undefined,
          q: urlQuery || undefined,
          sort,
          page,
          size: 24,
        });
        if (cancelled) return;
        setItems(res.items);
        setTotalPages(Math.max(1, res.totalPages));
        setError(null);
      } catch (err) {
        if (cancelled) return;
        setItems([]);
        setError(err instanceof Error ? err.message : "Không tải được danh sách video 18+.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, [effectiveCategory, effectiveType, page, sort, urlQuery]);

  const handleToggleFilter = useCallback(() => {
    setFilterOpen((prev) => {
      const next = !prev;
      if (next) {
        setDraftType(isTypeLocked ? fixedType : selectedType);
        setDraftCategory(fixedCategorySlug ?? selectedCategory);
        setDraftSort(sort);
      }
      return next;
    });
  }, [fixedCategorySlug, fixedType, isTypeLocked, selectedCategory, selectedType, sort]);

  const handleCloseFilter = useCallback(() => {
    setFilterOpen(false);
  }, []);

  const handleApplyFilter = useCallback(() => {
    if (!isTypeLocked) setSelectedType(draftType);
    if (!fixedCategorySlug) setSelectedCategory(draftCategory);
    setSort(draftSort);
    setPage(1);
    setLoading(true);
    setFilterOpen(false);
  }, [draftCategory, draftSort, draftType, fixedCategorySlug, isTypeLocked]);

  const handleClearQuery = useCallback(() => {
    const next = new URLSearchParams(searchParams.toString());
    next.delete("q");
    const qs = next.toString();
    setPage(1);
    setLoading(true);
    router.replace(qs ? `${pathname}?${qs}` : pathname);
  }, [pathname, router, searchParams]);

  const handleOpenSearchModal = useCallback(() => {
    window.dispatchEvent(new Event("rapphim:open-adult-search"));
  }, []);

  const handleResetFilters = useCallback(() => {
    if (!isTypeLocked) {
      setSelectedType("ALL");
      setDraftType("ALL");
    }
    if (!fixedCategorySlug) {
      setSelectedCategory("");
      setDraftCategory("");
    }
    setSort("latest");
    setDraftSort("latest");
    setPage(1);
    setLoading(true);
    setFilterOpen(false);
    if (urlQuery) {
      const next = new URLSearchParams(searchParams.toString());
      next.delete("q");
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname);
    }
  }, [fixedCategorySlug, isTypeLocked, pathname, router, searchParams, urlQuery]);

  const handleQuickSortChange = useCallback((nextSort: SortOption) => {
    setSort(nextSort);
    setDraftSort(nextSort);
    setPage(1);
    setLoading(true);
  }, []);

  const handlePageChange = useCallback((nextPage: number) => {
    setPage(nextPage);
    setLoading(true);
  }, []);

  const activeCategoryName = fixedCategorySlug
    ? categories.find((c) => c.slug === fixedCategorySlug)?.name || fixedCategorySlug
    : null;

  const lockedTypeLabel = useMemo(
    () => TYPE_OPTIONS.find((opt) => opt.value === fixedType)?.label ?? fixedType,
    [fixedType],
  );

  return (
    <div className="w-full space-y-5">
      <div className="space-y-3.5">
        <div>
          <h1 className="text-xl font-extrabold text-fg sm:text-2xl">
            {activeCategoryName ? `${title}: ${activeCategoryName}` : title}
          </h1>
          <p className="mt-1 text-xs text-muted">{subtitle}</p>
        </div>

        {/* Thanh cong cu gon: Nut Bo loc + Chip tu khoa (neu co) + Sap xep */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <button
              type="button"
              aria-expanded={filterOpen}
              onClick={handleToggleFilter}
              data-tv-focus="true"
              className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-[transform,border-color,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.96] ${
                filterOpen || activeFilterCount > 0
                  ? "border-brand/60 bg-brand/15 text-brand"
                  : "border-border bg-surface text-fg hover:border-brand/40 hover:bg-surface-hover"
              }`}
            >
              <SlidersHorizontal className="size-3.5" aria-hidden="true" />
              <span>Bộ lọc</span>
              {activeFilterCount > 0 && (
                <span className="grid h-4 min-w-4 place-items-center rounded-full bg-brand px-1 text-[10px] font-bold tabular-nums text-brand-fg">
                  {activeFilterCount}
                </span>
              )}
              <ChevronDown
                aria-hidden="true"
                className={`size-3.5 transition-transform duration-200 ease-[var(--ease-out)] ${
                  filterOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {urlQuery && (
              <div className="inline-flex h-9 max-w-full items-center gap-1 rounded-xl border border-brand/45 bg-brand/12 pl-2.5 pr-1.5 text-xs">
                <button
                  type="button"
                  onClick={handleOpenSearchModal}
                  className="inline-flex min-w-0 items-center gap-1.5 font-semibold text-fg transition-colors duration-150 hover:text-brand"
                  title="Bấm để đổi từ khoá tìm kiếm"
                >
                  <Search className="size-3.5 shrink-0 text-brand" aria-hidden="true" />
                  <span className="max-w-[140px] truncate sm:max-w-[220px]">{urlQuery}</span>
                </button>
                <button
                  type="button"
                  onClick={handleClearQuery}
                  aria-label="Xoá từ khoá tìm kiếm"
                  className="grid size-6 shrink-0 place-items-center rounded-lg text-muted transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] hover:bg-surface hover:text-fg active:scale-[0.92]"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="relative shrink-0">
            <select
              aria-label="Sắp xếp video"
              value={sort}
              onChange={(e) => handleQuickSortChange(e.target.value as SortOption)}
              className="h-9 cursor-pointer appearance-none rounded-xl border border-border bg-surface pl-3 pr-8 text-xs! font-semibold text-fg outline-none transition-[border-color,background-color] duration-150 ease-[var(--ease-out)] hover:border-brand/45 focus:border-brand"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted"
            />
          </div>
        </div>

        {/* Bang loc thu gon theo nhom: Loai, The loai, Sap xep */}
        {filterOpen && (
          <section
            aria-label="Bảng bộ lọc video"
            className="motion-fade-up rounded-2xl border border-border bg-surface/95 p-4 shadow-xl"
          >
            <div className="space-y-4">
              {/* Nhom Loai */}
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Loại</p>
                <div className="flex flex-wrap gap-1.5">
                  {isTypeLocked ? (
                    <span className="rounded-full bg-brand px-3 py-1.5 text-xs font-semibold text-brand-fg">
                      {lockedTypeLabel}
                    </span>
                  ) : (
                    TYPE_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setDraftType(opt.value)}
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                          draftType === opt.value
                            ? "bg-brand text-brand-fg"
                            : "border border-border bg-canvas/70 text-muted hover:border-brand/40 hover:bg-surface-hover hover:text-fg"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))
                  )}
                </div>
              </div>

              {/* Nhom The loai */}
              {categories.length > 0 && (
                <div className="space-y-2 border-t border-border pt-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
                    Thể loại
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {!fixedCategorySlug ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setDraftCategory("")}
                          className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                            draftCategory === ""
                              ? "bg-brand text-brand-fg"
                              : "border border-border bg-canvas/70 text-muted hover:border-brand/40 hover:bg-surface-hover hover:text-fg"
                          }`}
                        >
                          Tất cả
                        </button>
                        {categories.map((cat) => (
                          <button
                            key={cat.slug}
                            type="button"
                            onClick={() => setDraftCategory(cat.slug)}
                            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                              draftCategory === cat.slug
                                ? "bg-brand text-brand-fg"
                                : "border border-border bg-canvas/70 text-muted hover:border-brand/40 hover:bg-surface-hover hover:text-fg"
                            }`}
                          >
                            {cat.name}
                          </button>
                        ))}
                      </>
                    ) : (
                      categories.map((cat) => (
                        <Link
                          key={cat.slug}
                          href={`/phim18/the-loai/${encodeURIComponent(cat.slug)}`}
                          onClick={handleCloseFilter}
                          className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                            cat.slug === fixedCategorySlug
                              ? "bg-brand text-brand-fg"
                              : "border border-border bg-canvas/70 text-muted hover:border-brand/40 hover:bg-surface-hover hover:text-fg"
                          }`}
                        >
                          {cat.name}
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Nhom Sap xep */}
              <div className="space-y-2 border-t border-border pt-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Sắp xếp</p>
                <div className="flex flex-wrap gap-1.5">
                  {SORT_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setDraftSort(opt.value)}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                        draftSort === opt.value
                          ? "bg-brand text-brand-fg"
                          : "border border-border bg-canvas/70 text-muted hover:border-brand/40 hover:bg-surface-hover hover:text-fg"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Thanh nut hanh dong duoi cung */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3.5">
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-xs font-semibold text-muted transition-colors duration-150 hover:text-fg"
                >
                  Đặt lại
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCloseFilter}
                    className="inline-flex h-9 items-center rounded-xl border border-border bg-canvas px-3.5 text-xs font-semibold text-fg transition-colors duration-150 hover:bg-surface-hover"
                  >
                    Đóng
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyFilter}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-brand px-4 text-xs font-bold text-brand-fg transition-transform duration-150 hover:brightness-105 active:scale-[0.98]"
                  >
                    <span>Lọc kết quả</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-fg">
          {error}
        </div>
      )}

      {loading ? (
        <div className={gridClassName}>
          {Array.from({ length: isPortraitGrid ? 10 : 8 }, (_, idx) => (
            <div
              key={idx}
              className={`animate-pulse rounded-[var(--ux-radius-card,0.3125rem)] bg-surface ${
                isPortraitGrid ? "aspect-[2/3]" : "aspect-video"
              }`}
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface/60 p-10 text-center text-xs text-muted">
          <p>Chưa có video nào phù hợp với bộ lọc hiện tại.</p>
          {hasAnyFilterOrSearch && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-3 inline-flex h-8 items-center rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-fg transition-colors duration-150 hover:border-brand/50 hover:text-brand"
            >
              Xóa bộ lọc
            </button>
          )}
        </div>
      ) : (
        <div className={gridClassName}>
          {items.map((video) => (
            <AdultVideoCard
              key={String(video.id)}
              video={video}
              orientation={cardOrientation}
              aspect={
                isPortraitGrid
                  ? "portrait"
                  : video.type === "REELS"
                    ? "portrait"
                    : "landscape"
              }
            />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <nav
          aria-label="Phân trang danh sách video"
          className="flex flex-wrap items-center justify-center gap-1.5 pt-2"
        >
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => handlePageChange(Math.max(1, page - 1))}
            aria-label="Trang trước"
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-fg transition-colors duration-150 hover:border-brand/50 hover:bg-surface-hover disabled:opacity-40"
          >
            <ChevronLeft className="size-3.5" />
            <span className="hidden sm:inline">Trước</span>
          </button>

          {pageNumbers.map((entry, idx) =>
            entry === "ellipsis" ? (
              <span key={`e-${idx}`} className="px-1.5 text-xs text-muted">
                …
              </span>
            ) : (
              <button
                key={entry}
                type="button"
                aria-current={entry === page ? "page" : undefined}
                onClick={() => handlePageChange(entry)}
                className={`grid h-9 min-w-9 place-items-center rounded-xl px-2.5 text-xs font-bold tabular-nums transition-colors duration-150 ${
                  entry === page
                    ? "bg-brand text-brand-fg shadow-sm"
                    : "border border-border bg-surface text-fg/85 hover:border-brand/50 hover:text-brand"
                }`}
              >
                {entry}
              </button>
            ),
          )}

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => handlePageChange(Math.min(totalPages, page + 1))}
            aria-label="Trang sau"
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-fg transition-colors duration-150 hover:border-brand/50 hover:bg-surface-hover disabled:opacity-40"
          >
            <span className="hidden sm:inline">Sau</span>
            <ChevronRight className="size-3.5" />
          </button>
        </nav>
      )}
    </div>
  );
}
