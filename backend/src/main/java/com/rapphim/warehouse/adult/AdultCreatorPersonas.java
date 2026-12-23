package com.rapphim.warehouse.adult;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

/**
 * Tap 10 tai khoan nguoi sang tao Viet Nam co dinh (persona-01..persona-10)
 * de gan nhat quan cho video dong bo R2 va video Admin dang thay cho r2-sync / master-token.
 */
public final class AdultCreatorPersonas {

    public record CreatorPersona(
            String id,
            String handle,
            String displayName,
            String bio,
            String joinedAt,
            String avatarColor
    ) {}

    private static final List<CreatorPersona> PERSONAS = List.of(
            new CreatorPersona(
                    "persona-01",
                    "minhanh_cinema",
                    "Minh Anh Cinema",
                    "Chia sẻ tuyển tập phim chọn lọc hình ảnh sắc nét, cập nhật đều mỗi tuần.",
                    "2024-03-14T10:15:00Z",
                    "#e11d48"
            ),
            new CreatorPersona(
                    "persona-02",
                    "hoangnam_hd",
                    "Hoàng Nam HD",
                    "Sưu tầm video độ phân giải cao, phụ đề gọn gàng và tốc độ phát ổn định.",
                    "2024-05-08T14:20:00Z",
                    "#2563eb"
            ),
            new CreatorPersona(
                    "persona-03",
                    "linhdan_98",
                    "Linh Đan",
                    "Đam mê điện ảnh và hoạt hình, tổng hợp những tập đáng xem nhất trong ngày.",
                    "2024-06-21T09:40:00Z",
                    "#9333ea"
            ),
            new CreatorPersona(
                    "persona-04",
                    "quocbao_cut",
                    "Quốc Bảo Cut",
                    "Chuyên biên tập clip ngắn nhịp nhanh và phân loại chủ đề dễ tìm.",
                    "2024-08-03T18:05:00Z",
                    "#059669"
            ),
            new CreatorPersona(
                    "persona-05",
                    "thao_vy",
                    "Thảo Vy",
                    "Kho lưu trữ cá nhân gọn gàng, ưu tiên nội dung rõ nét và âm thanh tốt.",
                    "2024-09-19T12:30:00Z",
                    "#d97706"
            ),
            new CreatorPersona(
                    "persona-06",
                    "ducanh_vip",
                    "Đức Anh",
                    "Cập nhật các bộ dài tập và tuyển tập nổi bật theo yêu cầu cộng đồng.",
                    "2024-10-27T20:10:00Z",
                    "#0891b2"
            ),
            new CreatorPersona(
                    "persona-07",
                    "khanhlinh_tv",
                    "Khánh Linh TV",
                    "Kênh tổng hợp phim và clip thịnh hành, luôn ưu tiên trải nghiệm xem mượt.",
                    "2024-12-02T11:45:00Z",
                    "#db2777"
            ),
            new CreatorPersona(
                    "persona-08",
                    "trung_kien",
                    "Trung Kiên",
                    "Chia sẻ nội dung mới mỗi tối, sắp xếp gọn theo danh mục và thẻ chủ đề.",
                    "2025-01-16T16:00:00Z",
                    "#4f46e5"
            ),
            new CreatorPersona(
                    "persona-09",
                    "ngoc_han",
                    "Ngọc Hân",
                    "Yêu thích phong cách tối giản, chọn lọc những video có lượt đánh giá cao.",
                    "2025-02-24T08:50:00Z",
                    "#ea580c"
            ),
            new CreatorPersona(
                    "persona-10",
                    "gia_huy",
                    "Gia Huy",
                    "Thành viên đóng góp tích cực, tập trung vào các bản chiếu đẹp và đầy đủ tập.",
                    "2025-04-09T19:25:00Z",
                    "#16a34a"
            )
    );

    private AdultCreatorPersonas() {}

    public static List<CreatorPersona> all() {
        return PERSONAS;
    }

    public static Optional<CreatorPersona> findByIdOrHandle(String key) {
        if (key == null) {
            return Optional.empty();
        }
        String clean = key.trim();
        if (clean.startsWith("@")) {
            clean = clean.substring(1).trim();
        }
        if (clean.isEmpty()) {
            return Optional.empty();
        }
        String low = clean.toLowerCase(Locale.ROOT);
        for (CreatorPersona persona : PERSONAS) {
            if (persona.id().equalsIgnoreCase(low) || persona.handle().equalsIgnoreCase(low)) {
                return Optional.of(persona);
            }
        }
        return Optional.empty();
    }

    public static CreatorPersona pickDeterministic(String seed) {
        String normalized = (seed == null || seed.isBlank())
                ? "default"
                : seed.trim().toLowerCase(Locale.ROOT);
        int index = Math.floorMod(stableHash(normalized), PERSONAS.size());
        return PERSONAS.get(index);
    }

    public static boolean isPersonaId(String id) {
        if (id == null || id.isBlank()) {
            return false;
        }
        String low = id.trim().toLowerCase(Locale.ROOT);
        for (CreatorPersona persona : PERSONAS) {
            if (persona.id().equalsIgnoreCase(low)) {
                return true;
            }
        }
        return false;
    }

    public static boolean isSystemUploaderId(String rawUploaderId) {
        if (rawUploaderId == null || rawUploaderId.isBlank()) {
            return true;
        }
        String low = rawUploaderId.trim().toLowerCase(Locale.ROOT);
        return "r2-sync".equals(low)
                || "r2_sync".equals(low)
                || "master-token".equals(low)
                || "system".equals(low)
                || "admin".equals(low);
    }

    public static String resolveEffectiveUploaderId(String rawUploaderId, String videoSeed) {
        if (isSystemUploaderId(rawUploaderId)) {
            return pickDeterministic(videoSeed).id();
        }
        return rawUploaderId.trim();
    }

    private static int stableHash(String value) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(value.getBytes(StandardCharsets.UTF_8));
            return ((digest[0] & 0xff) << 24)
                    | ((digest[1] & 0xff) << 16)
                    | ((digest[2] & 0xff) << 8)
                    | (digest[3] & 0xff);
        } catch (NoSuchAlgorithmException ex) {
            return value.hashCode();
        }
    }
}
