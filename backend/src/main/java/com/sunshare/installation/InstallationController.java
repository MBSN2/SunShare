package com.sunshare.installation;

import com.sunshare.reading.ReadingImageStorageService;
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
@RequestMapping("/api/installations")
@RequiredArgsConstructor
public class InstallationController {

    private final InstallationService installationService;

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    @PreAuthorize("hasAnyRole('PROSUMER', 'COORDINATOR')")
    public ResponseEntity<InstallationDtos.InstallationResponse> createInstallation(
            @Valid @RequestBody InstallationDtos.CreateInstallationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(installationService.createInstallation(request));
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('PROSUMER', 'COORDINATOR')")
    public ResponseEntity<InstallationDtos.InstallationResponse> createInstallationWithBill(
            @RequestParam("type") InstallationType type,
            @RequestParam(value = "capacityKw", required = false) BigDecimal capacityKw,
            @RequestParam(value = "commissionedOn", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate commissionedOn,
            @RequestParam("area") String area,
            @RequestParam(value = "serviceConnectionNumber", required = false) String serviceConnectionNumber,
            @RequestParam(value = "meterNumber", required = false) String meterNumber,
            @RequestPart(value = "bill", required = false) MultipartFile bill,
            @RequestPart(value = "file", required = false) MultipartFile file) {
        InstallationDtos.CreateInstallationRequest request = new InstallationDtos.CreateInstallationRequest(
                type,
                capacityKw,
                commissionedOn,
                area,
                serviceConnectionNumber,
                meterNumber
        );
        MultipartFile uploadedBill = selectFilePart(bill, file);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(installationService.createInstallationWithBill(request, uploadedBill));
    }

    @PostMapping(value = "/{id}/bill", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('PROSUMER', 'COORDINATOR')")
    public ResponseEntity<InstallationDtos.BillResponse> uploadOrReplaceBill(
            @PathVariable Long id,
            @RequestPart(value = "bill", required = false) MultipartFile bill,
            @RequestPart(value = "file", required = false) MultipartFile file) {
        MultipartFile uploadedBill = selectFilePart(bill, file);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(installationService.uploadBill(id, uploadedBill));
    }

    @GetMapping("/{id}/bill")
    public ResponseEntity<InstallationDtos.BillResponse> getActiveBill(@PathVariable Long id) {
        return ResponseEntity.ok(installationService.getActiveBill(id));
    }

    @GetMapping("/{id}/bills")
    public ResponseEntity<List<InstallationDtos.BillResponse>> listBillHistory(@PathVariable Long id) {
        return ResponseEntity.ok(installationService.listBills(id));
    }

    @GetMapping("/{id}/bill/file")
    public ResponseEntity<Resource> downloadActiveBillFile(@PathVariable Long id) {
        ReadingImageStorageService.LoadedImage loaded = installationService.loadActiveBillFile(id);
        return buildDocumentResponse(loaded);
    }

    @GetMapping("/{id}/bills/{billId}/file")
    public ResponseEntity<Resource> downloadBillFileById(
            @PathVariable Long id,
            @PathVariable Long billId) {
        ReadingImageStorageService.LoadedImage loaded = installationService.loadBillFile(id, billId);
        return buildDocumentResponse(loaded);
    }

    @GetMapping
    public ResponseEntity<List<InstallationDtos.InstallationResponse>> listInstallations(
            @RequestParam(defaultValue = "false") boolean mine,
            @RequestParam(required = false) String area,
            @RequestParam(required = false) InstallationType type) {
        return ResponseEntity.ok(installationService.listInstallations(mine, area, type));
    }

    @GetMapping("/{id}")
    public ResponseEntity<InstallationDtos.InstallationResponse> getInstallation(@PathVariable Long id) {
        return ResponseEntity.ok(installationService.getInstallation(id));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('PROSUMER', 'COORDINATOR')")
    public ResponseEntity<InstallationDtos.InstallationResponse> updateInstallation(
            @PathVariable Long id,
            @Valid @RequestBody InstallationDtos.UpdateInstallationRequest request) {
        return ResponseEntity.ok(installationService.updateInstallation(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('PROSUMER', 'COORDINATOR')")
    public ResponseEntity<Void> deleteInstallation(@PathVariable Long id) {
        installationService.deleteInstallation(id);
        return ResponseEntity.noContent().build();
    }

    private ResponseEntity<Resource> buildDocumentResponse(ReadingImageStorageService.LoadedImage loaded) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(loaded.mediaType());
        headers.setContentDisposition(ContentDisposition.inline().filename(loaded.filename()).build());
        headers.setCacheControl(CacheControl.noStore());
        headers.add("X-Content-Type-Options", "nosniff");
        return new ResponseEntity<>(loaded.resource(), headers, HttpStatus.OK);
    }

    private MultipartFile selectFilePart(MultipartFile bill, MultipartFile file) {
        if (bill != null && !bill.isEmpty()) {
            return bill;
        }
        if (file != null && !file.isEmpty()) {
            return file;
        }
        return bill != null ? bill : file;
    }
}
