# Spec 020: UI/UX Overhaul (Zynflix / xNhau Refs), Perf, Marquee, Global Bypass Toggle & Mobile/TV Polish

- **Trang thai**: In Progress
- **Nhanh**: `feat/ui-ux-overhaul-and-bypass-toggle`
- **Rang buoc**:
  - Giu nguyen he thong da mau trong Admin (`--brand`, `--surface`, `--canvas`, `--fg`, `--muted`, `--border`), khong ep mau tim/hong co dinh.
  - Khong doan so lieu; moi toi uu bam sat ket qua do thuc te tren `zynflix.xyz`, `meophim.net`, va 7 anh tham chieu cua nguoi dung.
  - React Compiler TAT — memo hoa thu cong o component lap nhieu.

## Muc tieu & Pham vi

1. **Cong tac Admin toan cuc `directPlaybackBypassProxy`** (bat/tat trong `HlsRulesPanel`):
   - Khi BAT: bo qua `/api/stream/clean-m3u8`, gui thang `linkM3u8` goc cho `hls.js` tren trinh duyet (khac phuc VPS bi GeoIP 404 nhu `vuaphim6`).
   - Kem canh bao ro 3 danh doi ngay trong UI Admin (hien lai QC SSAI, lo domain nguon, mat cat manifest 10 phut phia server cho Khach).
   - Mac dinh `false` de giu nguyen hanh vi cu cho moi he thong dang chay.
2. **Toi uu do muot cuon & tai anh** (giai quyet dung hinh tren `/phimhay`):
   - Bo `backdrop-blur-sm` tren 5 badge cua `MovieCard` (giam tu ~283 xuong ~15 lop blur).
   - Tat scramble chu `<h2>` khi cuon tren `MovieCarousel` va `FeaturedSpotlightStrip`.
   - Them `content-visibility: auto` cho carousel ngoai man hinh.
   - Giam tai `.seasonal-movie-card` (`filter`, bong nhieu lop).
   - `prefetch={false}` tren card `<Link>`, throttle scroll `MovieCarousel` bang `rAF`, sua cat mep trai the dau.
   - Toi uu header cache Cloudflare cho `/api/img/[token]`.
3. **Thiet ke lai Top 10 (`featured-portrait`) & Tang co the phim**:
   - Top 10 theo `zynflix.xyz` (anh 1): 5 the/hang desktop (`2` mobile), vat cheo xen ke dinh (`clip-path`), dai badge mau dac o giua day poster (`VS`, `TM`, `LT`/`SN`), so thu tu vien rong 4 huong `text-shadow` + 2 dong ten phim, 2 nut mui ten doc xep chong ben phai.
   - The thuong to hon: `~168px` mobile (2 cot gon, het de badge), `~196-216px` desktop.
4. **Hero Banner trang thong tin phim, Badge, Luoi tap & Skeleton Load** (anh 2, 3, 4):
   - Halftone dot-matrix (`hidden xl:block`) + gradient 4 canh + thanh kinh nhe (`backdrop-blur-[1px]`) + CTA `Xem Ngay` (khoa chieu rong tranh tran o `1920px`).
   - The May chu active co vach sang day + nut dao thu tu `Moi nhat truoc` + luoi tap 6 cot rong (`44px`).
   - Pill trang thai cam ho phach co icon xoay + skeleton shimmer khop layout cho `/phimhay` va `/phim/[slug]`.
5. **PosterMarqueeBackdrop ro hon nhung van giu tuong phan poster** (anh 5, 6, 7):
   - Nang opacity nen marquee (`0.42 -> 0.58`, `/phim18` `0.22 -> 0.52`), `brightness-[0.88] contrast-[1.08]`, scrim nhe hon de thay ro poster di chuyen ma chu/poster phia truoc van sac net.
6. **Chuyen dong UI/UX Pro Max & Emil Kowalski**:
   - Curves `--ease-out`, `--ease-in-out`, `--ease-drawer`; press feedback `:active scale(0.96)` `< 160ms`; khong `scale(0)`; composite-only (`transform`, `opacity`).
7. **Toi uu Mobile & Smart TV**:
   - Sua cat muc thu 6 tren `MobileBottomNav`.
   - Gan `data-tv-focus="true"` + scroll-into-view tren `MovieCard`, `MovieCarousel`, tap/server buttons.
8. **Thiet ke lai `/phim18` theo 4 anh tham chieu `xNhau` (bam token web chinh)**:
   - Thanh nav ngang icon nhieu mau (`AdultShellChrome`).
   - Khung thong bao vien net dut vang cam + luoi quang cao `2x2` sach se (`PlacementSlot` / `AdultAdGrid`).
   - The video `16:9` gon (HD/badge, thoi luong, 2 dong tieu de, tac gia + tich xanh + `% thich` xanh la, thoi gian + luot xem).
   - Tim kiem: chip ngang thanh vien khop tu khoa + luoi quang cao `2x2` + filter + phan trang.
   - Tai khoan: bo cuc 2 cot (noi dung trai, menu doc phai voi avatar vong tron sang).
9. **Va them loi an toan o stream proxy**:
   - Khong ro `#EXT-X-KEY` / `#EXT-X-MAP` tu segment QC sang segment phim that (`m3u8-cleaner.ts`).
   - Hien ma loi HTTP (`502`, `404`, `403`) ro rang tren `usePlayer.ts`.
