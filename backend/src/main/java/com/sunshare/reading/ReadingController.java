package com.sunshare.reading;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ReadingController {

    private final ReadingService readingService;

    @PostMapping(
            value = "/installations/{installationId}/readings",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    @PreAuthorize("hasAnyRole('PROSUMER', 'COORDINATOR')")
    public ResponseEntity<ReadingDtos.ReadingResponse> submitReading(
            @PathVariable Long installationId,
            @RequestParam("periodStart") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate periodStart,
            @RequestParam("periodEnd") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate periodEnd,
            @RequestParam("generationKwh") BigDecimal generationKwh,
            @RequestParam("consumptionKwh") BigDecimal consumptionKwh,
            @RequestParam(value = "supersedesReadingId", required = false) Long supersedesReadingId,
            @RequestParam(value = "correctionReason", required = false) String correctionReason,
            @RequestPart(value = "image", required = false) MultipartFile image,
            @RequestPart(value = "photo", required = false) MultipartFile photo,
            @RequestPart(value = "file", required = false) MultipartFile file,
            @RequestPart(value = "bill", required = false) MultipartFile bill) {
        ReadingDtos.SubmitReadingRequest request = new ReadingDtos.SubmitReadingRequest(
                periodStart,
                periodEnd,
                generationKwh,
                consumptionKwh,
                supersedesReadingId,
                correctionReason
        );
        MultipartFile uploadedImage = selectImagePart(image, photo, file);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(readingService.submitReading(installationId, request, uploadedImage, bill));
    }

    @PostMapping(
            value = "/readings",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    @PreAuthorize("hasAnyRole('PROSUMER', 'COORDINATOR')")
    public ResponseEntity<ReadingDtos.ReadingResponse> submitReadingWithInstallationField(
            @RequestParam("installationId") Long installationId,
            @RequestParam("periodStart") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate periodStart,
            @RequestParam("periodEnd") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate periodEnd,
            @RequestParam("generationKwh") BigDecimal generationKwh,
            @RequestParam("consumptionKwh") BigDecimal consumptionKwh,
            @RequestParam(value = "supersedesReadingId", required = false) Long supersedesReadingId,
            @RequestParam(value = "correctionReason", required = false) String correctionReason,
            @RequestPart(value = "image", required = false) MultipartFile image,
            @RequestPart(value = "photo", required = false) MultipartFile photo,
            @RequestPart(value = "file", required = false) MultipartFile file,
            @RequestPart(value = "bill", required = false) MultipartFile bill) {
        ReadingDtos.SubmitReadingRequest request = new ReadingDtos.SubmitReadingRequest(
                periodStart,
                periodEnd,
                generationKwh,
                consumptionKwh,
                supersedesReadingId,
                correctionReason
        );
        MultipartFile uploadedImage = selectImagePart(image, photo, file);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(readingService.submitReading(installationId, request, uploadedImage, bill));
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

    @GetMapping("/readings/pending")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<List<ReadingDtos.ReadingResponse>> listPendingReadings() {
        return ResponseEntity.ok(readingService.listPendingReadings());
    }

    @GetMapping("/readings/{id}/image")
    public ResponseEntity<Resource> getReadingImage(@PathVariable Long id) {
        ReadingImageStorageService.LoadedImage loaded = readingService.loadReadingImage(id);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(loaded.mediaType());
        headers.setContentDisposition(ContentDisposition.inline().filename(loaded.filename()).build());
        headers.setCacheControl(CacheControl.noStore());
        headers.add("X-Content-Type-Options", "nosniff");
        return new ResponseEntity<>(loaded.resource(), headers, HttpStatus.OK);
    }

    @PatchMapping("/readings/{id}/review")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<ReadingDtos.ReadingResponse> reviewReading(
            @PathVariable Long id,
            @Valid @RequestBody ReadingDtos.ReviewReadingRequest request) {
        return ResponseEntity.ok(readingService.reviewReading(id, request));
    }

    private MultipartFile selectImagePart(MultipartFile image, MultipartFile photo, MultipartFile file) {
        if (image != null && !image.isEmpty()) {
            return image;
        }
        if (photo != null && !photo.isEmpty()) {
            return photo;
        }
        if (file != null && !file.isEmpty()) {
            return file;
        }
        if (image != null) {
            return image;
        }
        if (photo != null) {
            return photo;
        }
        return file;
    }
}
