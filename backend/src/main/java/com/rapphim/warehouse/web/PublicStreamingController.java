package com.rapphim.warehouse.web;

import com.rapphim.warehouse.common.ApiResponse;
import com.rapphim.warehouse.service.admin.StreamingInfraModels.HlsStripRules;
import com.rapphim.warehouse.service.admin.StreamingInfraService;
import com.rapphim.warehouse.service.admin.ViewerPermissionsModels.ViewerPermissionsMatrix;
import com.rapphim.warehouse.service.admin.ViewerPermissionsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Endpoint cong khai tra quy tac loc quang cao HLS va ma tran quyen nguoi xem.
 */
@RestController
@RequestMapping("/api/v1/streaming")
@Tag(name = "Streaming Config", description = "Cau hinh loc quang cao HLS va quyen nguoi xem cong khai")
public class PublicStreamingController {

    private final StreamingInfraService streamingInfra;
    private final ObjectProvider<ViewerPermissionsService> viewerPermissionsProvider;

    public PublicStreamingController(StreamingInfraService streamingInfra) {
        this(streamingInfra, null);
    }

    @Autowired
    public PublicStreamingController(StreamingInfraService streamingInfra,
                                     ObjectProvider<ViewerPermissionsService> viewerPermissionsProvider) {
        this.streamingInfra = streamingInfra;
        this.viewerPermissionsProvider = viewerPermissionsProvider;
    }

    @GetMapping("/hls-rules")
    @Operation(summary = "Doc cau hinh bo loc quang cao M3U8 cong khai (khong cache)")
    public ResponseEntity<ApiResponse<HlsStripRules>> hlsRules() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(ApiResponse.ok(streamingInfra.getHlsRules()));
    }

    @GetMapping("/viewer-permissions")
    @Operation(summary = "Doc ma tran quyen nguoi xem 3 cot doc lap (khong cache)")
    public ResponseEntity<ApiResponse<ViewerPermissionsMatrix>> viewerPermissions() {
        ViewerPermissionsService perms = viewerPermissionsProvider != null
                ? viewerPermissionsProvider.getIfAvailable() : null;
        ViewerPermissionsMatrix matrix = perms != null ? perms.getMatrix() : ViewerPermissionsMatrix.defaults();
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(ApiResponse.ok(matrix));
    }
}
