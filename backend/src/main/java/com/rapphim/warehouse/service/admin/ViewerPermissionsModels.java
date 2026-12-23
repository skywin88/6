package com.rapphim.warehouse.service.admin;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.Locale;
import java.util.Set;

/**
 * Mo hinh ma tran quyen nguoi xem doc lap 3 cot (Thuong | VIP | MOD).
 * MOD KHONG tu dong ke thua quyen cua VIP; moi o duoc quan tri vien cau hinh doc lap.
 */
public final class ViewerPermissionsModels {

    public static final String QUALITY_4K = "4k";
    public static final String QUALITY_1080P = "1080p";
    public static final String QUALITY_720P = "720p";

    private static final Set<String> VALID_QUALITIES = Set.of(QUALITY_4K, QUALITY_1080P, QUALITY_720P);

    private ViewerPermissionsModels() {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record TierPermissions(
            boolean hideAds,
            String maxQuality,
            int watchRoomMaxMembers,
            int watchRoomMaxRooms,
            boolean watchRoomPublic,
            boolean watchRoomVoice,
            boolean watchRoomModeration,
            boolean shortDramaUnlockAll,
            boolean avatarGif,
            boolean customProfileBg,
            boolean profileBgGif,
            boolean chatGif,
            boolean stickers,
            int chatCooldownMs,
            boolean forumModeration,
            int aiBotDailyQuota,
            int uploadMaxMb
    ) {
        @JsonCreator
        public static TierPermissions fromJson(
                @JsonProperty("hideAds") Boolean hideAds,
                @JsonProperty("maxQuality") String maxQuality,
                @JsonProperty("watchRoomMaxMembers") Integer watchRoomMaxMembers,
                @JsonProperty("watchRoomMaxRooms") Integer watchRoomMaxRooms,
                @JsonProperty("watchRoomPublic") Boolean watchRoomPublic,
                @JsonProperty("watchRoomVoice") Boolean watchRoomVoice,
                @JsonProperty("watchRoomModeration") Boolean watchRoomModeration,
                @JsonProperty("shortDramaUnlockAll") Boolean shortDramaUnlockAll,
                @JsonProperty("avatarGif") Boolean avatarGif,
                @JsonProperty("customProfileBg") Boolean customProfileBg,
                @JsonProperty("profileBgGif") Boolean profileBgGif,
                @JsonProperty("chatGif") Boolean chatGif,
                @JsonProperty("stickers") Boolean stickers,
                @JsonProperty("chatCooldownMs") Integer chatCooldownMs,
                @JsonProperty("forumModeration") Boolean forumModeration,
                @JsonProperty("aiBotDailyQuota") Integer aiBotDailyQuota,
                @JsonProperty("uploadMaxMb") Integer uploadMaxMb
        ) {
            return new TierPermissions(
                    Boolean.TRUE.equals(hideAds),
                    normalizeQuality(maxQuality, QUALITY_1080P),
                    clampZeroOrRange(watchRoomMaxMembers, 2, 1, 200),
                    clampZeroOrRange(watchRoomMaxRooms, 1, 1, 50),
                    Boolean.TRUE.equals(watchRoomPublic),
                    Boolean.TRUE.equals(watchRoomVoice),
                    Boolean.TRUE.equals(watchRoomModeration),
                    Boolean.TRUE.equals(shortDramaUnlockAll),
                    Boolean.TRUE.equals(avatarGif),
                    Boolean.TRUE.equals(customProfileBg),
                    Boolean.TRUE.equals(profileBgGif),
                    Boolean.TRUE.equals(chatGif),
                    Boolean.TRUE.equals(stickers),
                    clamp(chatCooldownMs, 1200, 0, 60_000),
                    Boolean.TRUE.equals(forumModeration),
                    clampZeroOrRange(aiBotDailyQuota, 30, 1, 1000),
                    clamp(uploadMaxMb, 5, 1, 50)
            );
        }

        public TierPermissions sanitize() {
            return sanitizeWithFallback(defaultNormal());
        }

        public TierPermissions sanitizeWithFallback(TierPermissions fallback) {
            TierPermissions fb = fallback != null ? fallback : defaultNormal();
            return new TierPermissions(
                    hideAds,
                    normalizeQuality(maxQuality, fb.maxQuality()),
                    clampZeroOrRange(watchRoomMaxMembers, fb.watchRoomMaxMembers(), 1, 200),
                    clampZeroOrRange(watchRoomMaxRooms, fb.watchRoomMaxRooms(), 1, 50),
                    watchRoomPublic,
                    watchRoomVoice,
                    watchRoomModeration,
                    shortDramaUnlockAll,
                    avatarGif,
                    customProfileBg,
                    profileBgGif,
                    chatGif,
                    stickers,
                    clamp(chatCooldownMs, fb.chatCooldownMs(), 0, 60_000),
                    forumModeration,
                    clampZeroOrRange(aiBotDailyQuota, fb.aiBotDailyQuota(), 1, 1000),
                    clamp(uploadMaxMb, fb.uploadMaxMb(), 1, 50)
            );
        }

        public static TierPermissions defaultNormal() {
            return new TierPermissions(
                    false, QUALITY_1080P, 2, 1,
                    false, false, false, false,
                    false, false, false, false, false,
                    1200, false, 30, 5
            );
        }

        public static TierPermissions defaultVip() {
            return new TierPermissions(
                    true, QUALITY_4K, 5, 2,
                    true, true, false, true,
                    false, true, false, false, true,
                    1200, false, 80, 5
            );
        }

        public static TierPermissions defaultMod() {
            return new TierPermissions(
                    false, QUALITY_4K, 0, 0,
                    true, true, true, false,
                    true, true, true, true, true,
                    0, true, 30, 5
            );
        }
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ViewerPermissionsMatrix(
            TierPermissions normal,
            TierPermissions vip,
            TierPermissions mod
    ) {
        @JsonCreator
        public static ViewerPermissionsMatrix fromJson(
                @JsonProperty("normal") TierPermissions normal,
                @JsonProperty("vip") TierPermissions vip,
                @JsonProperty("mod") TierPermissions mod
        ) {
            return new ViewerPermissionsMatrix(
                    normal != null ? normal.sanitizeWithFallback(TierPermissions.defaultNormal()) : TierPermissions.defaultNormal(),
                    vip != null ? vip.sanitizeWithFallback(TierPermissions.defaultVip()) : TierPermissions.defaultVip(),
                    mod != null ? mod.sanitizeWithFallback(TierPermissions.defaultMod()) : TierPermissions.defaultMod()
            );
        }

        public ViewerPermissionsMatrix sanitize() {
            return new ViewerPermissionsMatrix(
                    normal != null ? normal.sanitizeWithFallback(TierPermissions.defaultNormal()) : TierPermissions.defaultNormal(),
                    vip != null ? vip.sanitizeWithFallback(TierPermissions.defaultVip()) : TierPermissions.defaultVip(),
                    mod != null ? mod.sanitizeWithFallback(TierPermissions.defaultMod()) : TierPermissions.defaultMod()
            );
        }

        public static ViewerPermissionsMatrix defaults() {
            return new ViewerPermissionsMatrix(
                    TierPermissions.defaultNormal(),
                    TierPermissions.defaultVip(),
                    TierPermissions.defaultMod()
            );
        }

        /** Tra dung cot quyen doc lap theo vai tro: MOD khong tu ke thua quyen VIP. */
        public TierPermissions forTier(boolean isMod, boolean isVip) {
            if (isMod) {
                return mod != null ? mod : TierPermissions.defaultMod();
            }
            if (isVip) {
                return vip != null ? vip : TierPermissions.defaultVip();
            }
            return normal != null ? normal : TierPermissions.defaultNormal();
        }
    }

    public static String normalizeQuality(String raw, String fallback) {
        if (raw == null || raw.isBlank()) {
            return VALID_QUALITIES.contains(fallback) ? fallback : QUALITY_1080P;
        }
        String lower = raw.trim().toLowerCase(Locale.ROOT);
        if (VALID_QUALITIES.contains(lower)) {
            return lower;
        }
        return VALID_QUALITIES.contains(fallback) ? fallback : QUALITY_1080P;
    }

    private static int clampZeroOrRange(Integer raw, int fallback, int minPositive, int maxPositive) {
        if (raw == null) return fallback;
        int val = raw;
        if (val <= 0) return 0;
        if (val < minPositive) return minPositive;
        return Math.min(val, maxPositive);
    }

    private static int clamp(Integer raw, int fallback, int min, int max) {
        if (raw == null) return fallback;
        return Math.max(min, Math.min(max, raw));
    }
}
