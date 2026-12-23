package com.rapphim.warehouse.adult;

import com.rapphim.warehouse.adult.AdultCreatorPersonas.CreatorPersona;
import org.junit.jupiter.api.Test;

import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;

class AdultCreatorPersonasTest {

    @Test
    void definesTenUniqueVietnamesePersonasWithValidMetadata() {
        List<CreatorPersona> personas = AdultCreatorPersonas.all();
        assertEquals(10, personas.size());

        Set<String> ids = new HashSet<>();
        Set<String> handles = new HashSet<>();
        for (CreatorPersona p : personas) {
            assertTrue(ids.add(p.id()), "Trung id: " + p.id());
            assertTrue(handles.add(p.handle()), "Trung handle: " + p.handle());
            assertEquals(p.handle(), p.handle().toLowerCase(Locale.ROOT));
            assertFalse(p.displayName().isBlank());
            assertFalse(p.bio().isBlank());
            assertTrue(p.joinedAt().endsWith("Z"));
            assertTrue(p.avatarColor().matches("^#[0-9a-fA-F]{6}$"));
            assertTrue(AdultCreatorPersonas.isPersonaId(p.id()));
            assertEquals(p, AdultCreatorPersonas.findByIdOrHandle(p.id()).orElse(null));
            assertEquals(p, AdultCreatorPersonas.findByIdOrHandle("@" + p.handle()).orElse(null));
        }
        assertFalse(AdultCreatorPersonas.isPersonaId("r2-sync"));
        assertFalse(AdultCreatorPersonas.isPersonaId("user-real-123"));
    }

    @Test
    void picksDeterministicallyAndResolvesLegacySystemUploaders() {
        CreatorPersona first = AdultCreatorPersonas.pickDeterministic("tap-1-demo-slug");
        CreatorPersona second = AdultCreatorPersonas.pickDeterministic("  TAP-1-DEMO-SLUG ");
        assertEquals(first, second);

        assertEquals(first.id(), AdultCreatorPersonas.resolveEffectiveUploaderId("r2-sync", "tap-1-demo-slug"));
        assertEquals(first.id(), AdultCreatorPersonas.resolveEffectiveUploaderId("master-token", "tap-1-demo-slug"));
        assertEquals(first.id(), AdultCreatorPersonas.resolveEffectiveUploaderId("", "tap-1-demo-slug"));
        assertEquals(first.id(), AdultCreatorPersonas.resolveEffectiveUploaderId(null, "tap-1-demo-slug"));
        assertEquals("user-abc-123", AdultCreatorPersonas.resolveEffectiveUploaderId("user-abc-123", "tap-1-demo-slug"));
    }
}
