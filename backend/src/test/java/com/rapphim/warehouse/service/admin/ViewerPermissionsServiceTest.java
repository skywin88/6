package com.rapphim.warehouse.service.admin;

import com.rapphim.warehouse.service.admin.ViewerPermissionsModels.TierPermissions;
import com.rapphim.warehouse.service.admin.ViewerPermissionsModels.ViewerPermissionsMatrix;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import tools.jackson.databind.ObjectMapper;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Kiem thu ma tran quyen nguoi xem 3 cot doc lap (Thuong | VIP | MOD),
 * clamp gia tri bien va doc/ghi JSON nguyen tu.
 */
class ViewerPermissionsServiceTest {

    @Test
    void macDinhVaDocLapGiuaModVaVip(@TempDir Path dir) {
        Path file = dir.resolve("viewer-permissions.json");
        ObjectMapper mapper = new ObjectMapper();
        ViewerPermissionsService svc = new ViewerPermissionsService(file, mapper);

        ViewerPermissionsMatrix m = svc.getMatrix();
        // Normal
        assertFalse(m.normal().hideAds());
        assertEquals("1080p", m.normal().maxQuality());
        assertEquals(2, m.normal().watchRoomMaxMembers());
        assertEquals(1, m.normal().watchRoomMaxRooms());
        assertFalse(m.normal().watchRoomPublic());
        assertFalse(m.normal().watchRoomVoice());
        assertFalse(m.normal().watchRoomModeration());
        assertFalse(m.normal().shortDramaUnlockAll());
        assertFalse(m.normal().avatarGif());
        assertFalse(m.normal().customProfileBg());
        assertFalse(m.normal().profileBgGif());
        assertFalse(m.normal().chatGif());
        assertFalse(m.normal().stickers());
        assertEquals(1200, m.normal().chatCooldownMs());
        assertFalse(m.normal().forumModeration());
        assertEquals(30, m.normal().aiBotDailyQuota());
        assertEquals(5, m.normal().uploadMaxMb());

        // VIP
        assertTrue(m.vip().hideAds());
        assertEquals("4k", m.vip().maxQuality());
        assertEquals(5, m.vip().watchRoomMaxMembers());
        assertEquals(2, m.vip().watchRoomMaxRooms());
        assertTrue(m.vip().shortDramaUnlockAll());
        assertTrue(m.vip().stickers());
        assertEquals(80, m.vip().aiBotDailyQuota());

        // MOD doc lap: KHONG tu ke thua hideAds, shortDramaUnlockAll, aiBotDailyQuota tu VIP
        assertFalse(m.mod().hideAds());
        assertFalse(m.mod().shortDramaUnlockAll());
        assertEquals(30, m.mod().aiBotDailyQuota());
        assertTrue(m.mod().avatarGif());
        assertTrue(m.mod().profileBgGif());
        assertTrue(m.mod().chatGif());
        assertTrue(m.mod().forumModeration());
        assertTrue(m.mod().watchRoomModeration());
        assertEquals(0, m.mod().watchRoomMaxMembers());
        assertEquals(0, m.mod().watchRoomMaxRooms());
        assertEquals(0, m.mod().chatCooldownMs());

        // Ke ca khi nguoi dung vua isMod=true vua isVip=true van chi doc cot MOD
        assertFalse(svc.resolve(true, true).hideAds());
        assertTrue(svc.resolve(false, true).hideAds());
        assertFalse(svc.resolve(false, false).hideAds());
    }

    @Test
    void clampGiaTriBienVaRoundTripJson(@TempDir Path dir) {
        Path file = dir.resolve("viewer-permissions.json");
        ObjectMapper mapper = new ObjectMapper();
        ViewerPermissionsService svc = new ViewerPermissionsService(file, mapper);

        TierPermissions extremeNormal = new TierPermissions(
                true, "8K", 999, -5,
                true, true, false, true,
                true, true, true, true, true,
                -100, false, 5000, 999
        );
        TierPermissions customVip = TierPermissions.defaultVip();
        TierPermissions customMod = new TierPermissions(
                false, "720p", 12, 3,
                true, false, true, true,
                false, true, false, true, false,
                99_999, true, 0, 0
        );

        ViewerPermissionsMatrix saved = svc.updateMatrix(
                new ViewerPermissionsMatrix(extremeNormal, customVip, customMod));

        assertTrue(Files.exists(file));
        assertEquals("1080p", saved.normal().maxQuality());
        assertEquals(200, saved.normal().watchRoomMaxMembers());
        assertEquals(0, saved.normal().watchRoomMaxRooms());
        assertEquals(0, saved.normal().chatCooldownMs());
        assertEquals(1000, saved.normal().aiBotDailyQuota());
        assertEquals(50, saved.normal().uploadMaxMb());

        // Reload tu dia phai giu nguyen cau hinh
        ViewerPermissionsService reloaded = new ViewerPermissionsService(file, mapper);
        ViewerPermissionsMatrix loaded = reloaded.getMatrix();
        assertTrue(loaded.normal().hideAds());
        assertEquals(200, loaded.normal().watchRoomMaxMembers());
        assertEquals("720p", loaded.mod().maxQuality());
        assertEquals(12, loaded.mod().watchRoomMaxMembers());
        assertEquals(3, loaded.mod().watchRoomMaxRooms());
        assertEquals(60_000, loaded.mod().chatCooldownMs());
        assertEquals(0, loaded.mod().aiBotDailyQuota());
        assertEquals(1, loaded.mod().uploadMaxMb());
        assertTrue(loaded.mod().shortDramaUnlockAll());
        assertFalse(loaded.mod().hideAds());
    }
}
