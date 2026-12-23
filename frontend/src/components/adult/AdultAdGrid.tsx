"use client";

import Link from "next/link";
import { memo, useCallback, useMemo, type ReactNode } from "react";

import { AdBox } from "@/components/ads/AdOverlayChrome";
import {
  useOptionalSiteRuntime,
  type AdItem,
  type AdPlacementType,
} from "@/components/ads/SiteRuntimeProvider";

type AdTelemetryEvent = "impression" | "click";

interface AdultAdGridItemProps {
  ad: AdItem;
  isMobile: boolean;
  onDismiss: (ad: AdItem) => void;
  onTrackTelemetry: (adId: string, event: AdTelemetryEvent) => void;
}

const AdultAdGridItem = memo(function AdultAdGridItem({
  ad,
  isMobile,
  onDismiss,
  onTrackTelemetry,
}: AdultAdGridItemProps) {
  const normalizedAd = useMemo(() => ({ ...ad, widthPx: null }), [ad]);
  const handleClose = useCallback(() => onDismiss(ad), [ad, onDismiss]);
  const handleTrack = useCallback(
    (evt: AdTelemetryEvent) => onTrackTelemetry(ad.id, evt),
    [ad.id, onTrackTelemetry],
  );
  return (
    <div className="flex min-w-0 w-full max-w-full items-center justify-center overflow-hidden rounded-xl [&>div]:w-full [&>div]:max-w-full [&_img]:w-full [&_img]:max-w-full">
      <AdBox
        ad={normalizedAd}
        isMobile={isMobile}
        compact
        onClose={handleClose}
        onTrack={handleTrack}
      />
    </div>
  );
});

export type AdultAdPlacement =
  | "header_banner"
  | "inline_section"
  | "mid_double"
  | "bottom_double";

export interface AdultAdGridProps {
  placement?: AdultAdPlacement;
  showNotice?: boolean;
  notice?: ReactNode;
  maxItems?: number;
  className?: string;
}

const DEFAULT_MAX_ITEMS = 4;

const DEFAULT_NOTICE = (
  <>
    Không gian giải trí dành riêng cho người đủ 18 tuổi. Nhấn{" "}
    <kbd className="rounded border border-amber-500/40 bg-amber-500/10 px-1 py-0.5 font-mono text-[10px] font-semibold text-amber-200">
      Esc
    </kbd>{" "}
    để thoát nhanh. Phát hiện nội dung vi phạm hoặc cần gỡ bỏ?{" "}
    <Link
      href="/phim18/yeu-cau-go-bo"
      prefetch={false}
      className="font-semibold text-amber-200 underline underline-offset-2 transition-colors hover:text-amber-100"
    >
      Báo cáo &amp; yêu cầu gỡ bỏ
    </Link>{" "}
    hoặc{" "}
    <Link
      href="/phim18/lien-he"
      prefetch={false}
      className="font-semibold text-amber-200 underline underline-offset-2 transition-colors hover:text-amber-100"
    >
      liên hệ hỗ trợ
    </Link>
    .
  </>
);

function AdultAdGridInner({
  placement = "header_banner",
  showNotice = false,
  notice,
  maxItems = DEFAULT_MAX_ITEMS,
  className = "",
}: AdultAdGridProps) {
  const runtime = useOptionalSiteRuntime();

  const ads = useMemo<AdItem[]>(() => {
    if (!runtime || !runtime.adsEnabled || !runtime.adsConfig.masterEnabled) {
      return [];
    }
    const items = runtime.getAds(placement as AdPlacementType);
    const seen = new Set<string>();
    const out: AdItem[] = [];
    for (const ad of items) {
      if (!ad?.id || seen.has(ad.id)) continue;
      seen.add(ad.id);
      out.push(ad);
      if (out.length >= maxItems) break;
    }
    return out;
  }, [maxItems, placement, runtime]);

  if (ads.length === 0 && !showNotice) {
    return null;
  }

  return (
    <div className={`w-full max-w-full space-y-2.5 ${className}`}>
      {showNotice && (
        <div
          role="note"
          className="adult-ad-notice rounded-xl border border-dashed border-amber-500/45 bg-amber-500/[0.06] px-4 py-2.5 text-center text-xs leading-relaxed text-amber-200/90"
        >
          {notice ?? DEFAULT_NOTICE}
        </div>
      )}

      {ads.length > 0 && runtime && (
        <section
          aria-label="Đối tác quảng cáo"
          className="grid w-full max-w-full grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-2.5"
        >
          {ads.map((ad) => (
            <AdultAdGridItem
              key={ad.id}
              ad={ad}
              isMobile={runtime.isMobile}
              onDismiss={runtime.dismissAd}
              onTrackTelemetry={runtime.trackTelemetry}
            />
          ))}
        </section>
      )}
    </div>
  );
}

export const AdultAdGrid = memo(AdultAdGridInner);
