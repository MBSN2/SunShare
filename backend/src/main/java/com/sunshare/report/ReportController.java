package com.sunshare.report;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ReportController {

    private final ReportService reportService;

    @GetMapping("/reports/energy")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<ReportDtos.EnergyReportResponse> getEnergyReport(
            @RequestParam(defaultValue = "monthly") String period,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return ResponseEntity.ok(reportService.generateEnergyReport(period, from, to));
    }

    @GetMapping("/reports/energy/export")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<byte[]> exportEnergyReport(
            @RequestParam(defaultValue = "monthly") String period,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        String csv = reportService.exportEnergyReportCsv(period, from, to);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=sunshare-energy-report.csv")
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .body(csv.getBytes(StandardCharsets.UTF_8));
    }

    @GetMapping("/emission-factors")
    public ResponseEntity<List<ReportDtos.EmissionFactorResponse>> listEmissionFactors() {
        return ResponseEntity.ok(reportService.listEmissionFactors());
    }

    @PostMapping("/emission-factors")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<ReportDtos.EmissionFactorResponse> createEmissionFactor(
            @Valid @RequestBody ReportDtos.CreateEmissionFactorRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(reportService.createEmissionFactor(request));
    }

    @DeleteMapping("/emission-factors/{id}")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<Void> deleteEmissionFactor(@PathVariable Long id) {
        reportService.deleteEmissionFactor(id);
        return ResponseEntity.noContent().build();
    }
}
