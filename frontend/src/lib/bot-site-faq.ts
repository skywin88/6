// Bo tri thuc FAQ / huong dan su dung website VuaPhim cho @vuaphimbot.
// Moi duong dan va tinh nang deu doi chieu voi routes thuc te trong frontend/src/app.

export interface SiteFaqEntry {
  id: string;
  label: string;
  /** Cum tu khoa chinh da chuan hoa khong dau, diem cao khi khop nguyen cum. */
  strongPatterns: string[];
  /** Tu khoa bo tro de cong diem khi nguoi dung dat cau hoi tu nhien. */
  keywords: string[];
  /** Duong dan thuc te lien quan (chi de tham khao / hien thi trong tom tat prompt). */
  routes: string[];
  reply: string;
  followUpChips: string[];
}

export interface SiteFaqMatch {
  id: string;
  label: string;
  score: number;
  routes: string[];
  reply: string;
  followUpChips: string[];
}

const DEFAULT_FAQ_CHIPS = [
  "Đổi ảnh đại diện",
  "Cách tải video",
  "Phim khoa học",
  "Phim khủng long",
  "Liên hệ hỗ trợ",
];

const QUESTION_CUES = [
  "cach",
  "lam sao",
  "lam the nao",
  "huong dan",
  "o dau",
  "nhu the nao",
  "tai sao",
  "vi sao",
  "giup minh",
  "giup toi",
  "cho minh hoi",
  "cho toi hoi",
  "ho tro",
  "muon hoi",
  "muon doi",
  "muon tai",
  "muon dang",
  "muon tao",
  "khong thay",
  "khong biet",
  "bi loi",
  "co tinh nang",
  "la gi",
  "quyen loi",
  "quy trinh",
  "tinh nang",
];

const MOVIE_SEARCH_GUARD_RE =
  /\b(tim phim|phim ve|chu de phim|phim giong|goi y phim|de xuat phim|muon xem phim|co phim nao|xem phim gi|phim nao hay|phim hay ve)\b/;

export const SITE_FAQ_ENTRIES: SiteFaqEntry[] = [
  {
    id: "avatar",
    label: "Đổi ảnh đại diện",
    strongPatterns: [
      "doi anh dai dien",
      "doi avatar",
      "thay anh dai dien",
      "thay avatar",
      "cap nhat avatar",
      "upload avatar",
      "avatar gif",
      "anh dai dien gif",
      "anh dai dien dong",
    ],
    keywords: ["avatar", "anh dai dien", "ho so", "cat anh", "crop"],
    routes: ["/ho-so"],
    reply:
      "Để đổi ảnh đại diện siêu xinh, bạn vào trang `/ho-so` nha ✨ Tại đó bạn chọn ảnh từ thiết bị (tối đa **5MB**), kéo chỉnh khung cắt ảnh rồi bấm lưu là xong ngay! Ảnh đại diện động (GIF) sẽ khả dụng theo quyền VIP/MOD của tài khoản bạn.",
    followUpChips: ["Đổi ảnh nền hồ sơ", "Quyền lợi VIP / MOD", "Cách đổi giao diện", "Phim khoa học"],
  },
  {
    id: "profile-bg",
    label: "Đổi ảnh nền hồ sơ",
    strongPatterns: [
      "doi anh nen",
      "doi nen ho so",
      "thay anh nen",
      "anh nen ho so",
      "banner ho so",
      "anh bia ho so",
      "hinh nen ho so",
      "nen gif",
    ],
    keywords: ["anh nen", "banner", "anh bia", "hinh nen", "ho so", "vip", "mod"],
    routes: ["/ho-so"],
    reply:
      "Bạn vào `/ho-so` để tuỳ chỉnh ảnh nền (banner) hồ sơ cá nhân nha 🎨 Quyền đổi ảnh nền hồ sơ (và ảnh nền động GIF nếu được bật) dành cho tài khoản **VIP / MOD** theo cấu hình quyền của Admin. Bạn có thể chọn vùng cắt ảnh trực tiếp trước khi lưu!",
    followUpChips: ["Đổi ảnh đại diện", "Quyền lợi VIP / MOD", "Cách đổi giao diện", "Phim khủng long"],
  },
  {
    id: "theme",
    label: "Đổi giao diện / Sáng tối",
    strongPatterns: [
      "doi giao dien",
      "doi mau",
      "che do sang",
      "che do toi",
      "sang toi",
      "dark mode",
      "light mode",
      "giao dien sang",
      "giao dien toi",
      "theme vip",
      "doi theme",
      "chinh mau",
    ],
    keywords: ["giao dien", "theme", "mau sac", "nen sang", "nen toi"],
    routes: ["/ho-so"],
    reply:
      "VuaPhim hỗ trợ chuyển nhanh chế độ **Sáng / Tối** ngay bằng nút đổi giao diện (icon mặt trời / mặt trăng) trên thanh điều hướng bên trái hoặc trên trang `/login` ✨ Nếu bạn có quyền **VIP**, bạn còn có thể bật/tắt chủ đề VIP riêng trong trang `/ho-so` nữa đó! (Bộ màu mặc định toàn trang do Admin thiết lập.)",
    followUpChips: ["Đổi ảnh đại diện", "Đổi ảnh nền hồ sơ", "Quyền lợi VIP / MOD", "Chủ đề Ai Cập / Pharaoh"],
  },
  {
    id: "upload-video",
    label: "Tải / đăng video lên",
    strongPatterns: [
      "tai video",
      "dang video",
      "upload video",
      "cach dang",
      "cach tai video",
      "muon dang video",
      "gui kiem duyet",
      "kiem duyet video",
      "dang clip",
    ],
    keywords: ["upload", "dang video", "tai len", "kiem duyet", "reels", "studio"],
    routes: ["/phim18/dang-video", "/phim18/quy-dinh"],
    reply:
      "Để đăng video do bạn sở hữu bản quyền, hãy đăng nhập, xác nhận đủ 18 tuổi rồi vào `/phim18/dang-video` nha 🎬 Quy trình gồm: chọn loại (`REELS` hoặc `MOVIE_18`) → nhập tiêu đề, mô tả, thể loại, ảnh bìa → tải tệp video → tích đủ cam kết nội dung & bản quyền → gửi **kiểm duyệt**. Video hợp lệ sẽ được duyệt trước khi hiển thị công khai (xem quy định tại `/phim18/quy-dinh`).",
    followUpChips: ["Liên hệ hỗ trợ", "Bảng xếp hạng", "Khoá PIN lịch sử 18+", "Phim khoa học"],
  },
  {
    id: "watch-room",
    label: "Phòng Xem chung",
    strongPatterns: [
      "xem chung",
      "phong xem chung",
      "tao phong",
      "tham gia phong",
      "watch room",
      "watch party",
      "coi chung",
      "ma phong",
    ],
    keywords: ["phong", "xem chung", "moi ban", "dong bo", "voice"],
    routes: ["/xem-chung", "/phim18/xem-chung"],
    reply:
      "Bạn muốn rủ bạn bè xem phim đồng bộ cùng nhau? Vào `/xem-chung` để **tạo phòng mới** hoặc nhập mã phòng để tham gia nha 🍿 (Khu vực 18+ có sảnh riêng tại `/phim18/xem-chung`.) Giới hạn số người trong phòng, số phòng tối đa và tính năng mở phòng công khai/voice tuỳ theo quyền **Thường / VIP / MOD**.",
    followUpChips: ["Quyền lợi VIP / MOD", "Cộng đồng & kết bạn", "Tìm & lọc phim", "Top 10 hôm nay"],
  },
  {
    id: "vip-mod",
    label: "Quyền lợi VIP / MOD",
    strongPatterns: [
      "quyen loi vip",
      "quyen loi mod",
      "nang cap vip",
      "tai khoan vip",
      "tai khoan mod",
      "het quang cao",
      "an quang cao",
      "tat quang cao",
      "quota bot",
      "luot hoi bot",
      "han muc bot",
      "vip co gi",
      "mod co gi",
      "chat luong 4k",
    ],
    keywords: ["vip", "mod", "quang cao", "han muc", "quota", "4k", "quyen loi"],
    routes: ["/ho-so"],
    reply:
      "Hạng tài khoản **Thường / VIP / MOD** trên VuaPhim có bảng quyền lợi do Admin cấu hình độc lập ✨ Các quyền tiêu biểu gồm: **ẩn quảng cáo**, **chất lượng phát tối đa (720p/1080p/4K)**, **hạn mức chat @vuaphimbot mỗi ngày** (mặc định thường 30 lượt, VIP 80 lượt), **ảnh đại diện GIF & ảnh nền hồ sơ**, **quyền tạo/mở rộng phòng xem chung**, **mở khoá phim ngắn** và **nhãn/hỗ trợ kiểm duyệt** cho MOD. Bạn kiểm tra trạng thái tài khoản tại `/ho-so` nha!",
    followUpChips: ["Đổi ảnh đại diện", "Đổi ảnh nền hồ sơ", "Phòng Xem chung", "Liên hệ hỗ trợ"],
  },
  {
    id: "login-tv",
    label: "Đăng nhập & Smart TV QR",
    strongPatterns: [
      "cach dang nhap",
      "cach dang ky",
      "tao tai khoan",
      "dang nhap tv",
      "smart tv",
      "quet qr tv",
      "dang nhap bang qr",
      "ma qr tv",
      "tv confirm",
      "xem tren tivi",
      "xem tren tv",
    ],
    keywords: ["dang nhap", "dang ky", "tai khoan", "smart tv", "tivi", "qr"],
    routes: ["/login", "/tv", "/tv-confirm"],
    reply:
      "Bạn đăng nhập hoặc tạo tài khoản mới tại `/login` nha 🔑 Để đăng nhập nhanh trên **Smart TV**: mở `/tv` trên TV để lấy mã QR → dùng điện thoại đã đăng nhập quét mã (hoặc truy cập `/tv-confirm`) và bấm xác nhận là TV tự đồng bộ tài khoản luôn!",
    followUpChips: ["Bị văng đăng nhập", "Lưu phim & lịch sử", "Phòng Xem chung", "Top 10 hôm nay"],
  },
  {
    id: "session-logout",
    label: "Bị văng đăng nhập / lỗi phiên",
    strongPatterns: [
      "vang dang nhap",
      "bi vang",
      "tu dang xuat",
      "bi dang xuat",
      "mat dang nhap",
      "loi phien",
      "het phien",
      "het han phien",
      "phien dang nhap",
    ],
    keywords: ["dang xuat", "phien", "session", "cookie", "dang nhap lai"],
    routes: ["/login"],
    reply:
      "Nếu bạn bị văng đăng nhập, nguyên nhân thường là: VuaPhim bật **bảo vệ 1 phiên đăng nhập** (đăng nhập ở thiết bị khác sẽ làm phiên cũ hết hiệu lực), trình duyệt tự xoá cookie, hoặc máy chủ vừa làm mới phiên. Bạn chỉ cần vào `/login` đăng nhập lại và kiểm tra không dùng chế độ ẩn danh hay xoá cookie tự động nha. Nếu vẫn lặp lại, hãy nhắn đội ngũ qua nút **Signal** ở chân trang!",
    followUpChips: ["Đăng nhập & Smart TV QR", "Liên hệ hỗ trợ", "Quyền lợi VIP / MOD", "Chọn ngẫu nhiên"],
  },
  {
    id: "playback-error",
    label: "Lỗi xem phim / báo lỗi tập",
    strongPatterns: [
      "khong xem duoc",
      "loi phim",
      "loi tap",
      "bao loi",
      "doi server",
      "giat lag",
      "man hinh den",
      "khong co tieng",
      "mat hinh",
      "loi 404",
      "loi 502",
      "link hong",
      "tap hong",
      "buffer",
      "dung hinh",
    ],
    keywords: ["bao loi", "server", "lag", "giat", "khong phat", "404", "502", "loi"],
    routes: ["/duyet"],
    reply:
      "Ôi đừng lo, nếu tập phim bị lỗi `404`/`502`, đứng hình hoặc giật lag bạn thử ngay 3 bước nha 🛠️\n1. Bấm chuyển sang **Server khác** ngay cạnh khung phát video.\n2. Tải lại trang hoặc giảm độ phân giải một mức nếu mạng chậm.\n3. Bấm nút **Báo lỗi tập phim** ngay dưới/cạnh player để Admin sửa sớm nhất cho bạn!",
    followUpChips: ["Liên hệ hỗ trợ", "Tìm & lọc phim", "Quyền lợi VIP / MOD", "Top 10 hôm nay"],
  },
  {
    id: "search-filter",
    label: "Tìm & lọc phim",
    strongPatterns: [
      "cach tim phim",
      "cach loc phim",
      "loc the loai",
      "loc quoc gia",
      "loc nam",
      "ctrl k",
      "cmd k",
      "phim tat tim kiem",
      "bo loc",
    ],
    keywords: ["tim kiem", "loc", "the loai", "quoc gia", "ctrl", "duyet"],
    routes: ["/duyet", "/tim-kiem"],
    reply:
      "Bạn có thể tìm phim cực nhanh bằng phím tắt **`Ctrl+K`** (hoặc `Cmd+K` trên Mac) ở bất kỳ trang nào 🔍 Hoặc vào `/duyet` rồi mở nút **Bộ lọc** để lọc theo thể loại, quốc gia, năm phát hành và sắp xếp. Bạn cũng có thể nhắn thẳng chủ đề mình thích ngay tại đây (ví dụ: *phim khoa học*, *khủng long*, *pharaoh*) để mình tìm giùm nha!",
    followUpChips: ["Phim khoa học", "Phim khủng long", "Chủ đề Ai Cập / Pharaoh", "Lưu phim & lịch sử"],
  },
  {
    id: "library-history",
    label: "Lưu phim & lịch sử",
    strongPatterns: [
      "luu phim",
      "phim da luu",
      "xem tiep",
      "lich su xem",
      "lich su tim kiem",
      "xoa lich su",
      "danh sach yeu thich",
      "bo suu tap",
      "tim lai phim",
    ],
    keywords: ["da luu", "dang xem", "lich su xem", "lich su tim kiem", "bookmark"],
    routes: ["/da-luu", "/dang-xem", "/lich-su-tim-kiem"],
    reply:
      "Mọi phim bạn đánh dấu và xem dở đều được gom gọn ở đây nè 📌\n• Phim đã lưu: `/da-luu`\n• Đang xem / xem tiếp: `/dang-xem`\n• Lịch sử tìm kiếm: `/lich-su-tim-kiem`\nĐăng nhập tài khoản giúp giữ danh sách ổn định hơn khi bạn quay lại xem nha!",
    followUpChips: ["Đăng nhập & Smart TV QR", "Tìm & lọc phim", "Khoá PIN lịch sử 18+", "Top 10 hôm nay"],
  },
  {
    id: "quick-exit",
    label: "Thoát nhanh khu 18+",
    strongPatterns: [
      "thoat nhanh",
      "phim esc",
      "nut thoat",
      "thoat phim18",
      "thoat khu 18",
      "an nhanh",
      "panic button",
    ],
    keywords: ["thoat nhanh", "esc", "escape", "thoat"],
    routes: ["/phim18"],
    reply:
      "Khi đang ở khu vực `/phim18`, bạn chỉ cần nhấn phím **`Esc`** trên bàn phím hoặc bấm nút **Thoát nhanh** trên thanh điều hướng để rời khỏi trang tức thì nha ⚡",
    followUpChips: ["Khoá PIN lịch sử 18+", "Liên hệ hỗ trợ", "Cách đổi giao diện", "Chọn ngẫu nhiên"],
  },
  {
    id: "contact-support",
    label: "Liên hệ hỗ trợ / báo vi phạm",
    strongPatterns: [
      "lien he",
      "ho tro",
      "bao vi pham",
      "go bo",
      "go noi dung",
      "yeu cau go bo",
      "dmca",
      "ban quyen",
      "signal",
      "cham soc khach hang",
      "gui gop y",
      "gop y",
    ],
    keywords: ["lien he", "support", "vi pham", "go bo", "signal", "admin"],
    routes: ["/phim18/lien-he", "/phim18/yeu-cau-go-bo", "/phim18/quy-dinh"],
    reply:
      "Khi cần liên hệ đội ngũ VuaPhim, báo vi phạm hoặc yêu cầu gỡ nội dung, bạn có 3 kênh chính thức nè 💌\n• Nút **Signal** và mã QR ở **chân trang** toàn hệ thống.\n• Trang liên hệ khu vực 18+: `/phim18/lien-he`.\n• Gửi yêu cầu gỡ bỏ / bản quyền: `/phim18/yeu-cau-go-bo`.\n(Không bao giờ chia sẻ mật khẩu hay mã token khi nhắn hỗ trợ nha!)",
    followUpChips: ["Lỗi xem phim / báo lỗi tập", "Cách tải video", "Bị văng đăng nhập", "Top 10 hôm nay"],
  },
  {
    id: "community-friends",
    label: "Cộng đồng & kết bạn",
    strongPatterns: [
      "cong dong",
      "ket ban",
      "nhan tin",
      "tro chuyen",
      "chat ban be",
      "them ban",
      "thong bao",
      "trang ca nhan",
      "dien dan",
    ],
    keywords: ["cong dong", "ban be", "nhan tin", "chat", "forum", "thong bao"],
    routes: ["/cong-dong", "/ban-be", "/thong-bao", "/phim18/cong-dong", "/phim18/ban-be"],
    reply:
      "VuaPhim có hẳn góc kết nối cộng đồng vui lắm đó 💬\n• Diễn đàn & thảo luận: `/cong-dong` (khu 18+: `/phim18/cong-dong`).\n• Kết bạn & nhắn tin riêng: `/ban-be` (khu 18+: `/phim18/ban-be`).\n• Xem thông báo mới: `/thong-bao`.\nĐăng nhập tài khoản để tham gia thảo luận và kết bạn nha!",
    followUpChips: ["Phòng Xem chung", "Đổi ảnh đại diện", "Quyền lợi VIP / MOD", "Chọn ngẫu nhiên"],
  },
  {
    id: "audio",
    label: "Nghe Audio / sách nói",
    strongPatterns: [
      "nghe audio",
      "sach noi",
      "truyen audio",
      "audio o dau",
      "muc audio",
      "podcast",
      "doc truyen",
    ],
    keywords: ["audio", "sach noi", "nghe truyen"],
    routes: ["/audio"],
    reply:
      "Bạn muốn thư giãn bằng đôi tai? Vào ngay `/audio` để nghe **Audio / sách nói** trên VuaPhim nha 🎧 Trình phát hỗ trợ tiếp tục nghe tiện lợi và có hẹn giờ tắt ngay trong giao diện.",
    followUpChips: ["Phim Ngắn hot", "Anime mới", "Truyền hình trực tiếp", "Top 10 hôm nay"],
  },
  {
    id: "short-drama",
    label: "Phim Ngắn",
    strongPatterns: [
      "muc phim ngan",
      "phim ngan o dau",
      "xem phim ngan",
      "short drama o dau",
      "phim doc o dau",
    ],
    keywords: ["phim ngan", "short drama", "phim doc"],
    routes: ["/phim-ngan"],
    reply:
      "Kho **Phim Ngắn** (xem dọc, tập ngắn cực cuốn) nằm tại `/phim-ngan` nha 📱 Quyền mở khoá toàn bộ tập Phim Ngắn tuỳ theo cấu hình **Thường / VIP / MOD** của Admin. Bạn cũng có thể gõ *\"Phim ngắn hot\"* để mình gợi ý ngay!",
    followUpChips: ["Phim ngắn hot", "Quyền lợi VIP / MOD", "Nghe Audio / sách nói", "Anime mới"],
  },
  {
    id: "anime-hub",
    label: "Anime / Hoạt Hình",
    strongPatterns: [
      "muc anime",
      "anime o dau",
      "trang anime",
      "xem anime o dau",
      "hoat hinh o dau",
    ],
    keywords: ["anime", "hoat hinh", "donghua"],
    routes: ["/anime", "/danh-sach/hoat-hinh"],
    reply:
      "Tín đồ hoạt hình ghé ngay `/anime` (hoặc `/danh-sach/hoat-hinh`) nha 🐉 Ở đó có tìm kiếm anime phát được ngay và danh sách thịnh hành. Gõ *\"Anime mới\"* để mình chọn vài bộ cho bạn xem liền!",
    followUpChips: ["Anime mới", "Phim Ngắn", "Nghe Audio / sách nói", "Top 10 hôm nay"],
  },
  {
    id: "tv-channels",
    label: "Truyền hình trực tiếp",
    strongPatterns: [
      "truyen hinh",
      "xem tv truc tiep",
      "kenh tv",
      "kenh truyen hinh",
      "tv truc tuyen",
      "xem kenh",
    ],
    keywords: ["truyen hinh", "kenh tv", "tv live", "iptv"],
    routes: ["/truyen-hinh"],
    reply:
      "Để xem các kênh **Truyền hình trực tiếp**, bạn mở trang `/truyen-hinh` nha 📺 Lưu ý: mục này có thể được Admin ẩn/hiện tuỳ cấu hình giao diện từng thời điểm.",
    followUpChips: ["Đăng nhập & Smart TV QR", "Anime mới", "Nghe Audio / sách nói", "Top 10 hôm nay"],
  },
  {
    id: "privacy-pin",
    label: "Khoá PIN & quyền riêng tư 18+",
    strongPatterns: [
      "khoa pin",
      "ma pin",
      "dat pin",
      "doi pin",
      "tat pin",
      "pin lich su",
      "quyen rieng tu",
      "chinh sach bao mat",
      "bao mat tai khoan",
      "an lich su",
    ],
    keywords: ["pin", "rieng tu", "bao mat", "mat khau"],
    routes: ["/phim18/lich-su", "/phim18/da-luu"],
    reply:
      "Để bảo vệ sự riêng tư, khu vực `/phim18/lich-su` và `/phim18/da-luu` hỗ trợ **khoá mã PIN 4–6 chữ số** (bật/đổi/tắt trực tiếp trên màn hình khoá) 🔒 Ngoài ra bạn có thể nhấn phím **`Esc`** để thoát nhanh bất kỳ lúc nào, và xem **Chính sách bảo mật** ở chân trang.",
    followUpChips: ["Thoát nhanh khu 18+", "Lưu phim & lịch sử", "Liên hệ hỗ trợ", "Top 10 hôm nay"],
  },
  {
    id: "leaderboard",
    label: "Bảng xếp hạng",
    strongPatterns: [
      "bang xep hang o dau",
      "xem bang xep hang",
      "bxh o dau",
      "top uploader",
      "bang vang",
      "doat giai",
      "trang kham pha",
      "muc kham pha",
    ],
    keywords: ["bang xep hang", "bxh", "kham pha", "top 100", "thinh hanh"],
    routes: ["/kham-pha", "/phim18/bang-xep-hang"],
    reply:
      "Bạn xem phim thịnh hành & khám phá nổi bật tại `/kham-pha` nha 🏆 Còn bảng xếp hạng Top 100 nhà sáng tạo (theo Ngày / Tuần / Tháng / Toàn thời gian và mục *Đoạt giải kỳ trước*) nằm tại `/phim18/bang-xep-hang`!",
    followUpChips: ["Top 10 hôm nay", "Cách tải video", "Quyền lợi VIP / MOD", "Chọn ngẫu nhiên"],
  },
  {
    id: "bot-help",
    label: "Hỏi bot làm được gì",
    strongPatterns: [
      "ban lam duoc gi",
      "bot lam duoc gi",
      "ban la ai",
      "co the hoi gi",
      "hoi duoc gi",
      "huong dan su dung",
      "su dung web",
      "cach dung",
      "gioi thieu web",
    ],
    keywords: ["huong dan", "giup do", "help", "chao ban", "xin chao", "hello", "hi"],
    routes: ["/duyet", "/ho-so", "/xem-chung"],
    reply:
      "Mình là `@vuaphimbot` — AI cute nhất thế giới của VuaPhim đây ✨ Bạn có thể hỏi mình:\n• **Tìm phim theo mọi chủ đề**: khoa học, Ai Cập / pharaoh, khủng long, sinh tồn, xuyên không, kinh dị, anime, phim giống *Mai*...\n• **Hướng dẫn dùng web**: đổi avatar, ảnh nền, sáng/tối, tải video, phòng xem chung, VIP/MOD, Smart TV QR, báo lỗi tập, thoát nhanh `Esc` hay liên hệ hỗ trợ!\nCứ nhắn tự nhiên điều bạn cần nha~",
    followUpChips: DEFAULT_FAQ_CHIPS,
  },
];

function normalizeFaqText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9\s/+-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function includesTerm(norm: string, term: string): boolean {
  const padded = ` ${norm} `;
  return padded.includes(` ${term} `);
}

function hasStrongSiteIntent(norm: string): boolean {
  return SITE_FAQ_ENTRIES.some((entry) =>
    entry.id !== "bot-help" && entry.strongPatterns.some((p) => includesTerm(norm, p)),
  );
}

/**
 * Tim FAQ phu hop nhat theo diem. Tra null neu nguoi dung dang tim ten/chu de phim
 * (vi du "tim phim khung long", "tim phim khoa hoc") de tranh tra nham FAQ.
 */
export function matchSiteFaq(query: string): SiteFaqMatch | null {
  const norm = normalizeFaqText(query);
  if (norm.length < 2) return null;

  const hasQuestionCue = QUESTION_CUES.some((cue) => includesTerm(norm, cue));
  const looksLikeMovieSearch = MOVIE_SEARCH_GUARD_RE.test(norm);

  // Neu cau hoi ro rang dang tim phim va khong co cum FAQ manh (doi avatar, tai video...) thi nhuong cho bo tim phim.
  if (looksLikeMovieSearch && !hasStrongSiteIntent(norm)) {
    return null;
  }

  let best: { entry: SiteFaqEntry; score: number } | null = null;

  for (const entry of SITE_FAQ_ENTRIES) {
    let score = 0;

    for (const pattern of entry.strongPatterns) {
      if (includesTerm(norm, pattern)) {
        score += 10 + Math.min(4, pattern.split(" ").length);
      }
    }

    for (const kw of entry.keywords) {
      if (includesTerm(norm, kw)) {
        score += 2;
      }
    }

    // Truong hop chi nhac "chao" / "hi" ngan gon moi cho khop bot-help
    if (entry.id === "bot-help" && score > 0 && score < 10 && norm.split(" ").length > 4) {
      continue;
    }

    if (hasQuestionCue && score >= 2) {
      score += 2;
    }

    // Can it nhat 1 strongPattern (>=10) hoac nhieu keyword kem dau hieu cau hoi (>=6)
    const threshold = entry.id === "bot-help" ? 2 : 6;
    if (score < threshold) continue;

    // Neu dang go "phim ..." ma khong phai strongPattern va khong co questionCue -> bo qua
    if (
      score < 10 &&
      !hasQuestionCue &&
      (includesTerm(norm, "phim") || includesTerm(norm, "chu de"))
    ) {
      continue;
    }

    if (!best || score > best.score) {
      best = { entry, score };
    }
  }

  if (!best) return null;

  return {
    id: best.entry.id,
    label: best.entry.label,
    score: best.score,
    routes: [...best.entry.routes],
    reply: best.entry.reply,
    followUpChips: [...best.entry.followUpChips],
  };
}

/** Tom tat gon FAQ & route that cua VuaPhim de nap vao prompt Gemini. */
export function buildFaqSummaryForPrompt(): string {
  const lines = [
    "Tom tat tinh nang & duong dan that cua VuaPhim (chi dan dung cac duong dan nay):",
    "- Ho so, doi avatar (toi da 5MB, GIF theo quyen VIP/MOD), anh nen ho so (VIP/MOD), chu de VIP: /ho-so",
    "- Doi che do Sang/Toi: nut toggle tren thanh dieu huong hoac /login",
    "- Tim & loc phim: /duyet (nut Bo loc), /tim-kiem, phim tat Ctrl+K (Cmd+K)",
    "- Thu vien ca nhan: /da-luu, /dang-xem, /lich-su-tim-kiem",
    "- Phong xem chung: /xem-chung (khu 18+: /phim18/xem-chung)",
    "- Dang nhap & Smart TV QR: /login, /tv, /tv-confirm (bao ve 1 phien dang nhap)",
    "- Bao loi xem phim: doi server canh player hoac bam nut 'Bao loi tap phim'",
    "- Cong dong & ban be: /cong-dong, /ban-be, /thong-bao",
    "- Audio/sach noi: /audio | Phim Ngan: /phim-ngan | Anime: /anime | Truyen hinh: /truyen-hinh | Kham pha: /kham-pha",
    "- Khu 18+ (chi noi khi nguoi dung chu dong hoi): dang video /phim18/dang-video, BXH /phim18/bang-xep-hang, thoat nhanh Esc, khoa PIN 4-6 so o /phim18/lich-su & /phim18/da-luu, lien he /phim18/lien-he, go noi dung /phim18/yeu-cau-go-bo, Signal & QR o chan trang.",
  ];
  return lines.join("\n");
}
