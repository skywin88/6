# Spec 021: UX/UI Polish, Auth Persistence, Admin Personas, Viewer Permissions Matrix, AI Bot & Phim18 Sync

- **Trang thai**: In Progress
- **Nhanh**: `feat/ui-ux-overhaul-and-bypass-toggle`
- **Cach trien khai**: 3 dot tuan tu (Dot 1 -> Dot 2 -> Dot 3), song song cac module doc lap ben trong tung dot.

## Dot 1 — Sua loi goc & Lam sach dieu huong
1. **Loi vang dang nhap (giu `enforceSingleSession = true`)**:
   - `deploy.sh`: tu dong sinh va luu `VIEWER_SESSION_SECRET`, `ADMIN_SESSION_SECRET` vao `.env` (giong `deploy/gcp_deploy.sh`).
   - Helper `resolveCookieDomain(host)` linh hoat theo moi ten mien thay doi (bo port, bo `www.` neu la domain multi-label hop le, bo qua `localhost`/IP) va ap dung dong nhat khi set/clear cookie o `session/route.ts`, `pulse/route.ts`, `avatar/route.ts`.
   - `POST /api/auth/session` (`action: "guest"`): khong ghi de cookie `mode === "user"` dang hop le.
2. **10 tai khoan persona ngau nhien cho phim Admin / `r2-sync` & loi kenh 404 / `99Phim`**:
   - Pool 10 persona Viet co dinh (`persona-01`..`persona-10`, ten, handle, avatar SVG/mau, ngay tham gia, bio) trong backend; `r2-sync` va Admin upload mac dinh gan on dinh 1 persona (co tuy chon `uploaderUserId` khi Admin upload/tao).
   - `AdultLeaderboardService`: tra dung ho so & danh sach phim cho ca 10 persona (het 404 `/phim18/kenh/r2-sync` va het fallback `"RapPhim 18+"`).
   - `adult-api.ts`: chuan hoa `videoCount` tu `uploadsApproved`.
   - `studio-types.ts` & `BotHistoryService.java`: sanitize/thay `99Phim` -> `VuaPhim`.
   - `SiteFooter.tsx` / `SignalContact.tsx`: dam bao QR khong de noi dung tren mobile.
3. **Sua responsive mobile `/phim18/tai-khoan` (Anh 2)**:
   - Them `min-w-0` cho `<aside>` de grid 1 cot khong bi gian ngang va khong cat tab `Ho so Uploader` / badge `MOD`.
   - Them gutter an toan cho khung canh `AvatarWithFrame` o mobile/sidebar de khong tran mep trai va khong de ten `anhuy`/`@u_admin`.
4. **Lam sach `/duyet` (Anh 14 & 15)**:
   - Go bo ca 2 `PosterMarqueeBackdrop` trong `duyet/page.tsx` (`header` va `FeaturedSpotlightStrip`).
   - Thay hang 5 `<select>` tho o `BrowseFilterBar.tsx` bang nut `Bo loc` dong/mo muot bang pill buttons (dong bo `/phim18`).
5. **Bo o tim kiem inline `/phim18` & dung modal search tu thanh dieu huong (Anh 12 & 13)**:
   - Bo inline search o `phim18/page.tsx`, `phim18/tim-kiem/page.tsx`, `AdultCatalogBrowser.tsx`.
   - Chuan hoa modal search cua `AdultShellChrome.tsx` giong `QuickSearchModal` (Anh 13) va nut tim kiem tren nav/mobile, tach rieng kho API 18+.
   - Sua `Moi nhat` control trong `AdultCatalogBrowser.tsx` (custom pill/select khong bi ep 16px tho).

## Dot 2 — Nang cap UI/UX, Hieu ung & Bang xep hang
1. **Vet sang chay quanh nut Server & Tap dang chon (Anh 1)**:
   - CSS GPU-friendly border light (`@property --beam-angle` + `conic-gradient` mask / fallback an toan) ap dung cho active Server va active Episode o `MovieWatchClient.tsx` va `MovieInfoClient.tsx`.
2. **Bo cuc PC 2 cot trang xem phim (Anh 3)**:
   - `lg+`: trai (`minmax(0,1fr)`) player + action bar + tab `Binh luan / Chuong / Danh gia`; phai (`340px-380px`) thong tin phim gon (poster, ten, badge, trang thai, gioi thieu, meta) + `Chon Server` + `Danh sach tap` cuon duoc ngay canh player.
3. **Hero sang + bo halftone + nut `Xem Ngay` mobile len tren mo ta (Anh 6 & 8)**:
   - `MovieInfoClient.tsx`: bo lop halftone, giam manh 4 lop veil toi (backdrop `opacity-95` + gradient mem).
   - Tren mobile `< md`: `Xem Ngay` + 4 nut icon nam ngay duoi poster/ten/badge, TREN `Gioi thieu`.
4. **Chu banner gon hon + hieu ung "tua nguoc nha khoi" 1.5s + toi uu TV (Anh 4)**:
   - `FeaturedSpotlightStrip.tsx`: giam co chu tieu de (`compact`: `text-base sm:text-lg lg:text-xl 3xl:text-2xl`; default: `text-lg sm:text-2xl lg:text-[26px] 3xl:text-3xl`), scrim gon hon.
   - Keyframe `.banner-smoke-reveal` (1.5s, `clip-path` tu trai sang phai + `blur(8px) -> 0` + `translate3d`, `prefers-reduced-motion`).
5. **Popup thoat khi dang xem phim (PC & mobile, tat ca player)**:
   - Hook `useExitWatchGuard.ts`: ket hop `beforeunload` (dong tab/F5) + chan click link noi bo & `popstate` (Back) hien modal xac nhan dep (`Tiep tuc xem` / `Roi khoi trang`, luu tien do truoc khi roi).
   - Gan cho `MovieWatchClient.tsx`, `AdultWatchClient.tsx`, `ShortDramaPlayer.tsx`.
6. **Bang xep hang `/phim18/bang-xep-hang` (Anh 11)**:
   - Backend: ho tro `period` (`day|week|month|all`), cap **Top 100**, luu snapshot `previousWinners` (Top 3 ky truoc) tai `data/adult-leaderboard-snapshots.json`.
   - Frontend: buc 1-2-3 cao thap khac nhau voi **vong nguyet que SVG vang/bac/dong**, muc *"Doat giai ky truoc"*, danh sach Top 4-100, chuan hoa field JSON (`uploadCount`, `viewCount`, `likeCount`, `nameTier`) + token mau he thong.

## Dot 3 — Tinh nang lon & Dong bo toan he thong
1. **Trang Admin ma tran quyen doc lap `Thuong | VIP | MOD` (+ cong chat luong 4K)**:
   - Backend: `ViewerPermissionsModels.java`, `ViewerPermissionsService.java` (luu `data/viewer-permissions.json`), public GET `/api/v1/streaming/viewer-permissions`, admin GET/PUT `/api/v1/admin/v2/viewer-permissions` (RBAC `users:view`/`users:edit`).
   - 3 cot doc lap (`normal`, `vip`, `mod`) voi 17 quyen: `hideAds`, `maxQuality` (`4k|1080p|720p`), `watchRoomMaxMembers`, `watchRoomMaxRooms`, `watchRoomPublic`, `watchRoomVoice`, `watchRoomModeration`, `shortDramaUnlockAll`, `avatarGif`, `customProfileBg`, `profileBgGif`, `chatGif`, `stickers`, `chatCooldownMs`, `forumModeration`, `aiBotDailyQuota`, `uploadMaxMb`.
   - Noi enforcement backend (`AdminStateAdsExtension`, `WatchRoomService`, `BotHistoryService`, `ViewerAuthService`, `CommunityForumService`, `ShortDramaService`) + cap chat luong `maxQuality` tren `VideoPlayer`/`usePlayer`.
   - Frontend Admin: `ViewerPermissionsPanel.tsx` + route proxy `/api/admin/viewer-permissions` + tab trong `UsersWorkspace`.
2. **Nang cap AI Bot `@vuaphimbot` (Anh 5)**:
   - Loi chao moi: *"Xin chao ban! Toi la AI cute nhat the gioi day!..."*
   - Bo tri thuc FAQ noi bo (`bot-site-faq.ts`) giai dap cach doi avatar, nen, giao dien, tai/dang video, phong xem chung, VIP/MOD, bao loi, lien he, TV QR, thoat nhanh `Esc`, quyen rieng tu...
   - Mo rong bo trich xuat tu khoa/chu de linh hoat (khoa hoc, pharaoh, khung long, sinh ton, xuyen khong, tam ly toi pham...) tim thang tren toan kho phim khi taxonomy khong khop; mo rong quick chips.
   - Cap nhat system prompt Gemini de tra loi chinh xac theo FAQ va du lieu phim that.
3. **Dong bo `/phim18/xem/[slug]` 100% voi giao dien chinh (Anh 10)**:
   - Dong bo theo token `--brand`, `--surface`, `--canvas`, `--fg`, `--border` (chi giu mau do cho `Thoat nhanh` va nhan `18+`).
   - Can doi chieu cao & bo goc nut `Dang ky kenh` cung cac nut hanh dong (`Thich`, `Khong thich`, `Luu`, `Xem chung`, `Bao cao`).
