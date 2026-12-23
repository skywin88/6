# Plan 020: Architecture & File Ownership

Chia thanh 5 nhom file doc lap de chay song song va tranh xung dot:

1. **Backend (`backend/`)**
   - `StreamingInfraModels.java`: them `boolean directPlaybackBypassProxy` (mac dinh `false`) vao `HlsStripRules`, them `"kvp1202"`, `"kkphimplayer"` vao `DEFAULT_CONVERT_HOST_MARKERS`.
   - `backend/data/hls-rules.json`: dong bo `directPlaybackBypassProxy: false` va `convertHostMarkers`.
   - Unit test Java (`HlsStripRules` / `StreamingInfraService`).

2. **Stream Proxy, Admin Toggle & Player**
   - `ad-strip-config.ts`, `cms-streaming-types.ts`, `HlsRulesPanel.tsx`: them truong + checkbox toan cuc `directPlaybackBypassProxy` + canh bao 3 danh doi.
   - `opaque-url.ts`: `maskPublicPayload(data, inheritedSource, { bypassStreamProxy })` giu tuong thich nguoc.
   - `api.ts`, `app/api/movies/[slug]/route.ts`, `app/phim/[slug]/page.tsx`, `app/xem-phim/[slug]/[episodeSlug]/page.tsx`: doc `getAdStripConfigAsync().directPlaybackBypassProxy` (cache RAM 30s) truyen vao `maskPublicPayload`.
   - `stream.ts`: `resolvePlayableStream(..., { bypassProxy })` giu nguyen URL goc khi bat bypass.
   - `m3u8-cleaner.ts`: tranh ro `#EXT-X-KEY` / `#EXT-X-MAP` tu segment QC sang phim that.
   - `usePlayer.ts`: lo ma loi HTTP thuc te thay vi ket "Dang tai video...".
   - `app/api/img/[token]/route.ts`: cap nhat header cache hop Cloudflare CDN (`s-maxage=604800`).

3. **Core Home, Cards, Top 10, Marquee, Perf, Mobile Nav & TV**
   - `globals.css`: motion tokens (`--ease-out`, `--ease-in-out`, `--ease-drawer`), tactile `.motion-btn`, Top 10 diagonal slant & stroke rank classes, `.carousel-cv` (`content-visibility: auto`), giam tai `.seasonal-movie-card`.
   - `MovieCard.tsx`: bo 5× `backdrop-blur-sm`, Top 10 design kieu `zynflix` (vat cheo xen ke, badge mau dac giua day, so vien rong), `prefetch={false}`, `data-tv-focus="true"`, tranh de badge mobile.
   - `MovieCarousel.tsx`: tang co the thuong (`~168px` mobile / `~200px` desktop), Top 10 5 the/hang + 2 nut mui ten doc ben phai, tat scramble `<h2>`, rAF-throttle scroll listener, sua cat mep trai, scroll-into-view khi focus TV.
   - `DynamicHomeClient.tsx`: gan `.carousel-cv` cho section ngoai man hinh dau.
   - `PosterMarqueeBackdrop.tsx` & `FeaturedSpotlightStrip.tsx`: tang do ro nen marquee (`0.58`, `brightness-[0.88] contrast-[1.08]`, scrim can bang) + tat scramble `<h2>`.
   - `MobileBottomNav.tsx`: sua cat muc thu 6 sau nut Ca nhan.
   - `phimhay/loading.tsx`: skeleton shimmer khop layout Hero + Top 10 + Carousel.

4. **Movie Detail Page**
   - `MovieInfoClient.tsx`: Hero halftone dot-matrix (`hidden xl:block`) + gradient 4 canh + thanh kinh nhe (`backdrop-blur-[1px]`) + khoa `max-w` cho nut `Xem Ngay` (khong tran `1920px`); pill trang thai cam ho phach xoay (`animate-spin`); dai badge 2 hang; the May chu active co vach sang day + nut dao thu tu tap (`Moi nhat truoc`) + luoi tap 6 cot rong (`44px`).
   - `phim/[slug]/loading.tsx`: skeleton khop layout moi.

5. **Phim 18+ Redesign**
   - `AdultShellChrome.tsx`: thanh nav ngang icon nhieu mau ro nghia (theo anh 3), giu nguyen Quick Exit & sidebar rail.
   - `AdultAdGrid.tsx`: khung thong bao vien net dut vang cam + luoi banner quang cao `2x2` (doc tu `PlacementSlot` / runtime ads).
   - `phim18/page.tsx`: gan `AdultAdGrid`, tang `PosterMarqueeBackdrop` len `opacity-[0.52]`, toi uu khoang cach/responsive.
   - `AdultVideoCard.tsx`: bo tri nhan sach se theo anh 1/4, bo blur thua, giu nguyen hover preview.
   - `phim18/tim-kiem/page.tsx`: them `AdultAdGrid` va chip ngang thanh vien khop tu khoa.
   - `phim18/tai-khoan/page.tsx`: chuan hoa bo cuc 2 cot (noi dung trai, menu doc phai voi avatar vong tron sang).
