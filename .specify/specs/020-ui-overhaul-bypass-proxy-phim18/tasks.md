# Tasks 020

- [x] Tao nhanh `feat/ui-ux-overhaul-and-bypass-toggle` va viet bo spec/plan/tasks 020.
- [x] **T1 (Backend)**: Them `directPlaybackBypassProxy` vao `HlsStripRules` (`StreamingInfraModels.java`), dong bo `hls-rules.json`, them `kvp1202`/`kkphimplayer`, audit log.
- [x] **T2 (Admin & Stream Routing)**: Them toggle toan cuc trong `HlsRulesPanel.tsx`, cap nhat `ad-strip-config.ts`, `cms-streaming-types.ts`, `opaque-url.ts`, `stream.ts`, `api.ts`, SSR routes, `m3u8-cleaner.ts` (key/map leak + pre-roll header key), `usePlayer.ts` (HTTP error), `/api/img/[token]` (CDN cache headers), `api/movies/[slug]` (`private, no-store` khi bypass).
- [x] **T3 (Home, Top 10, Marquee, Perf, Mobile/TV)**: Cap nhat `globals.css`, `MovieCard.tsx`, `MovieCarousel.tsx`, `DynamicHomeClient.tsx`, `PosterMarqueeBackdrop.tsx`, `FeaturedSpotlightStrip.tsx`, `MobileBottomNav.tsx`, `phimhay/loading.tsx`.
- [x] **T4 (Detail Hero & Skeleton)**: Cap nhat `MovieInfoClient.tsx` va `phim/[slug]/loading.tsx`.
- [x] **T5 (Phim 18+ Redesign)**: Cap nhat `AdultShellChrome.tsx`, tao `AdultAdGrid.tsx`, cap nhat `AdultVideoCard.tsx`, `phim18/page.tsx`, `phim18/tim-kiem/page.tsx`, `phim18/tai-khoan/page.tsx`.
- [x] **T6 (Verify)**: Review song song (Code Logic + Security), va cac loi review, chay test/lint/tsc/build sau cung.
