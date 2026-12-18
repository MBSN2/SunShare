package com.sunshare.reading;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ReadingController {

    private final ReadingService readingService;

    @PostMapping("/installations/{installationId}/readings")
    @PreAuthorize("hasAnyRole('PROSUMER', 'COORDINATOR')")
    public ResponseEntity<ReadingDtos.ReadingResponse> submitReading(
            @PathVariable Long installationId,
            @Valid @RequestBody ReadingDtos.SubmitReadingRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(readingService.submitReading(installationId, request));
    }

    @PostMapping(
            value = "/installations/{installationId}/readings/import",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    @PreAuthorize("hasAnyRole('PROSUMER', 'COORDINATOR')")
    public ResponseEntity<ReadingDtos.CsvImportResponse> importCsv(
            @PathVariable Long installationId,
            @RequestPart("file") MultipartFile file) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(readingService.importCsv(installationId, file));
    }

    @GetMapping("/installations/{installationId}/readings")
    public ResponseEntity<List<ReadingDtos.ReadingResponse>> listInstallationReadings(
            @PathVariable Long installationId) {
        return ResponseEntity.ok(readingService.listInstallationReadings(installationId));
    }

    @GetMapping("/readings")
    public ResponseEntity<ReadingDtos.ReadingPageResponse> listReadings(
            @RequestParam(required = false) ReadingStatus status,
            @RequestParam(required = false) Long installationId,
            @RequestParam(defaultValue = "false") boolean mine,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(readingService.listReadings(status, installationId, mine, page, size));
    }

    @PatchMapping("/readings/{id}/review")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<ReadingDtos.ReadingResponse> reviewReading(
            @PathVariable Long id,
            @Valid @RequestBody ReadingDtos.ReviewReadingRequest request) {
        return ResponseEntity.ok(readingService.reviewReading(id, request));
    }
}
